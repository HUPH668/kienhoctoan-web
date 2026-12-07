import { siteOrigin } from "./_lib.js";
export function onRequestGet(context) {
  const origin = siteOrigin(context);
  const txt = `User-agent: *
Allow: /
Disallow: /giaovien
Disallow: /giaovien.html
Disallow: /bangphu
Disallow: /bangphu.html

Sitemap: ${origin}/sitemap.xml
`;
  return new Response(txt, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=86400" } });
}
