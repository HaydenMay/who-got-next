'use strict';
// ============================================================================================
// CIRCUIT (playtest): one run of three 3v3 half-court games, first to CFG.winScore; a loss ends the run.
// Opponents in order; only the LAST trio is shown before entering (scouting). After wins 1 and 2 you may swap one
// teammate for one player from the team you just beat. All three slots are eligible.
// Player fields: displayName (shown), name (identity), jersey, skin (colors.scene.skin index), look ('brown'|'blond'|'bald'),
// role (roster.js WGN.roles), ratings {three, defense, rebounding} (0-100). A recruit keeps all of these; team colors come from his new side.
// Recruit ratings are unchanged. Glue exceeds the initial Average player in all three displayed ratings;
// other recruit comparisons retain the original sidegrade checks.
// ============================================================================================
WGN.circuit={
  name:'Who Got Next Circuit',
  // UI copy (simple functional playtest screens; Codex owns the visual pass).
  text:{
    entry:'Circuit Run', menuEntry:'Circuit Run', quit:'Quit Run',
    title:'CIRCUIT RUN', stage:(n,of)=>'CIRCUIT · GAME '+n+' OF '+of,
    rules:(n,score)=>'Win '+n+' straight half-court games, first to '+score+(CFG.winBy>1?', win by '+CFG.winBy:'')+'. One loss ends the run. After wins 1 and '+(n-1)+' you may recruit one player from the team you just beat.',
    scout:'Waiting at the end', start:'Start Circuit', back:'Back',
    won:(s0,s1,opp,w,n)=>'You beat '+opp+' '+s0+'–'+s1+' · '+w+' of '+n+' won',
    compareTitle:'Choose a recruit', recruits:'Recruits', team:'Your team', teamCompare:'Your team · change if replaced',
    recruit:'Recruit', nobody:'Recruit Nobody',
    keepTitle:'Keep your current team?', keepWarning:"You will keep your current team and won't get another chance to recruit these players.",
    keepYes:'Yes, keep my team', keepNo:'No, go back',
    lost:(s0,s1,opp,game)=>'Run over · lost '+s0+'–'+s1+' to '+opp+' in game '+game,
    cleared:n=>'Circuit cleared · '+n+' straight wins',
    again:'New Run', quick:'Quick Play',
    place:{park:'The Park',rec:'The Rec'}, enterRec:'Enter The Rec', recStage:'THE REC',
    unlocked:'The Rec is unlocked on this device.',
    unlockFailed:"The Rec is unlocked for now, but this device couldn't save it: it will be locked again after you close or reload the page.",
    stat:{three:'Shooting',defense:'Defense',rebounding:'Rebounding'},
  },
  colors:{better:'#7bd88f',worse:'#ff8a7a',same:'#d6e0f0'},
  // Device-local progression (no accounts, no currency, no run save): which places are unlocked. Unknown/other versions read as locked.
  progress:{key:'wgn-progress',version:1,places:['rec']},
  opponents:[
    {name:'Rec Center Regulars',players:[
      {displayName:'#22 Pop',name:'Pop',jersey:22,skin:1,look:'bald',role:'stretch',ratings:{three:70,defense:50,rebounding:84}},
      {displayName:'#9 Flash',name:'Flash',jersey:9,skin:0,look:'blond',role:'shooter',ratings:{three:80,defense:40,rebounding:40}},
      {displayName:'#31 Tank',name:'Tank',jersey:31,skin:1,look:'brown',role:null,ratings:{three:50,defense:60,rebounding:60}}]},
    {name:'Southside Lockdown',players:[
      {displayName:'#4 Glue',name:'Glue',jersey:4,skin:0,look:'brown',role:null,ratings:{three:70,defense:75,rebounding:50}},
      {displayName:'#13 Wall',name:'Wall',jersey:13,skin:1,look:'bald',role:'stopper',ratings:{three:30,defense:94,rebounding:60}},
      {displayName:'#2 Jet',name:'Jet',jersey:2,skin:0,look:'blond',role:'shooter',ratings:{three:86,defense:50,rebounding:35}}]},
    {name:'The Kings',players:[
      {displayName:'#1 Ice',name:'Ice',jersey:1,skin:0,look:'blond',role:'shooter',ratings:{three:94,defense:50,rebounding:45}},
      {displayName:'#33 Tower',name:'Tower',jersey:33,skin:1,look:'bald',role:'stretch',ratings:{three:75,defense:62,rebounding:88}},
      {displayName:'#0 Lock',name:'Lock',jersey:0,skin:1,look:'brown',role:'stopper',ratings:{three:40,defense:96,rebounding:62}}]},
  ],
  // THE REC (unlocked by a Park clear). Same flow and rules; the difference is how each trio plays, not how good it is on paper
  // (each trio's rating mean sits inside The Park's range). tendency: hidden multipliers (clamped to CFG.recLeanMin..recLeanMax) on Red's
  // existing hidden plan weights (offense: space/cut, defense: balanced/no-threes) and on the shared tagged pool (screen vs none). Red
  // still plays every possession through its own legal reads; nothing is scripted or forced, and the plan is never shown.
  rec:{name:'The Rec',opponents:[
    {name:'Downtown Cutters',tendency:{offense:{cut:3,space:.5},defense:{balanced:1.5,'no-threes':.75},pool:{screen:2.5,none:.5}},players:[
      {displayName:'#8 Slash',name:'Slash',jersey:8,skin:1,look:'brown',role:null,ratings:{three:58,defense:62,rebounding:66}},
      {displayName:'#21 Pick',name:'Pick',jersey:21,skin:0,look:'bald',role:'stretch',ratings:{three:66,defense:60,rebounding:80}},
      {displayName:'#5 Curl',name:'Curl',jersey:5,skin:1,look:'blond',role:'shooter',ratings:{three:78,defense:52,rebounding:44}}]},
    {name:'Arc Spacers',tendency:{offense:{space:3,cut:.5},defense:{balanced:1.5,'no-threes':.75},pool:{screen:1,none:1}},players:[
      {displayName:'#11 Swish',name:'Swish',jersey:11,skin:0,look:'blond',role:'shooter',ratings:{three:88,defense:46,rebounding:40}},
      {displayName:'#3 Corner',name:'Corner',jersey:3,skin:1,look:'brown',role:'shooter',ratings:{three:84,defense:52,rebounding:42}},
      {displayName:'#44 Anchor',name:'Anchor',jersey:44,skin:1,look:'bald',role:'stretch',ratings:{three:70,defense:64,rebounding:82}}]},
    {name:'The Wall',tendency:{offense:{space:1,cut:1},defense:{'no-threes':4,balanced:.25},pool:{screen:.3,none:1.5}},players:[
      {displayName:'#50 Brick',name:'Brick',jersey:50,skin:1,look:'bald',role:'stopper',ratings:{three:34,defense:90,rebounding:70}},
      {displayName:'#7 Hands',name:'Hands',jersey:7,skin:0,look:'brown',role:'stopper',ratings:{three:46,defense:88,rebounding:58}},
      {displayName:'#24 Board',name:'Board',jersey:24,skin:1,look:'brown',role:'stretch',ratings:{three:62,defense:66,rebounding:86}}]},
  ]},
};
