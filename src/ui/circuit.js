'use strict';
// ============================================================================================
// CIRCUIT RUN (playtest). Data: src/config/circuit.js (WGN.circuit). Quick play is untouched: the circuit only changes
// ROSTER / pregame names while a run is active and restores the quick-play snapshot when the run is left.
// Logic (CIRCUIT.*) is pure state and is driven directly by tests; the screen below only calls it.
// ============================================================================================
// One checkpoint record and one monotonic clear record. The old unlock keys remain untouched for older builds.
const CIRCUIT_ZONES=['park','rec','underpass'];
const circuitStoreGet=key=>{try{return {ok:true,value:localStorage.getItem(key)}}catch(_){return {ok:false,value:null}}};
const circuitStoreSet=(key,value)=>{try{localStorage.setItem(key,value);return localStorage.getItem(key)===value}catch(_){return false}};
const circuitStoreRemove=key=>{try{localStorage.removeItem(key);return localStorage.getItem(key)===null}catch(_){return false}};
function readCircuitClears(){
  const P=WGN.circuit.progress,g=circuitStoreGet(P.clearKey);if(!g.ok)return {status:'error',revision:0,cleared:[],lastRun:{}};
  if(g.value===null)return {status:'empty',revision:0,cleared:[],lastRun:{}};
  let o;try{o=JSON.parse(g.value)}catch(_){return {status:'invalid',revision:0,cleared:[],lastRun:{}}}
  if(!o||typeof o!=='object'||!Number.isInteger(o.v))return {status:'invalid',revision:0,cleared:[],lastRun:{}};
  if(o.v>(P.saveVersion||1))return {status:'future',revision:0,cleared:[],lastRun:{}};
  if(o.v!==(P.saveVersion||1)||!Number.isInteger(o.revision)||o.revision<1||!Array.isArray(o.cleared)||
    !o.cleared.every(x=>CIRCUIT_ZONES.includes(x)))return {status:'invalid',revision:0,cleared:[],lastRun:{}};
  const lastRun={};if(o.lastRun&&typeof o.lastRun==='object'&&!Array.isArray(o.lastRun))
    for(const [zone,id] of Object.entries(o.lastRun))if(CIRCUIT_ZONES.includes(zone)&&typeof id==='string'&&id.length<100)lastRun[zone]=id;
  return {status:'valid',revision:o.revision,cleared:[...new Set(o.cleared)],lastRun};
}
function writeCircuitClear(zone,runId){
  if(!CIRCUIT_ZONES.includes(zone))return false;const P=WGN.circuit.progress,current=readCircuitClears();
  if(current.status==='error'||current.status==='future')return false;
  const cleared=new Set(current.cleared);cleared.add(zone);
  const lastRun={...current.lastRun};if(typeof runId==='string'&&runId)lastRun[zone]=runId;
  const next={v:P.saveVersion||1,revision:current.revision+1,cleared:[...cleared],lastRun},raw=JSON.stringify(next);
  if(!circuitStoreSet(P.clearKey,raw))return false;
  const check=readCircuitClears();return check.status==='valid'&&check.cleared.includes(zone)&&(!runId||check.lastRun[zone]===runId);
}
// Unlocks and clears are re-read from storage so a same-profile tab sees the latest state.
const PROGRESS=(()=>{
  const P=WGN.circuit.progress,known=new Set(P.places),sessionOpen=new Set(),sessionCleared=new Set();
  const legacy=()=>{
    const open=new Set(),r=circuitStoreGet(P.key);
    if(r.ok&&r.value!==null){try{const o=JSON.parse(r.value);if(o&&o.v===P.version&&Array.isArray(o.unlocked)&&o.unlocked.every(x=>known.has(x)))for(const id of o.unlocked)open.add(id);}catch(_){}}
    return open;
  };
  function state(){
    const open=legacy(),done=new Set(sessionCleared),record=readCircuitClears();
    for(const id of sessionOpen)open.add(id);
    if(record.status==='valid')for(const id of record.cleared)done.add(id);
    if(open.has('rec'))done.add('park');
    const under=circuitStoreGet(P.underpassKey);
    if(open.has('rec')&&under.ok&&under.value==='1')done.add('rec');
    if(done.has('park')||done.has('rec')||done.has('underpass'))open.add('rec');
    if(done.has('rec')||done.has('underpass'))open.add('underpass');
    if(typeof location!=='undefined'&&(/\/camera(?:\/index\.html)?\/?$/.test(location.pathname)||new URLSearchParams(location.search).get('studio')==='1'))open.add('rec');
    return {open,done};
  }
  function unlock(id){
    if(id==='underpass'){
      if(!unlocked('rec'))return 'invalid';sessionOpen.add(id);
      const old=circuitStoreGet(P.underpassKey);if(old.ok&&old.value==='1')return 'already';
      return circuitStoreSet(P.underpassKey,'1')?'saved':'failed';
    }
    if(!known.has(id))return 'invalid';sessionOpen.add(id);
    const old=circuitStoreGet(P.key);if(!old.ok)return 'failed';
    let set=new Set();if(old.value!==null){try{const o=JSON.parse(old.value);if(o&&o.v===P.version&&Array.isArray(o.unlocked)&&o.unlocked.every(x=>known.has(x)))set=new Set(o.unlocked);}catch(_){}}
    if(set.has(id))return 'already';set.add(id);const value=JSON.stringify({v:P.version,unlocked:[...set]});
    return circuitStoreSet(P.key,value)?'saved':'failed';
  }
  function complete(zone,runId){
    sessionCleared.add(zone);const clearWrite=writeCircuitClear(zone,runId);
    let unlock='already';if(zone==='park')unlock=unlockZone('rec');else if(zone==='rec')unlock=unlockZone('underpass');
    // Do not count session-only flags as saved. A prior build's unlock is valid clear evidence.
    const durable=readCircuitClears(),old=legacy(),under=circuitStoreGet(P.underpassKey);
    const saved=(durable.status==='valid'&&durable.cleared.includes(zone))||
      (zone==='park'&&old.has('rec'))||(zone==='rec'&&under.ok&&under.value==='1');
    return {saved,clearWrite,unlock};
  }
  // Rewards could not be saved yet, so the durable clear waits; this page still treats the court as cleared (as for a failed clear write).
  function sessionOnly(zone){sessionCleared.add(zone);const next=zone==='park'?'rec':zone==='rec'?'underpass':null;if(next)sessionOpen.add(next);return {saved:false,clearWrite:false,unlock:next?'failed':'already'};}
  const unlockZone=unlock;
  const unlocked=id=>id==='park'||state().open.has(id);
  const cleared=id=>state().done.has(id);
  return {unlocked,cleared,unlock,complete,sessionOnly};})();
