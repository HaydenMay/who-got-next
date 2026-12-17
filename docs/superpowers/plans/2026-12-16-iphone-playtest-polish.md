# iPhone playtest polish: plan, decisions and verification (2026-12-16)

**Status:** Implemented for review on `review/iphone-playtest-polish`, starting from main `308d673`, which carries the Crew Locker and its armband/headband preview. It is not on main or live Pages. Fixes 1–4 were pushed first (`c7e2cd8`). Prototypes 5 and 6 follow, off by default. The canonical status line is in `docs/superpowers/specs/2026-12-14-rec-campaign-design.md`.

## 1. Home and Circuit entry

- **Home:** one primary **Play**, with **Crew Locker** below it, reachable as before.
- **Play** opens a picker (`#modeScreen`). It never scrolls and has a compact top-left Back.
- **Continue** (shown only when there is something to continue):
  - It resumes this tab's live run, or the saved run, straight to its screen (offer, board or selected pregame) with no map detour.
  - With no run, it reopens an unfinished Park draft at its next pick.
- **Start New Run** always starts at The Park, even with every court unlocked.
  - Draft builds throw away any pending Park draft and deal a fresh one.
  - It asks first if there is a saved run, a live run in this tab, or an unfinished draft. Cancel changes nothing.
  - A saved run is only replaced by the new draft's third pick, using the existing replace-at-final-pick rule.
  - A live in-memory run is put down without touching its checkpoint (`CIRCUIT.release()`).
  - Classic builds start the Classic Park run in place of the saved one.
- **Court Map** is the existing map, kept for direct court entry: continue a court, Classic replays, or a Classic draft pending at a later court. Its Back returns to the picker.
- **Quick Play** is renamed from Quick Game. It is blocked while a Circuit run is live, and its line says why.
- **Decision:** "always fresh" means a new seed every time Start New Run is confirmed. An untouched pending draft (no picks yet) is replaced without asking. That lets a player re-deal the Park draft as often as they like. Flagged for Hayden; it is one line to keep a zero-pick draft instead.

## 2. Cards, pregame, Back

- **Draft and recruit cards:**
  - Portrait, name, archetype and ratings are separate sections that share their heights across a row (CSS subgrid; reserved heights where subgrid is missing). A two-line MOVEMENT SHOOTER or BOX-OUT SPECIALIST no longer pushes that card's ratings below a POPPER beside it.
  - The six ratings are one line each (label left, value right) in the fixed order, with no clipped labels at 320 px.
- **Pregame Your team / Opponent tabs:**
  - All six ratings, with full names (Jump Shooting, Finishing, Defense, Rebounding, Speed, IQ), in two columns with bars.
  - The archetype line is the player's real draft label (the one on his draft card), not the old AI role name ("Average" for a Quick Slasher).
  - Quick Play's authored three-rating roster shows the same six rows, with a dash for the ratings it doesn't have.
  - The face-off tiles use the same label.
- **Back** is a compact top-left control in the title row: small to see, at least 44 × 44 to tap.
- **Play** is pinned to the bottom, so it can't be pushed off screen. At 320 × 568 it fits with nothing scrolling. Before this change it sat below the fold there.
- **Recruit screen at 320 × 568:** it now fits exactly (568/568). Before, it overflowed by 14 px.

## 3. Scouting copy, names and boss wins

- **What was wrong:**
  - Park crews' authored lines describe their authored players ("Elite shooting, size, and a lockdown wing"). Draft runs play those crews with generated players.
  - The pregame showed generated players under old role names.
- **What changed:**
  - A crew of generated players with no hidden plan now prints its real lineup, by the labels its cards use, on its flyer and in the pregame scouting line. These are the three Park crews, The Kings included, in draft runs. Example: "Popper, 3&D and Inside-Out Scorer".
  - Rec and Underpass locals and both bosses keep their authored lines. Those lines describe the hidden plan the AI plays, which the draft never changes.
  - Crew names, ids, boss identities, generation and feats are unchanged. A test checks over 400 seeds that every authored role keeps a player led by that rating, so the names stay true.
- **Boss wins (report only, unchanged):** no recruit offer ever follows a boss win.
  - `crewGameOver`: The Kings is the third Park win, which reaches `run.wins >= N` and goes to `crewAdvance()`. The Board Room's `picked === 'boss'` also goes to `crewAdvance()`. Deadbolt goes to `finishClear()`.
  - `campaignGameOver` (Classic): the boss branch sets `over: 'cleared'`.
  - Offers are only created for local wins (`run.offer = {after, from: picked}`). The bosses aren't in the generated crew lists that recruits come from.
  - A test pins this down.

