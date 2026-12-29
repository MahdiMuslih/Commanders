import { Hub } from './hub.js';
import { Room } from './room.js';
export { Hub, Room };

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-max-age': '86400' };

/* The Android app calls from a file:// page, so any origin may call. That is safe because
   sign-in is a bearer token the page must hold, never a cookie the browser adds by itself. */
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const room = url.pathname.match(/^\/api\/room\/([A-Z]{4})$/);
    if (room) {
      if (req.headers.get('upgrade') !== 'websocket') return new Response('Expected a WebSocket', { status: 426 });
      return env.ROOM.get(env.ROOM.idFromName(room[1])).fetch(req);
    }
    const res = await env.HUB.get(env.HUB.idFromName('hub')).fetch(req), out = new Response(res.body, res);
    for (const [k, v] of Object.entries(CORS)) out.headers.set(k, v);
    out.headers.set('cache-control', 'no-store');
    return out;
  }
};
