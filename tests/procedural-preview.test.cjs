const test=require('node:test'), A=require('node:assert/strict'), path=require('node:path'), {load}=require('./harness.cjs');
const dist=path.join(__dirname,'../dist/who-got-next.html'), key='wgn-circuit-run-v1';
const boot=(storage={})=>load(dist,{preset:'player-roles',storage});
const read=(g,js)=>JSON.parse(g.run('JSON.stringify('+js+')'));
const on=g=>g.run('globalThis.WGN_PROCEDURAL=true');
const park=(g,focus='three',seed=714)=>g.run("CIRCUIT.start('park',{focus:"+JSON.stringify(focus)+",seed:"+seed+"})");
// Legacy v2 (procedural Park preview) checkpoint, written the way the earlier preview build wrote it.
const legacy=(g,focus='three',seed=714)=>g.run(`(()=>{const p=WGN.procedural.generate(${seed},${JSON.stringify(focus)});
  localStorage.setItem('${'wgn-circuit-run-v1'}',JSON.stringify({v:2,revision:1,run:{id:'legacy-${seed}',where:'park',game:0,wins:0,team:p.starters,cleared:[],pick:null,offer:null,selected:false,last:null,proc:p}}));return true;})()`);
function win(g){g.run('matchupPlay.onclick();for(let i=0;i<5;i++)update(1/60);g.possession=0;g.score=[6,4];next("fixture",1);winMenu(1);winMenu(1e9)');}
test('deterministic seeded draws, capped starters, real leads and distinct jerseys across 900 runs',()=>{
 const g=boot();
 g.run(`(()=>{
  let p=WGN.procedural;const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  for(let i=0;i<300;i++)for(const f of p.focuses){
   const a=p.generate(i,f),b=p.generate(i,f);if(!same(a,b)||same(a,p.generate(i+1,f))||!p.validRoster(a))throw Error('draw '+i);
   const all=[...a.starters,...a.opponents.flat()];
   if(new Set(all.map(x=>x.jersey)).size!==12||new Set(all.map(x=>x.name)).size!==12)throw Error('duplicates');
   for(const x of a.starters){const v=Object.values(x.ratings);if(Math.max(...v)>80||Math.min(...v)>44||v.reduce((x,y)=>x+y,0)>172)throw Error('caps');}
   const focused=a.starters.find(x=>p.specialtyOf(x.ratings)===f);
   if(!focused||focused.ratings[f]<74||!a.lead||a.opponents[a.lead.team][a.lead.slot].ratings[f]<focused.ratings[f]+2)throw Error('focus/lead');
   const again=p.generate(i,f,{tuning:{...p,appearance:{...p.appearance,look:{brown:1,blond:100,bald:1}}}});
   if(!same(all.map(p=>p.ratings),[...again.starters,...again.opponents.flat()].map(p=>p.ratings)))throw Error('cosmetics changed ratings');
  }return true;
 })()`);
});
test('legacy procedural saves restore the exact same recruit offer and chosen player with the flag off, without conversion',()=>{
 const storage={},g=boot(storage),quick=read(g,'ROSTER');
 legacy(g);A.equal(g.run('CIRCUIT.resume()'),true);
 const before=JSON.parse(storage[key]);A.equal(before.v,2);A.equal(before.run.proc.focus,'three');
 const live=read(g,'CIRCUIT.opp().players');
 A.deepEqual(live,before.run.proc.opponents[0]);
 win(g);A.equal(JSON.parse(storage[key]).v,2);const h=boot(storage);A.equal(h.run('CIRCUIT.resume()'),true);
 A.deepEqual(read(h,'CIRCUIT.run.proc'),before.run.proc);
 A.deepEqual(read(h,'CIRCUIT.beaten().players'),live);
 A.equal(h.run('CIRCUIT.swap(0,1)'),true);
 const j=boot(storage);A.equal(j.run('CIRCUIT.resume()'),true);
 A.deepEqual(read(j,'CIRCUIT.run.team[1]'),live[0]);
 j.run('CIRCUIT.quit()');A.deepEqual(read(j,'ROSTER'),quick);
});
test('flag off and authored resumes keep version one, named boss data never changes',()=>{
 const storage={},g=boot(storage);
 const bosses=read(g,'[WGN.circuit.rec.boss,WGN.circuit.underpass.boss]');
 A.equal(park(g),true);A.equal(JSON.parse(storage[key]).v,1);
 const h=boot(storage);on(h);A.equal(h.run('CIRCUIT.resume()'),true);A.equal(h.run('CIRCUIT.run.proc'),null);
 A.equal(park(h),false);A.deepEqual(read(h,'[WGN.circuit.rec.boss,WGN.circuit.underpass.boss]'),bosses);
});
test('legacy procedural checkpoint rejects a player whose persisted band differs from the original draw',()=>{
 const storage={},g=boot(storage);legacy(g);
 const record=JSON.parse(storage[key]);record.run.team[0].hasHeadband=!record.run.team[0].hasHeadband;storage[key]=JSON.stringify(record);
 A.equal(boot(storage).run('CIRCUIT.resume()'),false);
});
