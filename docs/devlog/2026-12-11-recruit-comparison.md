# Dec 11 — Compare recruits before committing

**Problem.** After a Circuit win, the offer put the recruit, the outgoing teammate, and the actual comparison on separate screens. It was difficult to weigh tradeoffs until the last step.

**Change.** The offer now presents three recruits above the three current players, with their actual ratings. Picking a recruit reveals what each possible replacement gains or loses. Recruit requires both selections. Skipping opens a warning that the same offer won't come back; declining the warning restores the picks. The same circuit rules still apply the swap or keep exactly once. There is no captain restriction.

**Verification.** The real Circuit win screen was reached with a seeded last basket. Touching the cards and actions in Chromium worked at 320 × 538, 390 × 844, 844 × 390, and 1280 × 800. The offer and confirmation had no overflow or clipped controls; every button was at least 44 CSS pixels high. This was browser emulation, not physical Safari. The 182-test suite includes selection order, rating deltas, unknown ratings, a cancelled skip with restored picks, repeated submissions, and no offers after a loss or final win.
