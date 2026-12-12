# The Drowned Atlas — make.fun best maze game entry

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/yp295/the-drowned-atlas/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/yp295/the-drowned-atlas/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

Six kingdoms drowned, and their roads went dark. Wren, apprentice
cartographer, walks the flooded corridors with a lantern and a blank
atlas: every corridor her light touches is inked onto the parchment
map beside her, and at the far end of each realm a beacon waits to be
relit. A maze game for the desktop browser, played offline from static
files — entry for the [make.fun best maze game bounty](https://make.fun/bounty/best-maze-game-20261212-1200).

## The six realms

1. **Brinewood Shallows** — where the kelp roads begin
2. **Emberdeep** — the foundry under the waves, bramble and slag
3. **Frostveil** — a cathedral of held breath
4. **Gilded Hollow** — the vault that flooded upward, two tide gates
5. **Starfall Observatory** — where the sky came down, and the dark is total
6. **The Drowned Throne** — the last light of the old coast

Each realm is bigger, darker and better guarded than the last. Realms
unlock in order; every run is timed and counted against the realm's
par, and finishing earns 1–3 atlas stars plus a saved best time.

## How a run works

- **The map fills as you go.** Lantern light reveals corridors by true
  walking distance (it does not leak through walls) and inks them onto
  the parchment map forever. The beacon is always marked on the map,
  and its light pillar shows through the fog.
- **Lantern oil.** Sprinting (Shift) burns oil; a dim lantern reveals
  and inks less map. Oil flasks in dead ends refill it.
- **Ink stars and the golden thread.** Gather ink stars, then spend 3
  (H) on a golden thread: a few seconds of true path to your next
  objective, drawn in the world and on the map.
- **Brass keys and tide gates.** Gates bar the road to the beacon; the
  key always hides in a branch you can reach first.
- **Wardens.** Drowned harbour-keepers patrol their rounds and chase
  when you come within earshot. Caught costs a heart and 5 seconds,
  and washes you back to the last gate you opened. Three hearts a run.
- **Bramble** stings for +3 seconds; the hidden **compass rose** in
  each realm is worth 500.

## Controls

- **WASD / arrow keys** — walk (hold to keep going)
- **Mouse click** — click an inked corridor and Wren walks the path;
  panel buttons work too
- **Shift** — sprint (burns lantern oil)
- **H** — buy the golden thread · **P** — pause · **R** — restart
- **M** — sound on/off · **Esc** — pause / back to the atlas
- **1–6** on the atlas screen — open a realm

## Play it

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts
# then open http://localhost:8080
```

No network, no build step, no libraries: hand-written canvas rendering
and synthesised WebAudio harbour bells. Progress (unlocks, best times,
atlas stars) is kept in `localStorage`.

## Source map

- `game/src/realms.js` — the six realms: names, palettes, difficulty
- `game/src/maze-forge.js` — seeded maze carving, gates/keys placement,
  BFS pathfinding
- `game/src/ink-map.js` — lantern reveal, the filling map, golden
  thread, scoring
- `game/src/wardens.js` — patrol and chase behaviour
- `game/src/render-realm.js` — world, parchment panel, atlas screen
- `game/src/sound-bells.js` — synthesised bells and chimes
- `game/src/main.js` — game loop, input, rules
- `game/src/shots.js` — autopiloted screenshot scenes (`?shot=cover`…)
- `main.ts` — hands `game/` + `screenshots/` in and writes the dossier

Built for the make.fun bounty above; screenshots in `screenshots/` are
real frames of autopiloted runs (cover: Brinewood mid-run with a warden
in the lantern light; then the atlas, the golden thread in Starfall,
and Emberdeep relit).
