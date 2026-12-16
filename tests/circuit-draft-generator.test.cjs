// Circuit draft generator (src/config/draft.js): pure, seeded, exact budget. Loads only config data files, no build or DOM.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const FILES=['namespace','colors','roster','circuit','procedural','draft'].map(f=>path.join(__dirname,'../src/config/'+f+'.js'));
function boot(){const ctx=vm.createContext({URLSearchParams});for(const f of FILES)vm.runInContext(fs.readFileSync(f,'utf8'),ctx,{filename:f});return vm.runInContext('WGN',ctx);}
// Pinned to the three-rating, 150-point draft (schema 2, WGN.draft.legacy): saved and pending drafts of it still load and play.
const WGN=boot(),D=WGN.draft.legacy,K=D.keys,ZONES=['park','rec','underpass'],SEEDS=Array.from({length:200},(_,i)=>(i*2654435761+11)>>>0);
const plain=v=>JSON.parse(JSON.stringify(v)),sum=r=>K.reduce((s,k)=>s+r[k],0);
const gen=(seed,zone,opt)=>plain(D.generate(seed,zone,opt));
const everyone=d=>[...d.offers.flat(),...d.opponents.flat(),...(d.boss||[])];

test('the budget lives in one place and every starter option, local and preview boss totals it exactly',()=>{
  assert.equal(D.budget,150);
  for(const zone of ZONES)for(const seed of SEEDS){const d=gen(seed,zone);assert.equal(d.budget,150);
    for(const p of everyone(d))assert.equal(sum(p.ratings),150,zone+' '+p.name);}
  const T={...D,budget:162};for(const zone of ZONES){const d=gen(7,zone,{tuning:T});for(const p of everyone(d))assert.equal(sum(p.ratings),162);}
  assert.deepEqual(plain(D.scale(D.archetypes.balanced.spread,150)),{three:60,defense:45,rebounding:45});
  assert.deepEqual(plain(D.scale(D.archetypes.shooter.spread,150)),{three:70,defense:25,rebounding:55});
});

test('three picks of three different archetypes; every archetype appears; specialists can be doubled; pick 1 is the regulars',()=>{
  const regulars=new Set(D.regulars.map(r=>r.name)),roles=Object.values(D.archetypes).map(a=>String(a.role));
  for(const zone of ZONES)for(const seed of SEEDS){const d=gen(seed,zone);
    assert.equal(d.offers.length,3);d.offers.forEach(o=>{assert.equal(o.length,3);assert.equal(new Set(o.map(p=>String(p.role))).size,3);});
    const seen=d.offers.flat().map(p=>String(p.role));for(const r of roles)assert.ok(seen.filter(x=>x===r).length>=2,'each archetype in at least two picks');
    assert.ok(d.offers[0].every(p=>regulars.has(p.name)));assert.ok(d.offers.slice(1).flat().every(p=>!regulars.has(p.name)));
    assert.deepEqual(d.picks,[]);}
});

test('archetype spreads: specialists keep their specialty on top and one weakness at the bottom; no extra per-stat ceiling',()=>{
  let top=0;
  for(const zone of ZONES)for(const seed of SEEDS)for(const p of [...gen(seed,zone).offers.flat(),...gen(seed,zone).opponents.flat()]){
    const a=Object.values(D.archetypes).find(x=>x.role===p.role),s=K.reduce((b,k)=>a.spread[k]>a.spread[b]?k:b,K[0]);
    const w=K.filter(k=>k!==s).reduce((b,k)=>a.spread[k]<a.spread[b]?k:b,K.find(k=>k!==s));top=Math.max(top,...K.map(k=>p.ratings[k]));
    if(p.role!==null){assert.ok(K.every(k=>k===s||p.ratings[k]<p.ratings[s]));assert.ok(K.every(k=>k===w||p.ratings[k]>p.ratings[w]));}
    assert.ok(K.every(k=>p.ratings[k]>=0&&p.ratings[k]<=100));}
  assert.ok(top>75,'no hidden 75 ceiling: jitter can lift a specialty past 75');
});