const challengeZone=w=>w==='rec'||w==='underpass';
const proceduralOn=()=>WGN.procedural.enabled(typeof location==='undefined'?'':location.search);
const CIRCUIT=(()=>{
  const D=WGN.circuit,N=D.opponents.length,clone=p=>({...p,ratings:p.ratings?{...p.ratings}:null});
  // Places share the flow and rules; each has N trios. 'park' is always open; others need PROGRESS.
  const places={park:{name:D.text.place.park,opponents:D.opponents},rec:D.rec,underpass:D.underpass};
  const run={active:false,where:'park',game:0,wins:0,over:null,team:[],offer:null,inGame:false,last:null,unlock:null,cleared:[],pick:null,selected:false,completionSaved:null,proc:null,draft:null,crew:null,moved:null,wl:[],newKits:[],rewardPending:null};
  // Crew run (checkpoint v6): run.draft is the one Park draft; run.crew = {v:1, seed, courts:{rec,underpass} (locals and bosses made
  // when the run starts), cleared:[courts finished this run], log:[{m,zone,grow:{name:{rating:+n}}}] (one entry per won matchup,
  // in order), focus:{m,picks:{name:[ratings]}}|null (this matchup's signature ratings, fixed at matchup start)}.
  // run.moved is screen-only (never saved): the court just finished and the next one, for the hand-off screen.
  // Challenge boards: run.pick = the chosen local (0-2) or 'boss'; run.cleared = locals beaten in this attempt (distinct, in order).
  const campaign=()=>challengeZone(run.where)?places[run.where]:D.rec;
  const isCampaign=()=>run.active&&challengeZone(run.where);
  const list=w=>places[w||run.where].opponents;
  // A drafted run (any court) or a legacy procedural Park run keeps each authored crew and fills its slots from the save.
  // The generated crews for the current court: a crew run's Park draft or later court, else the drafted court.
  const court=()=>run.crew&&run.where!=='park'?run.crew.courts[run.where]:run.draft;
  const teamAt=i=>{const t=list()[i];if(!t)return t;if(run.draft)return {...t,players:court().opponents[i]};
    return run.proc&&run.where==='park'?{...t,players:run.proc.opponents[i]}:t;};
  const bossAt=()=>run.draft&&court().boss?{...campaign().boss,players:court().boss}:campaign().boss;
  let base=null,baseName=null;   // quick-play snapshot, restored by quit()
  let runId=null,saveRevision=0,replaceSavedId=null,saveState='none';
  // Checkpoint v1: authored. v2: + run.proc (legacy Park preview). v3: + run.draft (three-rating draft, schema 2). v4: + run.draft
  // (six-rating draft, schema 3). Older builds read newer versions as future saves and never overwrite them.
  // v5: + run.draft (Speed + IQ draft, schema 4). v6: + run.crew (one Park draft carried through every court, growth per win).
  const RUN_KEY=D.progress.runKey,VERSION=D.progress.saveVersion||1,PROC_VERSION=VERSION+1,DRAFT_VERSION=VERSION+2,SIX_VERSION=VERSION+3,IQ_VERSION=VERSION+4,CREW_VERSION=VERSION+5,BANDS=WGN.procedural.bandKeys;
  const RATING_KEYS=['three','finishing','defense','rebounding','speed','dribbling','iq'];   // saved in this order, only the ones a player has
  const runVersion=r=>r.crew?CREW_VERSION:r.draft?(r.draft.v===WGN.draft.schema?IQ_VERSION:r.draft.v===WGN.draft.dribble.schema?SIX_VERSION:DRAFT_VERSION):r.proc?PROC_VERSION:VERSION;
  const knownPlayers=new Map();
  const remember=players=>{for(const p of players||[])if(p&&typeof p.name==='string')knownPlayers.set(p.name,p);};
  remember(ROSTER);
  for(const zone of [D.opponents,D.rec.opponents,D.underpass.opponents])for(const team of zone)remember(team.players);
  remember(D.rec.boss.players);remember(D.underpass.boss.players);
  // Every rating either side has must match (three keys for authored and older players, six for a six-rating draft).
  const sameRatings=(a,b)=>a===null||b===null?a===b:!!a&&!!b&&[...new Set([...Object.keys(a),...Object.keys(b)])].every(k=>a[k]===b[k]);
  // grown (crew runs): name -> rating gains from the run's growth log; a saved player must equal his generated ratings plus those.
  function savedPlayer(p,generated,grown){
    if(!p||typeof p!=='object'||typeof p.name!=='string')return false;
    const own=generated&&generated.get(p.name),original=generated?own:knownPlayers.get(p.name);if(!original)return false;
    for(const k of ['name','displayName','jersey','hair','skin','look','role'])if(p[k]!==original[k])return false;
    const g=grown&&grown.get(p.name),want=g&&original.ratings?Object.fromEntries(Object.entries(original.ratings).map(([k,v])=>[k,v+(g[k]||0)])):original.ratings;
    return (!own||BANDS.every(k=>p[k]===own[k]))&&sameRatings(p.ratings,want);
  }
  // ---- crew run checks: who is in the run, what each player has grown, and a consistent court/log history
  const crewPeople=r=>[...WGN.draft.picked(r.draft),...r.draft.opponents.flat(),...r.crew.courts.rec.opponents.flat(),...r.crew.courts.underpass.opponents.flat()];
  const grownBy=log=>{const out=new Map();for(const e of log)for(const [name,d] of Object.entries(e.grow)){const t=out.get(name)||{};for(const [k,v] of Object.entries(d))t[k]=(t[k]||0)+v;out.set(name,t);}return out;};
  function crewValid(r){
    const c=r.crew,keys=WGN.draft.keys,isObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
    if(!isObj(c)||c.v!==1||r.proc!==undefined||!r.draft||r.draft.v!==WGN.draft.schema||!WGN.draft.complete(r.draft,'park')||c.seed!==r.draft.seed)return false;
    if(!isObj(c.courts)||!WGN.draft.validCourt(c.courts.rec,'rec')||!WGN.draft.validCourt(c.courts.underpass,'underpass'))return false;
    const people=crewPeople(r);if(new Set(people.map(p=>p.name)).size!==people.length)return false;
    const at=CIRCUIT_ZONES.indexOf(r.where);if(!Array.isArray(c.cleared)||c.cleared.join()!==CIRCUIT_ZONES.slice(0,at).join())return false;
    if(!Array.isArray(c.log)||!c.log.every((e,i)=>isObj(e)&&e.m===i&&CIRCUIT_ZONES.includes(e.zone)&&isObj(e.grow)&&Object.keys(e.grow).length===3&&
      Object.values(e.grow).every(d=>isObj(d)&&Object.keys(d).every(k=>keys.includes(k)&&Number.isInteger(d[k])&&d[k]>=0&&d[k]<=2))))return false;
    // the log is in court order and holds exactly the wins of each finished court plus this court's wins so far
    const per=z=>c.log.filter(e=>e.zone===z).length,order=c.log.map(e=>CIRCUIT_ZONES.indexOf(e.zone));
    if(order.some((z,i)=>i&&z<order[i-1])||per(r.where)!==r.wins||c.log.some(e=>CIRCUIT_ZONES.indexOf(e.zone)>at))return false;
    for(const z of c.cleared){const n=per(z),P=places[z];if(z==='park'?n!==N:(n<P.qualify+1||n>P.opponents.length+1))return false;}
    const named=new Set(people.map(p=>p.name));if(!c.log.every(e=>Object.keys(e.grow).every(n=>named.has(n))))return false;
    if(c.focus!==null&&!(isObj(c.focus)&&c.focus.m===c.log.length&&isObj(c.focus.picks)&&
      Object.values(c.focus.picks).every(f=>Array.isArray(f)&&f.every(k=>keys.includes(k))&&new Set(f).size===f.length)))return false;
    return true;
  }
  function savedRunValid(r){
    if(!r||typeof r!=='object'||(r.proc!==undefined&&r.draft!==undefined))return false;
    if(r.crew!==undefined&&!crewValid(r))return false;
    if(r.proc!==undefined&&(r.where!=='park'||!WGN.procedural.validRoster(r.proc)))return false;
    if(r.draft!==undefined&&r.crew===undefined&&!WGN.draft.complete(r.draft,r.where))return false;
    // A drafted team may hold only its own picks and players beaten from this run's crews.
    const generated=r.proc?new Map([...r.proc.starters,...r.proc.opponents.flat()].map(p=>[p.name,p])):
      r.crew?new Map(crewPeople(r).map(p=>[p.name,p])):
      r.draft?new Map([...WGN.draft.picked(r.draft),...r.draft.opponents.flat()].map(p=>[p.name,p])):null;
    const grown=r.crew?grownBy(r.crew.log):null;
    if(typeof r.id!=='string'||!r.id||r.id.length>100||!CIRCUIT_ZONES.includes(r.where)||
      !Number.isInteger(r.game)||!Number.isInteger(r.wins)||!Array.isArray(r.team)||r.team.length!==3||
      !r.team.every(p=>savedPlayer(p,generated,grown))||new Set(r.team.map(p=>p.name)).size!==3||!Array.isArray(r.cleared)||typeof r.selected!=='boolean')return false;
    const max=places[r.where].opponents.length,gameLimit=challengeZone(r.where)?max+1:max;
    if(r.game<0||r.game>=gameLimit||r.wins<0)return false;
    if(r.last!==null&&(!r.last||typeof r.last!=='object'||!Number.isFinite(r.last.s0)||!Number.isFinite(r.last.s1)||
      typeof r.last.opp!=='string'||r.last.opp.length>100||!Number.isInteger(r.last.game)||r.last.game<1||r.last.game>max||r.last.won!==true))return false;
    if(r.offer!==null&&(!r.offer||typeof r.offer!=='object'||!Number.isInteger(r.offer.after)||typeof r.offer.used!=='boolean'||!Number.isInteger(r.offer.from)))return false;
    if(r.where==='park'){
      if(r.cleared.length||r.pick!==null||r.wins>max-1)return false;
      if(r.offer){
        if(r.offer.after!==r.wins||r.offer.from<0||r.offer.from>=max-1)return false;
        if(r.offer.used){if(r.wins!==r.game||r.offer.from!==r.game-1)return false;}
        else if(r.wins!==r.game+1||r.offer.from!==r.game||r.selected)return false;
      }else if(r.wins!==r.game)return false;
      if(r.selected&&r.offer&&!r.offer.used)return false;
    }else{
      if(r.game!==r.wins||r.cleared.some(x=>!Number.isInteger(x)||x<0||x>=max)||new Set(r.cleared).size!==r.cleared.length||r.cleared.length!==r.wins)return false;
      if(r.offer){
        if(r.offer.after!==r.wins||!r.cleared.includes(r.offer.from))return false;
        if(r.offer.used){if(r.pick!==null||r.selected)return false;}
        else if(r.pick!==r.offer.from||r.selected)return false;
      }else if(r.pick!==null){
        if(r.selected!==true)return false;
        if(r.pick==='boss'){if(r.cleared.length<places[r.where].qualify)return false;}
        else if(!Number.isInteger(r.pick)||r.pick<0||r.pick>=max||r.cleared.includes(r.pick))return false;
      }else if(r.selected)return false;
    }
    return true;
  }
  function readAttempt(){
    const got=circuitStoreGet(RUN_KEY);if(!got.ok)return {status:'error',revision:0,run:null};
    if(got.value===null)return {status:'empty',revision:0,run:null};
    let o;try{o=JSON.parse(got.value)}catch(_){return {status:'invalid',revision:0,run:null};}
    if(!o||typeof o!=='object'||!Number.isInteger(o.v))return {status:'invalid',revision:0,run:null};
    if(o.v>CREW_VERSION)return {status:'future',revision:0,run:null};
    const revision=Number.isInteger(o.revision)&&o.revision>=0?o.revision:0;
    const want=o.run&&typeof o.run==='object'?runVersion({crew:o.run.crew!==undefined,draft:o.run.draft!==undefined?o.run.draft||{}:null,proc:o.run.proc!==undefined}):VERSION;
    if(o.v!==want||revision<1||!savedRunValid(o.run))return {status:'invalid',revision,run:null};
    return {status:'valid',revision,run:o.run};
  }
  function savePlayer(p){
    const out={name:p.name,jersey:p.jersey,skin:p.skin,role:p.role,ratings:p.ratings?Object.fromEntries(RATING_KEYS.filter(k=>k in p.ratings).map(k=>[k,p.ratings[k]])):null};
    if(p.displayName!==undefined)out.displayName=p.displayName;if(p.hair!==undefined)out.hair=p.hair;if(p.look!==undefined)out.look=p.look;
    for(const k of BANDS)if(typeof p[k]==='boolean')out[k]=p[k];
    return out;
  }
  function snapshot(){
    return {id:runId,where:run.where,game:run.game,wins:run.wins,team:run.team.map(savePlayer),cleared:[...run.cleared],
      pick:run.pick,offer:run.offer?{after:run.offer.after,used:run.offer.used,from:run.offer.from}:null,
      selected:run.selected,last:run.last?{s0:run.last.s0,s1:run.last.s1,opp:run.last.opp,game:run.last.game,won:run.last.won}:null,proc:run.proc?JSON.parse(JSON.stringify(run.proc)):undefined,
      draft:run.draft?JSON.parse(JSON.stringify(run.draft)):undefined,crew:run.crew?JSON.parse(JSON.stringify(run.crew)):undefined,
      wl:!run.crew&&run.wl.length?JSON.parse(JSON.stringify(run.wl)):undefined};
  }
  function checkpoint(){
    if(!run.active||!runId)return false;
    const current=readAttempt();
    if(current.status==='error'){saveState='failed';return false;}
    if(current.status==='future'){saveState='future';return false;}
    if(current.status==='valid'){
      const explicitReplace=replaceSavedId===current.run.id&&current.revision===saveRevision;
      if(!explicitReplace&&(current.run.id!==runId||current.revision!==saveRevision)){saveState='conflict';return false;}
    }else if(current.revision!==saveRevision){saveState='conflict';return false;}
    const next={v:runVersion(run),revision:current.revision+1,run:snapshot()},raw=JSON.stringify(next);
    if(!circuitStoreSet(RUN_KEY,raw)){saveState='failed';return false;}
    const check=readAttempt();
    if(check.status!=='valid'||check.revision!==next.revision||check.run.id!==runId){saveState='failed';return false;}
    saveRevision=next.revision;replaceSavedId=null;saveState='saved';return true;
  }
  function clearCheckpoint(reason){
    if(!runId){if(reason==='loss'||reason==='quit')saveState='saved';return true;}
    const current=readAttempt();
    if(current.status==='error'){saveState='failed';return false;}
    if(current.status==='empty'){runId=null;saveRevision=0;replaceSavedId=null;saveState='saved';return true;}
    if(current.status!=='valid'||current.run.id!==runId||current.revision!==saveRevision){saveState='conflict';return false;}
    if(!circuitStoreRemove(RUN_KEY)){saveState=reason==='loss'?'lossClearFailed':'failed';return false;}
    runId=null;saveRevision=0;replaceSavedId=null;saveState='saved';return true;
  }
  const completedRunMatches=r=>{const c=readCircuitClears();return c.status==='valid'&&c.lastRun[r.where]===r.id;};
  function makeRunId(){
    try{if(typeof crypto!=='undefined'&&crypto.randomUUID)return crypto.randomUUID();}catch(_){}
    return Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  }
  function freshSeed(){
    try{if(typeof crypto!=='undefined'&&crypto.getRandomValues)return crypto.getRandomValues(new Uint32Array(1))[0];}catch(_){}
    return Math.floor(Math.random()*4294967296)>>>0;
  }
  const opp=()=>isCampaign()?(run.pick==='boss'?bossAt():run.pick===null?null:teamAt(run.pick)):teamAt(Math.min(run.game,N-1));
  const refresh=()=>{if(GL&&GL.refreshRoster)GL.refreshRoster();};
  // Six-rating drafts (Dribbling or Speed + IQ) play by their ratings on any preset; older drafts and authored runs keep the preset's rule.
  function apply(){draftSixRatingsActive=run.draft?.v===WGN.draft.schema||run.draft?.v===WGN.draft.dribble.schema;run.team.forEach((p,k)=>ROSTER[k]=clone(p));const o=opp();
    // A Rec attempt between games has no opponent yet: Red keeps the last trio until the next pick.
    if(o){o.players.forEach((p,k)=>ROSTER[3+k]=clone(p));matchupData.teams[1].name=o.name;}refresh();}
  function start(where='park',options={}){
    if(!places[where]||(where!=='park'&&!PROGRESS.unlocked(where))||(run.active&&!run.over))return false;
    const current=readAttempt();if(current.status==='future'){saveState='future';return false;}
    if(current.status==='valid'){
      if(!options.replaceSaved||options.expectedId!==current.run.id||options.expectedRevision!==current.revision){saveState='saved';return false;}
      replaceSavedId=current.run.id;
    }else replaceSavedId=null;
    if(!run.active){base=ROSTER.map(clone);baseName=matchupData.teams[1].name;}
    // A finished draft (validated for this court) supplies the starters and crews; anything else starts authored.
    const draft=options.draft!==undefined?(WGN.draft.complete(options.draft,where)?JSON.parse(JSON.stringify(options.draft)):false):null;
    if(draft===false)return false;
    // A crew run: a finished Speed + IQ Park draft, carried through every court. Its later courts are made now, once.
    let crew=null;if(options.crew){if(where!=='park'||!draft||draft.v!==WGN.draft.schema)return false;crew=makeCrew(draft);if(!crew)return false;}
    runId=makeRunId();saveRevision=current.revision;saveState=current.status==='error'?'failed':'none';
    Object.assign(run,{active:true,where,game:0,wins:0,over:null,offer:null,inGame:false,last:null,unlock:null,cleared:[],pick:null,selected:false,completionSaved:null,proc:null,draft,crew,moved:null,wl:[],newKits:[],rewardPending:null,
      team:draft?WGN.draft.picked(draft).map(clone):base.slice(0,3).map(clone)});
    apply();checkpoint();return true;
  }   // always the original trio
  function quit(){
    if(!run.active)return false;clearCheckpoint('quit');drop();return true;
  }
  // Put this tab's run down without touching its checkpoint (Start New Run: the saved run stays until the new draft's last pick).
  function release(){if(!run.active||run.inGame)return false;drop();return true;}
  function drop(){draftSixRatingsActive=false;
    if(base)base.forEach((p,k)=>ROSTER[k]=clone(p));if(baseName!==null)matchupData.teams[1].name=baseName;
    Object.assign(run,{active:false,where:'park',game:0,wins:0,over:null,offer:null,inGame:false,last:null,unlock:null,cleared:[],pick:null,selected:false,completionSaved:null,team:[],proc:null,draft:null,crew:null,moved:null,wl:[],newKits:[],rewardPending:null});
    runId=null;saveRevision=0;replaceSavedId=null;refresh();}
  // ---- Crew Locker credits. Evidence lives in the checkpoint (crew log entries / classic win list); it is credited only while this
  // tab owns the saved run, keyed by run id + match index, so callbacks, resumes and stale tabs never double count.
  // Stale = another tab (or a newer save) owns the checkpoint. With no readable save at all this tab is not proven stale.
  function stale(){const c=readAttempt();return c.status==='valid'&&(c.run.id!==runId||c.revision!==saveRevision)||c.status==='future';}
  const starters=()=>new Set((run.draft?WGN.draft.picked(run.draft):run.proc?run.proc.starters:(base||ROSTER).slice(0,3)).map(p=>p.name));
  function matchRecord(score){const camp=isCampaign(),boss=camp?(run.pick==='boss'?(run.where==='rec'?'board':'deadbolt'):null):run.where==='park'&&run.game===N-1?'kings':null;
    const own=starters(),ev=typeof LED!=='undefined'&&LED?LED.evidence():null;
    return {k:runId+':'+(run.crew?run.crew.log.length:run.where+'.'+run.wins),zone:run.where,opp:camp?run.pick:run.game,boss,s:[score[0],score[1]],
      rec:run.team.filter(p=>!own.has(p.name)).length,crew:!!run.crew,ev};}
  const crewMatches=()=>run.crew.log.filter(e=>e.k).map(e=>({k:e.k,zone:e.zone,opp:e.opp,boss:e.boss??null,s:e.s,rec:e.rec,crew:true,ev:e.ev}));
  function finalCredit(){const c=run.crew,last=c.log[c.log.length-1],picks=new Set(WGN.draft.picked(run.draft).map(p=>p.name)),
      from=z=>new Set(c.courts[z].opponents.flat().map(p=>p.name)),park=new Set(run.draft.opponents.flat().map(p=>p.name)),rec=from('rec'),und=from('underpass'),
      prof=new Map(crewPeople(run).map(p=>[p.name,p.profile])),kind=p=>p==='all'?'all':String(p).includes('+')?'pair':'single';
    const final=run.team.map(p=>({name:p.name,origin:picks.has(p.name)?'draft':park.has(p.name)?'park':rec.has(p.name)?'rec':und.has(p.name)?'underpass':'other',
      kind:kind(prof.get(p.name)),ratings:Object.fromEntries(Object.entries(p.ratings).map(([k,v])=>[k,v-((last.grow[p.name]||{})[k]||0)]))}));
    const beat=z=>c.log.filter(e=>e.zone===z&&Number.isInteger(e.opp)).map(e=>e.opp);
    return {kind:'run',k:runId,run:{k:runId,final,matches:crewMatches(),locals:{rec:beat('rec'),underpass:beat('underpass')},
      localCount:{rec:c.courts.rec.opponents.length,underpass:c.courts.underpass.opponents.length}}};}
  function lockerSync(extra=[]){if(typeof LOCKER==='undefined')return {status:'saved',newly:[]};
    const ms=run.crew?crewMatches():run.wl;const r=LOCKER.credit([...ms.map(m=>({kind:'match',k:m.k,match:m})),...extra]);
    if(r.newly.length)run.newKits=[...new Set([...run.newKits,...r.newly])];return r;}
  // A Circuit is finished: the rewards must be saved (or safely queued) before the clear retires the run.
  function finishClear(zone){if(stale()){saveState='conflict';run.rewardPending=zone;return false;}
    const r=lockerSync(run.crew&&zone==='underpass'?[finalCredit()]:[]);
    if(r.status==='failed'){const s=PROGRESS.sessionOnly(zone);run.completionSaved=false;run.unlock=s.unlock;saveState='rewardFailed';run.rewardPending=zone;return false;}
    run.rewardPending=null;recordCompletion(zone);return true;}
  function retryRewards(){const z=run.rewardPending;return z?finishClear(z):false;}
  function recordCompletion(zone){
    const result=PROGRESS.complete(zone,runId);run.completionSaved=result.saved;run.unlock=result.saved?'saved':result.unlock;
    if(result.saved)clearCheckpoint('clear');
    else saveState='clearFailed'; // Keep the pre-boss checkpoint so a failed clear write can be retried.
  }
  // A finished game. Only counts once, and only for a game that was actually started from the circuit pregame.
  function gameOver(score){if(!run.active||!run.inGame)return false;run.inGame=false;const won=score[0]>score[1];run.newKits=[];
    const record=won?matchRecord(score):null;
    run.last={s0:score[0],s1:score[1],opp:opp().name,game:run.game+1,won};
    if(run.crew){crewGameOver(won,record);return true;}
    if(record)run.wl.push(record);
    if(isCampaign())campaignGameOver(won);
    else if(!won){run.over='lost';run.offer=null;run.selected=false;}
    else{run.wins++;run.selected=false;if(run.wins>=N){run.over='cleared';run.offer=null;}else run.offer={after:run.wins,used:false,from:run.game};}
    if(run.over==='lost'){if(!stale())lockerSync();clearCheckpoint('loss');}
    else if(run.over==='cleared')finishClear(run.where);
    else if(checkpoint())lockerSync();
    return true;}
  // Defeat discards recruits and qualification only. A boss win never offers a recruit.
  function campaignGameOver(won){const picked=run.pick;run.game++;
    if(!won){Object.assign(run,{over:'lost',offer:null,cleared:[],pick:null,selected:false,team:base.slice(0,3).map(clone)});apply();return true;}
    run.wins++;if(picked==='boss'){
      Object.assign(run,{over:'cleared',offer:null,selected:false});return true;}
    if(!run.cleared.includes(picked)){run.cleared.push(picked);run.offer={after:run.wins,used:false,from:picked};}
    run.selected=false;return true;}
  // ---- crew run
  function makeCrew(draft){
    try{const picks=WGN.draft.picked(draft),ex=[...picks,...draft.opponents.flat()];
      const rec=WGN.draft.court(draft.seed,'rec',{exclude:{names:ex.map(p=>p.name),jerseys:ex.map(p=>p.jersey)}});
      const ex2=[...ex,...rec.opponents.flat()],underpass=WGN.draft.court(draft.seed,'underpass',{exclude:{names:ex2.map(p=>p.name),jerseys:ex2.map(p=>p.jersey)}});
      return JSON.parse(JSON.stringify({v:1,seed:draft.seed,courts:{rec,underpass},cleared:[],log:[],focus:null}));}catch(_){return null;}
  }
  // This matchup's signature ratings for the active trio, fixed once at matchup start and saved with the checkpoint.
  function crewFocus(){const c=run.crew,m=c.log.length;
    if(!c.focus||c.focus.m!==m)c.focus={m,picks:Object.fromEntries(run.team.map(p=>[p.name,WGN.draft.growthFocus(c.seed,m,p)]))};return c.focus.picks;}
  // One growth award per won matchup, to the trio that played it; recorded as applied (after the ceiling) in the run's log.
  function crewGrow(record){const c=run.crew,m=c.log.length,picks=crewFocus(),ceiling=WGN.draft.growth.ceiling,entry={m,zone:run.where,grow:{}};
    if(record)Object.assign(entry,{k:record.k,opp:record.opp,boss:record.boss,s:record.s,rec:record.rec,ev:record.ev});
    for(const p of run.team){const f=picks[p.name]||WGN.draft.growthFocus(c.seed,m,p),roll=WGN.draft.growthRoll(c.seed,m,p,f),d={};
      for(const k of WGN.draft.keys){const v=Math.max(0,Math.min(roll[k],ceiling-p.ratings[k]));d[k]=v;p.ratings[k]+=v;}entry.grow[p.name]=d;}
    c.log.push(entry);c.focus=null;}
  // Permanent clears for courts this run finished. Written after the checkpoint that moved on, and retried until they stick.
  function crewClears(){if(!run.crew)return;for(const z of run.crew.cleared){const c=readCircuitClears();if(c.status==='valid'&&c.lastRun[z]===runId)continue;
    const r=PROGRESS.complete(z,runId);if(!r.saved)run.unlock='failed';}}
  function crewGameOver(won,record){
    if(!won){Object.assign(run,{over:'lost',offer:null,selected:false});run.crew.focus=null;if(!stale())lockerSync();clearCheckpoint('loss');return;}
    crewGrow(record);const picked=run.pick;run.selected=false;
    if(isCampaign()){run.game++;run.wins++;
      if(picked==='boss'){if(run.where==='underpass'){Object.assign(run,{over:'cleared',offer:null});apply();finishClear('underpass');return;}crewAdvance();return;}
      if(!run.cleared.includes(picked)){run.cleared.push(picked);run.offer={after:run.wins,used:false,from:picked};}
      apply();if(checkpoint())lockerSync();return;}
    run.wins++;if(run.wins>=N){crewAdvance();return;}
    run.offer={after:run.wins,used:false,from:run.game};apply();if(checkpoint())lockerSync();}
  // A court is finished: the same crew moves to the next court's board. Save first, then write the permanent clear.
  function crewAdvance(){const from=run.where,to=CIRCUIT_ZONES[CIRCUIT_ZONES.indexOf(from)+1];run.crew.cleared.push(from);
    run.moved={from,to,last:run.last};Object.assign(run,{where:to,game:0,wins:0,offer:null,cleared:[],pick:null,selected:false,last:null,unlock:null});
    apply();if(checkpoint())lockerSync();crewClears();}
  const recQualified=()=>run.cleared.length>=campaign().qualify;
  // Pick the next Rec game: a local not yet beaten in this attempt, or the boss once qualified. Any recruit offer is resolved first.
  function choose(id){if(!isCampaign()||run.over||run.inGame||(run.offer&&!run.offer.used))return false;
    if(id==='boss'){if(!recQualified())return false;}
    else if(!(Number.isInteger(id)&&id>=0&&id<list().length)||run.cleared.includes(id))return false;
    run.pick=id;run.offer=null;run.selected=true;if(run.crew)crewFocus();apply();checkpoint();return true;}
  function recState(){const L=campaign().opponents;return {cleared:[...run.cleared],qualify:campaign().qualify,qualified:recQualified(),pick:run.pick,
    choices:L.map((o,i)=>({id:i,name:o.name,cleared:run.cleared.includes(i),available:isCampaign()&&!run.over&&!run.cleared.includes(i)})),
    boss:{name:campaign().boss.name,available:isCampaign()&&!run.over&&recQualified()}};}
  const canSwap=()=>!!(run.active&&!run.over&&run.offer&&!run.offer.used&&(isCampaign()||run.wins<N));
  const advance=()=>{
    run.offer.used=true;run.selected=false;
    if(isCampaign())run.pick=null;else run.game++;
    apply();checkpoint();return true;
  };
  function keep(){if(!canSwap())return false;return advance();}
  // The only mutation of your team. recruit: 0-2 in the beaten team; slot: any of your 0-2.
  function swap(recruit,slot){if(!canSwap())return false;const from=teamAt(run.offer.from).players[recruit];
  // one stable identity per roster
    if(!from||!(slot>=0&&slot<3))return false;if(run.team.some((p,k)=>k!==slot&&p.name===from.name))return false;
    const before=run.team.map(clone);run.team[slot]=clone(from);if(advance())return true;run.team=before;apply();return false;}
  const beaten=()=>run.offer?teamAt(run.offer.from):null;
  function lead(){if(!run.active||run.over||!run.proc?.lead)return null;const {team,slot}=run.proc.lead;
    return run.game>team?null:{index:team,crew:list()[team].name,player:run.proc.opponents[team][slot]};}
  // Pending drafts: one per court, saved apart from the run checkpoint, so an unfinished (or replacement) draft never
  // touches a saved run. The seed is drawn only when a court has no pending draft; reloads and going back reuse it.
  const DRAFT_KEY=D.progress.draftKey,draftMemo={};
  function readDrafts(){const got=circuitStoreGet(DRAFT_KEY);if(!got.ok||got.value===null)return {};
    try{const o=JSON.parse(got.value);return o&&o.v===1&&o.drafts&&typeof o.drafts==='object'&&!Array.isArray(o.drafts)?o.drafts:{};}catch(_){return {};}}
  function pendingDraft(zone){const saved=readDrafts()[zone];if(WGN.draft.valid(saved,zone))return saved;
    return WGN.draft.valid(draftMemo[zone],zone)?draftMemo[zone]:null;}
  function writeDraft(zone,d){if(d)draftMemo[zone]=d;else delete draftMemo[zone];
    const all={...readDrafts()};if(d)all[zone]=d;else delete all[zone];
    const ok=Object.keys(all).length?circuitStoreSet(DRAFT_KEY,JSON.stringify({v:1,drafts:all})):circuitStoreRemove(DRAFT_KEY);
    if(!ok)saveState='failed';return ok;}
  // A pending draft of any schema is resumed as saved. A new one is Speed + IQ (schema 4); schemas 2 and 3 are made only by regression tests.
  function openDraft(zone,seed,schema){
    if(!places[zone]||(zone!=='park'&&!PROGRESS.unlocked(zone)))return null;
    const pending=pendingDraft(zone);if(pending)return pending;
    const S=schema===WGN.draft.legacy.schema?WGN.draft.legacy:schema===WGN.draft.dribble.schema?WGN.draft.dribble:WGN.draft;
    const d=S.generate(Number.isInteger(seed)?seed>>>0:freshSeed(),zone);writeDraft(zone,d);return d;
  }
  // Start New Run: a pending Park draft is thrown away so the next openDraft deals a fresh one. Never touches the saved run.
  function discardDraft(zone){if(!pendingDraft(zone))return true;return writeDraft(zone,null)!==false;}
  function draftPick(zone,index){const d=pendingDraft(zone);
    if(!d||d.picks.length>=WGN.draft.picks||!(Number.isInteger(index)&&index>=0&&index<d.offers[d.picks.length].length))return false;
    writeDraft(zone,{...d,picks:[...d.picks,index]});return true;}
  // The final step: only now is a saved run replaced (with its confirmed id and revision), and the pending draft retired.
  function finishDraft(zone,options={}){const d=pendingDraft(zone);
    if(!d||d.picks.length<WGN.draft.picks||!start(zone,{...options,draft:d}))return false;
    writeDraft(zone,null);return true;}
  function markSelected(){if(!run.active||run.over||run.inGame)return false;run.selected=true;if(run.crew)crewFocus();return checkpoint();}
  function savedRun(){
    const current=readAttempt();
    if(current.status==='valid'){
      const completed=completedRunMatches(current.run);
      return {available:!completed,replaceable:true,status:completed?'completed':'saved',id:current.run.id,revision:current.revision,where:current.run.where,
        place:places[current.run.where].name,game:current.run.game,wins:current.run.wins,selected:current.run.selected,offer:!!(current.run.offer&&!current.run.offer.used)};
    }
    if(current.status==='invalid')saveState='invalid';else if(current.status==='future')saveState='future';else if(current.status==='error')saveState='failed';
    return {available:false,replaceable:false,status:current.status,id:null,revision:current.revision,where:null,place:null};
  }
  function resume(){
    if(run.active)return false;const current=readAttempt();if(current.status!=='valid'||completedRunMatches(current.run)){saveState=current.status==='future'?'future':current.status==='error'?'failed':current.status==='invalid'?'invalid':'none';return false;}
    const data=current.run;if(!run.active){base=ROSTER.map(clone);baseName=matchupData.teams[1].name;}
    runId=data.id;saveRevision=current.revision;replaceSavedId=null;saveState='saved';
    // The checkpoint already stores the authoritative generated profiles in the draft. Reattach the
    // label to the validated player identity (including anyone recruited) without rerolling or changing legacy saves.
    const profiles=data.crew?new Map(crewPeople(data).map(p=>[p.name,p.profile])):
      data.draft?.v===WGN.draft.schema?new Map([...WGN.draft.picked(data.draft),...data.draft.opponents.flat()].map(p=>[p.name,p.profile])):null;
    const team=data.team.map(p=>{const out=clone(p);if(profiles)out.profile=profiles.get(p.name);return out;});
    Object.assign(run,{active:true,where:data.where,game:data.game,wins:data.wins,over:null,team,offer:data.offer?{...data.offer}:null,
      inGame:false,last:data.last?{...data.last}:null,unlock:null,cleared:[...data.cleared],pick:data.pick,selected:data.selected,completionSaved:null,proc:data.proc?JSON.parse(JSON.stringify(data.proc)):null,
      draft:data.draft?JSON.parse(JSON.stringify(data.draft)):null,crew:data.crew?JSON.parse(JSON.stringify(data.crew)):null,moved:null,
      wl:!data.crew&&Array.isArray(data.wl)?JSON.parse(JSON.stringify(data.wl.slice(0,12))):[],newKits:[],rewardPending:null});
    apply();lockerSync();crewClears();return true;
  }
  function saveMessage(){
    if(saveState==='conflict')return D.text.saveConflict;
    if(saveState==='future')return D.text.saveFuture;
    if(saveState==='invalid')return D.text.saveInvalid;
    if(saveState==='failed')return D.text.saveFailed;
    if(saveState==='lossClearFailed')return D.text.lossClearFailed;
    if(saveState==='rewardFailed')return WGN.locker.text.rewardFailed;
    if(saveState==='clearFailed'||run.completionSaved===false)return D.text.clearFailed;
    return '';
  }
  function clearState(){const c=readCircuitClears();return c.status==='valid'?{...c,cleared:[...c.cleared]}:{status:c.status,revision:c.revision,cleared:[],lastRun:{}};}
  return {run,start,quit,release,discardDraft,gameOver,keep,swap,canSwap,beaten,lead,opp,choose,recState,openDraft,pendingDraft,draftPick,finishDraft,final:w=>list(w)[N-1],place:w=>places[w||run.where],games:N,clone,
    markSelected,savedRun,resume,retryRewards,saveStatus:()=>saveState,saveMessage,clearState,lastGrowth:()=>run.crew&&run.crew.log.length?run.crew.log[run.crew.log.length-1]:null};
})();
// The Blue side's kit colors: the equipped Crew Locker kit during a Circuit run, else null (Quick Game keeps the default look).
function circuitKit(){return CIRCUIT.run.active&&typeof lockerKitColors==='function'?lockerKitColors():null;}
// The current Circuit opponent's hidden tendency (The Rec), or null (Quick Game, The Park, no active game). Read by plan.js.
function circuitTendency(){const r=CIRCUIT.run,o=r.active&&!r.over?CIRCUIT.opp():null;return o?o.tendency||null:null;}

