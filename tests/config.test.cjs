// Config validation: bad presets fail clearly; every shipped preset is valid; defaults stay the v0.17 baseline.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const ROOT=path.join(__dirname,'..');
const WGN=(()=>{const ctx=vm.createContext({});for(const f of ['namespace','court','tuning','colors','layout','roster','visuals','presets'])vm.runInContext(fs.readFileSync(path.join(ROOT,'src/config',f+'.js'),'utf8'),ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT,'src/config/resolve.js'),'utf8').split('WGN.config=')[0],ctx);return vm.runInContext('WGN',ctx);})();
const bad=(o,re)=>assert.throws(()=>WGN.resolveConfig('v0.17',o),e=>{assert.match(e.message,re);return true;});
test('every shipped preset resolves',()=>{for(const n of Object.keys(WGN.presets))WGN.resolveConfig(n,null);});
test('baseline v0.17 = golden values (edit presets, not defaults)',()=>{const golden=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/v0.17-config.json'),'utf8'));
  const c=WGN.resolveConfig('v0.17',null);const now=JSON.parse(JSON.stringify({CFG:c.CFG,COLORS:c.COLORS,LAYOUT:c.LAYOUT,COURT:c.COURT,VIS:c.VIS,ROSTER:c.ROSTER}));delete now.CFG.version;delete golden.CFG.version;for(const k of ["stickMode","stickAB","catchRampStart","catchRampTime","previewDenyGap","previewShooterCut","previewNoThreeGap","screenPlay","scrWeight","scrNoneWeight","scrMinClock","scrReach","scrCutReach","scrGap","scrBody","scrAwayDot","scrCurlR","scrCurlReach","scrCurlTurn","scrPrefBonus","scrDetour","scrEdgeTime","scrSpeed","scrSetTime","scrPlantTime","scrCutSpeed","scrCutTime","scrHold","scrTail","scrCoverSlack","stickInsetX","stickInsetY","playerRatings","ratingNeutral","shootWinCurve","contestShrinkRated","defenseCurve","defCutCurve","defSpeedCurve","aiRangeCurve","aiOpenCurve","relocatePad","relocateStick","relocateSpeed","popPad","airballArc","passFirst","passFirstAiDelay","airballs","airballError","airballRangePad","airballShort","rimClearOnly","looseTime","looseArc","rebRatingNeutral","rebContestWindow","rebUpsetPerPoint","rebUpsetMax","outletCut","outletSpeed","outletTime","outletHold","outletRingPad","outletSpots","outletLaneMin","outletMinWindow","outletMinPass","outletSpacing","outletDistCost","redReads","redLaneSafe","redRoomCap","redOpenBonus","redSwingGain","redTieEps","redMinLook","redStallTime","redStallSpeed","redMaxLook","redMaxSwings","redMaxResets","redResetTime","redResetPad","redCutHold","redLowClock","redLastPassClock","redHelp","redHelpRange","redHelpDrive","redHelpReact","redHelpGap","redHelpPaint","redHelpHold","redHelpNear","redHelpSlack","redHelpLose","redHelpCool","openJumperTrim","gamePlans","redReactTime","planSpaceRange","planSpaceLose","planSpaceRingPad","planSpaceReach","planSpacing","planSpaceLook","planSpaceLane","planSpaceDistCost","planSpaceSpeed","planCutDx","planCutDy","planCutBeat","planCutWide","planCutLane","planCutCrowd","planCutSpeed","planCutTime","planCutHold","planCutCool","planTriesPerCatch","planAttemptGap","planReadDelay","planShowMinClock","planShowHandlerMin","planShowMin","planShowReach","planShowSpeed","planShowLook","planShowFrom","planShowLane","planShowMinWindow","planShowCheck","planShowHold","planPerimPad","winBy","redDecide","decTemp","decBand","decPickMode","decPulls","decJumperMin","decPutbackMax","decCutCost","offBallCushion","cushionNear","cushionPerPx","cushionMax","cushionBallBias","cushionDangerIn","cushionDangerOut","cushionShooterCut","cushionBlend","cushionInsideFade","trapOutlet","trapRead","trapMinWindow","trapCooldown","trapMaxShows","decDriveOpen","decDriveCost","decKeepValue","decResetValue","decShotFar","decShootK","redPlans","redPlanFloor","recLeanMin","recLeanMax","redPlanPivot","redPlanScale","redPlanBias","redPassCost","redMaxReads","redAngleWait","redRedrivePenalty","planNoThreeGap","deepContestFloor","deepContestKnee","openTrimFade"])delete now.CFG[k];delete now.VIS.airballEndH;   // added presentation knob (possession-rules airball path)
  // New tuning is dormant for legacy players; preserve the exact golden comparisons for all old fields.
  for(const k of ['closeFinishDist', 'closeBlendDist', 'finishWinCurve', 'aiFinishOpenCurve', 'sixSpeedCurve', 'sixDribbleCurve', 'sixPaceClamp', 'sixTurnLoss', 'sixTurnCurve', 'sixTurnRecover', 'rimFinishDist', 'iqBallShare', 'iqReadCurve', 'iqCutRead', 'iqOutletWeight', 'iqHelpCurve', 'iqBoardReact', 'iqBoardSpeed', 'iqBoardNear'])delete now.CFG[k];
  now.ROSTER.forEach(p=>{assert.equal(p.role,null);delete p.role;});   // experimental role slot, null by default
  assert.deepEqual(now,golden);});
