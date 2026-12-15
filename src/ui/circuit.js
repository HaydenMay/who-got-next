'use strict';
// ============================================================================================
// CIRCUIT RUN (playtest). Data: src/config/circuit.js (WGN.circuit). Quick play is untouched: the circuit only changes
// ROSTER / pregame names while a run is active and restores the quick-play snapshot when the run is left.
// Logic (CIRCUIT.*) is pure state and is driven directly by tests; the screen below only calls it.
// ============================================================================================
// Device-local progression: which Circuit places are unlocked (WGN.circuit.progress). Read once and validated (wrong version, shape or an
// unknown place = locked). unlock() writes and reads back: 'saved', or 'failed' (still unlocked in memory for this page only).
const PROGRESS=(()=>{const P=WGN.circuit.progress,known=new Set(P.places);let open=new Set();
  try{const raw=localStorage.getItem(P.key),o=raw?JSON.parse(raw):null;if(o&&o.v===P.version&&Array.isArray(o.unlocked)&&o.unlocked.every(x=>known.has(x)))open=new Set(o.unlocked);}catch(_){}
  // Older releases reject the entire v1 list on an unknown ID. Never extend or rewrite it for this gate.
  let under=false;
  try{under=open.has('rec')&&localStorage.getItem(P.underpassKey)==='1';}catch(_){}
  if(typeof location!=='undefined'&&(/\/camera(?:\/index\.html)?\/?$/.test(location.pathname)||new URLSearchParams(location.search).get('studio')==='1'))open.add('rec');
  function unlock(id){
    if(id==='underpass'){
      if(!open.has('rec'))return 'invalid';
      if(under)return 'already';
      under=true;
      try{localStorage.setItem(P.underpassKey,'1');return localStorage.getItem(P.underpassKey)==='1'?'saved':'failed';}
      catch(_){return 'failed';}
    }
    if(!known.has(id))return 'invalid';if(open.has(id))return 'already';open.add(id);const val=JSON.stringify({v:P.version,unlocked:[...open]});
    try{localStorage.setItem(P.key,val);return localStorage.getItem(P.key)===val?'saved':'failed';}catch(_){return 'failed';}}
  return {unlocked:id=>id==='underpass'?under:open.has(id),unlock};})();
