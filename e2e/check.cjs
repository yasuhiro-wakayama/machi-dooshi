// ブラウザでの動作確認：画面のスクリーンショットと、型×モードの全組み合わせのカード画像を e2e/out/ に出す。
// 使い方：npm run build && npx vite preview --port 4173 を起動しておき、node e2e/check.cjs
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const OUT = process.env.OUT || path.join(__dirname, 'out');
const BASE = process.env.BASE || 'http://localhost:4173';
fs.mkdirSync(OUT, { recursive: true });

const results = [];
const check = (name, ok, extra = '') => results.push(`${ok ? 'PASS' : 'FAIL'} ${name} ${extra}`);

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true });
  // Xの投稿画面は開かず、開こうとしたURLだけ確かめる
  await ctx.route(/^https:\/\/(twitter|x)\.com\//, (r) => r.fulfill({ contentType: 'text/html', body: 'X' }));
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));

  // 日付を固定（2026-12-11 の昼）
  await page.clock.install({ time: new Date('2026-12-11T12:00:00+09:00') });
  await page.goto(BASE + '/');
  await page.evaluate(() => document.fonts.ready);
  await page.fill('#f-name', 'ひなた');
  await page.fill('#f-date', '2001-12-24');
  await page.dispatchEvent('#f-date', 'change');
  await page.waitForTimeout(1500);
  const label = await page.getAttribute('#card', 'aria-label');
  check('カード：誕生日まであと13日', label.includes('あと13日'), label);
  await page.screenshot({ path: `${OUT}/1-desktop.png`, fullPage: true });

  // 型×モード×書体の組み合わせをカード画像として保存
  const modes = { down: '2001-12-24', today: '2001-12-11', up: null };
  for (const [mode, date] of Object.entries(modes)) {
    if (mode === 'up') {
      await page.check('input[name=event][value=oshi]');
      await page.fill('#f-date', '2023-04-01');
    } else {
      await page.check('input[name=event][value=birthday]');
      await page.fill('#f-date', date);
    }
    await page.dispatchEvent('#f-date', 'change');
    for (const layout of ['big', 'center', 'cal', 'hanko']) {
      for (const [theme, font, deco] of [['grad', 'dela', 'kira'], ['comic', 'mochiy', 'confetti'], ['check', 'hachi', 'flower'], ['neon', 'rampart', 'note'], ['yume', 'yusei', 'heart'], ['ai', 'dot', 'star']]) {
        await page.evaluate(({ layout, theme, font, deco }) => {
          for (const [n, v] of Object.entries({ layout, theme, font, deco })) {
            const el = document.querySelector(`input[name=${n}][value=${v}]`);
            el.checked = true;
            el.dispatchEvent(new Event('change', { bubbles: true }));
          }
        }, { layout, theme, font, deco });
        await page.waitForTimeout(400);
        const data = await page.evaluate(() => document.querySelector('#card').toDataURL('image/png'));
        fs.writeFileSync(`${OUT}/card-${mode}-${layout}-${theme}.png`, Buffer.from(data.split(',')[1], 'base64'));
      }
    }
  }

  // 共有URL：開いた人にも同じ内容が出る
  await page.check('input[name=event][value=birthday]');
  await page.fill('#f-date', '2001-12-24');
  await page.dispatchEvent('#f-date', 'change');
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.click('[data-action=copy-link]');
  const url = await page.evaluate(() => navigator.clipboard.readText());
  check('共有URLの形', /\/c\?d=[A-Za-z0-9_-]+$/.test(url), url);
  const p2 = await ctx.newPage();
  await p2.clock.install({ time: new Date('2026-12-11T12:00:00+09:00') });
  await p2.goto(url);
  await p2.waitForTimeout(800);
  check('共有URLを開くと動くカードのページ', (await p2.getAttribute('#v-main [role=img]', 'aria-label')).includes('ひなた誕生日まで あと13日'));
  // 「このカードをもとにつくる」でエディタに同じ内容が入る
  await p2.click('#v-remix');
  await p2.waitForURL(/\/\?d=/);
  await p2.waitForTimeout(500);
  check('もとにつくる：エディタに同じカード', (await p2.getAttribute('#card', 'aria-label')).includes('ひなた誕生日まで あと13日'));
  check('もとにつくる：お知らせ', await p2.isVisible('#shared-note'));
  check('ボタンは「Xに投稿」が先頭', (await page.locator('.preview .actions .btn').first().textContent()) === 'Xに投稿');

  // 画像の保存（ダウンロード）
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('[data-action=save-image]')]);
  check('画像のファイル名', dl.suggestedFilename() === 'machidooshi-2026-12-24.png', dl.suggestedFilename());
  const [ics] = await Promise.all([page.waitForEvent('download'), page.click('[data-action=add-calendar]')]);
  const icsText = fs.readFileSync(await ics.path(), 'utf8');
  check('ics', icsText.includes('RRULE:FREQ=YEARLY') && icsText.includes('SUMMARY:ひなた 誕生日'));

  // Xに投稿
  const [popup] = await Promise.all([page.waitForEvent('popup'), page.click('[data-action=post-x]')]);
  await popup.waitForLoadState();
  const xurl = new URL(popup.url());
  check('Xの投稿文', (xurl.searchParams.get('text') || '').startsWith('ひなたの誕生日まで、あと13日！'), xurl.searchParams.get('text'));
  await popup.close();

  // マイリスト
  await page.click('[data-action=save-list]');
  await page.click('[data-action=open-list]');
  check('マイリストに1件', (await page.locator('.list-item').count()) === 1);
  await page.screenshot({ path: `${OUT}/2-list.png` });
  await page.click('[data-action=close-list]');

  // 動きを見る（スマホ／パソコン）
  await page.click('[data-action=open-motion]');
  await page.waitForTimeout(1800);
  const mf = page.frameLocator('#motion-frame');
  check('動きを見る：見本にカードが出る', (await mf.locator('#v-main [role=img]').getAttribute('aria-label')).includes('あと13日'));
  check('動きを見る：ボタン類は隠れる', !(await mf.locator('#v-actions').isVisible()));
  await page.screenshot({ path: `${OUT}/4-motion-phone.png` });
  await page.check('input[name=motion-size][value=pc]');
  await page.waitForTimeout(1800);
  const dev = await page.locator('#motion-device').boundingBox();
  check('動きを見る：パソコンは横長', dev.width > dev.height, `${dev.width}x${dev.height}`);
  await page.screenshot({ path: `${OUT}/4-motion-pc.png` });
  await page.click('[data-action=close-motion]');
  check('動きを見る：閉じる', !(await page.isVisible('#motion-dialog')));

  // 再読み込みで続きから
  await page.reload();
  await page.waitForTimeout(500);
  check('再読み込みで名前が残る', (await page.inputValue('#f-name')) === 'ひなた');

  // スマホ幅
  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const mp = await mobile.newPage();
  await mp.clock.install({ time: new Date('2026-12-11T12:00:00+09:00') });
  await mp.goto(url);
  await mp.waitForTimeout(1500);
  const overflow = await mp.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  check('スマホ幅で横にはみ出さない', !overflow);
  await mp.screenshot({ path: `${OUT}/3-mobile.png`, fullPage: true });
  await mp.goto(BASE + '/');
  await mp.waitForTimeout(1000);
  await mp.screenshot({ path: `${OUT}/3-mobile-editor.png` });
  await mp.click('[data-action=open-motion]');
  await mp.waitForTimeout(1800);
  await mp.screenshot({ path: `${OUT}/3-mobile-motion.png` });

  check('コンソールエラーなし', errors.length === 0, errors.join(' | '));
  console.log(results.join('\n'));
  await browser.close();
})();
