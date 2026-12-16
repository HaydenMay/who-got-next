// Speed + IQ Circuit draft (src/config/draft.js schema 4): exactly 300 over six ratings, hard cap 75, 37 profiles shown with 22 labels,
// bands per profile kind, all three rounds generated with nine different labels, authored locals and bosses, determinism and validation;
// saves made when round 1 offered fixed regulars (tests/fixtures/speed-iq-regulars.json) and older schemas still read as themselves.
// Loads only config data files, no build or DOM.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const FILES=['namespace','colors','roster','circuit','procedural','draft'].map(f=>path.join(__dirname,'../src/config/'+f+'.js'));
function boot(){const ctx=vm.createContext({URLSearchParams});for(const f of FILES)vm.runInContext(fs.readFileSync(f,'utf8'),ctx,{filename:f});return vm.runInContext('WGN',ctx);}
const WGN=boot(),D=WGN.draft,K=['three','finishing','defense','rebounding','speed','iq'],ZONES=['park','rec','underpass'];
const OLD=JSON.parse(fs.readFileSync(path.join(__dirname,'fixtures/speed-iq-regulars.json'),'utf8'));
const SEEDS=Array.from({length:150},(_,i)=>(i*2246822519+11)>>>0);
const plain=v=>JSON.parse(JSON.stringify(v)),sum=r=>K.reduce((s,k)=>s+r[k],0),gen=(s,z)=>plain(D.generate(s,z));
const sorted=r=>K.map(k=>[k,r[k]]).sort((a,b)=>b[1]-a[1]);
const LABELS={all:'All-Around',three:'Shooter',finishing:'Slasher',defense:'Lockdown',rebounding:'Rebounder',speed:'Speedster',iq:'Brainiac',
  'three+finishing':'Inside-Out Scorer','three+defense':'3&D','three+rebounding':'Popper','three+speed':'Movement Shooter','three+iq':'Relocation Shooter',
  'finishing+defense':'Two-Way Slasher','finishing+rebounding':'Putback Finisher','finishing+speed':'Quick Slasher','finishing+iq':'Backdoor Cutter',
  'defense+rebounding':'Paint Anchor','defense+speed':'Speedy Lockdown','defense+iq':'Help Defender','rebounding+speed':'Mobile Rebounder',
  'rebounding+iq':'Box-Out Specialist','speed+iq':'Quick Rotator'};

test('schema 4: six ratings in a fixed order, exactly 300 and never above 75 for every card, local, regular and boss',()=>{
  assert.equal(D.schema,4);assert.deepEqual(plain(D.keys),K);assert.equal(D.budget,300);assert.equal(D.cap,75);
  for(const r of D.regulars){assert.deepEqual(Object.keys(r.ratings),K);assert.equal(sum(r.ratings),300);assert.ok(K.every(k=>r.ratings[k]<=75));}
  for(const s of SEEDS)for(const z of ZONES){const d=gen(s,z);assert.equal(d.v,4);
    for(const p of [...d.offers.flat(),...d.opponents.flat(),...(d.boss||[])]){assert.deepEqual(Object.keys(p.ratings),K);assert.equal(sum(p.ratings),300,p.name);
      assert.ok(K.every(k=>Number.isInteger(p.ratings[k])&&p.ratings[k]>=0&&p.ratings[k]<=75),p.name+' over the cap');}}
});

test('37 profiles (1 balanced, 6 single, 30 ordered pairs) shown with exactly the 22 approved labels; a pair and its reverse share one',()=>{
  assert.equal(D.profiles.length,37);assert.equal(new Set(D.profiles).size,37);
  assert.equal(D.profiles.filter(p=>p==='all').length,1);assert.equal(D.profiles.filter(p=>K.includes(p)).length,6);assert.equal(D.profiles.filter(p=>p.includes('+')).length,30);
  assert.deepEqual(plain(D.labels),LABELS);assert.equal(new Set(D.profiles.map(D.labelOf)).size,22);
  for(const [k,v] of Object.entries(LABELS)){assert.equal(D.labelOf(k),v);if(k.includes('+')){const [a,b]=k.split('+');assert.equal(D.labelOf(b+'+'+a),v);}}
});

