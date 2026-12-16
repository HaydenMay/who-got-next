// Six-rating Circuit draft (src/config/draft.js schema 3): exact 300 budget, separated archetypes, crew-style locals, authored bosses,
// determinism, and the legacy schema still read as itself. Loads only config data files, no build or DOM.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const FILES=['namespace','colors','roster','circuit','procedural','draft'].map(f=>path.join(__dirname,'../src/config/'+f+'.js'));
function boot(){const ctx=vm.createContext({URLSearchParams});for(const f of FILES)vm.runInContext(fs.readFileSync(f,'utf8'),ctx,{filename:f});return vm.runInContext('WGN',ctx);}
// Pinned to the Dribbling schema (3, WGN.draft.dribble): its saved and pending drafts still load and play. V: the any-schema reader.
const WGN=boot(),D=WGN.draft.dribble,V=WGN.draft,K=D.keys,ZONES=['park','rec','underpass'],SEEDS=Array.from({length:150},(_,i)=>(i*2246822519+5)>>>0);
const plain=v=>JSON.parse(JSON.stringify(v)),sum=r=>K.reduce((s,k)=>s+r[k],0),gen=(s,z,o)=>plain(D.generate(s,z,o));
const top=r=>K.reduce((b,k)=>r[k]>r[b]?k:b,K[0]);
const kind=p=>p.archetype;

test('six ratings in a stable order and an exact 300 for every candidate, local and boss',()=>{
  assert.deepEqual([...K],['three','finishing','defense','rebounding','speed','dribbling']);assert.equal(D.budget,300);
  for(const z of ZONES)for(const s of SEEDS){const d=gen(s,z);assert.equal(d.v,3);
    for(const p of [...d.offers.flat(),...d.opponents.flat(),...(d.boss||[])]){assert.deepEqual(Object.keys(p.ratings),[...K]);assert.equal(sum(p.ratings),300,z+' '+p.name);}}
  for(const a of Object.values(D.archetypes))assert.equal(sum(a.spread),300);for(const r of D.regulars)assert.equal(sum(r.spread),300);
  for(const z of ['rec','underpass'])for(const v of Object.values(D.bosses[z]))assert.equal(sum(v),300);
  const T={...D,budget:330};for(const p of gen(3,'rec',{tuning:T}).offers.flat())assert.equal(sum(p.ratings),330,'budget is one tunable');
});

test('three picks of three different archetypes; all five appear; pick 1 is regulars; specialties strictly on top',()=>{
  const regulars=new Set(D.regulars.map(r=>r.name));
  for(const z of ZONES)for(const s of SEEDS){const d=gen(s,z);
    d.offers.forEach(o=>{assert.equal(o.length,3);assert.equal(new Set(o.map(kind)).size,3);});
    assert.equal(new Set(d.offers.flat().map(kind)).size,5);
    assert.ok(d.offers[0].every(p=>regulars.has(p.name)));assert.ok(d.offers.slice(1).flat().every(p=>!regulars.has(p.name)));
    for(const p of [...d.offers.flat(),...d.opponents.flat()]){const A=D.archetypes[p.archetype];assert.equal(p.role,A.role);if(p.archetype==='balanced')continue;
      const want=K.reduce((b,k)=>A.spread[k]>A.spread[b]?k:b,K[0]);assert.equal(top(p.ratings),want);assert.ok(K.every(k=>k===want||p.ratings[k]<p.ratings[want]));}}
});

test('separated tradeoffs: a fast cutter need not handle, a strong finisher need not shoot, the shooter does not finish',()=>{
  for(const s of SEEDS){const all=[...gen(s,'rec').offers.flat(),...gen(s,'underpass').opponents.flat()];
    for(const p of all){const r=p.ratings;
      if(kind(p)==='slasher'){assert.ok(r.speed-r.dribbling>=20,'slasher handle well below his speed');assert.ok(r.finishing-r.three>=35,'slasher finishes, does not shoot');}
      if(p.role==='stretch')assert.ok(r.finishing-r.three>=10,'rebounder finishes inside more than he shoots');
      if(p.role==='shooter')assert.ok(r.three-r.finishing>=30,'shooter shoots, does not finish');}}
});

test('locals follow crew style: a cutting crew\'s role-free slot is a slasher, elsewhere balanced; roles stay authored',()=>{
  for(const z of ZONES){const crews=D.crews(z);for(const s of SEEDS.slice(0,30)){const d=gen(s,z);
    d.opponents.forEach((t,i)=>t.forEach((p,j)=>{const a=crews[i].players[j],cut=crews[i].tendency?.offense?.cut||0;assert.equal(p.role,a.role);
      if(a.role===null)assert.equal(kind(p),cut>=D.slasherCutLean?'slasher':'balanced',crews[i].name);}));}}
});

test('bosses keep authored identity, look, role and plan data; deterministic; no repeated names or numbers; looks never change ratings',()=>{
  const before=plain(WGN.circuit);
  for(const z of ['rec','underpass'])gen(9,z).boss.forEach((p,i)=>{const {ratings,...id}=p,{ratings:_,...a}=plain(WGN.circuit[z].boss.players[i]);assert.deepEqual(id,a);});
  assert.deepEqual(plain(WGN.circuit),before);
  for(const z of ZONES){assert.deepEqual(gen(77,z),plain(boot().draft.dribble.generate(77,z)));const d=gen(77,z),all=[...d.offers.flat(),...d.opponents.flat()];
    assert.equal(new Set(all.map(p=>p.name)).size,all.length);assert.equal(new Set(all.map(p=>p.jersey)).size,all.length);}
  const T={...D,appearance:{skin:[1,9],hair:null,look:{brown:1,blond:1,bald:9},headband:.9,armband:.9}},stats=d=>[...d.offers.flat(),...d.opponents.flat()].map(p=>[p.role,p.ratings]);
  for(const s of SEEDS.slice(0,30))assert.deepEqual(stats(gen(s,'park')),stats(gen(s,'park',{tuning:T})));
});

test('validation reads each saved draft by its own schema: six-rating and three-rating both pass, mixtures fail',()=>{
  const six=gen(4,'rec'),three=plain(V.legacy.generate(4,'rec'));
  assert.equal(V.valid(six,'rec'),true);assert.equal(V.valid(three,'rec'),true);assert.equal(V.legacy.valid(six,'rec'),false);
  assert.equal(V.complete({...three,picks:[0,1,2]},'rec'),true);assert.equal(V.complete({...six,picks:[2,2,2]},'rec'),true);assert.equal(V.complete(six,'rec'),false);
  const bad=[x=>{delete x.offers[1][0].ratings.speed;},x=>{x.offers[1][0].ratings.speed++;},x=>{x.boss[0].ratings.dribbling--;},x=>{x.v=2;},x=>{x.boss[2].role='shooter';}];
  for(const f of bad){const x=plain(six);f(x);assert.equal(V.valid(x,'rec'),false,f.toString());}
  const t=plain(three);t.offers[1][0].ratings.speed=50;assert.equal(V.valid(t,'rec'),false,'no extra ratings on a schema-2 player');
});
