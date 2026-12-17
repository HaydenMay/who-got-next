# The Rec campaign experiment: design and roadmap (2026-12-14)

**Scope:** The original Rec campaign design and the next Circuit milestone. Earlier sections below describe the original slice.

## Next Circuit design and roadmap (2026-12-16)

**Status (2026-12-16, late):** Roadmap step 1 (the carry-your-crew run) and the Crew Locker (step 0) are on main as of `308d673`. Hayden's iPhone playtest fixes are implemented for review on `review/iphone-playtest-polish` (not on main or live Pages): see *iPhone playtest polish* below. Earlier status, kept for history: roadmap step 1 was implemented for review on branch `circuit-carry-crew`; the Crew Locker (step 0 below) was implemented for review on `review/circuit-locker`, which carried step 1 with it (not on main or live Pages; see *Implementation for review* below). Steps 2 and 3 are not started. The live build still drafts separately for each area. The rules below supersede the earlier proposals for a separate Career mode, a court-entry retry, and growth only on court clears.

### Design: one Circuit run, one crew

- Keep the name **Circuit**. A fresh run starts at The Park with the existing three-pick draft (300 total rating points, 75 maximum per starting rating). Carry those exact players and any earned recruits into The Rec and The Underpass. No redraft between courts. Keep Quick Game separate.
- Wins still offer optional recruitment where the matchup allows it: pick from the team you actually beat or keep your crew. Later courts should make higher-tier recruits available, with stronger specialties and meaningful weaknesses. They should not make recruiting compulsory. The original trio with ordinary growth rolls should have a real chance at the final boss.
- A loss anywhere ends the **entire** Circuit run. A new run starts at The Park with a fresh draft; no players, recruits, or rating gains carry over. Leaving between matches is not a loss: Continue restores the current run. Preserve existing Classic Circuit drafts, saves and old clears without converting them or letting them skip a new run's progression. Existing court clear history is separate from the active run.
- Keep the existing three courts, matchup count, and qualification structure for the first test. Each flyer remains one match; no three-game flyer series. The Underpass boss is the finish of this slice.

### Design: growth after each matchup win

Every player on the winning active trio (original starter or current recruit) gets growth rolls after each won matchup, **not** only after a court clear.

| Player profile | Ratings that roll +0, +1, or +2 | All other ratings |
| --- | --- | --- |
| Single or dual specialist | Their one or two specialties every matchup. For 3&D: Jump Shooting and Defense. | Each rolls +0 or +1. |
| All-Around | Three distinct ratings randomly selected for that player at the start of every matchup. The next matchup selects a fresh set; a rating can recur. | Each of the other three rolls +0 or +1, not an automatic zero. |

Pick All-Around eligibility once at matchup start. Apply and save the result once after a win; reload and resume must not grant a second reward or reroll the selection. Rolls can grant zero. Specialization determines *where* stronger growth is likely; All-Around growth moves around. A lost run gets no growth that carries forward. The 75 maximum is a draft restriction, not necessarily a ceiling on earned progression. Keep roll weights, any in-run ceiling, and later recruit/boss tier values tunable. Do not treat the earlier suggested +4-per-clear or +8-per-run budget as approved.

### Implementation for review (2026-12-16, branch `circuit-carry-crew`)

Where it applies: draft builds only (the Pages `--playtest` build and `?procedural=1`). The default build keeps the authored per-court Circuit, and Quick Game is unchanged.

- **One draft, one crew.** Play at The Park opens the existing three-pick draft (300 total, 75 per starting rating), and the third pick starts the run. The Rec and The Underpass never open a new draft. On the map they read *New runs start at The Park*, even when old clears have unlocked them.
- **Crews.** Their locals and bosses are made once when the run starts, from the draft seed (`WGN.draft.court`), and saved with the run. Each court keeps its authored crew names, roles, plans and bosses. Names and numbers are distinct across the whole run.
- **Court hand-off.** Winning a court's final game (The Kings, or the boss) saves the run at the next court's board, then records that court's permanent clear. Clears that fail to write are retried on the next save or resume. A hand-off screen shows the result and the crew's growth, then leads to the next board. The Underpass boss clears the whole run.
- **Recruits.** Optional, as before, and only from the crew just beaten. A recruit joins with the ratings he was generated with. He grows only from later wins.
- **Later-court tiers.** Rec and Underpass locals use the same 300 budget. `WGN.draft.tiers` (Rec +2, Underpass +4, both tunable) lifts the specialist peak bands and that court's cap, and lowers the weakness bands by the same amount. Bosses keep their authored ratings.
- **Growth** (`WGN.draft.growth`: `big` and `small` weights, `allAroundPicks`, `ceiling` 99, all tunable). After each won matchup, the trio that played rolls once per rating. Signature ratings (a specialist's one or two; an All-Around player's three, drawn at matchup start) roll +0/+1/+2, the rest +0/+1.
  - Draws are seeded by run seed, matchup number and player, so a retry or reload gives the same result.
  - The matchup draw is saved at matchup start. Each award is saved once, as applied, in the run's growth log.
  - A saved player must equal his generated ratings plus his logged gains.
