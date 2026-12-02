# Season's Plot

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/Devin1-tri/seasons-plot-gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/Devin1-tri/seasons-plot-gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

A small gardening game for [make.fun](https://make.fun)'s *Make the best gardening game* bounty.

Ten beds, four seasons, and a basket to fill. Walk the plot, plant a seed, water it before the soil
runs dry, and harvest when it is ripe. A crop that drains its bed wilts; a bed that is harvested
loses some of its richness and recovers while it lies fallow overnight. Each season only takes the
crops that belong in it, so what you plant now decides what the year pays.

## Play it

No build step and no network: it is plain static files.

```
node serve.ts
```

then open <http://localhost:8080>.

## Controls

| Key | Does |
| --- | --- |
| `WASD` / arrows | walk the plot |
| `1`–`6` | pick a seed |
| `Space` / click | plant in the hovered bed (harvests it instead when it is ripe) |
| `E` | water the hovered bed |
| `F` | harvest a ripe bed |
| `S` | sell the basket |
| `R` | refill the can at the well (costs $2) |

## Hand it in

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` into the output directory and writes `dossier.json`
with the kit's `buildDossier`, which is what the judge reads.

## Where the code is

| File | Job |
| --- | --- |
| `game/src/config.js` | every tuning number and colour, in one place |
| `game/src/world.js` | the simulation: beds, crops, water, soil, the day clock, the seasons |
| `game/src/crops.js` | the crop art, one drawing per growth stage |
| `game/src/render.js` | the frame: sky, beds, the gardener and the can, the panels, the calendar |
| `game/src/input.js` | the keyboard and mouse verbs |
| `game/src/shots.js` | the scenes the three screenshots are captured from |
| `game/src/main.js` | the fixed-step loop that ties the rest together |

## Licence

MIT. The competition library `vendor/makefun-game.ts` ships with the kit, unchanged.
