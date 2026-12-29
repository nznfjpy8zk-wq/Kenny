// Rekenwerk zonder scherm: schema's, afstand, tempo en records.
(function (root) {
  const pad = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const fromIso = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (s, n) => { const d = fromIso(s); d.setDate(d.getDate() + n); return iso(d); };
  const monday = s => addDays(s, -((fromIso(s).getDay() + 6) % 7));
  const clock = sec => {
    sec = Math.max(0, Math.round(sec));
    const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
  };
  const km = (n, d = 2) => Number(n).toLocaleString('nl-NL', { minimumFractionDigits: 0, maximumFractionDigits: d });
  const pace = (sec, k) => (k > 0.05 && sec > 0 ? clock(sec / k) : null);
  const num = s => { const n = parseFloat(String(s ?? '').trim().replace(',', '.')); return Number.isFinite(n) && n >= 0 ? n : null; };

  function intervals(run, rest, reps, opt = {}) {
    const { warm = 300, cool = 300, hard = 'run', easy = 'walk' } = opt;
    const st = [];
    if (warm) st.push({ t: 'warm', s: warm });
    for (let i = 0; i < reps; i++) {
      st.push({ t: hard, s: run, n: i + 1, of: reps });
      if (rest && i < reps - 1) st.push({ t: easy, s: rest });
    }
    if (cool) st.push({ t: 'cool', s: cool });
    return st;
  }

  const GOALS = {
    k0: { name: 'Van nul naar 10 km', sub: 'Je rent nu korter dan 5 minuten achter elkaar', weeks: 18 },
    k5: { name: '5 km', sub: 'Vanaf nul, met rennen en wandelen', weeks: 9 },
    k10: { name: '10 km', sub: 'Je loopt al 5 km achter elkaar', weeks: 10 },
    hm: { name: 'Halve marathon', sub: 'Je loopt al 10 km achter elkaar', weeks: 12 },
  };
  const W5 = [[60, 90, 8], [90, 120, 6], [120, 120, 6], [180, 120, 5], [300, 120, 4], [480, 120, 3], [720, 120, 2], [1200, 0, 1], [1500, 0, 1]];
  const min = s => (s % 60 ? `${s} sec` : `${s / 60} min`);
  const LONG = { k10: [5, 6, 7, 6, 7, 8, 9, 7, 8, 10], hm: [10, 11, 12, 10, 13, 14, 16, 12, 17, 18, 12, 21.1] };
  const EASY = { k10: [4, 4, 5, 4, 5, 5, 6, 5, 6, 3], hm: [5, 6, 6, 5, 7, 7, 8, 6, 8, 8, 6, 4] };
  const FAST = { k10: [[60, 120, 6], [60, 120, 8], [120, 120, 5], [60, 120, 6], [120, 120, 6], [180, 120, 5], [180, 120, 6], [120, 120, 5], [240, 120, 4], [60, 120, 4]],
    hm: [[120, 120, 5], [120, 120, 6], [180, 120, 5], [120, 120, 5], [180, 120, 6], [240, 120, 5], [300, 120, 4], [180, 120, 4], [300, 120, 5], [360, 120, 4], [180, 120, 4], [60, 120, 4]] };

  function week(goal, w) {
    if (goal === 'k0') { // eerst de opbouw naar 5 km, daarna door naar 10 km
      if (w >= 9) return week('k10', w - 8);
      return week('k5', w).map(s => ({ ...s, final: false }));
    }
    if (goal === 'k5') {
      const [r, k, n] = W5[w];
      const s = (title, steps) => ({ title, steps });
      const make = (r, k, n) => s(n > 1 ? `${n} x ${min(r)} rennen, ${min(k)} wandelen` : `${min(r)} rennen achter elkaar`, intervals(r, k, n));
      if (w === 8) return [make(1500, 0, 1), make(1500, 0, 1), { title: 'Je eerste 5 km', km: 5, final: true }];
      return [make(r, k, n), make(r, k, n), make(r, k, n)];
    }
    const [r, k, n] = FAST[goal][w], last = w === GOALS[goal].weeks - 1;
    const L = LONG[goal][w];
    return [
      { title: `${km(EASY[goal][w])} km rustig`, km: EASY[goal][w] },
      { title: `${n} x ${min(r)} vlot, ${min(k)} rustig`, steps: intervals(r, k, n, { warm: 600, cool: 600, hard: 'fast', easy: 'easy' }) },
      last ? { title: goal === 'k10' ? 'Je 10 km' : 'Je halve marathon', km: L, final: true } : { title: `${km(L)} km lange duurloop`, km: L },
    ];
  }

  // days: drie weekdagen, 0 = maandag. Week 1 begint op plan.start.
  function buildPlan(plan) {
    const out = [];
    for (let w = 0; w < GOALS[plan.goal].weeks; w++) {
      const from = addDays(plan.start, w * 7), wd = (fromIso(from).getDay() + 6) % 7;
      const dates = plan.days.map(d => addDays(from, (d - wd + 7) % 7)).sort();
      week(plan.goal, w).forEach((s, i) => out.push({ ...s, week: w + 1, date: dates[i], key: `${plan.id}:${w}:${i}` }));
    }
    return out;
  }

  const total = steps => steps.reduce((a, s) => a + s.s, 0);
  function stepAt(steps, sec) {
    let t = 0;
    for (let i = 0; i < steps.length; i++) {
      if (sec < t + steps[i].s) return { i, step: steps[i], left: t + steps[i].s - sec, next: steps[i + 1] || null };
      t += steps[i].s;
    }
    return null;
  }

  function metres(a, b) {
    const R = 6371000, r = Math.PI / 180, x = (b.lat - a.lat) * r, y = (b.lng - a.lng) * r;
    const h = Math.sin(x / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(y / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  // Verwerkt een GPS-punt {lat,lng,acc,t (ms)}. el = gelopen seconden. Geeft nieuwe km-splits terug.
  function addPoint(run, p, el) {
    if (!(p.acc <= 35)) return [];
    const a = run.last;
    if (!a) { run.last = { ...p, el }; run.pts.push([+p.lat.toFixed(5), +p.lng.toFixed(5), 1]); return []; }
    const d = metres(a, p), dt = (p.t - a.t) / 1000;
    if (dt <= 0 || d < Math.max(5, Math.min(a.acc, p.acc) * 0.5) || d / dt > 7.5) return [];
    if (dt > 25 && d > 40) run.gap = true;
    const before = run.dist, fresh = [];
    run.dist += d;
    for (let k = Math.floor(before / 1000) + 1; k * 1000 <= run.dist; k++) {
      const at = a.el + (el - a.el) * ((k * 1000 - before) / d);
      const s = at - run.splits.reduce((x, y) => x + y, 0);
      run.splits.push(s); fresh.push({ k, s });
    }
    run.last = { ...p, el };
    run.pts.push([+p.lat.toFixed(5), +p.lng.toFixed(5), 0]);
    run.trail = [...(run.trail || []), { el, dist: run.dist }].filter(x => el - x.el <= 40);
    return fresh;
  }
  function thin(pts, max = 250) {
    if (pts.length <= max) return pts;
    const step = pts.length / max;
    const out = []; let brk = 0, next = 0;
    pts.forEach((p, i) => { brk = brk || p[2]; if (i >= next || i === pts.length - 1) { out.push([p[0], p[1], brk]); brk = 0; next += step; } });
    return out;
  }

  function stats(runs, today) {
    const wk = monday(today), weeks = [];
    for (let i = 7; i >= 0; i--) { const m = addDays(wk, -7 * i); weeks.push({ m, km: 0, n: 0 }); }
    const by = {}; let all = 0;
    for (const r of runs) {
      const m = monday(r.date), k = r.km || 0;
      by[m] = (by[m] || 0) + k; all += k;
      const w = weeks.find(x => x.m === m); if (w) { w.km += k; w.n++; }
    }
    const best = (list, f) => list.reduce((b, r) => (b === null || f(r) < f(b) ? r : b), null);
    const far = best(runs.filter(r => r.km), r => -r.km);
    const fast = best(runs.filter(r => r.km >= 3 && r.sec), r => r.sec / r.km);
    const splits = runs.flatMap(r => r.splits || []);
    return { weeks, all, far, fast, km1: splits.length ? Math.min(...splits) : null, bestWeek: Math.max(0, ...Object.values(by)) };
  }

  // Alles wat uit een back-up komt wordt eerst op vorm gecontroleerd.
  function cleanRun(r) {
    if (!r || !/^\d{4}-\d\d-\d\d$/.test(r.date) || iso(fromIso(r.date)) !== r.date) return null;
    const n = v => (Number.isFinite(v) && v >= 0 ? v : null);
    return { id: String(r.id || '').replace(/[^\w-]/g, '') || Math.random().toString(36).slice(2), date: r.date, title: String(r.title || 'Loopje').slice(0, 80), sec: n(r.sec) || 0, km: n(r.km), rain: !!r.rain, block: n(r.block),
      feel: [1, 2, 3].includes(r.feel) ? r.feel : null, note: String(r.note || '').slice(0, 500), key: r.key ? String(r.key) : null, gap: !!r.gap,
      splits: Array.isArray(r.splits) ? r.splits.filter(v => n(v)) : [], pts: Array.isArray(r.pts) ? r.pts.filter(p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])).map(p => [p[0], p[1], p[2] ? 1 : 0]) : [] };
  }
  function cleanPlan(p) {
    if (!p || !Object.hasOwn(GOALS, p.goal) || !/^\d{4}-\d\d-\d\d$/.test(p.start) || iso(fromIso(p.start)) !== p.start) return null;
    const days = Array.isArray(p.days) ? [...new Set(p.days)].filter(d => Number.isInteger(d) && d >= 0 && d < 7) : [];
    return days.length === 3 ? { id: String(p.id || 'p').replace(/\W/g, '') || 'p', goal: p.goal, start: p.start, days } : null;
  }

  // Haalt uit geplakte tekst een Spotify-link. Geeft een adres dat de Spotify-app direct opent, of null.
  function spotify(text) {
    const s = String(text || ''), m = s.match(/(?:https:\/\/open\.spotify\.com\/(?:intl-[a-z-]+\/)?|spotify:)(playlist|album|artist|track|show|episode)[/:]([A-Za-z0-9]{10,40})/);
    if (m) return `spotify:${m[1]}:${m[2]}`;
    const short = s.match(/https:\/\/spotify\.link\/[A-Za-z0-9]{4,40}/);
    return short ? short[0] : null;
  }

  const api = { spotify, iso, fromIso, addDays, monday, clock, km, pace, num, intervals, GOALS, buildPlan, total, stepAt, metres, addPoint, thin, stats, cleanRun, cleanPlan };
  if (typeof module !== 'undefined') module.exports = api; else root.Core = api;
})(this);
