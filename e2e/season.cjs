// 季節のカード（お正月）の確認。
// 使い方：npm run build && npx vite preview --port 4173 を起動しておき、node e2e/season.cjs
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:4173';

const results = [];
const check = (name, ok, extra = '') => results.push(`${ok ? 'PASS' : 'FAIL'} ${name} ${extra}`);

async function open(browser, time) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.clock.install({ time: new Date(time) });
  await page.goto(BASE + '/');
  await page.evaluate(() => document.fonts.ready);
  return { ctx, page, errors };
}

(async () => {
  const browser = await chromium.launch();

  // 12月：ボタンが出て、押すとお正月のカードになる
  {
    const { ctx, page, errors } = await open(browser, '2026-12-16T12:00:00+09:00');
    check('12月はお正月のボタンが出る', await page.isVisible('#season-btn'));
    await page.click('#season-btn');
    await page.waitForTimeout(800);
    const label = await page.getAttribute('#card', 'aria-label');
    check('押すと「お正月まで あと16日」', label.includes('お正月まで あと16日'), label);
    check('イベントは「お正月」', await page.isChecked('input[name=event][value=newyear]'));
    check('日付は次の1月1日', (await page.inputValue('#f-date')) === '2027-01-01');
    check('配色は「お正月」', await page.isChecked('input[name=theme][value=shogatsu]'));
    check('飾りは「扇」', await page.isChecked('input[name=deco][value=sensu]'));
    const preset = await page.$$eval('.preset[aria-pressed=true] span', (els) => els.map((e) => e.textContent));
    check('おすすめの「お正月」が選ばれた状態', preset.includes('お正月'), JSON.stringify(preset));

    // イベントを別のものにしてから「お正月」を選び直すと、日付が1月1日に戻る
    await page.check('input[name=event][value=live]');
    await page.fill('#f-date', '2027-03-03');
    await page.dispatchEvent('#f-date', 'change');
    await page.check('input[name=event][value=newyear]');
    await page.waitForTimeout(300);
    check('イベントで「お正月」を選ぶと日付が1月1日になる', (await page.inputValue('#f-date')) === '2027-01-01');
    check('コンソールエラーなし', errors.length === 0, errors.join(' | '));
    await ctx.close();
  }

  // 元日：あけましておめでとう
  {
    const { ctx, page } = await open(browser, '2027-01-01T09:00:00+09:00');
    check('元日もボタンが出る', await page.isVisible('#season-btn'));
    await page.click('#season-btn');
    await page.waitForTimeout(800);
    const label = await page.getAttribute('#card', 'aria-label');
    check('元日は「あけまして おめでとう」', label.includes('本日') && label.includes('あけましておめでとう'), label);
    await ctx.close();
  }

  // 季節外：ボタンは出ない
  {
    const { ctx, page } = await open(browser, '2027-02-01T12:00:00+09:00');
    check('2月はボタンが出ない', !(await page.isVisible('#season-btn')));
    await ctx.close();
  }

  await browser.close();
  console.log(results.join('\n'));
  if (results.some((r) => r.startsWith('FAIL'))) process.exit(1);
})();
