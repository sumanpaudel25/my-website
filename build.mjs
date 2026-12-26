// Builds the site from the Markdown in docs/ (edited with Pages CMS) into dist/.
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, rmSync, cpSync } from 'node:fs'
import { dirname } from 'node:path'
import matter from 'gray-matter'
import { marked } from 'marked'

marked.setOptions({ gfm: true, breaks: false })

const basePath = process.env.SITE_BASE_PATH || ''
const host = (process.env.SITE_URL || 'https://' + (process.env.VERCEL_PROJECT_PRODUCTION_URL || 'sumanpdl-resources.vercel.app')).replace(/\/$/, '') + basePath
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

function collection(dir, rootLevel = false) {
  if (!existsSync(`docs/${dir}`)) return []
  return readdirSync(`docs/${dir}`)
    .filter(f => f.endsWith('.md') && f !== 'index.md')
    .map(f => {
      const { data, content } = read(`docs/${dir}/${f}`)
      const slug = f.slice(0, -3)
      return {
        ...data,
        title: data.title || slug.replace(/-/g, ' '),
        url: rootLevel ? `/${encodeURI(slug)}` : `/${dir}/${encodeURI(slug)}`,
        out: rootLevel ? `${slug}.html` : `${dir}/${slug}.html`,
        content
      }
    })
    .filter(e => !e.draft)
    .sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0) || a.title.localeCompare(b.title))
}

const resources = collection('resources')
const posts = collection('blog')
const pages = collection('pages', true)

// Categories are managed in Pages CMS (docs/categories). A resource stores the category's file name.
const slugOf = v => String(v || '').split('/').pop().replace(/\.md$/, '').trim().toLowerCase().replace(/\s+/g, '-')
const categories = collection('categories')
  .map(c => ({ id: slugOf(c.out.replace(/\.html$/, '')), name: c.title, icon: c.icon, order: c.order ?? 99 }))
  .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name))
const OTHER = { id: 'other', name: 'Other', icon: 'Folder' }
const groupOf = r => categories.find(c => c.id === slugOf(r.category)) || categories.find(c => slugOf(c.name) === slugOf(r.category)) || OTHER
const groups = [...categories, ...(resources.some(r => groupOf(r) === OTHER) ? [OTHER] : [])]

const nav = [['/resources/', 'Resources'], ['/blog/', 'Blog'], ['/about', 'About'],
  ...pages.filter(p => p.menu).map(p => [p.url, p.title])]