- **Loss.** One loss at any court deletes the checkpoint and ends the run. The next run starts with a fresh Park draft. Permanent clears stay.
- **Saves.** Crew runs are checkpoint v6 (`run.crew`). Main's build reads v6 as a future save and doesn't overwrite it.
  - Classic v1–v5 runs resume and play by their classic rules.
  - A pending classic Rec or Underpass draft can still be finished there as a classic run.
  - A pending Park draft (schema 4, including the older regulars shape) becomes the crew draft with its offers and picks unchanged.
  - After a classic run ends, *New Circuit run* starts at The Park.
- **Not changed:** courts, flyers, matchup count, qualification, bosses, game AI, camera and the right-corner route.
- **Open for playtest (roadmap 2):** growth weights and ceiling, tier values, and boss strength against a grown crew.
  - With equal weights, an All-Around player gains about 4.5 rating points per win, against 4 for a dual specialist and 3.5 for a single specialist. Check that All-Around doesn't quietly become the best profile.
  - Reloading mid-game returns to the pregame, as in the classic Circuit, so a game in progress can be abandoned without counting as a loss.

### iPhone playtest polish (2026-12-16): review status

Implemented for review on `review/iphone-playtest-polish` from main `308d673`. It is not on main or live Pages. The plan, decisions and verification record are in `docs/superpowers/plans/2026-12-16-iphone-playtest-polish.md`.

- **Home and Circuit entry (shipped in the branch).**
  - Home has one primary **Play**, plus the Crew Locker.
  - Play opens a picker with four entries:
    - **Continue** resumes saved progress directly: the run, or an unfinished Park draft.
    - **Start New Run** always starts at The Park. Draft builds deal a fresh draft. It asks for confirmation before replacing a saved run, a live run or an unfinished draft. The saved run is replaced only by the new draft's third pick.
    - **Court Map** keeps direct court entry and Classic play.
    - **Quick Play**.
- **Cards and pregame (shipped in the branch).**
  - Draft and recruit cards align their sections across a row. Each card has six one-line rating rows.
  - The pregame tabs show all six ratings with full names and the player's real archetype label.
  - Back is a compact top-left control, and Play stays pinned and reachable.
- **Copy (shipped in the branch).** A generated Park crew's flyer and pregame line now list its real lineup. Crews with a hidden plan, and both bosses, keep their authored line. Names, ids, bosses and generation are unchanged.
- **Boss wins.** Beating The Kings, The Board Room or Deadbolt never opens a recruit offer. A boss win advances the run, or at Deadbolt clears it, before any offer is made. This is reported only; behavior is unchanged.
- **Live note (shipped in the branch).** Routine play-by-play is gone from the note: Red resets, drives, catches, swings and passes. Shot feedback stays, and so do the check, pass-first, clear and shot-clock prompts.
- **Prototypes (off by default, independently opt-in).**
  - `?pumpfake=1`: a very short Shoot tap is a pump fake. The player then picks up the dribble until a fresh catch or possession.
  - `?overlay=1`: a full-height court with the controls overlaid on it, using the same camera.
  - Hosts that drop query strings take `#pumpfake`, `#overlay` or `#pumpfake-overlay` instead.
  - Both need a physical-iPhone pass before either is considered for default.

### Roadmap: test before replacing the live flow

