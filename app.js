{
const C = Core, G = Game, $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const today = () => C.iso(new Date());
const nice = (s, o = { weekday: 'long', day: 'numeric', month: 'long' }) => C.fromIso(s).toLocaleDateString('nl-NL', o);
const when = s => (s === today() ? 'Vandaag' : s === C.addDays(today(), 1) ? 'Morgen' : nice(s).replace(/^./, c => c.toUpperCase()));
const DAYS = ['Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo'], FEEL = ['Zwaar', 'Prima', 'Heerlijk'];

/* Opslag: alles staat alleen op dit toestel. */
const KEY = 'rondje.v1', LIVE = 'rondje.live';
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const LIST = 'spotify:playlist:4azcgnylr3HlOtjqpQ25yR'; // standaardlijst voor iedereen
const stored = read(KEY) || {};
const S = {
  set: { gps: true, voice: true, beep: true, kms: false, ...stored.set },
  custom: { warm: 300, run: 120, walk: 60, reps: 6, cool: 300, ...stored.custom },
  plan: C.cleanPlan(stored.plan),
  music: stored.music === '' ? '' : C.spotify(stored.music) || LIST, // leeg = zelf weggehaald
  runs: (stored.runs || []).map(C.cleanRun).filter(Boolean),
};
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); return true; }
  catch { toast('Opslaan lukt niet. Maak een back-up en controleer de ruimte op je telefoon.'); return false; }
}
// Een open venster ligt boven alles, dus dan gaat de melding daarin mee.
const note = $('#toast');
let tt; function toast(m) { const t = note, d = $('#sheet'); (d.open ? d : document.body).append(t); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 4000); }

/* Schermen */
let tab = 'home', draft = null;
const ICON = { home: 'M3 11l9-8 9 8v10h-6v-6H9v6H3z', plan: 'M4 5h16v16H4zM4 10h16M8 2v5M16 2v5', trip: 'M12 2v5M12 7c0 6-2 11-6 14M12 7c0 6 2 11 6 14M9 14h6M8 18h8', run: 'M12 8v5l3 2M9 2h6M12 5a8 8 0 100 16 8 8 0 000-16z', log: 'M5 21v-8M12 21V4M19 21v-12' };
const TABS = { home: 'Vandaag', plan: 'Schema', run: 'Lopen', trip: 'Parijs', log: 'Logboek' };
const hero = (h, p, extra = '', small) => `<header class="hero ${small ? 'small' : ''}"><div><h1>${h}</h1><p>${p}</p></div>${extra}</header>`;
const check = '<svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>';
const sessions = () => (S.plan ? C.buildPlan(S.plan).map(s => ({ ...s, run: S.runs.find(r => r.key === s.key) })) : []);
const upcoming = l => l.find(s => !s.run); // op volgorde, zodat je nooit een stap in de opbouw overslaat
const game = () => G.game(S.runs, today(), sessions());
const mins = s => (s < 60 ? `${s} sec` : `${C.km(s / 60, 1)} min`);
const due = s => (s.date < today() ? `Open sinds ${nice(s.date, { weekday: 'long', day: 'numeric', month: 'short' })}` : when(s.date));
const weekDots = g => `<div class="week">${[0, 1, 2].map(i => `<i class="${i < g.week ? 'on' : ''}">${i < g.week ? check : i + 1}</i>`).join('')}</div>`;
const musicBtn = c => `<a class="btn ${c}" href="${esc(S.music)}">Open de hardlooplijst</a>`;
const stopCard = (g, i) => { const s = G.STOPS[i], past = g.km >= s.km; return `<b>${s.name}</b><span class="soft">${s.km ? `ongeveer ${s.km} km vanaf Amersfoort` : 'je startpunt'}</span><p>${past ? s.text : `Nog ${C.km(s.km - g.km, 1)} km. Loop erheen en Kenny vertelt je meer.`}</p>`; };
const medal = b => `<li class="${b.got ? 'got' : ''}"><div class="medal">${b.face}</div><b>${b.name}</b><small>${b.got ? 'Binnen' : b.how}</small>${b.got || b.need === 1 ? '' : `<div class="bar"><i style="width:${b.have / b.need * 100}%"></i></div>`}</li>`;
const len = s => (s.steps ? `${Math.round(C.total(s.steps) / 60)} minuten in totaal` : `${C.km(s.km)} km`);
const sw = (id, name, sub) => `<label class="sw"><span>${name}<small>${sub}</small></span><input type="checkbox" role="switch" id="set-${id}" data-set="${id}" ${S.set[id] ? 'checked' : ''}></label>`;
const runItem = r => `<li><button data-a="open" data-id="${esc(r.id)}"><span><b>${esc(r.title)}</b><small>${nice(r.date, { weekday: 'short', day: 'numeric', month: 'short' })} · ${C.clock(r.sec)}${C.pace(r.sec, r.km) ? ` · ${C.pace(r.sec, r.km)} /km` : ''}</small></span><span class="end">${r.km ? `${C.km(r.km)} km` : ''}</span></button></li>`;
const sorted = () => [...S.runs].sort((a, b) => b.date.localeCompare(a.date));

