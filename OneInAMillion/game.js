'use strict';
{
/* ---------- data ---------- */
const $ = id => document.getElementById(id), TAU = Math.PI * 2;
const { sin, cos, abs, min, max, hypot, atan2, floor, random, PI, exp } = Math;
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
const COST = [60, 120, 200, 320];
const KINDS = {
  grunt:    { r: 17, hp: 40,  sp: 1,    body: '#ffe3cf', acc: '#ff8a5c', hat: '' },
  speeder:  { r: 15, hp: 32,  sp: 1.05, body: '#d9f0ff', acc: '#2f7df0', hat: 'goggles' },
  gunner:   { r: 18, hp: 52,  sp: .985, body: '#ffd9e0', acc: '#e0304a', hat: 'patch' },
  bruiser:  { r: 25, hp: 105, sp: .97,  body: '#ffd9a0', acc: '#7c5a3c', hat: 'helmet' },
  trapper:  { r: 18, hp: 50,  sp: .99,  body: '#dcf3c4', acc: '#38432b', hat: 'bowler' },
  ace:      { r: 24, hp: 170, sp: 1.035, body: '#fff0b0', acc: '#ffb800', hat: 'crown' }
};
const NAMES = ['Gary', 'Tadpole Tony', 'Gene', 'Chromo Sam', 'Wrigley', 'Squirmin Herman', 'Helix', 'Motile Mo', 'Doug', 'Lord Nucleus', 'Micro Mike', 'Finley', 'Wiggbert', 'Zyggy', 'Bob', 'Dash Gordon', 'Slippy Pete', 'Noodle', 'Colin', 'Big Phil', 'Swish', 'Tailgate Ted', 'Nigel', 'Splashley'];

/* ---------- save ---------- */
const KEY = 'one-in-a-million';
let save = { dna: 0, up: { tail: 0, skin: 0, mito: 0, enz: 0 }, open: 1, kit: 'seeker', best: {}, mute: false };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) save = { ...save, ...s, up: { ...save.up, ...s.up } }; } catch (e) {}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
const unlocked = n => RACES.slice(0, n).flatMap(r => r.items);

/* ---------- sound ---------- */
let AC, master, noiseBuf, beat = 0, nextBeat = 0;
function audio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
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
  cv.width = W * dpr; cv.height = H * dpr; S = max(.45, min(W / 660, H / 860));
}
addEventListener('resize', size); size();

/* ---------- world ---------- */
let state = 'title', G = null, T = 0, sel = min(save.open, 5) - 1;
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
function newRace(i) {
  const R = RACES[i];
  G = { i, R, L: R.L, a: rnd(0, 6), b: rnd(0, 6), gates: [], hz: [], caps: [], traps: [], shots: [], parts: [], txt: [], bolts: [], acts: [], t: -3.2, kills: 0, dna: 0, over: 0, first: 0, warn: 0, feed: [] };
  const P = n => { n = Math.round(n * 1.3); const o = []; for (let j = 0; j < n; j++) o.push(1300 + (R.L - 3000) * (j + rnd(.15, .85)) / n); return o; };
  for (const p of P(R.hz.gate || 0)) G.gates.push({ p, ph: rnd(0, 6), gap: 150 });
  for (const t of ['rbc', 'mucus', 'poly', 'acid', 'wbc', 'stream']) for (const p of P(R.hz[t] || 0)) {
    const r = { rbc: 30, mucus: rnd(60, 90), poly: rnd(48, 80), acid: rnd(55, 85), wbc: 40, stream: 60 }[t];
    if (t !== 'stream' && G.gates.some(v => abs(v.p - p) < 200)) continue;
    const n = t === 'rbc' ? 3 : 1;
    for (let j = 0; j < n; j++) { const q = p + j * rnd(-60, 60), x = mid(q) + rnd(-.72, .72) * (wide(q) - r * .6); if (t !== 'stream' && t !== 'rbc' && G.hz.some(h => h.t !== 'rbc' && h.t !== 'stream' && hypot(h.x - x, h.p - q) < h.r + r + 90)) continue; G.hz.push({ t, x, p: q, hx: x, hp0: q, vx: 0, vy: 0, r, hp: 90, ph: rnd(0, 6) }); }
  }
  for (let p = 800; p < R.L - 500; p += rnd(560, 760)) { const n = random() < .4 ? 3 : 2, c = mid(p), h = wide(p); for (let j = 0; j < n; j++) { const q = { x: c + ((j + .5) / n - .5) * h * 1.4, p: p + rnd(-20, 20), ph: rnd(0, 6), off: 0 }; if (!G.hz.some(z => (z.t === 'poly' || z.t === 'acid') && hypot(z.x - q.x, z.p - q.p) < z.r + 40)) G.caps.push(q); } }
  const names = [...NAMES].sort(() => random() - .5), kinds = ['grunt', 'speeder', 'grunt', 'gunner', 'bruiser', 'grunt', 'trapper', 'speeder', 'gunner'];
  for (let j = 0; j < R.riv; j++) {
    const k = j ? kinds[(j - 1) % kinds.length] : 'ace', a = actor(k, 0, 0, { name: j ? names[j] : R.ace, skill: rnd(.955, 1.02) });
    a.hp = a.max = a.max * (1 + i * .24); G.acts.push(a);
  }
  const u = save.up, me = actor('grunt', 0, 60, { name: 'You', me: true, r: 19, body: '#fffaf0', acc: TEAL, hat: 'band', hp: 100 + u.skin * 25, skill: 1, en: 1, lives: 2, slots: [save.kit], cd: 0 });
  me.max = me.hp; G.me = me; G.acts.push(me);
  G.acts.forEach((a, j) => { if (!a.me) { a.p = 30 + floor(j / 5) * 62 + rnd(0, 20); a.x = ((j % 5) - 2) * 95 + rnd(-15, 15); } });
  me.x = 0; me.p = 230; // front of the grid
  // part of the field gets a head start, so there is always someone to hunt
  G.acts.forEach((a, j) => { if (!a.me && (j === 0 || j > 8)) { a.p = j === 0 ? 1500 : 500 + (j - 9) * 190; a.x = mid(a.p) + a.lane * 170; } });
  G.egg = { x: mid(R.L), p: R.L, r: 330 };
  cam.x = 0; cam.y = 0; G.rank = R.riv + 1; slotsDirty = true;
}

