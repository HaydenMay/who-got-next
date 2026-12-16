'use strict';
// ============================================================================================
// CREW LOCKER v1.4: 30 earned two-color kits for the Circuit. Cosmetic only: a kit swaps the Blue side's two shared uniform
// colors (jersey/shorts/shoe uppers = primary; trim/number/laces/shoe panels = secondary) on the existing body mesh. No ratings,
// no scouting, no powers. The default kit is free and always owned.
// Catalog order, ids, names, colors and feats are the approved v1.4 list; edit the tunables below, not the rules in src/core/locker.js.
//   req      = the rule key in src/core/locker.js          at = threshold (counts, ratings, points) where the feat has one
// Terms used by the requirement text:
//   full clear   = a carry-your-crew run that beats Deadbolt after all three areas.
//   final trio   = the three who tipped off against Deadbolt, rated as they were at that tip-off (before that win's growth).
//   boss game    = The Kings (Park final), The Board Room (Rec boss) or Deadbolt (Underpass boss), any Circuit run.
//   Circuit win  = any won Circuit game, Classic or carry-your-crew (never Quick Game).
// ============================================================================================
WGN.locker={
  storeKey:'wgn-locker-v1', outboxKey:'wgn-locker-outbox-v1', version:1,
  creditMemory:400,                                  // credited match/run ids remembered (oldest dropped first)
  defaultKit:{id:'default',name:'Home Blues',primary:'#2f63d6',secondary:'#f3efe4'},
  // The Red side keeps its colors unless the equipped kit is too close to them; then it wears the first alternate that is far enough.
  clash:{minDistance:110, redAlternates:[{primary:'#9e2a3f',secondary:'#efc05a'},{primary:'#f2f2ee',secondary:'#1c1c1c'},{primary:'#1f8a4c',secondary:'#f5f1e6'},{primary:'#151515',secondary:'#e8c547'}]},
  // The Locker's 3D preview figure (src/render/gl3d.js kitPreview): studio lights, framing, a slow sway to show front and side.
  preview:{sky:0xf4efe6,ground:0x4a4038,hemi:1.0,key:.8,keyPos:[-70,150,140],rim:.35,rimPos:[90,80,-120],floor:'#1b1a18',floorR:16,floorOpacity:.35,
    fov:24,cam:[0,40,170],look:[0,30,0],yaw:.35,sway:.45,swayHz:.08},
  tiePriority:['three','finishing','defense','rebounding','speed','iq'],   // Different Lanes: a player's top rating, ties broken in this order
  kits:[
    {id:'asphalt',name:'Asphalt',primary:'#24262B',secondary:'#F0DDBC',req:'crewWins',at:10,text:'Win 10 carry-your-crew Circuit games.'},
    {id:'rec_classic',name:'Rec Classic',primary:'#182D53',secondary:'#EBC16A',req:'circuitWins',at:50,text:'Win 50 Circuit games.'},
    {id:'night_shift',name:'Night Shift',primary:'#563869',secondary:'#AAFFD9',req:'clears',at:1,text:'Finish your first full clear.'},
    {id:'regulars',name:'Regulars',primary:'#C9CED6',secondary:'#0B2545',req:'clears',at:5,text:'Finish 5 full clears.'},
    {id:'fresh_ink',name:'Fresh Ink',primary:'#0F6E78',secondary:'#F2E2C4',req:'recruitWin',text:'Win a Circuit game with a recruit in your trio.'},
    {id:'founders',name:'Founders',primary:'#F3E6CD',secondary:'#224DBB',req:'founders',text:'Full clear without ever replacing one of your draft picks.'},
    {id:'second_wind',name:'Second Wind',primary:'#D9A62E',secondary:'#4B2350',req:'secondWind',text:'Full clear with none of your three draft picks in the final trio.'},
    {id:'away_game',name:'Away Game',primary:'#A03E38',secondary:'#ABD9EA',req:'origins',mix:{draft:1,rec:1,underpass:1},text:'Full clear with one draft pick, one Rec recruit and one Underpass recruit.'},
    {id:'hometown',name:'Hometown',primary:'#2F5D3A',secondary:'#E8C872',req:'origins',mix:{draft:2,park:1},text:'Full clear with two draft picks and one Park recruit.'},
    {id:'signing_day',name:'Signing Day',primary:'#7FD0C5',secondary:'#24344D',req:'origins',mix:{draft:1,rec:2},text:'Full clear with one draft pick and two Rec recruits.'},
    {id:'late_pickup',name:'Late Pickup',primary:'#3B2F2F',secondary:'#FF9F43',req:'origins',mix:{draft:1,underpass:2},text:'Full clear with one draft pick and two Underpass recruits.'},
    {id:'full_route',name:'Full Route',primary:'#263E56',secondary:'#F3D7A6',req:'fullRoute',text:'Full clear after beating every local crew at The Rec and The Underpass in the same run.'},
    {id:'specialists',name:'Specialists',primary:'#5E548E',secondary:'#F8EDEB',req:'kinds',mix:{single:3},text:'Full clear with three single specialists in the final trio.'},
    {id:'mixed_bag',name:'Mixed Bag',primary:'#E0AAFF',secondary:'#3C096C',req:'kinds',mix:{single:1,pair:1,all:1},text:'Full clear with one single specialist, one dual specialist and one All-Around in the final trio.'},
    {id:'lanes',name:'Different Lanes',primary:'#7B2CBF',secondary:'#F6F1E9',req:'lanes',at:77,text:'Full clear with three different top ratings in the final trio, each 77 or higher.'},
    {id:'two_way',name:'Two-Way',primary:'#8ECAE6',secondary:'#023047',req:'twoWay',at:60,text:'Full clear with all three at 60+ Jump Shooting and 60+ Defense.'},
    {id:'no_easy',name:'No Easy Buckets',primary:'#454954',secondary:'#E69767',req:'allAbove',key:'defense',over:70,text:'Full clear with all three above 70 Defense.'},
    {id:'green_light',name:'Green Light',primary:'#1D6846',secondary:'#E7F2BE',req:'allAtLeast',key:'three',at:74,text:'Full clear with all three at 74+ Jump Shooting.'},
    {id:'clean_glass',name:'Clean Glass',primary:'#E6EEF2',secondary:'#1D4E89',req:'allAtLeast',key:'rebounding',at:74,text:'Full clear with all three at 74+ Rebounding.'},
    {id:'downhill',name:'Downhill',primary:'#7A3E1D',secondary:'#F3D9B1',req:'allAtLeast',key:'finishing',at:70,text:'Full clear with all three at 70+ Finishing.'},
    {id:'track_meet',name:'Track Meet',primary:'#244BC2',secondary:'#FF9243',req:'allAbove',key:'speed',over:70,text:'Full clear with all three above 70 Speed.'},
    {id:'think_tank',name:'Think Tank',primary:'#2D1E4F',secondary:'#C4B5FD',req:'allAtLeast',key:'iq',at:70,text:'Full clear with all three at 70+ IQ.'},
    {id:'franchise',name:'Franchise',primary:'#1C1C1C',secondary:'#FF4D6D',req:'franchise',at:85,text:'Full clear with any rating of 85+ on anyone in the final trio.'},
    {id:'share_rock',name:'Share the Rock',primary:'#3D3A8C',secondary:'#F6C945',req:'shareRock',text:'Win a Circuit boss game with all three of your players scoring.'},
    {id:'paint_only',name:'Inside Job',primary:'#F2EDE2',secondary:'#8A2BE2',req:'insideJob',text:'Full clear without taking a single outside shot against Deadbolt.'},
    {id:'box_out',name:'Box Out',primary:'#1B1B1F',secondary:'#58C4DD',req:'boxOut',text:'Beat The Board Room without giving up an offensive rebound.'},
    {id:'clamps',name:'Clamps',primary:'#3A3F44',secondary:'#E9FF70',req:'clamps',at:3,text:'Full clear holding The Kings, The Board Room and Deadbolt to 3 points or fewer each.'},
    {id:'shutout',name:'Shutout',primary:'#F7F7F2',secondary:'#111111',req:'shutout',text:'Win a Circuit game without giving up a point.'},
    {id:'clean_hands',name:'Clean Hands',primary:'#FFD166',secondary:'#0E4D4D',req:'cleanHands',text:'Win a Circuit boss game without a live-ball turnover.'},
    {id:'extra_pass',name:'Extra Pass',primary:'#E76F2A',secondary:'#1D1D1D',req:'extraPass',at:3,text:'Beat Deadbolt with 3+ buckets that came within 3 seconds of a catch after 2+ passes.'},
  ],
  // Screen text (no emoji). Short enough for a phone.
  text:{title:'Crew Locker',sub:'Kits for your Circuit crew. Earned kits unlock on their own.',equip:'Wear this kit',equipped:'Wearing',locked:'Locked',
    preview:'Preview only',showcase:'Showcase: preview all 30. Nothing here equips or saves.',back:'Back',owned:(n,t)=>n+' of '+t+' earned',
    unlocked:n=>n===1?'New kit unlocked':'New kits unlocked: '+n,saveFailed:"Locker couldn't save on this device.",rewardFailed:"Your rewards couldn't be saved yet. Try again before leaving.",retry:'Try again',
    future:'This locker was saved by a newer version of the game.'},
};