const V = {
  home() {
    const l = sessions(), n = upcoming(l), g = game(), w = g.grow;
    let top;
    const say = `<div class="coach"><p>${G.coach(g, n, today())}</p>${kenny(G.mood(g, n, today()))}</div>`;
    if (!S.plan) top = hero('Hoi, ik ben Kenny', 'Jij kiest een doel, ik zorg dat je gaat. Smoesjes ken ik al.', `<div>${kenny('streng')}</div><button class="btn" data-a="tab" data-t="plan">Kies je doel</button>`);
    else if (!n) top = hero('Schema af', `Alle trainingen gedaan: ${C.GOALS[S.plan.goal].name}. Sterk.`, `<div>${kenny('juicht')}</div><button class="btn" data-a="newplan">Kies een nieuw doel</button>`);
    else top = hero(esc(n.title), `${due(n)} · week ${n.week} · ${len(n)}`, `<div>${say}<button class="btn" data-a="session" data-k="${n.key}">Bekijk training</button></div>`);
    const pair = (name, a, b) => `<div class="pair"><span>${name}</span><div><small>Toen</small><b>${a}</b></div><svg viewBox="0 0 40 20" aria-hidden="true"><path d="M2 10h34M28 3l8 7-8 7"/></svg><div class="now"><small>Nu</small><b>${b}</b></div></div>`;
    const growth = w.n ? `<div class="card grow">${w.block ? pair('Rennen zonder wandelen', mins(w.block[0]), mins(w.block[1])) : ''}${w.far ? pair('Langste afstand', C.km(w.far[0], 1) + ' km', C.km(w.far[1], 1) + ' km') : ''}<p><b>${w.n}</b> ${w.n === 1 ? 'keer' : 'keer'} gegaan, <b>${C.km(g.km, 1)} km</b> gelopen.</p></div>` : '<p class="soft">Na je eerste loopje zie je hier waar je begon en waar je nu staat.</p>';
    return `${top}<h2>Zo ver ben je al</h2>${growth}
      <h2>Deze week</h2><div class="row">${weekDots(g)}<div class="streak ${g.streak.risk ? 'risk' : ''}"><b>${g.streak.now}</b><span>${g.streak.now === 1 ? 'week' : 'weken'} op rij${g.streak.risk ? ', in gevaar' : ''}</span></div></div>
      <h2>Level ${g.level}: ${g.title}</h2><p class="soft">${g.points} punten, nog ${g.hi - g.points} tot level ${g.level + 1}</p><div class="bar"><i style="width:${g.pct}%"></i></div>
      <button class="card link" data-a="tab" data-t="trip"><b>${g.next ? `Nog ${C.km(g.next.km - g.km, 1)} km tot ${g.next.name}` : 'Je bent in Parijs'}</b><span class="soft">Bekijk je reis en badges</span></button>`;
  },
  trip() {
    const g = game(), end = G.STOPS.at(-1).km, got = g.badges.filter(b => b.got).length;
    return `<header class="hero small"><div><h1>${g.next ? 'Onderweg naar Parijs' : 'Je bent in Parijs'}</h1><p>${C.km(g.km, 1)} van ongeveer ${end} km${g.next ? `, nog ${C.km(g.next.km - g.km, 1)} km tot ${g.next.name}` : ''}</p></div></header>
      <div id="map"></div><div id="stop" class="card">${stopCard(g, G.STOPS.indexOf(g.next || g.at))}</div>
      <h2>Badges: ${got} van ${g.badges.length}</h2><ul class="badges">${[...g.badges].sort((a, b) => b.got - a.got).map(medal).join('')}</ul>
      <h2>Levels</h2><p class="soft">Je hebt ${g.points} punten.</p><ol class="levels">${G.LEVELS.map((n, i) => `<li class="${i + 1 === g.level ? 'now' : i + 1 < g.level ? 'past' : ''}"><i>${i + 1}</i><b>${n}</b><span>${G.levelFrom(i + 1).toLocaleString('nl-NL')}</span></li>`).join('')}</ol>
      <h2>Zo verdien je punten</h2><ul class="list rules"><li>Elk loopje<b>50</b></li><li>Training uit je schema<b>50 extra</b></li><li>Elke kilometer<b>10</b></li><li>Drie loopjes in een week<b>100 extra</b></li></ul>
      <p class="soft" style="margin-top:12px">Een loopje telt vanaf 10 minuten of 1 km. Mis je een training in een week, dan red je je reeks door de week erna 4 keer te gaan.</p>`;
  },
  plan() {
    if (!S.plan || draft) {
      draft ||= { goal: 'k0', start: today(), days: [0, 2, 5] };
      return `${hero('Kies je doel', 'Drie keer per week, rustig opgebouwd.', '', true)}
        <h2>Doel</h2><div class="pick">${Object.entries(C.GOALS).map(([k, g]) => `<button data-a="goal" data-k="${k}" aria-pressed="${draft.goal === k}"><b>${g.name}</b><span class="soft">${g.sub}. ${g.weeks} weken.</span></button>`).join('')}</div>
        <h2>Loopdagen</h2><div class="days">${DAYS.map((d, i) => `<button data-a="day" data-i="${i}" aria-pressed="${draft.days.includes(i)}">${d}</button>`).join('')}</div>
        <p class="soft" style="margin:8px 0 20px">Kies er drie, het liefst met een rustdag ertussen.</p>
        <div class="stack"><label>Startdatum<input type="date" id="start" value="${draft.start}"></label>
        <button class="btn" data-a="makeplan" ${draft.days.length === 3 ? '' : 'disabled'}>Maak mijn schema</button>${S.plan ? '<button class="btn alt" data-a="cancelplan">Terug naar mijn schema</button>' : ''}
        <p class="soft">Heb je klachten of lang niet gesport? Overleg dan eerst met je huisarts. Bij pijn neem je een rustdag.</p></div>`;
    }
    const l = sessions(), done = l.filter(s => s.run).length, n = upcoming(l);
    const behind = n && n.date < C.addDays(today(), -6);
    let h = hero(`Naar ${S.plan.goal === 'hm' ? 'de halve marathon' : S.plan.goal === 'k0' ? 'de 10 km' : C.GOALS[S.plan.goal].name}`, `${done} van ${l.length} trainingen gedaan`, '', true) + `<div class="bar" style="margin-top:20px"><i style="width:${done / l.length * 100}%"></i></div>${behind ? '<div class="card" style="margin-top:20px"><b>Je loopt meer dan een week achter.</b><p>Schuif je schema op en pak de draad weer op waar je was.</p><button class="btn" style="margin-top:12px" data-a="shift">Schema opschuiven</button></div>' : ''}`;
    for (let w = 1; w <= C.GOALS[S.plan.goal].weeks; w++) h += `<h2>Week ${w}</h2><ul class="list">${l.filter(s => s.week === w).map(s => `<li><button data-a="session" data-k="${s.key}"><span class="dot ${s.run ? 'done' : s === n ? 'next' : ''}">${s.run ? check : ''}</span><span><b>${esc(s.title)}</b><small>${s.run ? `Gedaan op ${nice(s.run.date, { day: 'numeric', month: 'long' })}` : due(s)}</small></span></button></li>`).join('')}</ul>`;
    return h + '<p class="soft" style="margin-top:24px">Bij pijn stop je. Een training inhalen kan altijd nog.</p><p><button class="text" data-a="newplan">Ander doel of andere dagen kiezen</button></p>';
  },
  run() {
    const c = S.custom, f = (k, n, step, lo, hi) => `<div class="step"><span>${n}</span><button data-a="adj" data-k="${k}" data-d="-${step}" data-lo="${lo}" data-hi="${hi}" aria-label="${n} minder">−</button><output>${k === 'reps' ? `${c[k]} x` : C.clock(c[k])}</output><button data-a="adj" data-k="${k}" data-d="${step}" data-lo="${lo}" data-hi="${hi}" aria-label="${n} meer">+</button></div>`;
    return `${hero('Lopen', 'Zomaar een rondje, of met intervallen.', '', true)}
      <h2>Vrij lopen</h2><button class="btn" data-a="free">Start vrij rondje</button>
      <h2>Intervallen</h2>${f('warm', 'Inwandelen', 60, 0, 1200)}${f('run', 'Rennen', 15, 15, 3600)}${f('walk', 'Wandelen', 15, 0, 1200)}${f('reps', 'Herhalingen', 1, 1, 40)}${f('cool', 'Uitwandelen', 60, 0, 1200)}
      <button class="btn" style="margin-top:16px" data-a="custom">Start intervallen (${C.clock(C.total(C.intervals(c.run, c.walk, c.reps, c)))})</button>
      <h2>Muziek</h2>${S.music ? `${musicBtn('')}<p style="margin-top:4px"><button class="text" data-a="music">Andere lijst kiezen</button></p>` : '<button class="btn alt" data-a="music">Spotify-lijst instellen</button>'}
      <h2>Tijdens het lopen</h2>${sw('gps', 'GPS', 'Meet afstand, tempo en route. Houd je scherm aan.')}${sw('voice', 'Stem', 'Zegt wanneer je rent of wandelt, en wanneer je op de helft bent.')}${sw('kms', 'Kilometertijden', 'Zegt na elke kilometer je tijd. Alleen met GPS.')}${sw('beep', 'Piepjes', 'Telt de laatste drie seconden af.')}
      <p style="margin-top:8px"><button class="text" data-a="sound">Test het geluid</button></p>`;
  },
  log() {
    const st = C.stats(S.runs, today()), top = Math.max(1, ...st.weeks.map(w => w.km));
    return `${hero(`${C.km(st.all, 1)} km gelopen`, `Verdeeld over ${S.runs.length} ${S.runs.length === 1 ? 'loopje' : 'loopjes'}`, '', true)}
      <h2>Kilometers per week</h2><div class="chart">${st.weeks.map((w, i) => `<div class="${i === 7 ? 'now' : ''}"><span>${w.km ? C.km(w.km, w.km < 10 ? 1 : 0) : ''}</span><i style="height:${w.km / top * 125}px"></i><span class="soft">${i === 7 ? 'Nu' : nice(w.m, { day: 'numeric' }) + '/' + (C.fromIso(w.m).getMonth() + 1)}</span></div>`).join('')}</div>
      <h2>Records</h2><div class="figs"><div><b>${st.far ? C.km(st.far.km) + ' km' : 'Nog geen'}</b><span>langste loopje</span></div><div><b>${st.fast ? C.pace(st.fast.sec, st.fast.km) : 'Nog geen'}</b><span>beste tempo per km, vanaf 3 km</span></div><div><b>${st.km1 ? C.clock(st.km1) : 'Nog geen'}</b><span>snelste kilometer met GPS</span></div><div><b>${st.bestWeek ? C.km(st.bestWeek, 1) + ' km' : 'Nog geen'}</b><span>beste week</span></div></div>
      <h2>Alle loopjes</h2><button class="btn alt" data-a="add">Loopje toevoegen</button><ul class="list">${sorted().map(runItem).join('')}</ul>
      <h2>Back-up</h2><p class="soft" style="margin-bottom:12px">Je loopjes staan alleen op deze telefoon. Bewaar af en toe een back-up, bijvoorbeeld in Bestanden.</p><div class="row"><button class="btn alt" data-a="export">Bewaren</button><button class="btn alt" data-a="import">Terugzetten</button></div><input type="file" id="file" accept=".json,application/json" hidden>`;
  },
};
function render(top) {
  $('#view').innerHTML = V[tab]();
  $('#tabs').innerHTML = Object.entries(TABS).map(([k, n]) => `<button data-a="tab" data-t="${k}" ${k === tab ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>${n}</button>`).join('');
  if (tab === 'trip') { const g = game(); Kaart.mount($('#map'), { km: g.km, stops: G.STOPS, onPick: i => { $('#stop').innerHTML = stopCard(g, i); } }); }
  if (top) scrollTo(0, 0);
}
const sheet = $('#sheet');
const open = h => { sheet.innerHTML = h; if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; };
const closeBtn = '<button class="btn alt" data-a="close">Sluiten</button>';

