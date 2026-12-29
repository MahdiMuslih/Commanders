# One in a Million

A cartoon combat race. You are one swimmer in a swarm, and only the first to burrow into the egg wins.
It is separate from the Unreal project in this repository.

**Play:** open `index.html` in a browser. There is no build step and nothing to install.

| Input | Action |
|---|---|
| WASD / arrows | Swim |
| Space (hold) | Enzyme blaster, aims itself |
| Shift | Dash and ram |
| 1, 2, 3 or E | Use a gadget |
| P / Esc | Pause |
| Touch | Drag to swim, tap Dash and gadgets, blaster is automatic |

- **Five races** with their own hazards: valves, acid pools, white blood cells, mucus and currents.
- **Ten gadgets**: seeker darts, acid spray, nerve zapper, spike mines, mucus slick, fake egg, white cell whistle, turbo tail, bubble shield, tail hook.
- **Six rival types**: grunt, speeder, gunner, bruiser, trapper and one named ace per race.
- **DNA** earned from pops and wins buys four upgrades. Progress is kept in the browser's `localStorage`.

## Racing friends

Up to six people race live with a four-letter room code. One player hosts and simulates the race; guests simulate
only their own swimmer, and everything travels as presence through the claude.ai artifact `room` capability.

- It works only on the published artifact, for people who are signed in and invited to it. Elsewhere the page is solo.
- To develop it, serve this folder on `localhost` and open two tabs: they connect through `BroadcastChannel`.
- `connect()` in `game.js` is the only transport code, so another network can be added there.

## Tuning

Everything is at the top of `game.js`: `RACES` (length, rival count, speed `sp`, damage `dm`, hazards), `ITEMS`, `KINDS` (rival stats), `UPS` and `COST`.

For automated play-testing, call `oneInAMillion.begin()`, set `oneInAMillion.G.bot = 1`, then call `oneInAMillion.step(1/60)` in a loop.