// ---------------- screen (simple functional UI) ----------------
const circuitEl=document.getElementById('circuit'),circuitBody=document.getElementById('circuitBody');
const CT=WGN.circuit.text;let circuitView=null,circuitPick=null,circuitPlace='park';
if(circuitEl&&circuitEl.style)Object.entries(WGN.circuit.colors).forEach(([k,v])=>circuitEl.style.setProperty('--circuit-'+k,v));
const matchupSub=document.querySelector('.matchup-header p'),matchupSubText=matchupSub&&matchupSub.textContent;
// Ghost-click guard for screen switches: a touch that switches screens is followed by a synthetic click at the same spot, which
// would land on whatever button the NEW screen has there (e.g. Back, or the pregame's click-driven Play). Within CFG.ghostClickMs of a
// circuit switch, a click whose target is not the element that received the touch is dropped. Real taps are unaffected.
let circuitSwitchAt=0,circuitUp=null;const circuitSwitched=()=>{circuitSwitchAt=Date.now();};
if(document.addEventListener){document.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')circuitUp=e.target;},true);
  document.addEventListener('click',e=>{if(Date.now()-circuitSwitchAt>=CFG.ghostClickMs||!circuitUp)return;const a=circuitUp,b=e.target;
    if(a===b||(a.contains&&a.contains(b))||(b&&b.contains&&b.contains(a)))return;e.stopPropagation();e.preventDefault();},true);}
