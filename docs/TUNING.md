# Tuning reference (generated)

Generated from `src/config/tuning.js` by `npm run docs`. Do not edit by hand.

Defaults are the **v0.17 baseline**. To change the game, add a preset in `src/config/presets.js` listing only what changes. Values outside the safe range, wrong types, unknown names and broken relationships are rejected when the game loads, in the build, and in the tests.

**Units.** `px` = court units (court is 410 x 400, a player is ~19 units in radius). `px/s` = court units per second. `css px` = screen pixels. `meter½` = HALF-width of a green window as a fraction of the shot meter. **Total window ms = 2 x value x meterTime x 1000** (shown in the last column).

## match

| name | v0.17 | unit | safe range | what it does |
|---|---|---|---|---|
| `winScore` | 7 | points | 1 .. 50 | First team to this many points wins. |
| `pointsInside` | 1 | points | 0 .. 10 | Points for a make inside the arc. |
| `pointsOutside` | 2 | points | 0 .. 10 | Points for a make from the arc or deeper. |
| `shotClock` | 14 | s | 3 .. 60 | Shot clock per possession. |
| `readyTime` | 1 | s | 0.2 .. 5 | Dead-ball check: time from lineup until the ball is live. |
| `checkHold` | 0.45 | s | 0 .. 4.9 | Part of readyTime the checker holds the ball before tossing it in. Must be < readyTime. |
| `goFlash` | 0.45 | s | 0 .. 2 | Ball-in flash after the check (presentation timing). |
| `deadBallPause` | 0.85 | s | 0 .. 5 | Pause after a make or violation before the next check. |
| `passFirst` | false | on/off | validated | 3v3 rule: after every check (tip-off and dead balls) the receiver must pass to a teammate before he can dribble or shoot; the check toss does not count. Red follows it too. Off = v0.17. |
| `passFirstAiDelay` | 0.35 | s | 0 .. 3 | Red receiver holds the check this long before making the first pass. |
| `defenseStartUp` | 48 | px | 0 .. 150 | Defenders line up this much closer to the rim than their man at a check. |

## shooting

