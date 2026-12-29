import { DurableObject } from 'cloudflare:workers';

/* One object per room code. It checks who joins, stamps their real name on what they send,
   and passes it on. The host's page runs the race; nothing here is stored. */
export class Room extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.in = new Map(); this.joining = new Set(); this.next = 1; this.beat = null; }
  async fetch() {
    const [client, ws] = Object.values(new WebSocketPair()); ws.accept(); this.joining.add(ws);
    const quit = (code, why) => { try { ws.close(code, why); } catch {} this.drop(ws); };
    const late = setTimeout(() => { if (this.joining.has(ws)) quit(4000, 'late'); }, 1e4);
    ws.addEventListener('message', async m => {
      const me = this.in.get(ws); let d; if (typeof m.data !== 'string' || m.data.length > 8000) return quit(4001, 'size');
      try { d = JSON.parse(m.data); } catch { return quit(4001, 'json'); }
      if (!d || typeof d !== 'object') return quit(4001, 'json');
      if (!me) return this.join(ws, d, quit).finally(() => clearTimeout(late));
      const now = Date.now(); if (now - me.since > 1000) { me.since = now; me.n = 0; } if (++me.n > 60) return; // slow a flood down
      me.last = now; if (d.ping) return; const p = d.p; if (!p || typeof p !== 'object' || Array.isArray(p)) return;
      delete p.n; delete p.h; for (const k of Object.keys(p).slice(0, 12)) if (/^[a-z]{1,4}$/.test(k)) me.d[k] = p[k];
      this.tell({ id: me.id, p }, ws);
    });
    for (const e of ['close', 'error']) ws.addEventListener(e, () => { clearTimeout(late); this.drop(ws); });
    return new Response(null, { status: 101, webSocket: client });
  }
  async join(ws, d, quit) {
    if (ws.busy) return; ws.busy = true;
    const who = await this.env.HUB.get(this.env.HUB.idFromName('hub')).nameFor(String(d.token || ''));
    if (!this.joining.has(ws)) return; if (!who) return quit(4003, 'sign in');
    const host = !!d.host, all = [...this.in.values()];
    if (host && all.length) return quit(4009, 'taken'); if (!host && !all.some(p => p.d.h)) return quit(4004, 'no room');
    for (const [w, p] of this.in) if (p.pid === who.id) { if (p.d.h) return quit(4010, 'yourself'); try { w.close(4011, 'moved'); } catch {} this.drop(w); }
    if (this.in.size >= 6) return quit(4005, 'full');
    this.joining.delete(ws); const now = Date.now(), me = { id: 'p' + this.next++, pid: who.id, d: { n: who.name, ...(host ? { h: 1 } : {}) }, last: now, since: now, n: 0 }; this.in.set(ws, me);
    ws.send(JSON.stringify({ hi: me.id, all: [...this.in.values()].map(p => ({ id: p.id, d: p.d })) })); this.tell({ id: me.id, p: me.d }, ws);
    // a page that has gone quiet for a minute is gone; pages ping every 15 seconds
    this.beat ||= setInterval(() => { for (const [w, p] of this.in) if (Date.now() - p.last > 6e4) { try { w.close(4000, 'quiet'); } catch {} this.drop(w); } }, 2e4);
  }
  tell(m, but) { const s = JSON.stringify(m); for (const w of this.in.keys()) if (w !== but) try { w.send(s); } catch {} }
  drop(ws) {
    this.joining.delete(ws); const p = this.in.get(ws); if (!p) return; this.in.delete(ws); this.tell({ bye: p.id });
    if (p.d.h) for (const w of [...this.in.keys()]) { try { w.close(4006, 'host left'); } catch {} this.drop(w); }
    if (!this.in.size && this.beat) { clearInterval(this.beat); this.beat = null; }
  }
}