0. **Crew Locker v1.4 (cosmetic rewards):** implemented for review on branch `review/circuit-locker` (art main `f337b67` + carry-crew `5b5355d`); not on main or live Pages. Design: `docs/superpowers/specs/2026-12-16-crew-locker-design.md`; plan and verification: `docs/superpowers/plans/2026-12-16-crew-locker.md`. Run history and favorites are not part of this pass.
1. Prototype draft-once, crew carryover, full-run loss, and between-match saves. Preserve in-flight Classic saves, pending drafts/offers, and permanent clear history. Test that a reload does not change the crew, growth selection, or awarded gains.
2. Playtest win-by-win growth and higher-tier recruits on the existing courts. Compare an original trio and a targeted recruit against The Board Room and Deadbolt. Neither recruitment nor lucky +2 rolls should be required to compete; specialists should still have exploitable weaknesses, and All-Arounders should not quietly become the best profile.
3. Retest the right-corner route and verify at least two existing opponents create and convert different looks. If every crew can be beaten the same way, fix the matchup behavior before judging progression. After the slice plays well, make the new run the default **Circuit** and keep **Continue Classic Circuit** for in-flight legacy saves.

## Historical milestone: Player Visual Pass (2026-12-15)

**Status:** next after the Circuit map navigation update. Polish the existing players before generating more of them.

- Keep one shared player model and rig. Keep skin tone, hair and uniform colors independently configurable.
- Start with what reads most clearly in play: top-speed leg motion and foot planting, then faces and the jersey/shorts silhouette. Compare before and after at the actual gameplay camera and phone size, including a sprint and dribble.
- Keep the courts, camera and gameplay rules unchanged. Measure any dribbler-versus-defender speed imbalance separately rather than disguising it with animation.

## Earlier six-stat Circuit experiment (2026-12-15, legacy Dribbling saves only)

This section is preserved for compatibility. Use the Speed + IQ section for all fresh draft rules.

For new opt-in draft runs, trial **300 total points per player** across Jump Shooting, Finishing, Defense, Rebounding, Speed and Dribbling. The earlier 150-point, three-stat preview below is the compatibility baseline, not the new budget. Keep existing prospect names, roles, and archetype identities. Old saved runs, unfinished drafts, and Quick Game retain their rules and exact data.

- Jump Shooting rewards jumpers, not layups. Finishing rewards close shots and layups regardless of whether the player is moving; on-ball and AI shot outcomes use the relevant stat, and distance and contest still matter.
- Speed sets pace without the ball; Dribbling is how much of that player's own pace they retain with the ball and through turns. With-ball pace cannot exceed off-ball pace. Keep starting values conservative; defenders and off-ball teammates must still move smoothly, and neither stat adds steal resistance.
- Keep Defense and Rebounding on their existing mechanics. Ensure every rating affects play rather than only appearing on a card. Use modest tunable ranges and avoid a single dominant draft rating.
- Draft cards keep the three options side by side. Show all six in a consistent compact 2 × 3 grid, with clear labels and no extra taps. Recruiting comparisons also show all six. Keep portrait, name and actions readable at narrow phone sizes. No suggested picks or mandatory recruitment.
- Bosses still use authored identities and comparable total budgets. Try balanced and specialist no-recruit lineups before treating the numbers as final. Desktop controller support is a separate project.

**Review candidate (2026-12-15).**
- **Data.** Draft schema 3 (`WGN.draft`) and schema 2 (`WGN.draft.legacy`) both load.
  - Five archetypes: balanced, shooter, stopper, rebounder and slasher. A crew's role-free slot is a slasher when that crew's plan leans on cuts.
  - Pick 1 offers three of five regulars, Rico included.
  - A six-rating run saves as checkpoint v4; v1, v2 and v3 saves and unfinished schema-2 drafts load as they are.
- **Play.** A six-rating Circuit save enables ratings even on the default preset. Outside that run, the old preset rules still apply.
  - Finishing covers every layup and any shot from `closeFinishDist` (70) or closer, blending into Jump Shooting by `closeBlendDist` (110). It sets the Blue window (`finishWinCurve`) and the space a Red finisher needs (`aiFinishOpenCurve`). Red's range stays on Jump Shooting. A clear rimward drive gathers a layup based on the player's own dribbling pace, so a slower finisher can still use that shot.
  - Speed scales the stick and every AI movement step (`sixSpeedCurve`), multiplied with the existing on-ball defense speed and clamped by `sixPaceClamp`. Dribbling keeps a share of that pace with the ball (`sixDribbleCurve`, never above 1) and sets how much a change of direction costs (`sixTurnLoss` x `sixTurnCurve`, eased back at `sixTurnRecover`).
