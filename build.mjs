// Builds the site from the Markdown in docs/ (edited with Pages CMS) into dist/.
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, rmSync, cpSync } from 'node:fs'
import { dirname } from 'node:path'
import { createHash } from 'node:crypto'
import matter from 'gray-matter'
import { marked } from 'marked'

marked.setOptions({ gfm: true, breaks: false })

const basePath = process.env.SITE_BASE_PATH || ''
const host = (process.env.SITE_URL || 'https://' + (process.env.VERCEL_PROJECT_PRODUCTION_URL || 'sumanpdl-resources.vercel.app')).replace(/\/$/, '') + basePath
const esc = (s = '') => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const styleVersion = createHash('sha1').update(readFileSync('assets/style.css')).digest('hex').slice(0, 8)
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
        // An uploaded cover wins over a pasted web link
        image: data.image || data.imageUrl,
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

const nav = [['/', 'Home'], ['/resources/', 'Resources'], ['/blog/', 'Blog'], ['/about', 'About'],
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
// Tells search engines that every page belongs to the same person
const aboutData = read('docs/about.md').data
const plainName = settings.name.replace(/^Er\.?\s+/i, '')
const person = {
  '@type': 'Person', '@id': host + '/about#person', name: settings.name,
  alternateName: [plainName, `Civil Engineer ${plainName}`, `Engineer ${plainName}`],
  url: host + '/about', jobTitle: aboutData.role || 'Civil Engineer',
  description: aboutData.description,
  image: aboutData.image ? host + encodeURI(aboutData.image) : undefined,
  nationality: { '@type': 'Country', name: 'Nepal' },
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'Purwanchal Campus, Institute of Engineering, Dharan' },
  knowsAbout: ['Civil engineering', 'Structural analysis', 'Building design', 'Foundation design', 'Rate analysis'],
  sameAs: (aboutData.social || []).map(l => l?.url || '').filter(u => /^https:/.test(u) && !u.startsWith(host) && !u.includes('wa.me'))
}
function page(out, { title, seoTitle, description, image, body, script = '', date, author }) {
  const path = '/' + out.replace(/(index)?\.html$/, '')
  if (out !== '404.html') urls.push(host + encodeURI(path))
  const iso = date && !isNaN(new Date(date)) ? new Date(date).toISOString().slice(0, 10) : ''
  if (iso) lastmod[host + encodeURI(path)] = iso
  const full = out === 'index.html' ? `${settings.name} | Civil Engineer in Nepal, Official Website`
    : out === 'about.html' ? `About ${settings.name}, Civil Engineer`
    : `${seoTitle || title} | ${settings.name}`
  const socialImage = shareImage(image)
  const sized = socialImage.includes('/og/') || socialImage.includes('w=1200&h=630')
  const url = host + encodeURI(path)
  const ld = [{ '@context': 'https://schema.org', '@type': 'WebSite', '@id': host + '/#website', name: settings.name, alternateName: [plainName, `${plainName} Official Website`, 'sumanpdl.com.np'], url: host + '/', publisher: { '@id': person['@id'] } }, { '@context': 'https://schema.org', ...person }]
  if (path === '/about') ld.push({ '@context': 'https://schema.org', '@type': 'ProfilePage', url, mainEntity: { '@id': person['@id'] } })
  if (out.startsWith('blog/') && out !== 'blog/index.html') ld.push({ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: title, description, image: socialImage, datePublished: iso || undefined, author: !author || author === settings.name ? { '@id': person['@id'], '@type': 'Person', name: settings.name, url: person.url } : { '@type': 'Person', name: author }, mainEntityOfPage: url })
  if (path !== '/') ld.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Home', host + '/'], [title, url]].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) })
  const links = nav.map(([href, text]) => `<a href="${href}"${(href === '/' ? path === '/' : path === href || path.startsWith(href.endsWith('/') ? href : href + '/')) ? ' aria-current="page"' : ''}>${esc(text)}</a>`).join('')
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
<link rel="stylesheet" href="/style.css?v=${styleVersion}">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="wrap top site-header">
  <a class="brand" href="/" aria-label="${esc(settings.name)} home"><img src="/logo.svg" alt="" width="44" height="44"><span class="brand-copy"><strong>${esc(settings.name)}</strong><small>${esc(settings.tagline)}</small></span></a>
  <button class="mobile-nav-trigger" id="mobile-nav-trigger" type="button" aria-label="Open navigation menu" aria-expanded="false" aria-controls="main-nav"><i class="fa-solid fa-bars" aria-hidden="true"></i></button>
  <nav id="main-nav" aria-label="Main">${links}</nav>
  <div class="theme-switcher" id="theme-switcher">
    <button class="theme-trigger" id="theme-trigger" type="button" aria-haspopup="true" aria-expanded="false" aria-controls="theme-menu" aria-label="Choose color theme">
      <i class="fa-solid fa-circle-half-stroke theme-trigger-icon" aria-hidden="true"></i>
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
<script>
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
</script>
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
const viewKey = entry => `${entry.out.startsWith('blog/') ? 'blog' : 'resource'}-${entry.out.split('/').pop().replace(/\.html$/, '')}`
const viewBadge = entry => `<span class="view-count" data-view-key="${esc(viewKey(entry))}" aria-label="Views"><i class="fa-regular fa-eye" aria-hidden="true"></i> <span data-view-value>…</span></span>`
const viewCounterListScript = `<script>
(() => {
  const format = value => {
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0) return '0';
    if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
    if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
    return Math.floor(n).toLocaleString();
  };
  let sequence = 0;
  document.querySelectorAll('[data-view-key]').forEach(element => {
    const callbackName = '__sumanViewCount' + sequence++;
    const script = document.createElement('script');
    const cleanup = () => { delete window[callbackName]; script.remove(); };
    window[callbackName] = result => {
      const value = element.querySelector('[data-view-value]');
      if (value && result && typeof result.value !== 'undefined') value.textContent = format(result.value);
      else element.hidden = true;
      cleanup();
    };
    script.onerror = () => { element.hidden = true; cleanup(); };
    script.src = 'https://counterapi.com/api/sumanpdl.com.np/view/' + encodeURIComponent(element.dataset.viewKey) + '?readOnly=true&callback=' + callbackName;
    document.head.appendChild(script);
  });
})();
</script>`
const resourceRow = r => {
  const g = groupOf(r)
  return `<li class="item" data-cat="${esc(g.id)}" data-title="${esc(r.title.toLowerCase())}" data-date="${esc(r.date || '')}" data-text="${esc(`${r.title} ${r.description || ''} ${g.name}`.toLowerCase())}">
  <span class="ico">${svg(g.icon)}</span>
  <div class="info">
    <h3><a href="${r.url}">${esc(r.title)}</a></h3>
    ${r.description ? `<p>${esc(r.description)}</p>` : ''}
    <p class="tags"><span>${esc(g.name)}</span>${day(r.date) ? `<span>${day(r.date)}</span>` : ''}${viewBadge(r)}</p>
  </div>
</li>`
}
const chip = (id, name, icon, n) => `<li><a href="#${encodeURI(id)}" data-id="${esc(id)}">${svg(icon)}<span>${esc(name)}</span><b>${n}</b></a></li>`
const stroke = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`
const ui = {
  search: stroke('M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM20 20l-4-4'),
  filter: stroke('M4 5h16l-6 7v6l-4 2v-8Z'),
  sort: stroke('M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4'),
  list: stroke('M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01'),
  grid: stroke('M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h6v6h-6Z')
}
const res = read('docs/resources/index.md').data
page('resources/index.html', {
  title: 'Resources', seoTitle: 'Civil Engineering Resources: Tools, Excel Sheets, Norms and PDFs', description: res.description,
  body: `<h1>Resources</h1>
<p class="lead">${esc(res.intro || 'Files and notes, sorted by type.')}</p>
<div class="rt" role="search" aria-label="Filter and display resources">
  <label class="rt-search">${ui.search}<input id="q" type="search" placeholder="Search…" aria-label="Search resources" autocomplete="off"></label>
  <label class="rt-select" title="Category">${ui.filter}<select id="category-filter" aria-label="Filter by category"><option value="all">All categories</option>${groups.map(g => `<option value="${esc(g.id)}">${esc(g.name)}</option>`).join('')}</select></label>
  <label class="rt-select" title="Sort by">${ui.sort}<select id="sort-order" aria-label="Sort resources"><option value="date-desc">Newest first</option><option value="date-asc">Oldest first</option><option value="name-asc">Name A–Z</option><option value="name-desc">Name Z–A</option></select></label>
  <div class="rt-seg" role="group" aria-label="View"><button type="button" data-view="list" aria-pressed="true" aria-label="List view" title="List view">${ui.list}</button><button type="button" data-view="grid" aria-pressed="false" aria-label="Grid view" title="Grid view">${ui.grid}</button></div>
  <div class="rt-seg rt-sizes" role="group" aria-label="Size"><button type="button" data-size="small" aria-pressed="false" aria-label="Small size" title="Small">S</button><button type="button" data-size="medium" aria-pressed="true" aria-label="Medium size" title="Medium">M</button><button type="button" data-size="large" aria-pressed="false" aria-label="Large size" title="Large">L</button></div>
</div>
<div class="resource-library">
  <section aria-live="polite">
    <div class="resource-results-heading"><h2 id="heading">All resources</h2><span id="result-count">${resources.length} items</span></div>
    <ul class="items">${resources.map(resourceRow).join('')}</ul>
    <p id="none" class="empty"${resources.length ? ' hidden' : ''}>Nothing here yet.</p>
  </section>
</div>`,
  script: `<script>
(() => {
  const search=document.getElementById('q');
  const category=document.getElementById('category-filter');
  const sort=document.getElementById('sort-order');
  const list=document.querySelector('.resource-library .items');
  const none=document.getElementById('none');
  const heading=document.getElementById('heading');
  const count=document.getElementById('result-count');
  const viewButtons=[...document.querySelectorAll('.rt button[data-view]')];
  const sizeButtons=[...document.querySelectorAll('.rt button[data-size]')];
  if(!list||!category||!sort)return;
  const items=[...list.querySelectorAll('.item')];
  const initialCategory=decodeURIComponent(location.hash.slice(1));
  if(initialCategory&&category.querySelector('option[value="'+CSS.escape(initialCategory)+'"]'))category.value=initialCategory;
  function render(){
    const term=(search?.value||'').trim().toLocaleLowerCase();
    const selected=category.value;
    const visible=items.filter(item=>(selected==='all'||item.dataset.cat===selected)&&(item.dataset.text||'').includes(term));
    const mode=sort.value;
    visible.sort((a,b)=>{
      if(mode.startsWith('name'))return a.dataset.title.localeCompare(b.dataset.title)*(mode==='name-asc'?1:-1);
      const delta=(Date.parse(a.dataset.date)||0)-(Date.parse(b.dataset.date)||0);
      return delta*(mode==='date-asc'?1:-1)||a.dataset.title.localeCompare(b.dataset.title);
    });
    items.forEach(item=>{item.hidden=true});
    visible.forEach(item=>{item.hidden=false;list.appendChild(item)});
    if(heading)heading.textContent=selected==='all'?'All resources':category.selectedOptions[0].textContent;
    if(count)count.textContent=visible.length+' '+(visible.length===1?'resource':'resources');
    if(none){none.hidden=visible.length>0;none.textContent=term?'No resources match your search.':'No resources in this category yet.'}
  }
  // Applies a view or size choice and remembers it for the next visit
  function choose(key,buttons,value,save){
    if(!buttons.some(button=>button.dataset[key]===value))return;
    list.dataset[key]=value;
    buttons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset[key]===value)));
    if(save)try{localStorage.setItem('resource-'+key,value)}catch(e){}
  }
  function restore(key,buttons,fallback){
    let value=fallback;
    try{value=localStorage.getItem('resource-'+key)||fallback}catch(e){}
    choose(key,buttons,fallback);choose(key,buttons,value);
  }
  function markFilters(){
    [category,sort].forEach(select=>select.parentElement.classList.toggle('is-set',select.selectedIndex>0));
  }
  search?.addEventListener('input',render);
  category.addEventListener('change',()=>{
    const hash=category.value==='all'?'':'#'+encodeURIComponent(category.value);
    history.replaceState(null,'',location.pathname+location.search+hash);
    markFilters();
    render();
  });
  sort.addEventListener('change',()=>{markFilters();render()});
  viewButtons.forEach(button=>button.addEventListener('click',()=>choose('view',viewButtons,button.dataset.view,true)));
  sizeButtons.forEach(button=>button.addEventListener('click',()=>choose('size',sizeButtons,button.dataset.size,true)));
  restore('view',viewButtons,'list');
  restore('size',sizeButtons,'medium');
  markFilters();
  render();
})();</script>` + viewCounterListScript
})

// Blog index: newest article large, the rest in a grid
const minutes = p => Math.max(1, Math.round(p.content.split(/\s+/).filter(Boolean).length / 200))
const authorOf = p => p.author || 'Er. Suman Paudel'
const card = (p, lead) => `<li class="post${lead ? ' latest' : ''}${p.image ? ' has-image' : ''}" data-text="${esc(`${p.title} ${p.description || ''}`.toLowerCase())}">
  ${p.image ? `<img src="${esc(encodeURI(p.image))}" alt="" loading="lazy">` : ''}
  <div>
    <h2>${esc(p.title)}</h2>
    ${p.description ? `<p>${esc(p.description)}</p>` : ''}
    <p class="tags blog-meta">${day(p.date) ? `<span>${day(p.date)}</span>` : ''} </p><p class="tags blog-meta blog-read-time"><span>${minutes(p)} min read</span> ${viewBadge(p)}</p>
  </div>
  <a class="post-card-link" href="${p.url}" aria-label="Read article: ${esc(p.title)}"></a>
