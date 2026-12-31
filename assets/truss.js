// Live Pratt truss: a 40 m bridge solved by the method of joints as the load moves.
(() => {
  const svg = document.getElementById('truss'), range = document.getElementById('load')
  if (!svg || !range) return
  const N = 10, PANEL = 4, H = 5, LOAD = 100, SELF = 10 // panels, m, m, kN, kN per deck joint
  const nodes = []
  for (let i = 0; i <= N; i++) nodes.push([i * PANEL, 0])     // deck joints 0..10
  for (let i = 1; i < N; i++) nodes.push([i * PANEL, H])      // top joints 11..19
  const top = i => N + i
  const members = []
  for (let i = 0; i < N; i++) members.push([i, i + 1])
  for (let i = 1; i < N - 1; i++) members.push([top(i), top(i + 1)])
  members.push([0, top(1)], [N, top(N - 1)])
  for (let i = 1; i < N; i++) members.push([i, top(i)])
  for (let i = 1; i < N - 1; i++) members.push(i < N / 2 ? [top(i), i + 1] : [i, top(i + 1)])

  function solve(x) {
    const size = nodes.length * 2
    const A = Array.from({ length: size }, () => new Array(size + 1).fill(0))
    members.forEach(([a, b], m) => {
      const dx = nodes[b][0] - nodes[a][0], dy = nodes[b][1] - nodes[a][1], L = Math.hypot(dx, dy)
      A[2 * a][m] += dx / L; A[2 * a + 1][m] += dy / L
      A[2 * b][m] -= dx / L; A[2 * b + 1][m] -= dy / L
    })
    const r = members.length
    A[0][r] = 1; A[1][r + 1] = 1; A[2 * N + 1][r + 2] = 1 // pin at left, roller at right
    const at = x / PANEL, i = Math.min(N - 1, Math.floor(at)), t = at - i
    for (let j = 1; j < N; j++) A[2 * j + 1][size] += SELF
    A[2 * i + 1][size] += LOAD * (1 - t); A[2 * i + 3][size] += LOAD * t
    for (let c = 0; c < size; c++) {
      let p = c
      for (let k = c + 1; k < size; k++) if (Math.abs(A[k][c]) > Math.abs(A[p][c])) p = k
      ;[A[c], A[p]] = [A[p], A[c]]
      for (let k = 0; k < size; k++) {
        if (k === c || !A[k][c]) continue
        const f = A[k][c] / A[c][c]
        for (let j = c; j <= size; j++) A[k][j] -= f * A[c][j]
      }
    }
    const value = k => A[k][size] / A[k][k]
    return { forces: members.map((_, m) => value(m)), left: value(r + 1), right: value(r + 2) }
  }

  const NS = 'http://www.w3.org/2000/svg', S = 25, X = x => 40 + x * S, Y = y => 190 - y * S
  const add = (tag, attrs) => {
    const el = document.createElementNS(NS, tag)
    for (const k in attrs) el.setAttribute(k, attrs[k])
    return svg.appendChild(el)
  }
  const lines = members.map(([a, b]) => add('line', { x1: X(nodes[a][0]), y1: Y(nodes[a][1]), x2: X(nodes[b][0]), y2: Y(nodes[b][1]) }))
  nodes.forEach(([x, y]) => add('circle', { cx: X(x), cy: Y(y), r: 3.5, class: 'joint' }))
  add('path', { class: 'support', d: `M${X(0)} ${Y(0) + 5}l-13 22h26ZM${X(40)} ${Y(0) + 5}l-13 18h26ZM${X(40) - 15} ${Y(0) + 28}h30` })
  const arrow = add('path', { class: 'weight', d: 'M0 -62V-12M-9 -23L0 -9L9 -23' })
  const out = id => document.getElementById(id)

  function draw() {
    const x = +range.value, { forces, left, right } = solve(x)
    const peak = Math.max(...forces.map(Math.abs))
    forces.forEach((f, m) => {
      lines[m].setAttribute('class', Math.abs(f) < 0.5 ? 'idle' : f > 0 ? 'tension' : 'compression')
      lines[m].style.strokeWidth = 2 + 7 * Math.abs(f) / Math.max(peak, 1)
    })
    arrow.setAttribute('transform', `translate(${X(x)} ${Y(0)})`)
    out('t-max').textContent = Math.round(Math.max(0, ...forces)) + ' kN'
    out('c-max').textContent = Math.round(Math.max(0, ...forces.map(f => -f))) + ' kN'
    out('r-left').textContent = Math.round(left) + ' kN'
    out('r-right').textContent = Math.round(right) + ' kN'
    range.setAttribute('aria-valuetext', `Load at ${x.toFixed(1)} metres`)
  }
  range.addEventListener('input', draw)
  const follow = e => {
    const box = svg.getBoundingClientRect()
    const px = (e.clientX - box.left) / box.width * 1080
    range.value = Math.min(40, Math.max(0, (px - 40) / S))
    draw()
  }
  svg.addEventListener('pointerdown', follow)
  svg.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) follow(e) })
  draw()
})()
