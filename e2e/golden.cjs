// 公開したデザインの見た目を、カード画像で記録して比べる。
// 共有リンクは名前（id）だけを持ち、見た目は開くたびにコードで描き直すので、描き方が変わると過去のカードも変わる。
// 使い方：npx vite --port 5173 を起動しておき、
//   node e2e/golden.cjs           記録した画像（e2e/golden/）と比べる
//   node e2e/golden.cjs --update  記録を作り直す（新しい名前を足したなど、意図した変更のときだけ）
// 違いが出た画像は e2e/out/golden-diff/ に書き出す。
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:5173';
const DIR = path.join(__dirname, 'golden');
const DIFF = path.join(__dirname, 'out', 'golden-diff');
const UPDATE = process.argv.includes('--update');
/** 1画素の違いとみなす色の差（0〜255）と、許す画素の割合。書体の描き方の細かな揺れは許す */
const PIXEL = 16;
const RATIO = 0.0005;

(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto(BASE + '/');
  const golden = {};
  if (!UPDATE) for (const f of fs.readdirSync(DIR)) golden[f] = fs.readFileSync(path.join(DIR, f)).toString('base64');

  const results = await page.evaluate(async ({ golden, PIXEL, UPDATE }) => {
    const card = await import('/src/card.ts');
    const d = await import('/src/design.ts');
    const base = { caption: ['ひなた', '誕生日まで'], dateText: '2026.12.24（木）', hashtag: '#ひなた生誕祭2026', target: { y: 2026, m: 12, d: 24 } };
    const views = {
      down: { ...base, mode: 'down', days: 13, pre: 'あと', big: '13', unit: '日' },
      today: { ...base, mode: 'today', days: 0, pre: '本日', big: '祝', unit: '' },
      up: { ...base, mode: 'up', days: 1350, caption: ['ひなたを', '推して'], pre: '', big: '1350', unit: '日', hashtag: '#ひなた' },
    };
    const jobs = [];
    for (const l of d.LAYOUTS) for (const t of d.THEMES) jobs.push([`layout-${l.id}-${t.id}`, 'down', { layout: l.id, theme: t.id, color: '#d9467f', font: 'maru', deco: 'none' }]);
    for (const f of d.FONTS) jobs.push([`font-${f.id}`, 'down', { layout: 'big', theme: 'grad', color: '#7a4cc2', font: f.id, deco: 'none' }]);
    for (const x of d.DECOS) jobs.push([`deco-${x.id}`, 'down', { layout: 'hanko', theme: 'yume', color: '#2f62c0', font: 'maru', deco: x.id }]);
    for (const l of d.LAYOUTS) for (const m of ['today', 'up']) jobs.push([`mode-${l.id}-${m}`, m, { layout: l.id, theme: 'check', color: '#e8b80c', font: 'dela', deco: 'star' }]);

    const W = 480, H = 252;
    const full = document.createElement('canvas');
    full.width = card.CARD_W;
    full.height = card.CARD_H;
    const small = document.createElement('canvas');
    small.width = W;
    small.height = H;
    const sctx = small.getContext('2d', { willReadFrequently: true });
    const load = (b64) => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = 'data:image/png;base64,' + b64; });
    const out = [];
    for (const [name, mode, design] of jobs) {
      const file = `${name}.png`;
      await card.ensureFonts(design, views[mode], 20000);
      card.drawCard(full.getContext('2d'), views[mode], design);
      sctx.clearRect(0, 0, W, H);
      sctx.drawImage(full, 0, 0, W, H);
      const png = small.toDataURL('image/png').split(',')[1];
      if (UPDATE) { out.push({ file, png }); continue; }
      if (!golden[file]) { out.push({ file, png, error: '記録がない（新しく足したなら --update）' }); continue; }
      const now = sctx.getImageData(0, 0, W, H).data;
      sctx.clearRect(0, 0, W, H);
      sctx.drawImage(await load(golden[file]), 0, 0);
      const was = sctx.getImageData(0, 0, W, H).data;
      let diff = 0;
      for (let i = 0; i < now.length; i += 4) {
        if (Math.max(Math.abs(now[i] - was[i]), Math.abs(now[i + 1] - was[i + 1]), Math.abs(now[i + 2] - was[i + 2])) > PIXEL) diff++;
      }
      out.push({ file, png, ratio: diff / (W * H) });
    }
    return out;
  }, { golden, PIXEL, UPDATE });

  if (UPDATE) {
    for (const f of fs.readdirSync(DIR)) fs.unlinkSync(path.join(DIR, f));
    for (const r of results) fs.writeFileSync(path.join(DIR, r.file), Buffer.from(r.png, 'base64'));
    console.log(`${results.length} 枚を記録しました → e2e/golden/`);
  } else {
    const bad = results.filter((r) => r.error || r.ratio > RATIO);
    const gone = Object.keys(golden).filter((f) => !results.some((r) => r.file === f));
    if (bad.length) {
      fs.mkdirSync(DIFF, { recursive: true });
      for (const r of bad) fs.writeFileSync(path.join(DIFF, r.file), Buffer.from(r.png, 'base64'));
    }
    console.log(`${results.length - bad.length}/${results.length} 枚が記録どおり`);
    for (const r of bad) console.log(`FAIL ${r.file}：${r.error ?? `${(r.ratio * 100).toFixed(2)}% の画素が違う`}`);
    for (const f of gone) console.log(`FAIL ${f}：記録にあるのに描かれていない（名前を消した？ 消さずに retired にする）`);
    process.exitCode = bad.length || gone.length ? 1 : 0;
  }
  await browser.close();
})();
