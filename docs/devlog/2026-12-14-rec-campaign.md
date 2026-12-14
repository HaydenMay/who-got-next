# 2026-12-14 · The Rec campaign experiment (review candidate)

**Base:** `main` at `e7f31445d38ac7728afe14358ab08aedc0017971`. Local branch `review/rec-campaign`; not pushed or deployed. Design: `docs/superpowers/specs/2026-12-14-rec-campaign-design.md`.

## Code

- `src/config/circuit.js`: Rec locals gain a short blurb. Adds `rec.qualify` (2), the boss trio, and the Rec copy.
- `src/ui/circuit.js`:
  - pure `CIRCUIT.choose(id)` and `CIRCUIT.recState()`;
  - a Rec branch in `gameOver`, `canSwap` and `advance`;
  - new views: Rec intro, `rec-pick` chooser, and Rec loss/clear copy with Restart The Rec.
  - The Park's code paths are unchanged.
- `src/ui/home.js`: Enter The Rec resumes an active attempt at its chooser, offer or result.
- `src/styles.css`: a few chooser rules that reuse `.recruit-card`.

## Tests

`npm test`: 260/260. The new `tests/rec-campaign.test.cjs` has 10 tests, written failing first. Five existing Rec tests and one roster test were updated from the superseded in-order Rec flow to picking a local first.

## Browser check

Exact Pages build (`player-roles --playtest`, SHA-256 `6efb923ef072408857f34c27977d1bca03a9f26996759f5d45f3651c471527aa`), real Chrome with SwiftShader, 390×844 and 375×667. The whole run uses real taps with seeded game outcomes:

1. Home → Rec intro → Start → chooser.
2. Local → pregame → tipoff → win → keep.
3. Second local → win → recruit.
4. Qualified chooser → boss tipoff → loss.
5. Restart: entry trio, gates cleared, Rec still unlocked.

No document scroll at any step, including gameplay, and no page errors.

## Caveats

- **Pre-existing on `e7f3144`:** in emulated touch, tapping Home "Circuit" with The Rec unlocked lands on the Rec intro instead of the map. It looks like a ghost click onto Enter The Rec. It is unverified on a physical phone and not changed here.
- **Untested:** physical iPhone Safari; the boss's difficulty in real play (only seeded outcomes were used).

### Challenge screen revision
The Rec opens with a one-line rule and the actual boss trio rendered from the shared player model. Local cards show only a team name and basketball hook. Lock and check icons replace repeated status copy, with accessible labels. The boss gate, recruiting, and run reset rules are unchanged. Chrome checks used 320×538 and 390×844 portrait viewports and seeded game results; 261 automated tests passed.

### Boss unlock reveal
Once two local wins are in, The Board Room takes over the chooser with its full trio and a short entrance. The optional local remains immediately below the boss button. Reduced Motion shows the same scene without the entrance. No scoring, recruiting, or unlock logic changed.

### Bulletin board + on-court boss reveal

Applied from the exact series `wgn-rec-boss-reveal-baseline.patch` (sha256 `5ef5b1ae…`) onto main `e7f3144`, then revised on top.

**Board and flyers**
- The Rec chooser is now a pinboard with three printed flyers (slash, arc and bricks marks) and an ink-stamped "Beaten" state.
- A locked mystery boss flyer shows two progress marks. The old intro screen that named the boss is gone.

**Tap flow**
- A flyer tap zooms about 300 ms, then opens the pregame with one scouting line:
  - Cutters: "Cuts hard off back screens"
  - Spacers: "Spreads the floor for threes"
  - Wall: "Packs the paint, dares you to shoot"
- Back returns to the board. A double tap launches once. Reduce Motion goes straight to the preview.

**Boss reveal**
- The Board Room stands on the Rec court using the real roster rig and its own renderer. Mason dribbles, Pike shifts his weight, Hinge folds his arms.
- The loop stops when the board is hidden. There is a still and static fallback.

**Scope**
- The pregame picks up a Rec-only warm accent.
- No changes to ratings, AI, controls, run rules or unlock storage. Park and Quick Game are unchanged.

**Tests.** `tests/rec-board.test.cjs` (6 tests); Sage's challenge-UI test updated to match the board.

**Browser check.** Real Home → Rec at 320×538 and 390×844 (plus Reduce Motion), in Chromium/SwiftShader.
- No page errors and no page or gameplay scroll. The qualified board fits 320×538.
- The boss stage changed no game state or scene.
- Play boss game started Mason/Pike/Hinge.

**Caveats**
- Physical iPhone Safari is not tested.
- The pre-existing touch ghost-click from Home "Circuit" is unchanged.
- At 320×538 the existing gameplay "Ball in · pass first" label sits close to the joystick. This is pre-existing and not touched here.

## The Park board
Extended the challenge-board presentation to the second playable venue without making its rules match The Rec. The Park uses an outdoor fence board, with only the next opponent playable and completed flyers stamped. The flyer transition and matchup scouting line are shared. Three straight wins still open The Rec, loss still ends the run, and the existing recruit flow is unchanged. Night Court is still unavailable and uses a drawn lock on the map. Verified all three Park matches with seeded outcomes at 320×538 (Reduce Motion) and 390×844 (animated), plus 268 automated tests.
