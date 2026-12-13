# sunhook-lagoon

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Bbbgtech/sunhook-lagoon/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Bbbgtech/sunhook-lagoon/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Sunhook Lagoon is a bright little fishing game drawn entirely in code. Cast into turquoise water from a wooden pier, watch a fish circle and nibble your bait, strike on the real bite, then play the tension line through telegraphed surges until the fish gives in. Twelve species with rarities hide across three spots (Coral Pier, Mangrove Shade, Deep Channel) and five times of day, and where you cast, when you cast and what bait you use all change what bites. Sell catches for coins, fill the field journal, and upgrade rod, line and bait in the tackle shop: gear widens cast sweet spots, calms line tension, speeds bites and lures rare fish. Synthesized WebAudio sounds, keyboard, mouse and touch controls, progress saved in localStorage. No network, no build step, no image assets.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

The entrypoint the grader runs is `main.ts`: it copies `game/` and `screenshots/` to `/output` (or `MAKEFUN_OUTPUT_DIR`) and writes `dossier.json`.

## Layout

- `game/index.html` - page shell and HUD markup
- `game/src/data.js` - species, spots, day phases, tackle tables
- `game/src/state.js` - save game and derived tackle effects
- `game/src/render.js` - the lagoon scene painter (sky, water, pier, angler)
- `game/src/fishart.js` - procedural fish drawing shared by scene, catch card and journal
- `game/src/ui.js` - HUD, spot cards, catch log, journal, shop, gauge
- `game/src/audio.js` - synthesized WebAudio sounds
- `game/src/main.js` - game loop and state machine

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