function showCircuit(view,pick){circuitSwitched();circuitView=view;circuitPick=pick||null;PAUSED=true;cancelInputs();cancelMatchupAuto();matchupScreen.classList.add('hide');menu.classList.add('hide');circuitEl.classList.remove('hide');renderCircuit();circuitEl.scrollTop=0;const heading=circuitBody.querySelector&&circuitBody.querySelector('.circuit-head');if(heading&&heading.focus){heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true});}
  // A synchronous warm-up render can take longer than the ghost-click window. Start the guard again once the new controls exist.
  circuitSwitched();}
// The clear screen's progression line: saved, or an honest note that this device could not save it.
// Kits this result unlocked, for the result screens ('' when none).
function circuitKitNote(){const kits=CIRCUIT.run.newKits||[];if(!kits.length)return '';
  return WGN.locker.text.unlocked(kits.length)+(kits.length===1?': ':' · ')+kits.map(id=>LOCKER.kit(id).name).join(', ');}
function circuitUnlockNote(){const {unlock:u,where}=CIRCUIT.run;if(where==='underpass')return '';const T=where==='rec'?CT.underpass:CT;return u==='saved'?T.unlocked:u==='failed'?T.unlockFailed:'';}
// The Rec has no separate intro: entering starts (or resumes) the attempt at its board, so the boss stays unrevealed.
function showScout(place){circuitPlace=place||'park';if(challengeZone(circuitPlace)){
  if(!CIRCUIT.run.active){const saved=CIRCUIT.savedRun();if(saved.available&&typeof beginZone==='function'){beginZone(circuitPlace,document.activeElement);return;}
    // Draft builds: a new run starts at The Park; a later court only finishes a classic draft already pending there.
    if(proceduralOn()){if(!showDraft(circuitPlace)&&typeof showHomeMap==='function')showHomeMap('map');return;}if(!CIRCUIT.start(circuitPlace))return;}
  recNext();return;}parkNext();}
