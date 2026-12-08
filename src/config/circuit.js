'use strict';
// ============================================================================================
// CIRCUIT (playtest): one run of three 3v3 half-court games, first to CFG.winScore; a loss ends the run.
// Opponents in order; only the LAST trio is shown before entering (scouting). After wins 1 and 2 you may swap one
// teammate for one player from the team you just beat. Slot 0 (captain) is protected.
// Player fields: displayName (shown), name (identity), jersey, skin (colors.scene.skin index), look ('brown'|'blond'|'bald'),
// role (roster.js WGN.roles), ratings {three, defense, rebounding} (0-100). A recruit keeps all of these; team colors come from his new side.
// Design rule (tested): no recruitable player is better than a player he could replace in EVERY rating; each of the first two
// opponents offers at least one real sidegrade.
// ============================================================================================
WGN.circuit={
  name:'Who Got Next Circuit',
  captainSlot:0,
  // UI copy (simple functional playtest screens; Codex owns the visual pass).
  text:{
    entry:'Circuit Run', menuEntry:'Circuit Run', quit:'Quit Run',
    title:'CIRCUIT RUN', stage:(n,of)=>'CIRCUIT · GAME '+n+' OF '+of,
    rules:(n,score)=>'Win '+n+' straight half-court games, first to '+score+'. One loss ends the run. After wins 1 and '+(n-1)+' you may recruit one player from the team you just beat.',
    scout:'Waiting at the end', start:'Start Circuit', back:'Back',
    won:(s0,s1,opp,w,n)=>'You beat '+opp+' '+s0+'–'+s1+' · '+w+' of '+n+' won',
    nextUp:'Next opponent revealed in the pregame.',
    keep:'Keep My Team', recruit:'Recruit a Player',
    pickRecruit:opp=>'Recruit one player from '+opp, pickReplace:'Who sits?', captain:'Captain · protected',
    compare:'Swap?', out:'OUT', in:'IN', confirm:'Confirm Swap',
    lost:(s0,s1,opp,game)=>'Run over · lost '+s0+'–'+s1+' to '+opp+' in game '+game,
    cleared:n=>'Circuit cleared · '+n+' straight wins',
    again:'New Run', quick:'Quick Play',
    stat:{three:'Shooting',defense:'Defense',rebounding:'Rebounding'},
  },
  colors:{better:'#7bd88f',worse:'#ff8a7a',same:'#d6e0f0',locked:'#8a96aa'},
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
