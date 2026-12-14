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
  if(typeof location!=='undefined'&&(/\/camera(?:\/index\.html)?\/?$/.test(location.pathname)||new URLSearchParams(location.search).get('studio')==='1'))open.add('rec');
  function unlock(id){if(!known.has(id))return 'invalid';if(open.has(id))return 'already';open.add(id);const val=JSON.stringify({v:P.version,unlocked:[...open]});
    try{localStorage.setItem(P.key,val);return localStorage.getItem(P.key)===val?'saved':'failed';}catch(_){return 'failed';}}
  return {unlocked:id=>open.has(id),unlock};})();
const CIRCUIT=(()=>{
  const D=WGN.circuit,N=D.opponents.length,clone=p=>({...p,ratings:p.ratings?{...p.ratings}:null});
  // Places share the flow and rules; each has N trios. 'park' is always open; others need PROGRESS.
  const places={park:{name:D.text.place.park,opponents:D.opponents},rec:{name:D.text.place.rec,opponents:D.rec.opponents}};
  const run={active:false,where:'park',game:0,wins:0,over:null,team:[],offer:null,inGame:false,last:null,unlock:null};
  const list=w=>places[w||run.where].opponents;
  let base=null,baseName=null;   // quick-play snapshot, restored by quit()
  const opp=()=>list()[Math.min(run.game,N-1)];
  const refresh=()=>{if(GL&&GL.refreshRoster)GL.refreshRoster();};
  function apply(){run.team.forEach((p,k)=>ROSTER[k]=clone(p));opp().players.forEach((p,k)=>ROSTER[3+k]=clone(p));matchupData.teams[1].name=opp().name;refresh();}
  function start(where='park'){if(!places[where]||(where!=='park'&&!PROGRESS.unlocked(where)))return false;
    if(!run.active){base=ROSTER.map(clone);baseName=matchupData.teams[1].name;}
    Object.assign(run,{active:true,where,game:0,wins:0,over:null,offer:null,inGame:false,last:null,unlock:null,team:base.slice(0,3).map(clone)});apply();return true;}   // always the original trio
  function quit(){if(!run.active)return;base.forEach((p,k)=>ROSTER[k]=clone(p));matchupData.teams[1].name=baseName;
    Object.assign(run,{active:false,where:'park',game:0,wins:0,over:null,offer:null,inGame:false,last:null,unlock:null,team:[]});refresh();}
  // A finished game. Only counts once, and only for a game that was actually started from the circuit pregame.
  function gameOver(score){if(!run.active||!run.inGame)return false;run.inGame=false;const won=score[0]>score[1];
    run.last={s0:score[0],s1:score[1],opp:opp().name,game:run.game+1,won};
  // a verified Park clear opens The Rec
    if(!won){run.over='lost';run.offer=null;}else{run.wins++;if(run.wins>=N){run.over='cleared';run.offer=null;if(run.where==='park')run.unlock=PROGRESS.unlock('rec');}else run.offer={after:run.wins,used:false,from:run.game};}
    return true;}
  const canSwap=()=>!!(run.active&&!run.over&&run.offer&&!run.offer.used&&run.wins<N);
  const advance=()=>{run.offer.used=true;run.game++;apply();};
  function keep(){if(!canSwap())return false;advance();return true;}
  // The only mutation of your team. recruit: 0-2 in the beaten team; slot: any of your 0-2.
  function swap(recruit,slot){if(!canSwap())return false;const from=list()[run.offer.from].players[recruit];
  // one stable identity per roster
    if(!from||!(slot>=0&&slot<3))return false;if(run.team.some((p,k)=>k!==slot&&p.name===from.name))return false;run.team[slot]=clone(from);advance();return true;}
  const beaten=()=>run.offer?list()[run.offer.from]:null;
  return {run,start,quit,gameOver,keep,swap,canSwap,beaten,opp,final:w=>list(w)[N-1],place:w=>places[w||run.where],games:N,clone};
})();
// The current Circuit opponent's hidden tendency (The Rec), or null (Quick Game, The Park, no active game). Read by plan.js.
function circuitTendency(){const r=CIRCUIT.run;return r.active&&!r.over?CIRCUIT.opp().tendency||null:null;}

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
function showCircuit(view,pick){circuitSwitched();circuitView=view;circuitPick=pick||null;PAUSED=true;cancelInputs();cancelMatchupAuto();matchupScreen.classList.add('hide');menu.classList.add('hide');circuitEl.classList.remove('hide');renderCircuit();circuitEl.scrollTop=0;const heading=circuitBody.querySelector&&circuitBody.querySelector('.circuit-head');if(heading&&heading.focus){heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true});}}
// The clear screen's progression line: saved, or an honest note that this device could not save it.
function circuitUnlockNote(){const u=CIRCUIT.run.unlock;return u==='saved'?CT.unlocked:u==='failed'?CT.unlockFailed:'';}
function showScout(place){circuitPlace=place||'park';showCircuit('scout');}
function hideCircuit(){circuitSwitched();circuitView=null;circuitPick=null;circuitEl.classList.add('hide');}
// Show the current matchup through the existing pregame (with its own auto sequence, reduced motion respected).
function circuitPregame(){hideCircuit();circuitSwitched();menu.classList.add('hide');PAUSED=true;cancelMatchupAuto();
  if(matchupSub)matchupSub.textContent=CIRCUIT.run.active?(CIRCUIT.run.where==='park'?'':CT.recStage+' · ')+CT.stage(CIRCUIT.run.game+1,CIRCUIT.games):matchupSubText;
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
function circuitAfterGame(){if(!CIRCUIT.gameOver(g.score))return false;const r=CIRCUIT.run;showCircuit(r.over?r.over:'offer');return true;}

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
function renderCircuit(){
  if(!circuitBody||!circuitBody.appendChild)return;circuitBody.textContent='';
  const r=CIRCUIT.run,add=x=>circuitBody.appendChild(x),h=t=>add(cEl('h2','circuit-head',t)),p=t=>add(cEl('p','circuit-text',t)),row=(...b)=>{const d=cEl('div','circuit-actions');b.forEach(x=>d.appendChild(x));add(d);};
  const last=r.last;
  circuitEl.classList.toggle('circuit-offer-view',circuitView==='offer'||circuitView==='confirm-keep');
  if(circuitView==='scout'){const f=CIRCUIT.final(circuitPlace);h(CT.title);if(circuitPlace!=='park')add(cEl('h3','circuit-sub',CIRCUIT.place(circuitPlace).name));p(CT.rules(CIRCUIT.games,CFG.winScore));
    add(cEl('h3','circuit-sub',CT.scout+' · '+f.name));const list=cEl('div','circuit-list');f.players.forEach(x=>list.appendChild(playerCard(x)));add(list);
    row(cBtn(CT.start,()=>{if(CIRCUIT.start(circuitPlace))circuitPregame();}),cBtn(CT.back,()=>{hideCircuit();if(typeof showHomeMap==='function')showHomeMap('map');else circuitPregame();},'secondary'));}
  else if(circuitView==='offer'&&CIRCUIT.canSwap()){
    const beaten=CIRCUIT.beaten(),offer=r.offer,pick=circuitPick||{recruit:null,slot:null};
    h(CT.compareTitle);p(CT.won(last.s0,last.s1,last.opp,r.wins,CIRCUIT.games));
    add(cEl('h3','recruit-heading',CT.recruits));add(recruitGrid(beaten.players,'recruit',pick,offer));
    add(cEl('h3','recruit-heading',validRecruitIndex(pick.recruit)?CT.teamCompare:CT.team));add(recruitGrid(r.team,'slot',pick,offer));
    const ready=validRecruitIndex(pick.recruit)&&validRecruitIndex(pick.slot);
    const recruit=cBtn(CT.recruit,()=>{if(ready&&circuitView==='offer'&&r.offer===offer&&CIRCUIT.swap(pick.recruit,pick.slot))circuitPregame();});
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
    actions.appendChild(cBtn(CT.keepYes,()=>{if(circuitView==='confirm-keep'&&r.offer===offer&&CIRCUIT.keep())circuitPregame();}));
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
  else if(circuitView==='lost'||circuitView==='cleared'){h(circuitView==='lost'?CT.lost(last.s0,last.s1,last.opp,last.game):CT.cleared(CIRCUIT.games));
    if(r.where!=='park')p(CIRCUIT.place().name);const note=circuitUnlockNote();if(note)p(note);
    row(cBtn(CT.again,()=>{if(CIRCUIT.start(r.where))circuitPregame();}),cBtn(CT.quick,leaveCircuit,'secondary'));}
}
{ // entries: one on the pregame, one in the pause menu; Quit Run in the pause menu during a run. Quick play's own Play is wrapped only to mark a circuit game as started.
  const enter=document.querySelector('#circuitEnter'),menuEnter=document.querySelector('#circuitMenu'),quit=document.querySelector('#circuitQuit');
  if(enter){enter.textContent=CT.entry;bindTap(enter,()=>showScout('park'));}
  if(menuEnter){menuEnter.textContent=CT.menuEntry;bindTap(menuEnter,()=>showScout('park'));}
  if(quit){quit.textContent=CT.quit;bindTap(quit,leaveCircuit);}
  if(matchupPlay){const quickGo=matchupPlay.onclick;matchupPlay.onclick=()=>{if(CIRCUIT.run.active&&!CIRCUIT.run.over)CIRCUIT.run.inGame=true;quickGo();};}
  syncCircuitButtons();
}
