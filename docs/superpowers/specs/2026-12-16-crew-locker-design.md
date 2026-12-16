# Crew Locker v1.4: approved design (2026-12-16)

**Status:** Approved by Hayden. Implemented for review on branch `review/circuit-locker` (not on main or live Pages). The plan and the verification record are in `docs/superpowers/plans/2026-12-16-crew-locker.md`.

## What it is

The Crew Locker holds 30 two-color kits earned in the Circuit. The rewards are cosmetic only. A kit changes the Blue side's two shared uniform colors on the existing body mesh. The primary color is the jersey, shorts and shoe uppers. The secondary color is the trim, number, laces and shoe panels. Kits add no ratings, scouting or powers. The default kit (Home Blues, `#2f63d6` / `#f3efe4`) is free and always owned.

- Earned kits unlock automatically. There are no quotas, no preselection and no claim step.
- No exception is made for feats the game did not track, and nothing is backfilled from before this build.
- Run history and favorites are out of scope for this pass.

## Terms

- **Full clear**: a carry-your-crew run that beats Deadbolt after all three areas.
- **Final trio**: the three players who tipped off against Deadbolt, rated as they were at that tip-off, before that win's growth.
- **Boss game**: The Kings (Park final), The Board Room (Rec boss) or Deadbolt (Underpass boss), in any Circuit run.
- **Circuit win**: any won Circuit game, Classic or carry-your-crew. Quick Game wins never count.
- **Recruit**: a trio player who was not one of the run's starters. Starters are the draft picks, or the authored trio in a Classic run.
- **Origin** (full-clear feats): `draft` (a Park draft pick), `park`, `rec` or `underpass` (a local recruited at that area). Bosses cannot be recruited.
- **Kind**: `single` (a one-rating specialist profile), `pair` (dual specialist, `a+b`), `all` (All-Around).

## Catalog (authoritative; order, ids, names, colors, requirement)

| # | id | name | primary | secondary | requirement |
|---|---|---|---|---|---|
| 01 | asphalt | Asphalt | 24262B | F0DDBC | 10 lifetime carry-crew Circuit wins |
| 02 | rec_classic | Rec Classic | 182D53 | EBC16A | 50 lifetime Circuit wins |
| 03 | night_shift | Night Shift | 563869 | AAFFD9 | first full clear |
| 04 | regulars | Regulars | C9CED6 | 0B2545 | 5 full clears |
| 05 | fresh_ink | Fresh Ink | 0F6E78 | F2E2C4 | win a game with a recruit in your trio |
| 06 | founders | Founders | F3E6CD | 224DBB | full clear without ever replacing an original draft pick |
| 07 | second_wind | Second Wind | D9A62E | 4B2350 | full clear with none of the original three in the final trio |
| 08 | away_game | Away Game | A03E38 | ABD9EA | full clear with one draft pick, one Rec recruit and one Underpass recruit |
| 09 | hometown | Hometown | 2F5D3A | E8C872 | full clear with one Park recruit and two draft picks |
| 10 | signing_day | Signing Day | 7FD0C5 | 24344D | full clear with two Rec recruits and one draft pick |
| 11 | late_pickup | Late Pickup | 3B2F2F | FF9F43 | full clear with two Underpass recruits and one draft pick |
| 12 | full_route | Full Route | 263E56 | F3D7A6 | full clear after beating every local in Rec and Underpass in the same run |
| 13 | specialists | Specialists | 5E548E | F8EDEB | full clear with three single specialists |
| 14 | mixed_bag | Mixed Bag | E0AAFF | 3C096C | full clear with one single specialist, one dual and one All-Around |
| 15 | lanes | Different Lanes | 7B2CBF | F6F1E9 | full clear with three different top ratings in the final trio, each >= 77 (fixed tie priority) |
| 16 | two_way | Two-Way | 8ECAE6 | 023047 | full clear, all three >= 60 Jump Shooting and >= 60 Defense |
| 17 | no_easy | No Easy Buckets | 454954 | E69767 | full clear, all three Defense strictly > 70 |
| 18 | green_light | Green Light | 1D6846 | E7F2BE | full clear, all three Jump Shooting >= 74 |
| 19 | clean_glass | Clean Glass | E6EEF2 | 1D4E89 | full clear, all three Rebounding >= 74 |
| 20 | downhill | Downhill | 7A3E1D | F3D9B1 | full clear, all three Finishing >= 70 |
| 21 | track_meet | Track Meet | 244BC2 | FF9243 | full clear, all three Speed strictly > 70 |
| 22 | think_tank | Think Tank | 2D1E4F | C4B5FD | full clear, all three IQ >= 70 |
| 23 | franchise | Franchise | 1C1C1C | FF4D6D | full clear with at least one player at any rating >= 85 |
| 24 | share_rock | Share the Rock | 3D3A8C | F6C945 | win a Circuit boss game with all three scoring |
| 25 | paint_only | Inside Job | F2EDE2 | 8A2BE2 | full clear without any outside shot attempt in the final |
| 26 | box_out | Box Out | 1B1B1F | 58C4DD | beat The Board Room without allowing an offensive rebound |
| 27 | clamps | Clamps | 3A3F44 | E9FF70 | full clear allowing <= 3 points to each of the three area bosses |
| 28 | shutout | Shutout | F7F7F2 | 111111 | any Circuit win allowing zero points |
| 29 | clean_hands | Clean Hands | FFD166 | 0E4D4D | win a boss game with zero live-ball turnovers |
| 30 | extra_pass | Extra Pass | E76F2A | 1D1D1D | beat Deadbolt with >= 3 qualifying made baskets (below) |

