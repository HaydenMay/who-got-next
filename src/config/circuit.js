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
    stat:{three:'Shooting',defense:'Defense',rebounding:'Rebounding'},
  },
  colors:{better:'#7bd88f',worse:'#ff8a7a',same:'#d6e0f0'},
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
};
