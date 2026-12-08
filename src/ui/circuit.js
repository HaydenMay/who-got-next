'use strict';
// ============================================================================================
// CIRCUIT RUN (playtest). Data: src/config/circuit.js (WGN.circuit). Quick play is untouched: the circuit only changes
// ROSTER / pregame names while a run is active and restores the quick-play snapshot when the run is left.
// Logic (CIRCUIT.*) is pure state and is driven directly by tests; the screen below only calls it.
// ============================================================================================
const CIRCUIT=(()=>{
  const D=WGN.circuit,N=D.opponents.length,clone=p=>({...p,ratings:p.ratings?{...p.ratings}:null});
  const run={active:false,game:0,wins:0,over:null,team:[],offer:null,inGame:false,last:null};
  let base=null,baseName=null;   // quick-play snapshot, restored by quit()
  const opp=()=>D.opponents[Math.min(run.game,N-1)];
  const refresh=()=>{if(GL&&GL.refreshRoster)GL.refreshRoster();};
  function apply(){run.team.forEach((p,k)=>ROSTER[k]=clone(p));opp().players.forEach((p,k)=>ROSTER[3+k]=clone(p));matchupData.teams[1].name=opp().name;refresh();}
  function start(){
    if(!run.active){base=ROSTER.map(clone);baseName=matchupData.teams[1].name;}
    Object.assign(run,{active:true,game:0,wins:0,over:null,offer:null,inGame:false,last:null,team:base.slice(0,3).map(clone)});apply();}
  function quit(){if(!run.active)return;base.forEach((p,k)=>ROSTER[k]=clone(p));matchupData.teams[1].name=baseName;
    Object.assign(run,{active:false,game:0,wins:0,over:null,offer:null,inGame:false,last:null,team:[]});refresh();}
  // A finished game. Only counts once, and only for a game that was actually started from the circuit pregame.
  function gameOver(score){if(!run.active||!run.inGame)return false;run.inGame=false;const won=score[0]>score[1];
    run.last={s0:score[0],s1:score[1],opp:opp().name,game:run.game+1,won};
    if(!won){run.over='lost';run.offer=null;}else{run.wins++;if(run.wins>=N){run.over='cleared';run.offer=null;}else run.offer={after:run.wins,used:false,from:run.game};}
    return true;}
  const canSwap=()=>!!(run.active&&!run.over&&run.offer&&!run.offer.used&&run.wins<N);
  const advance=()=>{run.offer.used=true;run.game++;apply();};
  function keep(){if(!canSwap())return false;advance();return true;}
  // The only mutation of your team. recruit: 0-2 in the beaten team; slot: your 1-2 (captain protected).
  function swap(recruit,slot){if(!canSwap())return false;const from=D.opponents[run.offer.from].players[recruit];
    if(!from||slot===D.captainSlot||!(slot>=0&&slot<3))return false;run.team[slot]=clone(from);advance();return true;}
  const beaten=()=>run.offer?D.opponents[run.offer.from]:null;
  return {run,start,quit,gameOver,keep,swap,canSwap,beaten,opp,final:()=>D.opponents[N-1],games:N,clone};
})();

// ---------------- screen (simple functional UI) ----------------
const circuitEl=document.getElementById('circuit'),circuitBody=document.getElementById('circuitBody');
const CT=WGN.circuit.text;let circuitView=null,circuitPick=null;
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
function hideCircuit(){circuitSwitched();circuitView=null;circuitPick=null;circuitEl.classList.add('hide');}
// Show the current matchup through the existing pregame (with its own auto sequence, reduced motion respected).
function circuitPregame(){hideCircuit();circuitSwitched();menu.classList.add('hide');PAUSED=true;cancelMatchupAuto();
  if(matchupSub)matchupSub.textContent=CIRCUIT.run.active?CT.stage(CIRCUIT.run.game+1,CIRCUIT.games):matchupSubText;
  syncCircuitButtons();matchupView='your';renderMatchup();matchupScreen.classList.remove('hide');
  if(typeof window==='undefined'||typeof setTimeout!=='function')return;
  const motion=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):null;
  const visible=()=>!matchupScreen.classList.contains('hide')&&document.visibilityState!=='hidden';
  autoPregame=createPregameSequence({schedule:setTimeout,cancel:clearTimeout,isAvailable:visible,isReduced:()=>!!(motion&&motion.matches),onView:v=>{matchupView=v;renderMatchup();}});
  autoPregame.start();}