## Exact readings

- **Different Lanes:** each player's top rating is the highest of Jump Shooting, Finishing, Defense, Rebounding, Speed and IQ. A tie goes to the first rating in that order. The three top ratings must all differ, and each must be >= 77.
- **Founders / Second Wind:** a replaced draft pick can never return (draft picks are never in a beaten crew). So Founders means all three draft picks are in the final trio, and Second Wind means none of them are.
- **Inside Job:** "the final" is the Deadbolt game. An attempt counts at release, whether it is made or missed.
- **Box Out:** an offensive rebound is a Red miss that Red secures, either a rebound or a loose ball after a rimless miss.
- **Clean Hands:** a live-ball turnover is a Blue pass that Red intercepts. Possession changes after made baskets are excluded, and so are shot-clock violations, which are dead balls. A Blue miss that Red rebounds or recovers is a missed shot, not a turnover. The game has no dribble steals.
- **Extra Pass:** a qualifying make needs all of these:
  - The made shot's release came within 3 gameplay seconds of the shooter's catch.
  - That catch completed the 2nd (or later) teammate pass in the same live possession.
  - The mandatory check pass does not count, and neither does an intercepted pass.
  - The chain resets at every possession change and at every dead ball.
  - Every Blue release ends the chain. An offensive rebound starts a new possession, so a putback never inherits the passes made before the miss.
  - It is decided at release and credited only when the same shot lands as a make (a delayed make). A miss credits nothing.

## Rules of record

- Evidence comes only from authoritative sim events, on the sim clock: pass thrown, caught or intercepted; shot released and landed; rebound or loose ball secured; final score. The ledger is in `src/game/ledger.js`.
- Evidence is written into the run checkpoint before anything is credited: the carry-crew growth log entry, or a Classic win list. Every credit is keyed by a durable id (`run id : match index`, or the run id for a clear). A key that was already credited never counts again.
- A tab credits only while it owns the saved run. A stale tab's games credit nothing.
- A terminal run is not retired until its rewards are saved in the locker or safely queued in the outbox. If both writes fail, Deadbolt's clear waits, the pre-Deadbolt checkpoint is kept, and the result screen offers a retry.
- Anything malformed earns nothing. An unreadable locker store is set aside under a backup key before it is ever overwritten. A locker saved by a newer build is never overwritten.

## Look

- The Blue side wears the equipped kit in every Circuit game, Classic or carry-crew. Quick Game and Home keep the default kit.
- Red keeps burgundy and gold unless its jersey color is within an RGB distance of 110 of the kit's primary. In that case Red wears the first far-enough alternate: white/black, green/cream, then black/gold. All 30 kits clear this bar against Red.
- Home > **Crew Locker**:
  - One 3D player in the selected kit, using the current body model. Inside a run this is the crew's first player.
  - The kit's name and its requirement in plain words.
  - A grid of phone-sized two-color swatches (default + 30). Locked swatches are dimmed and carry a small drawn padlock (no emoji).
  - Any kit can be previewed. Only an earned kit can be worn.
- The screen never scrolls. It has a portrait layout and a short-landscape layout.
- `?showcase=1` opens a read-only Locker. All 30 kits preview at full color, nothing equips, and nothing is written.