function hideCircuit(){clearFlyerLift();circuitSwitched();circuitView=null;circuitPick=null;circuitEl.classList.add('hide');}
// Show the current matchup through the existing pregame (with its own auto sequence, reduced motion respected).
function circuitPregame(){hideCircuit();circuitSwitched();menu.classList.add('hide');PAUSED=true;cancelMatchupAuto();
  const rr=CIRCUIT.run,recSub=rr.active&&challengeZone(rr.where)?(rr.pick==='boss'?CT[rr.where].stageBoss:CT[rr.where].stageLocal):null;
  const parkSub=rr.active&&rr.where==='park'?CT.park.stage(rr.game+1,CIRCUIT.games):null;
  if(matchupSub)matchupSub.textContent=recSub||parkSub||matchupSubText;
  // The Rec: one scouting line for the chosen team, and a Rec-scoped pregame accent (The Park and Quick Game unchanged).
  const scoutLine=document.getElementById('matchupScout'),ro=recSub||parkSub?CIRCUIT.opp():null;
  const scout=crewCopy(ro);if(scoutLine){scoutLine.textContent=scout;scoutLine.classList.toggle('hide',!scout);}
  matchupScreen.classList.toggle('rec-pregame',!!recSub);matchupScreen.classList.toggle('park-pregame',!!parkSub);
  syncCircuitButtons();matchupView='your';renderMatchup();matchupScreen.classList.remove('hide');
  if(typeof window==='undefined'||typeof setTimeout!=='function')return;
  const motion=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):null;
  const visible=()=>!matchupScreen.classList.contains('hide')&&document.visibilityState!=='hidden';
  autoPregame=createPregameSequence({schedule:setTimeout,cancel:clearTimeout,isAvailable:visible,isReduced:()=>!!(motion&&motion.matches),onView:v=>{matchupView=v;renderMatchup();}});
  autoPregame.start();}
function syncCircuitButtons(){const on=CIRCUIT.run.active;
  [['#circuitEnter',!on&&!document.getElementById('homeScreen')],['#circuitMenu',!on],['#circuitQuit',on],['#mode',!on],['#redLineup',!on&&!!CFG.playerRatings]].forEach(([s,show])=>{const b=document.querySelector(s);if(b)b.classList.toggle('hide',!show);});}
function circuitReturnToMap(){
  if(recStageRun){recStageRun.stop();recStageRun=null;}
  hideCircuit();if(typeof showHomeMap==='function')showHomeMap('map');else circuitPregame();return true;
}
function leaveCircuit(){
  const done=()=>{CIRCUIT.quit();hideCircuit();if(typeof showHomeMap==='function')showHomeMap('home');else circuitPregame();};
  if(CIRCUIT.run.active&&!CIRCUIT.run.over&&typeof abandonCircuit==='function'){abandonCircuit(done);return;}
  done();
}
function leaveToQuick(){
  const done=()=>{CIRCUIT.quit();hideCircuit();if(typeof showHomeMap==='function'){previewOrigin='home';homeScreen.classList.add('hide');}circuitPregame();};
  if(CIRCUIT.run.active&&!CIRCUIT.run.over&&typeof abandonCircuit==='function'){abandonCircuit(done);return;}
  done();
}
// Called by winMenu once a game is decided; true = the circuit owns the post-game screen.
// The Rec's next screen between games: the chooser (after keep / recruit), or a pending offer / the result.
function parkNext(){const r=CIRCUIT.run;showCircuit(r.where==='park'&&r.over?r.over:CIRCUIT.canSwap()?'offer':'park-board');}
function recNext(){const r=CIRCUIT.run;showCircuit(r.over?r.over:CIRCUIT.canSwap()?'offer':'rec-pick');}
let revealRecBoss=false;
const afterOffer=()=>{const r=CIRCUIT.run;if(challengeZone(r.where)){revealRecBoss=r.cleared.length===WGN.circuit[r.where].qualify;recNext();}else parkNext();};
const cEl=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
const cBtn=(text,fn,cls)=>{const b=cEl('button',cls,text);b.type='button';bindTap(b,fn);return b;};
function playerCard(p){const card=cEl('div','circuit-card');card.appendChild(cEl('div','circuit-name',rosterLabel(p)));
  const stats=cEl('div','circuit-stats');comparisonRows(p).forEach(({name,old})=>{const line=cEl('div','circuit-stat');line.appendChild(cEl('span','',name));line.appendChild(cEl('strong','',old===null?'—':String(old)));stats.appendChild(line);});card.appendChild(stats);return card;}
const rating=(p,key)=>p?.ratings?.[key];
// A six-rating draft player (schema 3). Everyone else shows the three shipped rows exactly as before.
const sixRated=p=>!!p?.ratings&&['finishing','speed','dribbling'].every(k=>Number.isFinite(p.ratings[k]));
// A Speed + IQ draft player (schema 4).
const iqRated=p=>!!p?.ratings&&['finishing','speed','iq'].every(k=>Number.isFinite(p.ratings[k]));
// Changes are always recruit minus current, never the reverse. Six-rating rows add the full label (full) for screen readers.
function comparisonRows(current,recruit){const iqs=iqRated(current)||iqRated(recruit),six=iqs||sixRated(current)||sixRated(recruit);
  return Object.entries(iqs?CT.statIQ:six?CT.stat6:CT.stat).map(([key,label])=>{const old=rating(current,key),incoming=rating(recruit,key),
    row={name:six?label.short:label,old:Number.isFinite(old)?old:null,incoming:Number.isFinite(incoming)?incoming:null,delta:Number.isFinite(old)&&Number.isFinite(incoming)?incoming-old:null};
    return six?{...row,full:label.full}:row;});}
