// ビルド成果物（dist/）のスモークテスト：npm run build:site の後に実行
// - 主要ページ・404・sitemap・robots.txt の存在
// - 各ページの title / description / canonical / 本文の有無
// - サイト内リンクがすべて実在するページを指していること（リンク切れ検出）
import fs from 'node:fs';
import path from 'node:path';

const dist = path.resolve('dist');
const base = (process.env.BASE_PATH || '/Krone_FashionStudyGallery/').replace(/\/?$/, '/');
const errors = [];
const fail = (m) => errors.push(m);

if (!fs.existsSync(dist)) {
  console.error('dist/ がありません。先に npm run build:site を実行してください。');
  process.exit(1);
}
for (const f of ['index.html', '404.html', 'sitemap.xml', 'robots.txt', '.nojekyll', 'favicon.svg']) {
  if (!fs.existsSync(path.join(dist, f))) fail(`${f} がありません`);
}

const pages = [];
(function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) {
      if (name !== 'assets') walk(p);
    } else if (name === 'index.html') pages.push(p);
  }
})(dist);

const required = ['', 'styles/', 'terms/', 'items/', 'techniques/', 'trends/', 'trends/archive/', 'search/', 'mypage/', 'random/', 'beginners/', 'about/', 'styles/gothic/', 'techniques/color-count-balance/', 'hairstyles/', 'hairstyles/twin-tail/', 'makeup/', 'makeup/jirai-makeup/'];
for (const r of required) if (!fs.existsSync(path.join(dist, r, 'index.html'))) fail(`必須ページがありません: /${r}`);

const exists = (urlPath) => {
  const rel = decodeURIComponent(urlPath.slice(base.length)).replace(/[?#].*$/, '');
  if (rel === '' || rel.endsWith('/')) return fs.existsSync(path.join(dist, rel, 'index.html'));
  return fs.existsSync(path.join(dist, rel));
};

let links = 0;
for (const file of [...pages, path.join(dist, '404.html')]) {
  const rel = path.relative(dist, file);
  const html = fs.readFileSync(file, 'utf8');
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '';
  if (!title || /undefined|null/.test(title)) fail(`${rel}: title が不正 "${title}"`);
  if (!/<meta name="description" content="[^"]{10,}"/.test(html)) fail(`${rel}: description がありません`);
  if (!rel.startsWith('404') && !/<link rel="canonical" href="https:\/\//.test(html)) fail(`${rel}: canonical がありません`);
  if (!/<div id="root"(?: data-route="[^"]*")?>\s*<[a-z]/.test(html)) fail(`${rel}: 事前描画された本文がありません`);
  if (html.includes('�')) fail(`${rel}: 文字化け（U+FFFD）`);
  for (const m of html.matchAll(/href="([^"]+)"/g)) {
    const href = m[1].replace(/&amp;/g, '&');
    if (!href.startsWith(base)) continue;
    links++;
    if (!exists(href)) fail(`${rel}: リンク切れ ${href}`);
  }
}

const sitemap = fs.readFileSync(path.join(dist, 'sitemap.xml'), 'utf8');
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
for (const l of locs) if (!exists(l)) fail(`sitemap のURLに対応するページがありません: ${l}`);

if (errors.length) {
  for (const e of errors.slice(0, 50)) console.error(`✖ ${e}`);
  console.error(`サイトのスモークテスト失敗: ${errors.length}件`);
  process.exit(1);
}
console.log(`✔ サイトのスモークテストOK: ${pages.length}ページ / サイト内リンク ${links}件 / sitemap ${locs.length}件`);
