'use strict';
// ============================================================================================
// GAMEPLAY TUNING: every designer-facing gameplay number lives here, once.
// These defaults ARE the "v0.17" baseline. Do not edit them to try a change; add a preset in
// presets.js instead, so v0.17 stays reproducible (tests/parity.test.js fails if a default moves).
//
// Units used below:
//   px      court units. The court is 410 x 400 units; a player body is about 19 units in radius.
//   px/s    court units per second.        s   seconds (simulation time).   ms  milliseconds.
//   frac    fraction 0..1.                  x   multiplier.                  css px  screen pixels.
//   meter   position on the shot meter (0 = press, 1 = full; the meter fills in meterTime seconds).
//   meter½  HALF-width of a green window on the meter. Total window in ms = 2 * value * meterTime * 1000.
//           Example: 0.075 half-width with meterTime 0.92 = 138 ms total.  (docs/TUNING.md lists every one in ms.)
// ============================================================================================
(()=>{const n=WGN.n,x=WGN.x;
const pairList=(minLen)=>v=>!Array.isArray(v)||v.length<minLen||v.some(p=>!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite))?'must be a list of at least '+minLen+' [number, number] pairs':'';
const vec=keys=>v=>v&&typeof v==='object'&&keys.every(k=>Number.isFinite(v[k]))?'':'must be an object with numeric '+keys.join(', ');
const keyMap=v=>{if(!v||typeof v!=='object')return 'must be an object';if(!v.move||typeof v.move!=='object')return 'needs move: {key:[dx,dy]}';
  for(const [k,d] of Object.entries(v.move))if(!Array.isArray(d)||d.length!==2||!d.every(Number.isFinite))return 'move.'+k+' must be [dx, dy]';
  if(typeof v.shoot!=='string'||!v.shoot)return 'shoot must be a key name';if(!Array.isArray(v.pass)||v.pass.length!==3||v.pass.some(s=>typeof s!=='string'))return 'pass must be 3 key names (teammates 1-3)';return '';};

WGN.tuning={
// ---------------------------------------------------------------- match rules
match:{
  winScore:        n(7,   'points',1,50,  'First team to this many points wins.'),
  pointsInside:    n(1,   'points',0,10,  'Points for a make inside the arc.'),
  pointsOutside:   n(2,   'points',0,10,  'Points for a make from the arc or deeper.'),
  shotClock:       n(14,  's',3,60,       'Shot clock per possession.'),
  readyTime:       n(1.0, 's',.2,5,       'Dead-ball check: time from lineup until the ball is live.'),
  checkHold:       n(.45, 's',0,4.9,      'Part of readyTime the checker holds the ball before tossing it in. Must be < readyTime.'),
  goFlash:         n(.45, 's',0,2,        'Ball-in flash after the check (presentation timing).'),
  deadBallPause:   n(.85, 's',0,5,        'Pause after a make or violation before the next check.'),
  defenseStartUp:  n(48,  'px',0,150,     'Defenders line up this much closer to the rim than their man at a check.'),
},
// ---------------------------------------------------------------- shooting + contest
shooting:{
  meterTime:       n(.92, 's',.3,3,       'Seconds for the shot meter to go from 0 to 1. Scales every window in ms.'),
  shotCenter:      n(.69, 'meter',.2,.95, 'Center of every green window.'),
  shotAutoFire:    n(1.12,'s',.5,5,       'Holding Shoot this long releases automatically (late).'),
  shotFlightTime:  n(.45, 's',.1,2,       'Ball flight time to the rim (Blue and Red).'),
  shotArc:         n(55,  'px',0,200,     'Height of the 2D shot arc. The sim tracks this path.'),
  shotNearDist:    n(90,  'px',10,169,    'CLOSE band ends here (must be inside the arc, 170).'),
  shotMaxRange:    n(237, 'px',171,400,   'Normal range ends here; beyond it the shot is a HEAVE.'),
  shotWinNear:     n(.19, 'meter½',.005,.31,'Open window half-width at shotNearDist or closer (.19 = 350 ms total).'),
  shotWinMid:      n(.13, 'meter½',.005,.31,'Open window half-width at the arc (.13 = 239 ms).'),
  shotWinDeep:     n(.075,'meter½',.005,.31,'Open window half-width at shotMaxRange (.075 = 138 ms).'),
  shotWinMin:      n(.0163,'meter½',.002,.31,'Floor: no legal shot is ever narrower (.0163 = 30 ms).'),
  heaveBand:       x([[270,.035],[330,.0175]],'[px, meter½] pairs',pairList(1),'Beyond shotMaxRange the half-width falls from shotWinDeep through these points (flat after the last). Starts implicitly at [shotMaxRange, shotWinDeep].'),
  movingJumperPenalty:n(.15,'frac',0,.9,  'Pull-ups and fades: open window x(1 - this).'),
  moveContestStack:n(.73, 'frac',0,1,     'Moving jumpers under pressure p: window also x(1 - this*p).'),
  cutoffMult:      n(.33, 'x',.05,1,      'CONTESTED · CUT OFF window multiplier.'),
  contestRange:    n(70,  'px',10,300,    'Defenders farther than this apply no pressure.'),
  contestFullDist: n(20,  'px',0,299,     'Full proximity at this distance or closer. Must be < contestRange.'),
  contestSide:     n(.35, 'frac',0,1,     'Pressure weight from beside the shooter (1 = straight in front, 0 behind).'),
  contestShrink:   n(.6,  'frac',0,.95,   'Window shrinks by up to this fraction at full pressure.'),
  contestedPressure:n(.25,'frac',0,1,     'Pressure at or above this is labelled CONTESTED.'),
  cutContestPressure:n(.5,'frac',0,1,     'After a cut-off pickup, the same defender pressuring this hard = CUT OFF tier.'),
  gatherMinSpeed:  n(30,  'px/s',0,165,   'Slower than this on Shoot press = planted (no drift).'),
  gatherCarry:     n(.41, 'frac',0,1,     'Fraction of velocity carried into the gather drift.'),
  gatherTime:      n(.6,  's',.05,2,      'Drift eases to zero over this time.'),
  gatherMaxDist:   n(18,  'px',0,80,      'Hard cap on gather drift distance.'),
  layupRange:      n(80,  'px',0,200,     'Close + fast + toward the rim = layup class.'),
  layupMinSpeed:   n(45,  'px/s',0,165,   'Minimum speed for the layup class.'),
  forwardDot:      n(.55, 'frac',-1,1,    'Direction toward the rim (cosine) needed for layup/pull-up vs fade.'),
},
// ---------------------------------------------------------------- movement + input
movement:{
  stickMaxSpeed:   n(165, 'px/s',20,600,  'Full-tilt stick speed for the controlled player.'),
  stickCurve:      n(1.6, 'x',.5,4,       'Stick response curve; >1 = finer control near center.'),
  stickRadius:     n(46,  'css px',10,150,'Thumb travel for full deflection.'),
  stickDead:       n(7,   'css px',0,40,  'Dead zone. Must be < stickRadius.'),
  stickKnob:       n(30,  'css px',8,80,  'Drawn knob size.'),
  stickZoneW:      n(.62, 'frac',.2,1,    'Stick zone: left part of the screen width.'),
  stickZoneTop:    n(.42, 'frac',0,.95,   'Stick zone starts this far down the court.'),
  tapMaxPx:        n(13,  'css px',2,60,  'A tap may travel at most this far.'),
  tapMaxMs:        n(260, 'ms',80,1000,   'A quick touch in the stick zone counts as a tap if shorter than this.'),
  tapPickRadius:   n(27,  'px',8,80,      'Tap within this of a teammate to select him.'),
  tapPickYOffset:  n(6,   'px',-30,30,    'Tap point is shifted down this much (finger covers the body).'),
  landTime:        n(.25, 's',0,2,        'After a Blue release: landing window with capped speed.'),
  landCap:         n(30,  'px/s',0,600,   'Speed cap reached by the end of landTime.'),
  recoverTime:     n(.3,  's',0,2,        'Then speed eases to full over this time.'),
  bodyRadius:      n(19,  'px',4,40,      'Player collision distance (no walking through defenders).'),
  handlerVelSmooth:n(12,  '1/s',1,60,     'Smoothing rate of the handler velocity used for shot class.'),
  handOffset:      x({x:12,y:4},'px',vec(['x','y']),'Ball position relative to the holder (2D and rebound catch point).'),
  passSpeed:       n(620, 'px/s',100,2000,'Pass travel speed.'),
  catchRadius:     n(9,   'px',1,40,      'Pass is caught within this distance.'),
  maxStep:         n(.04, 's',.01,.1,     'Longest simulation step per frame (slow frames are capped).'),
  timestampMaxSkewMs:n(1000,'ms',50,5000, 'Touch timestamps farther than this from the frame clock are ignored (frame timing used).'),
  keys:            x({move:{ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],w:[0,-1],s:[0,1],a:[-1,0],d:[1,0]},shoot:' ',pass:['1','2','3']},'key names',keyMap,'Keyboard: move, shoot (hold), pass/switch to teammate 1-3.'),
},
// ---------------------------------------------------------------- defense + Red AI
defense:{
  cutAlongMin:     n(14,  'px',0,100,     'Cutoff: defender must be at least this far ahead of the driver on the drive line. < cutAlongMax.'),
  cutAlongMax:     n(34,  'px',1,150,     '...and at most this far.'),
  cutLateral:      n(13,  'px',1,60,      '...and within this of the drive line.'),
  cutHold:         n(.08, 's',0,1,        '...held this long.'),
  cutSetSpeed:     n(110, 'px/s',0,600,   '...with sideways speed at or under this (feet set).'),
  cutMinLen:       n(2,   'px',0,20,      'Ignore drives shorter than this.'),
  cutReact:        n(.35, 's',0,3,        'Red reaction time after being cut off.'),
  cutPassOpenDist: n(60,  'px',0,300,     'Red outlet must have no Blue within this.'),
  cutFx:           n(.8,  's',0,3,        'CUT OFF! flash duration.'),
  blockedSpeed:    n(1,   'px/s',0,40,    'Handler slower than this while pushing = blocked (still counts for a cutoff).'),
  driveMinSpeed:   n(40,  'px/s',0,165,   'Blue counts as driving above this speed.'),
  redReadLag:      n(.25, 's',.01,2,      'Red smooths Blue\'s observed movement over this time.'),
  redShade:        n(.6,  'frac',0,1,     'How much Red\'s on-ball defender shades toward the drive.'),
  redShadeMinDot:  n(-.2, 'frac',-1,1,    'Only shades for drives not pointing away from the rim more than this.'),
  onBallGap:       n(29,  'px',5,80,      'AI on-ball defender stands this far toward the rim.'),
  onBallSpeed:     n(82,  'px/s',10,400,  'AI on-ball defender speed.'),
  denyGap:         n(32,  'px',5,80,      'Off-ball defenders sit this far toward the rim from their man.'),
  denySpeed:       n(88,  'px/s',10,400,  'Off-ball defender speed.'),
  nailRange:       n(124, 'px',0,300,     'Ball this close to the rim: nearest wing defender sags to help.'),
  nailWidth:       n(183, 'px',0,410,     '...if his man is within this horizontally of the ball.'),
  nailDepth:       n(.26, 'frac',0,1,     '...positioned this fraction of the way toward his man.'),
  nailUp:          n(24,  'px',0,100,     '...and this far above the ball.'),
  nailSpeed:       n(105, 'px/s',10,400,  '...at this speed.'),
  helpRange:       n(160, 'px',0,400,     'Red weak-side help: only when the ball is beating its man inside this range.'),
  helpSpeed:       n(105, 'px/s',10,400,  'Help speed.'),
  helpDepth:       n(.55, 'frac',0,1,     'Help position along ball→rim.'),
  aiCloseoutSpeed: n(55,  'px/s',10,400,  'AI defender recovering to a kicked-to corner shooter.'),
  offBallSpeed:    n(46,  'px/s',0,300,   'Off-ball offense idle drift speed.'),
  swayUp:          n(20,  'px',-100,100,  'Off-ball idle spot is this far above the base spot.'),
  swayAmp:         n(16,  'px',0,100,     'Idle sway amplitude.'),
  swayRate:        n(1.52,'rad/s',0,10,   'Idle sway rate.'),
  swayPhase:       n(1.8, 'rad',0,6.3,    'Phase offset between players.'),
  redDriveSpeed:   n(75,  'px/s',10,400,  'Red ball handler drive speed.'),
  attackDrive:     x({dx:65,y:115},'px from rim x / court y',vec(['dx','y']),'Red drive target while his man is in front.'),
  beatenDrive:     x({dx:22,y:98},'px from rim x / court y',vec(['dx','y']),'Red drive target once he has beaten his man.'),
  beatLateral:     n(26,  'px',0,100,     'On-ball defender counts as beaten when this far off the ball-rim line...'),
  beatDist:        n(60,  'px',0,200,     '...or farther than this from the handler.'),
  beatAlongMin:    n(4,   'px',0,50,      '...or less than this ahead of him.'),
  beatAlongPad:    n(10,  'px',0,50,      'Defender may be up to this far past the rim line.'),
  laneFlipEvery:   n(4,   'turns',1,20,   'Red attacks to the left once every this many possessions...'),
  laneFlipAt:      n(1,   'turn',0,19,    '...on this turn of the cycle. Must be < laneFlipEvery.'),
  cornerInset:     n(30,  'px',10,100,    'Corner spot distance from the sideline.'),
  cornerY:         n(95,  'px',53,376,    'Corner spot court y.'),
  cornerCutSpeed:  n(90,  'px/s',10,400,  'Weak-side Red cutting to the corner.'),
  cornerArriveDist:n(14,  'px',1,60,      'Counts as arrived in the corner within this.'),
  cornerOpenDist:  n(75,  'px',0,300,     'Corner is OPEN when no Blue is within this.'),
  laneClearDist:   n(18,  'px',0,100,     'Pass lane is clear when no Blue is within this of it.'),
  laneSkip:        n(24,  'px',0,100,     'Ignore defenders this close to the passer when checking the lane.'),
  attackTime:      n(.9,  's',0,10,       'Red never kicks out before this much possession time.'),
  attackRange:     n(150, 'px',0,400,     '...and only once the drive is this close to the rim.'),
  finishRange:     n(55,  'px',0,200,     'Red goes up when he has beaten his man this close.'),
  pressureCheck:   n(1.45,'s',0,14,       'Red top handler checks pressure once after this time.'),
  pressureDist:    n(40,  'px',0,200,     '...and passes if a Blue is this close.'),
  aiShotTime:      n(2.0, 's',0,14,       'Red pulls up after this much possession time. Must be > attackTime.'),
  shotWindup:      n(.3,  's',0,3,        'Red gather time before release.'),
  cornerWindup:    n(.6,  's',0,3,        'Red corner catch-and-shoot gather (closeout window).'),
  contestDist:     n(42,  'px',0,200,     'Red shot misses if a Blue is within this at release.'),
  aiMakeRange:     n(215, 'px',0,400,     'Red misses from beyond this range.'),
  clearMargin:     n(16,  'px',0,100,     'Red clears to this far past the arc after a live change.'),
  clearSpeed:      n(75,  'px/s',10,400,  'Red clearing speed.'),
  stealGrace:      n(.035,'s',0,1,        'A pass cannot be stolen in its first this-many seconds.'),
  stealRadius:     n(15,  'px',0,60,      'A defender within this of the ball in flight steals it.'),
},
// ---------------------------------------------------------------- rebounds
rebounds:{
  rebShortRange:   n(140, 'px',0,400,     'Shots from within this range miss SHORT; farther = LONG.'),
  rebShortDist:    n(40,  'px',0,200,     'Short miss lands this far off the rim toward the shooter.'),
  rebLongFrac:     n(.55, 'frac',0,2,     'Long miss: this fraction of shot range, mirrored to the far side...'),
  rebLongMax:      n(130, 'px',0,400,     '...capped at this.'),
  rebShortArea:    n(70,  'px',0,300,     'Short board: inside position counts within this of the landing spot...'),
  rebInsideBonus:  n(30,  'px',0,200,     '...worth this head start.'),
  rebBlockLane:    n(16,  'px',0,100,     'An opponent within this of your path to the spot (and nearer to it)...'),
  rebBlockPenalty: n(40,  'px',0,300,     '...costs you this much.'),
  rebTime:         n(.38, 's',.05,3,      'Rebound ball travel time.'),
  rebArc:          n(34,  'px',0,200,     'Rebound arc height.'),
  rebRatingNeutral:n(50,  'rating',0,100, 'Rebounding rating used when a player has none. Equal ratings never change who gets a board.'),
  rebContestWindow:n(12,  'px',0,40,      'Rating only matters inside this: a contender must be within this much of the positional leader\'s rebound cost (distance, inside bonus, box-out). Farther = the leader wins outright.'),
  rebUpsetPerPoint:n(.04, 'chance/pt',0,.2,'Upset chance per rating point a contender has OVER the leader, at identical position (20 pts = 0.8). Falls linearly to 0 at the edge of rebContestWindow.'),
  rebUpsetMax:     n(.9,  'chance',0,1,   'Cap on any upset chance: the positional leader always keeps some chance.'),
},
// ---------------------------------------------------------------- app (not gameplay)
app:{
  version:         x('0.18','text',v=>typeof v==='string'&&v?'':'must be a non-empty string','Shown in the title.'),
  storageHowto:    x('wgn-howto-seen','key',v=>typeof v==='string'&&v?'':'must be a non-empty string','localStorage key: How-to-play already shown.'),
  ghostClickMs:    n(600, 'ms',0,2000,    'Ignore the synthetic click this long after a touch tap.'),
  winMenuDelayMs:  n(1300,'ms',0,10000,   'Menu opens this long after a game is won.'),
},
};
// Cross-value rules: [message, test]. test(c, k) must be true; c = flat resolved tuning, k = resolved court.
WGN.tuningRules=[
  ['checkHold must be < readyTime', (c)=>c.checkHold<c.readyTime],
  ['need shotNearDist < court arc < shotMaxRange', (c,k)=>c.shotNearDist<k.arc&&k.arc<c.shotMaxRange],
  ['need shotWinNear >= shotWinMid >= shotWinDeep >= shotWinMin', c=>c.shotWinNear>=c.shotWinMid&&c.shotWinMid>=c.shotWinDeep&&c.shotWinDeep>=c.shotWinMin],
  ['shotCenter ± shotWinNear must stay inside the meter (0..1)', c=>c.shotCenter-c.shotWinNear>=0&&c.shotCenter+c.shotWinNear<=1],
  ['shotAutoFire must come after the widest green ends ((shotCenter+shotWinNear)*meterTime)', c=>c.shotAutoFire>(c.shotCenter+c.shotWinNear)*c.meterTime],
  ['heaveBand ranges must increase and start beyond shotMaxRange', c=>c.heaveBand.every((p,i)=>p[0]>(i?c.heaveBand[i-1][0]:c.shotMaxRange))],
  ['heaveBand half-widths must be in (0, 0.31]', c=>c.heaveBand.every(p=>p[1]>0&&p[1]<=.31)],
  ['contestFullDist must be < contestRange', c=>c.contestFullDist<c.contestRange],
  ['stickDead must be < stickRadius', c=>c.stickDead<c.stickRadius],
  ['cutAlongMin must be < cutAlongMax', c=>c.cutAlongMin<c.cutAlongMax],
  ['laneFlipAt must be < laneFlipEvery', c=>c.laneFlipAt<c.laneFlipEvery],
  ['attackTime must be < aiShotTime', c=>c.attackTime<c.aiShotTime],
  ['winScore, laneFlipEvery, laneFlipAt must be whole numbers', c=>Number.isInteger(c.laneFlipEvery)&&Number.isInteger(c.laneFlipAt)&&Number.isInteger(c.winScore)],
];
})();