const challengeZone=w=>w==='rec'||w==='underpass';
const CIRCUIT=(()=>{
  const D=WGN.circuit,N=D.opponents.length,clone=p=>({...p,ratings:p.ratings?{...p.ratings}:null});
  // Places share the flow and rules; each has N trios. 'park' is always open; others need PROGRESS.
  const places={park:{name:D.text.place.park,opponents:D.opponents},rec:D.rec,underpass:D.underpass};
  const run={active:false,where:'park',game:0,wins:0,over:null,team:[],offer:null,inGame:false,last:null,unlock:null,cleared:[],pick:null};
  // Challenge boards: run.pick = the chosen local (0-2) or 'boss'; run.cleared = locals beaten in this attempt (distinct, in order).
  const campaign=()=>challengeZone(run.where)?places[run.where]:D.rec;
  const isCampaign=()=>run.active&&challengeZone(run.where);
  const list=w=>places[w||run.where].opponents;
  let base=null,baseName=null;   // quick-play snapshot, restored by quit()
  const opp=()=>isCampaign()?(run.pick==='boss'?campaign().boss:run.pick===null?null:list()[run.pick]):list()[Math.min(run.game,N-1)];
  const refresh=()=>{if(GL&&GL.refreshRoster)GL.refreshRoster();};
  function apply(){run.team.forEach((p,k)=>ROSTER[k]=clone(p));const o=opp();
    // A Rec attempt between games has no opponent yet: Red keeps the last trio until the next pick.
    if(o){o.players.forEach((p,k)=>ROSTER[3+k]=clone(p));matchupData.teams[1].name=o.name;}refresh();}
  function start(where='park'){if(!places[where]||(where!=='park'&&!PROGRESS.unlocked(where)))return false;
    if(!run.active){base=ROSTER.map(clone);baseName=matchupData.teams[1].name;}
    Object.assign(run,{active:true,where,game:0,wins:0,over:null,offer:null,inGame:false,last:null,unlock:null,cleared:[],pick:null,team:base.slice(0,3).map(clone)});apply();return true;}   // always the original trio
  function quit(){if(!run.active)return;base.forEach((p,k)=>ROSTER[k]=clone(p));matchupData.teams[1].name=baseName;
    Object.assign(run,{active:false,where:'park',game:0,wins:0,over:null,offer:null,inGame:false,last:null,unlock:null,cleared:[],pick:null,team:[]});refresh();}
  // A finished game. Only counts once, and only for a game that was actually started from the circuit pregame.
  function gameOver(score){if(!run.active||!run.inGame)return false;run.inGame=false;const won=score[0]>score[1];
    run.last={s0:score[0],s1:score[1],opp:opp().name,game:run.game+1,won};
    if(isCampaign())return campaignGameOver(won);
  // a verified Park clear opens The Rec
    if(!won){run.over='lost';run.offer=null;}else{run.wins++;if(run.wins>=N){run.over='cleared';run.offer=null;if(run.where==='park')run.unlock=PROGRESS.unlock('rec');}else run.offer={after:run.wins,used:false,from:run.game};}
    return true;}
  // Defeat discards recruits and qualification only. A boss win never offers a recruit.
  function campaignGameOver(won){const picked=run.pick;run.game++;
    if(!won){Object.assign(run,{over:'lost',offer:null,cleared:[],pick:null,team:base.slice(0,3).map(clone)});return true;}
    run.wins++;if(picked==='boss'){
      if(run.where==='rec')run.unlock=PROGRESS.unlock('underpass');
      Object.assign(run,{over:'cleared',offer:null});return true;}
    if(!run.cleared.includes(picked)){run.cleared.push(picked);run.offer={after:run.wins,used:false,from:picked};}
    return true;}
  const recQualified=()=>run.cleared.length>=campaign().qualify;
  // Pick the next Rec game: a local not yet beaten in this attempt, or the boss once qualified. Any recruit offer is resolved first.
  function choose(id){if(!isCampaign()||run.over||run.inGame||(run.offer&&!run.offer.used))return false;
    if(id==='boss'){if(!recQualified())return false;}
    else if(!(Number.isInteger(id)&&id>=0&&id<list().length)||run.cleared.includes(id))return false;
    run.pick=id;run.offer=null;apply();return true;}
  function recState(){const L=campaign().opponents;return {cleared:[...run.cleared],qualify:campaign().qualify,qualified:recQualified(),pick:run.pick,
    choices:L.map((o,i)=>({id:i,name:o.name,cleared:run.cleared.includes(i),available:isCampaign()&&!run.over&&!run.cleared.includes(i)})),
    boss:{name:campaign().boss.name,available:isCampaign()&&!run.over&&recQualified()}};}
  const canSwap=()=>!!(run.active&&!run.over&&run.offer&&!run.offer.used&&(isCampaign()||run.wins<N));
  const advance=()=>{run.offer.used=true;if(isCampaign()){run.pick=null;apply();return;}run.game++;apply();};
  function keep(){if(!canSwap())return false;advance();return true;}
  // The only mutation of your team. recruit: 0-2 in the beaten team; slot: any of your 0-2.
  function swap(recruit,slot){if(!canSwap())return false;const from=list()[run.offer.from].players[recruit];
  // one stable identity per roster
    if(!from||!(slot>=0&&slot<3))return false;if(run.team.some((p,k)=>k!==slot&&p.name===from.name))return false;run.team[slot]=clone(from);advance();return true;}
  const beaten=()=>run.offer?list()[run.offer.from]:null;
  return {run,start,quit,gameOver,keep,swap,canSwap,beaten,opp,choose,recState,final:w=>list(w)[N-1],place:w=>places[w||run.where],games:N,clone};
})();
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
function circuitUnlockNote(){const {unlock:u,where}=CIRCUIT.run,T=where==='rec'?CT.underpass:CT;return u==='saved'?T.unlocked:u==='failed'?T.unlockFailed:'';}
// The Rec has no separate intro: entering starts (or resumes) the attempt at its board, so the boss stays unrevealed.
function showScout(place){circuitPlace=place||'park';if(challengeZone(circuitPlace)){if(!CIRCUIT.run.active&&!CIRCUIT.start(circuitPlace))return;recNext();return;}parkNext();}
function hideCircuit(){clearFlyerLift();circuitSwitched();circuitView=null;circuitPick=null;circuitEl.classList.add('hide');}
// Show the current matchup through the existing pregame (with its own auto sequence, reduced motion respected).
function circuitPregame(){hideCircuit();circuitSwitched();menu.classList.add('hide');PAUSED=true;cancelMatchupAuto();
  const rr=CIRCUIT.run,recSub=rr.active&&challengeZone(rr.where)?(rr.pick==='boss'?CT[rr.where].stageBoss:CT[rr.where].stageLocal):null;
  const parkSub=rr.active&&rr.where==='park'?CT.park.stage(rr.game+1,CIRCUIT.games):null;
  if(matchupSub)matchupSub.textContent=recSub||parkSub||matchupSubText;
  // The Rec: one scouting line for the chosen team, and a Rec-scoped pregame accent (The Park and Quick Game unchanged).
  const scoutLine=document.getElementById('matchupScout'),ro=recSub||parkSub?CIRCUIT.opp():null;
  if(scoutLine){scoutLine.textContent=ro&&ro.scout||'';scoutLine.classList.toggle('hide',!(ro&&ro.scout));}
  matchupScreen.classList.toggle('rec-pregame',!!recSub);matchupScreen.classList.toggle('park-pregame',!!parkSub);
  syncCircuitButtons();matchupView='your';renderMatchup();matchupScreen.classList.remove('hide');
  if(typeof window==='undefined'||typeof setTimeout!=='function')return;
  const motion=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):null;
  const visible=()=>!matchupScreen.classList.contains('hide')&&document.visibilityState!=='hidden';
  autoPregame=createPregameSequence({schedule:setTimeout,cancel:clearTimeout,isAvailable:visible,isReduced:()=>!!(motion&&motion.matches),onView:v=>{matchupView=v;renderMatchup();}});
  autoPregame.start();}
