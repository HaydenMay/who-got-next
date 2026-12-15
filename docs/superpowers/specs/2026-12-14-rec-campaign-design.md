# The Rec campaign experiment: design and roadmap (2026-12-14)

**Status:** review candidate only. Not deployed.

## Shipped in this slice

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