- **Unchanged.** Defense and Rebounding; plan look-ahead estimates; Quick Game and every older player.

## Speed + IQ Circuit draft (2026-12-16, approved; supersedes Playmaking)

Every fresh Circuit draft in the Pages build now uses six ratings: Jump Shooting, Finishing, Defense, Rebounding, Speed and IQ. The planned Playmaking slot (Dribbling extended to with-ball speed and passing) is dropped: there is no pass-speed or passing rating, and ball handling is one shared slowdown on Speed. The Dribbling draft (schema 3, checkpoint v4) stays as a compatibility format: its saved runs and pending drafts load and play exactly as before. Quick Game, authored runs and every older save are unchanged.

- **Budget and shape.** Exactly 300 across six, hard max 75 on any starter rating. 37 profiles: All-Around (every rating 40-65, centered on 45-55), six single specialties (peak 70-75 with a real weakness, never 75 plus five 45s) and 30 ordered primary/secondary pairs (lower peak, a distinct secondary, a trade-off). 22 display labels; a pair and its reverse share one label and the ratings show which leads. All three picks are generated (2026-12-16 adjustment): three independently generated players per pick, chosen by hand each round, nine different labels across the nine cards, distinct names and numbers across the offers and local crews, no fixed first pick, no auto-pick and no advice. Seeded offers and picks survive a reload. The curated regulars (Dre, Kenji, Marcus, Theo, Rico, Sol) are save compatibility only: a draft or v5 run saved when pick 1 offered them loads exactly as stored, and validation accepts them only as that complete, unaltered first pick; each local crew shows three different labels while keeping its authored roles, style and plan; bosses keep authored identity, role and plan. Recruiting stays an optional style choice with no stat growth; a recruit is the actual beaten player.
- **Labels.** All-Around; Shooter, Slasher, Lockdown, Rebounder, Speedster, Brainiac; Inside-Out Scorer, 3&D, Popper, Movement Shooter, Relocation Shooter, Two-Way Slasher, Putback Finisher, Quick Slasher, Backdoor Cutter, Paint Anchor, Speedy Lockdown, Help Defender, Mobile Rebounder, Box-Out Specialist, Quick Rotator. Labels describe ratings only; no label adds a bespoke play.
- **Shooting.** Jump Shooting governs every jumper, short pull-ups and fades included. Finishing governs layups and planted shots inside `rimFinishDist`. The player (or the AI's own decision) picks the shot; ratings never change what a press becomes.
- **Speed.** One pace for chasing, defending, cutting, spacing and the human stick. With the ball everyone keeps the same share (`iqBallShare`), and a Red defender chasing from behind uses the stick’s base sprint pace until back in guarding range, so an equally fast defender closes ground. No Defense bonus to movement in this schema.
- **Defense.** Contest execution only: at the same gap a 75 contests harder than a 45, but a clearly closer 45 beats a late 75.
- **IQ.** AI only, Blue teammates and Red alike; never the player the human controls this moment (control switches carry it over). It weights existing reads: when an AI cutter starts a Cut-plan cut (`iqCutRead`), which qualifying outlet cut wins (`iqOutletWeight`; never removes one), Red relocation stickiness, Red help timing and Blue AI help range (`iqHelpCurve`; No Threes still stays home), and how early an AI player moves for a rebound (`iqBoardReact`, `iqBoardSpeed`, `iqBoardNear`). It never decides a grab.
- **Rebounding.** Decides reachable boards after position for human and AI alike: at comparable spots a 75 wins more often than a 45; a clearly inside 45 beats an outside 75; nobody grabs through another player.
- **Recruit comparison.** Show the actual head-and-shoulders portraits for all three recruits and all three current players, alongside archetype names and six rating deltas. Keep the actions visible at phone sizes; use text-only cards when 3D is unavailable.
- **Rules.** A new Speed + IQ run turns its ratings on under the default possession-rules preset for that run only (the existing draft flag); the preset itself is unchanged.
- **Saves.** Schema 4 drafts save as checkpoint v5. v1-v4 runs and pending schema-2/3 drafts load as they are; nothing is converted or rerolled. Older builds treat v5 as a future save.
- **Still to prove in play.** Relocation Shooter (relocation reads exist only for Red), Backdoor Cutter and Quick Rotator (IQ only times existing cuts and boards), Help Defender (help timing/range only), and Box-Out Specialist (IQ positions for the board; the box-out itself is the existing body-in-lane rule). Balance numbers are first-pass tunables.

## Next experiment: desktop controls (2026-12-15)

**Desktop and controller playtest (planned, separate slice).** Explore making desktop a first-class way to play Who Got Next, not a replacement for touch. Two comments on Late to Class asked for controller support; use that as motivation to test this, not as evidence that desktop should become the only target. Start in the existing browser build on Windows with a standard controller: left stick to move and aim a pass, face buttons for pass and shoot, D-pad and confirm/back for Home, Circuit map, draft, and recruiting. Button choices are provisional. Check shot press/release timing, stick dead zone, disconnect without a stuck input, and one playable run without a mouse. Keyboard and phone controls should keep working. No native desktop port or separate install committed.

## Following milestone: Procedural Players & Circuits (2026-12-15)

**Status:** The all-generated draft is the default in the Pages playtest build. Boss balance without recruiting still needs hands-on playtesting.

### Starter draft and identity

- Start a fresh Circuit with a quick three-pick draft. Show candidates' names, portraits, archetypes and full stats for side-by-side comparison. No recommended pick, ranking, arrows, or forced lineup composition.
- Every pick offers generated prospects (fresh Speed + IQ drafts; see that section). Familiar named first-pick regulars remain only in saves made before that change and in the older draft schemas. Trial three choices per pick. Any retained scouting preference may shape the pool but must never recommend what to pick. Do not reroll on refresh or on going back.
- Each starter spends exactly the same per-player attribute budget. Use the current 300-point six-rating budget and 75 starter cap in the Speed + IQ section. Keep real tradeoffs between different archetypes.
- Names, appearance and ratings identify a person and stay attached through selection, recruitment and resume. Generate distinct readable names within a run; retain handcrafted boss identities.

### Progression and recruiting

- Generate non-boss opponents around each court and crew's existing style. Increase challenge through lineup composition, team plan and matchup, not automatic increments every round. The drafted players keep their ratings throughout the run.
- In the first balance pass, use the same total budget for recruits and bosses. A recruit is a sidegrade with a different spread, not a guaranteed upgrade. Keep the existing choice to take someone actually beaten or to keep your team. There must be no hidden scouting lead requirement or mandatory recruit.
- Bosses are authored, with all three roles working together and a counter the player can exploit. Keep names, appearances, court identities and style. Do not generate the boss roster or inflate ratings just because it is a boss.
- Use balanced and specialized draft lineups to playtest bosses without recruiting. Both should be able to win in different ways. Same point totals alone do not prove equal value; watch for shooting crowding out defense or rebounding. Treat the 300-point budget and the ratings curves as trial values until balanced.

### Save and rollout

- Persist seeded offers, drafted picks, opponent rosters, named appearance and stats, and pending recruit state. Reload or re-enter from the map without reshuffling. Older saves retain exact players and progress.
- Preserve current circuit length, qualification rules, permanent clears, loss/restart behavior, Quick Game, and controls. No XP, currencies, automatic player growth, or new ten-game mode.

### Earlier three-rating review candidate (2026-12-15, legacy saves only)

- **Draft.** Fresh runs at all three courts open a three-pick draft (`src/config/draft.js`). Pick 1 shows three of four familiar regulars (Dre, Kenji, Marcus, Theo). Picks 2 and 3 show seeded generated players.
  - Each pick shows three different archetypes (balanced, shooter, stopper, rebounder). Every archetype appears in at least two picks, so doubling up on a specialist is possible.
  - Candidate order is shuffled, and nothing is marked, ranked or recommended.
- **Budget.** `WGN.draft.budget = 150` is the only trial value. Every candidate, generated local and preview boss totals it exactly. Spreads are relative templates (balanced 60/45/45, shooter 70/25/55, and so on) with a small seeded jitter. There is no per-stat ceiling beyond 0–100.
- **Crews and bosses.**
  - Locals are generated from each authored slot's role, so each crew keeps its name, flyer, plan and scouting line. Recruits are those actual beaten players.
  - Bosses keep their authored names, looks, numbers, roles and plans, with tuned 150 spreads written as data (`WGN.draft.bosses`). Those spreads apply only to new draft runs.
- **Saves.**
  - A pending draft is saved per court under `wgn-circuit-draft-v1`, apart from the run checkpoint. Reloading, going back or leaving never rerolls it.
  - A confirmed replacement changes the saved run only at the final pick. A started run is checkpoint v3 (`run.draft`).
  - v1 authored and v2 Park-preview saves load and play without conversion. Older builds treat v3 as a future save and won't overwrite it.
- **Not yet proven:** a no-recruit trio beating either boss. Equal totals don't prove equal value, so the balanced versus specialized trio check against The Board Room and Deadbolt still needs a human playtest. The 150 spreads, jitter and boss spreads are first guesses.

## Shipped in the original slice

- **Scope:** The Rec only. The Park keeps its three-game flow and unlock, Quick Game is unchanged.

**Matchup picker**
- Three local trios: Downtown Cutters (cuts and screens), Arc Spacers (spacing and shooting), The Wall (paint defense).
- Pick them in any order, each at most once per attempt.

**Boss:** The Board Room, a single game.
- Its identity is size, screens and boards.
- Its ratings sit inside The Park's rating band, with the best rebounding of any trio.
- It plays through the same hidden, clamped plan weights as the locals, with the heaviest lean on screens. There is no stat inflation.

**Gate:** two distinct local wins unlock the boss. The remaining local stays optional, with the real risk of ending the attempt.

**Recruiting:**
- The first win over each local offers one player from that trio, using the existing recruit and keep screens.
- No repeat offer, because a beaten local cannot be replayed.
- No boss recruit.
- The current trio carries across the attempt.

**Loss:** any loss (local, optional local or boss) ends the attempt. It clears qualification, cleared locals and recruits, and shows the normal loss screen.

**Restart:** a new Rec attempt from the entry trio.
- The Rec stays unlocked, and the player is not sent back to The Park.
- **Entry trio:** the quick-play trio. The baseline has no Park-to-Rec trio handoff, so none is added.

**Boss win:** clears The Rec. Opens The Underpass under the [third venue decision](2026-12-14-night-court-outline.md).

## Deferred (not in this slice)

- Best-of-three boss or a boss series.
- Boss recruitment and the third venue's content.
- Any Park-to-Rec trio handoff or persistence of attempt progress across reloads.
- Currency, XP or stat growth, procedural opponents, or new modes.

## Bulletin board and on-court boss reveal (2026-12-14 revision)

**Board.** The chooser is a wood-framed cork board on a painted cinderblock wall under warm overhead light.
- Each local is a printed paper flyer (tape, own mark, paper/ink/accent colours and type) set in `WGN.circuit.rec.opponents[].flyer`.
- The flyer hook and the pregame scouting line come from the same `scout` string, written from what each AI actually does.
- A beaten flyer gets an ink stamp. Before qualification there is one small dark boss flyer with a lock and two progress marks. No boss name or faces appear before two local wins.

**Tap.** About 300 ms zoom toward the flyer (`rec.zoomMs`), then the normal matchup preview with one scouting line. There is no modal and no confirm.
- Back returns to the board.
- A second tap during the zoom is ignored.
- Reduce Motion skips the zoom.

**Boss.** After two wins, The Board Room stands under the Rec hoop as live rigged actors (`GL.bossStage`, own renderer, nothing written to the game scene or state).
- The idle is one relaxed dribble, one weight shift with a glance, and one pair of folded arms. Tunables are in `WGN.venues.rec.bossStage`.
- Animation stops when the board is hidden or left. Reduce Motion draws one still frame. With no WebGL, a static gym gradient sits behind the caption.
- Play boss game goes straight into the boss game. The remaining local stays as a quiet optional flyer.

### Icons

Final UI uses generated or custom icon art only. Inline vector marks (the flyer marks, lock and check) count as custom art.

A prototype may use an emoji only if the emoji sits next to this exact searchable comment:

`TODO(ICON): Replace placeholder emoji with custom art.`

Before release, `grep -rn "TODO(ICON)" src` must come back empty. The Rec board currently uses no emoji.
