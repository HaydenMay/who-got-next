# The Rec campaign experiment: design and roadmap (2026-12-14)

**Scope:** The original Rec campaign design and the next Circuit milestone. Earlier sections below describe the original slice.

## Next milestone: Player Visual Pass (2026-12-15)

**Status:** next after the Circuit map navigation update. Polish the existing players before generating more of them.

- Keep one shared player model and rig. Keep skin tone, hair and uniform colors independently configurable.
- Start with what reads most clearly in play: top-speed leg motion and foot planting, then faces and the jersey/shorts silhouette. Compare before and after at the actual gameplay camera and phone size, including a sprint and dribble.
- Keep the courts, camera and gameplay rules unchanged. Measure any dribbler-versus-defender speed imbalance separately rather than disguising it with animation.

## Following milestone: Procedural Players & Circuits (2026-12-15)

**Status:** design direction approved; not implemented. Starts after the player visual pass.

**Goal:** Give each run a different roster and a real recruiting path. Today's starter trio already has a 90 shooter, an 84 defender, and a rebounder around 80. Keep recognizable specialties, but leave room for a good recruit to make the team noticeably better.

### First playable version

1. **Pick a scouting focus before starting.** Start with Shooting, Defense, or Rebounding. The choice biases one of three generated starters toward that specialty. The player doesn't individually draft the trio or reroll it for free. Starter caps and tradeoffs still apply: a good starter shooter should have a weakness and shouldn't enter with an elite rating. Exact rating bands are playtest tunables, not settled numbers.
2. **Generate non-boss opponents by court and team identity.** Keep the local team's flyer and strategic identity, but generate the players who fill its roles. Use role-specific attribute weights, caps and tradeoffs so a spacing team and a paint team actually play differently. Named bosses keep their authored rosters, ratings and identities.
3. **Use scouting to choose who to challenge.** The board highlights a local matchup with a likely recruit who fits the run's focus. That lead points to an actual player on that opponent, not a separate reward roll. The player still earns the existing recruit opportunity by winning and can take a different player or keep the current team. This is how team strength grows during the run.
4. **Save the draw as part of the run.** Persist the scouting focus, generated starter and opponent rosters, and pending recruit alongside the Circuit checkpoint. Continue and re-entering through the map must restore the same players, ratings, appearance and offers. Reloading must not reshuffle the draw. Older active saves keep their existing rosters and progress.

**Keep unchanged:** Current Circuit lengths and qualification rules, loss/restart rules, permanent court clears, Quick Game, and named bosses. No currency, XP, or mid-run focus changes in the first version. A longer mode (for example, ten games) is a separate future design.

**Playtest bar:** Each focus produces a recognizable but modest starter advantage. A win can earn a recruit who fills a real roster gap. Local opponents vary between fresh runs without losing their court identity. Saving and returning preserves the exact draw and a pending offer.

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