| name | v0.17 | unit | safe range | what it does |
|---|---|---|---|---|
| `meterTime` | 0.92 | s | 0.3 .. 3 | Seconds for the shot meter to go from 0 to 1. Scales every window in ms. |
| `shotCenter` | 0.69 | meter | 0.2 .. 0.95 | Center of every green window. |
| `shotAutoFire` | 1.12 | s | 0.5 .. 5 | Holding Shoot this long releases automatically (late). |
| `airballs` | false | on/off | validated | Classify misses: a Blue release at least airballError from the green center, or a Red shot beyond aiMakeRange + airballRangePad, is an AIRBALL: it comes down short and never touches the rim. Make odds are unchanged (only misses are classified). Off = every miss hits the rim (v0.17). |
| `airballError` | 0.35 | meter | 0.05 .. 1.2 | Blue miss is an airball when \|release - shotCenter\| is at least this (very early or very late). |
| `airballRangePad` | 20 | px | 0 .. 200 | Red miss is an airball beyond aiMakeRange + this. |
| `airballShort` | 28 | px | 18 .. 120 | An airball comes down this far short of the rim center, on the shooter's line (rim radius is 11). |
| `airballArc` | 25 | px | 0 .. 200 | 2D height of an airball's arc (lower than shotArc so it visibly comes down short and clear of the rim). |
| `shotFlightTime` | 0.45 | s | 0.1 .. 2 | Ball flight time to the rim (Blue and Red). |
| `shotArc` | 55 | px | 0 .. 200 | Height of the 2D shot arc. The sim tracks this path. |
| `shotNearDist` | 90 | px | 10 .. 169 | CLOSE band ends here (must be inside the arc, 170). |
| `shotMaxRange` | 237 | px | 171 .. 400 | Normal range ends here; beyond it the shot is a HEAVE. |
| `shotWinNear` | 0.19 (350 ms total) | meter½ | 0.005 .. 0.31 | Open window half-width at shotNearDist or closer (.19 = 350 ms total). |
| `shotWinMid` | 0.13 (239 ms total) | meter½ | 0.005 .. 0.31 | Open window half-width at the arc (.13 = 239 ms). |
| `shotWinDeep` | 0.075 (138 ms total) | meter½ | 0.005 .. 0.31 | Open window half-width at shotMaxRange (.075 = 138 ms). |
| `shotWinMin` | 0.0163 (30 ms total) | meter½ | 0.002 .. 0.31 | Floor: no legal shot is ever narrower (.0163 = 30 ms). |
| `heaveBand` | [[270,0.035],[330,0.0175]] | [px, meter½] pairs | validated | Beyond shotMaxRange the half-width falls from shotWinDeep through these points (flat after the last). Starts implicitly at [shotMaxRange, shotWinDeep]. |
| `movingJumperPenalty` | 0.15 | frac | 0 .. 0.9 | Pull-ups and fades: open window x(1 - this). |
| `moveContestStack` | 0.73 | frac | 0 .. 1 | Moving jumpers under pressure p: window also x(1 - this*p). |
| `cutoffMult` | 0.33 | x | 0.05 .. 1 | CONTESTED · CUT OFF window multiplier. |
| `contestRange` | 70 | px | 10 .. 300 | Defenders farther than this apply no pressure. |
| `contestFullDist` | 20 | px | 0 .. 299 | Full proximity at this distance or closer. Must be < contestRange. |
| `contestSide` | 0.35 | frac | 0 .. 1 | Pressure weight from beside the shooter (1 = straight in front, 0 behind). |
| `contestShrink` | 0.6 | frac | 0 .. 0.95 | Window shrinks by up to this fraction at full pressure. |
| `contestedPressure` | 0.25 | frac | 0 .. 1 | Pressure at or above this is labelled CONTESTED. |
| `cutContestPressure` | 0.5 | frac | 0 .. 1 | After a cut-off pickup, the same defender pressuring this hard = CUT OFF tier. |
| `gatherMinSpeed` | 30 | px/s | 0 .. 165 | Slower than this on Shoot press = planted (no drift). |
| `gatherCarry` | 0.41 | frac | 0 .. 1 | Fraction of velocity carried into the gather drift. |
| `gatherTime` | 0.6 | s | 0.05 .. 2 | Drift eases to zero over this time. |
| `gatherMaxDist` | 18 | px | 0 .. 80 | Hard cap on gather drift distance. |
| `layupRange` | 80 | px | 0 .. 200 | Close + fast + toward the rim = layup class. |
| `layupMinSpeed` | 45 | px/s | 0 .. 165 | Minimum speed for the layup class. |
| `forwardDot` | 0.55 | frac | -1 .. 1 | Direction toward the rim (cosine) needed for layup/pull-up vs fade. |

## movement