/* ---------- effects ---------- */
const burst = (x, p, n, col, v = 200, r = 6) => { for (let i = 0; i < n && G.parts.length < 420; i++) { const a = rnd(0, TAU), s = rnd(.2, 1) * v; G.parts.push({ x, p, vx: cos(a) * s, vy: sin(a) * s, r: rnd(.4, 1) * r, col, t: 0, L: rnd(.35, .8) }); } };
const say = (x, p, s, col = CREAM, z = 22) => G.txt.push({ x, p, s, col, z, t: 0 });
const shake = n => { if (!calm) cam.sh = min(16, cam.sh + n); };
const near = (x, p) => abs(p - G.me.p) < 1000;
const snd = (n, x, p) => { if (near(x, p)) sfx[n](); };
function feed(s) { G.feed.unshift({ s, t: 4 }); G.feed.length = min(G.feed.length, 4); }

/* ---------- combat ---------- */
function hurt(a, n, from, kx = 0, ky = 0) {
  if (!a.alive || a.inv > 0 || G.over) return;
  if (a.shield > 0) { a.shield -= n * .02; burst(a.x, a.p, 3, TEAL, 120, 4); return; }
  if (from && !from.me) n *= a.me ? G.R.dm : .22;
  a.hp -= n; a.flash = .12; a.vx += kx; a.vy += ky; a.dig = max(0, a.dig - n * .008);
  if (n >= 14 && a.on) { a.vy -= 330; a.vx += rnd(-200, 200); a.stun = max(a.stun, .5); }
  if (a.me) { if (n > 2) { shake(4); sfx.hurt(); } } else if (from && from.me) a.grudge = 4;
  if (a.hp <= 0) kill(a, from);
}
function kill(a, from) {
  a.alive = false; a.on = false; a.dig = 0; a.ghost = 1.6; a.gx = a.x; a.gp = a.p;
  burst(a.x, a.p, 22, a.body, 320, 9); burst(a.x, a.p, 10, a.acc, 260, 6); snd('pop', a.x, a.p);
  if (a.me) {
    shake(12); a.back = 2; a.lives--;
    feed(from && from.name ? `${from.name} popped you` : 'You got popped');
    if (a.lives < 0) finish(null);
  } else if (from && from.me) {
    const v = a.k === 'ace' ? 40 : a.k === 'bruiser' ? 14 : 9; G.kills++; G.dna += v;
    say(a.x, a.p, `+${v} DNA`, GOLD); shake(5); feed(`You popped ${a.name}`);
    G.me.hp = min(G.me.max, G.me.hp + 6);
  } else feed(from && from.name ? `${from.name} popped ${a.name}` : `${a.name} got popped`);
  if (!a.me && !G.acts.some(b => b.alive && !b.me)) { G.dna += 50; banner('Last one swimming! +50 DNA', 3); }
}
function blast(x, p, R, dmg, from) {
  snd('boom', x, p); if (near(x, p)) shake(6);
  burst(x, p, 18, '#ffb347', 380, 12); burst(x, p, 10, CREAM, 260, 8);
  G.parts.push({ x, p, vx: 0, vy: 0, r: R, ring: 1, col: CREAM, t: 0, L: .35 });
  for (const a of G.acts) { if (a === from) continue; const d = hypot(a.x - x, a.p - p); if (d < R + a.r) { const f = 1 - .5 * d / (R + a.r); hurt(a, dmg * f, from, (a.x - x) / (d || 1) * 320 * f, (a.p - p) / (d || 1) * 320 * f); } }
  for (const h of G.hz) if (h.t === 'wbc' && hypot(h.x - x, h.p - p) < R + h.r) h.hp -= dmg;
}
function target(o, range, back = 260) {
  let b = null, bs = 1e9;
  for (const a of G.acts) { if (a === o || !a.alive || a.inv > 0) continue; const d = hypot(a.x - o.x, a.p - o.p); if (d > range) continue;
    let s = d + (a.p < o.p - 20 ? back : 0) - (a.on ? 300 + a.dig * 400 : 0); if (!o.me && a.me) s -= o.grudge > 0 ? 160 : 0; if (s < bs) { bs = s; b = a; } }
  if (o.me) for (const h of G.hz) if (h.t === 'wbc') { const d = hypot(h.x - o.x, h.p - o.p); if (d < min(range, 300) && d + 40 < bs) { bs = d + 40; b = h; } }
  return b;
}
function shoot(o, t, dmg, v = 720) {
  const lead = hypot(t.x - o.x, t.p - o.p) / v, dx = t.x + t.vx * lead - o.x, dy = t.p + t.vy * lead - o.p, d = hypot(dx, dy) || 1;
  G.shots.push({ x: o.x + dx / d * o.r, p: o.p + dy / d * o.r, vx: dx / d * v, vy: dy / d * v, o, dmg, t: .75, r: 6, col: o.me ? TEAL : o.acc }); snd('shot', o.x, o.p);
}
function useItem(o, k) {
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
      if (!b) break; G.bolts.push({ a: { x: from.x, p: from.p }, b: { x: b.x, p: b.p }, t: .3 }); hurt(b, 34, o); b.stun = max(b.stun, 1.1); hit.push(b); from = b; }
  }
  if (k === 'hook') {
    const b = target(o, 700, 2000);
    if (b && b.alive) { G.bolts.push({ a: o, b, t: .35, rope: 1 }); hurt(b, 22, o); b.vy -= 620; b.stun = max(b.stun, .8); b.on = false; }
    o.vy += 520; o.turbo = max(o.turbo, .5); snd('dash', o.x, o.p);
  }
  if (k === 'whistle') { G.hz.push({ t: 'wbc', x: o.x, p: o.p - 60, hx: o.x, hp0: o.p, vx: 0, vy: 0, r: 40, hp: 160, ph: 0, o, L: 10 }); snd('whistle', o.x, o.p); }
}
function finish(w) {
  if (G.over) return; G.win = !!(w && w.me); G.winner = w; G.over = .001;
  if (G.win) { burst(w.x, w.p, 90, GOLD, 600, 12); burst(w.x, w.p, 60, TEAL, 500, 10); sfx.win(); banner("You're in!", 3); }
  else { sfx.lose(); banner(w ? `${w.name} got there first` : 'Out of spares', 3); }
}
let banT = 0;
function banner(s, t = 1.6) { $('msg').textContent = s; banT = t; }

