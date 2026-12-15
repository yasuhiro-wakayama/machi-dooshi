// 配信の入口。ページそのものは dist/ の静的ファイル（ASSETS）。ここでするのは次の3つだけ。
// 1. 試作中に配った workers.dev のリンクを、本番ドメインの同じページへ転送する（?d= もそのまま）
// 2. 共有リンク（/c?d=...）のHTMLに、そのカード用のプレビュー（タイトル・説明・画像のURL）を書き込む
// 3. プレビュー画像（/og/card.jpg）を作って返す。作り方は og.html（編集画面と同じ card.ts で描く）を
//    Cloudflare のブラウザ（Browser Rendering）で開いて、描けた画像を受け取る。
//    同じカード・同じ日の画像は Cloudflare のキャッシュ（最長2日）から返す。カードの内容をどこかに保存することはしない。
//    作れなかったときは、ふつうの共通画像（/og.png）を返す。

import puppeteer, { type Browser } from "@cloudflare/puppeteer";
import { decodeCountdown, encodeCountdown } from "../src/countdown";
import { diffDays } from "../src/dates";
import { OG_IMAGE_PATH, ogImagePath, parseDayParam, shareMeta, todayJst } from "../src/meta";

interface Fetcher {
  fetch(req: Request | string): Promise<Response>;
}

interface Env {
  ASSETS: Fetcher;
  /** Browser Rendering（wrangler.jsonc の browser）。手元の開発では無い */
  BROWSER?: Fetcher;
}

interface Ctx {
  waitUntil(p: Promise<unknown>): void;
}

declare const caches: { default: { match(req: Request): Promise<Response | undefined>; put(req: Request, res: Response): Promise<void> } };
declare class HTMLRewriter {
  on(selector: string, handlers: { element(el: { setAttribute(n: string, v: string): void; setInnerContent(t: string): void; append(t: string, o?: { html: boolean }): void }): void }): HTMLRewriter;
  transform(res: Response): Response;
}

const HOST = "machi-dooshi.tenohira-kobo.com";
const ORIGIN = `https://${HOST}`;
/** 画像づくりにかける時間の上限。これを超えたら共通画像を返す */
const RENDER_TIMEOUT_MS = 20_000;

export default {
  async fetch(req: Request, env: Env, ctx: Ctx): Promise<Response> {
    const url = new URL(req.url);
    if (url.hostname.endsWith(".workers.dev")) {
      return Response.redirect(`${ORIGIN}${url.pathname}${url.search}`, 301);
    }
    if (url.pathname === OG_IMAGE_PATH) return ogImage(url, env, ctx);
    const res = await env.ASSETS.fetch(req);
    if (url.pathname === "/c" && url.searchParams.has("d")) return withCardMeta(res, url);
    return res;
  },
};

// ---- 2. 共有リンクのプレビュー ----

function withCardMeta(res: Response, url: URL): Response {
  if (res.status !== 200 || !(res.headers.get("content-type") ?? "").includes("text/html")) return res;
  const c = decodeCountdown(url.searchParams.get("d") ?? "");
  if (!c) return res;
  const today = todayJst();
  const { title, description } = shareMeta(c, today);
  const image = `${ORIGIN}${ogImagePath(c, today)}`;
  const pageUrl = `${ORIGIN}/c?d=${encodeCountdown(c)}`;
  const content = (value: string) => ({ element: (el: { setAttribute(n: string, v: string): void }) => el.setAttribute("content", value) });

  const out = new HTMLRewriter()
    .on("title", { element: (el) => el.setInnerContent(`${title}｜まちどおし`) })
    .on('meta[property="og:title"]', content(title))
    .on('meta[property="og:description"]', content(description))
    .on('meta[property="og:url"]', content(pageUrl))
    .on('meta[property="og:image"]', content(image))
    .on("head", {
      element: (el) =>
        el.append(
          `<meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" />` +
            `<meta property="og:image:alt" content="${escapeAttr(title)}" />`,
          { html: true },
        ),
    })
    .transform(res);
  // 日数は日ごとに変わるので、前の日のHTMLを使い回させない
  const headers = new Headers(out.headers);
  headers.delete("etag");
  headers.set("cache-control", "no-cache");
  return new Response(out.body, { status: out.status, headers });
}

function escapeAttr(s: string): string {
  return s.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
}

// ---- 3. プレビュー画像 ----

async function ogImage(url: URL, env: Env, ctx: Ctx): Promise<Response> {
  const c = decodeCountdown(url.searchParams.get("d") ?? "");
  const day = parseDayParam(url.searchParams.get("t"));
  // 画像はシェアされたその日に読まれる。かけ離れた日付は作らない（Browser Rendering の使いすぎを防ぐ）
  if (!c || !day || Math.abs(diffDays(todayJst(), day)) > 1 || !env.BROWSER) return fallback(env);

  // 同じカード・同じ日なら、書き方が違っても同じ画像
  const key = new Request(`${ORIGIN}${ogImagePath(c, day)}`);
  const hit = await caches.default.match(key);
  if (hit) return hit;

  try {
    const jpg = await withTimeout(renderCard(env.BROWSER, `${url.origin}/og?d=${encodeCountdown(c)}&t=${url.searchParams.get("t")}`), RENDER_TIMEOUT_MS);
    const res = new Response(jpg, {
      headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=172800" },
    });
    ctx.waitUntil(caches.default.put(key, res.clone()));
    return res;
  } catch (err) {
    console.error("og render failed", String(err));
    return fallback(env);
  }
}

/** 共通のプレビュー画像。作れなかったときの代わりなので、長くは覚えさせない */
async function fallback(env: Env): Promise<Response> {
  const base = await env.ASSETS.fetch(`${ORIGIN}/og.png`);
  const headers = new Headers(base.headers);
  headers.set("cache-control", "public, max-age=300");
  headers.delete("etag");
  return new Response(base.body, { status: base.status, headers });
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([p, new Promise<T>((_, reject) => setTimeout(() => reject(new Error("timeout")), ms))]);
}

/** 起動中のブラウザが空いていれば使い回す（起動は遅く、1日に使える時間も限られている） */
async function openBrowser(binding: Fetcher): Promise<Browser> {
  try {
    const sessions = await puppeteer.sessions(binding as never);
    const free = sessions.find((s) => !s.connectionId);
    if (free) return await puppeteer.connect(binding as never, free.sessionId);
  } catch {
    // 使い回せなければ新しく起動する
  }
  return puppeteer.launch(binding as never, { keep_alive: 60_000 });
}

async function renderCard(binding: Fetcher, pageUrl: string): Promise<Uint8Array> {
  const browser = await openBrowser(binding);
  try {
    const page = await browser.newPage();
    try {
      await page.setViewport({ width: 1200, height: 630 });
      // アクセス解析のビーコンは読ませない（裏で開くページを閲覧数に数えない）
      await page.setRequestInterception(true);
      page.on("request", (r) => (/cloudflareinsights\.com/.test(r.url()) ? r.abort() : r.continue()));
      await page.goto(pageUrl, { waitUntil: "domcontentloaded", timeout: 15_000 });
      await page.waitForFunction("window.__og", { timeout: 15_000 });
      const data = (await page.evaluate("window.__og")) as string;
      const prefix = "data:image/jpeg;base64,";
      if (!data.startsWith(prefix)) throw new Error("card did not render");
      return Uint8Array.from(atob(data.slice(prefix.length)), (ch) => ch.charCodeAt(0));
    } finally {
      await page.close();
    }
  } finally {
    // 閉じずに切り離して、次の画像づくりで使い回す
    browser.disconnect();
  }
}
