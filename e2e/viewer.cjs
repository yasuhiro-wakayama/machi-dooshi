// 共有URLで開く「動くカード」のページの確認。型ごとに、動きの途中と最後のスクリーンショットを e2e/out/ に出す。
// 使い方：npm run build && npx vite preview --port 4173 を起動しておき、node e2e/viewer.cjs
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const OUT = process.env.OUT || path.join(__dirname, 'out');
const BASE = process.env.BASE || 'http://localhost:4173';
fs.mkdirSync(OUT, { recursive: true });

const enc = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const card = (date, d, extra = {}) => enc({ v: 1, n: 'ひなた', e: 'birthday', t: date, y: 1, r: 'down', d, ...extra });
const NOW = new Date('2026-12-11T12:00:00+09:00');

const cases = [
  ['big', card('2001-12-24', ['big', 'neon', 'd9467f', 'dela', 'heart'])],
  ['center', card('2001-12-24', ['center', 'grad', 'e8b80c', 'dela', 'kira'])],
  ['cal', card('2001-12-24', ['cal', 'check', 'd9467f', 'mochiy', 'flower'])],
  ['hanko', card('2001-12-24', ['hanko', 'comic', '7a4cc2', 'mochiy', 'confetti'])],
  ['today', card('2001-12-11', ['center', 'yume', 'e0791f', 'hachi', 'note'])],
  ['up', enc({ v: 1, n: 'ひなた', e: 'oshi', t: '2023-04-01', y: 0, r: 'up', d: ['big', 'beta', '23885f', 'rampart', 'dot'] })],
  ['legacy', card('2001-12-24', ['cal', 'kinari', 'd9467f', 'tegaki', 'confetti'])],
];

const results = [];
const check = (name, ok, extra = '') => results.push(`${ok ? 'PASS' : 'FAIL'} ${name} ${extra}`);

(async () => {
  const browser = await chromium.launch();
  for (const [vp, opts] of [['mobile', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }], ['desktop', { viewport: { width: 1280, height: 800 } }]]) {
    const ctx = await browser.newContext(opts);
    for (const [name, d] of cases) {
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
      await page.clock.install({ time: NOW });
      await page.goto(`${BASE}/c?d=${d}`);
      await page.clock.resume();
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(1500);
      await page.screenshot({ path: `${OUT}/view-${vp}-${name}-mid.png` });
      await page.waitForTimeout(2500);
      await page.screenshot({ path: `${OUT}/view-${vp}-${name}-end.png` });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      check(`${vp} ${name}：横にはみ出さない`, !overflow);
      check(`${vp} ${name}：エラーなし`, errors.length === 0, errors.join(' | '));
      if (name === 'big') check(`${vp} 見出し`, (await page.title()).startsWith('ひなた誕生日まで あと13日'), await page.title());
      await page.close();
    }
    await ctx.close();
  }
  // 壊れたURL
  const p = await browser.newPage();
  await p.goto(`${BASE}/c?d=broken`);
  check('壊れたURLはお知らせを出す', await p.isVisible('.v-error'));
  // 動きを減らす設定
  const rm = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 390, height: 844 } });
  const rp = await rm.newPage();
  await rp.clock.install({ time: NOW });
  await rp.goto(`${BASE}/c?d=${cases[2][1]}`);
  await rp.waitForTimeout(800);
  check('動きを減らす設定では、めくる前の紙を出さない', !(await rp.isVisible('.v-sheet-front')));
  await rp.screenshot({ path: `${OUT}/view-reduced-cal.png` });
  console.log(results.join('\n'));
  await browser.close();
})();
