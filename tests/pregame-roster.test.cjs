const test=require('node:test'),assert=require('node:assert/strict'),path=require('path'),{load}=require('./harness.cjs');
const file=path.join(__dirname,'../dist/who-got-next.html');
test('pregame reads real roster values and changes with lineup; blank names and missing ratings are honest',()=>{const G=load(file,{preset:'player-roles'});const read=js=>JSON.parse(G.run(`JSON.stringify(${js})`));
 // six rows in fixed order (Jump Shooting, Finishing, Defense, Rebounding, Speed, IQ); this three-rating roster has no Finishing/Speed/IQ
 assert.deepEqual(read('rosterStats(matchupRoster[0])').map(x=>x.value),[60,null,55,50,null,null]);assert.deepEqual(read('rosterStats(matchupRoster[1])').map(x=>x.value),[90,null,45,45,null,null]);assert.deepEqual(read('rosterStats(matchupRoster[4])').map(x=>x.value),[65,null,55,80,null,null]);
 assert.equal(G.run('rosterLabel(matchupRoster[0])'),'#5');G.run("matchupRoster[0].displayName='  May  '");assert.equal(G.run('rosterLabel(matchupRoster[0])'),'May');G.run("matchupRoster[0].displayName='  '");assert.equal(G.run('rosterLabel(matchupRoster[0])'),'#5');
 assert.deepEqual(read('rosterStats({ratings:null})').map(x=>x.value),[null,null,null,null,null,null]);G.run("applyLineups('bigs')");assert.deepEqual(read('rosterStats(matchupRoster[3])').map(x=>x.value),[65,null,55,80,null,null]);
});
test('one-shot pregame sequence waits 2.8 seconds per team and cancels cleanly',()=>{const G=load(file,{preset:'player-roles'});
 const run=js=>JSON.parse(G.run(`JSON.stringify((()=>{${js}})())`));
 const setup=`let now=0,id=0,jobs=new Map(),views=[],available=true,reduced=false,stops=0;const seq=createPregameSequence({schedule:(f,ms)=>{jobs.set(++id,{f,at:now+ms});return id},cancel:i=>jobs.delete(i),isAvailable:()=>available,isReduced:()=>reduced,onView:v=>views.push(v),onStop:()=>stops++});const step=ms=>{now+=ms;for(const [i,j] of [...jobs])if(j.at<=now){jobs.delete(i);j.f()}};`;
 assert.deepEqual(run(setup+`seq.start();step(2799);const a=[...views];step(1);const b=[...views];step(2799);const c=[...views];step(1);step(20000);return {a,b,c,views,jobs:jobs.size,stops}`),{a:[],b:['opponent'],c:['opponent'],views:['opponent','faceoff'],jobs:0,stops:1});
 assert.deepEqual(run(setup+`seq.start();seq.stop();step(10000);return {views,jobs:jobs.size,stops}`),{views:[],jobs:0,stops:1});
 assert.deepEqual(run(setup+`reduced=true;seq.start();step(10000);return {views,jobs:jobs.size}`),{views:[],jobs:0});
 assert.deepEqual(run(setup+`seq.start();available=false;step(2800);return {views,jobs:jobs.size}`),{views:[],jobs:0});
 assert.deepEqual(run(setup+`seq.start();step(2800);seq.stop();step(10000);return {views,jobs:jobs.size}`),{views:['opponent'],jobs:0});
});
