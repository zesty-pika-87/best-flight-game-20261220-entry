# SENJA NUSANTARA — Volcano Mail Run

[![make.fun bounty](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/zesty-pika-87/best-flight-game-20261220-entry/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/zesty-pika-87/best-flight-game-20261220-entry/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)

A sunset flight game over a volcanic archipelago. You pilot a little
amphibian mail plane — chase view, pontoons, blinking nav lights — through
golden rings over the strait, past a smoking volcano, a harbour town
lighting up for the night and a lighthouse rock, then flare onto the lit
island runway before dark. Fuel, hull and crosswind turn every sortie into
decisions: throttle discipline, stall margin, and how gentle your flare is.

## Missions

1. **Volcano Mail Run** — five parcels, five rings, land on Pulau Api.
2. **Medevac Senja** — medicine for the island clinic: low rings, tight
   fuel, a par time that bites.
3. **Angin Selat** — a strong strait crosswind; hold your bank, save fuel,
   flare softly.

## Controls

- `A` / `D` or `←` / `→` — bank
- `↑` / `↓` — pitch (climb / descend)
- `W` / `S` — throttle up / down (mouse wheel works too)
- Hold the mouse and move — steer toward the cursor
- `1` / `2` / `3` — pick a mission, `Enter` — fly, `P` pause, `R` restart,
  `T` menu

Watch the slim glass HUD: ALT, SPD and HDG up top, fuel / hull / throttle
gauges, an archipelago minimap and an objective arrow. The landing debrief
grades alignment, sink rate, bank and speed — a perfect flare pays.

## Run it

Static files, no build step, no network requests, sound synthesised with
WebAudio:

```sh
node serve.ts
# open http://localhost:8080
```

Or serve `game/` with any static HTTP server and open `index.html`.
Deterministic screenshot staging lives at `?shot=cover|title|flare|end`.

## Structure

One job per file under `game/src/`:

- `config.js` — sunset palette, flight envelope, scoring weights
- `world.js` — archipelago, missions, rings, runway, terrain height
- `flight.js` — throttle/bank/pitch model, stall, wind, ring capture,
  landing verdict
- `render-terrain.js` — sky, glittering sea, faceted islands, volcano
  smoke, harbour lights, lighthouse, boats, rings, lit runway
- `render-plane.js` — the amphibian mail plane, prop blur, nav lights
- `hud.js` — slim ALT/SPD/HDG strip, gauges, minimap, objective arrow
- `screens.js` — title mission cards and the landing debrief
- `input.js` — keyboard and mouse controls
- `audio.js` — synthesised engine, wind, ring chime and touchdown
- `shots.js` — deterministic screenshot staging
- `main.js` — fixed-step loop tying it together

`main.ts` at the root hands the entry in: it copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
vendored make.fun library. MIT licensed.