test('deterministic and seed-dependent; candidate order is shuffled, not ranked',()=>{
  for(const zone of ZONES){assert.deepEqual(gen(42,zone),gen(42,zone));assert.deepEqual(gen(42,zone),plain(boot().draft.legacy.generate(42,zone)));
    assert.equal(new Set(SEEDS.slice(0,60).map(s=>JSON.stringify(gen(s,zone).offers.slice(1)))).size,60);}
  const firstRoles=new Set(SEEDS.slice(0,40).map(s=>String(gen(s,'park').offers[0][0].role)));assert.ok(firstRoles.size>=3,'order varies');
});

test('locals follow each slot\'s authored role (crew style); names and numbers never repeat; no authored names',()=>{
  const reserved=WGN.procedural.authoredNames();
  for(const zone of ZONES){const crews=D.crews(zone);for(const seed of SEEDS){const d=gen(seed,zone),all=[...d.offers.flat(),...d.opponents.flat()];
    d.opponents.forEach((t,i)=>t.forEach((p,j)=>assert.equal(p.role,crews[i].players[j].role)));
    assert.equal(new Set(all.map(p=>p.name)).size,all.length);assert.equal(new Set(all.map(p=>p.jersey)).size,all.length);
    assert.ok(all.every(p=>!reserved.has(p.name)&&p.displayName==='#'+p.jersey+' '+p.name));}}
});

test('bosses keep their authored identity, look and role with a tuned budget spread; authored data is never mutated',()=>{
  const before=plain(WGN.circuit);
  for(const zone of ['rec','underpass']){const d=gen(5,zone),B=WGN.circuit[zone].boss.players;
    d.boss.forEach((p,i)=>{const {ratings,...id}=p,{ratings:_r,...auth}=plain(B[i]);assert.deepEqual(id,auth);assert.equal(sum(ratings),150);});}
  assert.equal(gen(5,'park').boss,null);assert.deepEqual(plain(WGN.circuit),before);
});

test('cosmetics never change ratings, roles or offers; every appearance option stays reachable',()=>{
  const T={...D,appearance:{skin:[9,1],hair:null,look:{brown:1,blond:1,bald:9},headband:.9,armband:.9}};
  const stats=d=>[...d.offers.flat(),...d.opponents.flat()].map(p=>[p.role,p.ratings]);
  for(const seed of SEEDS.slice(0,40))assert.deepEqual(stats(gen(seed,'rec')),stats(gen(seed,'rec',{tuning:T})));
  const seen={skin:new Set(),hair:new Set(),look:new Set()};
  for(const seed of SEEDS)for(const p of [...gen(seed,'underpass').offers.slice(1).flat(),...gen(seed,'underpass').opponents.flat()]){
    seen.skin.add(p.skin);seen.look.add(p.look);if(p.look!=='bald')seen.hair.add(p.hair);}
  assert.equal(seen.skin.size,WGN.colors.scene.skin.length);assert.equal(seen.look.size,3);assert.equal(seen.hair.size,WGN.hairStyles.filter(Boolean).length);
});

test('validation: pending and finished drafts pass; tampering, wrong zone and wrong totals fail',()=>{
  const d=gen(9,'rec');assert.equal(D.valid(d,'rec'),true);assert.equal(D.complete(d,'rec'),false);
  const done={...plain(d),picks:[0,2,1]};assert.equal(D.complete(done,'rec'),true);
  const bad=[x=>{x.offers[1][0].ratings.three++;},x=>{x.opponents[0][0].name=x.offers[1][0].name;},x=>{x.picks=[3];},x=>{x.boss[0].name='Mike';},
    x=>{x.boss[1].ratings.defense+=1;},x=>{x.zone='park';},x=>{x.opponents[2].pop();},x=>{x.offers[2][1].jersey=x.offers[2][0].jersey;},x=>{x.v=1;}];
  for(const f of bad){const x=plain(d);f(x);assert.equal(D.valid(x,'rec'),false,f.toString());}
  assert.equal(D.valid(d,'underpass'),false);assert.throws(()=>D.generate(1,'moon'));assert.throws(()=>D.generate(-1,'park'));
});
