# Circuit save, resume, and permanent clears · December 15, 2026

Local review candidate based on `edd7ff45e4e12cd9151300be46b714b58be658cc`.

## Design

- Circuit uses one browser-local checkpoint, `wgn-circuit-run-v1`, at between-game boundaries. It stores the venue, run/game counters, roster and appearance/ratings, beaten Rec/Underpass locals, selected matchup, pending recruit offer, and the last completed score. It never stores a live score, player position, or possession.
- Home offers Continue for a valid checkpoint. Continue restores its saved roster and returns to the saved pregame/offer/board; an interrupted game starts fresh. Quick Game always uses the normal starting roster and leaves the Circuit checkpoint unchanged.
- Starting a replacement run and leaving an active run require an explicit confirmation; Cancel is the initial focus. A confirmed quit restores the Quick Game roster. A recorded loss removes the attempt. A fresh start cannot overwrite a valid checkpoint without the confirmed replacement path.
- Venue accomplishments are kept separately in monotonic `wgn-circuit-clears-v1`: three Park wins clear The Park; a Board Room win clears The Rec; a Deadbolt win clears The Underpass. The existing strict `wgn-progress` record still contains only `rec`; the existing `wgn-underpass-v1` gate remains intact. A legacy Rec unlock credits The Park clear, and the legacy Underpass key plus Rec access credits The Rec clear. Neither legacy key implies a Deadbolt win.
- Checkpoint revisions prevent stale tabs from replacing or deleting newer state. Corrupt or future-version data is not resumed. If browser storage is blocked or a write/removal fails, the game reports that persistence could not be confirmed; it does not claim the change was saved. Permanent clears are not erased by a replay, loss, quit, or new run.

## Verification

- `npm test`: 304 tests passed; standard possession-rules build passed. The player-roles standalone build also passed.
- The targeted browser flow used the player-roles standalone in Chromium with touch emulation and one stable local origin. It waited 6.1 seconds on cold Home, entered Quick Game, backed out and re-entered, played the three Park and two Rec-local-plus-boss routes, and used scripted score fixtures to accelerate wins. It is not a full human playthrough.
- In the same persistent browser profile, after closing and reopening the browser context, Park remained `Cleared` with The Rec `Available`; after the Rec boss, The Rec remained `Cleared` and The Underpass `Available`. The test retained the legacy unlock keys.
- A selected next matchup and recruited #22 survived reload; Quick Game left the serialized Circuit checkpoint byte-for-byte unchanged and used the original trio; Continue restored the recruited trio and a fresh pregame with a 0–0 score. Cancel preserved a saved attempt, confirmed New Run replaced it, and a forced loss removed Continue before and after reload.
- At 320×568, 375×600, 390×844, 844×390, and 1280×800, document scroll dimensions matched the viewport. On the active court, a touch-emulated drag left `scrollY` at 0. Home and map captures are at 390×844; the map also has a 320×568 capture.
- Browser verification was desktop Chromium/SwiftShader with mobile viewport and touch emulation, not Safari or a physical iPhone. Score transitions were test fixtures; asset rendering and real play outcomes were not evaluated as a full-game balance test.

## Scope and storage limits

This is a local review candidate; no merge, push, or Pages deployment was made. Saves belong to the browser origin and profile on this device. A different browser, in-app webview, cleared site data, private session, or another device has separate storage. Reload recovery is supported for a selected matchup and between-game checkpoint, not mid-possession; there is no account sync or cross-device transfer.