const urls = []
const lastmod = {}
// Share image: a prepared 1200x630 copy if there is one, otherwise the page's own image
const shareImage = image => {
  if (/^https:\/\/images\.unsplash\.com/.test(image || '')) return image.split('?')[0] + '?auto=format&fit=crop&w=1200&h=630&fm=jpg&q=80'
  if (/^https?:\/\//i.test(image || '')) return image
  const name = String(image || '').split('/').pop().replace(/\.\w+$/, '').replace(/ /g, '-')
  const og = name && existsSync(`docs/public/og/${name}.jpg`) ? `/og/${name}.jpg` : image || '/og/default.jpg'
  return host + encodeURI(og.startsWith('/') ? og : '/' + og)
}
const json = o => JSON.stringify(o).replace(/</g, '\\u003c')
function page(out, { title, description, image, body, script = '', date, author }) {
  const path = '/' + out.replace(/(index)?\.html$/, '')
  if (out !== '404.html') urls.push(host + encodeURI(path))
  const iso = date && !isNaN(new Date(date)) ? new Date(date).toISOString().slice(0, 10) : ''
  if (iso) lastmod[host + encodeURI(path)] = iso
  const full = out === 'index.html' ? `${settings.name}: ${settings.tagline}` : `${title} | ${settings.name}`
  const socialImage = shareImage(image)
  const sized = socialImage.includes('/og/') || socialImage.includes('w=1200&h=630')
  const url = host + encodeURI(path)
  const person = { '@type': 'Person', name: settings.name, url: host + '/about', jobTitle: 'Civil Engineer' }
  const ld = [{ '@context': 'https://schema.org', '@type': 'WebSite', name: settings.name, alternateName: settings.tagline, url: host + '/', publisher: person }]
  if (out.startsWith('blog/') && out !== 'blog/index.html') ld.push({ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: title, description, image: socialImage, datePublished: iso || undefined, author: { ...person, name: author || settings.name }, mainEntityOfPage: url })
  if (path !== '/') ld.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Home', host + '/'], [title, url]].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) })
  const links = nav.map(([href, text]) => `<a href="${href}"${path.startsWith(href) ? ' aria-current="page"' : ''}>${esc(text)}</a>`).join('')
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<script>(function(){try{var t=localStorage.getItem('site-theme')||'system';var d=t==='system'?matchMedia('(prefers-color-scheme: dark)').matches:t==='dark';document.documentElement.dataset.theme=d?'dark':'light';document.documentElement.dataset.themeChoice=t}catch(e){}})()</script>
<title>${esc(full)}</title>
<meta name="description" content="${esc(description || settings.tagline)}">
<link rel="canonical" href="${host}${encodeURI(path)}">
<meta property="og:title" content="${esc(full)}">
<meta property="og:description" content="${esc(description || settings.tagline)}">
<meta property="og:type" content="${out.startsWith('blog/') && out !== 'blog/index.html' ? 'article' : 'website'}">
<meta property="og:site_name" content="${esc(settings.name)}">
<meta property="og:url" content="${url}">
<meta property="og:locale" content="en_US">
<meta property="og:image" content="${esc(socialImage)}">
<meta property="og:image:alt" content="${esc(title)}">
${sized ? '<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">' : ''}
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(full)}">
<meta name="twitter:description" content="${esc(description || settings.tagline)}">
<meta name="twitter:image" content="${esc(socialImage)}">
<meta name="robots" content="${out === '404.html' ? 'noindex' : 'index, follow, max-image-preview:large'}">
<meta name="author" content="${esc(settings.name)}">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/logo.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-48.png" type="image/png" sizes="48x48">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="alternate" type="application/rss+xml" title="${esc(settings.name)}" href="/feed.xml">
<script type="application/ld+json">${json(ld)}</script>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bitter:wght@500;600;700&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700&display=swap">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/css/all.min.css">
<link rel="stylesheet" href="/style.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="wrap top site-header">
  <a class="brand" href="/" aria-label="${esc(settings.name)} home"><img src="/logo.svg" alt="" width="44" height="44"><span class="brand-copy"><strong>${esc(settings.name)}</strong><small>${esc(settings.tagline)}</small></span></a>
  <button class="mobile-nav-trigger" id="mobile-nav-trigger" type="button" aria-label="Open navigation menu" aria-expanded="false" aria-controls="main-nav"><i class="fa-solid fa-bars" aria-hidden="true"></i></button>
  <nav id="main-nav" aria-label="Main">${links}</nav>
  <div class="theme-switcher" id="theme-switcher">
    <button class="theme-trigger" id="theme-trigger" type="button" aria-haspopup="true" aria-expanded="false" aria-controls="theme-menu" aria-label="Choose color theme">
      <i class="fa-solid fa-circle-half-stroke theme-trigger-icon" aria-hidden="true"></i><span class="theme-trigger-label">System</span><i class="fa-solid fa-chevron-down theme-chevron" aria-hidden="true"></i>
    </button>
    <div class="theme-menu" id="theme-menu" role="group" aria-label="Color theme" hidden>
      <button type="button" data-theme-choice="light"><i class="fa-solid fa-sun" aria-hidden="true"></i><span>Day</span><i class="fa-solid fa-check theme-check" aria-hidden="true"></i></button>
      <button type="button" data-theme-choice="dark"><i class="fa-solid fa-moon" aria-hidden="true"></i><span>Night</span><i class="fa-solid fa-check theme-check" aria-hidden="true"></i></button>
      <button type="button" data-theme-choice="system"><i class="fa-solid fa-desktop" aria-hidden="true"></i><span>System</span><i class="fa-solid fa-check theme-check" aria-hidden="true"></i></button>
    </div>
  </div>
</header>
<button class="mobile-nav-backdrop" id="mobile-nav-backdrop" type="button" aria-label="Close navigation menu" tabindex="-1"></button>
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
<script>
(function(){
  const nav=document.getElementById('main-nav'), navTrigger=document.getElementById('mobile-nav-trigger'), navBackdrop=document.getElementById('mobile-nav-backdrop');
  if(nav&&navTrigger&&navBackdrop){
    function setNavOpen(open){
      nav.classList.toggle('is-open',open);
      document.body.classList.toggle('nav-open',open);
      navTrigger.setAttribute('aria-expanded',String(open));
      navTrigger.setAttribute('aria-label',open?'Close navigation menu':'Open navigation menu');
      navTrigger.querySelector('i').className='fa-solid '+(open?'fa-xmark':'fa-bars');
      navBackdrop.classList.toggle('is-visible',open);
    }
    navTrigger.addEventListener('click',()=>setNavOpen(!nav.classList.contains('is-open')));
    navBackdrop.addEventListener('click',()=>setNavOpen(false));
    nav.addEventListener('click',event=>{if(event.target.closest('a'))setNavOpen(false)});
    document.addEventListener('keydown',event=>{if(event.key==='Escape'&&nav.classList.contains('is-open')){setNavOpen(false);navTrigger.focus()}});
    window.addEventListener('resize',()=>{if(window.innerWidth>760)setNavOpen(false)});
  }
  const root=document.documentElement, wrap=document.getElementById('theme-switcher');
  if(wrap){
    const trigger=document.getElementById('theme-trigger'), menu=document.getElementById('theme-menu');
    const choices=[...menu.querySelectorAll('[data-theme-choice]')];
    const media=matchMedia('(prefers-color-scheme: dark)');
    const labels={light:['fa-sun','Day'],dark:['fa-moon','Night'],system:['fa-circle-half-stroke','System']};
    let choice=root.dataset.themeChoice||'system';
    function applyTheme(value,save){
      choice=value;
      const dark=value==='dark'||(value==='system'&&media.matches);
      root.dataset.theme=dark?'dark':'light';root.dataset.themeChoice=value;
      const [icon,label]=labels[value];
      trigger.querySelector('.theme-trigger-icon').className='fa-solid '+icon+' theme-trigger-icon';
      trigger.querySelector('.theme-trigger-label').textContent=label;
      choices.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.themeChoice===value)));
      if(save)try{localStorage.setItem('site-theme',value)}catch(e){}
    }
    function close(){menu.hidden=true;trigger.setAttribute('aria-expanded','false')}
    trigger.addEventListener('click',()=>{menu.hidden=!menu.hidden;trigger.setAttribute('aria-expanded',String(!menu.hidden))});
    choices.forEach(button=>button.addEventListener('click',()=>{applyTheme(button.dataset.themeChoice,true);close();trigger.focus()}));
    document.addEventListener('click',e=>{if(!wrap.contains(e.target))close()});
    wrap.addEventListener('keydown',e=>{if(e.key==='Escape'){close();trigger.focus()}});
    media.addEventListener?.('change',()=>{if(choice==='system')applyTheme('system',false)});
    applyTheme(choice,false);
  }

})();
</script>
${script}
</body>
</html>
`
  mkdirSync(dirname('dist/' + out), { recursive: true })
  writeFileSync('dist/' + out, html)
}

const row = (r, meta) => `<li data-text="${esc(`${r.title} ${r.description || ''} ${groupOf(r).name}`.toLowerCase())}">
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
const legacyIcons = {
  Pencil: 'fa-pen',
  Table: 'fa-table',
  'Set square': 'fa-ruler-combined',
  Document: 'fa-file-lines',
  Computer: 'fa-computer',
  Folder: 'fa-folder'
}
const iconClass = name => {
  const value = String(name || '').trim()
  const candidate = legacyIcons[value] || value
  return /^fa-[a-z0-9-]+$/.test(candidate) ? candidate : 'fa-folder'
}
const iconMarkup = name => `<i class="fa-solid ${iconClass(name)}" aria-hidden="true"></i>`
const types = groups.map(g => {
  const n = resources.filter(r => groupOf(r) === g).length
  const inner = `${iconMarkup(g.icon)}<span class="name">${esc(g.name)}</span><span class="meta">${n ? `${n} item${n > 1 ? 's' : ''}` : 'Coming soon'}</span>`
  return `<li>${n ? `<a href="/resources/#${encodeURI(g.id)}">${inner}</a>` : `<div>${inner}</div>`}</li>`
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
<div class="columns">
  <section>
    <h2>Recently Added Resources</h2>
    ${resources.length ? `<ul class="register">${resources.slice(0, 5).map(r => `<li><a class="with-media" href="${r.url}"><span class="ico" title="${esc(groupOf(r).name)}">${iconMarkup(groupOf(r).icon)}</span><span><span class="name">${esc(r.title)}</span>${r.description ? `<span class="desc">${esc(r.description)}</span>` : ''}</span></a></li>`).join('')}</ul>` : '<p>The first files are on the way.</p>'}
  </section>
  ${posts.length ? `<section><h2>Newest Articles</h2>${`<ul class="register">${posts.slice(0, 3).map(p => `<li><a class="with-media" href="${p.url}"><img class="thumb" src="${esc(encodeURI(p.image || '/og/default.jpg'))}" alt="" width="72" height="54" loading="lazy"><span><span class="name">${esc(p.title)}</span>${p.description ? `<span class="desc">${esc(p.description)}</span>` : ''}</span></a></li>`).join('')}</ul>`}</section>` : ''}
</div>`
})

// Resources index: category menu, search, and one row per resource
const svg = name => iconMarkup(name)
const fileType = f => (String(f).match(/\.([a-z0-9]{1,5})$/i)?.[1] || 'file').toUpperCase()
const resourceRow = r => {
  const g = groupOf(r)
  return `<li class="item" data-cat="${esc(g.id)}" data-text="${esc(`${r.title} ${r.description || ''} ${g.name}`.toLowerCase())}">
  <span class="ico">${svg(g.icon)}</span>
  <div class="info">
    <h3><a href="${r.url}">${esc(r.title)}</a></h3>
    ${r.description ? `<p>${esc(r.description)}</p>` : ''}
    <p class="tags"><span>${esc(g.name)}</span>${day(r.date) ? `<span>${day(r.date)}</span>` : ''}</p>
  </div>
</li>`
}
const chip = (id, name, icon, n) => `<li><a href="#${encodeURI(id)}" data-id="${esc(id)}">${svg(icon)}<span>${esc(name)}</span><b>${n}</b></a></li>`
const res = read('docs/resources/index.md').data
page('resources/index.html', {
  title: 'Resources', description: res.description,
  body: `<h1>Resources</h1>
<p class="lead">${esc(res.intro || 'Files and notes, sorted by type.')}</p>
<div class="library">
  <aside>
    <input id="q" type="search" placeholder="Search resources" aria-label="Search resources">
    <div class="mobile-category-picker" id="mobile-category-picker">
      <span class="mobile-category-label">Browse by category</span>
      <button class="mobile-category-trigger" id="mobile-category-trigger" type="button" aria-haspopup="true" aria-expanded="false" aria-controls="mobile-category-menu">
        <span class="mobile-category-current-icon">${iconMarkup('fa-layer-group')}</span>
        <span class="mobile-category-current-label">All resources</span>
        <i class="fa-solid fa-chevron-down mobile-category-chevron" aria-hidden="true"></i>
      </button>
      <div class="mobile-category-menu" id="mobile-category-menu" role="group" aria-label="Resource categories" inert>
        <button class="mobile-category-option" type="button" data-id="all" aria-pressed="true">${iconMarkup('fa-layer-group')}<span>All resources</span><i class="fa-solid fa-check mobile-category-check" aria-hidden="true"></i></button>
        ${groups.map(g => `<button class="mobile-category-option" type="button" data-id="${esc(g.id)}" aria-pressed="false">${iconMarkup(g.icon)}<span>${esc(g.name)}</span><i class="fa-solid fa-check mobile-category-check" aria-hidden="true"></i></button>`).join('')}
      </div>
    </div>
    <nav class="desktop-categories" aria-label="Categories"><ul class="cats">
      ${groups.map(g => chip(g.id, g.name, g.icon, resources.filter(r => groupOf(r) === g).length)).join('')}
    </ul></nav>
    <a id="clear-filter" class="clear-filter" href="/resources/" hidden>Clear filter</a>
  </aside>
  <section aria-live="polite">
    <h2 id="heading">All resources</h2>
    <ul class="items">${resources.map(resourceRow).join('')}</ul>
    <p id="none" class="empty"${resources.length ? ' hidden' : ''}>Nothing here yet.</p>
  </section>
</div>`,
  script: `<script>
const q = document.getElementById('q')
const links = [...document.querySelectorAll('.cats a')]
const items = [...document.querySelectorAll('.item')]
const none = document.getElementById('none')
const clearFilter = document.getElementById('clear-filter')
const picker = document.getElementById('mobile-category-picker')
const pickerTrigger = document.getElementById('mobile-category-trigger')
const pickerMenu = document.getElementById('mobile-category-menu')
const pickerOptions = [...pickerMenu.querySelectorAll('.mobile-category-option')]
const currentIcon = pickerTrigger.querySelector('.mobile-category-current-icon')
const currentLabel = pickerTrigger.querySelector('.mobile-category-current-label')
let cat = 'all'
function setPickerOpen(open) {
  picker.classList.toggle('is-open', open)
  pickerTrigger.setAttribute('aria-expanded', String(open))
  pickerMenu.inert = !open
}
function syncPicker() {
  const selected = pickerOptions.find(option => option.dataset.id === cat) || pickerOptions[0]
  currentIcon.innerHTML = selected.querySelector('i').outerHTML
  currentLabel.textContent = selected.querySelector('span').textContent
  for (const option of pickerOptions) option.setAttribute('aria-pressed', String(option.dataset.id === cat))
}
function show() {
  const term = q.value.trim().toLowerCase()
  let n = 0
  for (const li of items) {
    li.hidden = (cat !== 'all' && li.dataset.cat !== cat) || !li.dataset.text.includes(term)
    if (!li.hidden) n++
  }
  for (const a of links) a.setAttribute('aria-current', a.dataset.id === cat)
  syncPicker()
  const current = links.find(a => a.dataset.id === cat)
  document.getElementById('heading').textContent = current ? current.querySelector('span').textContent : 'All resources'
  clearFilter.hidden = cat === 'all'
  none.hidden = n > 0
  none.textContent = term ? 'Nothing matches that search.' : 'Nothing here yet.'
}
function fromHash() {
  const id = decodeURIComponent(location.hash.slice(1))
  cat = links.some(a => a.dataset.id === id) ? id : 'all'
  show()
}
for (const a of links) a.addEventListener('click', e => {
  e.preventDefault()
  cat = a.dataset.id
  history.replaceState(null, '', a.getAttribute('href'))
  show()
})
clearFilter.addEventListener('click', e => {
  e.preventDefault()
  cat = 'all'
  history.replaceState(null, '', location.pathname)
  show()
})
pickerTrigger.addEventListener('click', () => setPickerOpen(!picker.classList.contains('is-open')))
for (const option of pickerOptions) option.addEventListener('click', () => {
  cat = option.dataset.id
  history.replaceState(null, '', cat === 'all' ? location.pathname : '#' + encodeURIComponent(cat))
  setPickerOpen(false)
  show()
  pickerTrigger.focus()
})
document.addEventListener('click', event => {
  if (!picker.contains(event.target)) setPickerOpen(false)
})
picker.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    setPickerOpen(false)
    pickerTrigger.focus()
  }
})
q.addEventListener('input', show)
addEventListener('hashchange', fromHash)
fromHash()
</script>`
})

// Blog index: newest article large, the rest in a grid
const minutes = p => Math.max(1, Math.round(p.content.split(/\s+/).filter(Boolean).length / 200))
const authorOf = p => p.author || 'Er. Suman Paudel'
const card = (p, lead) => `<li class="post${lead ? ' latest' : ''}${p.image ? ' has-image' : ''}" data-text="${esc(`${p.title} ${p.description || ''}`.toLowerCase())}">
  ${p.image ? `<img src="${esc(encodeURI(p.image))}" alt="" loading="lazy">` : ''}
  <div>
    <h2>${esc(p.title)}</h2>
    ${p.description ? `<p>${esc(p.description)}</p>` : ''}
    <p class="tags blog-meta">${day(p.date) ? `<span>${day(p.date)}</span>` : ''} </p><p class="tags blog-meta blog-read-time"><span>${minutes(p)} min read</span></p>
  </div>
  <a class="post-card-link" href="${p.url}" aria-label="Read article: ${esc(p.title)}"></a>
