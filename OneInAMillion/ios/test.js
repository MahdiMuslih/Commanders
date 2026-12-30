/* Runs inside the app on the simulator and reports what works. */
const sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id), o = window.oneInAMillion, r = {};
try {
  await sleep(3000); const v = $('studio');
  r.logoVideo = { shown: !v.hidden, seconds: +v.currentTime.toFixed(1), silent: v.muted, error: v.error && v.error.message };
  await sleep(4500); r.film = { state: o.state, soundBlocked: !$('isnd').hidden };
  for (let i = 0; i < 60 && o.state !== 'title'; i++) await sleep(500); r.afterFilm = o.state;
  r.secure = isSecureContext; r.signIn = !!(crypto.subtle && await crypto.subtle.digest('SHA-256', new Uint8Array(3)));
  r.fonts = document.fonts.check('20px "Lilita One"'); r.haptics = navigator.vibrate(10); r.title = [$('title').getBoundingClientRect().bottom, innerHeight, innerWidth];
  await sleep(2500); $('play').click(); await sleep(300); $('start').click(); o.G.bot = 1; await sleep(9000); r.race = { state: o.state, seconds: +o.G.t.toFixed(1), swam: Math.round(o.G.me.p) };
  let n = 0; const t = performance.now(); await new Promise(d => { const f = () => ++n < 120 ? requestAnimationFrame(f) : d(); f(); }); r.framesPerSecond = Math.round(120000 / (performance.now() - t));
  for (let i = 0; i < 60 * 400 && o.state === 'race'; i++) o.step(1 / 60); // fast forward to the end
  r.result = $('rh').textContent; r.races = o.save.races; await sleep(3000);
} catch (e) { r.error = String(e); }
return JSON.stringify(r);