</li>`
const blog = read('docs/blog/index.md').data
page('blog/index.html', {
  title: 'Blog', seoTitle: 'Civil Engineering Blog: NBC Codes, Norms and Site Notes', description: blog.description,
  body: `<div class="pagehead">
  <div><h1>Blog</h1><p class="lead">${esc(blog.intro || 'Notes from site and desk.')}</p></div>
  ${posts.length > 1 ? '<input id="q" type="search" placeholder="Search articles" aria-label="Search articles">' : ''}
</div>
${posts.length ? `<ul class="posts">${posts.map((p, i) => card(p, i === 0)).join('')}</ul>` : '<p class="empty">No articles yet.</p>'}
${posts.length > 6 ? '<nav class="blog-pagination" id="blog-pagination" aria-label="Blog pages"></nav>' : ''}
<p id="none" class="empty" hidden>Nothing matches that search.</p>`,
  script: (posts.length > 1 ? `<script>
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
</script>` : '') + viewCounterListScript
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
  const social = isAbout ? (e.social || []).filter(l => l && l.url) : []
  const contact = social.length ? `<section class="contact" id="contact"><h2>Get in touch</h2><ul>${social.map(l => `<li><a href="${esc(l.url)}"${/^https?:/.test(l.url) ? ' target="_blank" rel="noopener me"' : ''}><i class="${esc(l.icon || 'fa-solid fa-link')}" aria-hidden="true"></i><span>${esc(l.label || l.url)}</span></a></li>`).join('')}</ul></section>` : ''
  const summary = e.description && !isAbout ? `<p class="lead">${esc(e.description)}</p>` : ''
  return `<div class="${isEditorial ? 'blog-layout' : 'entry-layout'}">
