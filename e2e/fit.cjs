// スマホの幅で、どの書体・型でも「あと30日」などの数字が枠からはみ出さないか確かめる。
// 使い方：npm run build && npx vite preview --port 4173 を起動しておき、node e2e/fit.cjs
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:4173';
const enc = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const FONTS = ['dela', 'mochiy', 'hachi', 'rampart', 'yusei', 'dot', 'maru', 'mincho'];
const LAYOUTS = ['big', 'center', 'cal', 'hanko'];
const THEMES = { big: 'neon', center: 'grad', cal: 'check', hanko: 'comic' };
const NOW = new Date('2026-12-11T12:00:00+09:00');
// 2桁（あと30日）、3桁（あと300日）、推し始めて4桁
const COUNTS = [
  ['30', { e: 'live', t: '2027-01-10', y: 0, r: 'down' }],
  ['300', { e: 'live', t: '2027-10-07', y: 0, r: 'down' }],
  ['1350', { e: 'oshi', t: '2023-04-01', y: 0, r: 'up' }],
];

(async () => {
  const browser = await chromium.launch();
  const fails = [];
  let n = 0;
  for (const width of [390, 320]) {
    // 動きを止めて、落ち着いたあとの配置で測る
    const ctx = await browser.newContext({ viewport: { width, height: 760 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.clock.install({ time: NOW });
    for (const font of FONTS) for (const layout of LAYOUTS) for (const [label, c] of COUNTS) {
      const d = enc({ v: 1, n: 'ひなた', ...c, d: [layout, THEMES[layout], 'd9467f', font, 'none'] });
      await page.goto(`${BASE}/c?d=${d}`);
      await page.clock.runFor(4000);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(150);
      const bad = await page.evaluate(() => {
        const out = [];
        for (const row of document.querySelectorAll('.v-num-row')) {
          if (row.closest('.v-sheet-front')) continue;
          const box = (row.closest('.v-sheet, .v-ring') || document.querySelector('#v-main')).getBoundingClientRect();
          for (const k of row.children) {
            const r = k.getBoundingClientRect();
            if (r.left < box.left - 2 || r.right > box.right + 2 || r.right > innerWidth) out.push(`${k.textContent} ${Math.round(r.left)}-${Math.round(r.right)} / ${Math.round(box.left)}-${Math.round(box.right)}`);
          }
        }
        return out;
      });
      n++;
      if (bad.length) fails.push(`${width}px ${font} ${layout} ${label}: ${bad.join(', ')}`);
    }
    await ctx.close();
  }
  console.log(`${n - fails.length}/${n} OK`);
  if (fails.length) console.log(fails.join('\n'));
  await browser.close();
  process.exit(fails.length ? 1 : 0);
})();
