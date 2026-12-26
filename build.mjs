// Builds the site from the Markdown in docs/ (edited with Pages CMS) into dist/.
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, rmSync, cpSync } from 'node:fs'
import { dirname } from 'node:path'
import matter from 'gray-matter'
import { marked } from 'marked'

const host = 'https://' + (process.env.VERCEL_PROJECT_PRODUCTION_URL || 'sumanpdl-resources.vercel.app')
const esc = (s = '') => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const read = f => existsSync(f) ? matter(readFileSync(f, 'utf8')) : { data: {}, content: '' }
const settings = {
  name: 'Er. Suman Paudel', tagline: 'Civil engineering resources', email: '',
  ...(existsSync('docs/settings.json') ? JSON.parse(readFileSync('docs/settings.json', 'utf8')) : {})
}

const day = d => {
  const t = d ? new Date(d) : null
  return t && !isNaN(t) ? t.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : ''
}

function collection(dir) {
  if (!existsSync(`docs/${dir}`)) return []
  return readdirSync(`docs/${dir}`)
    .filter(f => f.endsWith('.md') && f !== 'index.md')
    .map(f => {
      const { data, content } = read(`docs/${dir}/${f}`)
      const slug = f.slice(0, -3)
      return { ...data, title: data.title || slug.replace(/-/g, ' '), url: `/${dir}/${encodeURI(slug)}`, out: `${dir}/${slug}.html`, content }
    })
    .filter(e => !e.draft)
    .sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0) || a.title.localeCompare(b.title))
}

const resources = collection('resources')
const posts = collection('blog')
const pages = collection('pages')

const GROUPS = ['Tools', 'Excel sheets', 'Norms', 'PDFs', 'Software', 'Other']
const groupOf = r => GROUPS.includes(r.category) ? r.category : 'Other'
const idOf = g => g.toLowerCase().replace(/ /g, '-')

const nav = [['/resources/', 'Resources'], ['/blog/', 'Blog'], ['/about', 'About'],
  ...pages.filter(p => p.menu).map(p => [p.url, p.title])]

const urls = []
function page(out, { title, description, body, script = '' }) {
  const path = '/' + out.replace(/(index)?\.html$/, '')
  if (out !== '404.html') urls.push(host + encodeURI(path))
  const full = out === 'index.html' ? `${settings.name}: ${settings.tagline}` : `${title} | ${settings.name}`
  const links = nav.map(([href, text]) => `<a href="${href}"${path.startsWith(href) ? ' aria-current="page"' : ''}>${esc(text)}</a>`).join('')
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(description || settings.tagline)}">
<link rel="canonical" href="${host}${encodeURI(path)}">
<meta property="og:title" content="${esc(full)}">
<meta property="og:description" content="${esc(description || settings.tagline)}">
<link rel="icon" href="/logo.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bitter:wght@500;600;700&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700&display=swap">
<link rel="stylesheet" href="/style.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="wrap top">
  <a class="brand" href="/">${esc(settings.name)}</a>
  <nav aria-label="Main">${links}</nav>
</header>
<main id="main" class="wrap">
${body}
</main>
<footer class="wrap foot">
  <p>© ${new Date().getFullYear()} ${esc(settings.name)}${settings.note ? `. ${esc(settings.note)}` : ''}</p>
  <p>${[
    settings.email && `<a href="mailto:${esc(settings.email)}">${esc(settings.email)}</a>`,
    ...(settings.links || []).filter(l => l && l.url).map(l => `<a href="${esc(l.url)}">${esc(l.label || l.url)}</a>`)
  ].filter(Boolean).join('')}</p>
</footer>
${script}
</body>
</html>
`
  mkdirSync(dirname('dist/' + out), { recursive: true })
  writeFileSync('dist/' + out, html)
}

const row = (r, meta) => `<li data-text="${esc(`${r.title} ${r.description || ''} ${r.category || ''}`.toLowerCase())}">
  <a href="${r.url}"><span class="name">${esc(r.title)}</span>${r.description ? `<span class="desc">${esc(r.description)}</span>` : ''}</a>
  ${meta ? `<span class="meta">${esc(meta)}</span>` : ''}
