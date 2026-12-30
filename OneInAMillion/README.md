# Fertiz

The folder, app id and storage keys still use the first name, One in a Million, so existing players keep their progress.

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
a store release needs its own private key, kept out of the repository. Friend races need the server address, see below.

## iPhone and iPad

`ios/Fertiz.xcodeproj` (Xcode 16 or newer, iOS 16 or newer) wraps the same game files, copied in at build time. To run it on
your own iPhone from a Mac: open the project, choose your Apple account under Signing & Capabilities, plug the phone in and
press Run. For the App Store or TestFlight, use Product > Archive with a paid Apple Developer account. Set the build setting
`GAME_SERVER` to the online server's address to turn accounts on.

The workflow `.github/workflows/fertiz-ios.yml` builds the app on GitHub's Macs after each change, plays it on a simulated
iPhone with `ios/test.js`, and keeps the screenshots and an unsigned `.ipa` as a download.

## Online server

`server/` is a Cloudflare Worker that hosts the game, accounts, league tables and live race rooms. It fits the free plan.

    cd server && npm install
    npm run dev      # http://localhost:8787
    npm test         # in a second terminal, while dev is running
    npx wrangler login && npm run deploy

To deploy from GitHub instead, import the repository in the Cloudflare dashboard (Workers) with the root directory
`OneInAMillion/server` and the deploy command `npx wrangler deploy`.

- `rules.js` holds the points, DNA and trophy rules and is used by both the page and the server.
- `Hub` (one Durable Object with SQLite) stores accounts and works out all progress from reported races. It rejects locked
  levels, impossible times and more racing than time has passed. The race itself runs on the player's device, so a
  determined cheat can still report a believable win.
- `Room` (one per code) checks who joins, stamps their account name and relays messages. One player's page hosts the race.
- Passwords are stretched in the browser (PBKDF2, 600,000 rounds), then salted and hashed again. There is no email, only a
  recovery code.
- To point the Android app at the server: `gradle assembleDebug -PgameServer=https://your-address.workers.dev`.

Without the server the game still plays solo. The published claude.ai page uses the artifact `room` capability for friend
races, and two tabs on `localhost` connect through `BroadcastChannel`.

## Opening film and adverts

The film that plays when the game opens is drawn live by `INTRO` in `game.js` (the studio's logo video from `web/`, then 16 seconds, tap to skip, replay under How to
play). It does not start by itself for people whose device asks for reduced motion. The same code renders 26 second advert
videos with an end card, the studio logo and sound:

    node video/render.js OUTDIR vertical   # 1080x1920, also: wide (1920x1080), square (1080x1080)
    node video/render.js OUTDIR vertical 1.5,8.2,15   # just stills at these seconds

`video/logo.py ORIGINAL.mp4 OUTDIR` made `web/studio.mp4` and `.webm` from the studio's own animation.

This needs Playwright and an ffmpeg with libx264.

## Store listing

`store/index.html` holds the texts, answers and steps for the App Store and Google Play, and `store/privacy.html` is the privacy
policy. Keep both true when the game changes. `node store/shots.js OUTDIR` takes the store pictures from the running game.

## Tuning

`rules.js` has `LEAGUES` (point thresholds and rewards), `COST` and track lengths. The top of `game.js` has `RACES` (track themes and hazards), `LEVELS` (how speed, damage, toughness and length grow), `ITEMS`, `KINDS` (rival stats), and `UPS`.

For automated play-testing, call `oneInAMillion.begin()`, set `oneInAMillion.G.bot = 1`, then call `oneInAMillion.step(1/60)` in a loop.
