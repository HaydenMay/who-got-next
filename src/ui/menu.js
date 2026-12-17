'use strict';
// Pause menu / start menu (presentation + input hygiene only).
function cancelInputs(){cancelPassButtons();g.recov=null;ptr=null;g.stick=null;hideStick();taps.clear();held.clear();g.shot=null;shotPointer=null;}   // an open menu never leaves a held stick, tap or Shoot hold behind
function renderMenu(){resumeB.classList.toggle('hide',!g.active||g.win);menuSub.textContent=!g.active?TEXT.menu.idle():g.win?g.msg:g.mode==='drill'?TEXT.menu.pausedDrill(g.drill.stops,g.drill.buckets):TEXT.menu.pausedGame(g.score[0],g.score[1]);}
function openMenu(){PAUSED=true;cancelInputs();renderHud();renderMenu();menu.classList.remove('hide');}
function closeMenu(){PAUSED=false;menu.classList.add('hide');howEl.classList.add('hide');try{localStorage.setItem(CFG.storageHowto,'1');}catch(_){}}
function winMenu(t){if(!g.win){winAt=0;return;}if(PAUSED)return;if(!winAt)winAt=t+CFG.winMenuDelayMs;else if(t>=winAt){if(typeof circuitAfterGame==='function'&&circuitAfterGame())return;openMenu();}}
const bindTap=(el,fn)=>{let t=0;el.addEventListener('pointerup',e=>{if(e.pointerType==='mouse')return;t=Date.now();fn();});el.onclick=e=>{if(e&&e.detail>0&&Date.now()-t<CFG.ghostClickMs)return;fn();};};
const rbGo=rb.onclick,mdGo=md.onclick;
// Experimental player-roles playtest: Blue fixed (Average / Shooter / Stopper), Red lineup chosen here; names carry the role.
function applyLineups(red){const set=(i,arch,team,k)=>{const a=WGN.archetypes[arch];ROSTER[i].role=a.role;ROSTER[i].ratings={...a.ratings};ROSTER[i].name=TEXT.team[team]+' '+(k+1)+' · '+TEXT.roleName[a.role];};
  WGN.lineups.blue.forEach((a,k)=>set(k,a,0,k));WGN.lineups[red].forEach((a,k)=>set(3+k,a,1,k));
  const info=document.querySelector('#rolesInfo');if(info){info.classList.remove('hide');info.textContent=ROSTER.map(p=>'#'+p.jersey+' '+TEXT.roleName[p.role]).slice(0,3).join(' · ')+'  vs  '+ROSTER.slice(3).map(p=>'#'+p.jersey+' '+TEXT.roleName[p.role]).join(' · ');}}
if(CFG.playerRatings){const order=['mixed','shooters','bigs','stoppers','average'];let red='mixed';try{const s=localStorage.getItem('wgn-red-lineup');if(order.includes(s))red=s;}catch(_){}
  applyLineups(red);const lb=document.querySelector('#redLineup');if(lb){lb.classList.remove('hide');lb.textContent=TEXT.btn.redLineup(red);
    bindTap(lb,()=>{red=order[(order.indexOf(red)+1)%order.length];try{localStorage.setItem('wgn-red-lineup',red);}catch(_){}applyLineups(red);lb.textContent=TEXT.btn.redLineup(red);reset(g.mode==='drill'?'drill':'game');renderMenu();if(typeof renderMatchup==='function')renderMatchup();});}}
{const sm=document.querySelector('#stickMode');if(sm&&CFG.stickAB){sm.classList.remove('hide');sm.textContent=TEXT.btn.stickMode(stickMode);
  bindTap(sm,()=>{setStickMode(stickMode==='fixed'?'floating':'fixed');sm.textContent=TEXT.btn.stickMode(stickMode);});}}
addEventListener('visibilitychange',()=>{if(document.hidden)cancelInputs();});   // app switch / lock: no held stick, tap or Shoot left behind
addEventListener('resize',cancelStick);addEventListener('orientationchange',cancelStick);   // the fixed base moves with the viewport
bindTap(document.querySelector('#menuBtn'),openMenu);bindTap(resumeB,closeMenu);bindTap(document.querySelector('#howBtn'),()=>howEl.classList.toggle('hide'));
bindTap(rb,()=>{rbGo();closeMenu();});bindTap(md,()=>{mdGo();closeMenu();});


