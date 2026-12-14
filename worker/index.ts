// 配信の入口。中身はすべて dist/ の静的ファイル（ASSETS）で、ここでは転送だけをする。
// 試作中に配った workers.dev のリンクは、本番ドメインの同じページへ（共有リンクの ?d= もそのまま）。

interface Env {
  ASSETS: { fetch(req: Request): Promise<Response> };
}

const HOST = "machi-dooshi.tenohira-kobo.com";

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (url.hostname.endsWith(".workers.dev")) {
      return Response.redirect(`https://${HOST}${url.pathname}${url.search}`, 301);
    }
    return env.ASSETS.fetch(req);
  },
};