<article${isEditorial ? ' class="blog-article"' : ''}>
${back ? `<p class="back"><a href="${back[0]}"><span class="back-icon" aria-hidden="true">&lt;</span> <span class="back-label">${back[1]}</span></a></p>` : ''}
${isAbout ? `<header class="about-head"><h1>${esc(e.title)}</h1>${e.image ? `<img class="about-photo" src="${esc(encodeURI(e.image))}" alt="${esc(e.title || 'About')}, civil engineer from Nepal">` : ''}${e.role ? `<p>${esc(e.role)}</p>` : ''}</header>` : `<h1>${esc(e.title)}</h1>`}
${!isBlog && day(e.date) ? `<p class="date">${day(e.date)}</p>` : ''}
${isBlog ? `<p class="date">By <a href="/about">${esc(authorOf(e))}</a>${day(e.date) ? ` on <time datetime="${new Date(e.date).toISOString().slice(0, 10)}">${day(e.date)}</time>` : ''}</p>` : ''}
${share}
${summary}
${isEditorial && toc ? `<details class="mobile-toc"><summary>Table of contents</summary>${toc}</details>` : ''}
${isAbout ? '<div class="prose about-prose">' + contentHtml + '</div>' + contact : (e.image ? '<img class="cover" src="' + esc(e.image) + '" alt="">' : '') + extra + '<div class="prose">' + contentHtml + '</div>'}
${after}
</article>
${isEditorial && toc ? `<aside class="desktop-toc"><p class="toc-title">On this page</p>${toc}</aside>` : ''}
</div>`
}
const article = (e, options) => page(e.out, {
  title: e.out === 'about.html' ? 'About' : e.title, description: e.description, image: e.image, date: e.date, author: e.author,
  body: blogBody(e, options),
  script: (e.out.startsWith('blog/') || e.out.startsWith('resources/')) ? `<script>