function syncCircuitButtons(){const on=CIRCUIT.run.active;
  [['#circuitEnter',!on],['#circuitMenu',!on],['#circuitQuit',on],['#mode',!on],['#redLineup',!on&&!!CFG.playerRatings]].forEach(([s,show])=>{const b=document.querySelector(s);if(b)b.classList.toggle('hide',!show);});}
function leaveCircuit(){CIRCUIT.quit();hideCircuit();circuitPregame();}
// Called by winMenu once a game is decided; true = the circuit owns the post-game screen.
function circuitAfterGame(){if(!CIRCUIT.gameOver(g.score))return false;const r=CIRCUIT.run;showCircuit(r.over?r.over:'offer');return true;}

const cEl=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;};
const cBtn=(text,fn,cls)=>{const b=cEl('button',cls,text);b.type='button';bindTap(b,fn);return b;};
function statRows(p,vs){const box=cEl('div','circuit-stats');Object.entries(CT.stat).forEach(([k,name])=>{const v=p.ratings&&p.ratings[k],o=vs&&vs.ratings&&vs.ratings[k];
  const line=cEl('div','circuit-stat');line.appendChild(cEl('span','',name));const num=cEl('strong','',Number.isFinite(v)?String(v):'—');
  if(vs&&Number.isFinite(v)&&Number.isFinite(o)){num.dataset.diff=v>o?'better':v<o?'worse':'same';num.textContent+=v>o?' ▲':v<o?' ▼':' =';}
  line.appendChild(num);box.appendChild(line);});return box;}
function playerCard(p,{onTap,locked,vs,tag}={}){const card=onTap?cEl('button','circuit-card'):cEl('div','circuit-card');if(onTap){card.type='button';bindTap(card,onTap);}
  if(locked){card.disabled=true;card.classList.add('locked');}
  if(tag)card.appendChild(cEl('small','circuit-tag',tag));
  card.appendChild(cEl('div','circuit-name',rosterLabel(p)));card.appendChild(cEl('div','circuit-role',locked?CT.captain:(TEXT.roleName[p.role]||'—')));
  card.appendChild(statRows(p,vs));return card;}
// Values in the last column describe the recruit minus the current teammate.
function comparisonRows(current,recruit){return Object.entries(CT.stat).map(([key,name])=>{const old=current.ratings&&current.ratings[key],incoming=recruit.ratings&&recruit.ratings[key];return {name,old:Number.isFinite(old)?old:null,incoming:Number.isFinite(incoming)?incoming:null,delta:Number.isFinite(old)&&Number.isFinite(incoming)?incoming-old:null};});}
function comparisonCard(player,label,kind){const box=cEl('div','swap-person '+kind);box.appendChild(cEl('div','swap-label',label));box.appendChild(cEl('div','swap-name',rosterLabel(player)));box.appendChild(cEl('div','swap-role',TEXT.roleName[player.role]||'—'));return box;}
function comparisonTable(current,recruit){const table=cEl('table','swap-table'),head=cEl('thead'),hr=cEl('tr');['Rating','Current','Recruit','Change'].forEach(t=>{const th=cEl('th','',t);th.scope='col';hr.appendChild(th);});head.appendChild(hr);table.appendChild(head);const body=cEl('tbody');
  comparisonRows(current,recruit).forEach(({name,old,incoming,delta})=>{const row=cEl('tr'),th=cEl('th','',name);th.scope='row';row.appendChild(th);row.appendChild(cEl('td','',old===null?'—':String(old)));row.appendChild(cEl('td','',incoming===null?'—':String(incoming)));const change=cEl('td','',delta===null?'—':delta>0?'+'+delta:String(delta));change.dataset.diff=delta===null?'same':delta>0?'better':delta<0?'worse':'same';row.appendChild(change);body.appendChild(row);});table.appendChild(body);return table;}