| name | v0.17 | unit | safe range | what it does |
|---|---|---|---|---|
| `stickMaxSpeed` | 165 | px/s | 20 .. 600 | Full-tilt stick speed for the controlled player. |
| `stickCurve` | 1.6 | x | 0.5 .. 4 | Stick response curve; >1 = finer control near center. |
| `stickRadius` | 46 | css px | 10 .. 150 | Thumb travel for full deflection. |
| `stickDead` | 7 | css px | 0 .. 40 | Dead zone. Must be < stickRadius. |
| `stickKnob` | 30 | css px | 8 .. 80 | Drawn knob size. |
| `stickMode` | "floating" | floating | fixed | validated | floating: the stick plants where the thumb lands (v0.17). fixed: the base stays at the bottom-left (inside the safe area); a touch anywhere in the movement zone steers by its offset from that base, with no initial drag needed. |
| `stickAB` | false | on/off | validated | Playtest only: show a Stick: Fixed / Floating toggle in the pause menu (choice is remembered on this device). |
| `stickInsetX` | 22 | css px | 0 .. 120 | Fixed stick: gap from the left safe-area edge to the ring. |
| `stickInsetY` | 24 | css px | 0 .. 160 | Fixed stick: gap from the bottom safe-area edge to the ring. |
| `stickZoneW` | 0.62 | frac | 0.2 .. 1 | Stick zone: left part of the screen width. |
| `stickZoneTop` | 0.42 | frac | 0 .. 0.95 | Stick zone starts this far down the court. |
| `tapMaxPx` | 13 | css px | 2 .. 60 | A tap may travel at most this far. |
| `tapMaxMs` | 260 | ms | 80 .. 1000 | A quick touch in the stick zone counts as a tap if shorter than this. |
| `tapPickRadius` | 27 | px | 8 .. 80 | Tap within this of a teammate to select him. |
| `tapPickYOffset` | 6 | px | -30 .. 30 | Tap point is shifted down this much (finger covers the body). |
| `landTime` | 0.25 | s | 0 .. 2 | After a Blue release: landing window with capped speed. |
| `landCap` | 30 | px/s | 0 .. 600 | Speed cap reached by the end of landTime. |
| `recoverTime` | 0.3 | s | 0 .. 2 | Then speed eases to full over this time. |
| `bodyRadius` | 19 | px | 4 .. 40 | Player collision distance (no walking through defenders). |
| `handlerVelSmooth` | 12 | 1/s | 1 .. 60 | Smoothing rate of the handler velocity used for shot class. |
| `handOffset` | {"x":12,"y":4} | px | validated | Ball position relative to the holder (2D and rebound catch point). |
| `passSpeed` | 620 | px/s | 100 .. 2000 | Pass travel speed. |
| `catchRadius` | 9 | px | 1 .. 40 | Pass is caught within this distance. |
| `maxStep` | 0.04 | s | 0.01 .. 0.1 | Longest simulation step per frame (slow frames are capped). |
| `timestampMaxSkewMs` | 1000 | ms | 50 .. 5000 | Touch timestamps farther than this from the frame clock are ignored (frame timing used). |
| `keys` | {"move":{"ArrowUp":[0,-1],"ArrowDown":[0,1],"ArrowLeft":[-1,0],"ArrowRight":[1,0],"w":[0,-1],"s":[0,1],"a":[-1,0],"d":[1,0]},"shoot":" ","pass":["1","2","3"]} | key names | validated | Keyboard: move, shoot (hold), pass/switch to teammate 1-3. |

## defense

