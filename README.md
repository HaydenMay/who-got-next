# Who Got Next

3v3 half-court streetball for phones: first to 7, floating-stick movement, hold-and-release shooting, Red AI that reads your defense. Plain browser JavaScript, with no framework and no dependencies (runtime or dev). Three.js r128 is loaded from cdnjs at runtime for the 3D view; if it doesn't load, the game falls back to 2D.

Version 0.18 is the v0.17 game restructured as a repo. **Gameplay is identical to v0.17**, and `tests/parity.test.cjs` proves it.

## Run, build, test

Needs Node 20+ for the build and tests. The game itself needs nothing.

| what | command |
|---|---|
| play from source | open `index.html` in a browser (no server needed) |
| play another preset | `index.html?preset=tight-deep` |
| standalone phone file | `npm run build` → `dist/who-got-next.html` (one self-contained HTML; AirDrop / Files on iPhone) |
| standalone with a preset baked in | `npm run build:preset -- tight-deep` → `dist/who-got-next-tight-deep.html` |
| tests | `npm test` (builds, then runs `tests/*.test.cjs` with Node's built-in runner) |
| regenerate the tuning reference | `npm run docs` → `docs/TUNING.md` |

There are no npm packages to install. `package-lock.json` is committed and lists none.

## Where things live

```
src/config/        ALL data. Edit here, never in game code.
  tuning.js          gameplay knobs, grouped: match, shooting, movement, defense, rebounds, app.
                     Each knob has a unit, a safe range and a description; these defaults ARE the v0.17 baseline.
  presets.js         named override sets on top of v0.17 (+ which one is active)
  colors.js          every color (UI via CSS variables, 2D, cues, meter, stick, 3D scene)
  layout.js          sizes/offsets/fonts for everything drawn on the 2D canvas (presentation only)
  court.js           court geometry: size, rim, arc, home spots, bounds, painted lines
  roster.js          the six players' looks + the reserved `ratings` slot
  visuals.js         3D camera/animation settings
  text.js            every player-facing string
  resolve.js         merges preset over defaults, validates, exposes CFG / COLORS / LAYOUT / COURT / VIS / ROSTER
src/core/          shared state, DOM handles, math helpers
src/game/          the simulation: flow.js (match rules), shot.js, ai.js, rebounds.js, update.js (one step)
src/render/        draw2d.js (overlays + 2D fallback), gl3d.js (Three.js view: reads game state only)
src/input/         touch / mouse / keyboard
src/ui/            HUD, menu, theme (colors → CSS variables)
src/main.js        frame loop + boot
src/styles.css     layout CSS. Every color is a var(--…) from colors.js
tools/             build.mjs (single-file build), gen-docs.mjs, config-node.mjs (loads config in Node)
tests/             harness.cjs, parity / override / config tests, fixtures/ (the original v0.17 file + its config snapshot)
docs/TUNING.md     generated table of every knob: unit, safe range, v0.17 value, shot windows in ms
```

Files are classic scripts loaded in order (see `index.html`). That's why `index.html` opens straight from disk and the build is plain concatenation.

## Changing the game: presets

**Don't edit the defaults in `tuning.js` to try something.** Add a preset that lists only what changes:

```js
// src/config/presets.js
WGN.presets = {
  'v0.17': {},                                            // baseline, locked by tests
  'tight-deep': { shooting: { shotWinDeep: .06 } },       // 138 ms → 110 ms deep green
  'faster-feet': { movement: { stickMaxSpeed: 180 } },    // court units per second
  'night-meter': { colors: { meter: { track: '#000', green: '#00ff66' } } },
  'my-jerseys': { roster: { 0: { jersey: 23 } } },
};
WGN.ACTIVE = 'v0.17';   // or load the page with ?preset=tight-deep
```

Sections are the tuning groups (`match`, `shooting`, `movement`, `defense`, `rebounds`, `app`) plus `colors`, `layout`, `court`, `visuals`, `roster`. To make a preset the default, set `WGN.ACTIVE`. Defaults stay v0.17, and every preset is a readable diff from v0.17.

### Units that trip people up

- **Shot windows (`shotWin*`, `heaveBand`) are HALF-widths on the meter**, not milliseconds. Total green time = `2 × value × meterTime × 1000`. Example: `shotWinDeep: .075` with `meterTime: .92` is **138 ms total**. `docs/TUNING.md` prints the ms for every window.
- **Speeds are court units per second.** The court is 410 × 400 units and a player is ~19 units in radius, so `stickMaxSpeed: 165` crosses the court in about 2.5 s.
- **Stick and tap sizes are CSS pixels** (screen), not court units.
- **`heaveBand`** lists the points *beyond* `shotMaxRange`. The band always starts at `[shotMaxRange, shotWinDeep]`, so changing `shotWinDeep` moves both.

### Validation

A bad preset fails loudly instead of playing wrong. This happens on page load (the error is shown on screen), in `npm run build`, and in the tests. All problems are reported at once, for example:

```
Who Got Next config "mine" is invalid:
 - shooting.shotWinDeep = 0.5: must be 0.005..0.31 meter½
 - movement.stickMaxSpeed = "fast": must be a number (px/s)
 - defense.stickMaxSpeed: unknown tuning name (it lives in movement)
 - need shotWinNear >= shotWinMid >= shotWinDeep >= shotWinMin
```

Checked: types, safe ranges, unknown names or sections, colors being strings, roster shape, and relationships between values (near ≥ mid ≥ deep ≥ min windows, the meter fitting 0..1, auto-fire after the widest green, contest distances, stick dead zone < radius, cutoff window ordering, Red timing order, and so on). The full list is in `docs/TUNING.md`.

## Tests

- **`parity.test.cjs`** runs the original v0.17 file (`tests/fixtures/who-got-next-v0.17.html`) and this build side by side through 3 seeded play sessions (2,100 steps of touches, taps, shots, passes, Red possessions and drills). Every step it requires the full game state, messages, HUD text and canvas draw calls to be identical. It also compares shot windows at 3,120 cases: 195 court spots × 4 shot classes × 4 defender distances. A one-unit change to a Red speed, or a one-digit change to a meter color, makes it fail.
- **`override.test.cjs`** applies one knob (`shooting.shotWinDeep` .075 → .06) through the same override path the game uses. Only windows between the arc and the first heave point narrow (138 → 110 ms at max range). Labels, close/mid/far-heave windows, Red AI, movement, passing and rebounds stay identical, and no other config value changes.
- **`config.test.cjs`** checks that every preset is valid, that the defaults still equal the v0.17 snapshot, and that each bad-value, relationship and roster case produces a clear error.

The harness (`tests/harness.cjs`) loads the built file and takes the same `{preset, overrides}` objects as presets, so a test fixture is a preset, not a copy of default values or a re-implemented formula:

```js
const G = load('dist/who-got-next.html', { overrides: { shooting: { shotWinDeep: .06 } } });
G.run('reset(); update(.5); update(.6)');
G.run("windowFor(g.p[0], 'planted').width");
```

## Player ratings (reserved, not implemented)

Each roster entry has `ratings: null`. The slot accepts `{ three, inside, finishing, defense }` (0–100) and validates it, but **the sim doesn't read it**: every player is identical. A test fails if `src/game/` starts reading `ratings`. When ratings arrive, they should come in as a new preset plus tests, not as edits to the v0.17 defaults.

## Testing on a phone

Run `npm run build`, then send `dist/who-got-next.html` to the phone and open it. It needs internet once to fetch Three.js for the 3D view, and plays in 2D without it. The page footer in the menu shows `Graphics: 3D` or the fallback reason.


### Gameplay camera

All courts and modes share the gameplay follow camera defined in `src/render/camera-pose.js`.
The default is follow on, 20° downward tilt, 130 height, 45° field of view and 260 follow distance.
New venues inherit it automatically. Keep the camera separate from venue art; do not add per-court
defaults. In-game cinematics may use their own cameras. Use `?cam=overhead` for comparison or
`/camera/` for Camera Studio; Studio adjustments do not change production defaults.