// Pregame display data can be supplied by an embedding matchup; gameplay data stays unchanged.
// displayName is optional presentation data; roster.name remains the gameplay identity.
const matchupData=typeof WGN_MATCHUP==='object'&&WGN_MATCHUP?WGN_MATCHUP:{teams:[{name:TEXT.team[0],color:COLORS.scene.blue},{name:TEXT.team[1],color:COLORS.scene.red}]};
const matchupRoster=typeof WGN_MATCHUP_ROSTER==='object'&&WGN_MATCHUP_ROSTER?WGN_MATCHUP_ROSTER:ROSTER;
const matchupRows=document.getElementById('matchupRows'),matchupScreen=document.getElementById('matchup');
let matchupView='your',autoPregame=null,autoObserver=null;
// The gameplay module owns the selections; reset('game') latches them for each matchup.
const gamePlanEnabled=!!CFG.gamePlans;
const gamePlanEl=document.getElementById('gamePlan');
const planOptions={offense:[{id:'space',label:'Space the Floor',detail:'Spread out for open looks; fewer cuts.'},{id:'cut',label:'Cut to the Rim',detail:'More cuts toward the basket; less spacing.'}],defense:[{id:'balanced',label:'Balanced',detail:'Balance perimeter defense and rebounding.'},{id:'no-threes',label:'No Threes',detail:'Stay on shooters; give up some help at the rim.'}]};
function renderGamePlan(){if(!gamePlanEl)return;gamePlanEl.hidden=!gamePlanEnabled||matchupView!=='faceoff';
  for(const key of ['offense','defense']){const option=planOptions[key].find(x=>x.id===getGamePlan()[key]);document.getElementById(key+'Value').textContent=option.label;document.getElementById(key+'Detail').textContent=option.detail;}}
for(const key of ['offense','defense'])for(const [suffix,delta] of [['Prev',-1],['Next',1]]){const button=document.getElementById(key+suffix);if(button)bindTap(button,()=>{const options=planOptions[key],at=options.findIndex(x=>x.id===getGamePlan()[key]);setGamePlan({[key]:options[(at+delta+options.length)%options.length].id});renderGamePlan();});}

// A one-shot sequence; its clock can be cancelled by any explicit navigation or loss of visibility.
function createPregameSequence({schedule,cancel,isAvailable,isReduced,onView,onStop}){
  let timer=null,stopped=false;
  const stop=()=>{if(stopped)return;stopped=true;if(timer!==null)cancel(timer);timer=null;if(onStop)onStop();};
  const advance=view=>{timer=null;if(stopped||!isAvailable()||isReduced()){stop();return;}onView(view);if(view==='faceoff')stop();else timer=schedule(()=>advance('faceoff'),2800);};
  return {start(){if(stopped)return;if(!isAvailable()||isReduced()){stop();return;}timer=schedule(()=>advance('opponent'),2800);},stop};
}
function cancelMatchupAuto(){if(autoPregame)autoPregame.stop();}

