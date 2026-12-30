'use strict';
{
/* ---------- data ---------- */
const $ = id => document.getElementById(id), TAU = Math.PI * 2;
const { sin, cos, abs, min, max, hypot, atan2, floor, PI, exp } = Math;
let random = Math.random; // swapped for a seeded one while a track is built, so every player gets the same track
const clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + random() * (b - a), pick = a => a[floor(random() * a.length)];
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const INK = '#3b0617', CREAM = '#fff4e2', TEAL = '#35e0d0', GOLD = '#ffd257';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const ITEMS = {
  seeker:  { n: 'Seeker darts',   k: 'Weapon', d: 'Two homing darts chase down whoever is ahead.' },
  mine:    { n: 'Spike mines',    k: 'Trap',   d: 'Drops three mines behind you. They blow on contact.' },
  turbo:   { n: 'Turbo tail',     k: 'Tool',   d: 'Big burst of speed. Rivals in your way get flattened.' },
  slick:   { n: 'Mucus slick',    k: 'Trap',   d: 'A sticky puddle that slows everyone but you.' },
  shield:  { n: 'Bubble shield',  k: 'Tool',   d: 'Soaks up all damage for six seconds.' },
  acid:    { n: 'Acid spray',     k: 'Weapon', d: 'A short, vicious cone of acid.' },
  decoy:   { n: 'Fake egg',       k: 'Trap',   d: 'Rivals fall in love with it. Then it explodes.' },
  chain:   { n: 'Nerve zapper',   k: 'Weapon', d: 'Lightning that jumps across five rivals and stuns them.' },
  hook:    { n: 'Tail hook',      k: 'Tool',   d: 'Yanks the rival ahead backwards and slings you past.' },
  whistle: { n: 'White cell whistle', k: 'Trap', d: 'Calls a white blood cell to hunt the race leader.' }
};
const RACES = [
  { n: 'The big push', d: 'Wide water and clumsy rivals. Learn the ropes.', L: 15000, riv: 15, sp: 1.03, dm: .6, ace: 'Swimothy',
    pal: ['#ff9d86', '#e8506a', '#b3254f', '#8d1741', '#6b0f33', '#4a0a25'], hz: { rbc: 14, mucus: 7, poly: 5, stream: 7 }, items: ['seeker', 'mine', 'turbo', 'slick', 'shield'] },
  { n: 'Valve alley', d: 'Muscle gates that open and close. Time it or get squeezed.', L: 17500, riv: 17, sp: 1.09, dm: 1, ace: 'Sir Wiggles',
    pal: ['#ff8f6b', '#d63a4a', '#8f1a3c', '#701232', '#540c29', '#3a071d'], hz: { gate: 8, rbc: 10, mucus: 9, poly: 5, stream: 6 }, items: ['acid', 'decoy'] },
  { n: 'The acid bath', d: 'Fizzing pools that burn anything careless.', L: 19500, riv: 18, sp: 1.14, dm: 1.3, ace: 'Gunther',
    pal: ['#e9d25c', '#c98a2e', '#7d3a24', '#622a20', '#48201c', '#2f1414'], hz: { acid: 18, gate: 3, poly: 7, stream: 6, rbc: 6 }, items: ['chain', 'hook'] },
  { n: 'Immune response', d: 'White cells patrol here. They eat first and never ask.', L: 21500, riv: 20, sp: 1.18, dm: 1.5, ace: 'Baroness Whip',
    pal: ['#63c7cf', '#2487a3', '#12506f', '#0e3f5b', '#0a2f47', '#071f31'], hz: { wbc: 11, gate: 3, mucus: 8, poly: 6, stream: 7, acid: 4 }, items: ['whistle'] },
  { n: 'The golden tube', d: 'Everything at once, and King Kevin has never lost.', L: 24000, riv: 22, sp: 1.23, dm: 1.7, ace: 'King Kevin',
    pal: ['#ffc46b', '#ee7a3c', '#a83232', '#86252f', '#651a29', '#42101f'], hz: { gate: 7, acid: 10, wbc: 7, mucus: 6, poly: 7, stream: 9, rbc: 8 }, items: [] }
];
const UPS = [
  { k: 'tail', n: 'Longer tail', d: 'Swim faster' }, { k: 'skin', n: 'Thicker membrane', d: 'More health' },
  { k: 'mito', n: 'Extra mitochondria', d: 'Dash for longer, recover sooner' }, { k: 'enz', n: 'Stronger enzymes', d: 'Blaster hits harder' }
];
const KINDS = {
  grunt:    { r: 17, hp: 40,  sp: 1,    body: '#ffe3cf', acc: '#ff8a5c', hat: '' },
  speeder:  { r: 15, hp: 32,  sp: 1.05, body: '#d9f0ff', acc: '#2f7df0', hat: 'goggles' },
  gunner:   { r: 18, hp: 52,  sp: .985, body: '#ffd9e0', acc: '#e0304a', hat: 'patch' },
  bruiser:  { r: 25, hp: 105, sp: .97,  body: '#ffd9a0', acc: '#7c5a3c', hat: 'helmet' },
  trapper:  { r: 18, hp: 50,  sp: .99,  body: '#dcf3c4', acc: '#38432b', hat: 'bowler' },
  ace:      { r: 24, hp: 170, sp: 1.035, body: '#fff0b0', acc: '#ffb800', hat: 'crown' }
};
const { LEAGUES, COST, CPU, NAMES, MORE, leagueOf, seeded } = RULES; // rules.js, shared with the server
const COLS = ['#35e0d0', '#ff8ad4', '#ffd257', '#9be15d', '#ff8a3c', '#8fb4ff'];

/* ---------- save ---------- */
const KEY = 'one-in-a-million'; // the game's first name; kept, like the app id and password salt, so nobody loses progress
let save = { dna: 0, up: { tail: 0, skin: 0, mito: 0, enz: 0 }, open: 1, kit: 'seeker', best: {}, mute: false, name: '' };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) save = { ...save, ...s, up: { ...save.up, ...s.up } }; } catch (e) {}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
/* ---------- leagues ---------- */
/* level 0..19: the track's theme, made longer, faster and nastier the higher you go */
const LEVELS = LEAGUES.flatMap((g, l) => RACES.map((r, t) => {
  const n = l * 5 + t;
  return { ...r, ...RULES.level(n), label: `${g.n} ${t + 1}`, sp: 1 + .38 * (n / 19) ** .8, dm: .5 + n * .06, tough: 1 + n * .09, hold: .79 + n * .007, dig: 6.8 - n * .17,
    ace: g.aces[t], hz: Object.fromEntries(Object.entries(r.hz).map(([k, v]) => [k, Math.round(v * (.9 + l * .18))])), items: RACES.slice(0, l ? 5 : t + 1).flatMap(q => q.items) };
}));
function standings(l) {
  const rows = RULES.cpuRows(l, save.races);
  for (const [n, s] of Object.entries(save.friends)) if (leagueOf(s) === l) rows.push({ n, s, friend: true });
  if (leagueOf(save.lp) === l) rows.push({ n: save.name || 'You', s: save.lp, me: true });
  return rows.sort((a, b) => b.s - a.s || (b.me ? 1 : 0) - (a.me ? 1 : 0)).map((r, i) => ({ ...r, r: i + 1 }));
}
const levelOpen = n => RULES.levelOpen(save, n);
const openLevels = () => LEVELS.filter(v => levelOpen(v.no)).map(v => v.no);
const nextLevel = () => openLevels().filter(n => !save.won[n]).at(-1) ?? openLevels().at(-1);
const EXTRA = [
  { k: 'pop10', n: 'Bubble burster', d: 'Pop 10 rivals in one race' }, { k: 'clean', n: 'Untouchable', d: 'Win without losing a life' },
  { k: 'peace', n: 'Pacifist', d: 'Win without popping anyone' }, { k: 'close', n: 'Last gasp', d: 'Win on your very last life' },
  { k: 'top', n: 'Top of the table', d: 'Reach first place in your league' }, { k: 'world', n: 'One in a million', d: 'Reach first place in Diamond' },
  { k: 'pal', n: 'Good company', d: 'Finish a race with friends' }, { k: 'kit', n: 'Fully evolved', d: 'Max out every upgrade' }
];
/* older saves had five races and no leagues */
if (save.lp === undefined) { save.won = {}; for (const k in save.best) save.won[k] = save.best[k]; save.lp = Object.keys(save.won).length * 100; }
for (const k of ['won', 'cups', 'friends']) if (!save[k] || typeof save[k] !== 'object') save[k] = {};
save.races = save.races || 0; if (!Array.isArray(save.q)) save.q = [];
const buzz = n => { try { if (!save.mute) navigator.vibrate?.(n); } catch (e) {} };

/* ---------- sound ---------- */
let AC, master, noiseBuf, beat = 0, nextBeat = 0;
function audio() {
  if (AC) { if (AC.state !== 'running') AC.resume(); return; /* iPhones call it 'interrupted' after a phone call */ }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    master = AC.createGain(); master.gain.value = save.mute ? 0 : .5; master.connect(AC.destination);
    noiseBuf = AC.createBuffer(1, AC.sampleRate * .5, AC.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1;
  } catch (e) { AC = null; }
}
function tone(f, f2, len, type = 'sine', vol = .2, at = 0) {
  if (!AC || save.mute) return;
  const t = AC.currentTime + at, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(max(20, f2), t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(g).connect(master); o.start(t); o.stop(t + len);
}
function hiss(len, f, vol = .2, at = 0) {
  if (!AC || save.mute) return;
  const t = AC.currentTime + at, s = AC.createBufferSource(), b = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf; b.type = 'bandpass'; b.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
  s.connect(b).connect(g).connect(master); s.start(t, 0, len);
}
const sfx = {
  shot: () => tone(720, 260, .09, 'triangle', .1), hit: () => tone(240, 120, .07, 'square', .05),
  pop: () => { tone(300, 900, .1, 'sine', .3); hiss(.18, 1400, .3); }, boom: () => { tone(160, 35, .4, 'sine', .5); hiss(.4, 500, .5); },
  get: () => { tone(520, 540, .08, 'triangle', .2); tone(780, 800, .12, 'triangle', .2, .07); }, dash: () => hiss(.3, 900, .3),
  zap: () => { tone(1400, 200, .25, 'sawtooth', .12); hiss(.2, 4000, .2); }, hurt: () => tone(180, 70, .2, 'sawtooth', .15),
  bub: () => tone(300, 700, .3, 'sine', .2), splat: () => { tone(200, 60, .25, 'sine', .3); hiss(.2, 300, .4); },
  whistle: () => { tone(1500, 2200, .15, 'sine', .15); tone(2200, 1500, .25, 'sine', .15, .15); },
  tick: () => tone(440, 440, .15, 'square', .1), go: () => tone(880, 880, .4, 'square', .12),
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, .28, 'triangle', .28, i * .13)),
  lose: () => [392, 370, 349, 262].forEach((f, i) => tone(f, f * .97, .35, 'triangle', .25, i * .22))
};
const BASS = [0, 0, 7, 0, 3, 3, 10, 3, 5, 5, 12, 5, -2, -2, 5, 7], TUNE = [12, null, 15, 19, null, 17, 15, null, 17, null, 20, 24, 22, null, 19, 14];
function music() {
  if (!AC || save.mute || state !== 'race') { nextBeat = 0; return; }
  if (nextBeat < AC.currentTime) nextBeat = AC.currentTime + .05;
  while (nextBeat < AC.currentTime + .15) {
    const hot = G.me.p > G.L - 2500, at = nextBeat - AC.currentTime, i = beat % 16, bar = floor(beat / 16) % 4, hz = n => 110 * 2 ** (n / 12);
    const b = hz(BASS[i]); tone(b, b, .16, 'triangle', .17, at);
    if (i % 4 === 0) tone(120, 40, .12, 'sine', .28, at);
    if (i % 2) hiss(.04, 7000, .05, at);
    if ((bar > 0 || hot) && TUNE[i] != null) { const f = hz(TUNE[(i + bar * 2) % 16] ?? 12); tone(f * 2, f * 2, .13, 'square', .028, at); }
    beat++; nextBeat += hot ? .125 : .15;
  }
}

/* ---------- canvas ---------- */
const cv = $('c'), g = cv.getContext('2d');
let W = 1, H = 1, S = 1, dpr = 1;
function size() {
  dpr = min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
  cv.width = W * dpr; cv.height = H * dpr; S = max(.45, min(W / (W < H ? 540 : 660), H / 860));
}
addEventListener('resize', size); size();

/* ---------- world ---------- */
let state = 'title', G = null, T = 0, sel = nextLevel();
const cam = { x: 0, y: 0, sh: 0 };
const mid = p => { const q = min(p, G.L - 1300), f = smooth(0, 900, q); return f * (150 * sin(q / 830 + G.a) + 240 * sin(q / 1900 + G.b)); };
function wide(p, open) {
  let h = 265 + 50 * sin(p / 610 + G.b) + 26 * sin(p / 270 + G.a) + 60 * smooth(700, 0, p);
  h = lerp(h, 640, smooth(G.L - 1300, G.L - 600, p));
  if (!open) for (const v of G.gates) { const d = p - v.p; if (abs(d) < 150) h = lerp(h, v.gap, exp(-(d * d) / 4200)); }
  return h;
}
function actor(k, x, p, extra) {
  const K = KINDS[k];
  return Object.assign({ k, x, p, vx: 0, vy: 0, ang: PI / 2, r: K.r, hp: K.hp, max: K.hp, body: K.body, acc: K.acc, hat: K.hat, sp: K.sp, ph: rnd(0, 9), lane: rnd(-.8, .8), slots: [],
    slow: 0, stun: 0, shield: 0, turbo: 0, spray: 0, inv: 0, flash: 0, cd: rnd(1, 3), use: rnd(3, 7), dig: 0, on: false, alive: true, fire: 0 }, extra);
}
/* net: { seed, ord: [{ id, name }], my, guest } for a race with friends, else undefined */
function newRace(i, net) {
  const R = LEVELS[i]; random = seeded(net ? net.seed : Math.random() * 2 ** 31 | 0);
  G = { i, R, L: R.L, a: rnd(0, 6), b: rnd(0, 6), gates: [], hz: [], caps: [], traps: [], shots: [], parts: [], txt: [], bolts: [], acts: [], t: -3.2, kills: 0, dna: 0, over: 0, feed: [], hums: [], net: !!net, guest: !!(net && net.guest), fx: [], fxId: 0 };
  const P = n => { n = Math.round(n * 1.3); const o = []; for (let j = 0; j < n; j++) o.push(1300 + (R.L - 3000) * (j + rnd(.15, .85)) / n); return o; };
  for (const p of P(R.hz.gate || 0)) G.gates.push({ p, ph: rnd(0, 6), gap: 150 });
  for (const t of ['rbc', 'mucus', 'poly', 'acid', 'wbc', 'stream']) for (const p of P(R.hz[t] || 0)) {
    const r = { rbc: 30, mucus: rnd(60, 90), poly: rnd(48, 80), acid: rnd(55, 85), wbc: 40, stream: 60 }[t];
    if (t !== 'stream' && G.gates.some(v => abs(v.p - p) < 200)) continue;
    const n = t === 'rbc' ? 3 : 1;
    for (let j = 0; j < n; j++) { const q = p + j * rnd(-60, 60), x = mid(q) + rnd(-.72, .72) * (wide(q) - r * .6); if (t !== 'stream' && t !== 'rbc' && G.hz.some(h => h.t !== 'rbc' && h.t !== 'stream' && hypot(h.x - x, h.p - q) < h.r + r + 90)) continue; G.hz.push({ id: G.hz.length, t, x, p: q, hx: x, hp0: q, vx: 0, vy: 0, r, hp: 90, ph: rnd(0, 6) }); }
  }
  for (let p = 800; p < R.L - 500; p += rnd(560, 760)) { const n = random() < .4 ? 3 : 2, c = mid(p), h = wide(p); for (let j = 0; j < n; j++) { const q = { x: c + ((j + .5) / n - .5) * h * 1.4, p: p + rnd(-20, 20), ph: rnd(0, 6), off: 0 }; if (!G.hz.some(z => (z.t === 'poly' || z.t === 'acid') && hypot(z.x - q.x, z.p - q.p) < z.r + 40)) G.caps.push(q); } }
  const names = CPU[R.l].slice(5).map(b => b.n).concat(MORE.concat(NAMES).filter(n => !CPU[R.l].some(b => b.n === n)).slice(0, 12)); for (let j = names.length - 1; j > 0; j--) { const k = floor(random() * (j + 1)); [names[j], names[k]] = [names[k], names[j]]; }
  const kinds = ['grunt', 'speeder', 'grunt', 'gunner', 'bruiser', 'grunt', 'trapper', 'speeder', 'gunner'];
  for (let j = 0; j < R.riv; j++) {
    const k = j ? kinds[(j - 1) % kinds.length] : 'ace', a = actor(k, 0, 0, { name: j ? names[j] : R.ace, skill: rnd(.955, 1.02) });
    a.hp = a.max = a.max * R.tough; a.slots = [pick(R.items)]; G.acts.push(a);
  }
  const hum = net ? net.ord : [{ name: 'You' }];
  hum.forEach((h, j) => { // friends race with equal gear, so upgrades decide nothing
    const u = net ? { tail: 2, skin: 2, mito: 2, enz: 2 } : save.up, mine = !net || j === net.my;
    const a = actor('grunt', (j - (hum.length - 1) / 2) * 82, 230, { name: h.name, id: h.id, hu: true, me: mine, remote: !!net && !net.guest && !mine, up: u, r: 19, body: '#fffaf0', acc: COLS[j], hat: 'band', hp: 100 + u.skin * 25, skill: 1, en: 1, lives: 2, slots: [net ? 'seeker' : save.kit], cd: 0, kills: 0, dna: 0, tp: 0, kx: 0, ky: 0 });
    a.max = a.hp; if (mine) G.me = a; G.hums.push(a); G.acts.push(a);
  });
  G.acts.forEach((a, j) => { if (!a.hu) { a.p = 30 + floor(j / 5) * 62 + rnd(0, 20); a.x = ((j % 5) - 2) * 95 + rnd(-15, 15); } });
  // part of the field gets a head start, so there is always someone to hunt
  G.acts.forEach((a, j) => { if (!a.hu && (j === 0 || j > 8)) { a.p = j === 0 ? 1500 : 500 + (j - 9) * 190; a.x = mid(a.p) + a.lane * 170; } });
  G.egg = { x: mid(R.L), p: R.L, r: 330 };
  cam.x = 0; cam.y = 0; G.rank = R.riv + 1; slotsDirty = true; random = Math.random;
}

/* ---------- effects ---------- */
const burst = (x, p, n, col, v = 200, r = 6) => { for (let i = 0; i < n && G.parts.length < 420; i++) { const a = rnd(0, TAU), s = rnd(.2, 1) * v; G.parts.push({ x, p, vx: cos(a) * s, vy: sin(a) * s, r: rnd(.4, 1) * r, col, t: 0, L: rnd(.35, .8) }); } };
const say = (x, p, s, col = CREAM, z = 22) => G.txt.push({ x, p, s, col, z, t: 0 });
const shake = n => { if (!calm) cam.sh = min(16, cam.sh + n); };
const near = (x, p) => abs(p - G.me.p) < 1000;
const snd = (n, x, p) => { if (near(x, p)) sfx[n](); };
function feed(s) { G.feed.unshift({ s, t: 4 }); G.feed.length = min(G.feed.length, 4); }

const who = a => a.me ? 'You' : a.name;
/* things guests must see happen; the host sends the latest few along */
const relay = (...e) => { if (G.net && !G.guest) { G.fx.push([++G.fxId, ...e]); if (G.fx.length > 14) G.fx.shift(); } };
const idx = a => a ? G.acts.indexOf(a) : -1;
const shove = (a, x, y) => { if (a.remote) { a.kx += x; a.ky += y; } else { a.vx += x; a.vy += y; } };

