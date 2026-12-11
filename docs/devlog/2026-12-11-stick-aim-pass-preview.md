# Dec 11 — Aim the stick, tap Pass

Hayden liked the dedicated teammate buttons but suggested a simpler control: point the movement stick at the receiver and tap a single Pass button. Movement stays on the stick. The control shows the intended jersey before the pass; with no eligible teammate in that direction it does nothing. The target commits on the button press, so lifting the aim thumb first won't lose an otherwise valid tap. Using the raw stick direction also works at the check and after a dribble cutoff.

The single-button version defaults on for the private playtest; `?passButtons=1` keeps the two-button version available to compare. In the source build use `?passButtons=aim` to opt in. Main and the public Pages build are unchanged.

Verification: 190 tests passed. Chromium 3D playtests used simultaneous touch input on fixed and floating sticks, aimed and passed off the check, then confirmed normal movement after the catch. The control fit without overlap or scrolling at 320 × 538, 390 × 844, 844 × 390, and 1280 × 800. A regression test covers aim without movement after a cutoff. This was browser emulation, not a physical iPhone test.

**Playtest follow-up.** Hayden found the stick dropped out every time the new receiver caught a pass. The catch changed the controlled player before the input check, so the held touch was mistaken for an old one. The aim preview now keeps that touch and direction through a completed Blue pass. It does not restore a released touch or transfer control on a steal. The original two-button and live controls are unchanged. All 193 tests passed; held touches also carried through the catch and moved the receiver without a retouch in the four Chromium layouts above.
