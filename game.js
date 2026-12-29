// Spelregels. Alles wordt uitgerekend uit je loopjes, dus aanpassen of verwijderen klopt altijd.
(function (root) {
  const C = typeof require !== 'undefined' ? require('./core.js') : root.Core;
  const GOAL = 3; // loopjes per week
  const LEVELS = ['Starter', 'Aantrekker', 'Doorzetter', 'Stoeptegel', 'Rondjesmaker', 'Bikkel', 'Kilometervreter', 'Asfaltheld', 'Tempomaker', 'Volhouder', 'IJzeren wil', 'Machine', 'Koploper', 'Topvorm', 'Legende'];
  // Afstanden langs de weg, bij benadering.
  const STOPS = [
    [0, 'Amersfoort', 'Hier begint het. Geen weg terug.'],
    [23, 'Utrecht', 'De Dom gezien? Mooi. Doorlopen.'], [38, 'Vianen', 'De Lek over. Je bent de provincie al bijna uit.'], [61, 'Gorinchem', 'Een vestingstad. Lopen over de wallen telt ook.'],
    [101, 'Breda', 'De Grote Kerk zag je al van ver.'], [153, 'Antwerpen', 'Eerste grens gehaald. Even kijken bij de kathedraal, en door.'], [178, 'Mechelen', 'De Sint-Romboutstoren heeft ruim 500 treden. Vandaag niet.'],
    [205, 'Brussel', 'Een wafel op de Grote Markt heb je verdiend.'], [270, 'Bergen', 'Halverwege. Nu niet verslappen.'], [305, 'Valenciennes', 'Frankrijk! Tweede grens binnen.'], [338, 'Cambrai', 'Bekend om zijn muntsnoepjes. Neem er een en loop door.'],
    [378, 'Saint-Quentin', 'De basiliek steekt boven alles uit. Jij ook.'], [448, 'Compiègne', 'Een paleis en een groot bos. Laatste lange stuk zit erop.'], [483, 'Senlis', 'Je ruikt Parijs bijna.'], [533, 'Parijs', 'Je bent er. Helemaal zelf gelopen.'],
  ].map(([km, name, text]) => ({ km, name, text }));

  const counts = r => r.sec >= 600 || r.km >= 1;
  const levelFrom = l => 50 * (l - 1) * (l + 2);

  function streak(byWeek, first, now) {
    let s = 0, risk = false, best = 0, saved = 0;
    for (let w = first; w <= now; w = C.addDays(w, 7)) {
      const n = byWeek[w] || 0, cur = w === now;
      if (risk) {
        if (n > GOAL) { s += 2; risk = false; saved++; }
        else if (!cur) { risk = false; s = n >= GOAL ? 1 : 0; }
      } else if (n >= GOAL) s++;
      else if (!cur) { if (n === GOAL - 1 && s > 0) risk = true; else s = 0; }
      best = Math.max(best, s);
    }
    return { now: s, risk, best, saved };
  }

  function game(all, today, sessions = []) {
    const runs = all.filter(r => counts(r) && r.date <= today).sort((a, b) => a.date.localeCompare(b.date) || (a.id < b.id ? -1 : 1));
    const now = C.monday(today), by = {};
    for (const r of runs) { const m = C.monday(r.date); by[m] = (by[m] || 0) + 1; }
    const full = Object.values(by).filter(n => n >= GOAL).length;
    const km = runs.reduce((a, r) => a + (r.km || 0), 0), planned = runs.filter(r => r.key).length;
    const points = runs.length * 50 + planned * 50 + Math.floor(km * 10 + 1e-6) + full * 100;
    let lvl = 1; while (points >= levelFrom(lvl + 1)) lvl++;
    const st = runs.length ? streak(by, C.monday(runs[0].date), now) : { now: 0, risk: false, best: 0, saved: 0 };
    const far = Math.max(0, ...runs.map(r => r.km || 0)), blocks = runs.filter(r => r.block);
    const done = sessions.filter(s => s.run).length, back = runs.some((r, i) => i && r.date >= C.addDays(runs[i - 1].date, 14));
    const B = (id, face, name, how, have, need) => ({ id, face, name, how, have: Math.min(have, need), need, got: have >= need });
    const badges = [
      B('r1', '1', 'De deur uit', 'Loop je eerste rondje', runs.length, 1), B('week', '3x', 'Volle week', 'Loop 3 keer in een week', full, 1), B('r10', '10', 'Tien keer gegaan', 'Loop 10 keer', runs.length, 10), B('r25', '25', 'Geen toeval meer', 'Loop 25 keer', runs.length, 25), B('r50', '50', 'Vaste prik', 'Loop 50 keer', runs.length, 50),
      B('b5', "5'", 'Vijf minuten', 'Ren 5 minuten achter elkaar', Math.max(0, ...blocks.map(r => r.block)) / 60, 5), B('b20', "20'", 'Twintig minuten', 'Ren 20 minuten achter elkaar', Math.max(0, ...blocks.map(r => r.block)) / 60, 20),
      B('k3', '3 km', 'Drie kilometer', 'Loop 3 km in een keer', far, 3), B('k5', '5 km', 'Vijf kilometer', 'Loop 5 km in een keer', far, 5), B('k10', '10 km', 'De tien', 'Loop 10 km in een keer', far, 10),
      B('t50', '50', 'Vijftig op de teller', 'Loop samen 50 km', km, 50), B('t100', '100', 'Honderd op de teller', 'Loop samen 100 km', km, 100), B('t250', '250', 'Kwart van duizend', 'Loop samen 250 km', km, 250),
      B('s4', '4 wk', 'Maand strak', 'Houd je weekreeks 4 weken vol', st.best, 4), B('s8', '8 wk', 'Niet te stoppen', 'Houd je weekreeks 8 weken vol', st.best, 8), B('save', 'SOS', 'Reeks gered', 'Red je weekreeks met een inhaaltraining', st.saved, 1),
      B('rain', 'nat', 'Regenrondje', 'Loop een keer in de regen', runs.filter(r => r.rain).length, 1), B('back', 'hup', 'Terug van weggeweest', 'Loop weer na minstens 2 weken pauze', back ? 1 : 0, 1), B('half', '1/2', 'Over de helft', 'Doe de helft van je schema', sessions.length ? done / sessions.length * 100 : 0, 50), B('plan', 'af', 'Schema af', 'Rond je hele schema af', sessions.length ? done / sessions.length * 100 : 0, 100),
    ];
    const at = STOPS.filter(s => km >= s.km).at(-1), next = STOPS.find(s => s.km > km) || null;
    const lo = levelFrom(lvl), hi = levelFrom(lvl + 1);
    return { n: runs.length, points, level: lvl, title: LEVELS[Math.min(lvl, LEVELS.length) - 1], lo, hi, pct: (points - lo) / (hi - lo) * 100, week: by[now] || 0, streak: st, km, at, next, badges,
      grow: { n: runs.length, block: blocks.length ? [blocks[0].block, Math.max(...blocks.map(r => r.block))] : null, far: runs.some(r => r.km) ? [runs.find(r => r.km).km, far] : null } };
  }

  // Streng, maar nooit door pijn heen.
  function coach(g, next, today) {
    const pick = a => a[C.fromIso(today).getDate() % a.length], left = GOAL - g.week, late = next && next.date < today;
    const days = 7 - (C.fromIso(today).getDay() + 6) % 7, tot = days === 1 ? 'alleen vandaag nog' : `nog ${days} dagen`;
    if (g.streak.risk) { const m = GOAL + 1 - g.week; return `Vorige week miste je een training. Je reeks staat op het spel. Loop deze week 4 keer om hem te redden: nog ${m} te gaan, ${tot}. Een rustig rondje van 10 minuten telt ook.`; }
    if (g.week >= GOAL) return 'Drie van de drie. Zo hoort het. Rust uit, dat is ook training.';
    if (late) return 'Deze training staat nog open. Geen smoes, gewoon inhalen.';
    if (next && next.date === today) return pick(['Vandaag is een loopdag. Schoenen aan.', 'Geen zin is geen reden. Je hoeft alleen te beginnen.', 'Je hebt dit zelf gepland. Doe het dan ook.']);
    if (left > days) return `Drie keer lukt deze week niet meer. Zorg dat je er nog zo veel mogelijk pakt.`;
    if (!g.n) return 'Je eerste training staat klaar. Zeg niets af.';
    return pick(['Rustdag. Gebruik hem goed, want de volgende training komt eraan.', `Nog ${left} deze week. Houd je agenda vrij.`]);
  }
  function mood(g, next, today) {
    if (g.streak.risk || (next && next.date < today && g.week < GOAL)) return 'boos';
    if (g.week >= GOAL) return 'juicht';
    return next && next.date > today && g.n ? 'rust' : 'streng';
  }
  const api = { mood, GOAL, STOPS, LEVELS, game, coach, counts, streak, levelFrom };
  if (typeof module !== 'undefined') module.exports = api; else root.Game = api;
})(this);
