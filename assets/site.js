(() => {
  const $ = id => document.getElementById(id)
  const box = $('find'), q = $('find-q'), list = $('find-list')
  let data
  const show = () => {
    const words = q.value.toLowerCase().split(/\s+/).filter(Boolean)
    const hits = (data || []).filter(i => words.every(w => `${i.t} ${i.d} ${i.k}`.toLowerCase().includes(w))).slice(0, 8)
    list.replaceChildren(...hits.map(i => {
      const li = document.createElement('li'), a = document.createElement('a'), s = document.createElement('small')
      a.href = i.u; a.textContent = i.t; s.textContent = i.k; a.append(s); li.append(a); return li
    }))
    if (!hits.length) list.textContent = data ? 'Nothing matches that search.' : 'Loading…'
  }
  const open = async () => {
    if (!box.showModal || box.open) return
    box.showModal(); q.value = ''; q.focus(); show()
    if (!data) try { data = await (await fetch('/search.json')).json(); show() } catch { list.textContent = 'Search is unavailable right now.' }
  }
  $('find-btn').addEventListener('click', open)
  document.querySelectorAll('[data-find]').forEach(el => el.addEventListener('click', open))
  q.addEventListener('input', show)
  q.addEventListener('keydown', e => { if (e.key === 'Enter') list.querySelector('a')?.click() })
  box.addEventListener('click', e => { if (e.target === box) box.close() })
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); open() }
  })

  const top = $('to-top'), bar = $('progress'), article = document.querySelector('.blog-article')
  let fadeTimer, hideTimer
  const scroll = () => {
    const page = document.documentElement.scrollHeight - innerHeight
    top.style.setProperty('--read', `${page > 0 ? Math.min(100, scrollY / page * 100) : 0}%`)
    const max = document.documentElement.scrollHeight - innerHeight
    bar.style.transform = `scaleX(${article && max > 0 ? Math.min(1, scrollY / max) : 0})`

    clearTimeout(fadeTimer)
    clearTimeout(hideTimer)
    if (scrollY < 600) {
      top.hidden = true
      top.classList.remove('is-fading')
      return
    }
    top.hidden = false
    top.classList.remove('is-fading')
    fadeTimer = setTimeout(() => {
      top.classList.add('is-fading')
      hideTimer = setTimeout(() => {
        top.hidden = true
        top.classList.remove('is-fading')
      }, 500)
    }, 1000)
  }
  addEventListener('scroll', scroll, { passive: true }); scroll()
  top.addEventListener('click', () => scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }))

  // Pictures in articles and resources open in a full-screen viewer
  const pictures = [...document.querySelectorAll('.blog-article img.cover, .blog-article .prose img')].filter(img => !img.closest('a'))
  if (pictures.length && window.HTMLDialogElement) {
    const viewer = document.createElement('dialog')
    viewer.className = 'viewer'
    viewer.setAttribute('aria-label', 'Picture viewer')
    viewer.innerHTML = '<button type="button" aria-label="Close picture">×</button><img alt=""><p></p>'
    document.body.append(viewer)
    const large = viewer.querySelector('img')
    viewer.addEventListener('click', () => viewer.close())
    pictures.forEach(img => {
      img.classList.add('zoomable')
      img.tabIndex = 0
      img.setAttribute('role', 'button')
      img.setAttribute('aria-label', img.alt ? `Open picture: ${img.alt}` : 'Open picture')
      const show = () => { large.src = img.currentSrc || img.src; large.alt = img.alt; viewer.querySelector('p').textContent = img.dataset.file || img.src.split('?')[0].split('/').pop(); viewer.showModal() }
      img.addEventListener('click', show)
      img.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show() } })
    })
  }

  document.querySelectorAll('.prose pre').forEach(pre => {
    const b = document.createElement('button')
    b.type = 'button'; b.className = 'copy'; b.textContent = 'Copy'
    const text = pre.textContent
    b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(text); b.textContent = 'Copied' } catch { b.textContent = 'Select and copy' }
    })
    pre.append(b)
  })

  // Today's Nepali (Bikram Sambat) date on the home page, by Nepal time
  const bsDates = document.querySelectorAll('.bs-date')
  if (bsDates.length) {
    // Days in each month from Baisakh to Chaitra (source: github.com/medic/bikram-sambat)
    const years = {
      2083: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
      2084: [31, 31, 32, 31, 31, 30, 30, 30, 29, 30, 30, 30],
      2085: [31, 32, 31, 32, 30, 31, 30, 30, 29, 30, 30, 30],
      2086: [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 30, 30],
      2087: [31, 31, 32, 31, 31, 31, 30, 30, 29, 30, 30, 30],
      2088: [30, 31, 32, 32, 30, 31, 30, 30, 29, 30, 30, 30],
      2089: [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 30, 30],
      2090: [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 30, 30]
    }
    const months = ['बैशाख', 'जेठ', 'असार', 'साउन', 'भदौ', 'असोज', 'कात्तिक', 'मंसिर', 'पुष', 'माघ', 'फागुन', 'चैत']
    const weekdays = ['आइतबार', 'सोमबार', 'मंगलबार', 'बुधबार', 'बिहीबार', 'शुक्रबार', 'शनिबार']
    const digits = n => String(n).replace(/\d/g, d => '०१२३४५६७८९'[d])
    // Nepal is UTC+5:45
    const now = new Date(Date.now() + 345 * 60000)
    // 1 Baisakh 2083 = 14 April 2026
    let days = Math.floor((now.getTime() - Date.UTC(2026, 3, 14)) / 86400000)
    for (let year = 2083; days >= 0 && years[year]; year++) {
      let m = 0
      const lengths = years[year]
      while (m < 12 && days >= lengths[m]) days -= lengths[m++]
      if (m < 12) {
        const text = `${digits(year)} ${months[m]} ${digits(days + 1)}, ${weekdays[now.getUTCDay()]}`
        bsDates.forEach(el => { el.textContent = text; el.hidden = false })
        break
      }
    }
  }
})()
