// 全ページを静的HTMLとして事前生成する（SEO対策・高速表示のため）。
// 1) vite build でクライアント用 dist/ を生成
// 2) vite build --ssr でサーバー描画用 dist-ssr/ を生成
// 3) このスクリプトで各URLの HTML・404.html・sitemap.xml・robots.txt を書き出す
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const dist = path.join(root, 'dist');
const base = process.env.BASE_PATH ?? '/Krone_FashionStudyGallery/';
const siteUrl = (process.env.SITE_URL ?? `https://nekokronel.github.io${base}`).replace(/\/$/, '');
const SITE_NAME = 'ファッション総合図鑑';

const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const { render, routes } = await import(pathToFileURL(path.join(root, 'dist-ssr', 'entry-server.js')).href);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function headHtml(head, url) {
  const title = !head || head.title === SITE_NAME ? SITE_NAME : `${head.title}｜${SITE_NAME}`;
  const desc = head?.description ?? '';
  const canonical = siteUrl + (url === '/' ? '/' : url + '/');
  const tags = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(desc)}" />`,
    `<link rel="canonical" href="${esc(canonical)}" />`,
    `<meta property="og:type" content="${url === '/' ? 'website' : 'article'}" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(desc)}" />`,
    `<meta property="og:url" content="${esc(canonical)}" />`,
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta property="og:locale" content="ja_JP" />`,
    `<meta name="twitter:card" content="summary" />`,
  ];
  if (head?.noindex) tags.push('<meta name="robots" content="noindex" />');
  if (head?.jsonLd) tags.push(`<script type="application/ld+json">${JSON.stringify(head.jsonLd).replace(/</g, '\\u003c')}</script>`);
  return tags.join('\n    ');
}

function page(url) {
  const { html, head } = render(url);
  const out = template
    .replace('<!--app-head-->', headHtml(head, url))
    .replace('<div id="root"><!--app-html--></div>', `<div id="root" data-route="${esc(url)}">${html}</div>`);
  return { out, head };
}

const list = routes();
const seen = new Set();
const sitemap = [];
for (const url of list) {
  if (seen.has(url)) throw new Error(`URLが重複しています: ${url}`);
  seen.add(url);
  const { out, head } = page(url);
  const file = url === '/' ? path.join(dist, 'index.html') : path.join(dist, url, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, out);
  if (!head?.noindex) sitemap.push(siteUrl + (url === '/' ? '/' : url + '/'));
}

// GitHub Pages は存在しないURLに 404.html を返す
// data-route を付けないことで、どのURLで表示されてもクライアント側で描画し直す
fs.writeFileSync(path.join(dist, '404.html'), page('/__not_found__').out.replace(/ data-route="[^"]*"/, ''));

fs.writeFileSync(
  path.join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap.map((u) => `  <url><loc>${esc(u)}</loc></url>`).join('\n')}\n</urlset>\n`,
);
fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`);
fs.writeFileSync(path.join(dist, '.nojekyll'), '');
fs.rmSync(path.join(root, 'dist-ssr'), { recursive: true, force: true });
console.log(`事前レンダリング完了: ${list.length}ページ + 404.html / sitemap.xml (${sitemap.length} URL)`);