/* ---------- input ---------- */
const keys = {}, joy = { id: null, x: 0, y: 0, dx: 0, dy: 0 };
let touch = false, dashHeld = false, slotsDirty = true;
function useSlot(i) { if (state !== 'race' || G.t < 0 || G.over || !G.me.alive || !G.me.slots[i]) return; const k = G.me.slots.splice(i, 1)[0]; slotsDirty = true; useItem(G.me, k); }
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
addEventListener('blur', () => { if (state === 'race' && !G.over) pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'race' && !G.over) pause(); });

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
  if (a.k === 'bruiser' && G.me.alive) { const x = G.me.x - a.x, y = G.me.p - a.p; if (hypot(x, y) < 190 && !a.on) { dx += x / 190 * 1.2; dy += y / 190 * .5; } }
  const m = hypot(dx, dy) || 1; return [dx / m, dy / m];
}
function step(dt) {
  T += dt; G.t += dt; const me = G.me, run = G.t >= 0;
  if (!run) { const n = Math.ceil(-G.t); if (n !== G.cnt && n <= 3) { G.cnt = n; banner(String(n), 1.1); sfx.tick(); } }
  else if (G.cnt) { G.cnt = 0; banner('Swim!', 1); sfx.go(); }
  if (G.over) { G.over += dt; if (G.over > 2.6) return result(); }
  for (const v of G.gates) { v.gap = 38 + 150 * (.5 + .5 * sin(G.t * 1.25 + v.ph)); }

  const lead = G.acts.reduce((m, a) => a.alive && a.p > m ? a.p : m, -1e9);
  for (const a of G.acts) {
    for (const k of ['slow', 'stun', 'shield', 'turbo', 'inv', 'flash', 'love', 'grudge']) if (a[k] > 0) a[k] -= dt;
    if (a.ghost > 0) a.ghost -= dt;
    if (!a.alive) {
      if (a.me && !G.over && (a.back -= dt) <= 0 && a.lives >= 0) { a.alive = true; a.hp = a.max; a.inv = 2.2; a.en = 1; a.p = min(a.p, G.L - 700); a.x = mid(a.p); a.vx = a.vy = a.stun = a.slow = a.spray = 0; }
      continue;
    }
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
      sp *= 1.24 + save.up.tail * .035;
      if (dash && (a.dashing ? a.en > 0 : a.en > .12)) { if (!a.dashing) sfx.dash(); a.dashing = true; a.en -= dt / (1.7 + save.up.mito * .4); sp *= 1.5; }
      else { a.dashing = false; a.en = min(1, a.en + dt / (4.6 - save.up.mito * .5)); }
      a.fire -= dt;
      if (run && !G.over && a.fire <= 0 && a.stun <= 0 && (keys.Space || touch || G.bot)) { const t = target(a, 430); if (t || keys.Space) { shoot(a, t || { x: a.x + cos(a.ang) * 200, p: a.p + sin(a.ang) * 200, vx: 0, vy: 0 }, 6 + save.up.enz * 1.5); a.fire = .27; } }
      if (G.bot && a.slots.length && (a.use -= dt) < 0) { a.use = 2; useSlot(0); }
    } else {
      const gap = a.p - me.p; sp *= a.sp * G.R.sp * (gap > 0 ? lerp(1, .78, smooth(150, 1000, gap)) : lerp(1, 1.08, smooth(-300, -1300, gap)));
      if (run && !G.over) {
        a.cd -= dt; a.use -= dt; if (random() < dt * .25) a.lane = rnd(-.85, .85);
        if (a.cd <= 0) { a.cd = rnd(.4, .8);
          if (a.k === 'gunner' || a.k === 'ace') { const t = target(a, 360); if (t) { shoot(a, t, 9, 520); a.cd = rnd(1.1, 1.9); } }
          if (a.k === 'trapper' && G.acts.some(b => b.alive && b !== a && b.p < a.p && a.p - b.p < 420)) { G.traps.push({ t: 'mine', x: a.x, p: a.p - 40, r: 17, o: a, arm: .5, L: 12 }); a.cd = rnd(4, 6); } }
        if (a.slots.length && a.use <= 0) { a.use = rnd(4, 8); useItem(a, a.slots.shift()); }
      }
    }
    if (a.turbo > 0) sp *= 1.85; if (a.slow > 0) sp *= .45;
    const k = 3.6 * dt; a.vx += (ix * sp - a.vx) * k; a.vy += (iy * sp - a.vy) * k;
    if (a.on) { a.vx *= 1 - 5 * dt; a.vy *= 1 - 5 * dt; }
    a.x += a.vx * dt; a.p += a.vy * dt; const v = hypot(a.vx, a.vy);
    if (v > 15) { let da = atan2(a.vy, a.vx) - a.ang; da = atan2(sin(da), cos(da)); a.ang += da * min(1, 9 * dt); } a.ph += dt * (3 + v * .045);
    // walls
    const c = mid(a.p), h = wide(a.p) - a.r; if (abs(a.x - c) > h) { const s = Math.sign(a.x - c); a.x = c + s * max(0, h); if (a.vx * s > 0) a.vx *= -.35; a.vy *= 1 - 1.6 * dt; if (h < 45) hurt(a, 16 * dt, null); }
    if (a.p < -160) { a.p = -160; a.vy = max(0, a.vy); } if (a.p > G.L + 520) { a.p = G.L + 520; a.vy = 0; }
    // spray
    if (a.spray > 0) { a.spray -= dt; if (random() < .4) snd('hit', a.x, a.p); const t = target(a, 260), an = t ? atan2(t.p - a.p, t.x - a.x) : a.ang;
      for (let i = 0; i < 2; i++) { const q = an + rnd(-.3, .3); G.parts.push({ x: a.x, p: a.p, vx: a.vx + cos(q) * 520, vy: a.vy + sin(q) * 520, r: rnd(5, 11), col: pick(['#c8f03c', '#8fd61e', '#eaff8a']), t: 0, L: .45 }); }
      for (const b of G.acts) if (b !== a && b.alive) { const x = b.x - a.x, y = b.p - a.p, d = hypot(x, y); let q = atan2(y, x) - an; q = atan2(sin(q), cos(q)); if (d < 250 && abs(q) < .42) hurt(b, 62 * dt, a, x / d * 6, y / d * 6); } }
    if (a.turbo > 0 || a.dashing) if (random() < .6) G.parts.push({ x: a.x - cos(a.ang) * a.r * 2, p: a.p - sin(a.ang) * a.r * 2, vx: rnd(-30, 30), vy: rnd(-30, 30), r: rnd(3, 8), col: a.turbo > 0 ? '#ffb347' : '#c9fff8', t: 0, L: .5 });
    // egg
    const e = G.egg, ex = a.x - e.x, ey = a.p - e.p, ed = hypot(ex, ey) || 1; a.on = false;
    if (ed < e.r + a.r + 5) {
      a.x = e.x + ex / ed * (e.r + a.r - 2); a.p = e.p + ey / ed * (e.r + a.r - 2);
      if (a.stun <= 0 && !G.over) { a.on = true; a.ang = atan2(-ey, -ex);
        if (!a.dig && !a.me) { banner(`${a.name} is burrowing in! Knock them off!`, 2.2); sfx.tick(); } if (!a.dig && a.me) banner('Hold on!', 1.5);
        a.dig += dt / (a.me ? 3 : 6.5 - G.i * .55); if (random() < .3) burst(a.x, a.p, 1, GOLD, 160, 6); if (a.dig >= 1) finish(a); }
    } else a.dig = max(0, a.dig - dt * .5);
    // capsules
    for (const q of G.caps) if (!(q.off > 0) && abs(q.p - a.p) < 50 && hypot(q.x - a.x, q.p - a.p) < a.r + 24) {
      if (!a.me && (a.slots.length || random() < .6)) { q.off = 6; continue; }
      q.off = a.me ? 1e9 : 6; const pool = unlocked(G.i + 1).filter(k => a.me || k !== 'decoy'); let k = pick(pool);
      if (a.me) { if (G.rank <= 2 && k === 'turbo' && random() < .5) k = 'mine'; if (G.rank > 6 && k === 'mine') k = pick(['seeker', 'turbo']);
        burst(q.x, q.p, 12, TEAL, 220, 6); sfx.get(); if (a.slots.length < 3) { a.slots.push(k); slotsDirty = true; say(q.x, q.p, ITEMS[k].n, CREAM, 20); } else { G.dna += 4; say(q.x, q.p, '+4 DNA', GOLD); } }
      else { a.slots.push(k); a.use = rnd(1.5, 5); }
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
    if (abs(h.p - me.p) > 2600 && !h.o) continue;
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
      else if (h.t === 'acid') { hurt(a, (a.me ? 26 : 12) * dt, null); if (random() < .2) burst(a.x, a.p, 1, '#eaff8a', 100, 5); }
      else { const o = h.r + a.r - d; a.x += dx / d * o; a.p += dy / d * o;
        if (h.t === 'rbc') { h.vx -= dx / d * 160; h.vy -= dy / d * 160; a.vx += dx / d * 40; a.vy += dy / d * 40; }
        if (h.t === 'wbc' && !(a.bit > G.t)) { a.bit = G.t + .7; hurt(a, h.o ? 34 : 16, h.o || null, dx / d * 300, dy / d * 300); a.slow = max(a.slow, .6); snd('splat', a.x, a.p); } }
    }
  }
  G.hz = G.hz.filter(h => { if (h.t !== 'wbc') return true; if (h.hp <= 0) { burst(h.x, h.p, 26, '#f3f0ff', 300, 12); snd('pop', h.x, h.p); G.dna += 8; say(h.x, h.p, '+8 DNA', GOLD); return false; } return !(h.L <= 0); });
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
    for (const h of G.hz) if ((h.t === 'poly' || h.t === 'wbc' || h.t === 'rbc') && hypot(h.x - s.x, h.p - s.p) < h.r) { if (h.t === 'wbc') h.hp -= s.dmg; if (h.t === 'rbc') { h.vx += s.vx * .15; h.vy += s.vy * .15; } burst(s.x, s.p, 3, s.col, 100, 4); return false; }
    for (const a of G.acts) if (a.alive && a !== s.o && hypot(a.x - s.x, a.p - s.p) < a.r + s.r) { if (s.seek) blast(s.x, s.p, 70, s.dmg, s.o); else { hurt(a, s.dmg, s.o, s.vx * .06, s.vy * .06); burst(s.x, s.p, 4, s.col, 130, 4); snd('hit', a.x, a.p); } return false; }
    return true;
  });
  for (const q of G.caps) if (q.off > 0) q.off -= dt;
  for (const q of G.parts) { q.t += dt; q.x += q.vx * dt; q.p += q.vy * dt; q.vx *= 1 - 2.5 * dt; q.vy *= 1 - 2.5 * dt; } G.parts = G.parts.filter(q => q.t < q.L);
  for (const q of G.txt) q.t += dt; G.txt = G.txt.filter(q => q.t < 1.1);
  for (const q of G.bolts) q.t -= dt; G.bolts = G.bolts.filter(q => q.t > 0);
  for (const f of G.feed) f.t -= dt; G.feed = G.feed.filter(f => f.t > 0);
  G.rank = 1 + G.acts.filter(a => a.alive && a !== me && a.p > me.p).length;
  if (banT > 0 && (banT -= dt) <= 0) $('msg').textContent = ''; if (G.nameT > 0 && (G.nameT -= dt) <= 0) $('iname').textContent = '';
  // camera
  const vh = H / S, tgt = G.over && G.winner ? G.winner : me, ty = tgt.p + vh * (tgt.p > G.L - 1100 ? .24 : .17);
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
  if (o.hat === 'band') { c.fillStyle = o.acc; c.fillRect(-r * 1.4, -r * .72, r * 2.8, r * .36); c.fillStyle = '#0c8f8a'; c.fillRect(-r * 1.4, -r * .44, r * 2.8, r * .09); }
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
    if (G.over && G.win && a.me) continue;
    const x = sx(a.x), y = sy(a.p), r = a.r * S; swimmer(g, x, y, -a.ang, r, { ...a, flash: a.flash > 0, love: a.love > 0, dead: a.stun > 0 });
    if (a.shield > 0) { dot(g, x, y, r * 1.75, '#8ff3ea44'); g.strokeStyle = '#d5fffa'; g.lineWidth = 3 * S; g.stroke(); oval(g, x - r * .8, y - r * .95, r * .34, r * .16, -.7, '#ffffffcc'); }
    if (!a.me && a.hp < a.max) { const w = 40 * S; g.fillStyle = INK; g.fillRect(x - w / 2 - 2, y - r * 2.1 - 2, w + 4, 8); g.fillStyle = '#ff5a4f'; g.fillRect(x - w / 2, y - r * 2.1, w * max(0, a.hp / a.max), 4); }
    if (a.dig > 0) { g.lineWidth = 9 * S; g.strokeStyle = INK; g.beginPath(); g.arc(x, y, r * 2.2, 0, TAU); g.stroke(); g.lineWidth = 5 * S; g.strokeStyle = a.me ? TEAL : '#ff3b30'; g.beginPath(); g.arc(x, y, r * 2.2, -PI / 2, -PI / 2 + a.dig * TAU); g.stroke(); }
    if (a.k === 'ace') { g.font = `${15 * max(S, .8)}px "Lilita One",sans-serif`; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = INK; g.lineJoin = 'round'; g.strokeText(a.name, x, y + r * 1.9 + 8); g.fillStyle = GOLD; g.fillText(a.name, x, y + r * 1.9 + 8); }
  }
  for (const s of G.shots) { const x = sx(s.x), y = sy(s.p); if (s.seek) { g.save(); g.translate(x, y); g.rotate(atan2(s.vx, s.vy)); g.scale(S, S); g.lineWidth = 2; g.strokeStyle = INK; g.fillStyle = s.col; g.beginPath(); g.moveTo(0, -14); g.lineTo(6, 8); g.lineTo(-6, 8); g.closePath(); g.fill(); g.stroke(); g.restore(); } else { const d = hypot(s.vx, s.vy); g.lineCap = 'round'; g.lineWidth = 11 * S; g.strokeStyle = INK; g.beginPath(); g.moveTo(x, y); g.lineTo(x - s.vx / d * 13 * S, y + s.vy / d * 13 * S); g.stroke(); g.lineWidth = 7 * S; g.strokeStyle = s.col; g.stroke(); dot(g, x, y, 2.4 * S, '#fff'); } }
  for (const b of G.bolts) { const x1 = sx(b.a.x), y1 = sy(b.a.p), x2 = sx(b.b.x), y2 = sy(b.b.p); for (const [w, c] of b.rope ? [[8, INK], [4, CREAM]] : [[9, '#3b6cff'], [3.5, '#fff']]) { g.strokeStyle = c; g.lineWidth = w * S; g.beginPath(); g.moveTo(x1, y1); if (!b.rope) for (let i = 1; i < 6; i++) g.lineTo(lerp(x1, x2, i / 6) + sin(i * 9 + floor(T * 25)) * 13 * S, lerp(y1, y2, i / 6) + cos(i * 7 + floor(T * 25)) * 13 * S); g.lineTo(x2, y2); g.stroke(); } }
  for (const q of G.parts) { if (!vis(q.p, 200)) continue; const f = q.t / q.L; g.globalAlpha = 1 - f; if (q.ring) { g.strokeStyle = q.col; g.lineWidth = 12 * S * (1 - f); g.beginPath(); g.arc(sx(q.x), sy(q.p), q.r * S * (.3 + .7 * f), 0, TAU); g.stroke(); } else dot(g, sx(q.x), sy(q.p), q.r * S * (1 - f * .5), q.col); } g.globalAlpha = 1;
  g.textAlign = 'center'; g.lineJoin = 'round'; for (const q of G.txt) { g.globalAlpha = min(1, (1.1 - q.t) * 3); g.font = `${q.z * max(S, .75)}px "Lilita One",sans-serif`; const y = sy(q.p) - 30 * S - q.t * 45; g.lineWidth = 5; g.strokeStyle = INK; g.strokeText(q.s, sx(q.x), y); g.fillStyle = q.col; g.fillText(q.s, sx(q.x), y); } g.globalAlpha = 1;
  g.restore();
  // progress rail
  const rx = 24, r0 = H - 40, r1 = 44, ry = p => lerp(r0, r1, clamp(p / G.L, 0, 1)); g.lineCap = 'round'; for (const [w, c] of [[15, '#fff4e255'], [11, INK]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(rx, r0); g.lineTo(rx, r1); g.stroke(); }
  dot(g, rx, r1 - 6, 15, INK); dot(g, rx, r1 - 6, 12, GOLD); for (const a of G.acts) if (a.alive && !a.me) dot(g, rx, ry(a.p), a.k === 'ace' ? 6 : 4, a.k === 'ace' ? GOLD : '#ff8f86'); dot(g, rx, ry(me.p), 9, INK); dot(g, rx, ry(me.p), 7, TEAL);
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
  put('lives', me.lives > 0 ? `${me.lives} spare ${me.lives === 1 ? 'life' : 'lives'}` : 'Last life'); $('feed').style.whiteSpace = 'pre-line'; put('feed', G.feed.map(f => f.s).join('\n'));
  if (slotsDirty) { slotsDirty = false; [...$('slots').children].forEach((b, i) => { const k = me.slots[i]; b.className = k ? 'full' : ''; b.setAttribute('aria-label', k ? ITEMS[k].n : 'Empty slot'); iconCanvas(b.querySelector('canvas'), k); }); }
}
function show(s) { state = s; const m = { title: 'title', garage: 'garage', help: 'help', pause: 'pause', result: 'res' }; for (const id of Object.values(m)) $(id).hidden = m[s] !== id; $('hud').hidden = !(s === 'race' || s === 'pause'); for (const k in keys) delete keys[k]; joy.id = null; joy.dx = joy.dy = 0; dashHeld = false; }
function pause() { show('pause'); $('res1').focus(); } function resume() { document.activeElement.blur(); audio(); show('race'); }
function begin() { audio(); document.activeElement.blur(); $('msg').textContent = $('iname').textContent = ''; newRace(sel); show('race'); }
function garage() {
  show('garage'); put('dna', String(save.dna));
  $('races').innerHTML = RACES.map((r, i) => `<button id="race${i}" aria-pressed="${i === sel}" ${i < save.open ? '' : 'disabled'}><i style="background:${r.pal[1]}">${i + 1}</i><span>${r.n}<small>${i < save.open ? r.d + (save.best[i] ? ` Best time ${save.best[i].toFixed(1)}s.` : '') : `Win race ${i} to open`}</small></span></button>`).join('');
  RACES.forEach((r, i) => $('race' + i).onclick = () => { sel = i; garage(); $('race' + i).focus(); });
  $('ups').innerHTML = UPS.map(u => { const l = save.up[u.k]; return `<div class="up"><span><b>${u.n}</b><span class="pips">${COST.map((_, i) => `<u class="${i < l ? 'on' : ''}"></u>`).join('')}</span><small>${u.d}</small></span><button id="up-${u.k}" ${l > 3 || save.dna < COST[l] ? 'disabled' : ''} aria-label="Buy ${u.n}">${l > 3 ? 'Max' : COST[l]}</button></div>`; }).join('');
  UPS.forEach(u => $('up-' + u.k).onclick = () => { save.dna -= COST[save.up[u.k]++]; store(); audio(); sfx.get(); garage(); });
  const ks = unlocked(save.open); if (!ks.includes(save.kit)) save.kit = ks[0];
  $('kit').innerHTML = ks.map(k => `<button id="kit-${k}" aria-label="${ITEMS[k].n}" aria-pressed="${k === save.kit}"><canvas></canvas></button>`).join('');
  ks.forEach(k => { const b = $('kit-' + k); iconCanvas(b.firstChild, k); b.onclick = () => { save.kit = k; store(); garage(); $('kit-' + k).focus(); }; });
  put('kitd', `${ITEMS[save.kit].n}. ${ITEMS[save.kit].d}`);
}
function result() {
  const win = G.win, final = win && G.i === 4, prize = win ? 60 + G.i * 25 : 15, got = G.dna + prize; save.dna += got; let fresh = [];
  if (win) { if (!save.best[G.i] || G.t < save.best[G.i]) save.best[G.i] = +G.t.toFixed(1); if (G.i < 4 && G.i + 2 > save.open) { save.open = G.i + 2; fresh = RACES[G.i + 1].items; } }
  store(); show('result');
  put('rh', final ? 'Nine months later' : win ? 'You made it' : G.winner ? `${G.winner.name} takes the egg` : 'Absorbed');
  put('rp', final ? 'Seven pounds, two ounces, and already wearing the headband. You beat every last one of them.' : win ? (fresh.length ? `Race ${G.i + 2} is open, and capsules can now hold ${fresh.map(k => ITEMS[k].n.toLowerCase()).join(' and ')}.` : 'Out of the whole swarm, it was you.') : G.winner ? 'You were this close. Spend your DNA on something mean and try again.' : 'Your spares ran out. Keep a shield handy and stay off the hazards.');
  $('stats').innerHTML = [[G.kills, 'rivals popped'], [`${G.t.toFixed(1)}s`, 'race time'], [`+${got}`, 'DNA earned']].map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join('');
  put('next', win && !final ? 'Next race' : 'Upgrades'); if (win && !final) sel = min(4, G.i + 1);
  const c = $('rc').getContext('2d'); c.clearRect(0, 0, 480, 480);
  if (final) baby(c); else if (win) { egg(c, 240, 240, 190, 0, 'awake'); heart(c, 390, 90, 30); heart(c, 90, 110, 20); } else { swimmer(c, 240, 200, -PI / 2, 95, { body: '#fffaf0', acc: TEAL, hat: 'band', dead: 1, ph: 2 }); }
  $('next').focus();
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
$('back').onclick = () => show('title'); $('start').onclick = begin; $('res1').onclick = resume; $('retry1').onclick = $('retry2').onclick = () => { sel = G.i; begin(); };
$('quit1').onclick = $('next').onclick = garage; $('pz').onclick = pause;
$('snd').onclick = () => { save.mute = !save.mute; store(); if (master) master.gain.value = save.mute ? 0 : .5; speaker(); $('snd').blur(); }; speaker();

/* ---------- loop ---------- */
let last = 0, acc = 0;
function frame(now) {
  requestAnimationFrame(frame); const dt = min(.05, (now - last) / 1000 || 0); last = now;
  if (state === 'race') { acc += dt; while (acc >= 1 / 60 && state === 'race') { step(1 / 60); acc -= 1 / 60; } music(); if (state === 'race') { drawRace(); hud(); } }
  else if (state === 'title') { if (!calm) T += dt; drawTitle(); }
}
requestAnimationFrame(frame);
/* small hook for automated play-testing */
window.oneInAMillion = { get G() { return G; }, get state() { return state; }, save, begin, step, select: i => { sel = i; } };
}