function renderCircuit(){
  if(!circuitBody||!circuitBody.appendChild)return;circuitBody.textContent='';
  const r=CIRCUIT.run,add=x=>circuitBody.appendChild(x),h=t=>add(cEl('h2','circuit-head',t)),p=t=>add(cEl('p','circuit-text',t)),row=(...b)=>{const d=cEl('div','circuit-actions');b.forEach(x=>d.appendChild(x));add(d);};
  const last=r.last;
  if(circuitView==='scout'){const f=CIRCUIT.final();h(CT.title);p(CT.rules(CIRCUIT.games,CFG.winScore));
    add(cEl('h3','circuit-sub',CT.scout+' · '+f.name));const list=cEl('div','circuit-list');f.players.forEach(x=>list.appendChild(playerCard(x)));add(list);
    row(cBtn(CT.start,()=>{CIRCUIT.start();circuitPregame();}),cBtn(CT.back,()=>{hideCircuit();circuitPregame();},'secondary'));}
  else if(circuitView==='offer'){h(CT.won(last.s0,last.s1,last.opp,r.wins,CIRCUIT.games));p(CT.nextUp);
    row(cBtn(CT.keep,()=>{if(CIRCUIT.keep())circuitPregame();}),cBtn(CT.recruit,()=>showCircuit('recruit'),'secondary'));}
  else if(circuitView==='recruit'){const b=CIRCUIT.beaten();h(CT.pickRecruit(b.name));const list=cEl('div','circuit-list');
    b.players.forEach((x,k)=>list.appendChild(playerCard(x,{onTap:()=>showCircuit('replace',{recruit:k})})));add(list);row(cBtn(CT.back,()=>showCircuit('offer'),'secondary'));}
  else if(circuitView==='replace'){const inP=CIRCUIT.beaten().players[circuitPick.recruit];h(CT.pickReplace);add(playerCard(inP,{tag:CT.in}));const list=cEl('div','circuit-list');
    r.team.forEach((x,k)=>list.appendChild(playerCard(x,{locked:k===WGN.circuit.captainSlot,onTap:()=>showCircuit('compare',{recruit:circuitPick.recruit,slot:k})})));add(list);
    row(cBtn(CT.back,()=>showCircuit('recruit'),'secondary'));}
  else if(circuitView==='compare'){const {recruit,slot}=circuitPick,inP=CIRCUIT.beaten().players[recruit],outP=r.team[slot];h(CT.compare);
    const pair=cEl('div','swap-pair');pair.appendChild(comparisonCard(outP,'CURRENT · OUT','out'));pair.appendChild(cEl('div','swap-arrow','→'));pair.appendChild(comparisonCard(inP,'RECRUIT · IN','in'));add(pair);add(comparisonTable(outP,inP));
    row(cBtn(CT.confirm,()=>{if(CIRCUIT.swap(recruit,slot))circuitPregame();}),cBtn(CT.back,()=>showCircuit('replace',{recruit}),'secondary'));}
  else if(circuitView==='lost'||circuitView==='cleared'){h(circuitView==='lost'?CT.lost(last.s0,last.s1,last.opp,last.game):CT.cleared(CIRCUIT.games));
    row(cBtn(CT.again,()=>{CIRCUIT.start();circuitPregame();}),cBtn(CT.quick,leaveCircuit,'secondary'));}
}
{ // entries: one on the pregame, one in the pause menu; Quit Run in the pause menu during a run. Quick play's own Play is wrapped only to mark a circuit game as started.
  const enter=document.querySelector('#circuitEnter'),menuEnter=document.querySelector('#circuitMenu'),quit=document.querySelector('#circuitQuit');
  if(enter){enter.textContent=CT.entry;bindTap(enter,()=>showCircuit('scout'));}
  if(menuEnter){menuEnter.textContent=CT.menuEntry;bindTap(menuEnter,()=>showCircuit('scout'));}
  if(quit){quit.textContent=CT.quit;bindTap(quit,leaveCircuit);}
  if(matchupPlay){const quickGo=matchupPlay.onclick;matchupPlay.onclick=()=>{if(CIRCUIT.run.active&&!CIRCUIT.run.over)CIRCUIT.run.inGame=true;quickGo();};}
  syncCircuitButtons();
}