/* ---------- combat ---------- */
function hurt(a, n, from, kx = 0, ky = 0) {
  if (!a.alive || a.inv > 0 || G.over) return;
  if (a.shield > 0) { a.shield -= n * .02; burst(a.x, a.p, 3, TEAL, 120, 4); return; }
  if (from && from.hu && a.hu) n *= .6; else if (from && !from.hu) n *= a.hu ? G.R.dm : .22;
  a.hp -= n; a.flash = .12; shove(a, kx, ky); a.dig = max(0, a.dig - n * .008);
  if (n >= 14 && a.on) { shove(a, rnd(-200, 200), -330); a.stun = max(a.stun, .5); }
  if (a.me) { if (n > 2) { shake(4); sfx.hurt(); buzz(25); } } else if (from && from.hu) a.grudge = 4;
  if (a.hp <= 0) kill(a, from);
}
function kill(a, from) {
  a.alive = false; a.on = false; a.dig = 0; a.ghost = 1.6; a.gx = a.x; a.gp = a.p;
  popFx(a, from); relay('k', idx(a), idx(from));
  if (from && from.hu && from !== a) { from.kills++; from.dna += prize(a); from.hp = min(from.max, from.hp + 6); }
  if (a.hu) { a.back = 2; a.lives--; if (G.hums.every(h => h.lives < 0)) finish(null); }
  else if (!G.acts.some(b => b.alive && !b.hu)) { for (const h of G.hums) h.dna += 50; banner('Every rival is gone! +50 DNA', 3); }
}
const prize = a => a.hu ? 15 : a.k === 'ace' ? 40 : a.k === 'bruiser' ? 14 : 9;
const usedFx = (o, k) => { if (abs(o.p - G.me.p) < 700) say(o.x, o.p, ITEMS[k].n, CREAM, 16); };
function popFx(a, from) {
  burst(a.x, a.p, 22, a.body, 320, 9); burst(a.x, a.p, 10, a.acc, 260, 6); snd('pop', a.x, a.p);
  feed(from ? `${who(from)} popped ${a.me ? 'you' : a.name}` : `${who(a)} got popped`);
  if (a.me) { shake(12); buzz([60, 40, 90]); } else if (from && from.me) { say(a.x, a.p, `+${prize(a)} DNA`, GOLD); shake(5); buzz(18); }
}
function blastFx(x, p, R) {
  snd('boom', x, p); if (near(x, p)) shake(6);
  burst(x, p, 18, '#ffb347', 380, 12); burst(x, p, 10, CREAM, 260, 8);
  G.parts.push({ x, p, vx: 0, vy: 0, r: R, ring: 1, col: CREAM, t: 0, L: .35 });
}
function blast(x, p, R, dmg, from) {
  blastFx(x, p, R); relay('b', x | 0, p | 0, R);
  for (const a of G.acts) { if (a === from) continue; const d = hypot(a.x - x, a.p - p); if (d < R + a.r) { const f = 1 - .5 * d / (R + a.r); hurt(a, dmg * f, from, (a.x - x) / (d || 1) * 320 * f, (a.p - p) / (d || 1) * 320 * f); } }
  for (const h of G.hz) if (h.t === 'wbc' && hypot(h.x - x, h.p - p) < R + h.r) { h.hp -= dmg; if (from && from.hu) h.by = from; }
}
function target(o, range, back = 260) {
  let b = null, bs = 1e9;
  for (const a of G.acts) { if (a === o || !a.alive || a.inv > 0) continue; const d = hypot(a.x - o.x, a.p - o.p); if (d > range) continue;
    let s = d + (a.p < o.p - 20 ? back : 0) - (a.on ? 300 + a.dig * 400 : 0); if (!o.hu && a.hu) s -= o.grudge > 0 ? 160 : 0; if (s < bs) { bs = s; b = a; } }
  if (o.hu) for (const h of G.hz) if (h.t === 'wbc') { const d = hypot(h.x - o.x, h.p - o.p); if (d < min(range, 300) && d + 40 < bs) { bs = d + 40; b = h; } }
  return b;
}
function shoot(o, t, dmg, v = 720) {
  const lead = hypot(t.x - o.x, t.p - o.p) / v, dx = t.x + t.vx * lead - o.x, dy = t.p + t.vy * lead - o.p, d = hypot(dx, dy) || 1;
  G.shots.push({ x: o.x + dx / d * o.r, p: o.p + dy / d * o.r, vx: dx / d * v, vy: dy / d * v, o, dmg, t: .75, r: 6, col: o.acc }); snd('shot', o.x, o.p);
}
const chased = (a, d) => G.acts.some(b => b.alive && b !== a && b.p < a.p && a.p - b.p < d && abs(b.x - a.x) < 260);
/* is this a sensible moment for a rival to use gadget k? */
function wise(a, k) {
  const t = target(a, 420, 2000), ahead = t && t.p > a.p - 20;
  if (k === 'mine' || k === 'slick') return chased(a, 330) && a.p < G.L - 500;
  if (k === 'shield') return a.hp < a.max * .7 || a.dig > 0; if (k === 'turbo') return a.slow <= 0 && a.p < G.L - 700;
  if (k === 'acid') return !!t && hypot(t.x - a.x, t.p - a.p) < 230; if (k === 'chain') return !!t; if (k === 'hook') return !!ahead;
  if (k === 'seeker') return !!t || a.p < G.front; if (k === 'whistle') return G.acts.some(b => b.alive && b.p > a.p + 150);
  return a.p < G.L - 900 && G.acts.some(b => b.alive && b !== a && abs(b.p - a.p) < 500); // fake egg
}
function useItem(o, k) {
  if (!o.me) { usedFx(o, k); relay('u', idx(o), k); }
  const fx = cos(o.ang), fy = sin(o.ang);
  if (o.me) { $('iname').textContent = ITEMS[k].n; G.nameT = 1.4; }
  if (k === 'seeker') for (const s of [-1, 1]) G.shots.push({ x: o.x + s * 14, p: o.p, vx: fx * 260 + s * 160, vy: fy * 260 + 120, o, dmg: 40, t: 3.2, r: 9, seek: 1, col: '#ff4d6d' }), snd('dash', o.x, o.p);
  if (k === 'mine') for (const s of [-1, 0, 1]) G.traps.push({ t: 'mine', x: o.x - fx * 40 + s * 52, p: o.p - fy * 40 - 26 - abs(s) * 12, r: 17, o, arm: .35, L: 30 }), snd('get', o.x, o.p);
  if (k === 'slick') { G.traps.push({ t: 'slick', x: o.x, p: o.p - 80, r: 105, o, arm: 0, L: 10 }); snd('splat', o.x, o.p); }
  if (k === 'decoy') { const p = min(o.p + 340, G.L - 420); G.traps.push({ t: 'decoy', x: clamp(o.x, mid(p) - wide(p) + 70, mid(p) + wide(p) - 70), p, r: 44, o, arm: 0, L: 3.4 }); snd('bub', o.x, o.p); }
  if (k === 'turbo') { o.turbo = 2.4; snd('dash', o.x, o.p); }
  if (k === 'shield') { o.shield = 6; snd('bub', o.x, o.p); }
  if (k === 'acid') o.spray = 1.7;
  if (k === 'chain') {
    let from = o, hit = [o]; snd('zap', o.x, o.p);
    for (let i = 0; i < 5; i++) { let b = null, bd = i ? 330 : 480; for (const a of G.acts) { if (!a.alive || hit.includes(a)) continue; const d = hypot(a.x - from.x, a.p - from.p); if (d < bd) { bd = d; b = a; } }
      if (!b) break; G.bolts.push({ a: { x: from.x, p: from.p }, b: { x: b.x, p: b.p }, t: .3 }); relay('z', from.x | 0, from.p | 0, b.x | 0, b.p | 0, 0); hurt(b, 34, o); b.stun = max(b.stun, 1.1); hit.push(b); from = b; }
  }
  if (k === 'hook') {
    const b = target(o, 700, 2000);
    if (b && b.alive) { G.bolts.push({ a: o, b, t: .35, rope: 1 }); relay('z', o.x | 0, o.p | 0, b.x | 0, b.p | 0, 1); hurt(b, 22, o); shove(b, 0, -620); b.stun = max(b.stun, .8); b.on = false; }
    shove(o, 0, 520); o.turbo = max(o.turbo, .5); snd('dash', o.x, o.p);
  }
  if (k === 'whistle') { G.hz.push({ id: G.hzId = (G.hzId || 900) + 1, t: 'wbc', x: o.x, p: o.p - 60, hx: o.x, hp0: o.p, vx: 0, vy: 0, r: 40, hp: 160, ph: 0, o, L: 10 }); snd('whistle', o.x, o.p); }
}
function finish(w) {
  if (G.over) return; G.win = !!(w && w.me); G.winner = w; G.over = .001;
  if (G.win) { burst(w.x, w.p, 90, GOLD, 600, 12); burst(w.x, w.p, 60, TEAL, 500, 10); sfx.win(); banner("You're in!", 3); }
  else { sfx.lose(); banner(w ? `${w.name} got there first` : G.net ? 'Nobody made it' : 'Out of spares', 3); }
}
let banT = 0;
function banner(s, t = 1.6) { $('msg').textContent = s; banT = t; }

/* ---------- input ---------- */
const keys = {}, joy = { id: null, x: 0, y: 0, dx: 0, dy: 0 };
let touch = false, dashHeld = false, slotsDirty = true;
function useSlot(i) { if (state !== 'race' || G.t < 0 || G.over || !G.me.alive || !G.me.slots[i]) return; if (G.guest) { NET.use = [NET.use[0] + 1, i]; put('iname', ITEMS[G.me.slots[i]].n); G.nameT = 1.4; return; } const k = G.me.slots.splice(i, 1)[0]; slotsDirty = true; useItem(G.me, k); buzz(12); }
addEventListener('keydown', e => {
  if (state !== 'race') { if ((e.code === 'KeyP' || e.code === 'Escape') && state === 'pause') resume(); return; }
  if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
  if (e.repeat) return; keys[e.code] = 1;
  if (e.code === 'Digit1' || e.code === 'KeyE') useSlot(0); if (e.code === 'Digit2') useSlot(1); if (e.code === 'Digit3') useSlot(2);
  if (e.code === 'KeyP' || e.code === 'Escape') pause();
});
addEventListener('keyup', e => { delete keys[e.code]; });
addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { touch = true; document.body.classList.add('touch'); } }, true);
cv.addEventListener('pointerdown', e => { if (state !== 'race' || joy.id !== null) return; joy.id = e.pointerId; joy.x = e.clientX; joy.y = e.clientY; joy.dx = joy.dy = 0; try { cv.setPointerCapture(e.pointerId); } catch (x) {} });
cv.addEventListener('pointermove', e => { if (e.pointerId !== joy.id) return; let dx = e.clientX - joy.x, dy = e.clientY - joy.y; const d = hypot(dx, dy), m = 56; if (d > m) { joy.x += dx * (1 - m / d); joy.y += dy * (1 - m / d); dx *= m / d; dy *= m / d; } joy.dx = dx / m; joy.dy = dy / m; });
const joyEnd = e => { if (e.pointerId === joy.id) { joy.id = null; joy.dx = joy.dy = 0; } };
cv.addEventListener('pointerup', joyEnd); cv.addEventListener('pointercancel', joyEnd);
$('dash').addEventListener('pointerdown', e => { dashHeld = true; try { e.target.setPointerCapture(e.pointerId); } catch (x) {} });
for (const n of ['pointerup', 'pointercancel']) $('dash').addEventListener(n, () => { dashHeld = false; });
cv.addEventListener('contextmenu', e => e.preventDefault()); $('hud').addEventListener('contextmenu', e => e.preventDefault());
addEventListener('blur', () => { if (state === 'race' && !G.over && !G.net) pause(); });
document.addEventListener('visibilitychange', () => { if (AC) document.hidden ? AC.suspend() : AC.resume(); if (document.hidden && state === 'race' && !G.over && !G.net) pause(); });

/* ---------- simulation ---------- */
function steerAI(a, dt) {
  let tx, tp, lure = null;
  for (const t of G.traps) if (t.t === 'decoy' && t.o !== a && hypot(t.x - a.x, t.p - a.p) < 520) lure = t;
  const look = 170, eg = G.egg;
  if (lure) { tx = lure.x; tp = lure.p; a.love = .3; }
  else if (a.p > G.L - 900) { tx = eg.x + a.lane * 90; tp = eg.p; }
  else { tp = a.p + look; tx = mid(tp) + a.lane * max(0, min(wide(tp), wide(a.p + 80)) - a.r * 2) * .85; }
  let dx = tx - a.x, dy = tp - a.p; const d = hypot(dx, dy) || 1; dx /= d; dy /= d;
  const dodge = (o, r, w) => { const ox = a.x - o.x, oy = o.p - a.p; if (oy > -r && oy < r + 150 && abs(ox) < r + a.r + 14) { const s = ox + (o.ph || 0) * .1 >= 0 ? 1 : -1; dx += s * w * (1 - abs(ox) / (r + a.r + 20)); } };
  if (!lure) {
    for (const h of G.hz) if (h.t !== 'stream' && abs(h.p - a.p) < 330) dodge(h, h.r, h.t === 'mucus' ? 1.1 : 2);
    if (a.wise) for (const t of G.traps) if (t.o !== a && t.t !== 'decoy') dodge(t, t.r, 1.4);
  }
  a.jam = a.vy < 25 && !lure && !a.on ? (a.jam || 0) + dt : 0;
  if (a.jam > .9) { a.jam = 0; a.flipT = 1; a.flip = a.x > mid(a.p) ? -1 : 1; }
  if (a.flipT > 0) { a.flipT -= dt; dx = a.flip * 1.5; dy = a.flipT > .6 ? -.8 : .6; }
  if (a.k === 'bruiser') for (const h of G.hums) if (h.alive) { const x = h.x - a.x, y = h.p - a.p; if (hypot(x, y) < 190 && !a.on) { dx += x / 190 * 1.2; dy += y / 190 * .5; } }
  const m = hypot(dx, dy) || 1; return [dx / m, dy / m];
}
function clock(dt) {
  T += dt; G.t += dt;
  if (G.t < 0) { const n = Math.ceil(-G.t); if (n !== G.cnt && n <= 3) { G.cnt = n; banner(String(n), 1.1); sfx.tick(); } }
  else if (G.cnt) { G.cnt = 0; banner('Swim!', 1); sfx.go(); }
  for (const v of G.gates) v.gap = 38 + 150 * (.5 + .5 * sin(G.t * 1.25 + v.ph));
}
function blaster(a, dt, held, auto) {
  a.fire -= dt; if (G.t < 0 || G.over || a.fire > 0 || a.stun > 0 || !(held || auto)) return;
  const t = target(a, 430); if (!t && !held) return; a.fire = .27;
  if (G.guest) sfx.shot(); else shoot(a, t || { x: a.x + cos(a.ang) * 200, p: a.p + sin(a.ang) * 200, vx: 0, vy: 0 }, 6 + a.up.enz * 1.5);
}
function sprayFx(a, an) { for (let i = 0; i < 2; i++) { const q = an + rnd(-.3, .3); G.parts.push({ x: a.x, p: a.p, vx: a.vx + cos(q) * 520, vy: a.vy + sin(q) * 520, r: rnd(5, 11), col: pick(['#c8f03c', '#8fd61e', '#eaff8a']), t: 0, L: .45 }); } }
function trail(a) { if ((a.turbo > 0 || a.dashing) && random() < .6) G.parts.push({ x: a.x - cos(a.ang) * a.r * 2, p: a.p - sin(a.ang) * a.r * 2, vx: rnd(-30, 30), vy: rnd(-30, 30), r: rnd(3, 8), col: a.turbo > 0 ? '#ffb347' : '#c9fff8', t: 0, L: .5 }); }
const move = (a, dt) => {
  const run = G.t >= 0;
  // intent
  let ix = 0, iy = 0, sp = 236 * a.skill, dash = false;
  if (run && a.stun <= 0) {
    if (a.me && !G.bot) {
      ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joy.dx;
      iy = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joy.dy;
      const m = hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; }
      dash = (keys.ShiftLeft || keys.ShiftRight || dashHeld) && m > .1;
    } else { [ix, iy] = steerAI(a, dt); if (a.me && G.bot === 1) dash = a.en > .5 || (a.dashing && a.en > .05); }
  }
  if (a.me) {
    sp *= 1.24 + a.up.tail * .035;
    if (dash && (a.dashing ? a.en > 0 : a.en > .12)) { if (!a.dashing) sfx.dash(); a.dashing = true; a.en -= dt / (1.7 + a.up.mito * .4); sp *= 1.5; }
    else { a.dashing = false; a.en = min(1, a.en + dt / (4.6 - a.up.mito * .5)); }
    blaster(a, dt, keys.Space, touch || G.bot);
    if (G.bot && a.slots.length && run && (a.use -= dt) < 0) { a.use = 2; useSlot(0); }
  } else {
    const gap = a.p - (G.front ?? 0); sp *= a.sp * G.R.sp * (gap > 0 ? lerp(1, G.R.hold, smooth(150, 1000, gap)) : lerp(1, 1.08, smooth(-300, -1300, gap)));
    if (run && !G.over) {
      a.cd -= dt; a.use -= dt; if (random() < dt * .25) a.lane = rnd(-.85, .85);
      // every rival has a blaster; gunners and aces are quicker on the trigger, and all improve with the levels
      if (a.cd <= 0 && a.stun <= 0) { const t = target(a, 380), pro = a.k === 'gunner' || a.k === 'ace'; a.cd = .3; if (t) { shoot(a, t, pro ? 9 : a.k === 'bruiser' ? 10 : 7, 540); a.cd = (pro ? rnd(.9, 1.6) : rnd(1.5, 2.7)) * (1.2 - .4 * G.R.no / 19); } }
      if (a.k === 'trapper' && (a.lay = (a.lay ?? 2) - dt) <= 0 && chased(a, 420)) { G.traps.push({ t: 'mine', x: a.x, p: a.p - 40, r: 17, o: a, arm: .5, L: 12 }); a.lay = rnd(4, 6); }
      if (a.slots.length && a.use <= 0 && a.stun <= 0) { const n = a.slots.findIndex(k => wise(a, k)); a.use = n < 0 ? .4 : rnd(2.5, 5); if (n >= 0) useItem(a, a.slots.splice(n, 1)[0]); }
      // short dashes, mostly to catch up or to ram somebody
      a.rest = (a.rest ?? rnd(2, 6)) - dt; if (a.rest <= 0 && !a.on) { a.dashing = !a.dashing; a.rest = a.dashing ? rnd(.6, 1.1) : rnd(4, 8) - 1.5 * G.R.no / 19; }
      if (a.on) a.dashing = false; if (a.dashing) sp *= 1.4;
    }
  }
  if (a.turbo > 0) sp *= 1.85; if (a.slow > 0) sp *= .45;
  const k = 3.6 * dt; a.vx += (ix * sp - a.vx) * k; a.vy += (iy * sp - a.vy) * k;
  if (a.on) { a.vx *= 1 - 5 * dt; a.vy *= 1 - 5 * dt; }
  a.x += a.vx * dt; a.p += a.vy * dt; const v = hypot(a.vx, a.vy);
  if (v > 15) { let da = atan2(a.vy, a.vx) - a.ang; da = atan2(sin(da), cos(da)); a.ang += da * min(1, 9 * dt); } a.ph += dt * (3 + v * .045);
  // walls
  const c = mid(a.p), h = wide(a.p) - a.r; if (abs(a.x - c) > h) { const s = Math.sign(a.x - c); a.x = c + s * max(0, h); if (a.vx * s > 0) a.vx *= -.35; a.vy *= 1 - 1.6 * dt; if (h < 45 && !G.guest) hurt(a, 16 * dt, null); }
  if (a.p < -160) { a.p = -160; a.vy = max(0, a.vy); } if (a.p > G.L + 520) { a.p = G.L + 520; a.vy = 0; }
};
function step(dt) {
  clock(dt); const me = G.me;
  if (G.over) { G.over += dt; if (G.over > 2.6) return result(); }
  const front = max(-1e9, ...G.hums.filter(h => h.alive).map(h => h.p)); if (front > -1e8) G.front = front;
  for (const a of G.acts) {
    for (const k of ['slow', 'stun', 'shield', 'turbo', 'inv', 'flash', 'love', 'grudge']) if (a[k] > 0) a[k] -= dt;
    if (a.ghost > 0) a.ghost -= dt;
    if (!a.alive) {
      if (a.hu && !G.over && (a.back -= dt) <= 0 && a.lives >= 0) { a.alive = true; a.hp = a.max; a.inv = 2.2; a.en = 1; a.p = min(a.p, G.L - 700); a.x = mid(a.p); a.vx = a.vy = a.stun = a.slow = a.spray = 0; a.tp++; a.nx = a.x; a.np = a.p; a.nvx = a.nvy = 0; }
      continue;
    }
    if (a.remote) puppet(a, dt); else move(a, dt);
    // spray
    if (a.spray > 0) { a.spray -= dt; if (random() < .4) snd('hit', a.x, a.p); const t = target(a, 260), an = t ? atan2(t.p - a.p, t.x - a.x) : a.ang;
      sprayFx(a, an);
      for (const b of G.acts) if (b !== a && b.alive) { const x = b.x - a.x, y = b.p - a.p, d = hypot(x, y); let q = atan2(y, x) - an; q = atan2(sin(q), cos(q)); if (d < 250 && abs(q) < .42) hurt(b, 62 * dt, a, x / d * 6, y / d * 6); } }
    trail(a);
    // egg
    const e = G.egg, ex = a.x - e.x, ey = a.p - e.p, ed = hypot(ex, ey) || 1; a.on = false;
    if (ed < e.r + a.r + 5) {
      a.x = e.x + ex / ed * (e.r + a.r - 2); a.p = e.p + ey / ed * (e.r + a.r - 2);
      if (a.stun <= 0 && !G.over) { a.on = true; a.ang = atan2(-ey, -ex);
        if (!a.dig && !a.me) { banner(`${a.name} is burrowing in! Knock them off!`, 2.2); sfx.tick(); } if (!a.dig && a.me) banner('Hold on!', 1.5);
        a.dig += dt / (a.hu ? 3 : G.R.dig); if (random() < .3) burst(a.x, a.p, 1, GOLD, 160, 6); if (a.dig >= 1) finish(a); }
    } else a.dig = max(0, a.dig - dt * .5);
    // capsules
    for (const q of G.caps) if (!(q.off > 0) && abs(q.p - a.p) < 50 && hypot(q.x - a.x, q.p - a.p) < a.r + 24) {
      if (!a.hu && a.slots.length >= 2) continue;
      q.off = a.hu ? 1e9 : 6; const pool = G.R.items; let k = pick(pool);
      if (a.hu) { const rank = 1 + G.acts.filter(b => b.alive && b.p > a.p).length; if (rank <= 2 && k === 'turbo' && random() < .5) k = 'mine'; if (rank > 6 && k === 'mine') k = pick(['seeker', 'turbo']);
        burst(q.x, q.p, 12, TEAL, 220, 6); if (a.me) sfx.get(); if (a.slots.length < 3) { a.slots.push(k); if (a.me) { slotsDirty = true; say(q.x, q.p, ITEMS[k].n, CREAM, 20); } } else { a.dna += 4; if (a.me) say(q.x, q.p, '+4 DNA', GOLD); } }
      else { a.slots.push(k); a.use = max(a.use, rnd(.8, 2)); }
    }
  }
  // bumping
  for (let i = 0; i < G.acts.length; i++) for (let j = i + 1; j < G.acts.length; j++) {
    const a = G.acts[i], b = G.acts[j]; if (!a.alive || !b.alive) continue; const dx = b.x - a.x, dy = b.p - a.p, d = hypot(dx, dy) || 1, o = a.r + b.r - d; if (o <= 0) continue;
    const nx = dx / d, ny = dy / d, m = a.r / (a.r + b.r); a.x -= nx * o * (1 - m); a.p -= ny * o * (1 - m); b.x += nx * o * m; b.p += ny * o * m; a.vx -= nx * 30; b.vx += nx * 30;
    for (const [q, w, s] of [[a, b, 1], [b, a, -1]]) if ((q.turbo > 0 || q.dashing) && !(w.ram > G.t)) { w.ram = G.t + .5; hurt(w, q.turbo > 0 ? 38 : 13, q, nx * s * 380, ny * s * 240); snd('splat', w.x, w.p); }
  }
  // hazards
  for (const h of G.hz) {
    if (!h.o && !G.hums.some(a => abs(h.p - a.p) < 2600)) continue;
    if (h.t === 'wbc') {
      let b = null, bd = 300;
      if (h.o) { h.L -= dt; bd = 1e9; for (const a of G.acts) if (a !== h.o && a.alive) { const d = -a.p; if (d < bd) { bd = d; b = a; } } }
      else for (const a of G.acts) if (a.alive && a.inv <= 0) { const d = hypot(a.x - h.x, a.p - h.p); if (d < bd) { bd = d; b = a; } }
      const tx = b ? b.x : h.hx + sin(G.t * .7 + h.ph) * 120, tp = b ? b.p : h.hp0, d = hypot(tx - h.x, tp - h.p) || 1, v = h.o ? 390 : b ? 165 : 70;
      h.vx += ((tx - h.x) / d * v - h.vx) * 2.5 * dt; h.vy += ((tp - h.p) / d * v - h.vy) * 2.5 * dt; h.x += h.vx * dt; h.p += h.vy * dt; const w = wide(h.p) - h.r; h.x = clamp(h.x, mid(h.p) - w, mid(h.p) + w);
    }
    if (h.t === 'rbc') { h.x += h.vx * dt; h.p += h.vy * dt; h.vx *= 1 - 1.5 * dt; h.vy *= 1 - 1.5 * dt; const w = wide(h.p) - h.r; h.x = clamp(h.x, mid(h.p) - w, mid(h.p) + w); }
    for (const a of G.acts) { if (!a.alive || a === h.o) continue; const dx = a.x - h.x, dy = a.p - h.p, d = hypot(dx, dy) || 1;
      if (h.t === 'stream') { if (abs(dx) < 62 && abs(dy) < 170 && G.t > 0) a.vy += 720 * dt; continue; }
      if (d > h.r + a.r * (h.t === 'mucus' || h.t === 'acid' ? .2 : 1)) continue;
      if (h.t === 'mucus') a.slow = max(a.slow, .15);
      else if (h.t === 'acid') { hurt(a, (a.hu ? 26 : 12) * dt, null); if (random() < .2) burst(a.x, a.p, 1, '#eaff8a', 100, 5); }
      else { const o = h.r + a.r - d; a.x += dx / d * o; a.p += dy / d * o;
        if (h.t === 'rbc') { h.vx -= dx / d * 160; h.vy -= dy / d * 160; a.vx += dx / d * 40; a.vy += dy / d * 40; }
        if (h.t === 'wbc' && !(a.bit > G.t)) { a.bit = G.t + .7; hurt(a, h.o ? 34 : 16, h.o || null, dx / d * 300, dy / d * 300); a.slow = max(a.slow, .6); snd('splat', a.x, a.p); } }
    }
  }
  G.hz = G.hz.filter(h => { if (h.t !== 'wbc') return true; if (h.hp <= 0) { burst(h.x, h.p, 26, '#f3f0ff', 300, 12); snd('pop', h.x, h.p); if (h.by) { h.by.dna += 8; if (h.by.me) say(h.x, h.p, '+8 DNA', GOLD); } return false; } return !(h.L <= 0); });
  // traps
  G.traps = G.traps.filter(t => {
    t.arm -= dt; t.L -= dt;
    if (t.t === 'decoy') { if (t.L <= 0) { blast(t.x, t.p, 190, 95, t.o); return false; } return true; }
    if (t.L <= 0) return false;
    if (t.arm <= 0) for (const a of G.acts) if (a.alive && a !== t.o && hypot(a.x - t.x, a.p - t.p) < t.r + a.r * (t.t === 'slick' ? .2 : 1)) { if (t.t === 'slick') a.slow = max(a.slow, .5); else { blast(t.x, t.p, 95, 58, t.o); return false; } }
    return true;
  });
  // shots
  G.shots = G.shots.filter(s => {
    s.t -= dt; if (s.t <= 0) { if (s.seek) blast(s.x, s.p, 60, 20, s.o); return false; }
    if (s.seek) { const t = target({ x: s.x, p: s.p, me: 0 }, 900, 500), q = t === s.o ? null : t; const b = q || G.acts.filter(a => a.alive && a !== s.o).sort((a, b) => hypot(a.x - s.x, a.p - s.p) - hypot(b.x - s.x, b.p - s.p))[0];
      if (b) { const d = hypot(b.x - s.x, b.p - s.p) || 1; s.vx += ((b.x - s.x) / d * 540 - s.vx) * 5 * dt; s.vy += ((b.p - s.p) / d * 540 - s.vy) * 5 * dt; } if (random() < .7) G.parts.push({ x: s.x, p: s.p, vx: 0, vy: 0, r: 4, col: '#ffd0a0', t: 0, L: .35 }); }
    s.x += s.vx * dt; s.p += s.vy * dt; if (abs(s.x - mid(s.p)) > wide(s.p)) { burst(s.x, s.p, 3, s.col, 80, 4); return false; }
    for (const h of G.hz) if ((h.t === 'poly' || h.t === 'wbc' || h.t === 'rbc') && hypot(h.x - s.x, h.p - s.p) < h.r) { if (h.t === 'wbc') { h.hp -= s.dmg; if (s.o.hu) h.by = s.o; } if (h.t === 'rbc') { h.vx += s.vx * .15; h.vy += s.vy * .15; } burst(s.x, s.p, 3, s.col, 100, 4); return false; }
    for (const a of G.acts) if (a.alive && a !== s.o && hypot(a.x - s.x, a.p - s.p) < a.r + s.r) { if (s.seek) blast(s.x, s.p, 70, s.dmg, s.o); else { hurt(a, s.dmg, s.o, s.vx * .06, s.vy * .06); burst(s.x, s.p, 4, s.col, 130, 4); snd('hit', a.x, a.p); } return false; }
    return true;
  });
  for (const q of G.caps) if (q.off > 0) q.off -= dt;
  ambient(dt);
}
/* particles, text, camera: the same for host, guest and solo */
function ambient(dt) {
  const me = G.me;
  for (const q of G.parts) { q.t += dt; q.x += q.vx * dt; q.p += q.vy * dt; q.vx *= 1 - 2.5 * dt; q.vy *= 1 - 2.5 * dt; } G.parts = G.parts.filter(q => q.t < q.L);
  for (const q of G.txt) q.t += dt; G.txt = G.txt.filter(q => q.t < 1.1);
  for (const q of G.bolts) q.t -= dt; G.bolts = G.bolts.filter(q => q.t > 0);
  for (const f of G.feed) f.t -= dt; G.feed = G.feed.filter(f => f.t > 0);
  G.rank = 1 + G.acts.filter(a => a.alive && a !== me && a.p > me.p).length;
  if (banT > 0 && (banT -= dt) <= 0) $('msg').textContent = ''; if (G.nameT > 0 && (G.nameT -= dt) <= 0) $('iname').textContent = '';
  // camera
  const vh = H / S, tgt = G.over && G.winner ? G.winner : me.lives < 0 && G.net ? G.hums.filter(h => h.alive).sort((a, b) => b.p - a.p)[0] || me : me, ty = tgt.p + vh * (tgt.p > G.L - 1100 ? .24 : .17);
  cam.y += (ty - cam.y) * min(1, 5 * dt); cam.x += (lerp(mid(tgt.p), tgt.x, .55) - cam.x) * min(1, 4 * dt); cam.sh *= 1 - 7 * dt;
}