| name | v0.17 | unit | safe range | what it does |
|---|---|---|---|---|
| `cutAlongMin` | 14 | px | 0 .. 100 | Cutoff: defender must be at least this far ahead of the driver on the drive line. < cutAlongMax. |
| `cutAlongMax` | 34 | px | 1 .. 150 | ...and at most this far. |
| `cutLateral` | 13 | px | 1 .. 60 | ...and within this of the drive line. |
| `cutHold` | 0.08 | s | 0 .. 1 | ...held this long. |
| `cutSetSpeed` | 110 | px/s | 0 .. 600 | ...with sideways speed at or under this (feet set). |
| `cutMinLen` | 2 | px | 0 .. 20 | Ignore drives shorter than this. |
| `cutReact` | 0.35 | s | 0 .. 3 | Red reaction time after being cut off. |
| `cutPassOpenDist` | 60 | px | 0 .. 300 | Red outlet must have no Blue within this. |
| `cutFx` | 0.8 | s | 0 .. 3 | CUT OFF! flash duration. |
| `blockedSpeed` | 1 | px/s | 0 .. 40 | Handler slower than this while pushing = blocked (still counts for a cutoff). |
| `driveMinSpeed` | 40 | px/s | 0 .. 165 | Blue counts as driving above this speed. |
| `redReadLag` | 0.25 | s | 0.01 .. 2 | Red smooths Blue's observed movement over this time. |
| `redShade` | 0.6 | frac | 0 .. 1 | How much Red's on-ball defender shades toward the drive. |
| `redShadeMinDot` | -0.2 | frac | -1 .. 1 | Only shades for drives not pointing away from the rim more than this. |
| `onBallGap` | 29 | px | 5 .. 80 | AI on-ball defender stands this far toward the rim. |
| `onBallSpeed` | 82 | px/s | 10 .. 400 | AI on-ball defender speed. |
| `denyGap` | 32 | px | 5 .. 80 | Off-ball defenders sit this far toward the rim from their man. |
| `denySpeed` | 88 | px/s | 10 .. 400 | Off-ball defender speed. |
| `nailRange` | 124 | px | 0 .. 300 | Ball this close to the rim: nearest wing defender sags to help. |
| `nailWidth` | 183 | px | 0 .. 410 | ...if his man is within this horizontally of the ball. |
| `nailDepth` | 0.26 | frac | 0 .. 1 | ...positioned this fraction of the way toward his man. |
| `nailUp` | 24 | px | 0 .. 100 | ...and this far above the ball. |
| `nailSpeed` | 105 | px/s | 10 .. 400 | ...at this speed. |
| `helpRange` | 160 | px | 0 .. 400 | Red weak-side help: only when the ball is beating its man inside this range. |
| `helpSpeed` | 105 | px/s | 10 .. 400 | Help speed. |
| `helpDepth` | 0.55 | frac | 0 .. 1 | Help position along ball→rim. |
| `aiCloseoutSpeed` | 55 | px/s | 10 .. 400 | AI defender recovering to a kicked-to corner shooter. |
| `offBallSpeed` | 46 | px/s | 0 .. 300 | Off-ball offense idle drift speed. |
| `swayUp` | 20 | px | -100 .. 100 | Off-ball idle spot is this far above the base spot. |
| `swayAmp` | 16 | px | 0 .. 100 | Idle sway amplitude. |
| `swayRate` | 1.52 | rad/s | 0 .. 10 | Idle sway rate. |
| `swayPhase` | 1.8 | rad | 0 .. 6.3 | Phase offset between players. |
| `redDriveSpeed` | 75 | px/s | 10 .. 400 | Red ball handler drive speed. |
| `attackDrive` | {"dx":65,"y":115} | px from rim x / court y | validated | Red drive target while his man is in front. |
| `beatenDrive` | {"dx":22,"y":98} | px from rim x / court y | validated | Red drive target once he has beaten his man. |
| `beatLateral` | 26 | px | 0 .. 100 | On-ball defender counts as beaten when this far off the ball-rim line... |
| `beatDist` | 60 | px | 0 .. 200 | ...or farther than this from the handler. |
| `beatAlongMin` | 4 | px | 0 .. 50 | ...or less than this ahead of him. |
| `beatAlongPad` | 10 | px | 0 .. 50 | Defender may be up to this far past the rim line. |
| `laneFlipEvery` | 4 | turns | 1 .. 20 | Red attacks to the left once every this many possessions... |
| `laneFlipAt` | 1 | turn | 0 .. 19 | ...on this turn of the cycle. Must be < laneFlipEvery. |
| `cornerInset` | 30 | px | 10 .. 100 | Corner spot distance from the sideline. |
| `cornerY` | 95 | px | 53 .. 376 | Corner spot court y. |
| `cornerCutSpeed` | 90 | px/s | 10 .. 400 | Weak-side Red cutting to the corner. |
| `cornerArriveDist` | 14 | px | 1 .. 60 | Counts as arrived in the corner within this. |
| `cornerOpenDist` | 75 | px | 0 .. 300 | Corner is OPEN when no Blue is within this. |
| `laneClearDist` | 18 | px | 0 .. 100 | Pass lane is clear when no Blue is within this of it. |
| `laneSkip` | 24 | px | 0 .. 100 | Ignore defenders this close to the passer when checking the lane. |
| `attackTime` | 0.9 | s | 0 .. 10 | Red never kicks out before this much possession time. |
| `attackRange` | 150 | px | 0 .. 400 | ...and only once the drive is this close to the rim. |
| `finishRange` | 55 | px | 0 .. 200 | Red goes up when he has beaten his man this close. |
| `pressureCheck` | 1.45 | s | 0 .. 14 | Red top handler checks pressure once after this time. |
| `pressureDist` | 40 | px | 0 .. 200 | ...and passes if a Blue is this close. |
| `aiShotTime` | 2 | s | 0 .. 14 | Red pulls up after this much possession time. Must be > attackTime. |
| `shotWindup` | 0.3 | s | 0 .. 3 | Red gather time before release. |
| `cornerWindup` | 0.6 | s | 0 .. 3 | Red corner catch-and-shoot gather (closeout window). |
| `contestDist` | 42 | px | 0 .. 200 | Red shot misses if a Blue is within this at release. |
| `aiMakeRange` | 215 | px | 0 .. 400 | Red misses from beyond this range. |
| `clearMargin` | 16 | px | 0 .. 100 | Red clears to this far past the arc after a live change. |
| `clearSpeed` | 75 | px/s | 10 .. 400 | Red clearing speed. |
| `stealGrace` | 0.035 | s | 0 .. 1 | A pass cannot be stolen in its first this-many seconds. |
| `stealRadius` | 15 | px | 0 .. 60 | A defender within this of the ball in flight steals it. |