const NAME = { warm: 'Inwandelen', run: 'Rennen', walk: 'Wandelen', fast: 'Vlot', easy: 'Rustig', cool: 'Uitwandelen' };
function routeSvg(pts) {
  if (pts.length < 2) return '';
  const k = Math.cos(pts[0][0] * Math.PI / 180), P = pts.map(p => [p[1] * k, -p[0], p[2]]);
  const xs = P.map(p => p[0]), ys = P.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
  const z = Math.min(300 / (w || 1e-9), 160 / (h || 1e-9)), at = p => `${((p[0] - x0) * z + (340 - w * z) / 2).toFixed(1)} ${((p[1] - y0) * z + (200 - h * z) / 2).toFixed(1)}`;
  const [cx, cy] = at(P[0]).split(' ');
  return `<svg class="route" viewBox="0 0 340 200" role="img" aria-label="Je route"><path d="${P.map((p, i) => (i && !p[2] ? 'L' : 'M') + at(p)).join('')}" fill="none" stroke="var(--link)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="6" fill="var(--ink)"/></svg>`;
}
let edit = null;
function form(r, title) {
  edit = r; const s = Math.round(r.sec);
  open(`<h2>${title}</h2><form id="runform" class="stack">
    <label>Naam<input id="f-title" value="${esc(r.title)}" maxlength="80"></label>
    <label>Datum<input id="f-date" type="date" value="${r.date}" max="${today()}" required></label>
    <div class="row"><label>Minuten<input id="f-min" inputmode="numeric" value="${s ? Math.floor(s / 60) : ''}"></label><label>Seconden<input id="f-sec" inputmode="numeric" value="${s ? s % 60 : ''}"></label><label>Kilometer<input id="f-km" inputmode="decimal" value="${r.km ? r.km.toFixed(2).replace('.', ',') : ''}"></label></div>
    <p class="soft">Met kilometers erbij kom je verder richting Parijs.</p>
    ${r.gap ? '<p class="soft">De GPS viel onderweg even weg. De afstand is daar in een rechte lijn geschat.</p>' : ''}
    <div><label>Hoe ging het?</label><div class="feel" style="margin-top:6px">${FEEL.map((f, i) => `<button type="button" data-a="feel" data-i="${i + 1}" aria-pressed="${r.feel === i + 1}">${f}</button>`).join('')}</div></div>
    <label class="sw"><span>Het regende<small>Goed voor een badge.</small></span><input type="checkbox" role="switch" id="f-rain" ${r.rain ? 'checked' : ''}></label>
    <label>Notitie<textarea id="f-note" rows="2" maxlength="500">${esc(r.note)}</textarea></label>
    <button class="btn">Opslaan</button><button type="button" class="btn alt" data-a="${r.fresh ? 'discard' : 'close'}">${r.fresh ? 'Niet bewaren' : 'Annuleren'}</button></form>`);
}
const blank = o => ({ id: Date.now().toString(36), date: today(), title: 'Loopje', sec: 0, km: null, feel: null, rain: false, block: null, note: '', key: null, splits: [], pts: [], gap: false, ...o });