/* ---------- drawing ---------- */
const dot = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, max(0, r), 0, TAU); c.fill(); };
const oval = (c, x, y, a, b, rot, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, rot, 0, TAU); c.fill(); };
/* ang is in screen space (y down) */
function swimmer(c, x, y, ang, r, o) {
  const dx = cos(ang), dy = sin(ang), pts = [], ph = o.ph || 0, N = 15;
  for (let i = 0; i <= N; i++) { const d = r * .7 + i * r * .3, w = sin(ph - i * .52) * r * .55 * min(1, i / 6) * (o.amp ?? 1); pts.push([x - dx * d - dy * w, y - dy * d + dx * w]); }
  c.lineCap = c.lineJoin = 'round';
  const line = (n0, n1, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let i = n0; i <= n1; i++) i === n0 ? c.moveTo(...pts[i]) : c.lineTo(...pts[i]); c.stroke(); };
  const ol = max(1.5, r * .13);
  if (!o.lite) { line(0, N, r * .13 + ol * 2, INK); line(0, 9, r * .24 + ol * 2, INK); line(0, 4, r * .42 + ol * 2, INK); }
  line(0, N, r * .13, o.body); line(0, 9, r * .24, o.body); line(0, 4, r * .42, o.body);
  c.save(); c.translate(x, y);
  if (!o.lite) oval(c, 0, 0, r * 1.16 + ol, r + ol, ang, INK);
  oval(c, 0, 0, r * 1.16, r, ang, o.flash ? '#fff' : o.body);
  if (o.lite) { c.restore(); return; }
  c.save(); c.beginPath(); c.ellipse(0, 0, r * 1.16, r, ang, 0, TAU); c.clip();
  if (!o.flash) { c.fillStyle = o.acc; c.globalAlpha = .28; c.beginPath(); c.ellipse(0, 0, r * 1.3, r * 1.3, 0, 0, TAU); c.ellipse(-r * .25, -r * .3, r * 1.12, r * 1.08, 0, 0, TAU, true); c.fill(); c.globalAlpha = 1; }
  if (o.hat === 'band') { c.fillStyle = o.acc; c.fillRect(-r * 1.4, -r * .72, r * 2.8, r * .36); c.fillStyle = '#3b061755'; c.fillRect(-r * 1.4, -r * .44, r * 2.8, r * .09); }
  c.restore();
  dot(c, -r * .45, -r * (o.hat === 'band' ? .86 : .62), r * .13, '#ffffffcc');
  // face looks where it swims
  const fx = dx * r * .26, fy = dy * r * .2 + r * .08, ey = r * .3;
  for (const s of [-1, 1]) {
    if (s === 1 && o.hat === 'patch') continue;
    oval(c, fx + s * r * .36, fy, r * .25, ey, 0, '#fff'); c.lineWidth = r * .06; c.strokeStyle = INK; c.stroke();
    if (o.dead) { c.lineWidth = r * .1; c.beginPath(); c.moveTo(fx + s * r * .36 - r * .12, fy - r * .12); c.lineTo(fx + s * r * .36 + r * .12, fy + r * .12); c.moveTo(fx + s * r * .36 + r * .12, fy - r * .12); c.lineTo(fx + s * r * .36 - r * .12, fy + r * .12); c.stroke(); }
    else if (o.love) { heart(c, fx + s * r * .36, fy, r * .2); }
    else dot(c, fx + s * r * .36 + dx * r * .1, fy + dy * r * .12, r * .14, INK);
  }
  c.strokeStyle = INK; c.lineWidth = r * .11; c.beginPath();
  if (!o.dead && !o.love) for (const s of [-1, 1]) { c.moveTo(fx + s * r * .62, fy - r * .44); c.lineTo(fx + s * r * .16, fy - r * .26); } c.stroke();
  c.beginPath(); if (o.me || o.love) { c.fillStyle = INK; c.arc(fx, fy + r * .38, r * .2, 0, PI); c.fill(); } else { c.lineWidth = r * .09; c.arc(fx, fy + r * .62, r * .2, PI * 1.15, PI * 1.85); c.stroke(); }
  if (o.hat === 'band') { c.fillStyle = o.acc; c.strokeStyle = INK; c.lineWidth = r * .08; const s = dx > .2 ? -1 : 1, w = sin(ph * .7) * r * .15; for (const q of [0, 1]) { c.beginPath(); c.moveTo(s * r * .95, -r * .5); c.quadraticCurveTo(s * r * 1.4, -r * (.8 - q * .5) + w, s * r * 1.75, -r * (.62 - q * .7) + w); c.lineTo(s * r * 1.55, -r * (.36 - q * .7) + w); c.closePath(); c.fill(); c.stroke(); } }
  if (o.hat === 'goggles') { c.strokeStyle = o.acc; c.lineWidth = r * .15; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(fx + s * r * .36, fy, r * .31, r * .35, 0, 0, TAU); c.stroke(); } }
  if (o.hat === 'patch') { oval(c, fx + r * .36, fy, r * .3, r * .28, 0, INK); c.strokeStyle = INK; c.lineWidth = r * .09; c.beginPath(); c.moveTo(-r * .85, -r * .55); c.lineTo(r * 1.02, fy + r * .1); c.stroke(); }
  if (o.hat === 'helmet') { c.lineWidth = r * .09; c.strokeStyle = INK; for (const s of [-1, 1]) { c.fillStyle = CREAM; c.beginPath(); c.moveTo(s * r * .7, -r * .75); c.quadraticCurveTo(s * r * 1.35, -r * .8, s * r * 1.25, -r * 1.45); c.quadraticCurveTo(s * r * .95, -r * 1.05, s * r * .5, -r * 1.05); c.closePath(); c.fill(); c.stroke(); } c.fillStyle = '#9aa4b2'; c.beginPath(); c.arc(0, -r * .5, r * .86, PI, 0); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#c9d2dc'; c.fillRect(-r * .1, -r * 1.3, r * .2, r * .76); }
  if (o.hat === 'bowler') { c.fillStyle = o.acc; c.beginPath(); c.arc(0, -r * .78, r * .6, PI, 0); c.fill(); oval(c, 0, -r * .76, r * .95, r * .16, 0, o.acc); c.fillStyle = '#ff6b4a'; c.fillRect(-r * .58, -r * .98, r * 1.16, r * .14); }
  if (o.hat === 'crown') { c.fillStyle = '#ffc21a'; c.strokeStyle = INK; c.lineWidth = r * .09; c.beginPath(); c.moveTo(-r * .7, -r * .66); c.lineTo(-r * .82, -r * 1.5); c.lineTo(-r * .36, -r * 1.12); c.lineTo(0, -r * 1.65); c.lineTo(r * .36, -r * 1.12); c.lineTo(r * .82, -r * 1.5); c.lineTo(r * .7, -r * .66); c.closePath(); c.fill(); c.stroke(); dot(c, 0, -r * .95, r * .13, '#e0304a'); }
  c.restore();
}
function heart(c, x, y, s) { c.fillStyle = '#ff2d55'; c.beginPath(); c.moveTo(x, y + s); c.bezierCurveTo(x - s * 1.8, y - s * .2, x - s * .8, y - s * 1.4, x, y - s * .4); c.bezierCurveTo(x + s * .8, y - s * 1.4, x + s * 1.8, y - s * .2, x, y + s); c.fill(); }
function egg(c, x, y, r, t, mood = 'calm') {
  const n = 26; for (let i = 0; i < n; i++) { const a = i / n * TAU + t * .04, q = r * 1.07 + sin(t * 1.4 + i * 2) * r * .012; dot(c, x + cos(a) * q, y + sin(a) * q, r * .125, '#e88a3a'); dot(c, x + cos(a) * q - r * .02, y + sin(a) * q - r * .025, r * .085, '#ffb765'); }
  const k = c.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); k.addColorStop(0, '#fffbe6'); k.addColorStop(.55, '#ffe391'); k.addColorStop(1, '#ffc04d');
  dot(c, x, y, r * 1.03, '#fff3c9'); dot(c, x, y, r, k);
  oval(c, x - r * .48, y - r * .56, r * .22, r * .1, -.7, '#ffffffbb');
  c.strokeStyle = '#8a3a12'; c.lineCap = 'round'; c.lineWidth = r * .032; const fy = y + r * .1 + sin(t * 1.2) * r * .01;
  for (const s of [-1, 1]) { const ex = x + s * r * .3;
    if (mood === 'calm') { c.beginPath(); c.arc(ex, fy, r * .11, .15 * PI, .85 * PI); c.stroke(); c.beginPath(); for (const q of [.25, .5, .75]) { const a = q * PI; c.moveTo(ex + cos(a) * r * .11, fy + sin(a) * r * .11); c.lineTo(ex + cos(a) * r * .16, fy + sin(a) * r * .16); } c.stroke(); }
    else { oval(c, ex, fy, r * .1, r * .13, 0, '#fff'); dot(c, ex, fy + r * .02, r * .07, '#8a3a12'); dot(c, ex - r * .02, fy - r * .02, r * .022, '#fff'); }
    oval(c, x + s * r * .47, fy + r * .19, r * .1, r * .06, 0, '#ff8f6b88'); }
  c.beginPath(); c.arc(x, fy + r * .16, r * .1, .1 * PI, .9 * PI); c.stroke();
}
function whiteCell(c, x, y, r, t, mad) {
  c.fillStyle = INK; for (const [q, f] of [[r + 4, INK], [r, '#eef0ff']]) { c.fillStyle = f; c.beginPath(); for (let i = 0; i <= 28; i++) { const a = i / 28 * TAU, d = q * (1 + .1 * sin(a * 7 + t * 3)); c.lineTo(x + cos(a) * d, y + sin(a) * d); } c.fill(); }
  oval(c, x + r * .3, y + r * .35, r * .4, r * .3, .4, '#a9a3e8'); oval(c, x - r * .35, y + r * .4, r * .32, r * .26, -.4, '#a9a3e8');
  for (const s of [-1, 1]) { dot(c, x + s * r * .32, y - r * .22, r * .22, '#fff'); dot(c, x + s * r * .32, y - r * .2, r * .11, INK); }
  c.strokeStyle = INK; c.lineWidth = r * .09; c.beginPath(); for (const s of [-1, 1]) { c.moveTo(x + s * r * .62, y - r * .62); c.lineTo(x + s * r * .12, y - r * .44); } c.stroke();
  c.fillStyle = INK; c.beginPath(); c.arc(x, y + r * .12, r * (mad ? .32 : .18), 0, PI); c.fill();
}
/* gadget icons, drawn in a 40 unit box centred on 0,0 */
function icon(c, k) {
  c.lineCap = c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 2.4;
  const poly = (f, ...p) => { c.fillStyle = f; c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fill(); c.stroke(); };
  const ring = (x, y, r, f) => { dot(c, x, y, r, f); c.stroke(); };
  if (k === 'seeker') for (const s of [-8, 8]) { c.save(); c.translate(s, s * .3); poly('#ff9d2e', -4, 12, 4, 12, 0, 18); poly('#ff4d6d', -5, 10, -5, -4, 0, -15, 5, -4, 5, 10); poly(CREAM, -5, 2, 5, 2, 5, -3, -5, -3); c.restore(); }
  if (k === 'mine') { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; c.save(); c.rotate(a); poly('#9aa4b2', -4, -10, 4, -10, 0, -18); c.restore(); } ring(0, 0, 11, '#4b5563'); ring(0, 0, 4, '#ff3b30'); dot(c, -5, -5, 2, '#ffffffaa'); }
  if (k === 'turbo') { poly('#ff7a1a', -8, 4, -6, 14, -2, 9, 0, 18, 3, 9, 7, 14, 8, 4); poly(GOLD, -12, 4, 0, -16, 12, 4, 0, -2); }
  if (k === 'slick') { c.fillStyle = '#9be15d'; c.beginPath(); c.moveTo(-17, 5); c.bezierCurveTo(-17, -6, -8, -3, -5, -11); c.bezierCurveTo(0, -18, 7, -10, 8, -4); c.bezierCurveTo(20, -5, 19, 12, 8, 11); c.bezierCurveTo(2, 18, -4, 12, -8, 13); c.bezierCurveTo(-14, 14, -17, 10, -17, 5); c.fill(); c.stroke(); oval(c, -2, -5, 3, 5, .4, '#e2ffc4'); }
  if (k === 'shield') { ring(0, 0, 16, '#8ff3ea'); dot(c, 0, 0, 11, '#c9fff8'); c.lineWidth = 3; c.strokeStyle = '#fff'; c.beginPath(); c.arc(0, 0, 11, PI * 1.05, PI * 1.45); c.stroke(); }
  if (k === 'acid') { poly('#9aa4b2', -5, -17, 5, -17, 5, -11, -5, -11); poly('#fff', -5, -11, 5, -11, 13, 13, -13, 13); poly('#b6ec2c', -9, 2, 9, 2, 13, 13, -13, 13); dot(c, -3, 8, 2, '#f2ffc4'); dot(c, 5, 6, 1.6, '#f2ffc4'); }
  if (k === 'decoy') { ring(0, 2, 14, '#ffd976'); c.lineWidth = 2; c.beginPath(); c.arc(-5, 1, 3, 0, PI); c.moveTo(8, 1); c.arc(5, 1, 3, 0, PI); c.moveTo(3, 8); c.arc(0, 8, 3, 0, PI); c.stroke(); c.lineWidth = 2.4; c.beginPath(); c.moveTo(4, -12); c.quadraticCurveTo(8, -18, 13, -15); c.stroke(); dot(c, 14, -14, 3.4, '#ff3b30'); }
  if (k === 'chain') poly('#5b8cff', 4, -18, -11, 3, -2, 3, -5, 18, 12, -5, 2, -5);
  if (k === 'hook') { c.lineWidth = 8; c.beginPath(); c.moveTo(0, -16); c.lineTo(0, 4); c.arc(-7, 5, 7, 0, PI * .95); c.stroke(); c.lineWidth = 3.6; c.strokeStyle = '#c9d2dc'; c.stroke(); c.strokeStyle = INK; c.lineWidth = 2.4; ring(0, -14, 4, '#ff9d2e'); }
  if (k === 'whistle') { poly('#ff5a4f', -2, -9, 17, -9, 17, -2, 5, -2); ring(-4, 3, 11, '#ff5a4f'); ring(-4, 3, 4, CREAM); c.beginPath(); c.moveTo(-10, -13); c.lineTo(-12, -18); c.moveTo(-3, -14); c.lineTo(-2, -19); c.stroke(); }
}
const iconCanvas = (cvs, k) => { cvs.width = cvs.height = 120; const c = cvs.getContext('2d'); if (k) { c.translate(60, 60); c.scale(2.7, 2.7); icon(c, k); } };

