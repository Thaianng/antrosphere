// Builds the teardown side site (teardown.antrosphere.space) into dist-teardown/.
//
//   node scripts/build-teardown-site.mjs            # use the pages already in teardown-out/dist
//   node scripts/build-teardown-site.mjs --rebuild  # rebuild every *-live page with the teardown kit first
//
// Each teardown is one offline HTML page (the kit inlines three.js and the models), so the site is static:
// hub at /, one folder per teardown, the rocket family tree at /tien-hoa/. Deploy: npm run deploy:teardown.
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
const SRC = join(ROOT, 'teardown-site')
const OUT = join(ROOT, 'dist-teardown')
const PAGES = join(ROOT, 'teardown-out', 'dist')
const KIT = process.env.TEARDOWN_KIT || join(homedir(), '.claude', 'skills', 'teardown')
const SITE = 'https://teardown.antrosphere.space'
const catalog = JSON.parse(readFileSync(join(SRC, 'catalog.json'), 'utf8'))

if (process.argv.includes('--rebuild')) {
  const dirs = catalog.teardowns.map(d => `./teardown/${d.src}`)
  execFileSync('node', [join(KIT, 'sims', 'build.mjs'), ...dirs], { cwd: ROOT, stdio: 'inherit' })
}

rmSync(OUT, { recursive: true, force: true })
mkdirSync(OUT, { recursive: true })
cpSync(join(SRC, 'public'), OUT, { recursive: true })

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const head = ({ title, desc, path, image }) => `
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${path}">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<meta name="theme-color" content="#02040a">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE}${image}">
<meta property="og:url" content="${SITE}${path}">
<meta name="twitter:card" content="summary_large_image">`

// a small way home that never sits on the console: it fades once the tour starts and comes back on hover / focus
const BACK = `
<style>
#td-home{position:fixed;z-index:2147483000;left:max(10px,env(safe-area-inset-left,0px));top:max(10px,env(safe-area-inset-top,0px));display:inline-flex;align-items:center;gap:8px;height:34px;padding:0 13px 0 10px;border-radius:999px;background:rgba(2,4,10,.78);border:1px solid rgba(200,220,255,.18);color:#e8eef7;font:500 12px/1 'Space Grotesk','Segoe UI',system-ui,sans-serif;letter-spacing:.04em;text-decoration:none;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);opacity:1;transition:opacity .6s}
#td-home.rest{opacity:.28}#td-home:hover,#td-home:focus-visible{opacity:1;outline:1px solid #ff7d45;outline-offset:2px}
#td-home svg{width:15px;height:15px;fill:none;stroke:#ff7d45;stroke-width:1.7}
#td-home.tile{display:block;padding:0;border-radius:0;background:transparent;border:0;backdrop-filter:none;-webkit-backdrop-filter:none;opacity:1;transition:background .25s}
#td-home.tile svg{display:none}
#td-home.tile .lb{position:absolute;left:41%;bottom:9%;font:700 1em/1 'JetBrains Mono','Space Grotesk',monospace;letter-spacing:.12em;color:rgba(255,255,255,.82)}
#td-home.tile:hover,#td-home.tile:focus-visible{background:rgba(0,0,0,.14);outline:2px solid #fff;outline-offset:-2px}
#td-home.tile:hover .lb{color:#fff}
#td-home .lb::before{content:'‹ '}#td-home:not(.tile) .lb::before{content:''}
</style>
<a id="td-home" href="/" aria-label="Về Antrosphere Mổ xẻ"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3.5 5.5 8l4.5 4.5"/></svg><span class="lb">MỔ XẺ</span></a>
<script>(function(){
// on a teardown page the console's orange badge (160 x 89 in its 1600 x 900 layout) is the way home: the link covers it
// and a small "‹ MỔ XẺ" sits in its empty lower right, so nothing floats over the badge; other pages keep the pill
var a=document.getElementById('td-home');if(!a)return;
var tile=null,tries=0;
function place(){
  if(!tile)tile=document.querySelector('div[style*="width:160px;height:89px"]');
  if(!tile){if(++tries<40)return setTimeout(place,250);setTimeout(function(){a.classList.add('rest')},4500);return}
  var r=tile.getBoundingClientRect(),k=r.width/160;
  a.className='tile';
  a.style.cssText='left:'+r.left+'px;top:'+r.top+'px;width:'+r.width+'px;height:'+r.height+'px;font-size:'+(9.5*k)+'px';
}
place();addEventListener('resize',function(){tile&&place()});setInterval(function(){tile&&place()},1500);
})()</script>`

