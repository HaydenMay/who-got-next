# 2026-12-11 · Ease into movement after a catch (aim-pass preview only)

Base: `preview/stick-aim-pass` at `263723c`.

## Change
In the private stick-aim mode (`?passButtons=aim`), a completed Blue pass now starts the receiver's speed ramp. That includes the mandatory first pass.
- He moves on the very first frame at `catchRampStart` (0.6) of his requested speed.
- His speed rises linearly to full over `catchRampTime` (0.15 s).
- The clock starts at the catch and runs whether or not he moves, so a player who waits never gets a late ramp.
- It only scales speed: no added input delay, no steering change, no gate on shooting or passing.
- The ramp is cleared on a possession change, a dead ball, a change of control, or when it runs out.

Both values are in `tuning.js` (stick section). The held-stick handoff is unchanged.

Not touched:
- defense and Red movement;
- shots, check, clear and rebound rules;
- steals;
- post-shot recovery;
- the two-button comparison;
- the default game (its state snapshot is still identical to v0.17).

## Measured: same sequence, before vs after
Full stick in open space after the mandatory first pass, px/s per 60 Hz frame:

| Frame | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Before | 165 | 165 | 165 | 165 | 165 | 165 | 165 | 165 | 165 | 165 |
| After | 99.0 | 106.3 | 113.7 | 121.0 | 128.3 | 135.7 | 143.0 | 150.3 | 157.7 | 165 |

- **Partial stick (−25 px):** 47.9 before; after, 28.7 → 47.9 over the same frames. That's the same 60% share as a full stick.
- **The catch of a second pass:** matches the first pass exactly.

## Tests
`tests/catch-ramp.test.cjs`, 5 tests:
- the full-stick ramp frame by frame, the handoff intact, and the direction unchanged;
- a partial stick ramps proportionally, and a later pass ramps the same way;
- after 200 ms of waiting the receiver moves at full speed at once, and a touch at 100 ms continues the same ramp;
- a steal, a dead ball and a possession change don't carry it, and the default game and the two-button comparison never ramp;
- a quick shot and a quick re-aimed pass work right after the catch.

`npm test`: 198/198 (193 on the base, plus 5). The player-roles build passes.

## Caveats
- Measured in the test harness at a fixed 60 Hz step. A real device's frame timing will make the steps uneven, but the 150 ms total holds.
- The ramp starts at the catch, not at the first touch, on purpose: a player who waited still gets full speed at once. So a touch at 75 ms starts at about 80% speed, not 60%.
- No playtest on a physical phone yet.