const sx = x => W / 2 + (x - cam.x) * S, sy = p => H / 2 - (p - cam.y) * S;
function water(pal, off) {
  const k = g.createLinearGradient(0, 0, 0, H); k.addColorStop(0, pal[0]); k.addColorStop(1, pal[1]); g.fillStyle = k; g.fillRect(0, 0, W, H);
  // far layer: soft cells and a distant swarm
  g.fillStyle = '#ffffff12'; for (let i = 0; i < 16; i++) { const y = ((i * 197.3 + off * .35) % (H + 300) + H + 300) % (H + 300) - 150, x = (i * 331.7) % (W + 200) - 100; g.beginPath(); g.ellipse(x, y, 50 + i * 7 % 60, 40 + i * 11 % 50, i, 0, TAU); g.fill(); }
  g.globalAlpha = .22; for (let i = 0; i < 26; i++) { const y = ((i * 131.9 + off * .55 - T * 26 * (1 + i % 3 * .3)) % (H + 120) + H + 120) % (H + 120) - 60, x = (i * 271.3 + sin(T + i) * 12) % W; swimmer(g, x, y, -PI / 2 + sin(T * .8 + i) * .2, 5 + i % 3 * 2, { body: CREAM, lite: 1, ph: T * 12 + i }); } g.globalAlpha = 1;
}
function walls(pal) {
  const top = cam.y + H / 2 / S + 60, bot = cam.y - H / 2 / S - 60, st = 22, a = floor(bot / st) * st, E = [];
  for (let p = a; p < top + st; p += st) E.push([p, mid(p), wide(p), wide(p, 1)]);
  for (const s of [-1, 1]) {
    const far = s < 0 ? -50 : W + 50;
    for (let b = 0; b < 4; b++) {
      g.fillStyle = pal[2 + b]; g.beginPath(); g.moveTo(far, sy(a)); for (const [p, m, h0, h1] of E) { const h = b ? lerp(h0, h1, .3 + b * .23) : h0; g.lineTo(sx(m + s * (h + (b ? b * b * 16 + b * 22 + sin(p / (70 + b * 30) + b * 2 + s) * 12 : 0))), sy(p)); } g.lineTo(far, sy(top + st)); g.fill();
      if (!b) { // plump folds along the edge
        for (const [p, m, h] of E) if (floor(p / st) % 3 === 0) { const w = 17 + 6 * sin(p * 1.7); dot(g, sx(m + s * (h + 4)), sy(p), w * S, pal[2]); }
        for (const [p, m, h] of E) if (floor(p / st) % 3 === 0) { const w = 17 + 6 * sin(p * 1.7); g.globalAlpha = .35; oval(g, sx(m + s * (h + 1)) - 2 * S, sy(p) - 5 * S, w * .5 * S, w * .38 * S, 0, pal[0]); g.globalAlpha = 1; }
      }
    }
  }
}
function drawRace() {
  const pal = G.R.pal, me = G.me; g.setTransform(dpr, 0, 0, dpr, 0, 0); water(pal, cam.y * S);
  g.save(); if (cam.sh > .3) g.translate(rnd(-1, 1) * cam.sh, rnd(-1, 1) * cam.sh);
  const vis = (p, r) => abs(p - cam.y) < H / 2 / S + r;
  const at = (x, p, f) => { g.save(); g.translate(sx(x), sy(p)); g.scale(S, S); f(); g.restore(); };
  for (const h of G.hz) if (vis(h.p, 200)) at(h.x, h.p, () => {
    if (h.t === 'stream') { g.strokeStyle = '#ffffff70'; g.lineWidth = 9; g.lineCap = g.lineJoin = 'round'; for (let i = 0; i < 5; i++) { const y = 150 - ((i * 64 + G.t * 170 + 640) % 320); g.globalAlpha = 1 - abs(y) / 175; g.beginPath(); g.moveTo(-34, y + 20); g.lineTo(0, y - 8); g.lineTo(34, y + 20); g.stroke(); } g.globalAlpha = 1; }
    if (h.t === 'mucus') { for (const [q, f] of [[1.06, '#5d8f3a'], [1, '#a5d96a']]) { g.fillStyle = f; g.beginPath(); for (let i = 0; i <= 30; i++) { const a = i / 30 * TAU, d = h.r * q * (1 + .1 * sin(a * 3 + h.ph) + .05 * sin(a * 5 + G.t)); g.lineTo(cos(a) * d, sin(a) * d * .85); } g.fill(); } for (const [x, y, r] of [[-.4, -.3, .16], [.3, .2, .12], [.1, -.4, .08]]) dot(g, x * h.r, y * h.r, r * h.r, '#d6f5ad'); }
    if (h.t === 'acid') { dot(g, 0, 0, h.r * 1.08, '#6f8a08'); dot(g, 0, 0, h.r, '#c3e61c'); dot(g, 0, 0, h.r * .7, '#e2fa5a'); for (let i = 0; i < 6; i++) { const q = (G.t * .7 + i * .37 + h.ph) % 1, a = i * 2.4 + h.ph; g.globalAlpha = 1 - q; dot(g, cos(a) * h.r * .6, sin(a) * h.r * .6 - q * 24, 4 + q * 9, '#fbffd0'); } g.globalAlpha = 1; }
    if (h.t === 'rbc') { oval(g, 0, 0, h.r + 3, h.r * .84 + 3, h.ph, INK); oval(g, 0, 0, h.r, h.r * .84, h.ph, '#f0324b'); oval(g, 0, 0, h.r * .6, h.r * .46, h.ph, '#b81535'); oval(g, -h.r * .3, -h.r * .5, h.r * .26, h.r * .12, -.5, '#ffb0b0'); }
    if (h.t === 'poly') { dot(g, 4, 8, h.r + 3, '#00000030'); dot(g, 0, 0, h.r + 4, pal[4]); dot(g, 0, 0, h.r, pal[2]); g.globalAlpha = .45; dot(g, -h.r * .16, -h.r * .18, h.r * .74, pal[1]); g.globalAlpha = .6; oval(g, -h.r * .4, -h.r * .46, h.r * .24, h.r * .14, -.7, pal[0]); g.globalAlpha = 1; }
  });
  for (const t of G.traps) if (t.t === 'slick' && vis(t.p, 120)) at(t.x, t.p, () => { g.globalAlpha = min(1, t.L); g.fillStyle = t.o.me ? '#7fe6b8' : '#a5d96a'; g.beginPath(); for (let i = 0; i <= 30; i++) { const a = i / 30 * TAU, d = t.r * (1 + .12 * sin(a * 5 + t.x)); g.lineTo(cos(a) * d, sin(a) * d * .8); } g.fill(); for (const [x, y, r] of [[-40, -20, 12], [35, 16, 9], [8, -36, 7]]) dot(g, x, y, r, '#ffffff99'); g.globalAlpha = 1; });
  if (vis(G.egg.p, 500)) egg(g, sx(G.egg.x), sy(G.egg.p), G.egg.r * S, T, G.over && G.win ? 'awake' : me.p > G.L - 900 ? 'awake' : 'calm');
  for (const q of G.caps) if (!(q.off > 0) && vis(q.p, 40)) at(q.x, q.p + sin(G.t * 2 + q.ph) * 5, () => { dot(g, 0, 0, 23, INK); dot(g, 0, 0, 20, '#19b8ae'); dot(g, 0, 0, 16, TEAL); g.strokeStyle = CREAM; g.lineWidth = 3.4; g.lineCap = 'round'; for (const s of [1, -1]) { g.beginPath(); for (let i = -10; i <= 10; i += 2) g.lineTo(s * 7 * sin(i * .32 + G.t * 2), i); g.stroke(); } oval(g, -9, -11, 5, 3, -.7, '#ffffffcc'); });
  for (const t of G.traps) if (t.t !== 'slick' && vis(t.p, 60)) { if (t.t === 'mine') at(t.x, t.p, () => { g.scale(1.05, 1.05); icon(g, 'mine'); if (t.o.me) { g.strokeStyle = TEAL; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 22, 0, TAU); g.stroke(); } if (sin(G.t * 9) > 0) dot(g, 0, 0, 5, '#ffd0c8'); }); else egg(g, sx(t.x), sy(t.p), t.r * S * (t.L < .7 ? 1 + .15 * sin(G.t * 40) : 1), T, 'awake'); }
  for (const h of G.hz) if (h.t === 'wbc' && vis(h.p, 80)) { const mad = h.o || hypot(h.x - me.x, h.p - me.p) < 260; whiteCell(g, sx(h.x), sy(h.p), h.r * S, G.t + h.ph, mad); if (h.o && h.o.me) { g.strokeStyle = TEAL; g.lineWidth = 4 * S; g.beginPath(); g.arc(sx(h.x), sy(h.p), h.r * 1.35 * S, 0, TAU); g.stroke(); } }
  walls(pal);
  // aim marker
  const aim = me.alive && G.t > 0 && target(me, 430); if (aim) { g.strokeStyle = TEAL; g.lineWidth = 3; const x = sx(aim.x), y = sy(aim.p), r = (aim.r + 12) * S; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x, y, r, i * PI / 2 + T * 1.5, i * PI / 2 + .8 + T * 1.5); g.stroke(); } }
  for (const a of G.acts) {
    if (a.ghost > 0 && vis(a.gp, 200)) { g.globalAlpha = min(1, a.ghost) * .75; const y = sy(a.gp + (1.6 - a.ghost) * 70), x = sx(a.gx) + sin(a.ghost * 6) * 8 * S; swimmer(g, x, y, -PI / 2, a.r * S * .8, { body: '#fff', acc: '#cfd8ff', dead: 1, ph: T * 6, hat: '' }); g.strokeStyle = GOLD; g.lineWidth = 3 * S; g.beginPath(); g.ellipse(x, y - a.r * 1.3 * S, a.r * .6 * S, a.r * .2 * S, 0, 0, TAU); g.stroke(); g.globalAlpha = 1; }
    if (!a.alive || !vis(a.p, 120) || (a.inv > 0 && floor(T * 12) % 2)) continue;
    if (G.over && a.hu && a === G.winner) continue;
    const x = sx(a.x), y = sy(a.p), r = a.r * S; swimmer(g, x, y, -a.ang, r, { ...a, flash: a.flash > 0, love: a.love > 0, dead: a.stun > 0 });
    if (a.shield > 0) { dot(g, x, y, r * 1.75, '#8ff3ea44'); g.strokeStyle = '#d5fffa'; g.lineWidth = 3 * S; g.stroke(); oval(g, x - r * .8, y - r * .95, r * .34, r * .16, -.7, '#ffffffcc'); }
    if (!a.me && a.hp < a.max) { const w = 40 * S; g.fillStyle = INK; g.fillRect(x - w / 2 - 2, y - r * 2.1 - 2, w + 4, 8); g.fillStyle = '#ff5a4f'; g.fillRect(x - w / 2, y - r * 2.1, w * max(0, a.hp / a.max), 4); }
    if (a.dig > 0) { g.lineWidth = 9 * S; g.strokeStyle = INK; g.beginPath(); g.arc(x, y, r * 2.2, 0, TAU); g.stroke(); g.lineWidth = 5 * S; g.strokeStyle = a.me ? TEAL : '#ff3b30'; g.beginPath(); g.arc(x, y, r * 2.2, -PI / 2, -PI / 2 + a.dig * TAU); g.stroke(); }
    if (a.k === 'ace' || (G.net && a.hu && !a.me)) { g.font = `${15 * max(S, .8)}px "Lilita One",sans-serif`; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = INK; g.lineJoin = 'round'; g.strokeText(a.name, x, y + r * 1.9 + 8); g.fillStyle = a.hu ? a.acc : GOLD; g.fillText(a.name, x, y + r * 1.9 + 8); }
  }
  for (const s of G.shots) { const x = sx(s.x), y = sy(s.p); if (s.seek) { g.save(); g.translate(x, y); g.rotate(atan2(s.vx, s.vy)); g.scale(S, S); g.lineWidth = 2; g.strokeStyle = INK; g.fillStyle = s.col; g.beginPath(); g.moveTo(0, -14); g.lineTo(6, 8); g.lineTo(-6, 8); g.closePath(); g.fill(); g.stroke(); g.restore(); } else { const d = hypot(s.vx, s.vy); g.lineCap = 'round'; g.lineWidth = 11 * S; g.strokeStyle = INK; g.beginPath(); g.moveTo(x, y); g.lineTo(x - s.vx / d * 13 * S, y + s.vy / d * 13 * S); g.stroke(); g.lineWidth = 7 * S; g.strokeStyle = s.col; g.stroke(); dot(g, x, y, 2.4 * S, '#fff'); } }
  for (const b of G.bolts) { const x1 = sx(b.a.x), y1 = sy(b.a.p), x2 = sx(b.b.x), y2 = sy(b.b.p); for (const [w, c] of b.rope ? [[8, INK], [4, CREAM]] : [[9, '#3b6cff'], [3.5, '#fff']]) { g.strokeStyle = c; g.lineWidth = w * S; g.beginPath(); g.moveTo(x1, y1); if (!b.rope) for (let i = 1; i < 6; i++) g.lineTo(lerp(x1, x2, i / 6) + sin(i * 9 + floor(T * 25)) * 13 * S, lerp(y1, y2, i / 6) + cos(i * 7 + floor(T * 25)) * 13 * S); g.lineTo(x2, y2); g.stroke(); } }
  for (const q of G.parts) { if (!vis(q.p, 200)) continue; const f = q.t / q.L; g.globalAlpha = 1 - f; if (q.ring) { g.strokeStyle = q.col; g.lineWidth = 12 * S * (1 - f); g.beginPath(); g.arc(sx(q.x), sy(q.p), q.r * S * (.3 + .7 * f), 0, TAU); g.stroke(); } else dot(g, sx(q.x), sy(q.p), q.r * S * (1 - f * .5), q.col); } g.globalAlpha = 1;
  g.textAlign = 'center'; g.lineJoin = 'round'; for (const q of G.txt) { g.globalAlpha = min(1, (1.1 - q.t) * 3); g.font = `${q.z * max(S, .75)}px "Lilita One",sans-serif`; const y = sy(q.p) - 30 * S - q.t * 45; g.lineWidth = 5; g.strokeStyle = INK; g.strokeText(q.s, sx(q.x), y); g.fillStyle = q.col; g.fillText(q.s, sx(q.x), y); } g.globalAlpha = 1;
  g.restore();
  // progress rail
  const rx = 24, r0 = H - 40, r1 = 44, ry = p => lerp(r0, r1, clamp(p / G.L, 0, 1)); g.lineCap = 'round'; for (const [w, c] of [[15, '#fff4e255'], [11, INK]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(rx, r0); g.lineTo(rx, r1); g.stroke(); }
  dot(g, rx, r1 - 6, 15, INK); dot(g, rx, r1 - 6, 12, GOLD); for (const a of G.acts) if (a.alive && !a.me) dot(g, rx, ry(a.p), a.hu ? 7 : a.k === 'ace' ? 6 : 4, a.hu ? a.acc : a.k === 'ace' ? GOLD : '#ff8f86'); dot(g, rx, ry(me.p), 9, INK); dot(g, rx, ry(me.p), 7, me.acc);
  if (joy.id !== null && touch) { dot(g, joy.x, joy.y, 56, '#ffffff22'); dot(g, joy.x + joy.dx * 56, joy.y + joy.dy * 56, 26, '#ffffff77'); }
}
function drawTitle() {
  g.setTransform(dpr, 0, 0, dpr, 0, 0); const pal = RACES[0].pal, land = W > H, u = min(W, H); water(pal, -T * 60);
  const er = land ? H * .52 : W * .5, ex = land ? W * .93 : W * .6, ey = land ? H * .3 : H * .1;
  g.fillStyle = '#ffffff16'; for (const k of [1.9, 1.5]) { g.beginPath(); g.arc(ex, ey, er * k, 0, TAU); g.fill(); }
  // wall folds
  for (let b = 0; b < 4; b++) { g.fillStyle = pal[2 + b]; g.beginPath(); g.moveTo(-10, H + 10); for (let x = -10; x <= W + 20; x += 20) { const f = x / W, base = land ? H * (.9 + .09 * sin(f * 5 + 1)) : H * (.6 + .03 * sin(f * 6)); g.lineTo(x, base + b * u * .055 + sin(x / 60 + b * 2) * 8 + (land ? 0 : b * 8)); } g.lineTo(W + 20, H + 10); g.fill(); }
  if (land) for (let b = 0; b < 3; b++) { g.fillStyle = pal[2 + b]; g.beginPath(); g.moveTo(-10, -10); for (let x = -10; x <= W * .62; x += 20) g.lineTo(x, H * (.12 - .13 * x / (W * .62)) - b * H * .035 + sin(x / 55 + b) * 7); g.lineTo(W * .62, -10); g.fill(); }
  egg(g, ex, ey, er, T, 'calm');
  const hx = land ? W * .66 : W * .37, hy = land ? H * .71 : H * .41, k = land ? H : W * 1.05, R = k * .1;
  const put = (x, y, r, kind, ph, o) => { const q = KINDS[kind]; swimmer(g, x + sin(T * 1.3 + ph) * 5, y + cos(T * 1.6 + ph) * 5, atan2(ey - y, ex - x), r, { ...q, ph: T * 9 + ph, ...o }); };
  put(hx - k * .3, hy + k * .04, R * .42, 'grunt', 1); put(hx + k * .4, hy + k * .13, R * .62, 'speeder', 2); put(hx + k * .19, hy + k * .2, R * .72, 'bruiser', 3); put(hx - k * .13, hy + k * .2, R * .56, 'gunner', 4); if (land) put(hx - k * .1, hy - k * .28, R * .4, 'trapper', 6);
  put(hx + k * .3, hy - k * .03, R * .6, 'ace', 5);
  g.save(); g.translate(hx - R * 1.9, hy - R * 1.4 + sin(T * 2) * 4); g.scale(R / 26, R / 26); g.rotate(.7); icon(g, 'seeker'); g.restore();
  g.save(); g.translate(hx + R * .2, hy + R * 2.2 + cos(T * 2) * 4); g.scale(R / 30, R / 30); icon(g, 'mine'); g.restore();
  put(hx, hy, R, 'grunt', 0, { me: 1, body: '#fffaf0', acc: TEAL, hat: 'band' });
}

