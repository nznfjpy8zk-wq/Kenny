// De kaart: schuiven, knijpen en tikken. Werkt zonder internet.
const Kaart = (() => {
  const L0 = 0.4, B1 = 53.3, S = 2000 / 7.2, my = a => Math.log(Math.tan(Math.PI / 4 + a * Math.PI / 360)) * 180 / Math.PI;
  const at = (la, lo) => [(lo - L0) * S, (my(B1) - my(la)) * S];
  const POS = [[52.1561, 5.3878], [52.0907, 5.1214], [51.9925, 5.0917], [51.83, 4.9742], [51.5719, 4.7683], [51.2194, 4.4025], [51.0259, 4.4776], [50.8503, 4.3517], [50.4542, 3.9523], [50.357, 3.5233], [50.1766, 3.2359], [49.8465, 3.2876], [49.4179, 2.8261], [49.207, 2.5866], [48.8566, 2.3522]].map(p => at(...p));
  const TOWNS = [['Amsterdam', 52.3728, 4.8936], ['Rotterdam', 51.9225, 4.4792], ['Den Haag', 52.0705, 4.3007], ['Eindhoven', 51.4416, 5.4697], ['Den Bosch', 51.6978, 5.3037], ['Arnhem', 51.9851, 5.8987], ['Gent', 51.0543, 3.7174], ['Brugge', 51.2093, 3.2247], ['Luik', 50.6326, 5.5797], ['Namen', 50.4674, 4.872], ['Lille', 50.6292, 3.0573], ['Amiens', 49.8941, 2.2958], ['Reims', 49.2583, 4.0317], ['Rouen', 49.4432, 1.0999], ['Keulen', 50.9375, 6.9603], ['Luxemburg', 49.6116, 6.1319]].map(([n, a, b]) => ({ n, p: at(a, b) }));
  const LANDS = [['Nederland', 52.25, 5.75], ['België', 50.72, 5.1], ['Frankrijk', 49.35, 3.3], ['Duitsland', 51.3, 6.9]].map(([n, a, b]) => ({ n, p: at(a, b) }));
  // Vloeiende lijn door alle stops. Per stuk 16 punten, zodat jouw plek op de lijn ligt.
  const N = 16, line = [];
  for (let i = 0; i < POS.length - 1; i++) {
    const a = POS[Math.max(0, i - 1)], b = POS[i], c = POS[i + 1], d = POS[Math.min(POS.length - 1, i + 2)];
    for (let j = 0; j < N; j++) { const t = j / N; line.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3))); }
  }
  line.push(POS.at(-1));
  function spot(km, stops) {
    if (km >= stops.at(-1).km) return { i: line.length - 1, p: line.at(-1) };
    const s = stops.findIndex(x => x.km > km) - 1, f = (s + (km - stops[s].km) / (stops[s + 1].km - stops[s].km)) * N, i = Math.floor(f), t = f - i;
    return { i, p: [0, 1].map(k => line[i][k] + (line[i + 1][k] - line[i][k]) * t) };
  }
  const d = pts => pts.length > 1 ? 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L') : '';
  let view = null; // blijft staan als je van tabblad wisselt

  function mount(box, { km, stops, onPick }) {
    const you = spot(km, stops), next = stops.findIndex(s => s.km > km);
    box.innerHTML = `<svg class="map" role="img" aria-label="Kaart van je route van Amersfoort naar Parijs"><g class="geo"><path class="land" d="${GEO.land}"/><path class="urban" d="${GEO.urban}"/><path class="rivers" d="${GEO.rivers}"/><path class="lakes" d="${GEO.lakes}"/><path class="border" d="${GEO.border}"/><path class="way0" d="${d(line)}"/><path class="way" d="${d(line)}"/><path class="gone" d="${d([...line.slice(0, you.i + 1), you.p])}"/></g><g class="top"></g></svg>
      <div class="pin">${kenny('juicht', true)}</div>
      <div class="zoom"><button type="button" data-z="in" aria-label="Inzoomen">+</button><button type="button" data-z="out" aria-label="Uitzoomen">−</button></div>
      <div class="jump"><button type="button" data-z="me">Naar Kenny</button><button type="button" data-z="all">Hele route</button></div>`;
    const svg = box.querySelector('svg'), geo = box.querySelector('.geo'), top = box.querySelector('.top'), pin = box.querySelector('.pin');
    const size = () => [box.clientWidth, box.clientHeight];
    const fit = (pts, pad, up = pad, down = pad) => { const [w, h] = size(), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), e = Math.max(...ys); const k = Math.min((w - pad * 2) / Math.max(b - a, 1), (h - up - down) / Math.max(e - c, 1), 3.2); view = { k, x: w / 2 - (a + b) / 2 * k, y: (up + h - down) / 2 - (c + e) / 2 * k }; draw(); };
    const me = () => fit(next < 0 ? [POS.at(-1), POS.at(-2)] : [you.p, POS[next - 1], POS[next], POS[Math.min(next + 1, POS.length - 1)]], 100, 90, 80);
    function draw() {
      const [w, h] = size(), lo = Math.max(w / GEO.w, h / GEO.h);
      view.k = Math.min(6, Math.max(lo, view.k));
      view.x = Math.min(0, Math.max(w - GEO.w * view.k, view.x)); view.y = Math.min(0, Math.max(h - GEO.h * view.k, view.y));
      const { k, x, y } = view, scr = p => [p[0] * k + x, p[1] * k + y];
      geo.setAttribute('transform', `translate(${x} ${y}) scale(${k})`);
      const [px, py] = scr(you.p); pin.style.transform = `translate(${px}px,${py}px)`;
      // Belangrijkste namen eerst; wat overlapt valt weg tot je inzoomt.
      const used = [[px - 26, py - 62, px + 26, py + 6], [w - 60, 8, w, 112], [0, h - 60, 250, h]], free = r => !used.some(u => r[0] < u[2] && r[2] > u[0] && r[1] < u[3] && r[3] > u[1]);
      let out = '';
      const label = (n, p, cls, off, anchor) => { const [a, b] = scr(p), len = n.length * 7.6 + 6; if (a < -20 || b < -10 || a > w + 20 || b > h + 20) return;
        for (const side of anchor === 'middle' ? [0] : [1, -1]) { const x0 = side === 0 ? a - len / 2 : side > 0 ? a + off : a - off - len, r = [x0, b - 10, x0 + len, b + 10]; if (r[0] > 2 && r[2] < w - 2 && free(r)) { used.push(r); out += `<text class="${cls}" x="${side === 0 ? a : a + side * off}" y="${b + 5}" text-anchor="${side === 0 ? 'middle' : side > 0 ? 'start' : 'end'}">${n}</text>`; return; } } };
      const order = [next < 0 ? stops.length - 1 : next, stops.length - 1, 0, 1, 7, 5, 4, 11, 8, 3, 12, 10, 6, 9, 13, 2];
      stops.forEach((s, i) => { const [a, b] = scr(POS[i]); used.push([a - 8, b - 8, a + 8, b + 8]); });
      [...new Set(order)].forEach(i => label(stops[i].name, POS[i], 'stop', 13));
      LANDS.forEach(l => label(l.n, l.p, 'country', 0, 'middle'));
      TOWNS.forEach(t => { const [a, b] = scr(t.p), n = used.length; label(t.n, t.p, 'town', 8); if (used.length > n) out += `<circle class="towndot" cx="${a}" cy="${b}" r="3"/>`; });
      stops.forEach((s, i) => { const [a, b] = scr(POS[i]); out += `<g class="stopdot ${km >= s.km ? 'past' : ''}" data-stop="${i}"><circle cx="${a}" cy="${b}" r="20" fill="transparent" stroke="none"/><circle cx="${a}" cy="${b}" r="${i === stops.length - 1 ? 9 : 6.5}"/></g>`; });
      top.innerHTML = out;
    }
    const zoom = (f, cx, cy) => { const k = view.k; view.k = Math.min(6, Math.max(Math.max(size()[0] / GEO.w, size()[1] / GEO.h), k * f)); const r = view.k / k; view.x = cx - (cx - view.x) * r; view.y = cy - (cy - view.y) * r; draw(); };
    const pts = new Map(); let moved = 0;
    const rel = e => { const b = box.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    svg.onpointerdown = e => { if (!pts.size) moved = 0; pts.set(e.pointerId, rel(e)); svg.setPointerCapture(e.pointerId); };
    svg.onpointermove = e => {
      const old = pts.get(e.pointerId); if (!old) return; const p = rel(e);
      if (pts.size === 1) { view.x += p[0] - old[0]; view.y += p[1] - old[1]; moved += Math.hypot(p[0] - old[0], p[1] - old[1]); pts.set(e.pointerId, p); draw(); }
      else { moved = 99; const o = [...pts].find(([id]) => id !== e.pointerId)[1], f = Math.hypot(p[0] - o[0], p[1] - o[1]) / Math.max(1, Math.hypot(old[0] - o[0], old[1] - o[1])); pts.set(e.pointerId, p); zoom(f, o[0], o[1]); }
    };
    svg.onpointercancel = e => pts.delete(e.pointerId);
    svg.onpointerup = e => { const p = rel(e); pts.delete(e.pointerId); if (moved > 8) return; const { k, x, y } = view, near = POS.map((q, i) => [Math.hypot(q[0] * k + x - p[0], q[1] * k + y - p[1]), i]).sort((a, b) => a[0] - b[0])[0]; if (near[0] < 26) onPick(near[1]); };
    svg.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, ...rel(e)); }, { passive: false });
    box.onclick = e => { const z = e.target.closest('[data-z]')?.dataset.z, [w, h] = size(); if (z === 'in') zoom(1.6, w / 2, h / 2); if (z === 'out') zoom(1 / 1.6, w / 2, h / 2); if (z === 'me') me(); if (z === 'all') fit(POS, 40, 74, 78); };
    view ? draw() : fit(POS, 40, 74, 78);
  }
  return { mount };
})();