// Het langste stuk rennen dat je echt hebt afgemaakt.
function ranBlock(l, el) {
  if (!l.steps) return l.key && l.km && l.dist >= l.km * 1000 ? Math.round(el) : null;
  let t = 0, b = 0;
  for (const s of l.steps) { t += s.s; if (t <= el + 1 && (s.t === 'run' || s.t === 'fast')) b = Math.max(b, s.s); }
  return b || null;
}
function party(b, r) {
  const g = game(), had = new Set(b.badges.filter(x => x.got).map(x => x.id)), fresh = g.badges.filter(x => x.got && !had.has(x.id)), stops = G.STOPS.filter(s => s.km > b.km && s.km <= g.km);
  if (g.points <= b.points) { sheet.close(); return toast(G.counts(r) ? 'Opgeslagen.' : 'Opgeslagen. Vanaf 10 minuten of 1 km krijg je punten.'); }
  open(`<div class="win">${kenny('juicht')}<p>Training binnen</p><b>+${g.points - b.points}</b><p>punten</p></div>
    ${g.level > b.level ? `<h2>Level ${g.level}: ${g.title}</h2><p>Verdiend. Op naar level ${g.level + 1}.</p>` : `<h2>Level ${g.level}: ${g.title}</h2><p class="soft">Nog ${g.hi - g.points} punten tot level ${g.level + 1}.</p>`}<div class="bar"><i style="width:${g.pct}%"></i></div>
    ${stops.map(s => `<h2 style="margin-top:24px">Aangekomen in ${s.name}</h2><p>${s.text}</p>`).join('')}
    ${g.streak.saved > b.streak.saved ? `<h2 style="margin-top:24px">Reeks gered</h2><p>${g.streak.now} weken. Laat het niet nog eens gebeuren.</p>` : g.streak.now > b.streak.now ? `<h2 style="margin-top:24px">Week gehaald</h2><p>Je reeks staat op ${g.streak.now} ${g.streak.now === 1 ? 'week' : 'weken'}.</p>` : ''}
    ${fresh.length ? `<h2 style="margin-top:24px">${fresh.length === 1 ? 'Nieuwe badge' : 'Nieuwe badges'}</h2><ul class="badges">${fresh.map(medal).join('')}</ul>` : ''}<button class="btn" style="margin-top:24px" data-a="close">Verder</button>`);
}

