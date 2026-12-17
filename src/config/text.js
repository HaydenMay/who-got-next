'use strict';
// ============================================================================================
// TEXT: every player-facing string. Functions build the ones that include numbers or team names,
// so rule changes (CFG.winScore, winBy, points) show up in the copy automatically.
const winRule=(sep,by)=>CFG.winBy>1?sep+by+CFG.winBy:'';   // '' at winBy 1: the v0.17 copy, unchanged
// ============================================================================================
const TEXT={
  title:'Who Got Next', gameName:'WHO GOT NEXT',
  team:['Blue','Red'], teamCaps:['BLUE','RED'], sep:' · ',
  tier:{open:'OPEN',contested:'CONTESTED',cutoff:'CONTESTED · CUT OFF',heave:'HEAVE'},
  band:{close:'CLOSE',mid:'MID',deep:'DEEP'},
  cls:{pull:' · PULL-UP',fade:' · FADE',layup:' · LAYUP'},
  why:{airball:early=>'Airball'+(early?' (early)':' (late)'),airballRed:'Airball',tooFar:'Too far',closedOut:'Closed out',contested:'Contested',
    miss:(early,tier)=>(early?'Early':'Late')+({heave:', heave',cutoff:', cut off',contested:', contested'}[tier]||'')},
  msg:{
    intro:()=>CFG.pointsInside+' inside the arc, '+CFG.pointsOutside+' outside. First to '+CFG.winScore+winRule(', ','win by ')+'.',
    drillStart:'Defense drill · check ball', nextRep:'Next rep · check ball', check:t=>'Check ball · '+TEXT.team[t]+' ball', live:'Ball in · live',
    passFirst:t=>t===0?'Ball in · pass first':'Ball in · Red must pass first', redFirstPass:'Red makes the first pass',
    loose:(m,t,same)=>m+' · '+TEXT.team[t]+(same?' recovers':' ball'),
    win:t=>TEXT.team[t]+' wins. Run it back?', mustClear:' · clear it past the arc', stopped:m=>'Stopped! '+m,
    rebound:(m,t,offensive)=>m+' · '+TEXT.team[t]+(offensive?' offensive':'')+' rebound',
    passConfirm:'Tap that teammate again to pass', passBlue:'Pass in motion', passRed:'Red moves the ball',
    shotUp:'Shot up', shotClock:'Shot-clock violation', clearedBlue:'Cleared. Your move.', clearedRed:'Red cleared it',
    blueCutOff:'CUT OFF · picked up: pass or shoot', redCutOff:'CUT OFF · Red picks it up',
    redOutlet:'Cut off · Red finds the open man', redForced:'Cut off · Red forced to shoot',
    redKick:'Help left the corner · Red kicks out', redBeat:'Red beat his man · going up', redPullUp:'Red pulls up',redSwing:'Red swings it',redReset:'Red resets',redOpenLook:'Red has an open look',redLateClock:'Clock running down · Red shoots',redStopperPass:'Stopper kicks it to a shooter',
    redShootsOpen:'Red lets it fly, open', redShootsContested:'Red shoots, contested', openCornerTag:'Open corner · ',
    blueSteal:'Blue steals it!', redSteal:'Red jumped the pass', redCatch:'Red caught it', blueCatch:'Catch. Your move.', cornerCatch:'Corner catch… close out!',
    pumpFake:'Pump fake · pass or shoot',
    scores:(tag,t,pts)=>tag+TEXT.team[t]+' scores +'+pts, misses:(why,t)=>why+' · '+TEXT.team[t]+' misses'},
  // Routine play-by-play the live note no longer shows (the sim still sets it; tests and AI read g.msg unchanged). The note keeps shot
  // feedback (Red's shot open/contested, makes, misses, rebounds, steals), the check / pass-first / clear / shot-clock prompts, the
  // pass-confirm and cut-off instructions, and the result. Score and clock live in the HUD.
  quietMsg:['redKick','redBeat','redPullUp','redSwing','redReset','redOpenLook','redLateClock','redStopperPass','redOutlet','redForced','redCutOff',
    'passBlue','passRed','blueCatch','redCatch','cornerCatch','redFirstPass','clearedRed'],
  hud:{gameScore:(b,r)=>'<span class=blue>'+TEXT.teamCaps[0]+' '+b+'</span> : <span class=red>'+r+' '+TEXT.teamCaps[1]+'</span>',
    drillScore:(s,k)=>'<span class=blue>STOPS '+s+'</span> · <span class=red>'+k+' BUCKETS</span>',
    rulesGame:()=>'FIRST TO '+CFG.winScore+winRule(' · ','WIN BY '), rulesDrill:'DEFENSE DRILL · 1V1', ballClock:(t,s)=>TEXT.teamCaps[t]+' BALL · '+s+'s'},
  roleName:{null:'Average',shooter:'Shooter',stretch:'Stretch big',stopper:'Stopper'},
  lineupName:{mixed:'Mixed',shooters:'Shooters',bigs:'Stretch bigs',stoppers:'Stoppers',average:'All average'},
  btn:{stickMode:m=>'Stick: '+(m==='fixed'?'Fixed':'Floating'),redLineup:n=>'Red: '+TEXT.lineupName[n],passFirst:'Pass first',holdToShoot:'Hold to shoot',clearIt:'Clear it',defending:'Defending',drill:'Defense drill',drillShort:'Drill',threeOnThree:'3v3',
    rematch:'Rematch',restart:'Restart',restartDrill:'Restart drill',startGame:'Start game',resume:'Resume',howTo:'How to play',menu:'❚❚',menuAria:'Pause and menu'},
  menu:{idle:()=>'Streetball · first to '+CFG.winScore+winRule(', ','win by '),pausedDrill:(s,k)=>'Paused · defense drill ('+s+' stops, '+k+' buckets)',pausedGame:(b,r)=>'Paused · Blue '+b+' – '+r+' Red'},
  howTo:()=>[['Move:','touch the lower-left of the court and slide. A stick appears where you touch; lift to stop. Same on offense and defense.'],
    ['Pass:','tap a teammate to aim, tap him again to throw.'+(CFG.passFirst?' After a check, pass to a teammate before moving or shooting.':'')],
    ['Shoot:','hold the Shoot button, release in the green. Closer and more open = bigger window.'],
    ['Defend:','tap a teammate to switch. Beat a driver to his spot to cut him off.'],
    ['Score:',CFG.pointsInside+' inside the arc, '+CFG.pointsOutside+' outside, first to '+CFG.winScore+winRule(', ','win by ')+'. '+(CFG.rimClearOnly?'After a rim-hit defensive rebound inside the arc, clear past the arc. No clear is needed after a steal or airball.':'After a defensive rebound or steal, clear the arc.')]],
  canvas:{passFirst:'PASS FIRST',zone:'HOLD HERE TO MOVE',open:'OPEN',corner:'CORNER',closeOut:'CLOSE OUT!',shooting:'SHOOTING',contested:'CONTESTED',check:'CHECK BALL',cutOff:'CUT OFF!'},
  tips:{idle:'You’re blue. Touch lower-left to plant a stick and move, on offense and defense. Tap-tap a teammate to pass, hold Shoot and release in green.',
    off:'Offense: touch anywhere lower-left to plant a stick, slide to move, lift to stop. Tap a teammate to aim, tap again to pass. Hold Shoot, release in green.',
    def:'Defense: touch anywhere lower-left to plant a stick, slide to move, lift to stop. Tap a blue teammate to switch.',
    drill:'Defense drill: plant the stick lower-left and beat Red to his spot. Get your body in his lane to cut the drive off.'},
  gfx:{prefix:'Graphics: ',loading:'2D · loading 3D…',on:r=>'3D · three r'+r,noWebGL:'2D fallback (no WebGL)',lost:'2D fallback (WebGL lost)',libFail:why=>'2D fallback (3D library '+why+')'},
  aria:{court:'Streetball half court'},
};