function syncCircuitButtons(){const on=CIRCUIT.run.active;
  [['#circuitEnter',!on&&!document.getElementById('homeScreen')],['#circuitMenu',!on],['#circuitQuit',on],['#mode',!on],['#redLineup',!on&&!!CFG.playerRatings]].forEach(([s,show])=>{const b=document.querySelector(s);if(b)b.classList.toggle('hide',!show);});}
function leaveCircuit(){CIRCUIT.quit();hideCircuit();circuitPregame();}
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
// Changes are always recruit minus current, never the reverse.
function comparisonRows(current,recruit){return Object.entries(CT.stat).map(([key,name])=>{const old=rating(current,key),incoming=rating(recruit,key);return {name,old:Number.isFinite(old)?old:null,incoming:Number.isFinite(incoming)?incoming:null,delta:Number.isFinite(old)&&Number.isFinite(incoming)?incoming-old:null};});}
const validRecruitIndex=i=>Number.isInteger(i)&&i>=0&&i<3;
function recruitGrid(players,key,pick,offer){
  const grid=cEl('div','recruit-grid');const chosen=key==='slot'&&validRecruitIndex(pick.recruit)?CIRCUIT.beaten().players[pick.recruit]:null;
  players.forEach((player,i)=>{
    const card=cEl('button','recruit-card');card.type='button';card.dataset.selection=key+i;card.setAttribute('aria-pressed',String(pick[key]===i));
    card.appendChild(cEl('span','recruit-name',rosterLabel(player)));
    comparisonRows(player,chosen).forEach(({name,old,delta})=>{
      const line=cEl('span','recruit-rating');line.appendChild(cEl('span','recruit-stat-label',name));
      const values=cEl('span','recruit-values');values.appendChild(cEl('strong','',old===null?'—':String(old)));
      if(chosen){const change=cEl('span','recruit-delta',delta===null?'—':delta>0?'+'+delta:String(delta));
        change.dataset.diff=delta===null||delta===0?'same':delta>0?'better':'worse';
        change.setAttribute('aria-label',delta===null?'Change unavailable':'Change '+change.textContent);values.appendChild(change);}
      line.appendChild(values);card.appendChild(line);
    });
    bindTap(card,()=>{if(circuitView!=='offer'||CIRCUIT.run.offer!==offer)return;
      circuitPick={...pick,[key]:i};renderCircuit();
      const selected=circuitBody.querySelector?.('[data-selection="'+key+i+'"]');selected?.focus({preventScroll:true});
    });
    grid.appendChild(card);
  });
  return grid;
}
function circuitAfterGame(){if(!CIRCUIT.gameOver(g.score))return false;const r=CIRCUIT.run;showCircuit(r.over?r.over:'offer');return true;}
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
function recArt(name,cls){const s=cEl('span',cls);s.setAttribute('aria-hidden','true');s.innerHTML=REC_ART[name]||'';return s;}
const recReduced=()=>{try{return typeof window!=='undefined'&&!!window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(_){return false;}};
let recLaunch=0,recSeq=0,recStageRun=null;   // recLaunch: the one pending launch for this board render (quick taps cannot launch twice)
function recFlyer(o,id,state,quiet,launch=recPick){const T=CT.rec,f=o.flyer||{},b=cEl('button','rec-flyer rec-flyer-'+(f.mark||'plain')+(quiet?' rec-flyer-quiet':'')+(state==='beaten'?' rec-flyer-beaten':''));
  b.type='button';b.setAttribute('data-challenge',String(id));b.disabled=state!=='next';
  if(b.style&&b.style.setProperty){b.style.setProperty('--paper',f.paper);b.style.setProperty('--ink',f.ink);b.style.setProperty('--accent',f.accent);b.style.setProperty('--tilt',(f.tilt||0)+'deg');}
  b.setAttribute('aria-label',T.flyerLabel(o.name,o.scout)+(state==='beaten'?' '+T.beatenLabel+'.':state==='locked'?' '+CT.park.lockedLabel:''));
  b.appendChild(cEl('span','rec-tape'));b.appendChild(recArt(f.mark,'rec-flyer-art'));
  b.appendChild(cEl('strong','rec-flyer-name',o.name));b.appendChild(cEl('span','rec-flyer-hook',o.scout||o.blurb));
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
  return launchFlyer('park-'+i,'park-board',()=>r.active||CIRCUIT.start('park'));}
function parkFlyerBoard(){
  const T=CT.park,r=CIRCUIT.run,game=r.active?r.game:0,scene=cEl('div','rec-scene park-scene');
  const head=cEl('div','rec-board-head');head.appendChild(cEl('h2','circuit-head rec-title',CT.place.park));head.appendChild(cEl('p','rec-rules',T.rules));scene.appendChild(head);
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
  const last=r.last;
  circuitEl.classList.toggle('circuit-offer-view',circuitView==='offer'||circuitView==='confirm-keep');
  circuitEl.classList.toggle('circuit-rec',circuitView==='rec-pick');   // Rec board: the gym-wall scene styling, scoped to this view
  circuitEl.classList.toggle('circuit-underpass',circuitView==='rec-pick'&&r.where==='underpass');
  circuitEl.classList.toggle('circuit-park',circuitView==='park-board');
  if(circuitView==='park-board'){recLaunch=0;add(parkFlyerBoard());
    row(cBtn(CT.park.leave,()=>{CIRCUIT.quit();hideCircuit();if(typeof showHomeMap==='function')showHomeMap('map');else circuitPregame();},'secondary'));}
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
    row(cBtn(T.leave,()=>{if(recStageRun){recStageRun.stop();recStageRun=null;}CIRCUIT.quit();hideCircuit();if(typeof showHomeMap==='function')showHomeMap('map');else circuitPregame();},'secondary'));}
  else if(circuitView==='scout'){const f=CIRCUIT.final(circuitPlace);h(CT.title);if(circuitPlace!=='park')add(cEl('h3','circuit-sub',CIRCUIT.place(circuitPlace).name));p(CT.rules(CIRCUIT.games,CFG.winScore));
    add(cEl('h3','circuit-sub',CT.scout+' · '+f.name));const list=cEl('div','circuit-list');f.players.forEach(x=>list.appendChild(playerCard(x)));add(list);
    row(cBtn(CT.start,()=>{if(CIRCUIT.start(circuitPlace))circuitPregame();}),cBtn(CT.back,()=>{hideCircuit();if(typeof showHomeMap==='function')showHomeMap('map');else circuitPregame();},'secondary'));}
  else if(circuitView==='offer'&&CIRCUIT.canSwap()){
    const beaten=CIRCUIT.beaten(),offer=r.offer,pick=circuitPick||{recruit:null,slot:null};
    h(CT.compareTitle);p(challengeZone(r.where)?CT[r.where].won(last.s0,last.s1,last.opp,r.cleared.length,WGN.circuit[r.where].qualify):CT.won(last.s0,last.s1,last.opp,r.wins,CIRCUIT.games));
    add(cEl('h3','recruit-heading',CT.recruits));add(recruitGrid(beaten.players,'recruit',pick,offer));
    add(cEl('h3','recruit-heading',validRecruitIndex(pick.recruit)?CT.teamCompare:CT.team));add(recruitGrid(r.team,'slot',pick,offer));
    const ready=validRecruitIndex(pick.recruit)&&validRecruitIndex(pick.slot);
    const recruit=cBtn(CT.recruit,()=>{if(ready&&circuitView==='offer'&&r.offer===offer&&CIRCUIT.swap(pick.recruit,pick.slot))afterOffer();});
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
    actions.appendChild(cBtn(CT.keepYes,()=>{if(circuitView==='confirm-keep'&&r.offer===offer&&CIRCUIT.keep())afterOffer();}));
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
  else if((circuitView==='lost'||circuitView==='cleared')&&challengeZone(r.where)){
    const T=CT[r.where];h(circuitView==='lost'?T.lost(last.s0,last.s1,last.opp):T.cleared(last.opp));
    p(circuitUnlockNote()||CIRCUIT.place().name);
    if(typeof showHomeMap==='function')row(cBtn('Circuit map',()=>{CIRCUIT.quit();hideCircuit();showHomeMap('map');}));
    row(cBtn(T.again,()=>{if(CIRCUIT.start(r.where))showCircuit('rec-pick');}),cBtn(CT.quick,leaveCircuit,'secondary'));}
  else if(circuitView==='lost'||circuitView==='cleared'){h(circuitView==='lost'?CT.lost(last.s0,last.s1,last.opp,last.game):CT.cleared(CIRCUIT.games));
    if(r.where!=='park')p(CIRCUIT.place().name);const note=circuitUnlockNote();if(note)p(note);
    row(cBtn(CT.again,()=>{if(CIRCUIT.start(r.where))parkNext();}),cBtn(CT.quick,leaveCircuit,'secondary'));}
}
{ // entries: one on the pregame, one in the pause menu; Quit Run in the pause menu during a run. Quick play's own Play is wrapped only to mark a circuit game as started.
  const enter=document.querySelector('#circuitEnter'),menuEnter=document.querySelector('#circuitMenu'),quit=document.querySelector('#circuitQuit');
  if(enter){enter.textContent=CT.entry;bindTap(enter,()=>showScout('park'));}
  if(menuEnter){menuEnter.textContent=CT.menuEntry;bindTap(menuEnter,()=>showScout('park'));}
  if(quit){quit.textContent=CT.quit;bindTap(quit,leaveCircuit);}
  if(matchupPlay){const quickGo=matchupPlay.onclick;matchupPlay.onclick=()=>{if(CIRCUIT.run.active&&!CIRCUIT.run.over)CIRCUIT.run.inGame=true;quickGo();};}
  syncCircuitButtons();
}
