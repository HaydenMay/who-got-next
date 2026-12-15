# Circuit map selection

Review candidate based on current `origin/main` `3536325593eac3d1404e7323c5a26c50bb5f581a`, following the docs-only player-visual-priority update from base `9de2c8c2f3d94ddefc6f5214bd59717689c1ae64`.

## Behavior

- Home's Circuit action opens the existing map; it never launches a venue directly. Quick Game retains its separate lineup path.
- Court names are native buttons with selected, available, cleared, and locked states. Selecting a court only changes the map selection. The single Play action opens that court's existing challenge/scout board.
- A saved Circuit attempt selects its saved venue and changes the shared action to Continue. Resuming, replacing a saved attempt with another venue, and confirming replacement retain the existing save guards. Selecting a different court does not mutate the attempt.
- Map Back returns to Home. Clearing and unlocks continue to come from the existing progress state.

## Verification

- Full suite: 314 tests passed. `npm run build:preset -- player-roles` produced a 1.66 MB standalone HTML (SHA-256 `414bdfa9bd9f82d483a4d3d1d20d3955195ff4b647cf569e6524298e785aa789`).
- Headless Chromium touch emulation at 320x568 and 390x844 CSS pixels: Home remained idle after 6.2 seconds; Quick Game opened the Your Team lineup without visiting the map; Circuit opened the map; the map Play opened the existing Park board. Unlocked Rec and Underpass each reached their existing challenge board using the same map selection and shared Play path.
- Locked Rec and Underpass were disabled on a fresh profile. A progress fixture showed Cleared/Available map states. A saved Rec run with a pending recruit offer selected Rec on Continue; selecting Park left the checkpoint unchanged; Play kept the cross-venue confirmation open; Cancel preserved the saved bytes; returning to Rec resumed the pending offer. This was a seeded state fixture, not a full campaign playthrough.
- Home and map controls fit at both portrait sizes. Quick Game gameplay began from the normal entry and a touch drag over the court left document/body scroll at zero at both viewports. Reduced-motion emulation removed transitions and entrance animation. Browser screenshots and errors were inspected; no page errors occurred.
- The browser could not load the external Three.js script, so this run exercised the existing 2D fallback. No physical iPhone was tested.
