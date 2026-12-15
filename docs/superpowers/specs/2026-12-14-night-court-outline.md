# The Underpass and Circuit saves

## Third Circuit venue

The Underpass is the approved public name. Keep this document at its original path for existing links.

- Three straight Park wins open The Rec. Only a victory over The Board Room opens The Underpass. Two Rec local wins qualify for The Board Room.
- Enter from the existing Circuit map. Use the same flyer tear, tape and scrap. Beat two different local trios in the same attempt. Each first local victory gives one optional recruit. The remaining local is optional. A win over Deadbolt clears the zone with no boss recruitment. A defeat discards that attempt's wins, picks and recruits. All unlocked venues stay open.
- Closeouts defend the arc, Box Out defend the paint and rebound, and Cross Traffic cover the wings and cut. Deadbolt combines perimeter defense, screening and a shooter. The four trios use the same rules and plan weights as other teams. Each zone starts with the original three players.
- One road deck, continuous concrete back wall, mint and plum spray paint, cyan and violet edge lights and neutral overhead fixtures frame a dusty plum key and matte ivory lines. Gameplay and the boss warm-up share the same exported arena, player rig and existing views.
- Keep the strict v1 `wgn-progress` list limited to `rec`. Older builds reject any unknown ID. Store the additional gate in `wgn-underpass-v1`. Accept only `1` in combination with a valid Rec unlock. A failed write must leave the current session playable and show the player that the new unlock could not be saved.

## Save and resume follow-up

- The current device-local store remembers unlocked venues, not a live Circuit attempt.
- Start with one local autosave at stable between-game checkpoints: selected zone, the roster, completed opponents and any pending recruit offer. On Home, offer Continue or an explicit new run. Never rewind a recorded loss by refreshing. No mid-possession save or account sync in the first version.
- Preserve existing unlocked-venue data and test refresh/reopen, a pending recruit, loss/retry and corrupt or blocked browser storage. Save separately from UI state.
