// デザインの見本帳：おすすめ・配色・書体・飾りを、アプリのカード描画そのもので画像にする。
// 使い方：npx vite --port 5173 を起動しておき、node scripts/gallery.cjs 出力先
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:5173';
const OUT = process.argv[2] || path.join(__dirname, '..', 'e2e', 'out', 'gallery');
fs.mkdirSync(OUT, { recursive: true });

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto(BASE + '/');
  const list = await page.evaluate(async () => {
    const card = await import('/src/card.ts');
    const d = await import('/src/design.ts');
    const view = {
      mode: 'down', days: 13, caption: ['ひなた', '誕生日まで'], pre: 'あと', big: '13', unit: '日',
      dateText: '2026.12.24（木）', hashtag: '#ひなた生誕祭2026', target: { y: 2026, m: 12, d: 24 },
    };
    const jobs = [];
    const add = (group, name, design) => jobs.push({ group, name, design });
    for (const color of ['#d9467f', '#1f9fc9', '#e8b80c']) d.PRESETS.forEach((p) => add(`preset-${color.slice(1)}`, p.name, { ...p.design, color }));
    for (const o of d.OSHI_COLORS) add('color', o.label, { layout: 'center', theme: 'grad', color: o.color, font: 'dela', deco: 'kira' });
    for (const t of d.THEMES) add('theme', t.label, { layout: 'center', theme: t.id, color: '#7a4cc2', font: 'dela', deco: 'kira' });
    for (const f of d.FONTS) add('font', f.label, { layout: 'big', theme: 'grad', color: '#d9467f', font: f.id, deco: 'none' });
    for (const x of d.DECOS) add('deco', x.label, { layout: 'hanko', theme: 'yume', color: '#2f62c0', font: 'mochiy', deco: x.id });
    const out = [];
    for (const [i, j] of jobs.entries()) {
      await card.ensureFonts(j.design, view, 15000);
      const cv = document.createElement('canvas');
      cv.width = card.CARD_W;
      cv.height = card.CARD_H;
      card.drawCard(cv.getContext('2d'), view, j.design);
      out.push({ ...j, file: `${j.group}-${i}.webp`, data: cv.toDataURL('image/webp', 0.88) });
    }
    return out;
  });
  for (const j of list) fs.writeFileSync(path.join(OUT, j.file), Buffer.from(j.data.split(',')[1], 'base64'));
  fs.writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(list.map(({ data, ...j }) => j), null, 1));
  console.log(list.length, 'images ->', OUT);
  await browser.close();
})();
