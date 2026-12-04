# makefun-space-exploration-game

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/xtab6/makefun-space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/xtab6/makefun-space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**ASTRAEUS SURVEY** — an original 2D space exploration game. Pilot the survey skiff *Kestrel* across a living sector: thrust with real drift, click to set a course, and scan all eight worlds — desert Vesska, ocean Ilya-2, volcanic Korvath, ice Pellin, ringed giant Ostara, jungle Mirell, cratered Tarsis, storm-wrapped Nhal — gathering helium-3 while fuel drains and Helios Prime throws solar flares at you. Thread two rock belts, log three anomalies (The Choir, the Derelict Ark, the Shard Field), refuel at Relay Kestrel and Outpost Meridian, and bring the sector home: survey all eight worlds to complete it.

## Run it

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

Or play the game directly — it is plain static files, no build step:

```sh
python3 -m http.server 8080 --directory game
# open http://localhost:8080 in desktop Chrome
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.

## How to play

- **WASD / arrows** — thrust (with inertia and drift)
- **Click** — set a course; click a world to fly there and scan it
- **Hold E** — scan a world in range (surveys it, banks its helium-3)
- **P** — pause · **M** — mute · **R** — fly again after the end

Fuel drains while thrusting and double during a solar flare; stations refuel you on approach. Rocks cost 8 hull a hit — lose the hull and the Kestrel is down. The discovery log (right panel) records every world and anomaly you find, with its story.

## Files

- `main.ts` — the entry program: copies the game and screenshots to `/output`, writes `dossier.json`
- `game/index.html` — the playable game (Canvas 2D, no libraries, no network requests)
- `game/src/config.js` — sector data: worlds, stations, anomalies, belts, tuning
- `game/src/world.js` — sector state, physics, scanning, flares, hazards
- `game/src/render.js` — all drawing: starfield, planets, ship, HUD, log, overlays
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized WebAudio sound effects (no audio files)
- `game/src/shots.js` — the deterministic screenshot scenes (`?shot=1..4`)
- `game/src/main.js` — game loop, states, click-to-fly
- `game/src/random.js` — seeded RNG for the sector layout
- `screenshots/` — four real renders of the game's own code
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

---

<sub>Entered on [make.fun](https://make.fun/?ref=1mhjsanj&utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>
