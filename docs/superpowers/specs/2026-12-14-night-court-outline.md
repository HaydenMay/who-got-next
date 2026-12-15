# Night Court and Circuit saves

## Next campaign milestone: Night Court

- Finish the first campaign, not the whole game. Park's third win opens The Rec. Winning The Rec's boss game is the future gate to Night Court, not the second local win.
- Night Court is a distinct defense-first zone with named, hand-authored local crews and a unique boss trio. Reuse the shared flyer flow and follow camera. Start with The Rec's two-local-wins qualification and a single boss match. A loss ends the zone attempt without relocking the zone.
- Direction: practical lighting on dark asphalt, with neon and graffiti framing the court, not replacing the court markings. Choose between Underpass and Rooftop references before venue production. Use one authored venue for gameplay and the boss reveal. The ball, rim and outlets must stay legible at phone size.
- Keep the current camera, game rules and shared rig. Do not expose an empty or placeholder Night Court in the live build.
- Keep the current per-zone starter-roster rule unless a separate carry-over design is agreed; decide this before implementing resume so the save format reflects the intended roster flow.

## Follow-up milestone: Save and resume

- The current device-local store remembers unlocked venues, not a live Circuit attempt.
- Start with one local autosave at stable between-game checkpoints: selected zone, the roster, completed opponents and any pending recruit offer. On Home, offer Continue or an explicit new run. Never rewind a recorded loss by refreshing. No mid-possession save or account sync in the first version.
- Preserve existing unlocked-venue data and test refresh/reopen, a pending recruit, loss/retry and corrupt or blocked browser storage. Save separately from UI state.
