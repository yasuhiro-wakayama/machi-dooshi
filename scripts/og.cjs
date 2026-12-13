// 共有用サムネイル public/og.png（1200×630）を、アプリのカード描画そのものでつくる。
// 使い方：npx vite --port 5173 を起動しておき、node scripts/og.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:5173';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto(BASE + '/');
  const data = await page.evaluate(async () => {
    const card = await import('/src/card.ts');
    const view = {
      mode: 'down', days: 13, caption: ['推しの', '「その日」まで'], pre: 'あと', big: '13', unit: '日',
      dateText: '推し色のカウントダウンカード', hashtag: '#まちどおし', target: { y: 2026, m: 1, d: 1 },
    };
    const design = { layout: 'big', theme: 'ai', color: '#d9467f', font: 'mincho', deco: 'none' };
    await card.ensureFonts(design, view, 10000);
    const cv = document.createElement('canvas');
    cv.width = card.CARD_W;
    cv.height = card.CARD_H;
    card.drawCard(cv.getContext('2d'), view, design);
    return cv.toDataURL('image/png');
  });
  fs.writeFileSync(path.join(__dirname, '..', 'public', 'og.png'), Buffer.from(data.split(',')[1], 'base64'));
  console.log('public/og.png');
  await browser.close();
})();
