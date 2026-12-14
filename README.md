# bellwater-ledger

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/abbinaruto/bellwater-ledger/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/abbinaruto/bellwater-ledger/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Bellwater Ledger** — a fishing game on a lake that drowned a village chapel. The bell still tolls under the water at dawn and dusk, and that is when the rare fish stir. Cast from the dock at four spots (Reed Shallows, the Sunken Chapel, the Millrace, the Moonlit Deep), read the nibbles on the bobber, strike inside the bite window, then fight the fish on tension: hold to reel, release on the surge, or the line snaps. Sixteen species each keep their own hours, weather, favourite bait and depth — from Copper Minnows to the Bell Wraith and the Drowned King — and every catch is counted in the ledger with its size, best and worth. Earn coins, fulfil the village kitchens' daily contracts, and spend them in the dockside shop on rods that reach deeper water, line that holds more tension, five baits, and new spots. Weather rolls through (rain wakes the surface, fog emboldens the rare ones, wind pushes the cast), the clock turns the sky through dawn, day, dusk and night, and every sound — cast, plop, bite, reel, catch chime, the drowned bell itself — is synthesised in WebAudio. No build step, no network, no library: plain canvas and ES modules, split into data, state, fishing, render, ui and audio.

Controls: hold mouse/Space to charge a cast, release to throw; click/Space to strike on the bite; hold to reel, release on the surge. **B** shop, **L** ledger, **Q** contracts, **1–4** travel, **Tab** cycle bait, **M** mute.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Hand-in check (copies `game/` + `screenshots/` and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