/* ---------- hud & screens ---------- */
const speaker = () => { $('snd').innerHTML = `<svg width="24" height="22"><path d="M2 8h5l6-5v16l-6-5H2z" fill="#4a0a1f"/><path d="${save.mute ? 'M16 8l6 6M22 8l-6 6' : 'M16 7q3 4 0 8M19 4q5 7 0 14'}" stroke="#4a0a1f" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>`; };
$('slots').innerHTML = [1, 2, 3].map(i => `<button data-i="${i - 1}" tabindex="-1"><kbd>${i}</kbd><canvas></canvas></button>`).join('');
for (const b of $('slots').children) b.addEventListener('pointerdown', e => { e.preventDefault(); useSlot(+b.dataset.i); });
const ord = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const put = (id, s) => { const e = $(id); if (e.textContent !== s) e.textContent = s; };
function hud() {
  const me = G.me; put('pl', ord(G.rank)); put('of', `of ${G.acts.filter(a => a.alive || a.me).length}`);
  $('hp').firstChild.style.transform = `scaleX(${clamp(me.hp / me.max, 0, 1)})`; $('st').firstChild.style.transform = `scaleX(${clamp(me.en, 0, 1)})`;
  put('lives', me.lives > 0 ? `${me.lives} spare ${me.lives === 1 ? 'life' : 'lives'}` : me.lives < 0 ? 'Out. Watching the rest' : 'Last life'); $('feed').style.whiteSpace = 'pre-line'; put('feed', G.feed.map(f => f.s).join('\n'));
  if (slotsDirty) { slotsDirty = false; [...$('slots').children].forEach((b, i) => { const k = me.slots[i]; b.className = k ? 'full' : ''; b.setAttribute('aria-label', k ? ITEMS[k].n : 'Empty slot'); iconCanvas(b.querySelector('canvas'), k); }); }
}
let whiteOut = 0; // fades the opening film into the title
function show(s) { if (state === 'intro' && s !== 'intro') INTRO.stop(s !== 'title'); state = s; const m = { title: 'title', garage: 'garage', help: 'help', lobby: 'lobby', account: 'account', pause: 'pause', result: 'res' }; for (const id of Object.values(m)) $(id).hidden = m[s] !== id; $('hud').hidden = !(s === 'race' || s === 'pause'); for (const k in keys) delete keys[k]; joy.id = null; joy.dx = joy.dy = 0; dashHeld = false; }
function pause() { show('pause'); $('retry1').hidden = G.net; put('ptxt', G.net ? 'The race is still going without you!' : 'The others are treading water. They hate it.'); $('res1').focus(); } function resume() { document.activeElement.blur(); audio(); show('race'); }
function begin() { if (NET) leave(); audio(); document.activeElement.blur(); $('msg').textContent = $('iname').textContent = ''; newRace(sel); show('race'); }
/* ---------- badges and cups ---------- */
function badge(c, l, s = 120) { // league shield, drawn in a square of side s
  const g = LEAGUES[l], u = s / 120; c.save(); c.scale(u, u); c.lineJoin = 'round';
  const shield = (k, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(60, 60 - 52 * k); c.bezierCurveTo(60 + 20 * k, 60 - 40 * k, 60 + 34 * k, 60 - 40 * k, 60 + 46 * k, 60 - 40 * k); c.bezierCurveTo(60 + 50 * k, 60 + 10 * k, 60 + 30 * k, 60 + 40 * k, 60, 60 + 54 * k); c.bezierCurveTo(60 - 30 * k, 60 + 40 * k, 60 - 50 * k, 60 + 10 * k, 60 - 46 * k, 60 - 40 * k); c.bezierCurveTo(60 - 34 * k, 60 - 40 * k, 60 - 20 * k, 60 - 40 * k, 60, 60 - 52 * k); c.fill(); };
  shield(1.06, INK); shield(.98, g.c); shield(.78, g.d); c.save(); shield(.78, g.d); c.clip(); c.fillStyle = '#ffffff22'; c.beginPath(); c.moveTo(0, 0); c.lineTo(66, 0); c.lineTo(34, 120); c.lineTo(0, 120); c.fill(); c.restore();
  swimmer(c, 60, 50, -PI / 2, 17, { body: '#fffaf0', acc: TEAL, hat: l === 3 ? 'crown' : 'band', me: 1, ph: 1, amp: .8 });
  c.fillStyle = g.c; for (let i = 0; i <= l; i++) { const x = 60 + (i - l / 2) * 15; c.beginPath(); for (let k = 0; k < 10; k++) { const a = k * PI / 5 - PI / 2, r = k % 2 ? 3 : 7; c.lineTo(x + cos(a) * r, 92 - abs(i - l / 2) * 3 + sin(a) * r); } c.fill(); }
  c.restore();
}
function cup(c, col, dark, won, mark, s = 120) {
  const u = s / 120; c.save(); c.scale(u, u); c.lineJoin = c.lineCap = 'round'; if (!won) { col = '#8a2747'; dark = '#5b1530'; }
  c.strokeStyle = INK; c.lineWidth = 15; const ears = () => { c.beginPath(); c.moveTo(34, 30); c.bezierCurveTo(6, 28, 12, 64, 42, 62); c.moveTo(86, 30); c.bezierCurveTo(114, 28, 108, 64, 78, 62); c.stroke(); }; ears(); c.strokeStyle = col; c.lineWidth = 7; ears();
  c.strokeStyle = INK; c.lineWidth = 5; const part = (f, d) => { c.fillStyle = f; c.beginPath(); d(); c.closePath(); c.stroke(); c.fill(); };
  part(dark, () => { c.moveTo(53, 72); c.lineTo(67, 72); c.lineTo(70, 94); c.lineTo(50, 94); }); part(dark, () => { c.rect(36, 92, 48, 15); });
  part(col, () => { c.moveTo(30, 18); c.lineTo(90, 18); c.bezierCurveTo(90, 56, 80, 76, 60, 78); c.bezierCurveTo(40, 76, 30, 56, 30, 18); });
  c.fillStyle = dark; c.globalAlpha = .4; c.beginPath(); c.moveTo(70, 18); c.lineTo(90, 18); c.bezierCurveTo(90, 56, 80, 76, 60, 78); c.bezierCurveTo(72, 66, 74, 44, 70, 18); c.fill(); c.globalAlpha = won ? .75 : .15; c.fillStyle = '#fff'; c.fillRect(38, 24, 6, 26); c.globalAlpha = 1;
  c.fillStyle = won ? INK : '#c06a86'; c.font = '26px "Lilita One",sans-serif'; c.textAlign = 'center'; c.fillText(won ? mark : '?', 60, 54); c.restore();
}
const draw = (cvs, f) => { cvs.width = cvs.height = 200; f(cvs.getContext('2d')); };

/* ---------- hub ---------- */
let tab = 'race', seeL = leagueOf(save.lp);
const el = (t, cls, ...kids) => { const e = document.createElement(t); if (cls) e.className = cls; e.append(...kids); return e; };
function garage(to) {
  if (to) tab = to; show('garage'); const l = leagueOf(save.lp), g = LEAGUES[l], up = LEAGUES[l + 1];
  if (!levelOpen(sel)) sel = nextLevel();
  draw($('hb'), c => badge(c, l, 200)); put('hn', `${g.n} league`); put('hp2', up ? `${save.lp} points, ${up.from - save.lp} to ${up.n}` : `${save.lp} points`); $('hbar').style.width = `${up ? (save.lp - g.from) / (up.from - g.from) * 100 : 100}%`; $('hbar').style.background = g.c; put('dna', String(save.dna));
  for (const t of ['race', 'league', 'lab', 'cups']) { $('p-' + t).hidden = t !== tab; $('t-' + t).setAttribute('aria-selected', t === tab); }
  $('go').hidden = tab !== 'race'; ({ race: raceTab, league: leagueTab, lab: labTab, cups: cupsTab })[tab]();
}
const chips = (id, fn, lock) => $(id).replaceChildren(...LEAGUES.map((g, i) => { const c = el('canvas'), b = el('button', '', c, el('span', '', g.n)); draw(c, k => badge(k, i, 200)); b.id = id + i; b.setAttribute('aria-pressed', i === seeL); b.disabled = lock && save.lp < g.from; b.onclick = () => { seeL = i; fn(i); garage(); $(id + i).focus(); }; return b; }));
function raceTab() {
  seeL = LEVELS[sel].l; chips('lg1', i => { sel = openLevels().filter(n => LEVELS[n].l === i).filter((n, _, a) => !save.won[n] || a.every(m => save.won[m])).at(-1); }, true);
  $('path').replaceChildren(...LEVELS.filter(v => v.l === seeL).reverse().map(v => {
    const open = levelOpen(v.no), n = el('i', '', save.won[v.no] ? '' : String(v.t + 1)), best = save.won[v.no], b = el('button', 'lv', n, el('span', '', v.n, el('small', '', !open ? `Win ${v.label.replace(/\d/, v.t)} to open` : best ? `Won in ${best}s` : `${v.riv} rivals, led by ${v.ace}`)));
    n.style.background = v.pal[1]; if (best) { const c = el('canvas'); draw(c, k => cup(k, LEAGUES[v.l].c, LEAGUES[v.l].d, true, String(v.t + 1), 200)); n.append(c); }
    b.style.setProperty('--x', [0, 1, 2, 1, 0][v.t]); b.id = 'lv' + v.no; b.disabled = !open; b.setAttribute('aria-pressed', v.no === sel); b.onclick = () => { sel = v.no; garage(); $('lv' + v.no).focus(); }; return b;
  }));
  put('start', `Race ${LEVELS[sel].label}`);
}
function leagueTab() {
  chips('lg2', () => {}, false); const next = LEAGUES[seeL + 1], l = seeL;
  put('lnote', next ? `${LEAGUES[l].from} to ${next.from - 1} points. Reach ${next.from} to move up.` : `${LEAGUES[l].from} points and up. The very best.`);
  const fill = rows => { $('table').replaceChildren(...rows.map(r => el('li', r.me ? 'me' : '', el('b', '', String(r.r)), el('span', '', r.n, el('small', '', r.me ? 'You' : r.friend ? 'Friend' : r.cpu ? 'Computer' : '')), el('em', '', String(r.s))))); $('table').querySelector('.me')?.scrollIntoView({ block: 'center' }); };
  if (!API) { put('tnote', 'Computer players fill each league. Friends you race with appear here too, with their score from that day.'); return fill(standings(l)); }
  $('table').replaceChildren(); put('tnote', 'Loading the live table...'); const here = () => state === 'garage' && tab === 'league' && seeL === l;
  flush().then(() => call('league?l=' + l)).then(d => { if (!here()) return; fill(d.rows); put('tnote', `${d.players} ${d.players === 1 ? 'player' : 'players'} in this league, plus computer players.${save.acct ? '' : ' Sign in from the first screen to join the table.'}`); })
    .catch(() => { if (here()) { fill(standings(l)); put('tnote', 'You are offline, so this table shows only you and the computer players.'); } });
}
function labTab() {
  $('ups').innerHTML = UPS.map(u => { const l = save.up[u.k]; return `<div class="up"><span><b>${u.n}</b><span class="pips">${COST.map((_, i) => `<u class="${i < l ? 'on' : ''}"></u>`).join('')}</span><small>${u.d}</small></span><button id="up-${u.k}" ${l > 3 || save.dna < COST[l] ? 'disabled' : ''} aria-label="Buy ${u.n}">${l > 3 ? 'Max' : COST[l] + ' DNA'}</button></div>`; }).join('');
  UPS.forEach(u => $('up-' + u.k).onclick = () => { if (!RULES.buy(save, u.k)) return; store(); log({ b: u.k }); audio(); sfx.get(); buzz(20); garage(); });
  const ks = LEVELS[max(...openLevels())].items; if (!ks.includes(save.kit)) save.kit = ks[0];
  $('kit').innerHTML = ks.map(k => `<button id="kit-${k}" aria-label="${ITEMS[k].n}" aria-pressed="${k === save.kit}"><canvas></canvas></button>`).join('');
  ks.forEach(k => { const b = $('kit-' + k); iconCanvas(b.firstChild, k); b.onclick = () => { save.kit = k; store(); garage(); $('kit-' + k).focus(); }; });
  put('kitd', `${ITEMS[save.kit].n}. ${ITEMS[save.kit].d}`);
}
function cupsTab() {
  const one = (won, col, dark, mark, n, d) => { const c = el('canvas'); draw(c, k => cup(k, col, dark, won, mark, 200)); return el('div', won ? 'cup' : 'cup no', c, el('b', '', n), el('small', '', d)); };
  put('cupn', `${Object.keys(save.won).length + EXTRA.filter(e => save.cups[e.k]).length} of ${LEVELS.length + EXTRA.length} trophies won`);
  $('cups').replaceChildren(el('h3', '', 'Special trophies'), el('div', 'grid', ...EXTRA.map(e => one(!!save.cups[e.k], TEAL, '#11756f', '★', e.n, e.d))),
    ...LEAGUES.flatMap((g, l) => [el('h3', '', `${g.n} cups`), el('div', 'grid five', ...LEVELS.filter(v => v.l === l).map(v => one(!!save.won[v.no], g.c, g.d, String(v.t + 1), v.n, save.won[v.no] ? `${save.won[v.no]}s` : 'Not won yet')))]));
}
const cupName = k => EXTRA.find(e => e.k === k).n;
function result() {
  if (G.net) return netResult();
  $('stand').textContent = ''; $('retry2').hidden = false; const me = G.me, win = G.win, v = G.R, lg = LEAGUES[v.l], place = win ? 1 : max(2, G.rank);
  const ev = { v: v.no, w: win ? 1 : 0, p: place, o: G.winner ? 1 : 0, k: me.kills, h: me.lives, t: +G.t.toFixed(1), d: me.dna }, { pts, dna, got: cups, first, was, now } = RULES.race(save, ev), got = cups.map(cupName);
  if (!save.acct && standings(now)[0].me) for (const k of now === 3 ? ['top', 'world'] : ['top']) if (!save.cups[k]) { save.cups[k] = 1; got.push(cupName(k)); }
  log(ev);
  store(); show('result'); const final = first && v.no === 19, rose = now > was, more = win && v.t < 4 ? v.no + 1 : null;
  put('rh', final ? 'Nine months later' : rose ? `Welcome to ${LEAGUES[now].n}` : win ? 'You made it' : G.winner ? `${G.winner.name} takes the egg` : 'Absorbed');
  put('rp', final ? 'Seven pounds, two ounces, and already wearing the headband. You beat every last one of them.' : rose ? `Your points moved you up a league. The swimmers here are faster and meaner.` : win ? first ? `You win the ${v.label} cup.` : 'Another win for the record. Repeat wins earn a quarter of the points.' : G.winner ? pts ? `${ord(place)} place still earns league points. Upgrade and come back.` : 'Finish in the top three to earn league points.' : 'Your spares ran out. Keep a shield handy and stay off the hazards.');
  if (got.length) put('rp', `${$('rp').textContent} New trophy: ${got.join(', ')}.`);
  $('stats').innerHTML = [[`+${pts}`, 'league points'], [`+${dna}`, 'DNA'], [me.kills, 'popped'], [`${G.t.toFixed(1)}s`, 'time']].map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join('');
  const c = $('rc').getContext('2d'); c.clearRect(0, 0, 480, 480);
  if (final) baby(c); else if (rose) badge(c, now, 480); else if (win) cup(c, lg.c, lg.d, true, String(v.t + 1), 480); else swimmer(c, 240, 200, -PI / 2, 95, { body: '#fffaf0', acc: TEAL, hat: 'band', dead: 1, ph: 2 });
  sel = rose ? now * 5 : more !== null && levelOpen(more) ? more : sel; $('next').dataset.to = win ? 'race' : 'lab'; put('next', final ? 'See the table' : win ? 'Continue' : 'Upgrades'); if (final) $('next').dataset.to = 'league';
  if (rose) sfx.win(); $('next').focus();
}
function baby(c) {
  dot(c, 240, 240, 200, '#e8506a'); oval(c, 240, 420, 130, 90, 0, INK); oval(c, 240, 420, 124, 84, 0, '#fff4e2');
  for (const s of [-1, 1]) { dot(c, 240 + s * 128, 250, 32, INK); dot(c, 240 + s * 128, 250, 26, '#ffc9a3'); } dot(c, 240, 235, 136, INK); dot(c, 240, 235, 130, '#ffd9b8');
  c.save(); c.beginPath(); c.arc(240, 235, 130, 0, TAU); c.clip(); c.fillStyle = TEAL; c.fillRect(90, 140, 300, 42); c.fillStyle = '#0c8f8a'; c.fillRect(90, 174, 300, 9); c.restore();
  c.strokeStyle = INK; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(240, 104); c.bezierCurveTo(236, 60, 290, 62, 272, 90); c.stroke();
  for (const s of [-1, 1]) { dot(c, 240 + s * 48, 240, 17, INK); dot(c, 240 + s * 48 - 5, 234, 6, '#fff'); oval(c, 240 + s * 82, 276, 22, 14, 0, '#ff8f6b99'); }
  c.fillStyle = INK; c.beginPath(); c.arc(240, 282, 32, 0, PI); c.fill(); c.fillStyle = '#fff'; c.fillRect(232, 282, 16, 11);
}
$('items').innerHTML = Object.entries(ITEMS).map(([k, i]) => `<div><canvas data-k="${k}"></canvas><span><b>${i.n}</b>${i.k}. ${i.d}</span></div>`).join('');
for (const c of $('items').querySelectorAll('canvas')) iconCanvas(c, c.dataset.k);
$('play').onclick = () => { audio(); garage(); }; $('how').onclick = () => { show('help'); $('hx').focus(); }; $('hx').onclick = () => show('title');
$('back').onclick = () => show('title'); for (const t of ['race', 'league', 'lab', 'cups']) $('t-' + t).onclick = () => { if (t !== 'race') seeL = leagueOf(save.lp); $('garage').scrollTop = 0; garage(t); }; $('start').onclick = begin; $('res1').onclick = resume; $('retry1').onclick = $('retry2').onclick = () => { sel = G.i; begin(); };
$('quit1').onclick = () => { if (NET) { leave(); lobby(); } else garage(); }; $('next').onclick = () => NET ? lobby() : garage($('next').dataset.to); $('pz').onclick = pause;
$('snd').onclick = () => { save.mute = !save.mute; store(); if (master) master.gain.value = save.mute ? 0 : .5; speaker(); $('snd').blur(); }; speaker();

/* ---------- online: accounts, syncing, league tables ----------
   API is the game server's address, or null where there is none (the claude.ai page, a plain file).
   Play never waits for the network: results queue up here and the server's answer replaces local progress. */
