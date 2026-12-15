# Rec save return path · December 15, 2026

Follow-up candidate based on deployed `fb895ccda1c6b2b9b7a7ab02f9e4b8b3b05ae9d9` (same tree as the prior local save/resume candidate).

## Reproduction and change

- Reproduced a Park clear, one Rec local win, and a consumed recruit offer through the player-roles browser entry point, using score fixtures only to shorten the run.
- After reopening the same browser profile, Home → Continue restored the one-win Rec board. Home → Circuit Map → Enter The Rec instead opened “Start a new run?”; confirming replaced the saved attempt. The Rec board itself only offered “Leave The Rec,” which required confirming an abandon.
- A matching map entry now resumes the saved Rec attempt and is labeled “Continue The Rec.” The Rec offer and challenge board have a separate “Circuit map” route that returns without changing the checkpoint. From the map, Back to Home and Continue preserve the same offer, wins, and beaten locals.
- Starting a run at a different venue still uses the replacement confirmation. “Abandon this run” remains explicit: Cancel preserves the checkpoint; confirmation discards the active attempt. A recorded loss still clears the attempt. Permanent Park clear and Rec unlock remain intact.

## Verification

- Added three focused regression cases. Both behavioral tests failed on the unchanged baseline before the fix; all three pass on this candidate.
- Full project tests and both standalone builds were run after the fix.
- Touch-emulated Chromium reproduced the normal Park → Rec route, one local win and pending offer, map detour, recruit consumption, same-session return, full same-profile browser close/reopen, map entry, explicit abandon/cancel/confirm, and a Rec loss. The map return retained `wins: 1`, `cleared: [0]`, and either the pending or consumed-offer state. The confirmed loss retained Park `Cleared` and Rec unlocked without offering Continue.
- Checked the live map label and Rec board controls at 320×568 and the full flow at 390×844. At 320×568, document width/height matched the viewport; touching and dragging the active court left `scrollY` at 0. No browser runtime errors were recorded.
- This is desktop Chromium with mobile viewport/touch emulation and scripted score outcomes, not a physical iPhone/Safari run or a full human game.

The earlier save design and device-local storage boundaries are documented in `docs/devlog/2026-12-15-circuit-save-resume.md`.