test('malformed values fail with the name, value and allowed range',()=>{
  bad({shooting:{shotWinDeep:.5}},/shooting\.shotWinDeep = 0\.5: must be 0\.005\.\.0\.31 meter½/);
  bad({movement:{stickMaxSpeed:'fast'}},/movement\.stickMaxSpeed = "fast": must be a number/);
  bad({movement:{stickMaxSpeed:NaN}},/stickMaxSpeed/);
  bad({shooting:{shotWinDep:.06}},/shooting\.shotWinDep: unknown tuning name/);
  bad({defense:{stickMaxSpeed:100}},/defense\.stickMaxSpeed: unknown tuning name \(it lives in movement\)/);
  bad({shooting:{heaveBand:[[300]]}},/heaveBand/);
  bad({colors:{meter:{green:5}}},/colors\.meter\.green = 5: must be a string/);
  bad({colors:{meter:{gren:'#fff'}}},/colors\.meter\.gren: unknown name/);
  bad({speling:{}},/unknown section "speling"/);
  bad({roster:{2:{jersey:150}}},/roster\.2\.jersey must be a whole number 0\.\.99/);});
test('relationships between values are checked',()=>{
  bad({shooting:{shotWinMid:.2}},/shotWinNear >= shotWinMid/);
  bad({shooting:{contestFullDist:80}},/contestFullDist must be < contestRange/);
  bad({movement:{stickRadius:20,stickDead:25}},/stickDead must be < stickRadius/);
  bad({match:{checkHold:1.5}},/checkHold must be < readyTime/);
  bad({shooting:{heaveBand:[[200,.03]]}},/heaveBand ranges must increase and start beyond shotMaxRange/);
  bad({shooting:{shotAutoFire:.6}},/shotAutoFire must come after/);});
test('all problems are reported at once',()=>{assert.throws(()=>WGN.resolveConfig('v0.17',{shooting:{shotWinDeep:9},movement:{stickDead:-1}}),e=>e.message.split('\n - ').length===3);});
test('roster ratings: null by default, validated, other attributes remain unused',()=>{
  assert.ok(WGN.resolveConfig('v0.17',null).ROSTER.every(p=>p.ratings===null));
  WGN.resolveConfig('v0.17',{roster:{0:{ratings:{three:80,defense:40}}}});
  bad({roster:{0:{ratings:{dunk:99}}}},/roster\.0\.ratings\.dunk: unknown rating/);bad({roster:{0:{ratings:{three:120}}}},/three must be 0\.\.100/);
  const src=fs.readdirSync(path.join(ROOT,'src/game')).map(f=>fs.readFileSync(path.join(ROOT,'src/game',f),'utf8')).join('');assert.ok(!/ratings\.(three|inside|finishing|defense)/.test(src),'other ratings remain unused');});
test('unknown preset name is a clear error',()=>assert.throws(()=>WGN.resolveConfig('nope',null),/unknown preset "nope"/));
