# Home entrance motion — held review candidate

Base 26fc5088e2985b3d523d16adf4816169a408ae98. The approved logo was downscaled to 887 pixels wide and encoded as WebP (35 KB versus 1.4 MB); visual inspection retained its cream basketball outline, mirrored arcs and colors. The standalone player-roles build is 1.2 MB versus 2.9 MB. Home logo and actions brighten together over 360 ms; the court glow is subtle. Map content uses the same short brightness entrance. Controls do not move; reduced motion disables these animations.

One cold Chromium run at 320×538 with 100 ms latency and 200 KB/s showed baseline first contentful paint 1756 ms and load/decode 15349 ms; candidate first contentful paint 1788 ms and load/decode 6334 ms. These are single runs, not device measurements. At 320×538 and 390×844, taps immediately after DOMContentLoaded worked, Quick Game/back and Circuit/back worked, and reduced-motion styles were disabled as intended. Existing suite: 225 passing.

Release blocker: on the same slow connection a stricter test tapped Quick Game as soon as it became visible (2431 ms, document still loading). The tap was lost because game input handlers were not installed until later. Do not claim immediate-tap behavior or ship until the cold-load interaction is corrected and retested. No physical iPhone verification.

## Early action follow-up

The earlier lost-tap case is addressed by a small listener installed before the stylesheet. It keeps the first native Home click, immediately announces the selected action, and dispatches it once initialization and the pending page load complete. Home pointer-up handlers are gated while that handoff is pending. Buttons do not move or animate; the court glow remains and reduced motion disables it.

A local Chromium run with 100 ms latency and 200 KB/s tapped Quick Game and Circuit before document readiness. Each showed its corresponding live status and reached the selected screen; a second tap did not replace the first. Keyboard Enter under reduced motion, back/re-entry, and a no-action 6.5-second Home wait passed. A separate 150 KB/s check sent a second touch after the game handlers had been wired but before load; the initial Quick Game action still won. Full suite: 227 passed. These are emulated checks, not a physical iPhone or VoiceOver verification.

## Title and button entrance revision

The intact approved wordmark fades down from 18 px above, while both button faces and their labels fade up from 18 px below, together over 520 ms. The real button hit rectangles stay fixed. Reduced motion uses the static final placement; the early-action queue and subtle court glow remain.

Local Chromium emulation at 320×538 and 1280×800 checked rendered animation values at 0, 260 and 520 ms: title -18/-5.68/0 px and button visuals +18/+5.68/0 px; opacity 0/.685/1. Button rectangles stayed fixed. Reduced-motion emulation showed no entrance animations and full opacity. An early Quick Game touch under 200 KB/s throttling showed its opening status, reached Your Team, and a mouse drag on the game did not scroll the document. Full suite: 227 passed. The recording is from the normal player-roles build; physical iPhone, VoiceOver and an actual touch drag remain unverified.