## 4. Live note

- Routine play-by-play is now quiet in the note (`TEXT.quietMsg`): Red resets, drives, pull-ups, swings, kicks, outlets, catches, open looks, late clock, and "Pass in motion".
- These stay:
  - Shot feedback: Red's shot open or contested, makes, misses, rebounds, steals.
  - Prompts: check ball, pass first, clear it, shot-clock violation, pass confirm, cut-off.
  - The result, score and clock.
- **Display only:** `g.msg`, the sim and the AI are unchanged. The v0.17 parity test still compares the full game state frame by frame. Its HUD check filters only these exact strings.

## 5. Prototype: pump fake (`?pumpfake=1`, or `#pumpfake`)

- A Shoot release before `PROTO.pumpFakeMs` (160 ms) after the press cancels the shot. Without the prototype, that release is the accidental airball. It leaves no flight, no ledger release (so no shot or feat event) and no recovery.
- After a fake, the handler has picked up his dribble (`g.faked`):
  - The stick and keys no longer move him; they turn him in place (pivot).
  - He can pass or shoot. Another very short tap fakes again.
  - A pass, possession change, dead ball, check or new game clears the fake.
- It works the same for touch (the Shoot button's pointer events) and keyboard (Space down/up). Pointer cancel is never a fake. Drill mode never fakes.
- No defense AI file is changed (`ai.js`, `plan.js` and tuning are untouched).

## 6. Prototype: full-height court (`?overlay=1`, or `#overlay`)

- **Layout:**
  - The stage fills the visible viewport (`visualViewport`/`innerHeight`; Safari's bars stay). The page never scrolls.
  - The court band, the 2D overlay and touch surface, keeps the game's aspect at full width. In landscape it is full height. It sits a little above centre.
- **Rendering:**
  - The 3D view renders the whole stage with a view offset around the unchanged camera. The band shows exactly the shipped framing; above it is more venue, below it the near floor under the thumbs.
  - Projections, taps and labels never see the offset, so the carrier label, meter and taps stay in band coordinates.
- **Overlay:**
  - Header (score, rules, pause) and the note float on top. Pass and Shoot sit bottom-right inside the safe areas.
  - The existing stick zone covers the bottom-left. Touches pass through everywhere else.
  - On narrow phones the game name gives way so score, rules and pause fit one row.
- Both prototypes can run together (`#pumpfake-overlay`).

## Verification

- **`npm test`:** 455 / 455 (431 on main). The suite runs on the default build and checks the source files directly.
  - New test files: `play-picker`, `iphone-polish`, `pump-fake` and `court-overlay`.
  - Updated to the intended new behavior: `circuit-save`, `home-map`, `crew-circuit`, `early-home`, `pregame-roster`, and the parity HUD filter.
- **Production preset build:** `npm run build:preset -- player-roles --playtest` (the Pages build).
- **Headless Chrome (SwiftShader), real entry points, 390 × 844, 320 × 568 and 844 × 390:**
  - Home, picker, draft, Park board, all three matchup tabs, gameplay, recruit offer and Court Map round trip.
  - Draft save/resume across reloads (2 picks, reload, Continue draft, 3rd pick, win, reload, Continue).
  - Locker opens and closes from Home. Quick Play is blocked during a run.
  - Pump fake with real touch and Space, on and off.
  - Overlay on and off: no page scroll; one-finger stick moves the carrier; two fingers (stick held plus Shoot) shoot.
- **Preview:** `tools/preview-isolate.mjs` wraps the Pages build so every storage key is prefixed `wgn-preview:`. It was checked on the same origin as a live save: the preview starts empty and the live keys are byte-identical afterwards.

## Not verified

- No physical iPhone. Safari's dynamic toolbar, the home indicator, notch safe areas, rubber-banding and real multitouch timing are untested. Headless Chrome only emulates them.
- The full-height court inside a framed preview (an artifact page in the Claude app) is not the same as Safari full screen. Judge it at a direct URL.
- Landscape keeps its existing scrolling on the draft, pregame and recruit screens. Pregame Play now stays pinned there.
- The pump fake threshold (160 ms) and the band position (42% of the slack above the court) are first guesses.
