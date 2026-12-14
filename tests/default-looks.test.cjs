'use strict';
// Acceptance: the plain build (no URL flags) uses the v2 body with a deliberate, stable mix of both skin tones and the six
// new hairstyles; ?body=legacy keeps the box body; the ?body=v2&looks=N demo still works; Circuit and all non-appearance
// roster data are unchanged.
const test=require('node:test'), assert=require('node:assert/strict'), path=require('node:path');
const {load}=require('./harness.cjs');
const file=path.join(__dirname,'../dist/who-got-next.html');
const game=(search,storage)=>load(file,{preset:'player-roles',search,storage});
const read=(g,expr)=>JSON.parse(g.run('JSON.stringify('+expr+')'));
const NEW=['cornrows','flatTop','locs','fauxHawk','sideSweep','bun'];
const looks='ROSTER.map(p=>({skin:p.skin,style:WGN.hairStyle(p.hair,p.look),look:p.look}))';
const nonAppearance='ROSTER.map(({hair,skin,look,...rest})=>rest)';

test('no URL flags: v2 body by default; ?body=legacy keeps the box body; ?body=v2 still works',()=>{
  // The render layer is not in the harness's sim script, so evaluate the shipped BODY_V2 line itself.
  const src=require('node:fs').readFileSync(file,'utf8'),line=src.split('\n').find(l=>l.startsWith('const BODY_V2='));
  assert.ok(line,'BODY_V2 is in the built page');
  const flag=search=>require('node:vm').runInNewContext(line+';BODY_V2',{URLSearchParams,location:{search}});
  assert.equal(flag(''),true);assert.equal(flag('?body=v2'),true);assert.equal(flag('?body=v2&looks=2'),true);
  assert.equal(flag('?body=legacy'),false);
});

test('default Quick Game roster: both skin tones and the six new hairstyles, mixed within each team, independent',()=>{
  const r=read(game(''),looks);
  assert.deepEqual(r.map(p=>p.style).sort(),[...NEW].sort(),'each new hairstyle once, side sweep included');
  for(const team of [r.slice(0,3),r.slice(3)]){
    assert.deepEqual([...new Set(team.map(p=>p.skin))].sort(),[0,1],'both skin tones on each team');
    assert.equal(new Set(team.map(p=>p.style)).size,3,'three different hairstyles per team');
    assert.ok(team.every(p=>p.look!=='bald'),'every hairstyle is visible');
  }
  for(const skin of [0,1])assert.equal(r.filter(p=>p.skin===skin).length,3,'tones balanced, so no hairstyle is tied to one tone');
  assert.deepEqual([...new Set(r.map(p=>p.look))].sort(),['blond','brown'],'both hair colors used');
});

test('stable across reloads, resets and a Circuit visit; non-appearance data and Circuit opponents unchanged',()=>{
  const storage={'wgn-progress':'{"v":1,"unlocked":["rec"]}'},g=game('',storage),before=read(g,'ROSTER');
  assert.deepEqual(read(game(''),'ROSTER'),before,'same mix every load');
  assert.deepEqual(read(g,nonAppearance),[   // player-roles preset values at 8e04904, unchanged
    {name:'Blue 1 · Average',jersey:5,ratings:{three:60,defense:55,rebounding:50},role:null},
    {name:'Blue 2 · Shooter',jersey:3,ratings:{three:90,defense:45,rebounding:45},role:'shooter'},
    {name:'Blue 3 · Stopper',jersey:11,ratings:{three:35,defense:90,rebounding:55},role:'stopper'},
    {name:'Red 1 · Shooter',jersey:12,ratings:{three:90,defense:45,rebounding:45},role:'shooter'},
    {name:'Red 2 · Stretch big',jersey:8,ratings:{three:65,defense:55,rebounding:80},role:'stretch'},
    {name:'Red 3 · Stopper',jersey:24,ratings:{three:35,defense:90,rebounding:55},role:'stopper'}]);
  g.run("reset('game')");assert.deepEqual(read(g,'ROSTER'),before,'survives a game reset');
  g.run("CIRCUIT.start('rec');CIRCUIT.choose(0)");
  assert.deepEqual(read(g,'ROSTER.slice(3)'),read(g,"WGN.circuit.rec.opponents[0].players"),'Circuit opponents keep their own identities');
  g.run('CIRCUIT.quit()');assert.deepEqual(read(g,'ROSTER'),before,'Quick Game mix restored after Circuit');
});

test('the old ?body=v2&looks=N demo URL still generates its roster',()=>{
  const app='.map(p=>[p.skin,p.hair,p.look])';
  assert.deepEqual(read(game('?body=v2&looks=2'),'ROSTER'+app),read(game(''),'WGN.generateRoster(2)'+app));
});
