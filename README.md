# Gardenkeeper — plant, water, harvest
[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/qyhchy999-jpg/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/qyhchy999-jpg/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

A tiny original gardening game that runs offline in a desktop browser from its
own static files. You are the keeper of a 6×4-bed garden through a whole year
of four seasons. Plant seeds, keep the soil moist with your watering can, and
harvest ripe crops for coins — before they wilt.

## How to play

- **Move** with WASD / arrow keys, or click anywhere to walk there. Your
  gardener always carries the watering can.
- **SPACE (or E)** on a bed does the sensible thing: plant a seed on bare
  soil, water a thirsty crop, harvest a ripe one, or clear a wilted one.
- **1 / 2 / 3** pick Lettuce, Tomato or Pumpkin seeds; click a seed card in
  the right panel to pick it, or its **+** button to buy another seed.
- **N** ends the day. **R** restarts. **M** mutes the sound.
- The **well** (bottom left) refills your can — stand close and press SPACE.
  The can also gains a little water every morning.

## The seasons decide what to plant

A year is 20 days: Spring, Summer, Autumn, Winter, five days each. Crops grow
only on moist soil, and moisture carries into the next day, so watering late
still pays off tomorrow. Each season pays **double** for one crop — Lettuce in
Spring, Tomato in Summer, Pumpkin in Autumn — while Winter halves every value
and slows growth. A ripe crop left unharvested for a day wilts and must be
cleared. The choice that matters is always the same: what to plant now, and
what the season rewards.

- **Lettuce** — 24s to grow, 6 coins. Fast and cheap.
- **Tomato** — 42s to grow, 14 coins. The steady earner.
- **Pumpkin** — 66s to grow, 30 coins. A slow giant.

## Run it

```sh
node serve.ts
# open http://127.0.0.1:8080 — no network request, no build step
```

Hand it in (writes `game/`, `screenshots/` and `dossier.json` to `/output`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page; `game/src/main.js` — loop and screens
- `game/src/config.js` — crops, seasons, tuning; `random.js` — seeded RNG
- `game/src/state.js` — game state; `crops.js` — plant/water/grow/harvest/wilt
- `game/src/seasons.js` — calendar and season bonuses; `input.js` — keys + mouse
- `game/src/gardener.js` — movement, the can in hand, context actions
- `game/src/render.js` — all canvas drawing; `shots.js` — `?shot=` poses
- `game/src/sound.js` — tiny synthesised WebAudio bleeps, no audio files
- `main.ts` — the hand-in program; `serve.ts` — local static server
- `screenshots/` — four real renders of the game; `shots.json` — their poses