// One rating cell: short visual label, value, optional change; a six-rating cell also carries its full spoken label.
function ratingCell({name,full,old,delta},withDelta){const line=cEl('span','recruit-rating');line.appendChild(cEl('span','recruit-stat-label',name));
  const values=cEl('span','recruit-values');values.appendChild(cEl('strong','',old===null?'—':String(old)));
  let said=(full||name)+' '+(old===null?'unknown':old);
  if(withDelta){const change=cEl('span','recruit-delta',delta===null?'—':delta>0?'+'+delta:String(delta));
    change.dataset.diff=delta===null||delta===0?'same':delta>0?'better':'worse';
    change.setAttribute('aria-label',delta===null?'Change unavailable':'Change '+change.textContent);values.appendChild(change);said+=', change '+change.textContent;}
  line.appendChild(values);if(full)line.setAttribute('aria-label',said);return line;}
// Rows into a card: three stacked rows (shipped), or six in a fixed 2 x 3 grid in stable order.
function ratingRows(card,rows,withDelta){const host=rows.some(r=>r.full)?cEl('span','recruit-stats recruit-six'):card;
  rows.forEach(r=>host.appendChild(ratingCell(r,withDelta)));if(host!==card)card.appendChild(host);}
const validRecruitIndex=i=>Number.isInteger(i)&&i>=0&&i<3;
function recruitGrid(players,key,pick,offer){
  const grid=cEl('div','recruit-grid'+(players.some(iqRated)?' aligned':''));const chosen=key==='slot'&&validRecruitIndex(pick.recruit)?CIRCUIT.beaten().players[pick.recruit]:null;
  const faces=[],withFaces=typeof GL?.scoutPortraits==='function';
  players.forEach((player,i)=>{
    const card=cEl('button','recruit-card');card.type='button';card.dataset.selection=key+i;card.setAttribute('aria-pressed',String(pick[key]===i));
    const head=cEl('span','recruit-head');
    if(withFaces){const face=cEl('canvas','recruit-portrait');face.width=face.height=128;face.setAttribute('aria-hidden','true');head.appendChild(face);faces.push(face);}
    head.appendChild(cEl('span','recruit-name',rosterLabel(player)));card.appendChild(head);
    if(iqRated(player)&&typeof player.profile==='string')card.appendChild(cEl('span','draft-role',draftRole(player)));
    ratingRows(card,comparisonRows(player,chosen),!!chosen);
    bindTap(card,()=>{if(circuitView!=='offer'||CIRCUIT.run.offer!==offer)return;
      circuitPick={...pick,[key]:i};renderCircuit();
      const selected=circuitBody.querySelector?.('[data-selection="'+key+i+'"]');selected?.focus({preventScroll:true});
    });
    grid.appendChild(card);
  });
  if(faces.length)GL.scoutPortraits(players,faces,key==='recruit'?1:0).forEach((shown,i)=>{if(!shown)faces[i].remove();});
  return grid;
}
function circuitAfterGame(){if(!CIRCUIT.gameOver(g.score))return false;const r=CIRCUIT.run;showCircuit(r.over?r.over:r.moved?'court-cleared':'offer');return true;}
// One line after a crew win: what each player of the trio gained (from the saved growth log, never recomputed).
function crewGrowthLine(){const e=CIRCUIT.lastGrowth();if(!e||!CIRCUIT.run.crew)return '';const C=CT.crew;
  return C.growth(Object.entries(e.grow).map(([name,d])=>{const who=CIRCUIT.run.team.find(p=>p.name===name)||{name};return C.gain(rosterLabel(who),Object.values(d).reduce((a,b)=>a+b,0));}));}