</li>`
const blog = read('docs/blog/index.md').data
page('blog/index.html', {
  title: 'Blog', description: blog.description,
  body: `<div class="pagehead">
  <div><h1>Blog</h1><p class="lead">${esc(blog.intro || 'Notes from site and desk.')}</p></div>
  ${posts.length > 1 ? '<input id="q" type="search" placeholder="Search articles" aria-label="Search articles">' : ''}
</div>
${posts.length ? `<ul class="posts">${posts.map((p, i) => card(p, i === 0)).join('')}</ul>` : '<p class="empty">No articles yet.</p>'}
${posts.length > 6 ? '<nav class="blog-pagination" id="blog-pagination" aria-label="Blog pages"></nav>' : ''}
<p id="none" class="empty" hidden>Nothing matches that search.</p>`,
  script: posts.length > 1 ? `<script>
(() => {
  const cards = [...document.querySelectorAll('.post')]
  const search = document.getElementById('q')
  const none = document.getElementById('none')
  const pagination = document.getElementById('blog-pagination')
  const pageSize = 6
  let currentPage = 1
  function render() {
    const term = search ? search.value.trim().toLowerCase() : ''
    const filtered = cards.filter(card => card.dataset.text.includes(term))
    const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize))
    currentPage = Math.min(currentPage, pageCount)
    const start = (currentPage - 1) * pageSize
    cards.forEach(card => { card.hidden = true })
    filtered.slice(start, start + pageSize).forEach(card => { card.hidden = false })
    none.hidden = filtered.length > 0
    if (!pagination) return
    pagination.innerHTML = ''
    if (pageCount <= 1) { pagination.hidden = true; return }
    pagination.hidden = false
    const addButton = (label, page, disabled, active = false) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = label
      button.disabled = disabled
      if (active) button.setAttribute('aria-current', 'page')
      button.addEventListener('click', () => { currentPage = page; render() })
      pagination.append(button)
    }
    addButton('Previous', currentPage - 1, currentPage === 1)
    for (let page = 1; page <= pageCount; page++) addButton(String(page), page, false, page === currentPage)
    addButton('Next', currentPage + 1, currentPage === pageCount)
  }
  if (search) search.addEventListener('input', () => { currentPage = 1; render() })
  render()
})()
</script>` : ''
})

// Individual entries
const tocSlug = value => String(value || '')
  .replace(/<[^>]*>/g, '')
  .replace(/&[a-z0-9#]+;/gi, '')
  .toLowerCase().trim()
  .replace(/[^\w\s-]/g, '')
  .replace(/\s+/g, '-')
  .replace(/-+/g, '-')
const blogBody = (e, { back, extra = '', after = '' }) => {
  const markdown = e.content.replace(/<script setup>[\s\S]*?<\/script>/g, '')
  const headings = marked.lexer(markdown).filter(token => token.type === 'heading' && token.depth >= 1 && token.depth <= 3)
  const used = new Map()
  const headingItems = headings.map(token => {
    const base = tocSlug(token.text) || 'section'
    const count = used.get(base) || 0
    used.set(base, count + 1)
    return { id: count ? `${base}-${count + 1}` : base, text: token.text, depth: token.depth }
  })
  let headingIndex = 0
  const contentHtml = marked.parse(markdown).replace(/<h([123])([^>]*)>([\s\S]*?)<\/h[123]>/g, (match, level, attrs, inner) => {
    const item = headingItems[headingIndex++]
    return item ? `<h${level}${attrs} id="${item.id}">${inner}</h${level}>` : match
  })
  const tocLinks = headingItems.map(item => `<a class="toc-link toc-level-${item.depth}" href="#${encodeURIComponent(item.id)}" data-toc-id="${item.id}">${esc(item.text)}</a>`).join('')
  const toc = headingItems.length ? `<nav aria-label="On this page">${tocLinks}</nav>` : ''
  const isBlog = e.out.startsWith('blog/')
  const isResource = e.out.startsWith('resources/')
  const isEditorial = isBlog || isResource
  const isAbout = e.out === 'about.html'
  const share = isEditorial ? "<div class=\"share-page\" aria-label=\"Share this page\"><span class=\"share-label\">Share this page</span><div class=\"share-icons\"><a class=\"share-action facebook\" data-share=\"facebook\" href=\"#\" aria-label=\"Share on Facebook\" title=\"Facebook\"><i class=\"fa-brands fa-facebook-f\" aria-hidden=\"true\"></i></a><a class=\"share-action messenger\" data-share=\"messenger\" href=\"#\" aria-label=\"Share on Messenger\" title=\"Messenger\"><i class=\"fa-brands fa-facebook-messenger\" aria-hidden=\"true\"></i></a><a class=\"share-action x-twitter\" data-share=\"x\" href=\"#\" aria-label=\"Share on X\" title=\"X\"><i class=\"fa-brands fa-x-twitter\" aria-hidden=\"true\"></i></a><a class=\"share-action linkedin\" data-share=\"linkedin\" href=\"#\" aria-label=\"Share on LinkedIn\" title=\"LinkedIn\"><i class=\"fa-brands fa-linkedin-in\" aria-hidden=\"true\"></i></a><a class=\"share-action whatsapp\" data-share=\"whatsapp\" href=\"#\" aria-label=\"Share on WhatsApp\" title=\"WhatsApp\"><i class=\"fa-brands fa-whatsapp\" aria-hidden=\"true\"></i></a><a class=\"share-action telegram\" data-share=\"telegram\" href=\"#\" aria-label=\"Share on Telegram\" title=\"Telegram\"><i class=\"fa-brands fa-telegram\" aria-hidden=\"true\"></i></a><button class=\"share-action copy-page-url\" data-share=\"copy\" type=\"button\" aria-label=\"Copy page URL\" title=\"Copy page URL\"><i class=\"fa-solid fa-link\" aria-hidden=\"true\"></i></button></div><span class=\"share-feedback\" aria-live=\"polite\"></span></div>" : ''
  const summary = e.description ? `<p class="lead">${esc(e.description)}</p>` : ''
  return `<div class="${isEditorial ? 'blog-layout' : 'entry-layout'}">
