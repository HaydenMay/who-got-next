# Dec 11 — Single-tap teammate buttons preview

**Problem.** Passing takes two taps on the court you are trying to watch, particularly awkward after a rebound cutoff when an outlet becomes available.

**Trial.** The opt-in preview (`?passButtons=1`) adds two jersey-number buttons beside Shoot. They are ordered by roster slot and omit the current carrier. A valid tap calls the normal pass path; interception, check-ball pass-first, clearing, the joystick, and court-based defender switching are unchanged. Dragged, cancelled, held and stale touches don't trigger a pass. Without the flag, the normal controls remain in place.

**Evidence.** All 187 tests passed. Touching both receiver buttons through a seeded possession worked in Chromium at 320 × 538, 390 × 844, 844 × 390, and 1280 × 800. The buttons were at least 44 CSS pixels wide, fit without scrolling, and did not overlap the fixed joystick ring, court, or Shoot. Emulation is not a physical iPhone playtest. This is a preview only; main and its Pages deployment are untouched.