function page(file, meta) {
  let html = readFileSync(file, 'utf8')
  html = html.replace(/<title>[\s\S]*?<\/title>/i, '')
  html = html.replace(/<head([^>]*)>/i, `<head$1>${head(meta)}`)
  html = html.replace(/<\/body>/i, `${BACK}\n</body>`)
  return html
}

const urls = ['/']
for (const d of catalog.teardowns) {
  const file = join(PAGES, `${d.src}.html`)
  if (!existsSync(file)) throw new Error(`missing ${file}: run with --rebuild`)
  const dir = join(OUT, d.slug)
  mkdirSync(dir, { recursive: true })
  const path = `/${d.slug}/`
  writeFileSync(join(dir, 'index.html'), page(file, { title: `${d.name} · Mổ xẻ 3D · Antrosphere`, desc: d.vi, path, image: `/thumbs/${d.thumb}.webp` }))
  urls.push(path)
}

// the family tree was written as an artifact body: give it a document and pin Antrosphere's dark look
const tree = readFileSync(join(ROOT, 'teardown', 'evo-tree', 'tree.html'), 'utf8').replace(/<title>[\s\S]*?<\/title>/i, '')
const treeMeta = { title: 'Cây phả hệ tên lửa 1942 → 2026 · Antrosphere', desc: '65 tên lửa từ V-2 tới Starship, nối với nhau bằng thứ được truyền lại: bản thiết kế, động cơ, ý tưởng. Kèm 9 chu trình động cơ và 12 câu chuyện thừa kế.', path: '/tien-hoa/', image: '/thumbs/og.jpg' }
mkdirSync(join(OUT, 'tien-hoa'), { recursive: true })
writeFileSync(join(OUT, 'tien-hoa', 'index.html'), `<!doctype html>
<html lang="vi" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">${head(treeMeta)}
<style>:root{--bg:#02040a!important;--panel:#080d18!important;--grid:#0f1624!important;--rule:#1c2636!important;--accent:#ff7d45!important}:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}[hidden]{display:none!important}body{padding-top:44px!important}</style>
</head>
<body>
${tree}
${BACK}
</body>
</html>
`)
urls.push('/tien-hoa/')

// the Venera evolution page (a kit-built page that is a document, not a console)
{
  const file = join(PAGES, 'venera-evo-live.html')
  if (!existsSync(file)) throw new Error(`missing ${file}: node <kit>/sims/build.mjs ./teardown/venera-evo-live`)
  mkdirSync(join(OUT, 'venera-tien-hoa'), { recursive: true })
  writeFileSync(join(OUT, 'venera-tien-hoa', 'index.html'), page(file, { title: 'Tiến hoá Venera 1961 → 1985 · Antrosphere', desc: '29 lần Liên Xô phóng tới Sao Kim: hỏng gì, sửa gì. 11 thế hệ tàu đổ bộ dựng 3D, từ quả cầu làm để nổi trên biển tới khinh khí cầu bay trong mây.', path: '/venera-tien-hoa/', image: '/thumbs/vevo.webp' }))
  urls.push('/venera-tien-hoa/')
}

// hub: the catalog goes in the page, so the first paint already has every card
const hub = readFileSync(join(SRC, 'index.html'), 'utf8').replace('<!--CATALOG-->', `<script id="catalog" type="application/json">${JSON.stringify(catalog).replace(/</g, '\\u003c')}</script>`)
writeFileSync(join(OUT, 'index.html'), hub)

writeFileSync(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${SITE}${u}</loc></url>`).join('\n')}
</urlset>
`)
writeFileSync(join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`)
writeFileSync(join(OUT, '404.html'), hub.replace(/<title>[^<]*<\/title>/, '<title>Không tìm thấy · Antrosphere Mổ xẻ</title>'))
console.log(`dist-teardown: hub + ${catalog.teardowns.length} teardowns + family tree`)