<article${isEditorial ? ' class="blog-article"' : ''}>
${back ? `<p class="back"><a href="${back[0]}"><span class="back-icon" aria-hidden="true">&lt;</span> <span class="back-label">${back[1]}</span></a></p>` : ''}
<h1>${esc(e.title)}</h1>
${!isBlog && day(e.date) ? `<p class="date">${day(e.date)}</p>` : ''}
${isBlog ? `<p class="date">By <a href="/about">${esc(authorOf(e))}</a></p>` : ''}
${share}
${summary}
${isEditorial && toc ? `<details class="mobile-toc"><summary>Table of contents</summary>${toc}</details>` : ''}
${isAbout ? '<div class="about-content">' + (e.image ? '<img class="about-photo" src="' + esc(encodeURI(e.image)) + '" alt="' + esc(e.title || "About") + '">' : '') + '<div class="prose">' + contentHtml + '</div></div>' : (e.image ? '<img class="cover" src="' + esc(e.image) + '" alt="">' : '') + extra + '<div class="prose">' + contentHtml + '</div>'}
${after}
</article>
${isEditorial && toc ? `<aside class="desktop-toc"><p class="toc-title">On this page</p>${toc}</aside>` : ''}
</div>`
}
const article = (e, options) => page(e.out, {
  title: e.title, description: e.description, image: e.image, date: e.date, author: e.author,
  body: blogBody(e, options),
  script: (e.out.startsWith('blog/') || e.out.startsWith('resources/')) ? `<script>
