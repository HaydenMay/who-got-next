# The Rec: first playable candidate, implementation checklist

Base: origin/main `003c308`. Branch: `review/rec-circuit`. Scope: one new Circuit place on The Park's flow and the existing map art.

1. **Progression (device-local, versioned).** `localStorage['wgn-progress'] = {"v":1,"unlocked":["rec"]}`.
   - Reads are validated: anything unknown, malformed or from another version means locked.
   - A write is checked by reading it back. A failure is reported on the clear screen; the unlock still holds in memory for this page.
   - No active-run save, accounts or currency.
2. **Unlock rule.** Only a verified Park clear unlocks The Rec: three counted wins, each started from the Circuit pregame. A Park loss, an abandon, Quick Game or a Rec clear never unlocks anything. Night Court stays locked.
3. **Rec run.** `CIRCUIT.start('rec')` works only when The Rec is unlocked. It always starts the original quick-play trio.
   - Three Rec trios; first to 7, win by 2 (CFG); Blue starts; a loss ends the run.
   - Recruit or keep after wins 1 and 2, exactly as in The Park.
4. **Roster invariants.**
   - No leak between runs, Park and Rec, or Quick Game: leaving restores the quick-play snapshot.
   - A swap that would put a duplicate stable identity (`name`) on your team is refused.
5. **Tendencies (hidden).** Each Rec trio carries a bounded profile. Each value is a multiplier clamped to `CFG.recLeanMin..recLeanMax`:
   - on Red's existing hidden plan weights;
   - on the existing tagged pool's screen and none weights, Red only.

   Same legal reads and the same one-draw-per-possession rule. No scripts, forced passes or rating inflation: Rec trio rating means sit within The Park's range.
   - **Screen Team:** Cut to the Rim plus more screens.
   - **Spacers:** Space, pops and kick-outs.
   - **Wall Up:** No Threes, fewer screens. It helps less inside, which is the existing No Threes tradeoff.
6. **Map.** The Rec's label shows Available or Locked from the saved progress. Add one "Enter The Rec" button, shown only when unlocked. Only one run can be active at a time. Night Court stays a Locked label.
7. **Tests first** (`tests/rec-circuit.test.cjs`): progression, reload and failure; Park loss and abandon never unlocking; Night Court; the Rec run, rules and recruit; invariants and duplicates; tendencies bounded and data within the band.
8. **Evidence.** Matched seeded Red possessions in the game loop, per Rec team. A phone-size screenshot of the map and Rec pregame, or replay steps.
9. **Handoff** for Codex's local navigation/postgame candidate: the API and DOM ids touched, with no UI replaced.


> 2026-12-14: The Rec's in-order three-game flow is superseded by the campaign experiment (local picker + single-game boss); see `docs/superpowers/specs/2026-12-14-rec-campaign-design.md`.
