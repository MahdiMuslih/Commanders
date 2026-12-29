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

- **20 levels in four leagues** (Bronze, Silver, Gold, Diamond). Five tracks with their own hazards, each harder in every league.
- **League points** decide your league: 500 for Silver, 1100 for Gold, 1800 for Diamond. League tables are filled by computer players, plus friends you have raced.
- **28 trophies**: a cup per level and eight special ones.
- **Ten gadgets**: seeker darts, acid spray, nerve zapper, spike mines, mucus slick, fake egg, white cell whistle, turbo tail, bubble shield, tail hook.
- **Six rival types**: grunt, speeder, gunner, bruiser, trapper and one named ace per race.
- **DNA** earned from pops and wins buys four upgrades. Progress is kept in the browser's `localStorage`.

## Android app

`android/` wraps the same files in a full-screen, offline app. With the Android SDK installed:

    cd android && ANDROID_HOME=/path/to/sdk gradle assembleDebug

The file is `app/build/outputs/apk/debug/app-debug.apk`. `test.keystore` is a throwaway key for test builds only;
a store release needs its own private key, kept out of the repository. Friend races are hidden in the app.

## Racing friends

Up to six people race live with a four-letter room code. One player hosts and simulates the race; guests simulate
only their own swimmer, and everything travels as presence through the claude.ai artifact `room` capability.

- It works only on the published artifact, for people who are signed in and invited to it. Elsewhere the page is solo.
- To develop it, serve this folder on `localhost` and open two tabs: they connect through `BroadcastChannel`.
- `connect()` in `game.js` is the only transport code, so another network can be added there.

## Tuning

Everything is at the top of `game.js`: `RACES` (track themes and hazards), `LEAGUES` (point thresholds and rewards), `LEVELS` (how speed, damage, toughness and length grow), `ITEMS`, `KINDS` (rival stats), `UPS` and `COST`.

For automated play-testing, call `oneInAMillion.begin()`, set `oneInAMillion.G.bot = 1`, then call `oneInAMillion.step(1/60)` in a loop.