(() => {
  const shareUrl = window.location.href;
  const shareTitle = ${JSON.stringify(e.title)};
  const shareSummary = ${JSON.stringify(e.description || "")};
  const shareText = [shareTitle, shareSummary].filter(Boolean).join(" — ");
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(shareText + " " + shareUrl);
  const destinations = {
    facebook: "https://www.facebook.com/sharer/sharer.php?u=" + encodedUrl,
    messenger: "fb-messenger://share/?link=" + encodedUrl,
    x: "https://twitter.com/intent/tweet?url=" + encodedUrl + "&text=" + encodeURIComponent(shareText),
    linkedin: "https://www.linkedin.com/sharing/share-offsite/?url=" + encodedUrl,
    whatsapp: "https://api.whatsapp.com/send?text=" + encodedText,
    telegram: "https://t.me/share/url?url=" + encodedUrl + "&text=" + encodeURIComponent(shareText)
  };
  document.querySelectorAll("[data-share]").forEach(control => {
    const service = control.dataset.share;
    if (service !== "copy") {
      control.href = destinations[service] || "#";
      control.target = "_blank";
      control.rel = "noopener noreferrer";
      if (service === "messenger") {
        const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
        if (mobile) control.removeAttribute("target");
        else {
          // Messenger has no desktop share link without a Facebook app ID: copy the link and open Messenger
          control.href = "https://www.messenger.com/";
          control.addEventListener("click", () => {
            const feedback = control.closest(".share-page").querySelector(".share-feedback");
            navigator.clipboard?.writeText(shareUrl).then(() => { feedback.textContent = "Link copied. Paste it into your Messenger chat."; }).catch(() => { feedback.textContent = "Copy the address bar link and paste it in Messenger."; });
          });
        }
      }
      return;
    }
    control.addEventListener("click", async () => {
      const feedback = control.closest(".share-page").querySelector(".share-feedback");
      try {
        if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(shareUrl);
        else { const field = document.createElement("textarea"); field.value = shareUrl; field.style.position = "fixed"; field.style.opacity = "0"; document.body.appendChild(field); field.select(); const copied = document.execCommand("copy"); field.remove(); if (!copied) throw new Error("Copy failed"); }
        feedback.textContent = "Page URL copied!";
      } catch { feedback.textContent = "Unable to copy. Please copy the address bar URL."; }
    });
  });
})();
</script>
<script>
window.MathJax = {
  tex: {
    inlineMath: [['\\\\(', '\\\\)']],
    displayMath: [['\\\\[', '\\\\]']],
    processEscapes: true
  },
  options: {
    skipHtmlTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code']
  }
}
</script>
<script defer src="https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js"></script>
<script>
(() => {
  const links = [...document.querySelectorAll('.toc-link')]
  const headings = links.map(link => document.getElementById(link.dataset.tocId)).filter(Boolean)
  if (!('IntersectionObserver' in window) || !headings.length) return
  const observer = new IntersectionObserver(entries => {
    const visible = entries.filter(entry => entry.isIntersecting).sort((a,b) => a.boundingClientRect.top - b.boundingClientRect.top)
    if (!visible.length) return
    const activeId = visible[0].target.id
    links.forEach(link => {
      const active = link.dataset.tocId === activeId
      link.classList.toggle('is-active', active)
      if (active) link.setAttribute('aria-current','location')
      else link.removeAttribute('aria-current')
    })
  }, { rootMargin: '-15% 0px -72% 0px', threshold: 0 })
  headings.forEach(heading => observer.observe(heading))
  links.forEach(link => link.addEventListener('click', () => {
    const target = document.getElementById(link.dataset.tocId)
    if (target) {
      const header = document.querySelector('.site-header')
      const offset = (header?.getBoundingClientRect().height || 0) + 12
      const top = target.getBoundingClientRect().top + window.scrollY - offset
      window.scrollTo({ top: Math.max(0, top), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    }
    const details = link.closest('details')
    if (details) details.open = false
  }))
})()
</script>` : ''
})
for (const r of resources) {
  const buttons = [
    r.file && `<a class="button" href="${esc(encodeURI(r.file))}" download><i class="fa-solid fa-download" aria-hidden="true"></i> Download file</a>`,
    r.link && `<a class="button" href="${esc(r.link)}"><i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i> Open link</a>`
  ].filter(Boolean).join('')
  const g = groupOf(r)
  article(r, { back: [`/resources/#${encodeURI(g.id)}`, `All ${g === OTHER ? 'resources' : esc(g.name)}`], extra: buttons && `<p class="actions">${buttons}</p>` })
}
posts.forEach((p, i) => {
  const more = [[posts[i - 1], 'Newer article'], [posts[i + 1], 'Older article']].filter(([o]) => o)
  article(p, { back: ['/blog/', 'All articles'], after: more.length ? `<nav class="more" aria-label="More articles">${more.map(([o, label]) => `<a href="${o.url}"><span>${label}</span>${esc(o.title)}</a>`).join('')}</nav>` : '' })
})
for (const p of pages) article(p, {})

const about = read('docs/about.md')
article({ title: 'About', ...about.data, out: 'about.html', content: about.content.replace(/^\s*# .*$/m, '') }, {})

page('404.html', { title: 'Page not found', body: '<h1>Page not found</h1><p>The link may be old. <a href="/resources/">Look through the resources</a>.</p>' })

// GitHub project Pages are served from a repository subpath. Prefix root-relative
// asset and navigation URLs only when a base path is explicitly configured.
if (basePath) {
  const prefix = basePath.endsWith('/') ? basePath.slice(0, -1) : basePath
  const rewrite = dir => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const file = `${dir}/${entry.name}`
      if (entry.isDirectory()) { rewrite(file); continue }
      if (!/\.(html|css|js|xml|txt|webmanifest)$/i.test(entry.name)) continue
      const source = readFileSync(file, 'utf8')
      const updated = source
        .replace(/\b(href|src|action|poster)=(["'])\/(?!\/)/g, (_, attr, quote) => `${attr}=${quote}${prefix}/`)
        .replace(/url\((\s*["']?)\/(?!\/)/g, (_, quote) => `url(${quote}${prefix}/`)
      if (updated !== source) writeFileSync(file, updated)
    }
  }
  rewrite('dist')
}

for (const t of existsSync('dist/tools') ? readdirSync('dist/tools') : []) {
  const f = `dist/tools/${t}/index.html`
  writeFileSync(f, readFileSync(f, 'utf8').replaceAll('https://sumanpdl-resources.vercel.app', host))
  urls.push(`${host}/tools/${t}/`)
}
writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u => `<url><loc>${u}</loc>${lastmod[u] ? `<lastmod>${lastmod[u]}</lastmod>` : ''}</url>`).join('')}</urlset>`)
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${host}/sitemap.xml\n`)
writeFileSync('dist/feed.xml', `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${esc(settings.name)}</title><link>${host}/</link><description>${esc(settings.tagline)}</description>${posts.map(p => `<item><title>${esc(p.title)}</title><link>${host}${p.url}</link><guid>${host}${p.url}</guid><description>${esc(p.description || '')}</description></item>`).join('')}</channel></rss>`)
console.log(`Built ${urls.length} pages`)