</li>`
const list = (items, meta) => `<ul class="register">${items.map(i => row(i, meta(i))).join('')}</ul>`

rmSync('dist', { recursive: true, force: true })
mkdirSync('dist', { recursive: true })
if (existsSync('docs/public')) cpSync('docs/public', 'dist', { recursive: true })
cpSync('assets', 'dist', { recursive: true })

// Home
const home = read('docs/index.md').data
const visual = home.image
  ? `<img src="${esc(encodeURI(home.image))}" alt="${esc(home.imageAlt || '')}">`
  : readFileSync('assets/scene.svg', 'utf8')
const icons = {
  Tools: '<path d="M6 27L27 6l5 5-21 21H6zM22 11l5 5"/>',
  'Excel sheets': '<path d="M6 7h26v24H6zM6 15h26M6 23h26M16 7v24"/>',
  Norms: '<path d="M5 30V8l28 22zM12 24v-6l8 6z"/>',
  PDFs: '<path d="M9 5h14l7 7v21H9zM23 5v7h7M14 19h11M14 25h11"/>',
  Software: '<path d="M5 8h28v19H5zM14 33h10M19 27v6M14 14l-4 4 4 4M24 14l4 4-4 4"/>',
  Other: '<path d="M5 10h11l3 4h14v18H5z"/>'
}
const types = GROUPS.map(g => [g, resources.filter(r => groupOf(r) === g).length]).filter(([g, n]) => g !== 'Other' || n)
  .map(([g, n]) => {
    const inner = `<svg viewBox="0 0 38 38" aria-hidden="true">${icons[g]}</svg><span class="name">${g}</span><span class="meta">${n ? `${n} item${n > 1 ? 's' : ''}` : 'Coming soon'}</span>`
    return `<li>${n ? `<a href="/resources/#${idOf(g)}">${inner}</a>` : `<div>${inner}</div>`}</li>`
  }).join('')
page('index.html', {
  title: 'Home', description: home.description,
  body: `<section class="hero">
  <h1>${esc(home.heading || 'Namaste, I’m Suman.')}</h1>
  <div>
    <p class="lead">${esc(home.intro || '')}</p>
    <p class="actions"><a class="button" href="/resources/">${esc(home.button || 'Browse resources')}</a><a class="button ghost" href="/blog/">Read the blog</a></p>
  </div>
</section>
<figure class="visual">${visual}</figure>
<section aria-labelledby="types"><h2 id="types">What you can find here</h2><ul class="types">${types}</ul></section>
<div class="columns">
  <section>
    <h2>Recently added</h2>
    ${resources.length ? list(resources.slice(0, 5), r => r.category) : '<p>The first files are on the way.</p>'}
  </section>
  ${posts.length ? `<section><h2>From the blog</h2>${list(posts.slice(0, 3), p => day(p.date))}</section>` : ''}
</div>`
})

// Resources index
const res = read('docs/resources/index.md').data
page('resources/index.html', {
  title: 'Resources', description: res.description,
  body: `<h1>Resources</h1>
<p class="lead">${esc(res.intro || 'Files and notes, sorted by type.')}</p>
<p class="search"><label for="q">Search resources</label><input id="q" type="search" placeholder="footing, BOQ, IS code"></p>
<p id="none" hidden>Nothing matches that. Try a shorter word.</p>
${GROUPS.map(g => {
    const items = resources.filter(r => groupOf(r) === g)
    return items.length ? `<section class="group" id="${idOf(g)}"><h2>${g}</h2>${list(items, r => day(r.date))}</section>` : ''
  }).join('')}`,
  script: `<script>
const q = document.getElementById('q')
q.addEventListener('input', () => {
  const term = q.value.trim().toLowerCase()
  let shown = 0
  for (const s of document.querySelectorAll('.group')) {
    let here = 0
    for (const li of s.querySelectorAll('li')) { li.hidden = !li.dataset.text.includes(term); if (!li.hidden) here++ }
    s.hidden = !here; shown += here
  }
  document.getElementById('none').hidden = shown > 0 || !term
})
</script>`
})

// Blog index
const blog = read('docs/blog/index.md').data
page('blog/index.html', {
  title: 'Blog', description: blog.description,
  body: `<h1>Blog</h1>
<p class="lead">${esc(blog.intro || 'Notes from site and desk.')}</p>
${posts.length ? list(posts, p => day(p.date)) : '<p>No articles yet.</p>'}`
})

// Individual entries
const article = (e, { back, extra = '' }) => page(e.out, {
  title: e.title, description: e.description,
  body: `<article>
${back ? `<p class="back"><a href="${back[0]}">${back[1]}</a></p>` : ''}
<h1>${esc(e.title)}</h1>
${day(e.date) ? `<p class="date">${day(e.date)}</p>` : ''}
${e.description ? `<p class="lead">${esc(e.description)}</p>` : ''}
${e.image ? `<img class="cover" src="${esc(e.image)}" alt="">` : ''}
${extra}
<div class="prose">${marked.parse(e.content.replace(/<script setup>[\s\S]*?<\/script>/g, ''))}</div>
</article>`
})

for (const r of resources) {
  const buttons = [
    r.file && `<a class="button" href="${esc(encodeURI(r.file))}" download>Download file</a>`,
    r.link && `<a class="button ghost" href="${esc(r.link)}">Open link</a>`
  ].filter(Boolean).join('')
  article(r, { back: [`/resources/#${idOf(groupOf(r))}`, `All ${groupOf(r) === 'Other' ? 'resources' : groupOf(r)}`], extra: buttons && `<p class="actions">${buttons}</p>` })
}
for (const p of posts) article(p, { back: ['/blog/', 'All articles'] })
for (const p of pages) article(p, {})

const about = read('docs/about.md')
article({ title: 'About', ...about.data, out: 'about.html', content: about.content.replace(/^\s*# .*$/m, '') }, {})

page('404.html', { title: 'Page not found', body: '<h1>Page not found</h1><p>The link may be old. <a href="/resources/">Look through the resources</a>.</p>' })

writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u => `<url><loc>${u}</loc></url>`).join('')}</urlset>`)
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${host}/sitemap.xml\n`)
console.log(`Built ${urls.length} pages`)