let API = null, flushing = null, mode = 'new';
const SAVED = ['lp', 'dna', 'races', 'up', 'won', 'cups'];
async function call(path, body) {
  const head = {}; if (save.acct) head.authorization = 'Bearer ' + save.acct.token; if (body) head['content-type'] = 'application/json';
  let r, d; try { r = await fetch(API + '/api/' + path, { method: body ? 'POST' : 'GET', headers: head, body: body && JSON.stringify(body), signal: AbortSignal.timeout(12000) }); d = await r.json(); }
  catch (e) { throw Object.assign(new Error('Could not reach the server. Check your connection and try again.'), { offline: true }); }
  if (!r.ok) throw Object.assign(new Error(d.error || 'Something went wrong.'), { status: r.status }); return d;
}
/* A slow hash, so the password itself never leaves this device. */
async function derive(name, pass) {
  const e = new TextEncoder(), k = await crypto.subtle.importKey('raw', e.encode(pass.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', iterations: 600000, salt: e.encode('one-in-a-million:' + name.normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase()) }, k, 256);
  return [...new Uint8Array(bits)].map(x => x.toString(16).padStart(2, '0')).join('');
}
const log = e => { if (!save.acct) return; save.q.push({ id: Math.random().toString(36).slice(2, 12) + Date.now().toString(36), ...e }); save.q = save.q.slice(-400); store(); flush(); };
function adopt(s) { for (const k of SAVED) save[k] = s[k]; store(); if (!levelOpen(sel)) sel = nextLevel(); if (state === 'garage') garage(); }
function flush() {
  if (!API || !save.acct) return Promise.resolve();
  return flushing ||= (async () => {
    try { do { const part = save.q.slice(0, 50), acct = save.acct, d = await call('sync', { ev: part }); if (save.acct !== acct) return; const sent = new Set(part.map(e => e.id)); save.q = save.q.filter(e => !sent.has(e.id)); store(); if (!save.q.length) adopt(d.save); } while (save.q.length); }
    catch (e) { if (e.status === 401) { signOut(); put('amsg', 'You were signed out. Please sign in again.'); } }
    finally { flushing = null; accountLabel(); }
  })();
}
function signedIn(d) { save.acct = { name: d.name, token: d.token }; save.name = d.name; save.q = []; adopt(d.save); accountLabel(); }
function signOut() { save.acct = null; save.q = []; Object.assign(save, RULES.fresh(), { friends: {}, name: '' }); store(); sel = nextLevel(); accountLabel(); if (state === 'account') account(); }
function accountLabel() { $('acct').hidden = !API; put('acct', save.acct ? save.acct.name : 'Sign in'); }
function account(m) {
  if (m) { mode = m; put('amsg', ''); } show('account'); const inn = !!save.acct; $('aform').hidden = inn; $('ain').hidden = !inn; $('akey').hidden = true;
  if (inn) { put('aname', save.acct.name); put('async', save.q.length ? `${save.q.length} results waiting to upload` : 'Progress saved online'); $('adel').hidden = true; return; }
  const has = save.races > 0; put('atitle', { new: 'Create account', in: 'Sign in', lost: 'Reset password' }[mode]);
  put('anote', { new: has ? 'Your progress so far moves into the account.' : 'Pick the name other players will see.', in: has ? 'Signing in replaces the progress on this device with your account.' : 'Pick up where you left off.', lost: 'Enter the recovery code you were given and a new password.' }[mode]);
  $('ac').hidden = $('acl').hidden = mode !== 'lost'; $('ap').autocomplete = mode === 'in' ? 'current-password' : 'new-password'; put('apl', mode === 'lost' ? 'New password' : 'Password');
  put('ago', { new: 'Create account', in: 'Sign in', lost: 'Set new password' }[mode]); for (const [id, k] of [['m-new', 'new'], ['m-in', 'in'], ['m-lost', 'lost']]) $(id).hidden = mode === k;
}
$('aform').onsubmit = async e => {
  e.preventDefault(); const name = $('an').value, pass = $('ap').value;
  if (name.trim().length < 2) return put('amsg', 'Type a name with at least 2 letters.'); if (pass.length < 8) return put('amsg', 'Use a password of at least 8 characters.');
  $('ago').disabled = true; put('amsg', 'One moment...');
  try {
    const key = await derive(name, pass), d = mode === 'new' ? await call('register', { name, key, save: Object.fromEntries(SAVED.map(k => [k, save[k]])) }) : mode === 'in' ? await call('login', { name, key }) : await call('reset', { name, key, code: $('ac').value });
    $('ap').value = $('ac').value = ''; signedIn(d); account(); put('amsg', ''); if (d.recovery) { $('akey').hidden = false; put('acode', d.recovery); }
  } catch (x) { put('amsg', x.status || x.offline ? x.message : 'This browser cannot sign in securely. Try another one.'); }
  $('ago').disabled = false;
};
$('m-new').onclick = () => account('new'); $('m-in').onclick = () => account('in'); $('m-lost').onclick = () => account('lost');
$('acct').onclick = () => account(save.acct ? null : save.races ? 'new' : mode); $('ax').onclick = () => show('title');
$('acopy').onclick = async () => { try { await navigator.clipboard.writeText($('acode').textContent); put('acopy', 'Copied'); } catch (e) { put('acopy', 'Copy it by hand'); } setTimeout(() => put('acopy', 'Copy code'), 2000); };
$('aout').onclick = async () => { put('amsg', 'Signing out...'); await flush(); if (save.acct && save.q.length) { put('amsg', 'Some results have not uploaded yet. Connect to the internet first so you do not lose them.'); return; } call('logout', {}).catch(() => {}); signOut(); put('amsg', 'Signed out. Your progress is safe in your account.'); };
$('adl').onclick = () => { $('adel').hidden = !$('adel').hidden; };
$('adel').onsubmit = async e => { e.preventDefault(); put('amsg', 'One moment...'); try { await call('delete', { key: await derive(save.acct.name, $('adp').value) }); $('adp').value = ''; signOut(); put('amsg', 'Your account and everything in it has been deleted.'); } catch (x) { put('amsg', x.message); } };
addEventListener('online', flush);
/* find the server: a fixed address (the app), or this same site when the server is what served the page */
(async () => {
  const fixed = document.querySelector('meta[name=game-server]').content.replace(/\/$/, ''), claudePage = !!window.claude?.use;
  if (fixed) API = fixed; else if (/^http/.test(location.protocol) && !claudePage) { try { const r = await fetch('/api/ping'); if (r.ok && (await r.json()).game === 'one-in-a-million') API = location.origin; } catch (e) {} }
  if (API) { document.body.classList.add('online'); $('friends').hidden = false; put('lhelp', 'Up to six signed-in players race with equal gear. The host keeps their game on screen.'); } accountLabel(); flush();
})();

/* ---------- racing friends ----------
   One player hosts and runs the whole race. Guests run only their own swimmer and send its
   position; the host sends everything else back. All of it travels as presence (latest state
   wins), because every invited person may set presence and lost messages then heal themselves.
   Anything received is untrusted: numbers are clamped, names are only ever drawn as text. */
let NET = null, roomApi, busy = false;
const MAXP = 6, num = (v, a, b) => { v = +v; return v >= a && v <= b ? v : v > b ? b : a; }, arr = v => Array.isArray(v) ? v : [];
const clean = v => String(v ?? '').replace(/[^\p{L}\p{N} _.'-]/gu, '').trim().slice(0, 14) || 'Swimmer';
/* each transport gives { me(), peers() -> [{ id, d }], send(patch), leave() } */
async function connect(name, host) {
  if (API) return dial(name.slice(-4).toUpperCase(), host);
  if (!roomApi && window.claude?.use) roomApi = await Promise.race([window.claude.use('room'), new Promise(r => setTimeout(r, 12000, null))]);
  if (roomApi) {
    const rm = await roomApi.join(name);
    return { me: () => rm.peers().find(p => p.sameTab)?.peer, peers: () => rm.peers().filter(p => p.kind === 'viewer').map(p => ({ id: p.peer, d: p.presence })), send: d => rm.presence(d).catch(() => {}), leave: () => rm.leave().catch(() => {}) };
  }
  if (location.hostname !== 'localhost') return null;
  // development only: two tabs on localhost
  const ch = new BroadcastChannel('oiam-' + name), id = Math.random().toString(36).slice(2), all = new Map(); let mine = {};
  ch.onmessage = e => { if (e.data.bye) all.delete(e.data.id); else all.set(e.data.id, { d: e.data.d, t: Date.now() }); };
  const tell = () => ch.postMessage({ id, d: mine }), beat = setInterval(tell, 400);
  return { me: () => id, peers: () => [{ id, d: mine }, ...[...all].filter(([, v]) => Date.now() - v.t < 2500).map(([k, v]) => ({ id: k, d: v.d }))], send: d => { mine = { ...mine, ...d }; tell(); }, leave: () => { clearInterval(beat); ch.postMessage({ id, bye: 1 }); ch.close(); } };
}
/* our own server: a WebSocket per player, the room's object passes everything on */
const WHY = { 4003: 'Please sign in again.', 4004: 'No room with that code. Check it with your friend and try again.', 4005: 'That room is full.', 4009: 'That code is in use. Please try again.', 4010: 'You are already hosting this room somewhere else.' };
const dial = (code, host) => new Promise((ok, no) => {
  const ws = new WebSocket(`${API.replace(/^http/, 'ws')}/api/room/${code}`), all = new Map(); let id = null, over = false; const late = setTimeout(() => ws.close(), 12000), ping = setInterval(() => { if (ws.readyState === 1) ws.send('{"ping":1}'); }, 15000);
  ws.onopen = () => ws.send(JSON.stringify({ token: save.acct.token, host }));
  ws.onmessage = e => { const m = JSON.parse(e.data);
    if (m.hi) { clearTimeout(late); id = m.hi; for (const p of m.all) all.set(p.id, p.d); ok({ me: () => id, peers: () => [...all].map(([id, d]) => ({ id, d })), dead: () => over, leave: () => { over = true; ws.close(); },
      send: d => { all.set(id, { ...all.get(id), ...d }); if (ws.readyState === 1 && ws.bufferedAmount < 60000) ws.send(JSON.stringify({ p: d })); } }); }
    else if (m.bye) all.delete(m.bye); else if (m.id) all.set(m.id, { ...all.get(m.id), ...m.p }); };
  ws.onclose = e => { clearTimeout(late); clearInterval(ping); if (!id) no({ say: WHY[e.code] }); else if (e.code !== 4006) over = true; };
});
async function enter(code, host) {
  if (busy || NET) return; if (API && !save.acct) { account('new'); return put('amsg', 'You need an account to race friends.'); } busy = true; if (API) $('nick').value = save.acct.name; save.name = $('nick').value.trim() ? clean($('nick').value) : pick(NAMES).slice(0, 14); $('nick').value = save.name; store(); audio();
  put('lmsg', 'Connecting...'); let t = null, why = '';
  try { t = await connect('race-' + code.toLowerCase(), host); } catch (e) { why = e && (e.say || e.code); }
  busy = false;
  if (state !== 'lobby') { if (t) t.leave(); return; }
  if (!t && API) return put('lmsg', /\s/.test(why || '') ? why : 'Could not reach the server. Check your connection and try again.');
  if (!t) return put('lmsg', why === 'upstream_error' || why === 'limit_reached' ? 'The connection dropped out. Try again in a moment.' : 'Could not connect. You need to be signed in to Claude and invited to this game by its owner.');
  NET = { t, code, host, hostId: null, since: performance.now(), sent: 0, use: [0, 0], track: sel, gid: 0, race: null, gone: {}, seen: null, seenAt: 0 };
  t.send(host ? { n: save.name, sc: save.lp, h: 1, ph: 'lobby', tr: sel, g: null, s: null } : { n: save.name, sc: save.lp, i: null });
  put('lmsg', host ? '' : 'Looking for the room...'); lobby(1);
}
function leave() { if (NET) { NET.t.leave(); NET = null; } }
function lobby(keep) {
  show('lobby'); $('nick').value = $('nick').value || save.name; if (!keep) put('lmsg', '');
  $('join').hidden = !!NET; $('room').hidden = !NET; if (!NET) return;
  put('rcode', NET.code); put('rnote', NET.host ? 'Send this code to your friends, then start when everyone is in.' : 'The host picks the track and starts the race.');
  $('ng').hidden = !NET.host; $('track').disabled = !NET.host; $('track').value = String(NET.track); if (NET.host) NET.t.send({ ph: 'lobby', s: null }); NET.drawn = '';
}
const ordered = () => { const ps = NET.t.peers(), h = NET.host ? NET.t.me() : NET.hostId; return ps.filter(p => p.id === h).concat(ps.filter(p => p.id !== h && !p.d.h).sort((a, b) => a.id < b.id ? -1 : 1)).slice(0, MAXP); };
function startNet() {
  if (!NET?.host || !NET.t.me()) return; const ord = ordered().map(p => ({ id: p.id, name: clean(p.d.n) })), i = NET.track;
  NET.gone = {}; NET.gid++; const seed = Math.random() * 2 ** 31 | 0; NET.sent = 0;
  newRace(i, { seed, ord, my: 0 }); clearHud(); NET.t.send({ ph: 'race', g: { id: NET.gid, seed, i, o: ord.map(o => [o.id, o.name]) }, s: snapshot() }); show('race');
}
const clearHud = () => { document.activeElement.blur(); $('msg').textContent = $('iname').textContent = ''; banT = 0; };
const BITS = ['stun', 'slow', 'shield', 'turbo', 'inv', 'flash', 'spray', 'love'];
function snapshot() {
  const R = Math.round, s = { t: +G.t.toFixed(2), ov: G.over ? idx(G.winner) + 2 : 0,
    a: G.acts.map(a => [R(a.x), R(a.p), R(a.vx), R(a.vy), R(clamp(a.hp / a.max, 0, 1) * 100), BITS.reduce((m, k, i) => m | (a[k] > 0 ? 2 << i : 0), a.alive ? 1 : 0) | (a.dashing ? 512 : 0), R(a.dig * 100)]),
    h: G.hums.map(h => [h.slots.join(), h.lives, h.kills, h.dna, h.tp, R(h.kx), R(h.ky)]),
    q: G.shots.slice(-26).map(q => [R(q.x), R(q.p), R(q.vx), R(q.vy), idx(q.o), q.seek ? 1 : 0]),
    m: G.traps.slice(-26).map(t => [t.t, R(t.x), R(t.p), idx(t.o), +max(0, t.L).toFixed(1)]),
    w: G.hz.filter(h => h.t === 'wbc').map(h => [h.id, R(h.x), R(h.p), idx(h.o)]),
    c: G.caps.reduce((o, c, i) => { if (c.off > 0) o.push(i); return o; }, []), f: G.fx };
  // presence holds 4 KB: drop the least important things first
  for (const k of ['q', 'm', 'f']) if (JSON.stringify(s).length > 3400) s[k] = s[k].slice(-9);
  return s;
}
/* host: a guest's swimmer follows what the guest reports */
function puppet(a, dt) {
  if (a.nx === undefined) { a.nx = a.x; a.np = a.p; a.nvx = a.nvy = 0; a.age = 0; }
  if ((a.age += dt) < .3) { a.nx += a.nvx * dt; a.np += a.nvy * dt; }
  a.x = a.nx; a.p = a.np; a.vx = a.nvx; a.vy = a.nvy; if (hypot(a.vx, a.vy) > 15) a.ang = atan2(a.vy, a.vx); a.ph += dt * 13;
  if (wide(a.p) - a.r < 45) hurt(a, 16 * dt, null);
  if (a.alive) blaster(a, dt, a.held & 1, a.held & 2);
}
function hear(a, i) {
  if (!Array.isArray(i) || i[8] !== NET.gid) return;
  if (i[7] === a.tp) { a.nx = num(i[0], -3000, 3000); a.np = num(i[1], -160, G.L + 520); a.nvx = num(i[2], -1500, 1500); a.nvy = num(i[3], -1500, 1500); a.age = 0; }
  a.dashing = !!(i[4] & 4); a.held = i[4] & 3;
  if (i[5] !== (a.used || 0)) { a.used = i[5]; const n = num(i[6], 0, 2) | 0; if (a.alive && G.t > 0 && !G.over && a.slots[n]) useItem(a, a.slots.splice(n, 1)[0]); }
}
function netTick(now) {
  if (NET.t.dead?.()) { leave(); lobby(); return put('lmsg', 'The connection was lost. Join again to carry on.'); }
  const ps = NET.t.peers(), my = NET.t.me(), racing = G && G.net && (state === 'race' || state === 'pause');
  if (NET.host) {
    if (racing) {
      for (const a of G.hums) if (a.remote && a.lives >= 0) { const p = ps.find(p => p.id === a.id);
        if (p) { NET.gone[a.id] = 0; if (p.d.i !== a.last) { a.last = p.d.i; hear(a, p.d.i); } }
        else { NET.gone[a.id] ||= now; if (now - NET.gone[a.id] > 4000) { a.alive = a.on = false; a.dig = 0; a.lives = -1; feed(`${a.name} left the race`); if (!G.over && G.hums.every(h => h.lives < 0)) finish(null); } } }
      if (now - NET.sent > 50) { NET.sent = now; NET.t.send({ s: snapshot() }); }
    }
  } else {
    if (!NET.hostId) { const h = ps.find(p => p.d.h && p.id !== my); if (h) { NET.hostId = h.id; put('lmsg', ''); } else if (now - NET.since > 9000) { leave(); lobby(); return put('lmsg', 'No room with that code. Check it with your friend and try again.'); } }
    else {
      const h = ps.find(p => p.id === NET.hostId);
      if (!h) { NET.lost ||= now; if (now - NET.lost > 5000) { leave(); lobby(); return put('lmsg', 'The host left, so the room closed.'); } }
      else {
        NET.lost = 0; const d = h.d; NET.track = num(d.tr, 0, 19) | 0;
        if (d.ph === 'race' && d.g && d.s && d.g.id !== NET.gid) {
          const ord = arr(d.g.o).slice(0, MAXP).map(o => ({ id: String(arr(o)[0]), name: clean(arr(o)[1]) })), mine = ord.findIndex(o => o.id === my);
          if (mine >= 0) { NET.gid = d.g.id; NET.use = [0, 0]; newRace(num(d.g.i, 0, 19) | 0, { seed: num(d.g.seed, 0, 2 ** 31), ord, my: mine, guest: true }); G.t = num(d.s.t, -5, 900); clearHud(); show('race'); NET.seenAt = now; }
          else if (state === 'lobby') put('lmsg', 'A race is on. You are in the next one.');
        }
        const on = G && G.guest && d.g && d.g.id === NET.gid && (state === 'race' || state === 'pause');
        if (on && d.s && d.s !== NET.seen) { NET.seen = d.s; NET.seenAt = now; apply(d.s); }
        if (on && !G.over && d.ph === 'lobby') { lobby(); put('lmsg', 'The host ended the race.'); }
        if (on && !G.over && now - NET.seenAt > 2000) banner('Waiting for the host...', .5);
      }
      if (racing && G && G.guest && now - NET.sent > 50) { NET.sent = now; const m = G.me; NET.t.send({ i: [m.x, m.p, m.vx, m.vy].map(Math.round).concat((keys.Space ? 1 : 0) | (touch || G.bot ? 2 : 0) | (m.dashing ? 4 : 0), NET.use[0], NET.use[1], m.tp, NET.gid) }); }
    }
  }
  if (state === 'lobby') drawLobby();
}
function drawLobby() {
  if (!NET) return; const l = ordered(), key = l.map(p => p.id + p.d.n).join() + NET.track; if (key === NET.drawn) return; NET.drawn = key;
  $('who').replaceChildren(...l.map((p, i) => { const li = document.createElement('li'), c = document.createElement('i'); c.style.background = COLS[i]; li.append(c, clean(p.d.n) + (p.id === NET.t.me() ? ' (you)' : i ? '' : ' (host)')); return li; }));
  $('track').value = String(NET.track);
}
/* guest: take in what the host says */
function apply(s) {
  const me = G.me, sm = v => num(v, -40000, 40000), own = i => G.acts[i] || null;
  const dt = num(s.t, -5, 9000) + .04 - G.t; G.t += abs(dt) > .5 ? dt : dt * .15;
  G.acts.forEach((a, j) => { const n = arr(arr(s.a)[j]); if (n.length < 7) return; const b = n[5] | 0, was = a.alive;
    a.alive = !!(b & 1); BITS.forEach((k, i) => { a[k] = b & (2 << i) ? .25 : 0; }); a.hp = num(n[4], 0, 100) / 100 * a.max; const dg = num(n[6], 0, 100) / 100;
    if (dg > 0 && !a.dig && a.alive && !G.over) banner(a.me ? 'Hold on!' : `${a.name} is burrowing in! Knock them off!`, 1.8); a.dig = dg;
    if (!a.me) { a.tx = sm(n[0]); a.tp0 = sm(n[1]); a.vx = num(n[2], -1500, 1500); a.vy = num(n[3], -1500, 1500); a.dashing = !!(b & 512); a.on = dg > 0; if (!was || abs(a.tp0 - a.p) > 260) { a.x = a.tx; a.p = a.tp0; } } });
  G.hums.forEach((h, j) => { const n = arr(arr(s.h)[j]); if (n.length < 7) return; h.lives = num(n[1], -1, 5); h.kills = num(n[2], 0, 99); h.dna = num(n[3], 0, 600); if (!h.me) return;
    const sl = String(n[0]).split(',').filter(k => Object.hasOwn(ITEMS, k)).slice(0, 3); if (sl.join() !== h.slots.join()) { if (sl.length > h.slots.length) { sfx.get(); say(h.x, h.p, ITEMS[sl.at(-1)].n, CREAM, 20); } h.slots = sl; slotsDirty = true; }
    if (n[4] !== h.tp) { h.tp = n[4]; const q = arr(arr(s.a)[idx(h)]); h.x = sm(q[0]); h.p = sm(q[1]); h.vx = h.vy = 0; h.en = 1; }
    const kx = sm(n[5]), ky = sm(n[6]); if (kx !== h.kx || ky !== h.ky) { h.vx += clamp(kx - h.kx, -900, 900); h.vy += clamp(ky - h.ky, -900, 900); if (hypot(kx - h.kx, ky - h.ky) > 100) { shake(4); sfx.hurt(); } h.kx = kx; h.ky = ky; } });
  G.shots = arr(s.q).slice(0, 40).map(q => { const o = own(q[4]) || me; return { x: sm(q[0]), p: sm(q[1]), vx: num(q[2], -1500, 1500), vy: num(q[3], -1500, 1500), o, seek: q[5], col: q[5] ? '#ff4d6d' : o.acc, r: 6 }; });
  G.traps = arr(s.m).slice(0, 40).map(t => ({ t: ['mine', 'slick', 'decoy'].includes(t[0]) ? t[0] : 'mine', x: sm(t[1]), p: sm(t[2]), o: own(t[3]) || me, L: num(t[4], 0, 40), r: { mine: 17, slick: 105, decoy: 44 }[t[0]] || 17 }));
  const cells = new Map(G.hz.filter(h => h.t === 'wbc').map(h => [h.id, h])); G.hz = G.hz.filter(h => h.t !== 'wbc');
  for (const w of arr(s.w).slice(0, 40)) { const h = cells.get(w[0]) || { t: 'wbc', id: w[0], x: sm(w[1]), p: sm(w[2]), r: 40, ph: 0, vx: 0, vy: 0 }; h.tx = sm(w[1]); h.tp0 = sm(w[2]); h.o = own(w[3]); G.hz.push(h); }
  const off = new Set(arr(s.c)); G.caps.forEach((c, i) => { c.off = off.has(i) ? 1 : 0; });
  for (const e of arr(s.f)) { if (!(e[0] > G.fxId)) continue; G.fxId = e[0];
    if (e[1] === 'b') blastFx(sm(e[2]), sm(e[3]), num(e[4], 10, 300)); if (e[1] === 'z') { G.bolts.push({ a: { x: sm(e[2]), p: sm(e[3]) }, b: { x: sm(e[4]), p: sm(e[5]) }, t: .3, rope: e[6] }); snd(e[6] ? 'dash' : 'zap', sm(e[2]), sm(e[3])); }
    if (e[1] === 'u' && own(e[2]) && !own(e[2]).me && Object.hasOwn(ITEMS, e[3])) usedFx(own(e[2]), e[3]);
    if (e[1] === 'k' && own(e[2])) { const a = own(e[2]); popFx(a, own(e[3])); a.ghost = 1.6; a.gx = a.x; a.gp = a.p; } }
  if (s.ov && !G.over) { const w = own(s.ov - 2); if (w) { w.alive = true; } finish(w); }
}
function guestStep(dt) {
  clock(dt); const me = G.me; if (G.over) { G.over += dt; if (G.over > 2.6) return netResult(); }
  for (const a of G.acts) { if (a.ghost > 0) a.ghost -= dt; if (!a.alive || a.me) continue;
    a.tx = (a.tx ?? a.x) + a.vx * dt; a.tp0 = (a.tp0 ?? a.p) + a.vy * dt; a.x += (a.tx - a.x) * min(1, 14 * dt); a.p += (a.tp0 - a.p) * min(1, 14 * dt);
    const e = G.egg, q = a.on ? atan2(e.p - a.p, e.x - a.x) : hypot(a.vx, a.vy) > 15 ? atan2(a.vy, a.vx) : a.ang, d = q - a.ang; a.ang += atan2(sin(d), cos(d)) * min(1, 9 * dt); a.ph += dt * (3 + hypot(a.vx, a.vy) * .045); }
  if (me.alive) {
    move(me, dt); const e = G.egg, ex = me.x - e.x, ey = me.p - e.p, ed = hypot(ex, ey) || 1; me.on = false;
    if (ed < e.r + me.r + 5) { me.x = e.x + ex / ed * (e.r + me.r - 2); me.p = e.p + ey / ed * (e.r + me.r - 2); if (me.stun <= 0) { me.on = true; me.ang = atan2(-ey, -ex); } }
    for (const a of G.acts) if (a !== me && a.alive) { const dx = me.x - a.x, dy = me.p - a.p, d = hypot(dx, dy) || 1, o = me.r + a.r - d; if (o > 0) { const m = a.r / (a.r + me.r); me.x += dx / d * o * m; me.p += dy / d * o * m; me.vx += dx / d * 30; } }
    for (const h of G.hz) { const dx = me.x - h.x, dy = me.p - h.p, d = hypot(dx, dy) || 1;
      if (h.t === 'stream') { if (abs(dx) < 62 && abs(dy) < 170 && G.t > 0) me.vy += 720 * dt; }
      else if (h.t !== 'mucus' && h.t !== 'acid' && h.o !== me && d < h.r + me.r) { const o = h.r + me.r - d; me.x += dx / d * o; me.p += dy / d * o; if (h.t === 'rbc') { h.vx -= dx / d * 160; h.vy -= dy / d * 160; } } }
  }
  for (const a of G.acts) if (a.alive) { trail(a); if (a.spray > 0) { const t = target(a, 260); sprayFx(a, t ? atan2(t.p - a.p, t.x - a.x) : a.ang); } }
  for (const h of G.hz) { if (h.t === 'wbc') { h.x += (h.tx - h.x) * min(1, 12 * dt); h.p += (h.tp0 - h.p) * min(1, 12 * dt); } if (h.t === 'rbc') { h.x += h.vx * dt; h.p += h.vy * dt; h.vx *= 1 - 1.5 * dt; h.vy *= 1 - 1.5 * dt; } }
  for (const q of G.shots) { q.x += q.vx * dt; q.p += q.vy * dt; } for (const t of G.traps) t.L -= dt;
  ambient(dt);
}
function netResult() {
  const me = G.me, w = G.winner, ev = { n: 1, w: G.win ? 1 : 0, k: me.kills, t: +G.t.toFixed(1), d: me.dna }, out = G.hums.length > 1 ? RULES.race(save, ev) : { dna: 0, got: [] }, got = out.dna, cups = out.got.map(cupName); if (G.hums.length > 1) log(ev);
  for (const p of NET && !API ? NET.t.peers() : []) if (p.id !== NET.t.me() && Number.isFinite(p.d.sc)) save.friends[clean(p.d.n)] = Math.round(num(p.d.sc, 0, 99999));
  for (const k of Object.keys(save.friends).slice(0, -30)) delete save.friends[k];
  store(); show('result');
  put('rh', G.win ? 'You made it' : w ? `${w.name} takes the egg` : 'Nobody made it'); put('rp', G.win ? 'Your friends will never hear the end of this.' : w && !w.hu ? 'A rival beat the lot of you. Team up next time?' : w ? 'Demand a rematch.' : 'The tunnel wins this one.'); if (cups.length) put('rp', `${$('rp').textContent} New trophy: ${cups[0]}.`);
  $('stand').replaceChildren(...[...G.hums].sort((a, b) => (b === w) - (a === w) || b.p - a.p).map(h => { const li = document.createElement('li'); li.textContent = `${h.name}${h.me ? ' (you)' : ''}, ${h.kills} popped`; return li; }));
  $('stats').innerHTML = [[me.kills, 'rivals popped'], [`${G.t.toFixed(1)}s`, 'race time'], [`+${got}`, 'DNA earned']].map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join('');
  const c = $('rc').getContext('2d'); c.clearRect(0, 0, 480, 480); if (w && w.hu) { egg(c, 240, 200, 150, 0, 'awake'); swimmer(c, 240, 385, -PI / 2, 60, { body: '#fffaf0', acc: w.acc, hat: 'band', me: 1, ph: 2 }); } else swimmer(c, 240, 200, -PI / 2, 95, { body: '#fffaf0', acc: me.acc, hat: 'band', dead: 1, ph: 2 });
  put('next', 'Back to the room'); $('retry2').hidden = true; if (NET?.host) NET.t.send({ s: snapshot() }); $('next').focus();
}
$('track').innerHTML = LEAGUES.map((g, l) => `<optgroup label="${g.n}">${LEVELS.filter(v => v.l === l).map(v => `<option value="${v.no}">${v.label}: ${v.n}</option>`).join('')}</optgroup>`).join('');
$('track').onchange = e => { if (NET?.host) { NET.track = +e.target.value; NET.t.send({ tr: NET.track }); } };
$('friends').onclick = () => { audio(); lobby(); }; $('lx').onclick = () => { leave(); show('title'); }; $('ng').onclick = () => { audio(); startNet(); };
$('mk').onclick = () => enter(Array.from({ length: 4 }, () => pick([...'ABCDEFGHJKLMNPQRSTUVWXYZ'])).join(''), true);
$('jf').onsubmit = e => { e.preventDefault(); const c = $('code').value.toUpperCase().replace(/[^A-Z]/g, ''); if (c.length === 4) enter(c, false); else put('lmsg', 'Room codes are four letters.'); };

/* Android back button: true when the game used it, false to leave the app */
window.gameBack = () => { if (state === 'title') return false; if (state === 'intro') { INTRO.skip(); return true; } if (state === 'race') { if (!G.over) pause(); } else if (state === 'pause') resume(); else if (state === 'lobby') { leave(); show('title'); } else if (state === 'account') show('title'); else if (state === 'result') $('next').click(); else show('title'); return true; };
if (/OneInAMillionApp/.test(navigator.userAgent)) { $('friends').hidden = !API; touch = true; document.body.classList.add('touch'); } // friend races need the claude.ai page

/* ---------- opening film ----------
   16 seconds of scripted action drawn with the game's own art, then the title screen.
   Every frame depends only on the time, so the same code also renders the adverts (see video/render.js). */
const INTRO = (() => {
  const LOGO = 2.2; // the studio logo runs before zero, in the game only
  const studio = new Image(); studio.src = 'web/studio.png';
  const END = 16, FULL = 20; // the film; the adverts add a four second end card
  const HERO = { me: 1, body: '#fffaf0', acc: TEAL, hat: 'band' }, UP = -PI / 2, CAST = ['grunt', 'speeder', 'gunner', 'bruiser', 'trapper'];
  const h = n => { const v = sin(n * 127.1 + 3.7) * 43758.5453; return v - floor(v); };
  const ease = (a, b, v) => smooth(a, b, v), back = q => { q = clamp(q, 0, 1) - 1; return 1 + q * q * (2.7 * q + 1.7); };
  const late = []; let t = 0, Z = 1, top = 0, side = 0, wideF = false, A = 1, ax = 0, ay = 0; // wide frames put headlines beside the action, square ones above it (A, ax, ay place the action)
  // Z pixels per unit; the action stays inside 500 by 560 units

  /* ---------- drawing helpers, in units around the middle of the screen ---------- */
  const fig = (x, y, ang, r, kind, o) => swimmer(g, x, y, ang, r, { ...(kind ? KINDS[kind] : HERO), ph: t * 20 + x * .05 + r, ...o });
  const tube = (pal, y) => { S = Z * 1.12 * A; cam.y = 2600 + y; cam.x = mid(cam.y) - ax * Z / S; water(pal, cam.y * S); walls(pal); };
  function shot(o, bg, fn) { // one camera set-up
    const sh = (o.sh || 0) * Z; g.save(); g.translate(W / 2 + sin(t * 71) * sh, H / 2 + sin(t * 83 + 1) * sh); g.rotate(o.rot || 0); g.scale(o.z || 1.06, o.z || 1.06); g.translate(-W / 2, -H / 2); bg();
    g.translate(W / 2, H / 2); g.scale(Z, Z); if (!o.full) { g.translate(ax, ay); g.scale(A, A); } fn(); g.restore();
    const v = g.createRadialGradient(W / 2, H / 2, min(W, H) * .45, W / 2, H / 2, hypot(W, H) * .56); v.addColorStop(0, '#2a031400'); v.addColorStop(1, '#2a0314b0'); g.fillStyle = v; g.fillRect(0, 0, W, H);
    g.save(); g.translate(W / 2, H / 2); g.scale(Z, Z); for (const f of late.splice(0)) f(); g.restore(); // headlines, clear of the shake and the vignette
  }
  const veil = (col, a) => { if (a > 0) { g.globalAlpha = min(1, a); g.fillStyle = col; g.fillRect(-1500, -1500, 3000, 3000); g.globalAlpha = 1; } };
  function streaks(s, v, n = 22, a = .35) { g.strokeStyle = '#fff'; g.lineCap = 'round'; for (let i = 0; i < n; i++) { const l = 60 + h(i) * 130, y = (h(i + 40) * 1500 + s * v * (.7 + h(i + 9) * .6)) % 1500 - 750; g.globalAlpha = a * (.4 + h(i + 5) * .6); g.lineWidth = 2 + h(i + 2) * 4; const x = (h(i + 70) * 2 - 1) * side; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + l); g.stroke(); } g.globalAlpha = 1; }
  function burst(x, y, s, n, cols, v, L = .7, r = 9) { if (s < 0 || s > L) return; const q = s / L, e = 1 - (1 - q) ** 3; for (let i = 0; i < n; i++) { const a = h(i + x) * TAU, d = v * (.25 + h(i + 31) * .75) * e; g.globalAlpha = 1 - q * q; dot(g, x + cos(a) * d, y + sin(a) * d + q * q * 40, r * (.4 + h(i + 77)) * (1 - q * .6), cols[i % cols.length]); } g.globalAlpha = 1; }
  function ring(x, y, s, R, L = .45, col = '#fff') { if (s < 0 || s > L) return; const q = s / L; g.globalAlpha = 1 - q; g.strokeStyle = col; g.lineWidth = 26 * (1 - q); g.beginPath(); g.arc(x, y, R * (1 - (1 - q) ** 3), 0, TAU); g.stroke(); g.globalAlpha = 1; }
  function boom(x, y, s, R) { if (s < 0) return; if (s < .3) { g.globalAlpha = 1 - s / .3; dot(g, x, y, R * (.55 + s * 1.8), GOLD); dot(g, x, y, R * (.35 + s * 1.6), '#fff3c9'); g.globalAlpha = 1; } burst(x, y, s, 34, ['#ff7a1a', GOLD, '#ff4d6d', '#fff3c9'], R * 1.7, .9, 17); ring(x, y, s, R * 1.7, .5, GOLD); ring(x, y, s - .07, R * 1.3, .5); }
  function text(s, x, y, z, col, w = z * .2) { g.font = `${z}px "Lilita One",Figtree,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = w; g.strokeStyle = INK; g.strokeText(s, x, y + z * .05); g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y); g.textBaseline = 'alphabetic'; }
  /* comic-book sound word on a jagged star */
  function word(s, x, y, u, z, col = GOLD, rot = -.12, L = .62) { if (u < 0 || u > L) return; const k = back(u / .16); g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k); g.globalAlpha = min(1, (L - u) * 8); g.font = `${z}px "Lilita One"`; const w = g.measureText(s).width * .5 + z * .75, hh = z * 1.15;
    for (const [q, c] of [[1.1, INK], [1, col]]) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, d = q * (i % 2 ? .74 : 1 + h(i + z) * .16); g.lineTo(cos(a) * w * d, sin(a) * hh * d); } g.fill(); } text(s, 0, 0, z, '#fff'); g.restore(); }
  /* headline that slams in */
  function title(s, u, len, y = wideF ? null : top * (A < 1 ? .74 : .64)) { if (u >= 0 && u <= len) late.push(() => { if (y === null) { const L = s.split(' '), k = u < .13 ? lerp(2.2, 1, (u / .13) ** 2) : 1 + .04 * u; let z = 118; g.font = `${z}px "Lilita One"`; z *= min(1, side * .66 / max(...L.map(w => g.measureText(w).width))); g.save(); g.translate(-side * .6, 0); g.rotate(-.05); g.scale(k, k); g.globalAlpha = min(1, u / .1, (len - u) / .08); L.forEach((w, i) => text(w, 0, (i - (L.length - 1) / 2) * z * 1.02, z, i === L.length - 1 ? GOLD : CREAM)); g.restore(); return; }
    let z = 92; g.font = `${z}px "Lilita One"`; z *= min(1, side * 1.62 / g.measureText(s).width); const k = u < .13 ? lerp(2.6, 1, (u / .13) ** 2) : 1 + .05 * u; g.save(); g.translate(0, y + z * .2); g.rotate(-.035); g.scale(k, k); g.globalAlpha = min(1, u / .1, (len - u) / .08); text(s, 0, 0, z, CREAM); g.restore(); }); }
  const pew = (x0, y0, x1, y1, u, L, col) => { if (u < 0 || u > L) return; const q = u / L, x = lerp(x0, x1, q), y = lerp(y0, y1, q), d = hypot(x1 - x0, y1 - y0) || 1, dx = (x1 - x0) / d, dy = (y1 - y0) / d; for (const [w, c] of [[17, INK], [11, col], [4, '#fff']]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x - dx * 24, y - dy * 24); g.stroke(); } };
  function ghost(x, y, u, r) { if (u < 0 || u > 1.3) return; const yy = y - u * 90, xx = x + sin(u * 6) * 14; g.globalAlpha = .85 * min(1, (1.3 - u) * 2); swimmer(g, xx, yy, UP, r * .8, { body: '#fff', acc: '#cfd8ff', dead: 1, ph: t * 6, hat: '' }); g.strokeStyle = GOLD; g.lineWidth = 5; g.beginPath(); g.ellipse(xx, yy - r * 1.35, r * .6, r * .2, 0, 0, TAU); g.stroke(); g.globalAlpha = 1; }
  const pop = (x, y, u, r, acc) => { burst(x, y, u, 20, [acc, CREAM, '#fff'], r * 4.4, .6, r * .26); ring(x, y, u, r * 3, .35); ghost(x, y, u, r); };
  const fly = (x, y, vx, vy, u, r, kind, spin) => { const q = 1 - exp(-u * 3); fig(x + vx * q, y + vy * q + u * u * 60, UP + spin * q, r, kind, { dead: 1, amp: 1.6 }); };
  const bolt = (x1, y1, x2, y2) => { for (const [w, c] of [[17, '#3b6cff'], [7, '#fff']]) { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); for (let i = 1; i < 6; i++) g.lineTo(lerp(x1, x2, i / 6) + sin(i * 9 + floor(t * 24)) * 20, lerp(y1, y2, i / 6) + cos(i * 7 + floor(t * 24)) * 20); g.lineTo(x2, y2); g.stroke(); } };
  const pack = (s, n, seed) => { for (let i = 0; i < n; i++) { const q = i + seed; fig((h(q) * 2 - 1) * min(side, 330) * .9 + sin(s * 2 + i) * 14, (h(q + 50) * 2 - 1) * -top * .95 - s * (h(q + 8) - .4) * 90, UP + sin(s * 3 + i) * .16, 15 + h(q + 3) * 8, CAST[i % 5]); } };
  const kick = (s, at, n) => s < at ? 0 : n * exp(-(s - at) * 6);
  const aura = (x, y, r) => { for (let i = 5; i > 0; i--) { g.globalAlpha = .3 - i * .05; fig(x, y + i * r * .75, UP, r * (1 - i * .05), null, { body: TEAL, lite: 1 }); } g.globalAlpha = 1; };

  /* ---------- the shots: [length, draw(seconds into the shot)] ---------- */
  const SHOTS = [
    [1.6, s => shot({ z: 1.02 + s * .1, sh: s > 1.05 ? (s - 1.05) * 9 : 0 }, () => water(RACES[4].pal, s * -40), () => { // the prize
      g.fillStyle = '#fff3c91c'; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + s * .25; g.beginPath(); g.moveTo(0, -20); g.lineTo(cos(a) * 1200, sin(a) * 1200 - 20); g.lineTo(cos(a + .2) * 1200, sin(a + .2) * 1200 - 20); g.fill(); }
      egg(g, 0, 10, 185, t, s > 1.05 ? 'awake' : 'calm'); title('ONE EGG', s - .25, 1.4); })],

    [1.6, s => shot({ z: 1.05 + s * .05, rot: -.05, sh: 3, full: 1 }, () => tube(RACES[0].pal, s * 500), () => { // the swarm
      streaks(s, 1500); for (let i = 0; i < 95; i++) { const d = (i / 95) ** 2.2, r = 9 + d * 46, x = (h(i) * 2 - 1) * side * (1 + d * .2), y = -top + 130 + r * 5 + h(i + 20) * 900 - (s + .42) * (620 + d * 560); fig(x + sin(s * 5 + i) * r * .5, y, UP + sin(s * 6 + i) * .2, r, CAST[floor(h(i + 90) * 5)], r < 15 ? { lite: 1 } : 0); }
      title('A MILLION RIVALS', s - .2, 1.4, top * .64); })],

    [1.6, s => { // face to face: two panels split on a slant
      const tall = H > W * 1.1, a = back(s / .3), jolt = kick(s, .8, 7);
      shot({ z: 1.02, sh: jolt, full: 1 }, () => { g.fillStyle = INK; g.fillRect(0, 0, W, H); }, () => { for (const k of [-1, 1]) { g.save(); g.translate((tall ? 0 : k) * (1 - a) * 900 + (tall ? k * (1 - a) * 700 : 0), 0); g.beginPath();
        if (tall) { g.moveTo(-900, k * 900); g.lineTo(900, k * 900); g.lineTo(900, k * 7 - 70); g.lineTo(-900, k * 7 + 70 * 1); } else { g.moveTo(k * 900, -900); g.lineTo(k * 900, 900); g.lineTo(k * 7 - 60, 900); g.lineTo(k * 7 + 60, -900); } g.clip();
        g.fillStyle = k < 0 ? '#12848f' : '#c22243'; g.fillRect(-900, -900, 1800, 1800); g.fillStyle = '#ffffff1c'; for (let i = 0; i < 16; i++) g.fillRect(-900 + (i * 130 + s * 1100 * -k) % 1800, (tall ? k * 230 : 0) - 420 + h(i + k) * 840, 200 + h(i) * 200, 9);
        const x = tall ? k * 45 : k * side * .5, y = tall ? k * -top * .47 : 45, r = tall ? 125 : 112; if (k < 0) fig(x, y, -.12, r, null, { ph: t * 14 }); else fig(x, y + 20, PI + .12, r, 'ace', { ph: t * 14 }); g.restore(); }
        title('NO RULES', s - .72, 1, tall ? 0 : -top * .62); }); }],

    [2.4, s => { // blasters
      const hx = q => 105 * sin(q * 3.1 + .4), hy = q => 165 + 18 * sin(q * 5), foes = [[-150, -95, .7, 'gunner', 36], [135, -40, 1.32, 'speeder', 32], [-20, -165, 1.95, 'bruiser', 48]], X = f => f[0] + 22 * sin(s * 4 + f[0]);
      shot({ sh: 1.5 + kick(s, .7, 6) + kick(s, 1.32, 6) + kick(s, 1.95, 13), rot: .03 * sin(s * 2), z: 1.07 + ease(1.8, 2, s) * .06 }, () => tube(RACES[1].pal, s * 620 + 900), () => { streaks(s, 1700, 16, .22); pack(s, 7, 11);
        for (let i = 0; i < 6; i++) { const f = foes[i % 3], q = .1 + i * .36; if (q < f[2]) { const tx = hx(q + .3) + (i % 2 ? 75 : -75); pew(f[0], f[1] + 30, tx, 420, s - q, .5, '#ff5a4f'); } }
        for (let i = 0; i < 20; i++) { const q = .12 + i * .1, f = foes.find(f => q + .18 < f[2] + .02); if (f) pew(hx(q), hy(q) - 45, X(f), f[1] + 20, s - q, .2, TEAL); }
        for (const f of foes) s < f[2] ? fig(X(f), f[1], UP + 2.6 * (f === foes[2] ? 0 : .06), f[4], f[3], { flash: s > f[2] - .4 && floor(s * 12) % 3 === 0 }) : pop(f[0], f[1], s - f[2], f[4], KINDS[f[3]].acc);
        aura(hx(s), hy(s) + 10, 42); fig(hx(s), hy(s), UP + cos(s * 3.1 + .4) * .35, 44); word('POP!', -140, -20, s - .76, 40, '#ff5a7a'); word('SPLAT!', 130, 45, s - 1.38, 38, '#2f9df0', .1); word('BAM!', 95, -85, s - 2.03, 58, '#ff7a1a', .1);
        title("SHOOT 'EM", s - .08, 2.2); }); }],

    [1.6, s => { // a mine for the chasers
      const B = .8, hx = 70 * sin(s * 3 + .5), y = lerp(380, 175, ease(-.1, B, s)), u = s - B;
      shot({ sh: 1.5 + kick(s, B, 20), z: 1.06 + ease(B, B + .1, s) * .05, rot: -.03 }, () => tube(RACES[0].pal, s * 620 + 3000), () => { streaks(s, 1700, 16, .22);
        if (u < 0) { fig(-165, y + 60, UP + .15, 34, 'gunner'); fig(170, y + 40, UP - .15, 32, 'speeder'); fig(0, y, UP + sin(s * 9) * .1, 64, 'bruiser'); } else { fly(-165, 225, -190, -40, u, 34, 'gunner', -5); fly(170, 215, 190, -90, u, 32, 'speeder', 6); fly(0, 170, 40, 150, u, 64, 'bruiser', 4); }
        aura(hx, -100, 42); fig(hx, -110 - max(0, u) * 60, UP, 46);
        if (s > .22 && u < 0) { const q = (s - .22) / (B - .22); g.save(); g.translate(70 * sin(1.2) * (1 - q), lerp(-60, 95, q)); g.rotate(s * 4); g.scale(1.9, 1.9); icon(g, 'mine'); g.restore(); if (floor(s * 9) % 2) dot(g, 70 * sin(1.2) * (1 - q), lerp(-60, 95, q), 9, '#ffd0c8'); }
        boom(0, 110, u, 170); word('BOOM!', 105, 15, u - .16, 62, '#ff3b30', .1); title("TRAP 'EM", s - .08, 1.45); }); }],

    [1.6, s => { // lightning
      const P = [[-165, -30, 'grunt'], [-105, -165, 'trapper'], [70, -175, 'speeder'], [175, -45, 'gunner'], [120, 130, 'bruiser']], on = i => .38 + i * .07, off = i => 1.06 + i * .07;
      shot({ sh: s > .38 && s < 1.1 ? 4 : kick(s, 1.06, 9) + 1, z: 1.06 }, () => tube(RACES[3].pal, s * 620 + 5200), () => { veil('#071a5c', .5 * ease(.32, .42, s) * (1 - ease(1.2, 1.45, s))); streaks(s, 1700, 16, .22);
        for (let i = 0; i < 5; i++) if (s > on(i) && s < off(i)) { const a = i ? P[i - 1] : [-10, 95], b = P[i]; bolt(a[0], a[1] + 15, b[0], b[1] + 15); }
        P.forEach((p, i) => { const r = p[2] === 'bruiser' ? 46 : 36, z = s > on(i); s < off(i) ? fig(p[0] + (z ? sin(t * 90 + i) * 4 : 0), p[1] + 15, UP, r, p[2], { dead: z, amp: z ? .3 : 1 }) : pop(p[0], p[1] + 15, s - off(i), r, KINDS[p[2]].acc); });
        fig(-10, 140, UP, 50); if (s < .42) { g.save(); g.translate(-10, 45 - s * 30); const k = back(s / .15) * 2; g.scale(k, k); icon(g, 'chain'); g.restore(); } word('ZZZAP!', -5, -50, s - .52, 48, '#3b6cff'); title("ZAP 'EM", s - .08, 1.45); }); }],

    [2.4, s => { // the fake egg
      const B = 1.5, u = s - B, ey = -15;
      shot({ sh: kick(s, B, 24), z: 1.04 + ease(0, B, s) * .1, rot: .02 }, () => tube(RACES[4].pal, s * 90 + 7000), () => {
        if (u < 0) { const k = 1 + (s > .9 ? .05 * sin(s * s * 26) : 0); g.save(); g.translate(0, ey); g.scale(k, k); g.strokeStyle = INK; g.lineWidth = 8; g.beginPath(); g.moveTo(40, -88); g.quadraticCurveTo(62, -128, 92, -112); g.stroke(); egg(g, 0, 0, 92, t, 'awake'); dot(g, 94, -113, 13 + 4 * sin(s * 30), '#ff3b30'); dot(g, 94, -113, 6, GOLD); g.restore(); }
        for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .5 + s * .35, d = lerp(400, 158, ease(-.2, .8, s + h(i) * .15)), x = cos(a) * d, y = ey + sin(a) * d, r = 33 + i % 2 * 9; if (u < 0) { fig(x, y, atan2(ey - y, -x), r, CAST[i % 5], { love: s > .35, amp: .7 }); const q = (s * 1.3 + h(i)) % 1; if (s > .4) { g.globalAlpha = 1 - q; heart(g, x + sin(q * 6 + i) * 12, y - r * 1.5 - q * 55, 13); g.globalAlpha = 1; } } else fly(x, y, cos(a) * 260, sin(a) * 260, u, r, CAST[i % 5], i % 2 ? 6 : -6); }
        boom(0, ey, u, 260); word('KABOOM!', 0, ey, u - .22, 78, '#ff3b30', -.12, .66); title("FOOL 'EM", s - .08, 2.2); }); }],

    [3.2, s => { // the last stretch: rammed, ram back, hook, dive
      const slow = ease(1.75, 1.95, s) * (1 - ease(2.5, 2.6, s)), run = s < 1.75 ? s : s < 2.55 ? 1.75 + (s - 1.75) * .3 : 1.99 + (s - 2.55) * 1.6, H1 = .5, H2 = 1.0, HK = 1.38;
      const hx = -75 - 95 * kick(s, H1, 1) * ease(H1, H1 + .08, s) + 45 * exp(-(((s - H2) * 9) ** 2)) + 75 * ease(1.5, 2, s), kx = 75 - 45 * exp(-(((s - H1) * 9) ** 2)) + 100 * kick(s, H2, 1) * ease(H2, H2 + .08, s), far = -40;
      const ey = lerp(top - 420, top * .36 - 60, ease(1.1, 2.75, s)), er = 215, hit = 2.82, hy = lerp(100, 120, ease(1.6, 2.4, s)) + (s > 2.5 ? lerp(0, ey + er * 1.02 - 120, ((s - 2.5) / (hit - 2.5)) ** 2) : 0);
      shot({ sh: 2 * (1 - slow) + kick(s, H1, 12) + kick(s, H2, 12) + kick(s, HK + .15, 8) + kick(s, hit, 26), z: 1.05 + slow * .1, rot: .05 * sin(s * 2.2) * (1 - ease(1.6, 1.9, s)) }, () => tube(RACES[4].pal, run * 900 + 9000), () => {
        g.globalAlpha = .5 * ease(1, 2.4, s); const l = g.createRadialGradient(0, ey, er * .6, 0, ey, er * 3); l.addColorStop(0, '#fff3c9'); l.addColorStop(1, '#fff3c900'); g.fillStyle = l; g.fillRect(-1500, -1500, 3000, 3000); g.globalAlpha = 1; streaks(run, 2300, 30, .4);
        egg(g, 0, ey, er, t, 'awake'); if (s < HK + .15) { fig(kx, far + sin(s * 7) * 12, UP - .12, 56, 'ace'); } else { const u = s - HK - .15; fly(kx, far, 60, 620, u, 56, 'ace', 7); }
        if (s > HK && s < HK + .42) { const q = min(1, (s - HK) / .12), u = max(0, s - HK - .15), kk = 1 - exp(-u * 3); g.strokeStyle = INK; for (const [w, c] of [[13, INK], [7, CREAM]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(hx, hy); g.lineTo(lerp(hx, kx + 60 * kk, q), lerp(hy, far + 620 * kk, q)); g.stroke(); } }
        aura(hx, hy + 14, 52); fig(hx, hy, UP + (s < 1.5 ? .12 : 0), 56, null, { flash: s > H1 && s < H1 + .08 });
        for (const q of [H1, H2]) { burst((hx + kx) / 2, far + 60, s - q, 16, ['#fff', GOLD], 170, .4, 10); ring((hx + kx) / 2, far + 60, s - q, 120, .3); } word('OOF!', -95, -65, s - H1 - .04, 42, '#ff5a7a', -.12, .42); word('WHAM!', 80, -165, s - H2 - .04, 56, '#ff3b30', .1, .42); word('YOINK!', -110, 5, s - HK - .16, 52, '#7a4df0');
        title('GET THERE FIRST', s - 1.72, 1.02, wideF ? null : -top * (A < 1 ? .72 : .6)); if (s > hit) { burst(0, ey + er, s - hit, 40, [GOLD, '#fff', TEAL, '#ff8ad4'], 420, .6, 16); veil('#fff8e6', (s - hit) / .3); } }); }]
  ];

  function ident(s) { // s: seconds since the page opened
    const T0 = T; T = s; water(RACES[0].pal, s * -60); T = T0; const k = back((s - .1) / .35); g.save(); g.translate(W / 2, H / 2); g.scale(Z, Z); g.globalAlpha = min(1, (LOGO - s) / .2);
    if (s > .1) { g.save(); g.translate(0, -62); g.scale(k * (1 + s * .02), k * (1 + s * .02)); g.rotate((1 - min(1, k)) * -.5); dot(g, 0, 7, 143, INK); dot(g, 0, 0, 143, INK); if (studio.naturalWidth) g.drawImage(studio, -136, -136, 272, 272); g.restore(); }
    g.textAlign = 'center'; g.textBaseline = 'alphabetic'; 'Triple M'.split(' ').forEach((w, i) => { const q = back((s - .55 - i * .16) / .2); if (s < .55 + i * .16) return; g.save(); g.translate(i ? 92 : -36, 158); g.scale(q, q); text(w, 0, -20, 68, i ? TEAL : CREAM); g.restore(); });
    if (s > .87) { g.globalAlpha *= min(1, (s - .87) / .2); [...'STUDIOS'].forEach((c, i) => text(c, (i - 3) * 31, 200, 26, CREAM, 7)); }
    g.restore(); g.globalAlpha = 1; if (s > LOGO - .2) { g.globalAlpha = (s - LOGO + .2) / .2; g.fillStyle = RACES[4].pal[0]; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
  }
  /* end card for the adverts; in the game the real title screen takes over here */
  function card(s) {
    const keep = T; T = 3 + s; drawTitle(); T = keep; g.setTransform(dpr, 0, 0, dpr, 0, 0); const land = W > H * 1.2, sq = !land && H < W * 1.3;
    const u = land ? H / 620 : W / 540, x = land ? W * .235 : W / 2, y = land ? H * .4 : sq ? H * .585 : H * .645; if (sq) { const k = g.createLinearGradient(0, H * .45, 0, H * .72); k.addColorStop(0, '#4a0a2500'); k.addColorStop(1, '#4a0a25'); g.fillStyle = k; g.fillRect(0, H * .45, W, H * .55); }
    g.save(); g.translate(x, y); g.scale(u, u); const line = (str, yy, z, at, col) => { const k = back((s - at) / .25); if (s < at) return; g.save(); g.translate(0, yy); g.scale(k, k); text(str, 0, 0, z, col); g.restore(); };
    line('Fertiz', sq ? -14 : 10, sq ? 112 : 158, .2, CREAM);
    line('Swim hard. Fight dirty.', sq ? 62 : 126, 31, .7, '#fff'); const bs = back((s - 1.1) / .25) * (1 + .03 * sin(max(0, s - 1.4) * 7)); if (s > 1.1) { g.translate(0, sq ? 122 : 200); g.scale(bs, bs); g.fillStyle = INK; g.beginPath(); g.roundRect(-112, -32, 224, 74, 22); g.fill(); g.fillStyle = TEAL; g.beginPath(); g.roundRect(-112, -36, 224, 70, 22); g.fill(); g.font = '37px "Lilita One"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#06343a'; g.fillText('Play now', 0, 1); g.textBaseline = 'alphabetic'; g.scale(1 / bs, 1 / bs); }
    if (s > 1.45) { g.globalAlpha = min(1, (s - 1.45) / .25); g.font = '800 19px Figtree,sans-serif'; g.textAlign = 'left'; const m = 'A Triple M Studios game', w = g.measureText(m).width + 50, y0 = sq ? 66 : 78; if (studio.naturalWidth) g.drawImage(studio, -w / 2, y0 - 20, 40, 40); g.fillStyle = '#fff'; g.fillText(m, -w / 2 + 50, y0 + 7); g.globalAlpha = 1; }
    g.restore(); g.save(); g.translate(land ? W * .93 : W * .6, land ? H * .3 : H * .1); g.scale(u, u); for (let i = 0; i < 26; i++) { const a = h(i) * TAU, q = clamp(s / (1.2 + h(i + 4)), 0, 1), d = 140 + 420 * (1 - (1 - q) ** 2) * (.4 + h(i + 9)); g.globalAlpha = 1 - q; heart(g, cos(a) * d, sin(a) * d + q * 90, 13 + h(i + 2) * 12); } g.restore(); g.globalAlpha = 1;
    veil('#fff8e6', 1 - s / .45);
  }
  function draw(at) {
    t = at; T = at; const oS = S, oG = G; G = { L: 1e6, a: .6, b: 1.9, gates: [] }; Z = min(W / 540, H / 620); top = -H / 2 / Z; side = W / 2 / Z; wideF = W > H * 1.3; A = wideF ? .9 : H < W * 1.35 ? .8 : 1; ax = wideF ? side * .22 : 0; ay = wideF ? 0 : A < 1 ? 48 : 0; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (at < 0) ident(at + LOGO); else if (at >= END) card(at - END); else { let s = at; for (const [L, f] of SHOTS) { if (s < L) { f(s); break; } s -= L; } } S = oS; G = oG; g.globalAlpha = 1;
  }

  /* ---------- soundtrack: every note and noise with its time ---------- */
  function score(from, end) {
    const real = master, bus = AC.createGain(), zip = AC.createDynamicsCompressor(); bus.gain.value = 1.15; bus.connect(zip).connect(real); master = bus;
    const at = (c, f) => { if (c >= from) f(c - from); }, n = (c, ...a) => at(c, q => tone(...a, q)), z = (c, ...a) => at(c, q => hiss(...a, q)), hz = k => 110 * 2 ** (k / 12);
    const rise = (c, L, f0, f1, v) => at(c, q => { const o = AC.createOscillator(), k = AC.createGain(), w = AC.currentTime + q; o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, w); o.frequency.exponentialRampToValueAtTime(f1, w + L); k.gain.setValueAtTime(.001, w); k.gain.exponentialRampToValueAtTime(v, w + L); k.gain.linearRampToValueAtTime(0, w + L + .02); o.connect(k).connect(bus); o.start(w); o.stop(w + L + .03); });
    const thump = (c, v = .5) => n(c, 130, 38, .16, 'sine', v), clap = c => { z(c, .13, 1900, .32); n(c, 220, 130, .08, 'triangle', .14); }, slam = c => { n(c, 110, 28, .6, 'sine', .6); z(c, .45, 260, .5); z(c, .3, 5200, .12); };
    const popS = c => { n(c, 300, 950, .1, 'sine', .4); z(c, .18, 1400, .4); }, boomS = c => { n(c, 150, 28, .7, 'sine', .8); z(c, .5, 420, .8); z(c + .04, .45, 1500, .35); }, pewS = c => n(c, 820, 260, .08, 'triangle', .13);
    // three notes for Triple M, only when the logo is shown
    [[-2.1, 12], [-1.65, 16], [-1.49, 19], [-1.33, 24]].forEach(([c, k]) => { n(c, hz(k + 12), hz(k + 12), .5, 'triangle', .22); n(c, hz(k), hz(k), .6, 'sine', .16); });
    // quiet opening, heartbeat, the rumble of the swarm
    for (const c of [0, .2, .8, 1]) thump(c, .45); for (const k of [0, 7, 12]) n(0, hz(k), hz(k), 1.5, 'triangle', .1); [24, 31, 36].forEach((k, i) => n(.25 + i * .06, hz(k), hz(k), .8, 'sine', .12)); slam(.38); rise(.9, .7, 50, 220, .12);
    slam(1.93); for (let i = 0; i < 16; i++) { thump(1.6 + i * .1, .28 + i * .012); z(1.6 + i * .1, .06, 1500 + i * 120, .05 + i * .015); } rise(1.6, 1.55, 80, 660, .12);
    for (const c of [3.2, 3.6]) { slam(c); for (const k of [0, 12, 15]) n(c, hz(k), hz(k), .3, 'sawtooth', .07); } slam(4.05); for (const k of [0, 7, 12, 19]) n(4.05, hz(k), hz(k), .55, 'sawtooth', .07); for (let i = 0; i < 4; i++) clap(4.4 + i * .1);
    // the fight: 150 beats a minute, sixteenths of 0.1 s
    for (let i = 0; i < 96; i++) { const c = 4.8 + i * .1; if (c > 14.5) break; const hot = c >= 12.8, b = hz(BASS[floor(i / 2) % 16]); if (i % 2 === 0 || hot) n(c, b, b, .1, 'sawtooth', .075); if (i % 2 === 0) n(c, b, b, .15, 'triangle', .22); if (i % 4 === 0) thump(c); if (hot && i % 4 === 2) thump(c, .3); if (i % 8 === 4) clap(c); z(c, .03, 7500, i % 2 ? .05 : .09);
      const k = TUNE[floor(i / 2) % 16]; if (i % 2 === 0 && k != null) { const f = hz(k + 12 + (hot ? 12 : 0)); n(c, f, f, .16, 'square', .045); n(c, f * 1.5, f * 1.5, .12, 'square', .018); } }
    for (let i = 0; i < 19; i++) pewS(4.92 + i * .1); for (const c of [5.5, 6.12]) popS(c); popS(6.75); boomS(6.75);
    for (const c of [7.45, 7.6, 7.75, 7.9]) n(c, 1100, 1100, .05, 'square', .06); boomS(8);
    z(8.8, .2, 900, .2); for (let i = 0; i < 6; i++) { n(9.18 + i * .1, 1700 - i * 90, 180, .2, 'sawtooth', .1); z(9.18 + i * .1, .14, 4200, .25); } for (let i = 0; i < 5; i++) popS(9.86 + i * .07);
    [0, 4, 7, 12].forEach((k, i) => n(10.7 + i * .09, hz(k + 24), hz(k + 24), .3, 'sine', .14)); for (const c of [11.2, 11.4, 11.55, 11.67, 11.77, 11.85]) n(c, 1300, 1300, .05, 'square', .08); boomS(11.9); boomS(11.98);
    slam(13.3); slam(13.8); n(14.18, 300, 1500, .16, 'triangle', .25); n(14.34, 1500, 160, .5, 'sawtooth', .13); z(14.34, .4, 900, .35);
    // slow motion, then the dive
    for (const c of [14.6, 14.8, 15.1, 15.28]) thump(c, .6); rise(14.6, 1, 110, 1320, .13); z(15.3, .3, 1100, .4); slam(15.62); boomS(15.62);
    if (end) { [12, 16, 19, 24, 19, 24, 28].forEach((k, i) => { n(16 + i * .13, hz(k + 12), hz(k + 12), .4, 'triangle', .24); }); for (const k of [0, 12, 16, 19, 24]) n(17, hz(k), hz(k), 1.7, 'triangle', .13); for (const c of [16.2, 16.32, 16.7]) popS(c); popS(17.1); for (let i = 0; i < 12; i++) if (i % 2 === 0) thump(17.6 + i * .1, .25); n(18.8, hz(24), hz(24), 1, 'triangle', .2); n(18.8, hz(12), hz(12), 1, 'triangle', .2); }
    else [12, 16, 19, 24].forEach((k, i) => n(16 + i * .13, hz(k + 12), hz(k + 12), .4, 'triangle', .2));
    master = real; return bus;
  }

  /* ---------- playing it when the game opens ---------- */
  let start = 0, bus = null, clip = false; const box = $('intro'), vid = $('studio'); // clip: the studio's own logo video is on screen
  const now = () => (performance.now() - start) / 1000;
  async function play() {
    show('intro'); box.hidden = false; $('isnd').hidden = true; start = 0; audio(); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#100208'; g.fillRect(0, 0, W, H);
    try { await Promise.race([Promise.all([document.fonts.load('40px "Lilita One"'), document.fonts.load('800 20px Figtree'), studio.decode()]), new Promise(r => setTimeout(r, 1500))]); } catch (e) {}
    if (state !== 'intro') return; const shown = await logo(); if (state === 'intro') start = performance.now() + (shown ? 0 : LOGO * 1000);
  }
  /* The studio's logo video. Resolves true once it has played, or false if this device cannot play it: then ident() is drawn instead. */
  function logo() {
    return new Promise(done => {
      const end = ok => { clearInterval(watch); vid.onended = vid.onerror = null; vid.pause(); vid.hidden = true; clip = false; done(ok); }; let seen = -1, still = 0;
      const watch = setInterval(() => { if (state !== 'intro') return end(true); if (vid.currentTime !== seen) { seen = vid.currentTime; still = 0; } else if (++still > 7) end(seen > 1); }, 200); // stuck for a second and a half
      vid.onended = () => end(true); vid.lastElementChild.onerror = vid.onerror = () => end(false);
      vid.preload = 'auto'; vid.muted = !!save.mute; if (vid.error || vid.networkState === 3) return end(false); if (vid.currentTime) vid.currentTime = 0; vid.hidden = false; clip = true;
      vid.play().catch(e => { if (e.name === 'NotAllowedError') { vid.muted = true; vid.play().catch(() => end(false)); } }); // no sound before a tap: play it silently
    });
  }
  function frame() {
    vid.classList.toggle('on', clip && vid.currentTime > 0); // some phones put a play icon on a video that has not started yet
    if (clip) $('isnd').hidden = !vid.muted || !!save.mute || !vid.currentTime; if (!start) return; const s = now(); if (s >= END) { show('title'); G = null; whiteOut = 1; return; }
    if (!bus && AC && AC.state === 'running' && !save.mute) bus = score(s, false);
    $('isnd').hidden = !!bus || save.mute || !AC || s < .3 - LOGO; draw(s); // browsers allow sound only after a tap
  }
  function stop(cut) { box.hidden = true; if (bus && cut) { bus.gain.setTargetAtTime(0, AC.currentTime, .04); } bus = null; }
  const skip = () => { if (state === 'intro') { stop(true); show('title'); } };
  box.onclick = skip; $('isnd').onclick = e => { e.stopPropagation(); audio(); vid.muted = false; $('isnd').blur(); }; $('film').onclick = play;
  addEventListener('keydown', e => { if (state === 'intro' && !e.repeat && ['Escape', 'Enter', ' '].includes(e.key) && document.activeElement !== $('isnd')) { e.preventDefault(); skip(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) skip(); });
  /* for video/render.js: a still at any time, and the soundtrack rendered into an offline audio context */
  const still = at => { if (state !== 'film') { show('film'); size(); } draw(at); return cv; };
  function record(ctx) { AC = ctx; save.mute = false; const r = seeded(7); noiseBuf = AC.createBuffer(1, AC.sampleRate / 2, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1; master = AC.createGain(); master.gain.value = .8; master.connect(AC.destination); score(0, true); }
  return { FULL, play, frame, stop, skip, still, record };
})();

/* ---------- loop ---------- */
let last = 0, acc = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = min(.05, (now - last) / 1000 || 0); last = now;
  if (NET) netTick(now);
  const live = () => state === 'race' || (state === 'pause' && G.net);
  if (live()) { acc += dt; while (acc >= 1 / 60 && live()) { (G.guest ? guestStep : step)(1 / 60); acc -= 1 / 60; } music(); if (live()) { drawRace(); hud(); } }
  else if (state === 'title') { if (!calm) T += dt; drawTitle(); if (whiteOut > 0) { g.globalAlpha = whiteOut; g.fillStyle = '#fff8e6'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; whiteOut -= dt * 2; } }
  else if (state === 'intro') INTRO.frame();
}
if (!calm) INTRO.play(); // people who ask for less motion can still choose it under How to play
requestAnimationFrame(frame);
/* small hook for automated play-testing */
window.oneInAMillion = { get G() { return G; }, get state() { return state; }, save, begin, step, select: i => { sel = i; }, get NET() { return NET; }, LEVELS, standings, film: INTRO };
}
