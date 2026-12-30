/* Store pictures, taken from the real game: node store/shots.js OUTDIR [iphone|ipad|android-phone|android-tablet|banner] */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const OUT = path.resolve(process.argv[2]), only = process.argv[3], GAME = path.resolve(__dirname, '..');
// name: picture width, height, then the screen's width and height in the game's own pixels, then how wide it is drawn
const KINDS = { iphone: [1290, 2796, 430, 932, 1010], ipad: [2064, 2752, 768, 1024, 1640], 'android-phone': [1080, 1920, 412, 774, 800], 'android-tablet': [1440, 2560, 600, 960, 1230] };
const SHOTS = [
  { say: 'Race the swarm to the egg', bg: '#4a0a1f', ink: '#fff4e2', level: 1, find: 'race' },
  { say: 'Fight dirty', bg: '#35e0d0', ink: '#4a0a1f', level: 8, find: 'fight' },
  { say: 'First one in wins', bg: '#ffcf3f', ink: '#4a0a1f', level: 1, find: 'egg' },
  { say: 'Climb four leagues', bg: '#e8506a', ink: '#fff4e2', tab: 'race' },
  { say: 'Swim faster, hit harder', bg: '#35e0d0', ink: '#4a0a1f', tab: 'lab' },
  { say: 'Fill your trophy shelf', bg: '#ffcf3f', ink: '#4a0a1f', tab: 'cups' }
];
// a player part of the way up the Gold league
const won = {}; for (let i = 0; i < 12; i++) won[i] = +(38 + i * 1.7).toFixed(1);
const SAVE = JSON.stringify({ dna: 245, lp: 1420, races: 31, up: { tail: 3, skin: 2, mito: 2, enz: 3 }, won, cups: { pop10: 1, clean: 1, close: 1 }, open: 1, kit: 'seeker', best: {}, mute: false, name: '' });
async function game(b, w, h, dpr) {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: true, isMobile: true, reducedMotion: 'reduce', userAgent: 'OneInAMillionApp' });
  // frames are drawn only when asked for, so the picture is the exact moment that was found
  await c.addInitScript(s => { localStorage.setItem('one-in-a-million', s); let q = [], t = 0; window.requestAnimationFrame = f => q.push(f); window.pump = (n = 1) => { while (n--) { const r = q; q = []; t += .001; for (const f of r) f(t); } }; }, SAVE);
  const p = await c.newPage(); p.on('pageerror', e => { console.error(e); process.exitCode = 1; });
  await p.goto('file://' + GAME + '/index.html'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300); await p.evaluate(() => pump(3)); return p;
}
// plays races until a busy enough moment turns up
const hunt = ([level, find]) => {
  const o = oneInAMillion; let best = -1;
  for (let want = 9; want > 2; want -= 1) for (let race = 0; race < 5; race++) {
    o.select(level); o.begin(); o.G.bot = 1;
    for (let i = 0; i < 60 * 80 && o.state === 'race' && !o.G.over; i++) {
      o.step(1 / 60); if (i % 6 || o.G.t < 3) continue;
      const G = o.G, me = G.me, w = innerWidth / 2 - 50, seen = [me]; for (const a of G.acts) if (a !== me && a.alive && Math.abs(a.x - me.x) < w && a.p - me.p < 420 && a.p - me.p > -70 && seen.every(b => Math.hypot(a.x - b.x, a.p - b.p) > 50)) seen.push(a); const near = seen.length - 1; if (!me.alive || me.hp < me.max * .4) continue;
      const left = G.L - me.p, busy = Math.min(3, G.shots.length) * .7 + Math.min(2, G.bolts.length) + Math.min(2, G.traps.length) * .7 + Math.min(20, G.parts.length) / 10;
      const s = find === 'egg' ? (me.on && me.dig > .25 ? 5 + near : 0) : left < 1800 ? 0 : find === 'race' ? near * 1.7 + Math.min(1, G.shots.length) : near * 1.4 + busy;
      if (s >= want) return s;
    }
  }
  return best;
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const font = 'data:font/woff2;base64,' + fs.readFileSync(GAME + '/fonts/lilita.woff2', 'base64');
  for (const [kind, [W, H, w, h, dw]] of Object.entries(KINDS)) {
    if (only && only !== kind) continue; const p = await game(b, w, h, dw / w), frame = await (await b.newContext({ viewport: { width: W, height: H } })).newPage();
    for (const [i, s] of SHOTS.entries()) {
      if (s.tab) { if (await p.evaluate(() => oneInAMillion.state) !== 'garage') { await p.reload(); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300); await p.evaluate(() => { pump(2); document.getElementById('play').click(); }); } await p.evaluate(t => { document.getElementById('t-' + t).click(); if (t === 'cups') { const g = document.getElementById('garage'); g.scrollTop += document.querySelectorAll('#cups h3')[1].getBoundingClientRect().top - 24; } }, s.tab); }
      else console.log(kind, s.find, await p.evaluate(hunt, [s.level, s.find]));
      await p.evaluate(() => pump(1)); await p.waitForTimeout(350);
      const shot = 'data:image/png;base64,' + (await p.screenshot()).toString('base64'), dh = Math.round(dw * h / w), foot = Math.round(W * .055), top = H - dh - foot;
      await frame.setContent(`<style>@font-face{font-family:L;src:url(${font})}*{margin:0}body{width:${W}px;height:${H}px;background:${s.bg};overflow:hidden}h1{font:400 ${Math.min(W * .098, top * .33)}px/1.02 L;color:${s.ink};height:${top}px;display:grid;place-content:center;text-align:center;padding:0 7%;box-sizing:border-box;text-wrap:balance}img{display:block;width:${dw}px;height:${dh}px;margin:auto;border-radius:${W * .045}px;box-shadow:0 0 0 ${W * .011}px #2b0512}</style><h1>${s.say}</h1><img src="${shot}">`);
      await frame.evaluate(() => Promise.all([document.fonts.load('40px L'), document.querySelector('img').decode()]));
      await frame.screenshot({ path: `${OUT}/${kind}-${i + 1}.jpg`, type: 'jpeg', quality: 92 });
    }
  }
  if (!only || only === 'banner') { // Google Play's feature graphic: the title picture without its buttons
    const p = await game(b, 1024, 500, 1); await p.addStyleTag({ content: '#title p,#title .row{display:none!important}' }); await p.evaluate(() => pump(1)); await p.waitForTimeout(200);
    await p.screenshot({ path: OUT + '/android-banner.png' });
  }
  await b.close();
})();