## rebounds

| name | v0.17 | unit | safe range | what it does |
|---|---|---|---|---|
| `rebShortRange` | 140 | px | 0 .. 400 | Shots from within this range miss SHORT; farther = LONG. |
| `rebShortDist` | 40 | px | 0 .. 200 | Short miss lands this far off the rim toward the shooter. |
| `rebLongFrac` | 0.55 | frac | 0 .. 2 | Long miss: this fraction of shot range, mirrored to the far side... |
| `rebLongMax` | 130 | px | 0 .. 400 | ...capped at this. |
| `rebShortArea` | 70 | px | 0 .. 300 | Short board: inside position counts within this of the landing spot... |
| `rebInsideBonus` | 30 | px | 0 .. 200 | ...worth this head start. |
| `rebBlockLane` | 16 | px | 0 .. 100 | An opponent within this of your path to the spot (and nearer to it)... |
| `rebBlockPenalty` | 40 | px | 0 .. 300 | ...costs you this much. |
| `rebTime` | 0.38 | s | 0.05 .. 3 | Rebound ball travel time. |
| `rebArc` | 34 | px | 0 .. 200 | Rebound arc height. |
| `rimClearOnly` | false | on/off | validated | Only the DEFENDING team securing a miss that HIT THE RIM must clear the arc (if still inside). Steals and rimless misses (airballs, future blocks) recovered by the other team are live turnovers with no clear. Off = v0.17 (every change of possession inside the arc must clear). |
| `looseTime` | 0.3 | s | 0.05 .. 2 | Rimless miss: ball travel time from where it came down to the player who recovers it. |
| `looseArc` | 10 | px | 0 .. 100 | Rimless miss: arc of that short loose-ball hop. |
| `rebRatingNeutral` | 50 | rating | 0 .. 100 | Rebounding rating used when a player has none. Equal ratings never change who gets a board. |
| `rebContestWindow` | 12 | px | 0 .. 40 | Rating only matters inside this: a contender must be within this much of the positional leader's rebound cost (distance, inside bonus, box-out). Farther = the leader wins outright. |
| `rebUpsetPerPoint` | 0.04 | chance/pt | 0 .. 0.2 | Upset chance per rating point a contender has OVER the leader, at identical position (20 pts = 0.8). Falls linearly to 0 at the edge of rebContestWindow. |
| `rebUpsetMax` | 0.9 | chance | 0 .. 1 | Cap on any upset chance: the positional leader always keeps some chance. |

## players