// Draft builds start every new run at The Park; others restart the court they were on.
const againZone=r=>proceduralOn()?'park':r.where;
// ---------------- The Rec bulletin board ----------------
// Flyer marks, lock and check are original inline vector art, with no emoji. For the placeholder-icon marker convention, see
// docs/superpowers/specs/2026-12-14-rec-campaign-design.md (Icons).
const REC_ART={
  slash:'<svg viewBox="0 0 64 64"><path d="M12 50 30 32l-7-7 25-14" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="m40 9 10 2-2 10" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  arc:'<svg viewBox="0 0 64 64"><path d="M8 50a24 24 0 0 1 48 0" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><circle cx="12" cy="30" r="4.5" fill="currentColor"/><circle cx="32" cy="18" r="4.5" fill="currentColor"/><circle cx="52" cy="30" r="4.5" fill="currentColor"/></svg>',
  bricks:'<svg viewBox="0 0 64 64"><g fill="currentColor"><rect x="6" y="40" width="24" height="12" rx="1.5"/><rect x="34" y="40" width="24" height="12" rx="1.5"/><rect x="18" y="26" width="28" height="12" rx="1.5"/><rect x="6" y="26" width="9" height="12" rx="1.5"/><rect x="49" y="26" width="9" height="12" rx="1.5"/><rect x="12" y="12" width="40" height="12" rx="1.5"/></g></svg>',
  'park-hoop':'<svg viewBox="0 0 64 64"><g fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 8h46v30H9zM23 17h18v13H23zM19 31h26l-7 22H26zM23 40h18m-13-9 4 22m4-22-4 22"/></g></svg>',
  'park-shield':'<svg viewBox="0 0 64 64"><path d="m32 5 22 9v17c0 12-10 21-22 28C20 52 10 43 10 31V14z" fill="none" stroke="currentColor" stroke-width="5"/><path d="M33 17 22 34h10l-2 13 13-19H32z" fill="currentColor"/></svg>',
  'park-crown':'<svg viewBox="0 0 64 64"><path d="m7 18 14 12 11-17 11 17 14-12-7 28H14zM16 52h32" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  lock:'<svg viewBox="0 0 64 64"><path d="M20 28v-7a12 12 0 0 1 24 0v7" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round"/><rect x="13" y="28" width="38" height="28" rx="5" fill="currentColor"/><circle cx="32" cy="40" r="4" fill="var(--paper,#222)"/><path d="M32 42v7" stroke="var(--paper,#222)" stroke-width="4" stroke-linecap="round"/></svg>',
  check:'<svg viewBox="0 0 64 64"><path d="M14 34 27 47 51 17" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
// The line a flyer and the pregame print under a crew's name. A crew with a hidden plan (The Rec / The Underpass locals and both
// bosses) keeps its authored scouting line: it describes how that plan plays, which a draft never changes. A Park crew's authored line
// describes its authored players, so a crew of generated players (draft runs) shows its real lineup instead, by the same archetype
// labels its cards use. Names and ids never change.
function crewCopy(o){if(!o)return '';const P=o.players;
  if(!o.tendency&&Array.isArray(P)&&P.length&&P.every(p=>typeof p.profile==='string'))return CT.lineup(P.map(p=>WGN.draft.labelOf(p.profile)));
  return o.scout||o.blurb||'';}
function recArt(name,cls){const s=cEl('span',cls);s.setAttribute('aria-hidden','true');s.innerHTML=REC_ART[name]||'';return s;}
const recReduced=()=>{try{return typeof window!=='undefined'&&!!window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(_){return false;}};
let recLaunch=0,recSeq=0,recStageRun=null;   // recLaunch: the one pending launch for this board render (quick taps cannot launch twice)
function recFlyer(o,id,state,quiet,launch=recPick){const T=CT.rec,f=o.flyer||{},b=cEl('button','rec-flyer rec-flyer-'+(f.mark||'plain')+(quiet?' rec-flyer-quiet':'')+(state==='beaten'?' rec-flyer-beaten':''));
  b.type='button';b.setAttribute('data-challenge',String(id));b.disabled=state!=='next';
  if(b.style&&b.style.setProperty){b.style.setProperty('--paper',f.paper);b.style.setProperty('--ink',f.ink);b.style.setProperty('--accent',f.accent);b.style.setProperty('--tilt',(f.tilt||0)+'deg');}
  const copy=crewCopy(o);b.setAttribute('aria-label',T.flyerLabel(o.name,copy)+(state==='beaten'?' '+T.beatenLabel+'.':state==='locked'?' '+CT.park.lockedLabel:''));
  b.appendChild(cEl('span','rec-tape'));b.appendChild(recArt(f.mark,'rec-flyer-art'));
  b.appendChild(cEl('strong','rec-flyer-name',o.name));b.appendChild(cEl('span','rec-flyer-hook',copy));
  if(state==='locked')b.appendChild(recArt('lock','park-flyer-lock'));else b.appendChild(cEl('span','rec-flyer-cta',state==='beaten'?T.stamp:T.callNext));
  if(state==='beaten'){const st=cEl('span','rec-stamp');st.setAttribute('aria-hidden','true');st.appendChild(recArt('check','rec-stamp-art'));st.appendChild(cEl('span','',T.stamp));b.appendChild(st);}
  if(state==='next')bindTap(b,()=>launch(id));return b;}
function recMystery(S){const T=CT.rec,b=cEl('button','rec-flyer rec-flyer-mystery');b.type='button';b.disabled=true;b.setAttribute('data-challenge','boss');
  b.setAttribute('aria-label',T.mysteryLabel(S.cleared.length,S.qualify));b.appendChild(cEl('span','rec-pin'));
  b.appendChild(recArt('lock','rec-flyer-art'));b.appendChild(cEl('span','rec-flyer-kicker',T.mystery));b.appendChild(cEl('strong','rec-flyer-name',T.mysteryName));
  const marks=cEl('span','rec-marks');for(let k=0;k<S.qualify;k++)marks.appendChild(cEl('span','rec-mark'+(k<S.cleared.length?' rec-mark-done':'')));b.appendChild(marks);return b;}
// Boss reveal on the Rec court: the real boss roster on the same rig, idle in basketball poses (static without 3D or with Reduce Motion).
function recBossStage(B,enter){const T=CT.rec,st=cEl('section','rec-stage'+(enter?' rec-stage-enter':''));st.setAttribute('aria-label',T.reveal+': '+B.name);
  const cv=cEl('canvas','rec-stage-canvas');cv.setAttribute('aria-hidden','true');st.appendChild(cv);
  const cap=cEl('div','rec-stage-caption');cap.appendChild(cEl('span','rec-stage-kicker',T.reveal));cap.appendChild(cEl('h3','rec-stage-title',B.name));
  cap.appendChild(cEl('p','rec-stage-names',B.players.map(p=>p.displayName).join(' · ')));st.appendChild(cap);
  const play=cBtn(T.playBoss,()=>recBossPlay(),'rec-boss-play');play.setAttribute('data-challenge','boss');st.appendChild(play);return {st,cv};}
function recStartStage(B,stage){if(recStageRun){recStageRun.stop();recStageRun=null;}
  const run=GL&&GL.bossStage?GL.bossStage(stage.cv,B.players,{animate:!recReduced(),visible:()=>circuitView==='rec-pick'&&!circuitEl.classList.contains('hide')}):null;
  if(run)recStageRun=run;else stage.st.className+=' rec-stage-static';}
// A presentation-only copy lifts above the board's clipping frame. The source
// keeps its place, so neighboring flyers never move or scale.
let flyerLift=null;
function clearFlyerLift(){
  if(!flyerLift)return;
  flyerLift.source.classList.remove('flyer-lift-source');
  flyerLift.layer.remove();flyerLift=null;
}
function liftFlyer(source){
  if(!source?.getBoundingClientRect||!source.cloneNode||!circuitEl.appendChild)return;
  const r=source.getBoundingClientRect(),w=window.innerWidth,h=window.innerHeight;
  if(!r.width||!r.height||!w||!h)return;
  clearFlyerLift();
  const layer=cEl('div','flyer-lift-layer');
  layer.setAttribute('aria-hidden','true');
  layer.style.setProperty('--lift-ms',WGN.circuit.rec.flyerMs+'ms');
  const card=source.cloneNode(true);
  card.removeAttribute('data-challenge');card.removeAttribute('aria-label');
  card.tabIndex=-1;card.disabled=true;card.classList.add('flyer-lift-copy');
  const scale=Math.min(1.08,(w-36)/r.width,(h-36)/r.height);
  Object.assign(card.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',minHeight:r.height+'px'});
  card.style.setProperty('--lift-x',((w-r.width)/2-r.left)+'px');
  card.style.setProperty('--lift-y',((h-r.height)/2-r.top-8)+'px');
  card.style.setProperty('--lift-scale',Math.max(.6,scale));
  card.style.setProperty('--tear-away-y',(h-r.top+r.width*.18+24)+'px');
  layer.appendChild(card);circuitEl.appendChild(layer);
  source.classList.add('flyer-lift-source');flyerLift={layer,source};
}
// Both boards transition to the existing matchup. Contest order stays venue-specific.
function launchFlyer(key,view,start){
  if(circuitView!==view||recLaunch)return false;
  const token=recLaunch=++recSeq,go=()=>{
    if(recLaunch!==token||circuitView!==view)return;
    clearFlyerLift();recLaunch=-1;if(start())circuitPregame();else recLaunch=0;
  };
  if(recReduced()||typeof setTimeout!=='function'){go();return true;}
  const flyer=circuitBody.querySelector&&circuitBody.querySelector('[data-challenge="'+key+'"]');
  liftFlyer(flyer);
  setTimeout(go,WGN.circuit.rec.flyerMs);return true;
}
function recPick(id){const S=CIRCUIT.recState();if(!S.choices[id]?.available)return false;return launchFlyer(id,'rec-pick',()=>CIRCUIT.choose(id));}
function parkPick(i){const r=CIRCUIT.run;if(i!==(r.active?r.game:0)||r.over||r.inGame||CIRCUIT.canSwap()||(r.active&&r.where!=='park'))return false;
  if(!r.active){const saved=CIRCUIT.savedRun();if(saved.available&&typeof beginZone==='function'){beginZone('park',circuitBody.querySelector?.('[data-challenge="park-'+i+'"]'));return false;}
    if(proceduralOn())return showDraft('park');}
  return launchFlyer('park-'+i,'park-board',()=>r.active||CIRCUIT.start('park'));}
// ---------------- Circuit draft (preview) ----------------
// Three picks, three candidates each, shown as equals: no advice, ranking, highlight or suggested pick.
// replace: a confirmed replacement's expected save id/revision, used only by the final pick.
let draftZone=null,draftReplace=null,draftChoice=null;
// The Park opens (or resumes) the run's draft. The Rec and The Underpass never start a new draft: they only reopen a classic draft
// that was already pending there before the crew run existed.
function showDraft(zone,replace){if(!(zone==='park'?CIRCUIT.openDraft(zone):CIRCUIT.pendingDraft(zone)))return false;draftZone=zone;draftReplace=replace||null;draftChoice=null;showCircuit('draft');return true;}
function finishDraftRun(){if(circuitView!=='draft')return false;const zone=draftZone;
  // A Speed + IQ Park draft starts the crew run; any other pending draft finishes as the classic run it was made for.
  const d=CIRCUIT.pendingDraft(zone),crew=zone==='park'&&!!d&&d.v===WGN.draft.schema;
  if(!CIRCUIT.finishDraft(zone,{...(draftReplace||{}),crew})){draftChoice=null;renderCircuit();return false;}
  draftReplace=null;if(zone==='park')parkNext();else recNext();return true;}
function pickDraft(index){if(circuitView!=='draft')return false;const d=CIRCUIT.pendingDraft(draftZone);
  if(!d||!CIRCUIT.draftPick(draftZone,index))return false;draftChoice=null;
  if(d.picks.length+1>=WGN.draft.picks)return finishDraftRun();
  showCircuit('draft');return true;}
function draftCard(player,i,select){const T=CT.draft,card=cEl('button','recruit-card draft-card');card.type='button';card.dataset.candidate=String(i);card.setAttribute('aria-pressed','false');
  card.appendChild(cEl('span','recruit-name',rosterLabel(player)));card.appendChild(cEl('span','draft-role',draftRole(player)));
  ratingRows(card,comparisonRows(player),false);
  bindTap(card,()=>select(i));return card;}
// Role label. A Speed + IQ candidate shows his profile label (a pair and its reverse share one); a Dribbling candidate his archetype.
function draftRole(p){const T=CT.draft;if(typeof p.profile==='string')return WGN.draft.labelOf(p.profile);return p.archetype==='slasher'?T.slasher:T.role[String(p.role)]||'';}
function renderDraft(add,h,p,row){const T=CT.draft,d=CIRCUIT.pendingDraft(draftZone);
  if(!d){h(T.choose);p(T.blocked);row(cBtn(CT.map,circuitReturnToMap,'secondary'));return;}
  const n=d.picks.length,picked=WGN.draft.picked(d);
  h(T.title(CT.place[draftZone],Math.min(n+1,WGN.draft.picks),WGN.draft.picks));p(T.text);if(picked.length)p(T.team(picked.map(rosterLabel)));
  if(n>=WGN.draft.picks){p(T.blocked);row(cBtn(T.start,finishDraftRun),cBtn(CT.map,circuitReturnToMap,'secondary'));return;}
  const offers=d.offers[n],grid=cEl('div','recruit-grid draft-grid');
  const confirm=cBtn(T.choose,()=>{if(Number.isInteger(draftChoice))pickDraft(draftChoice);});confirm.disabled=true;
  const select=i=>{if(circuitView!=='draft')return;draftChoice=i;   // update in place: no re-render, no portrait redraw
    cards.forEach((c,j)=>c.setAttribute('aria-pressed',String(j===i)));
    confirm.textContent=T.pick(rosterLabel(offers[i]));confirm.disabled=false;};
  const cards=offers.map((c,i)=>draftCard(c,i,select));cards.forEach(c=>grid.appendChild(c));add(grid);
  if(GL&&GL.scoutPortraits){const faces=cards.map(card=>{const cv=cEl('canvas','draft-portrait');cv.width=cv.height=128;cv.setAttribute('aria-hidden','true');card.insertBefore(cv,card.firstChild);return cv;});
    GL.scoutPortraits(offers,faces,0);}
  row(confirm,cBtn(CT.map,circuitReturnToMap,'secondary'));}
function parkFlyerBoard(){
  const T=CT.park,r=CIRCUIT.run,game=r.active?r.game:0,scene=cEl('div','rec-scene park-scene');
  const head=cEl('div','rec-board-head');head.appendChild(cEl('h2','circuit-head rec-title',CT.place.park));head.appendChild(cEl('p','rec-rules',T.rules));
  const lead=CIRCUIT.lead();if(lead)head.appendChild(cEl('p','rec-rules park-lead',T.lead(rosterLabel(lead.player),lead.crew)));scene.appendChild(head);
  const frame=cEl('div','rec-board-frame'),board=cEl('div','rec-board park-flyer-board');
  WGN.circuit.opponents.forEach((op,i)=>{const state=i<game?'beaten':i===game?'next':'locked';
    const card=recFlyer(op,'park-'+i,state,false,()=>parkPick(i));card.className+=' park-flyer park-flyer-'+state;
    board.appendChild(card);});
  frame.appendChild(board);scene.appendChild(frame);return scene;
}
// Play Boss Game: straight into the boss game (no second confirmation), once.
function recBossPlay(){if(circuitView!=='rec-pick'||recLaunch)return false;recLaunch=-1;if(!CIRCUIT.choose('boss')){recLaunch=0;return false;}
  if(recStageRun){recStageRun.stop();recStageRun=null;}circuitPregame();if(matchupPlay)matchupPlay.onclick();return true;}
function renderCircuit(){
  if(!circuitBody||!circuitBody.appendChild)return;clearFlyerLift();circuitBody.textContent='';
  const r=CIRCUIT.run,add=x=>circuitBody.appendChild(x),h=t=>add(cEl('h2','circuit-head',t)),p=t=>add(cEl('p','circuit-text',t)),row=(...b)=>{const d=cEl('div','circuit-actions');b.forEach(x=>d.appendChild(x));add(d);};
  const comparing=circuitView==='offer'&&CIRCUIT.canSwap();
  circuitEl.classList.toggle('circuit-recruit-compare',comparing);
  if(comparing)add(cBtn(CT.map,circuitReturnToMap,'secondary recruit-map-back'));
  const saveMessage=CIRCUIT.saveMessage();if(saveMessage)add(cEl('p','circuit-save-note',saveMessage));
  if(['offer','court-cleared','lost','cleared'].includes(circuitView)){
    const note=circuitKitNote();if(note)add(cEl('p','circuit-kit-note',note));
    if(CIRCUIT.saveStatus()==='rewardFailed')row(cBtn(WGN.locker.text.retry,()=>{CIRCUIT.retryRewards();renderCircuit();},'secondary'));}
  const last=r.last;
  circuitEl.classList.toggle('circuit-offer-view',circuitView==='offer'||circuitView==='confirm-keep');
  circuitEl.classList.toggle('circuit-rec',circuitView==='rec-pick');   // Rec board: the gym-wall scene styling, scoped to this view
  circuitEl.classList.toggle('circuit-underpass',circuitView==='rec-pick'&&r.where==='underpass');
  circuitEl.classList.toggle('circuit-park',circuitView==='park-board');
  if(circuitView==='park-board'){recLaunch=0;add(parkFlyerBoard());
    const leave=()=>{const done=()=>{CIRCUIT.quit();hideCircuit();if(typeof showHomeMap==='function')showHomeMap('map');else circuitPregame();};
      if(CIRCUIT.run.active&&!CIRCUIT.run.over&&typeof abandonCircuit==='function')abandonCircuit(done);else done();};
    if(r.active&&!r.over)row(cBtn(CT.map,circuitReturnToMap,'secondary'),cBtn(CT.abandonRun,leave,'secondary'));
    else row(cBtn(CT.map,circuitReturnToMap,'secondary'));}
  else if(circuitView==='rec-pick'&&r.active&&challengeZone(r.where)&&!r.over){const S=CIRCUIT.recState(),T=CT[r.where],{boss:B,opponents:L}=WGN.circuit[r.where];
    const enter=revealRecBoss&&!recReduced();revealRecBoss=false;recLaunch=0;
    const scene=cEl('div','rec-scene'+(S.boss.available?' rec-scene-boss':''));const head=cEl('div','rec-board-head');
    head.appendChild(cEl('h2','circuit-head rec-title',T.title));head.appendChild(cEl('p','rec-rules',T.rules(S.qualify)));scene.appendChild(head);
    let stage=null;
    if(S.boss.available){stage=recBossStage(B,enter);scene.appendChild(stage.st);}
    const left=S.choices.filter(c=>c.available);
    if(!S.boss.available||left.length){
      if(S.boss.available)scene.appendChild(cEl('h3','rec-optional',T.optional));
      const board=cEl('div','rec-board'+(S.boss.available?' rec-board-strip':''));
      L.forEach((o,i)=>{const c=S.choices[i];if(S.boss.available&&c.cleared)return;board.appendChild(recFlyer(o,i,c.cleared?'beaten':'next',S.boss.available));});
      if(!S.boss.available)board.appendChild(recMystery(S));
      const frame=cEl('div','rec-board-frame');frame.appendChild(board);scene.appendChild(frame);}
    add(scene);if(stage)recStartStage(B,stage);
    row(cBtn(CT.map,circuitReturnToMap,'secondary'),cBtn(CT.abandonRun,()=>{if(recStageRun){recStageRun.stop();recStageRun=null;}const done=()=>{CIRCUIT.quit();hideCircuit();if(typeof showHomeMap==='function')showHomeMap('map');else circuitPregame();};
      if(CIRCUIT.run.active&&!CIRCUIT.run.over&&typeof abandonCircuit==='function')abandonCircuit(done);else done();},'secondary'));}
  else if(circuitView==='draft')renderDraft(add,h,p,row);
  else if(circuitView==='scout'){const f=CIRCUIT.final(circuitPlace);h(CT.title);if(circuitPlace!=='park')add(cEl('h3','circuit-sub',CIRCUIT.place(circuitPlace).name));p(CT.rules(CIRCUIT.games,CFG.winScore));
    add(cEl('h3','circuit-sub',CT.scout+' · '+f.name));const list=cEl('div','circuit-list');f.players.forEach(x=>list.appendChild(playerCard(x)));add(list);
    row(cBtn(CT.start,()=>{if(CIRCUIT.start(circuitPlace))circuitPregame();}),cBtn(CT.back,()=>{hideCircuit();if(typeof showHomeMap==='function')showHomeMap('map');else circuitPregame();},'secondary'));}
  else if(circuitView==='offer'&&CIRCUIT.canSwap()){
    const beaten=CIRCUIT.beaten(),offer=r.offer,pick=circuitPick||{recruit:null,slot:null};
    h(CT.compareTitle);p(challengeZone(r.where)?CT[r.where].won(last.s0,last.s1,last.opp,r.cleared.length,WGN.circuit[r.where].qualify):CT.won(last.s0,last.s1,last.opp,r.wins,CIRCUIT.games));
    const grew=crewGrowthLine();if(grew)p(grew);
    add(cEl('h3','recruit-heading',CT.recruits));add(recruitGrid(beaten.players,'recruit',pick,offer));
    add(cEl('h3','recruit-heading',CT.team));add(recruitGrid(r.team,'slot',pick,offer));
    const ready=validRecruitIndex(pick.recruit)&&validRecruitIndex(pick.slot);
    const recruit=cBtn(CT.recruit,()=>{if(!ready||circuitView!=='offer'||r.offer!==offer)return;if(CIRCUIT.swap(pick.recruit,pick.slot))afterOffer();else renderCircuit();});
    recruit.disabled=!ready;
    const nobody=cBtn(CT.nobody,()=>{if(circuitView==='offer'&&r.offer===offer)showCircuit('confirm-keep',pick);},'secondary');
    nobody.id='recruitNobody';row(recruit,nobody);
  }
  else if(circuitView==='confirm-keep'&&CIRCUIT.canSwap()){
    const offer=r.offer,pick=circuitPick;
    const panel=cEl('div','recruit-confirm');panel.setAttribute('role','alertdialog');panel.setAttribute('aria-modal','true');
    panel.setAttribute('aria-labelledby','recruitKeepTitle');panel.setAttribute('aria-describedby','recruitKeepWarning');
    const heading=cEl('h2','circuit-head',CT.keepTitle), warning=cEl('p','circuit-text',CT.keepWarning);
    heading.id='recruitKeepTitle';warning.id='recruitKeepWarning';panel.appendChild(heading);panel.appendChild(warning);
    const actions=cEl('div','circuit-actions');
    actions.appendChild(cBtn(CT.keepYes,()=>{if(circuitView!=='confirm-keep'||r.offer!==offer)return;if(CIRCUIT.keep())afterOffer();else renderCircuit();}));
    actions.appendChild(cBtn(CT.keepNo,()=>{if(circuitView!=='confirm-keep'||r.offer!==offer)return;
        showCircuit('offer',pick);circuitBody.querySelector?.('#recruitNobody')?.focus({preventScroll:true});},'secondary'));
    panel.appendChild(actions);add(panel);
    panel.addEventListener('keydown',e=>{const [yes,no]=actions.children;
      if(e.key==='Escape'){e.preventDefault();no.click();}
      else if(e.key==='Tab'&&(e.shiftKey?document.activeElement!==no:document.activeElement===no)){
        e.preventDefault();(e.shiftKey?no:yes).focus({preventScroll:true});
      }
    });
  }
  else if(circuitView==='court-cleared'&&r.active&&!r.over&&r.moved){const M=r.moved,C=CT.crew;
    h(C.courtCleared(CT.place[M.from]));if(M.last)p(C.beat(M.last.opp,M.last.s0,M.last.s1));const grew=crewGrowthLine();if(grew)p(grew);
    p(C.carry(CT.place[M.to]));if(r.unlock==='failed')p(CT.clearFailed);
    row(cBtn(C.next(CT.place[M.to]),()=>{r.moved=null;recNext();}),cBtn(CT.map,()=>{r.moved=null;circuitReturnToMap();},'secondary'));}
  else if((circuitView==='lost'||circuitView==='cleared')&&r.crew){const C=CT.crew;
    h(circuitView==='lost'?C.lost(last.s0,last.s1,last.opp,CT.place[r.where]):C.cleared(r.crew.log.length));
    if(circuitView==='lost')p(C.lostNote);else{const grew=crewGrowthLine();if(grew)p(grew);const note=circuitUnlockNote();if(note)p(note);}
    if(typeof showHomeMap==='function')row(cBtn(CT.map,()=>{CIRCUIT.quit();hideCircuit();showHomeMap('map');}));
    row(cBtn(C.again,()=>{if(typeof beginZone==='function')beginZone('park',document.activeElement);}),cBtn(CT.quick,leaveToQuick,'secondary'));}
  else if((circuitView==='lost'||circuitView==='cleared')&&challengeZone(r.where)){
    const T=CT[r.where];h(circuitView==='lost'?T.lost(last.s0,last.s1,last.opp):T.cleared(last.opp));
    p(circuitUnlockNote()||CIRCUIT.place().name);
    if(typeof showHomeMap==='function')row(cBtn('Circuit map',()=>{CIRCUIT.quit();hideCircuit();showHomeMap('map');}));
    row(cBtn(proceduralOn()?CT.crew.again:T.again,()=>{if(typeof beginZone==='function')beginZone(againZone(r),document.activeElement);else if(CIRCUIT.start(r.where))showCircuit('rec-pick');}),cBtn(CT.quick,leaveToQuick,'secondary'));}
  else if(circuitView==='lost'||circuitView==='cleared'){h(circuitView==='lost'?CT.lost(last.s0,last.s1,last.opp,last.game):CT.cleared(CIRCUIT.games));
    if(r.where!=='park')p(CIRCUIT.place().name);const note=circuitUnlockNote();if(note)p(note);
    if(typeof showHomeMap==='function')row(cBtn('Circuit map',()=>{CIRCUIT.quit();hideCircuit();showHomeMap('map');}));
    row(cBtn(CT.again,()=>{if(typeof beginZone==='function')beginZone(againZone(r),document.activeElement);else if(CIRCUIT.start(r.where))parkNext();}),cBtn(CT.quick,leaveToQuick,'secondary'));}
}
{ // entries: one on the pregame, one in the pause menu; Quit Run in the pause menu during a run. Quick play's own Play is wrapped only to mark a circuit game as started.
  const enter=document.querySelector('#circuitEnter'),menuEnter=document.querySelector('#circuitMenu'),quit=document.querySelector('#circuitQuit');
  if(enter){enter.textContent=CT.entry;bindTap(enter,()=>showScout('park'));}
  if(menuEnter){menuEnter.textContent=CT.menuEntry;bindTap(menuEnter,()=>showScout('park'));}
  if(quit){quit.textContent=CT.quit;bindTap(quit,leaveCircuit);}
  if(matchupPlay){const quickGo=matchupPlay.onclick;matchupPlay.onclick=()=>{if(CIRCUIT.run.active&&!CIRCUIT.run.over){CIRCUIT.markSelected();CIRCUIT.run.inGame=true;}quickGo();};}
  syncCircuitButtons();
}