const rosterLabel=p=>typeof p.displayName==='string'&&p.displayName.trim()?p.displayName.trim():'#'+p.jersey;
// Pregame stats: always the six ratings, full names, fixed order. A player without one (Quick Play's authored three-rating roster)
// shows a dash and an empty bar for it rather than hiding the row, so every card has the same six rows.
const PREGAME_STATS=WGN.circuit.text.statIQ;
const rosterStats=p=>Object.entries(PREGAME_STATS).map(([key,label])=>{const value=p.ratings&&p.ratings[key];return {key,name:label.full,value:Number.isFinite(value)?value:null};});
// The archetype line: the player's real draft profile / archetype (the same label his draft card used), else the authored role name.
const rosterRole=p=>(typeof p.profile==='string'||typeof p.archetype==='string')&&typeof draftRole==='function'?draftRole(p):CFG.playerRatings?(TEXT.roleName[p.role]||'—'):'';
const matchTabs=[['your','#viewYour'],['opponent','#viewOpponent'],['faceoff','#viewFaceoff']];
matchTabs.forEach(([view,selector])=>{const b=document.querySelector(selector);if(b)bindTap(b,()=>{cancelMatchupAuto();matchupView=view;renderMatchup();});});
function renderMatchup(){
  if(matchupScreen)matchupScreen.classList.toggle('faceoff-view',matchupView==='faceoff');
  renderGamePlan();
  if(!matchupRows||!matchupRows.appendChild)return;
  matchupRows.textContent='';
  matchTabs.forEach(([view,selector])=>{const b=document.querySelector(selector);if(b&&b.setAttribute)b.setAttribute('aria-pressed',String(matchupView===view));});
  if(matchupView!=='faceoff'){
    const side=matchupView==='your'?0:1,team=matchupData.teams[side];
    const section=document.createElement('section');section.className='roster-panel';section.style.setProperty('--team-color',team.color);
    const title=document.createElement('h2');title.className='roster-team';title.textContent=(side?'OPPONENT · ':'YOUR TEAM · ')+team.name;section.appendChild(title);
    matchupRoster.slice(side*3,side*3+3).forEach((player,slot)=>{
      const card=document.createElement('article');card.className='roster-card';card.style.setProperty('--delay',(slot*80)+'ms');
      const portrait=document.createElement('canvas');portrait.width=128;portrait.height=128;portrait.id='matchupPortrait'+(side*3+slot);portrait.setAttribute('aria-hidden','true');card.appendChild(portrait);
      const details=document.createElement('div');details.className='roster-details';
      const heading=document.createElement('div');heading.className='roster-name';heading.textContent=rosterLabel(player);details.appendChild(heading);
      const role=document.createElement('div');role.className='roster-role';role.textContent=rosterRole(player)||'—';details.appendChild(role);
      const stats=document.createElement('div');stats.className='roster-stats';details.appendChild(stats);
      rosterStats(player).forEach(({name,value})=>{const line=document.createElement('div');line.className='rating-line';line.setAttribute('aria-label',name+' '+(value===null?'not rated':value));
        const lab=document.createElement('span');lab.textContent=name;line.appendChild(lab);
        const track=document.createElement('span');track.className='rating-track';track.setAttribute('aria-hidden','true');const fill=document.createElement('i');fill.className='rating-fill';fill.style.setProperty('--rating',String(value===null?0:Math.max(0,Math.min(100,value))/100));track.appendChild(fill);line.appendChild(track);
        const num=document.createElement('strong');num.textContent=value===null?'—':String(value);line.appendChild(num);stats.appendChild(line);});
      card.appendChild(details);section.appendChild(card);
    });matchupRows.appendChild(section);
  }else matchupData.teams.forEach((team,side)=>{
    if(side){const vs=document.createElement('div');vs.className='matchup-vs';vs.textContent='VS';matchupRows.appendChild(vs);}
    const row=document.createElement('section');row.className='matchup-row '+(side?'enter-bottom':'enter-top');row.style.setProperty('--team-color',team.color);
    const heading=document.createElement('h2');heading.className='matchup-team';heading.textContent=team.name;row.appendChild(heading);
    const grid=document.createElement('div');grid.className='matchup-players';
    matchupRoster.slice(side*3,side*3+3).forEach((player,slot)=>{
      const tile=document.createElement('div');tile.className='matchup-player';
      const portrait=document.createElement('canvas');portrait.width=128;portrait.height=128;portrait.id='matchupPortrait'+(side*3+slot);portrait.setAttribute('aria-hidden','true');tile.appendChild(portrait);
      const label=document.createElement('span');label.textContent=rosterLabel(player);tile.appendChild(label);
      const roleText=rosterRole(player);if(roleText){const rl=document.createElement('small');rl.className='matchup-role';rl.textContent=roleText;tile.appendChild(rl);}
      grid.appendChild(tile);
    });row.appendChild(grid);matchupRows.appendChild(row);
  });
  document.getElementById('matchupRules').textContent='Half court · First to '+CFG.winScore+(CFG.winBy>1?', win by '+CFG.winBy:'')+' · '+CFG.pointsInside+'s & '+CFG.pointsOutside+'s';
  if(GL&&GL.matchupPortraits)GL.matchupPortraits();
}
const matchupPlay=document.getElementById('matchupPlay');
if(matchupPlay)matchupPlay.onclick=()=>{cancelMatchupAuto();matchupScreen.classList.add('hide');reset('game');closeMenu();};
renderMatchup();
if(typeof window!=='undefined'&&typeof setTimeout==='function'){
  const motion=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):null;
  const visible=()=>!!matchupScreen&&matchupScreen.isConnected&&!matchupScreen.classList.contains('hide')&&document.visibilityState!=='hidden';
  const skip=document.querySelector('#viewFaceoff');if(skip)skip.textContent='Face-off / Skip';
  autoPregame=createPregameSequence({schedule:setTimeout,cancel:clearTimeout,isAvailable:visible,isReduced:()=>!!(motion&&motion.matches),onView:view=>{matchupView=view;renderMatchup();},onStop:()=>{if(skip)skip.textContent='Face-off';if(autoObserver)autoObserver.disconnect();}});
  document.addEventListener('visibilitychange',()=>{if(!visible())cancelMatchupAuto();});window.addEventListener('pagehide',cancelMatchupAuto);
  if(motion&&motion.addEventListener)motion.addEventListener('change',e=>{if(e.matches)cancelMatchupAuto();});
  if(typeof MutationObserver!=='undefined'){autoObserver=new MutationObserver(()=>{if(!visible())cancelMatchupAuto();});autoObserver.observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});}
  // Home owns cold launch; the sequence starts on entering a matchup.
}