| name | v0.17 | unit | safe range | what it does |
|---|---|---|---|---|
| `playerRatings` | false | on/off | validated | Experimental: per-player shooting/defense ratings and role tendencies (roster.js). Off = every player identical (v0.17). |
| `ratingNeutral` | 50 | rating | 0 .. 100 | Rating used for a player without one. |
| `shootWinCurve` | [[35,0.45],[60,0.68],[90,1]] | [three rating, x window] | validated | Blue green-window size by the shooter's three rating. 90 = today's window (the specialist reference); 60 = average; 35 = poor. Flat outside the ends. |
| `contestShrinkRated` | 0.78 | frac | 0 .. 0.95 | With ratings on, a full contest shrinks the window by this much (off: contestShrink .6). Clean, well-timed releases still always go in. |
| `defenseCurve` | [[30,0.85],[50,1],[90,1.25]] | [defense rating, x pressure] | validated | Contest strength by the defender's defense rating (pressure capped at 1). |
| `defCutCurve` | [[30,0.85],[50,1],[90,1.4]] | [defense rating, x cut-off lane] | validated | How much of a driver's lane a defender covers for a cut-off (cutAlongMax, cutLateral) by defense rating: the specialist's real edge. Same for Red AI and the Blue player you control. |
| `defSpeedCurve` | [[30,0.9],[50,1],[90,1.3]] | [defense rating, x speed] | validated | AI on-ball defender speed by defense rating (faster = more cut-offs). |
| `aiRangeCurve` | [[35,0.6],[60,0.95],[90,1.12]] | [three rating, x aiMakeRange] | validated | Red make range by three rating (215 x this). |
| `aiOpenCurve` | [[35,1.2],[60,1],[90,0.8]] | [three rating, x contestDist] | validated | Space a Red shooter needs to make it: contestDist (42) x this, against each Blue's reach (defenseCurve). |
| `relocatePad` | 14 | px | 0 .. 80 | Shooter role: relocation spots sit this far beyond the arc. |
| `relocateStick` | 18 | px | 0 .. 100 | Shooter role: only move to a new spot if it is at least this much more open. |
| `relocateSpeed` | 70 | px/s | 10 .. 300 | Shooter role: relocation speed. |
| `popPad` | 26 | px | 0 .. 80 | Stretch-big role: his spot sits this far beyond the arc, at the slot on his side (draws his defender out). |

## app

| name | v0.17 | unit | safe range | what it does |
|---|---|---|---|---|
| `version` | "0.18" | text | validated | Shown in the title. |
| `storageHowto` | "wgn-howto-seen" | key | validated | localStorage key: How-to-play already shown. |
| `ghostClickMs` | 600 | ms | 0 .. 2000 | Ignore the synthetic click this long after a touch tap. |
| `winMenuDelayMs` | 1300 | ms | 0 .. 10000 | Menu opens this long after a game is won. |

## Relationship rules

- checkHold must be < readyTime
- need shotNearDist < court arc < shotMaxRange
- need shotWinNear >= shotWinMid >= shotWinDeep >= shotWinMin
- shotCenter ± shotWinNear must stay inside the meter (0..1)
- shotAutoFire must come after the widest green ends ((shotCenter+shotWinNear)*meterTime)
- heaveBand ranges must increase and start beyond shotMaxRange
- heaveBand half-widths must be in (0, 0.31]
- contestFullDist must be < contestRange
- stickDead must be < stickRadius
- cutAlongMin must be < cutAlongMax
- laneFlipAt must be < laneFlipEvery
- attackTime must be < aiShotTime
- winScore, laneFlipEvery, laneFlipAt must be whole numbers

## Roster ratings (reserved)

Each player in `src/config/roster.js` has `ratings: null`. The slot accepts `{three, inside, finishing, defense, rebounding}` (0..100 each) and validates it, but **nothing in the sim reads it yet**: all players play identically. A test fails if `src/game/` starts reading ratings, so adding them is a deliberate, tested change.
