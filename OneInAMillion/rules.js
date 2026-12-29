'use strict';
/* Rules shared by the game (as a plain script) and the server (as an import), so both always agree. */
globalThis.RULES = (() => {
  const { min, max, floor, round } = Math;
  const seeded = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  /* 20 levels: 4 leagues of 5 tracks. Wins earn league points, and points alone decide the league. */
  const LEAGUES = [
    { n: 'Bronze',  c: '#e09a5b', d: '#8a4a1f', from: 0,    win: 100, aces: ['Swimothy', 'Sir Wiggles', 'Gunther', 'Baroness Whip', 'King Kevin'] },
    { n: 'Silver',  c: '#d5dde8', d: '#71809a', from: 500,  win: 120, aces: ['Slick Rita', 'The Eel', 'Doc Plasma', 'Madam Mitosis', 'Baron Von Tail'] },
    { n: 'Gold',    c: '#ffcf3f', d: '#b0720c', from: 1100, win: 140, aces: ['Goldie Fin', 'Turbo Nadia', 'Acid Alice', 'Captain Clot', 'Midas'] },
    { n: 'Diamond', c: '#8eeaff', d: '#2479b8', from: 1800, win: 160, aces: ['Glacier', 'Lady Quartz', 'Null', 'The Surgeon', 'Emperor Zygo'] }
  ];
  const COST = [60, 120, 200, 320], GEAR = ['tail', 'skin', 'mito', 'enz'];
  const leagueOf = p => LEAGUES.reduce((l, g, i) => p >= g.from ? i : l, 0);
  const level = n => { const l = floor(n / 5), t = n % 5; return { l, t, no: n, L: 12000 + t * 1400 + l * 1900, riv: 12 + t + l * 2 }; };
  const levelOpen = (s, n) => s.lp >= LEAGUES[floor(n / 5)].from && (n % 5 === 0 || !!s.won[n - 1] || !!s.won[n]);
  const NAMES = ['Gary', 'Tadpole Tony', 'Gene', 'Chromo Sam', 'Wrigley', 'Squirmin Herman', 'Helix', 'Motile Mo', 'Doug', 'Lord Nucleus', 'Micro Mike', 'Finley', 'Wiggbert', 'Zyggy', 'Bob', 'Dash Gordon', 'Slippy Pete', 'Noodle', 'Colin', 'Big Phil', 'Swish', 'Tailgate Ted', 'Nigel', 'Splashley'];
  const MORE = ['Blip', 'Captain Squiggle', 'Olga', 'Tiny Tim', 'Wrong Way Ray', 'Pip', 'Marlowe', 'Zoom Zoe', 'Uncle Goo', 'Fizz', 'Lefty', 'Dizzy Dora', 'Sprout', 'Hank', 'Professor Swim', 'Nibbles', 'Jet Lee-Anne', 'Moss', 'Rocket Ron', 'Bubbles', 'Crash Carla', 'Otto', 'Skid', 'Mango', 'Vera', 'Twitch', 'Boris', 'Pepper', 'Loopy Lou', 'Ziggurat', 'Ferris', 'Dot'];
  /* each league's 19 computer players: always the same names, and the ones you meet in its races */
  const rand = seeded(4242), all = [...NAMES, ...MORE]; for (let j = all.length - 1; j > 0; j--) { const k = floor(rand() * (j + 1)); [all[j], all[k]] = [all[k], all[j]]; }
  const CPU = LEAGUES.map((g, l) => g.aces.map((n, i) => ({ n, f: .5 + i * .1, v: .1 })).concat(all.slice(l * 14, l * 14 + 14).map(n => ({ n, f: .02 + rand() * .72, v: rand() }))));
  /* their scores creep up as you race, but never out of their league. Online everyone sees the same ones (races = 25) */
  const cpuRows = (l, races) => { const lo = LEAGUES[l].from, hi = l < 3 ? LEAGUES[l + 1].from - 1 : 2550; return CPU[l].map(b => ({ n: b.n, s: round(lo + (hi - lo) * min(.96, b.f + b.v * min(.25, races * .006))), cpu: true })); };

  const fresh = () => ({ lp: 0, dna: 0, races: 0, up: { tail: 0, skin: 0, mito: 0, enz: 0 }, won: {}, cups: {} });
  /* e: v level, w won, p place, o somebody reached the egg, k rivals popped, h spare lives left, t seconds, d DNA picked up, n friend race */
  function race(s, e) {
    const got = [], award = k => { if (!s.cups[k]) { s.cups[k] = 1; got.push(k); } };
    if (e.n) { const dna = e.d + (e.w ? 60 : 20); s.dna += dna; award('pal'); return { pts: 0, dna, got }; }
    const v = level(e.v), lg = LEAGUES[v.l], was = leagueOf(s.lp), first = !!e.w && !s.won[e.v];
    const pts = e.w ? first ? lg.win : lg.win / 4 : e.o && !s.won[e.v] ? { 2: 30, 3: 20 }[e.p] || 0 : 0, dna = e.d + (e.w ? 50 + e.v * 8 : 15);
    s.lp += pts; s.dna += dna; s.races++;
    if (e.w) { s.won[e.v] = min(s.won[e.v] || 1e9, e.t); if (e.h === 2) award('clean'); if (e.h === 0) award('close'); if (!e.k) award('peace'); }
    if (e.k >= 10) award('pop10');
    return { pts, dna, got, first, was, now: leagueOf(s.lp) };
  }
  function buy(s, k) { const l = s.up[k]; if (!GEAR.includes(k) || l > 3 || s.dna < COST[l]) return false; s.dna -= COST[l]; s.up[k]++; if (GEAR.every(q => s.up[q] > 3)) s.cups.kit = 1; return true; }
  return { seeded, LEAGUES, COST, GEAR, NAMES, MORE, CPU, leagueOf, level, levelOpen, cpuRows, fresh, race, buy, CUPS: ['pop10', 'clean', 'peace', 'close', 'top', 'world', 'pal', 'kit'] };
})();