/* Geluid */
let ac;
function unlock() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'transient'; } catch {}
  try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch {}
}
function beep(hz = 880, dur = .14) {
  if (!S.set.beep || !ac) return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
  o.frequency.value = hz; g.gain.setValueAtTime(.6, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
}
function say(t, after) { // after: wacht op de vorige zin in plaats van die af te breken
  if (!S.set.voice || !window.speechSynthesis) return;
  const u = new SpeechSynthesisUtterance(t); u.lang = 'nl-NL';
  const v = speechSynthesis.getVoices().find(v => v.lang.replace('_', '-').startsWith('nl-NL')); if (v) u.voice = v;
  if (!after) speechSynthesis.cancel(); speechSynthesis.speak(u);
}
const spoken = s => { s = Math.round(s); const m = Math.floor(s / 60), r = s % 60; return [m && `${m} ${m === 1 ? 'minuut' : 'minuten'}`, r && `${r} seconden`].filter(Boolean).join(' en '); };

/* Tijdens het lopen */
let L = null, ticker, watch = null, lock = null, saved = 0, gpsMsg = '', shown = '';
const elapsed = () => (L.acc + (L.from ? Date.now() - L.from : 0)) / 1000;
const keep = () => { try { localStorage.setItem(LIVE, JSON.stringify({ ...L, acc: elapsed() * 1000, from: null })); } catch {} saved = Date.now(); };
async function awake() { try { if (L?.from && !document.hidden && (!lock || lock.released)) lock = await navigator.wakeLock.request('screen'); } catch { lock = null; } }
function gpsOn() {
  if (!L.gps || watch !== null) return;
  if (!navigator.geolocation) { gpsMsg = 'GPS werkt niet op dit toestel'; return; }
  gpsMsg = 'GPS zoekt je locatie';
  watch = navigator.geolocation.watchPosition(p => {
    if (!L?.from) return;
    const { latitude: lat, longitude: lng, accuracy: acc } = p.coords;
    gpsMsg = acc <= 35 ? '' : 'GPS is nog niet nauwkeurig';
    const was = L.dist;
    for (const s of C.addPoint(L, { lat, lng, acc, t: p.timestamp }, elapsed())) if (S.set.kms) say(`${s.k} kilometer. Laatste kilometer in ${spoken(s.s)}.`);
    if (L.km && was < L.km * 500 && L.dist >= L.km * 500) half();
    if (L.km && was < L.km * 1000 && L.dist >= L.km * 1000) { beep(1200, .5); say('Afstand gehaald. Netjes. Dat staat.'); }
  }, e => { gpsMsg = e.code === 1 ? 'Geen toegang tot je locatie. De tijd loopt wel door.' : 'GPS-signaal is even weg'; if (e.code === 1) gpsOff(); }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
}
function gpsOff() { if (watch !== null) navigator.geolocation.clearWatch(watch); watch = null; }
function start(o) {
  unlock(); sheet.close();
  L = { title: 'Vrij rondje', steps: null, km: null, key: null, ...o, date: today(), gps: S.set.gps, acc: 0, from: Date.now(), dist: 0, pts: [], splits: [], last: null, trail: [], gap: false, idx: -1 };
  gpsMsg = ''; navigator.storage?.persist?.();
  if (!L.steps) say('Start. Lopen!');
  go();
}
function go() { shown = ''; $('#live').hidden = false; gpsOn(); awake(); clearInterval(ticker); ticker = setInterval(tick, 200); tick(); keep(); }
const half = () => { L.half = true; beep(990, .3); say('Je bent op de helft. Omkeren kan nu.', true); };
let lastBeep = '';
function tick() {
  if (!L) return;
  const el = elapsed(), cur = L.steps && C.stepAt(L.steps, el);
  if (L.from && L.steps) {
    const i = cur ? cur.i : L.steps.length;
    if (i !== L.idx) {
      L.idx = i;
      if (!cur) { beep(1200, .6); say('Training klaar. Netjes. Dat staat.'); }
      else { beep(1200, .35); const s = cur.step; say(`${NAME[s.t]}, ${spoken(cur.left)}.${s.of > 1 && s.n === s.of ? ' Dit is de laatste. Niet verslappen.' : ''}`); }
      keep();
    } else if (cur && cur.left <= 3) { const b = `${i}:${Math.ceil(cur.left)}`; if (b !== lastBeep) { lastBeep = b; beep(); } }
  }
  if (L.from && L.steps && !L.half) {
    const h = C.total(L.steps) / 2;
    if (el >= h + 20) L.half = true; // scherm was op slot, de melding komt te laat
    else if (el >= h) half();
  }
  if (L.from && Date.now() - saved > 5000) keep();
  drawLive(el, cur);
}
function drawLive(el, cur) {
  const hard = !L.steps || (cur && (cur.step.t === 'run' || cur.step.t === 'fast'));
  const box = $('#live'), t = cur?.step;
  box.className = !L.from ? 'paused' : hard ? 'hard' : 'easy';
  let pc = '–';
  if (L.trail.length > 1) { const a = L.trail[0], b = L.trail.at(-1); if (el - b.el < 20) pc = C.pace(b.el - a.el, (b.dist - a.dist) / 1000) || (b.dist > a.dist ? C.clock((b.el - a.el) / ((b.dist - a.dist) / 1000)) : pc); }
  const state = L.from ? 'on' : 'off';
  if (shown !== state) {
    shown = state;
    box.innerHTML = `<div><p class="phase" id="l-phase"></p><p id="l-sub" style="margin-top:6px"></p></div><div class="mid">${L.steps || (L.km && L.gps) ? '<p class="pct" id="l-pct"></p>' : ''}${L.steps ? `<div class="lane"><div id="l-runner">${kenny('rent')}</div></div><div class="blocks" aria-hidden="true">${L.steps.map(s => `<div class="${s.t === 'run' || s.t === 'fast' ? 'hi' : ''}" style="flex:${s.s}"><i></i></div>`).join('')}</div>` : L.km && L.gps ? `<div class="lane"><div id="l-runner">${kenny('rent')}</div></div><div class="bar"><i id="l-bar"></i></div>` : ''}<div class="big ${L.steps || (L.km && L.gps) ? 'less' : ''}" id="l-big" role="timer"></div>${L.steps ? '<p id="l-left"></p>' : ''}</div><div><p class="msg" id="l-msg"></p><div class="trio" style="margin:12px 0 20px"><div><b id="l-a"></b><span id="l-an"></span></div><div><b id="l-km"></b><span>km</span></div><div><b id="l-pc"></b><span>nu per km</span></div></div><div class="row"><button class="btn" data-a="${L.from ? 'pause' : 'resume'}">${L.from ? 'Pauze' : 'Verder'}</button>${L.from ? '' : '<button class="btn alt" data-a="finish">Stoppen</button>'}</div></div>`;
  }
  const put = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
  put('#l-phase', !L.from ? 'Gepauzeerd' : L.steps ? (t ? NAME[t.t] : 'Klaar!') : L.title);
  put('#l-sub', L.steps ? (t ? `${t.of > 1 ? `${t.n} van ${t.of} · ` : ''}${cur.next ? `straks: ${NAME[cur.next.t].toLowerCase()}` : 'laatste onderdeel'}` : 'Alle onderdelen gedaan') : L.km ? `Doel: ${C.km(L.km)} km` : '');
  put('#l-big', cur ? C.clock(Math.ceil(cur.left)) : C.clock(Math.floor(el)));
  if (L.steps) {
    const all = C.total(L.steps); let at = 0;
    put('#l-pct', `${Math.min(100, Math.floor(el / all * 100))}%`);
    put('#l-left', t ? `nog ${t.t === 'run' || t.t === 'fast' ? 'te rennen' : 'in dit blok'}` : 'totale tijd');
    box.querySelectorAll('.blocks i').forEach((b, i) => { b.style.width = `${Math.min(1, Math.max(0, (el - at) / L.steps[i].s)) * 100}%`; at += L.steps[i].s; });
  } else if ($('#l-pct')) { const p = Math.min(100, Math.floor(L.dist / L.km / 10)); put('#l-pct', `${p}%`); $('#l-bar').style.width = `${p}%`; }
  if ($('#l-runner')) $('#l-runner').style.left = $('#l-pct').textContent;
  put('#l-a', cur ? C.clock(Math.floor(el)) : C.pace(el, L.dist / 1000) || '–');
  put('#l-an', cur ? 'totaal' : 'gemiddeld');
  put('#l-km', L.gps ? (L.dist / 1000).toFixed(2).replace('.', ',') : '–');
  put('#l-pc', L.gps ? pc : '–');
  put('#l-msg', L.from ? (gpsMsg || (L.gps ? 'Houd je scherm aan voor GPS en geluid' : 'Houd je scherm aan voor geluid')) : '');
}
function endLive() { clearInterval(ticker); gpsOff(); lock?.release?.().catch(() => {}); lock = null; window.speechSynthesis?.cancel(); L = null; $('#live').hidden = true; }

/* Alle knoppen */
const A = {
  tab(d) { tab = d.t; draft = null; render(1); },
  close() { sheet.close(); },
  goal(d) { draft.goal = d.k; render(); },
  day(d) { const i = +d.i; draft.days = draft.days.includes(i) ? draft.days.filter(x => x !== i) : [...draft.days, i]; render(); },
  makeplan() { S.plan = { id: 'p' + Date.now().toString(36), goal: draft.goal, start: draft.start || today(), days: draft.days }; draft = null; save(); render(1); toast('Je schema staat klaar.'); },
  shift() { const n = upcoming(sessions()); S.plan.start = C.addDays(S.plan.start, 7 * Math.ceil((C.fromIso(today()) - C.fromIso(n.date)) / 6048e5)); save(); render(1); toast('Je schema loopt weer gelijk. Nu volhouden.'); },
  newplan() { draft = S.plan ? { goal: S.plan.goal, start: today(), days: [...S.plan.days] } : null; tab = 'plan'; render(1); },
  cancelplan() { draft = null; render(1); },
  session(d) {
    const s = sessions().find(x => x.key === d.k);
    const parts = s.steps ? `<ul class="list">${[...s.steps.reduce((m, x) => { const k = NAME[x.t] + ' ' + C.clock(x.s); return m.set(k, { x, n: (m.get(k)?.n || 0) + 1 }); }, new Map()).values()].map(({ x, n }) => `<li class="sw"><b>${NAME[x.t]}</b><span>${n > 1 ? `${n} x ` : ''}${C.clock(x.s)}</span></li>`).join('')}</ul>` : `<p>${s.final ? 'Hier heb je voor getraind. Begin rustig en geniet ervan.' : 'Loop in een tempo waarin je nog kunt praten.'}</p>`;
    open(`<h2>${esc(s.title)}</h2><p class="soft">${s.run ? 'Gedaan' : due(s)} · week ${s.week} · ${len(s)}</p><div class="stack" style="margin-top:16px">${parts}${s.run ? `<button class="btn" data-a="open" data-id="${esc(s.run.id)}">Bekijk je loopje</button>` : `<button class="btn" data-a="startses" data-k="${s.key}">Start training</button>${S.music ? musicBtn('alt') : ''}<button class="btn alt" data-a="did" data-k="${s.key}">Al gedaan, zelf invullen</button>`}${closeBtn}</div>`);
  },
  startses(d) { const s = sessions().find(x => x.key === d.k); start({ title: s.title, steps: s.steps || null, km: s.km || null, key: s.key }); },
  did(d) { const s = sessions().find(x => x.key === d.k); form(blank({ title: s.title, key: s.key, km: s.km || null, block: s.steps ? Math.max(0, ...s.steps.filter(x => x.t === 'run' || x.t === 'fast').map(x => x.s)) : null, sec: s.steps ? C.total(s.steps) : 0 }), 'Training invullen'); },
  free() { start({}); },
  custom() { const c = S.custom; start({ title: `${c.reps} x ${C.clock(c.run)} rennen`, steps: C.intervals(c.run, c.walk, c.reps, c) }); },
  adj(d) { S.custom[d.k] = Math.min(+d.hi, Math.max(+d.lo, S.custom[d.k] + +d.d)); save(); const y = scrollY; render(); scrollTo(0, y); $(`[data-a=adj][data-k=${d.k}][data-d="${d.d}"]`).focus({ preventScroll: true }); },
  music() {
    open(`<h2>Jouw hardlooplijst</h2><p>Open je lijst in Spotify, tik op <b>Delen</b> en dan op <b>Link kopiëren</b>. Plak de link hieronder.</p><form id="musicform" class="stack" style="margin-top:16px">
      <label>Link van je lijst<input id="f-music" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://open.spotify.com/playlist/..."></label><button class="btn">Opslaan</button>${S.music ? '<button type="button" class="btn alt" data-a="nomusic">Lijst weghalen</button>' : ''}<button type="button" class="btn alt" data-a="close">Annuleren</button></form>
      <p class="soft" style="margin-top:16px">Zet je muziek aan voordat je de training start, en ga dan terug naar Kenny.</p>`);
  },
  nomusic() { S.music = ''; save(); sheet.close(); render(); },
  sound() { unlock(); beep(1200, .35); say('Rennen, twee minuten.'); if (!S.set.beep && !S.set.voice) toast('Stem en piepjes staan allebei uit.'); },
  pause() { L.acc = elapsed() * 1000; L.from = null; L.last = null; L.trail = []; gpsOff(); lock?.release?.().catch(() => {}); lock = null; tick(); keep(); },
  resume() { unlock(); L.from = Date.now(); go(); },
  finish() { form(blank({ date: L.date, title: L.title, block: ranBlock(L, elapsed()), sec: Math.round(elapsed()), km: L.dist > 50 ? L.dist / 1000 : null, key: L.key, splits: L.splits.map(Math.round), pts: C.thin(L.pts), gap: L.gap, fresh: true }), 'Dat staat.'); },
  discard() { open('<h2>Dit loopje weggooien?</h2><p>Je tijd en afstand gaan dan verloren.</p><div class="stack" style="margin-top:20px"><button class="btn" data-a="finish">Toch bewaren</button><button class="btn alt" data-a="really">Weggooien</button></div>'); },
  really() { localStorage.removeItem(LIVE); endLive(); sheet.close(); render(); },
  feel(d) { edit.feel = edit.feel === +d.i ? null : +d.i; sheet.querySelectorAll('.feel button').forEach((b, i) => b.setAttribute('aria-pressed', edit.feel === i + 1)); },
  add() { form(blank(), 'Loopje toevoegen'); },
  open(d) {
    const r = S.runs.find(x => x.id === d.id), top = Math.max(...r.splits);
    open(`<h2>${esc(r.title)}</h2><p class="soft">${nice(r.date)}${r.feel ? ` · ${FEEL[r.feel - 1]}` : ''}</p>${routeSvg(r.pts)}<div class="figs" style="margin-top:16px"><div><b>${C.clock(r.sec)}</b><span>tijd</span></div><div><b>${r.km ? C.km(r.km) + ' km' : 'Niet gemeten'}</b><span>afstand</span></div>${C.pace(r.sec, r.km) ? `<div><b>${C.pace(r.sec, r.km)}</b><span>gemiddeld per km</span></div>` : ''}</div>
      ${r.splits.length ? `<h2 style="margin-top:24px">Per kilometer</h2>${r.splits.map((s, i) => `<div class="row" style="margin:6px 0"><span style="flex:0 0 24px">${i + 1}</span><div class="bar" style="margin:0"><i style="width:${s / top * 100}%"></i></div><b style="flex:0 0 52px;text-align:right">${C.clock(s)}</b></div>`).join('')}` : ''}
      ${r.note ? `<p style="margin-top:16px;white-space:pre-wrap">${esc(r.note)}</p>` : ''}<div class="stack" style="margin-top:20px"><div class="row"><button class="btn alt" data-a="edit" data-id="${esc(r.id)}">Aanpassen</button><button class="btn alt" data-a="del" data-id="${esc(r.id)}">Verwijderen</button></div>${closeBtn}</div>`);
  },
  edit(d) { form({ ...S.runs.find(x => x.id === d.id) }, 'Loopje aanpassen'); },
  del(d) { open(`<h2>Loopje verwijderen?</h2><p>Dit kun je niet terugdraaien.</p><div class="stack" style="margin-top:20px"><button class="btn" data-a="delyes" data-id="${esc(d.id)}">Verwijderen</button>${closeBtn}</div>`); },
  delyes(d) { S.runs = S.runs.filter(r => r.id !== d.id); save(); sheet.close(); render(); },
  async export() {
    const f = new File([JSON.stringify({ app: 'rondje', ...S })], `kenny-${today()}.json`, { type: 'application/json' });
    if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000);
  },
  import() { $('#file').click(); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) A[b.dataset.a](b.dataset); });
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.dataset.set) { S.set[t.dataset.set] = t.checked; save(); }
  if (t.id === 'start') draft.start = t.value;
  if (t.id === 'file' && t.files[0]) {
    try {
      const d = JSON.parse(await t.files[0].text());
      if (d.app !== 'rondje' || !Array.isArray(d.runs)) throw 0;
      const have = new Set(S.runs.map(r => r.id)), add = d.runs.map(C.cleanRun).filter(r => r && !have.has(r.id));
      S.runs.push(...add); S.plan ||= C.cleanPlan(d.plan); if (!S.music || S.music === LIST) S.music = C.spotify(d.music) || S.music;
      const ok = save(); render(); if (ok) toast(`${add.length} ${add.length === 1 ? 'loopje' : 'loopjes'} teruggezet.`);
    } catch { toast('Dit bestand is geen back-up van Kenny.'); }
    t.value = '';
  }
});
document.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id === 'musicform') {
    const m = C.spotify($('#f-music').value);
    if (!m) return toast('Dit is geen Spotify-link. Kopieer de link via Delen in Spotify.');
    S.music = m; if (save()) { sheet.close(); render(); toast('Je hardlooplijst staat klaar.'); }
    return;
  }
  const v = id => $('#f-' + id).value, sec = Math.round((C.num(v('min')) || 0) * 60 + (C.num(v('sec')) || 0)), typed = C.num(v('km'));
  if (!sec && !typed) return toast('Vul een tijd of een afstand in.');
  const { fresh, ...r } = edit;
  // Niet aangepast? Dan blijft de precieze gemeten afstand staan.
  const dist = r.km && typed !== null && typed.toFixed(2) === r.km.toFixed(2) ? r.km : typed || null;
  Object.assign(r, { title: v('title').trim() || 'Loopje', date: v('date') || r.date, sec, km: dist, note: v('note').trim(), rain: $('#f-rain').checked });
  const before = game();
  const old = S.runs, i = old.findIndex(x => x.id === r.id);
  S.runs = i < 0 ? [...old, r] : old.map(x => (x.id === r.id ? r : x));
  if (!save()) { S.runs = old; return; }
  if (fresh) { localStorage.removeItem(LIVE); endLive(); tab = 'home'; }
  render(fresh);
  if (i < 0) party(before, r); else { sheet.close(); toast('Opgeslagen.'); }
});
document.addEventListener('visibilitychange', () => { if (!L) { if (!document.hidden && !sheet.open && !draft) render(); return; } if (document.hidden) keep(); else { awake(); ac?.resume?.(); tick(); } });

render();
const back = read(LIVE);
if (back?.title && Array.isArray(back.pts)) { L = { ...back, from: null, last: null, trail: [] }; $('#live').hidden = false; tick(); toast('Je loopje stond nog open en is gepauzeerd.'); }
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
}