test('bands: All-Around 40-65 mostly 45-55; a single peaks 70-75 with a real weakness; a pair has a distinct, lower primary and secondary and a trade-off',()=>{
  const r=WGN.procedural.rng(5);let all=0,mid=0;
  for(let n=0;n<300;n++)for(const pf of D.profiles){const v=D.rate(r,pf),s=sorted(v);assert.equal(sum(v),300);
    if(pf==='all'){assert.ok(K.every(k=>v[k]>=40&&v[k]<=65),JSON.stringify(v));for(const k of K){all++;if(v[k]>=45&&v[k]<=55)mid++;}}
    else if(!pf.includes('+')){assert.equal(s[0][0],pf);assert.ok(v[pf]>=70&&v[pf]<=75);assert.ok(s[1][1]<v[pf]-5,'one clear specialty');
      assert.ok(s[5][1]<=35,'a meaningful weakness '+JSON.stringify(v));assert.ok(!(v[pf]===75&&K.filter(k=>k!==pf).every(k=>v[k]===45)));}
    else{const [a,b]=pf.split('+');assert.equal(s[0][0],a,pf);assert.equal(s[1][0],b,pf);assert.ok(v[a]<70,'lower peak than a single');assert.ok(v[a]-v[b]>=3,'distinct primary/secondary');
      assert.ok(s[2][1]<v[b],'secondary above the rest');assert.ok(s[5][1]<=40,'a trade-off');}}
  assert.ok(mid/all>.8,`most All-Around ratings sit in 45-55 (${(mid/all).toFixed(2)})`);
  // the same label in either order shows the difference in the real ratings
  const ab=D.rate(WGN.procedural.rng(9),'three+iq'),ba=D.rate(WGN.procedural.rng(9),'iq+three');assert.ok(ab.three>ab.iq&&ba.iq>ba.three);
});

test('offers: all three rounds are three generated cards, nine different labels, no regular, distinct names and numbers, every zone',()=>{
  const regular=new Set(D.regulars.map(r=>r.name)),regNum=new Set(D.regulars.map(r=>r.jersey)),seenPf=new Set(),seenLb=new Set();
  for(const s of SEEDS)for(const z of ZONES){const d=gen(s,z);assert.equal(d.offers.length,3);assert.ok(d.offers.every(o=>o.length===3));
    const cards=d.offers.flat();assert.ok(cards.every(p=>!regular.has(p.name)&&!regNum.has(p.jersey)),'no fixed regular in any round');
    assert.equal(new Set(cards.map(p=>D.labelOf(p.profile))).size,9,'nine different visible labels');
    for(const p of cards){assert.ok(D.profiles.includes(p.profile));assert.equal(p.role,D.roleOf(p.profile));}
    const people=[...cards,...d.opponents.flat()];assert.equal(new Set(people.map(p=>p.name)).size,people.length);assert.equal(new Set(people.map(p=>p.jersey)).size,people.length);
    assert.deepEqual(d.picks,[]);assert.equal(D.valid(d,z),true);
    for(const p of [...cards,...d.opponents.flat()]){seenPf.add(p.profile);seenLb.add(D.labelOf(p.profile));}
    for(const p of d.offers[0])seenLb.add('r1:'+D.labelOf(p.profile));}
  assert.equal(seenPf.size,37,'every profile turns up');assert.equal(seenLb.size,22+22,'every label turns up, round 1 included');
});

