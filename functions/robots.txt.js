import { siteOrigin, oldHost } from "./_lib.js";
const HEADERS = { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=86400" };
export async function onRequestHead(context) {
  const moved = await oldHost(context); if (moved) return moved;
  return new Response(null, { status: 200, headers: HEADERS });
}
export async function onRequestGet(context) {
  const moved = await oldHost(context); if (moved) return moved;
  const origin = siteOrigin(context);
  const txt = `User-agent: *
Allow: /
Disallow: /giaovien
Disallow: /giaovien.html
Disallow: /bangphu
Disallow: /bangphu.html

Sitemap: ${origin}/sitemap.xml
`;
  return new Response(txt, { headers: HEADERS });
}