(() => {
  const callbackName = '__sumanViewIncrement';
  const script = document.createElement('script');
  window[callbackName] = () => { delete window[callbackName]; script.remove(); };
  script.onerror = () => { delete window[callbackName]; script.remove(); };
  script.src = 'https://counterapi.com/api/sumanpdl.com.np/view/' + encodeURIComponent(${JSON.stringify(viewKey(e))}) + '?callback=' + callbackName;
  document.head.appendChild(script);
})();
</script>
<script>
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
  let html = readFileSync(f, 'utf8').replaceAll('https://sumanpdl-resources.vercel.app', host)
  const url = `${host}/tools/${t}/`
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1] || t
  const app = { '@context': 'https://schema.org', '@type': 'WebApplication', name: title, url, applicationCategory: 'EngineeringApplication', operatingSystem: 'Any', isAccessibleForFree: true, author: { '@id': person['@id'], '@type': 'Person', name: settings.name, url: person.url } }
  html = html
    .replace(`<title>${title}</title>`, () => `<title>${title} | ${settings.name}</title>`)
    .replace('</head>', () => `<link rel="canonical" href="${url}">\n<meta name="author" content="${esc(settings.name)}">\n<script type="application/ld+json">${json(app)}</script>\n</head>`)
  writeFileSync(f, html)
  urls.push(url)
}
writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u => `<url><loc>${u}</loc>${lastmod[u] ? `<lastmod>${lastmod[u]}</lastmod>` : ''}</url>`).join('')}</urlset>`)
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${host}/sitemap.xml\n`)
writeFileSync('dist/feed.xml', `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${esc(settings.name)}</title><link>${host}/</link><description>${esc(settings.tagline)}</description>${[...posts, ...resources].map(p => `<item><title>${esc(p.title)}</title><link>${host}${p.url}</link><guid>${host}${p.url}</guid><description>${esc(p.description || '')}</description></item>`).join('')}</channel></rss>`)
console.log(`Built ${urls.length} pages`)