test('saves from when round 1 offered fixed regulars load verbatim; only an exact curated regular is accepted, and only in round 1',()=>{
  const P=OLD.pendingRec,R=OLD.checkpointV5.run.draft;
  assert.equal(P.v,4);assert.ok(P.offers[0].every(p=>D.regulars.some(r=>r.name===p.name)));
  assert.equal(D.valid(P,'rec'),true);assert.equal(D.complete(P,'rec'),false);assert.equal(D.complete(R,'park'),true);
  assert.deepEqual(plain(D.picked(R)),plain(R.offers.map((o,i)=>o[R.picks[i]])));
  const bad=[x=>{x.offers[0][0].ratings.three--;x.offers[0][0].ratings.iq++;},x=>{x.offers[0][1].jersey=99;},x=>{x.offers[0][2].profile='all';},
    x=>{x.offers[0][0]=plain(gen(4,'rec').offers[0][0]);},   // a mixed first round
    x=>{x.offers[0][1].hasHeadband=true;}];
  for(const f of bad){const x=plain(P);f(x);assert.equal(D.valid(x,'rec'),false,f.toString());}
  for(const at of [[1,0],[2,2]]){const x=gen(4,'rec');x.offers[at[0]][at[1]]=plain(P.offers[0][0]);assert.equal(D.valid(x,'rec'),false,'an exact regular outside round 1');}
  const x=gen(4,'rec');x.opponents[0][0]={...plain(P.offers[0][0]),role:x.opponents[0][0].role};assert.equal(D.valid(x,'rec'),false,'a regular as a local');
  const fresh=gen(4,'rec');fresh.offers[0][0]={...fresh.offers[0][0],name:'Dre',displayName:'#'+fresh.offers[0][0].jersey+' Dre'};assert.equal(D.valid(fresh,'rec'),false,'a regular name on a generated card');
});

test('locals keep their authored crew, role and style; different labels inside a crew; bosses keep identity and role',()=>{
  for(const s of SEEDS.slice(0,60))for(const z of ZONES){const d=gen(s,z),crews=D.crews(z);
    d.opponents.forEach((t,c)=>{t.forEach((p,i)=>{const a=crews[c].players[i];assert.equal(p.role,a.role??null);
      const prim=D.primaryOf(p.profile);if(a.role==='shooter')assert.equal(prim,'three');if(a.role==='stopper')assert.equal(prim,'defense');if(a.role==='stretch')assert.equal(prim,'rebounding');});
      assert.equal(new Set(t.map(p=>D.labelOf(p.profile))).size,t.length,'every role pool has room: three different labels per crew');});
    if(z==='park')assert.equal(d.boss,null);else d.boss.forEach((p,i)=>{const B=WGN.circuit[z].boss.players[i];for(const k of ['name','displayName','jersey','skin','look','hair','role'])assert.equal(p[k],B[k]);
      assert.deepEqual(p.ratings,plain(D.bosses[z][B.name]));});}
});

test('deterministic per seed and zone; validation rejects a broken cap, budget, profile or identity; older schemas still read as themselves',()=>{
  for(const z of ZONES)for(const s of [0,77,0xFFFFFFFF])assert.deepEqual(gen(s,z),plain(boot().draft.generate(s,z)));
  assert.notDeepEqual(gen(77,'park').offers,gen(78,'park').offers);
  const d=gen(4,'rec');assert.equal(D.valid(d,'rec'),true);assert.equal(D.valid(gen(4,'park'),'park'),true);assert.equal(D.complete({...d,picks:[0,1,2]},'rec'),true);assert.equal(D.complete(d,'rec'),false);
  const bad=[x=>{x.offers[1][0].ratings.three=76;x.offers[1][0].ratings.finishing-=76-d.offers[1][0].ratings.three;},x=>{x.offers[2][1].ratings.iq++;},
    x=>{x.offers[1][2].profile='iq+iq';},x=>{delete x.offers[1][2].ratings.iq;},x=>{x.offers[1][0].ratings.dribbling=0;},x=>{x.boss[0].name='Someone';},x=>{x.v=5;}];
  for(const f of bad){const x=plain(d);f(x);assert.equal(D.valid(x,'rec'),false,f.toString());}
  const six=plain(D.dribble.generate(4,'rec')),three=plain(D.legacy.generate(4,'rec'));
  assert.equal(six.v,3);assert.equal(three.v,2);assert.equal(D.valid(six,'rec'),true);assert.equal(D.valid(three,'rec'),true);
  assert.equal(D.dribble.valid(d,'rec'),false);assert.equal(D.schemaOf(six),D.dribble);assert.equal(D.schemaOf(three),D.legacy);assert.equal(D.schemaOf(d),D);
});
