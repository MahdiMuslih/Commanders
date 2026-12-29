import { DurableObject } from 'cloudflare:workers';
import '../../rules.js';
const R = globalThis.RULES;

const DAY = 864e5, SESSION = 180 * DAY, enc = new TextEncoder();
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const secret = n => hex(crypto.getRandomValues(new Uint8Array(n)));
const sha = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const same = (a, b) => { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i % (b.length || 1)); return d === 0; };
const int = (v, a, b) => { v = Math.round(+v); return v >= a && v <= b ? v : v > b ? b : a; };
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
/* 16 letters and digits with no look-alikes: about 79 bits, so a plain hash is enough to store it */
const recovery = () => { const A = 'ABCDEFGHJKMNPQRSTVWXYZ23456789'; let s = ''; while (s.length < 16) { const b = crypto.getRandomValues(new Uint8Array(1))[0]; if (b < 240) s += A[b % 30]; } return s.match(/.{4}/g).join('-'); };
const tidyCode = c => String(c ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');

const RUDE = /fuck|shit|cunt|nigg|fagg|rape|nazi|hitler|bitch|whore|slut|porn/;
const TAKEN = new Set([...R.CPU.flat().map(b => b.n), 'You', 'Admin', 'Moderator', 'Computer', 'Swimmer'].map(n => n.toLowerCase()));
function nameOf(v) {
  const n = String(v ?? '').normalize('NFKC').replace(/\s+/g, ' ').trim();
  if (!/^[\p{L}\p{N}][\p{L}\p{N} _.'-]{1,13}$/u.test(n)) throw new Fail(400, 'Names are 2 to 14 letters or numbers.');
  return n;
}
class Fail extends Error { constructor(status, msg) { super(msg); this.status = status; } }

/* One object holds every account and the league tables, in its own SQLite database. */
export class Hub extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql; this.tries = new Map();
    this.sql.exec(`CREATE TABLE IF NOT EXISTS players (id INTEGER PRIMARY KEY, name TEXT NOT NULL, lname TEXT NOT NULL UNIQUE, salt TEXT NOT NULL, hash TEXT NOT NULL, rhash TEXT NOT NULL, lp INTEGER NOT NULL, data TEXT NOT NULL, clock INTEGER NOT NULL, created INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS by_points ON players (lp);
      CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, pid INTEGER NOT NULL, exp INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS by_player ON sessions (pid);`);
  }
  one(q, ...a) { return this.sql.exec(q, ...a).toArray()[0]; }
  /* at most `n` tries per `ms`, kept in memory only */
  limit(key, n, ms) {
    const now = Date.now(); if (this.tries.size > 5000) for (const [k, t] of this.tries) if (t.end < now) this.tries.delete(k);
    let t = this.tries.get(key); if (!t || t.end < now) this.tries.set(key, t = { n: 0, end: now + ms });
    if (++t.n > n) throw new Fail(429, 'Too many tries. Wait a few minutes and try again.');
  }
  async session(pid) { const token = secret(32), now = Date.now(); this.sql.exec('DELETE FROM sessions WHERE exp < ?', now); this.sql.exec('INSERT INTO sessions VALUES (?, ?, ?)', await sha(token), pid, now + SESSION); return token; }
  async who(token) {
    if (!/^[0-9a-f]{64}$/.test(token || '')) return null; const h = await sha(token), now = Date.now();
    const p = this.one('SELECT p.*, s.exp FROM sessions s JOIN players p ON p.id = s.pid WHERE s.hash = ? AND s.exp > ?', h, now);
    if (p && p.exp < now + SESSION - 7 * DAY) this.sql.exec('UPDATE sessions SET exp = ? WHERE hash = ?', now + SESSION, h);
    return p || null;
  }
  /* called by Room: which player holds this token? */
  async nameFor(token) { const p = await this.who(token); return p ? { id: p.id, name: p.name } : null; }

  async fetch(req) {
    try {
      const url = new URL(req.url), path = url.pathname.slice(5), ip = req.headers.get('cf-connecting-ip') || 'local';
      const token = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
      let body = {}; if (req.method === 'POST') { const t = await req.text(); if (t.length > 40000) throw new Fail(413, 'Too much data.'); try { body = obj(JSON.parse(t || '{}')); } catch { throw new Fail(400, 'Bad request.'); } }
      const f = { 'GET ping': () => ({ game: 'one-in-a-million' }), 'GET league': () => this.league(int(url.searchParams.get('l'), 0, 3), token), 'POST register': () => this.register(body, ip), 'POST login': () => this.login(body, ip),
        'POST reset': () => this.reset(body, ip), 'POST sync': () => this.sync(body, token), 'POST logout': () => this.logout(token), 'POST delete': () => this.remove(body, token) }[`${req.method} ${path}`];
      if (!f) throw new Fail(404, 'Not found.');
      return Response.json(await f());
    } catch (e) {
      if (!(e instanceof Fail)) console.error(e);
      return Response.json({ error: e instanceof Fail ? e.message : 'Something went wrong on the server.' }, { status: e.status || 500 });
    }
  }
  /* The page never sends the password: it sends a slow hash of it, which is salted and hashed again here. */
  key(v) { if (!/^[0-9a-f]{64}$/.test(v || '')) throw new Fail(400, 'Bad request.'); return v; }
  async register(b, ip) {
    const name = nameOf(b.name), l = name.toLowerCase(), key = this.key(b.key);
    if (RUDE.test(l.replace(/[^\p{L}]/gu, ''))) throw new Fail(400, 'Please pick a different name.');
    if (TAKEN.has(l) || this.one('SELECT id FROM players WHERE lname = ?', l)) throw new Fail(409, 'That name is taken.');
    this.limit('new ' + ip, 20, 36e5);
    const salt = secret(16), code = recovery(), hash = await sha(salt + key), rhash = await sha(tidyCode(code)), s = this.carry(b.save), now = Date.now();
    if (this.one('SELECT id FROM players WHERE lname = ?', l)) throw new Fail(409, 'That name is taken.');
    const { id } = this.one('INSERT INTO players (name, lname, salt, hash, rhash, lp, data, clock, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id', name, l, salt, hash, rhash, s.lp, JSON.stringify(s), now, now);
    return { name, token: await this.session(id), recovery: code, save: s };
  }
  /* progress made before the account existed, trimmed to what those wins could really have earned */
  carry(v) {
    v = obj(v); const s = R.fresh(), won = obj(v.won); let most = 0;
    for (let n = 0; n < 20; n++) { const t = +won[n]; if (t >= R.level(n).L / 700 && most >= R.LEAGUES[Math.floor(n / 5)].from && (n % 5 === 0 || s.won[n - 1])) { s.won[n] = Math.min(999, +t.toFixed(1)); most += R.LEAGUES[Math.floor(n / 5)].win; } }
    s.lp = int(v.lp, 0, most ? most + 200 : 0); s.dna = int(v.dna, 0, 1500); s.races = int(v.races, 0, 500);
    for (const k of R.GEAR) s.up[k] = int(obj(v.up)[k], 0, 4); for (const k of R.CUPS) if (k !== 'top' && k !== 'world' && obj(v.cups)[k]) s.cups[k] = 1;
    return s;
  }
  async login(b, ip) {
    const name = nameOf(b.name), key = this.key(b.key), l = name.toLowerCase(); this.limit('in ' + ip, 40, 6e5); this.limit(`in ${ip} ${l}`, 8, 6e5); this.limit('in ' + l, 80, 6e5);
    const p = this.one('SELECT * FROM players WHERE lname = ?', l), h = await sha((p ? p.salt : 'none') + key);
    if (!p || !same(h, p.hash)) throw new Fail(401, 'That name and password do not match.');
    this.tries.delete(`in ${ip} ${l}`); return { name: p.name, token: await this.session(p.id), save: this.open(p) };
  }
  async reset(b, ip) {
    const l = nameOf(b.name).toLowerCase(), key = this.key(b.key); this.limit('re ' + ip, 10, 6e5);
    const p = this.one('SELECT * FROM players WHERE lname = ?', l), h = await sha(tidyCode(b.code));
    if (!p || !same(h, p.rhash)) throw new Fail(401, 'That name and recovery code do not match.');
    const salt = secret(16), code = recovery(), hash = await sha(salt + key), rhash = await sha(tidyCode(code));
    this.sql.exec('UPDATE players SET salt = ?, hash = ?, rhash = ? WHERE id = ?', salt, hash, rhash, p.id); this.sql.exec('DELETE FROM sessions WHERE pid = ?', p.id);
    return { name: p.name, token: await this.session(p.id), recovery: code, save: this.open(p) };
  }
  async logout(token) { this.sql.exec('DELETE FROM sessions WHERE hash = ?', await sha(token)); return {}; }
  async remove(b, token) {
    const p = await this.who(token); if (!p) throw new Fail(401, 'Please sign in again.'); this.limit('del ' + p.id, 8, 6e5);
    if (!same(await sha(p.salt + this.key(b.key)), p.hash)) throw new Fail(403, 'That password is not right.');
    this.sql.exec('DELETE FROM sessions WHERE pid = ?', p.id); this.sql.exec('DELETE FROM players WHERE id = ?', p.id); return {};
  }
  open(p) { const { ids, ...s } = JSON.parse(p.data); return s; }

  /* The game reports what happened in each race; points, DNA and trophies are worked out here.
     `clock` walks forward by every race's length, so nobody can report more racing than time has passed. */
  async sync(b, token) {
    const p = await this.who(token); if (!p) throw new Fail(401, 'Please sign in again.');
    const { ids = [], ...s } = JSON.parse(p.data), done = new Set(ids), now = Date.now(); let clock = p.clock;
    for (const e of (Array.isArray(b.ev) ? b.ev : []).slice(0, 60).map(obj)) {
      const id = String(e.id || '').slice(0, 24); if (!id || done.has(id)) continue; done.add(id);
      if (e.b) { R.buy(s, String(e.b)); continue; }
      const n = e.n ? 1 : 0, v = int(e.v, 0, 19), lv = R.level(v), k = int(e.k, 0, lv.riv + (n ? 15 : 0)), t = Math.min(900, Math.max(0, +(+e.t || 0).toFixed(1)));
      if (!n && !R.levelOpen(s, v)) continue; if (e.w && t < lv.L / 700) continue;
      if (clock + t * 1000 > now + 9e4) continue; clock += t * 1000;
      R.race(s, { n, v, w: e.w ? 1 : 0, p: e.w ? 1 : int(e.p, 2, 40), o: e.o ? 1 : 0, k, h: int(e.h, -1, 2), t, d: int(e.d, 0, Math.min(400, k * 15 + 120)) });
    }
    const l = R.leagueOf(s.lp), next = R.LEAGUES[l + 1]?.from ?? 1e9, best = this.one('SELECT MAX(lp) AS m FROM players WHERE lp >= ? AND lp < ? AND id != ?', R.LEAGUES[l].from, next, p.id).m ?? 0;
    if (s.races && s.lp >= Math.max(best, ...R.cpuRows(l, 25).map(r => r.s))) { s.cups.top = 1; if (l === 3) s.cups.world = 1; }
    this.sql.exec('UPDATE players SET lp = ?, data = ?, clock = ? WHERE id = ?', s.lp, JSON.stringify({ ...s, ids: [...done].slice(-120) }), clock, p.id);
    return { name: p.name, save: s };
  }
  async league(l, token) {
    const p = await this.who(token), lo = R.LEAGUES[l].from, hi = R.LEAGUES[l + 1]?.from ?? 1e9, cpu = R.cpuRows(l, 25);
    const rows = this.sql.exec('SELECT id, name, lp FROM players WHERE lp >= ? AND lp < ? ORDER BY lp DESC, id LIMIT 100', lo, hi).toArray().map(r => ({ n: r.name, s: r.lp, me: p && r.id === p.id ? true : undefined }));
    const total = this.one('SELECT COUNT(*) AS c FROM players WHERE lp >= ? AND lp < ?', lo, hi).c, table = rows.concat(cpu).sort((a, b) => b.s - a.s || (a.cpu ? 1 : 0) - (b.cpu ? 1 : 0)).slice(0, 100).map((r, i) => ({ ...r, r: i + 1 }));
    if (p && p.lp >= lo && p.lp < hi && !table.some(r => r.me)) table.push({ n: p.name, s: p.lp, me: true, r: 1 + this.one('SELECT COUNT(*) AS c FROM players WHERE lp > ? AND lp < ?', p.lp, hi).c + cpu.filter(c => c.s > p.lp).length });
    return { rows: table, players: total };
  }
}
