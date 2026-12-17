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
    compareTitle:'Choose a recruit', recruits:'Recruits', team:'Your team',
    recruit:'Recruit', nobody:'Recruit Nobody',
    keepTitle:'Keep your current team?', keepWarning:"You will keep your current team and won't get another chance to recruit these players.",
    keepYes:'Yes, keep my team', keepNo:'No, go back',
    lost:(s0,s1,opp,game)=>'Run over · lost '+s0+'–'+s1+' to '+opp+' in game '+game,
    cleared:n=>'Circuit cleared · '+n+' straight wins',
    again:'New Run', quick:'Quick Play',
    mapPlay:'Play',
    place:{park:'The Park',rec:'The Rec',underpass:'The Underpass'}, recStage:'THE REC',
    unlocked:'The Rec is unlocked on this device.',
    unlockFailed:"The Rec is unlocked for now, but this device couldn't save it: it will be locked again after you close or reload the page.",
    saveFailed:"This run is still playable, but this device couldn't save the checkpoint. Closing or reloading may restart an earlier matchup.",
    saveConflict:"This run changed in another tab. This tab won't overwrite the newer save.",
    saveInvalid:"An earlier Circuit save couldn't be read. It wasn't loaded.",
    saveFuture:"This Circuit save belongs to a newer game version. Update before replacing it.",
    clearFailed:"This venue clear couldn't be saved on this device. It may appear unfinished after a reload.",
    lossClearFailed:"This device couldn't clear the old checkpoint. It may return after a reload.",
    newRunTitle:'Start a new run?',
    newRunText:zone=>"Starting a new "+zone+" run will replace your saved Circuit attempt. Your cleared courts stay open.",
    newRunConfirm:'Replace and start',
    abandonTitle:'Leave this Circuit run?',
    abandonText:"Leaving now ends this attempt. Its wins and recruits will be discarded; cleared courts stay open.",
    abandonConfirm:'Quit Run',
    cancel:'Cancel',
    continueRun:zone=>'Continue '+zone,
    // A generated crew's real lineup, by its cards' archetype labels: 'Popper, 3&D and Inside-Out Scorer'.
    lineup:labels=>labels.length<2?labels.join(''):labels.slice(0,-1).join(', ')+' and '+labels[labels.length-1],
    // Home > Play: the mode picker. Continue resumes; Start New Run always begins at The Park (draft builds: a fresh draft);
    // Court Map keeps direct court entry (continue a court, Classic replays, a Classic draft pending there).
    modes:{playDetail:'Circuit or Quick Play',playSaved:place=>'Saved run at '+place,
      circuitSub:{draft:'Draft at The Park. Carry your crew through every court.',classic:'Win games. Recruit players.'},
      continueDetail:s=>(s.offer?'Recruit offer waiting':s.selected?'Matchup selected':'Game '+(s.game+1)+' · '+s.wins+(s.wins===1?' win':' wins')),
      continueDraft:'Continue draft',draftDetail:(n,of)=>'The Park · '+n+' of '+of+' picks made',
      newRun:'Start New Run',newRunDetail:{draft:'Fresh draft at The Park',classic:'New run from The Park'},
      map:'Court Map',mapDetail:'Pick a court: continue or replay',quick:'Quick Play',quickDetail:'One game. Nothing is saved.',quickBlocked:'Finish or leave your Circuit run first.',
      confirmTitle:'Start a new run?',confirmYes:'Start new run',
      confirmSaved:{draft:place=>'Your saved run at '+place+' stays until you make your third pick. Finishing the new draft replaces it. Cleared courts stay open.',
        classic:place=>'A new run at The Park replaces your saved run at '+place+'. Cleared courts stay open.'},
      confirmDraft:'This throws away your unfinished draft at The Park and deals a new one.'},
    // Crew run (draft builds): one Park draft carried through every court; one loss ends the whole run.
    crew:{startsAtPark:'New runs start at The Park',again:'New Circuit run',
      courtCleared:place=>place+' cleared',beat:(opp,s0,s1)=>'You beat '+opp+' '+s0+'–'+s1+'.',
      carry:place=>'Your crew moves on to '+place+' together. No new draft.',next:place=>'On to '+place,
      growth:parts=>'Growth: '+parts.join(' · '),gain:(name,n)=>name+' +'+n,
      lost:(s0,s1,opp,place)=>'Circuit run over · lost '+s0+'–'+s1+' to '+opp+' at '+place,
      lostNote:'One loss ends the whole run. A new run starts at The Park with a fresh draft.',
      cleared:wins=>'Circuit cleared · '+wins+' straight wins with one crew'},
    map:'Circuit map', abandonRun:'Abandon this run',
    stat:{three:'Shooting',defense:'Defense',rebounding:'Rebounding'},
    // Six-rating draft players (schema 3), in this fixed order: short label on the card, full label for screen readers.
    stat6:{three:{short:'Jumper',full:'Jump Shooting'},finishing:{short:'Finish',full:'Finishing'},defense:{short:'Defense',full:'Defense'},
      rebounding:{short:'Rebound',full:'Rebounding'},speed:{short:'Speed',full:'Speed'},dribbling:{short:'Dribble',full:'Dribbling'}},
    // Speed + IQ draft players (schema 4), same fixed order and grid.
    statIQ:{three:{short:'Jumper',full:'Jump Shooting'},finishing:{short:'Finish',full:'Finishing'},defense:{short:'Defense',full:'Defense'},
      rebounding:{short:'Rebound',full:'Rebounding'},speed:{short:'Speed',full:'Speed'},iq:{short:'IQ',full:'IQ'}},
    // Circuit draft preview (?procedural=1). Neutral copy: no advice, ranking or suggested pick.
    draft:{title:(place,n,of)=>place+' · Pick '+n+' of '+of,
      text:'Choose one player each pick. Your three picks start this run and keep their ratings. Picks save as you go.',
      team:names=>'Your picks: '+names.join(', '),
      choose:'Choose a player', pick:name=>'Pick '+name, start:'Start run',
      blocked:"Your saved run wasn't replaced. Go back to the map to continue it or confirm a new run.",
      role:{null:'All-around',shooter:'Shooter',stopper:'Stopper',stretch:'Rebounder'},slasher:'Slasher'},
    park:{
      lead:(player,crew)=>'Scouting lead: '+player+' runs with '+crew+'. Win for a chance to recruit.',
      rules:'Win 3 straight to open The Rec.', leave:'Leave The Park',
      next:'On deck', lockedLabel:'Finish the previous game first.', stage:(n,of)=>'THE PARK · GAME '+n+' OF '+of,
    },
    // The Rec campaign experiment: pick local matchups, beat two to call out the boss.
    rec:{
      title:'The Rec', rules:need=>'Beat any '+need+' to call out the boss. Lose and restart.',
      start:'Pick a challenge', progress:(n,need)=>n+' of '+need+' wins toward the boss',
      boss:'Boss matchup', reveal:'Boss unlocked', playBoss:'Play boss game', optional:'Optional · one more recruit', lockedLabel:', locked. Win two local challenges to unlock.', completeLabel:', complete.',
      leave:'Leave The Rec', stageLocal:'THE REC · LOCAL GAME', stageBoss:'THE REC · BOSS GAME',
      won:(s0,s1,opp,n,need)=>'You beat '+opp+' '+s0+'–'+s1+' · locals beaten '+n+' of '+need,
      lost:(s0,s1,opp)=>'Rec attempt over · lost '+s0+'–'+s1+' to '+opp, cleared:boss=>'The Rec cleared · you beat '+boss,
      again:'Restart The Rec',
      // Bulletin board (rec-pick). The boss name is never shown before qualification.
      board:'Pick-up board', callNext:'Call next', stamp:'Beaten', beatenLabel:'beaten',
      mystery:'Boss game', mysteryName:'???', mysteryLabel:(n,need)=>'Boss game, locked. '+n+' of '+need+' local wins.',
      flyerLabel:(name,scout)=>name+'. '+scout+'.',
    },
  },
  colors:{better:'#7bd88f',worse:'#ff8a7a',same:'#d6e0f0'},
  // Device-local legacy unlocks stay compatible; current runs and permanent clears use separate versioned records.
  progress:{key:'wgn-progress',version:1,places:['rec'],underpassKey:'wgn-underpass-v1',runKey:'wgn-circuit-run-v1',clearKey:'wgn-circuit-clears-v1',saveVersion:1,draftKey:'wgn-circuit-draft-v1'},
  opponents:[
    {name:'Rec Center Regulars',scout:'One shooter and a big who can space or rebound',flyer:{mark:'park-hoop',paper:'#f0d7a2',ink:'#33221d',accent:'#8a3a25',tilt:-1.65},players:[
      {displayName:'#22 Pop',name:'Pop',jersey:22,skin:1,look:'bald',role:'stretch',ratings:{three:70,defense:50,rebounding:84}},
      {displayName:'#9 Flash',name:'Flash',jersey:9,skin:0,look:'blond',role:'shooter',ratings:{three:80,defense:40,rebounding:40}},
      {displayName:'#31 Tank',name:'Tank',jersey:31,skin:1,look:'brown',role:null,ratings:{three:50,defense:60,rebounding:60}}]},
    {name:'Southside Lockdown',scout:'A lockdown defender and a deep threat',flyer:{mark:'park-shield',paper:'#dee9d1',ink:'#223c35',accent:'#386454',tilt:1.2},players:[
      {displayName:'#4 Glue',name:'Glue',jersey:4,skin:0,look:'brown',role:null,ratings:{three:70,defense:75,rebounding:50}},
      {displayName:'#13 Wall',name:'Wall',jersey:13,skin:1,look:'bald',role:'stopper',ratings:{three:30,defense:94,rebounding:60}},
      {displayName:'#2 Jet',name:'Jet',jersey:2,skin:0,look:'blond',role:'shooter',ratings:{three:86,defense:50,rebounding:35}}]},
    {name:'The Kings',scout:'Elite shooting, size, and a lockdown wing',flyer:{mark:'park-crown',paper:'#e6deec',ink:'#392a4e',accent:'#6b477b',tilt:-.7},players:[
      {displayName:'#1 Ice',name:'Ice',jersey:1,skin:0,look:'blond',role:'shooter',ratings:{three:94,defense:50,rebounding:45}},
      {displayName:'#33 Tower',name:'Tower',jersey:33,skin:1,look:'bald',role:'stretch',ratings:{three:75,defense:62,rebounding:88}},
      {displayName:'#0 Lock',name:'Lock',jersey:0,skin:1,look:'brown',role:'stopper',ratings:{three:40,defense:96,rebounding:62}}]},
  ],
  // THE REC (unlocked by a Park clear). Same flow and rules; the difference is how each trio plays, not how good it is on paper
  // (each trio's rating mean sits inside The Park's range). tendency: hidden multipliers (clamped to CFG.recLeanMin..recLeanMax) on Red's
  // existing hidden plan weights (offense: space/cut, defense: balanced/no-threes) and on the shared tagged pool (screen vs none). Red
  // still plays every possession through its own legal reads; nothing is scripted or forced, and the plan is never shown.
  // Campaign experiment: the three trios below are LOCALS, picked in any order (each once per attempt). Two distinct local wins unlock
  // the single-game boss. The first win against each local offers one recruit from that trio. Any loss ends the attempt.
  rec:{name:'The Rec',qualify:2,flyerMs:440,opponents:[
    // scout: the one pregame line, from what the hidden plan weights make the AI do. flyer: that team's printed flyer on the Rec board.
    {name:'Downtown Cutters',blurb:'Cuts and back screens.',scout:'Cuts hard off back screens',
      flyer:{mark:'slash',paper:'#f3ede0',ink:'#17171a',accent:'#e4572e',tilt:-2.2},tendency:{offense:{cut:3,space:.5},defense:{balanced:1.5,'no-threes':.75},pool:{screen:2.5,none:.5}},players:[
      {displayName:'#8 Slash',name:'Slash',jersey:8,skin:1,look:'brown',role:null,ratings:{three:58,defense:62,rebounding:66}},
      {displayName:'#21 Pick',name:'Pick',jersey:21,skin:0,look:'bald',role:'stretch',ratings:{three:66,defense:60,rebounding:80}},
      {displayName:'#5 Curl',name:'Curl',jersey:5,skin:1,look:'blond',role:'shooter',ratings:{three:78,defense:52,rebounding:44}}]},
    {name:'Arc Spacers',blurb:'Spreads out for threes.',scout:'Spreads the floor for threes',
      flyer:{mark:'arc',paper:'#e5f0ec',ink:'#0e3a3c',accent:'#169c92',tilt:1.6},tendency:{offense:{space:3,cut:.5},defense:{balanced:1.5,'no-threes':.75},pool:{screen:1,none:1}},players:[
      {displayName:'#11 Swish',name:'Swish',jersey:11,skin:0,look:'blond',role:'shooter',ratings:{three:88,defense:46,rebounding:40}},
      {displayName:'#3 Corner',name:'Corner',jersey:3,skin:1,look:'brown',role:'shooter',ratings:{three:84,defense:52,rebounding:42}},
      {displayName:'#44 Anchor',name:'Anchor',jersey:44,skin:1,look:'bald',role:'stretch',ratings:{three:70,defense:64,rebounding:82}}]},
    {name:'The Wall',blurb:'Owns the paint.',scout:'Packs the paint, dares you to shoot',
      flyer:{mark:'bricks',paper:'#f1e5d3',ink:'#2b1b16',accent:'#b33a2c',tilt:-1.1},tendency:{offense:{space:1,cut:1},defense:{'no-threes':4,balanced:.25},pool:{screen:.3,none:1.5}},players:[
      {displayName:'#50 Brick',name:'Brick',jersey:50,skin:1,look:'bald',role:'stopper',ratings:{three:34,defense:90,rebounding:70}},
      {displayName:'#7 Hands',name:'Hands',jersey:7,skin:0,look:'brown',role:'stopper',ratings:{three:46,defense:88,rebounding:58}},
      {displayName:'#24 Board',name:'Board',jersey:24,skin:1,look:'brown',role:'stretch',ratings:{three:62,defense:66,rebounding:86}}]},
  ],
  // The boss: size, screens and boards. Rating mean sits inside The Park band (no inflation); the best boards of any trio and the
  // heaviest lean on the shared screen play, through the same hidden, clamped plan weights as the locals.
  boss:{name:'The Board Room',blurb:'Hard screens. Second chances.',scout:'Sets hard screens and crashes the glass',
    tendency:{offense:{cut:2,space:.75},defense:{balanced:1.5,'no-threes':1},pool:{screen:3.5,none:.4}},players:[
      {displayName:'#34 Mason',name:'Mason',jersey:34,skin:1,look:'brown',hair:4,role:'stretch',ratings:{three:58,defense:66,rebounding:90}},
      {displayName:'#15 Pike',name:'Pike',jersey:15,skin:0,look:'bald',role:'stopper',ratings:{three:38,defense:84,rebounding:78}},
      {displayName:'#6 Hinge',name:'Hinge',jersey:6,skin:1,look:'blond',hair:3,role:null,ratings:{three:66,defense:56,rebounding:74}}]},
  },
  underpass:{name:'The Underpass',qualify:2,opponents:[
    {name:'Closeouts',blurb:'No open looks.',scout:'Chases shooters off the arc',
      flyer:{mark:'arc',paper:'#caffed',ink:'#112738',accent:'#008978',tilt:-2},
      tendency:{offense:{space:3,cut:.5},defense:{balanced:.3,'no-threes':4},pool:{screen:.5,none:2}},players:[
      {displayName:'#13 Jet',name:'Jet',jersey:13,skin:0,look:'brown',hair:6,role:'stopper',ratings:{three:53,defense:86,rebounding:49}},
      {displayName:'#28 Clasp',name:'Clasp',jersey:28,skin:1,look:'brown',hair:3,role:'stopper',ratings:{three:46,defense:91,rebounding:64}},
      {displayName:'#2 Skip',name:'Skip',jersey:2,skin:1,look:'blond',hair:5,role:'shooter',ratings:{three:82,defense:68,rebounding:43}}]},
    {name:'Box Out',blurb:'One shot per trip.',scout:'Seals the lane and clears the glass',
      flyer:{mark:'bricks',paper:'#ebdcfa',ink:'#301835',accent:'#9144b6',tilt:1.8},
      tendency:{offense:{cut:2,space:.75},defense:{balanced:4,'no-threes':.25},pool:{screen:3,none:.5}},players:[
      {displayName:'#55 Knox',name:'Knox',jersey:55,skin:1,look:'bald',role:'stopper',ratings:{three:32,defense:87,rebounding:89}},
      {displayName:'#14 Duff',name:'Duff',jersey:14,skin:0,look:'brown',hair:7,role:'stretch',ratings:{three:61,defense:73,rebounding:88}},
      {displayName:'#9 Ro',name:'Ro',jersey:9,skin:1,look:'brown',hair:4,role:null,ratings:{three:58,defense:75,rebounding:58}}]},
    {name:'Cross Traffic',blurb:'Tight coverage. Quick cuts.',scout:'Guards the wings and cuts hard',
      flyer:{mark:'slash',paper:'#f5ece0',ink:'#20233d',accent:'#c34978',tilt:-1.4},
      tendency:{offense:{cut:4,space:.25},defense:{balanced:1,'no-threes':2},pool:{screen:1,none:2}},players:[
      {displayName:'#16 Vale',name:'Vale',jersey:16,skin:1,look:'brown',hair:5,role:'stopper',ratings:{three:47,defense:89,rebounding:64}},
      {displayName:'#12 Dash',name:'Dash',jersey:12,skin:0,look:'blond',hair:6,role:null,ratings:{three:66,defense:79,rebounding:53}},
      {displayName:'#33 Moss',name:'Moss',jersey:33,skin:0,look:'brown',hair:8,role:'stretch',ratings:{three:64,defense:76,rebounding:77}}]}
  ],
  boss:{name:'Deadbolt',blurb:'Lock the wings. Own the boards.',scout:'Denies threes and screens for Flint',
    tendency:{offense:{space:2,cut:1},defense:{balanced:.75,'no-threes':3},pool:{screen:4,none:.25}},players:[
      {displayName:'#4 Flint',name:'Flint',jersey:4,skin:1,look:'brown',hair:3,role:'shooter',ratings:{three:81,defense:76,rebounding:47}},
      {displayName:'#41 Bolt',name:'Bolt',jersey:41,skin:0,look:'brown',hair:8,role:'stopper',ratings:{three:39,defense:93,rebounding:84}},
      {displayName:'#23 Vice',name:'Vice',jersey:23,skin:1,look:'blond',hair:4,role:'stopper',ratings:{three:50,defense:90,rebounding:72}}]}
  }
};
WGN.circuit.text.underpass={...WGN.circuit.text.rec,title:'The Underpass',leave:'Leave The Underpass',
  stageLocal:'THE UNDERPASS · LOCAL GAME',stageBoss:'THE UNDERPASS · BOSS GAME',again:'Restart The Underpass',
  lost:(a,b,opp)=>'Underpass attempt over · lost '+a+'–'+b+' to '+opp,cleared:boss=>'The Underpass cleared · you beat '+boss,
  unlocked:'The Underpass unlocked!',unlockFailed:'The Underpass is open for this session. Progress could not be saved on this device.'};
