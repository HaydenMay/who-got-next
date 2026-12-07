'use strict';
// Pause menu / start menu (presentation + input hygiene only).
function cancelInputs(){g.recov=null;ptr=null;g.stick=null;hideStick();taps.clear();held.clear();g.shot=null;shotPointer=null;}   // an open menu never leaves a held stick, tap or Shoot hold behind
function renderMenu(){resumeB.classList.toggle('hide',!g.active||g.win);menuSub.textContent=!g.active?TEXT.menu.idle():g.win?g.msg:g.mode==='drill'?TEXT.menu.pausedDrill(g.drill.stops,g.drill.buckets):TEXT.menu.pausedGame(g.score[0],g.score[1]);}
function openMenu(){PAUSED=true;cancelInputs();renderHud();renderMenu();menu.classList.remove('hide');}
function closeMenu(){PAUSED=false;menu.classList.add('hide');howEl.classList.add('hide');try{localStorage.setItem(CFG.storageHowto,'1');}catch(_){}}
function winMenu(t){if(!g.win){winAt=0;return;}if(PAUSED)return;if(!winAt)winAt=t+CFG.winMenuDelayMs;else if(t>=winAt)openMenu();}
const bindTap=(el,fn)=>{let t=0;el.addEventListener('pointerup',e=>{if(e.pointerType==='mouse')return;t=Date.now();fn();});el.onclick=()=>{if(Date.now()-t<CFG.ghostClickMs)return;fn();};};
const rbGo=rb.onclick,mdGo=md.onclick;
bindTap(document.querySelector('#menuBtn'),openMenu);bindTap(resumeB,closeMenu);bindTap(document.querySelector('#howBtn'),()=>howEl.classList.toggle('hide'));
bindTap(rb,()=>{rbGo();closeMenu();});bindTap(md,()=>{mdGo();closeMenu();});


// Pregame display data can be supplied by an embedding matchup; gameplay data stays unchanged.
// displayName is optional presentation data; roster.name remains the gameplay identity.
const matchupData=typeof WGN_MATCHUP==='object'&&WGN_MATCHUP?WGN_MATCHUP:{teams:[{name:TEXT.team[0],color:COLORS.scene.blue},{name:TEXT.team[1],color:COLORS.scene.red}]};
const matchupRoster=typeof WGN_MATCHUP_ROSTER==='object'&&WGN_MATCHUP_ROSTER?WGN_MATCHUP_ROSTER:ROSTER;
const matchupRows=document.getElementById('matchupRows'),matchupScreen=document.getElementById('matchup');
function renderMatchup(){
  if(!matchupRows||!matchupRows.appendChild)return;
  matchupRows.textContent='';
  matchupData.teams.forEach((team,side)=>{
    if(side){const vs=document.createElement('div');vs.className='matchup-vs';vs.textContent='VS';matchupRows.appendChild(vs);}
    const row=document.createElement('section');row.className='matchup-row';row.style.setProperty('--team-color',team.color);
    const heading=document.createElement('h2');heading.className='matchup-team';heading.textContent=team.name;row.appendChild(heading);
    const grid=document.createElement('div');grid.className='matchup-players';
    matchupRoster.slice(side*3,side*3+3).forEach((player,slot)=>{
      const tile=document.createElement('div');tile.className='matchup-player';
      const portrait=document.createElement('canvas');portrait.width=128;portrait.height=128;portrait.id='matchupPortrait'+(side*3+slot);portrait.setAttribute('aria-hidden','true');tile.appendChild(portrait);
      const label=document.createElement('span');label.textContent=typeof player.displayName==='string'&&player.displayName.trim()?player.displayName.trim():'#'+player.jersey;tile.appendChild(label);grid.appendChild(tile);
    });row.appendChild(grid);matchupRows.appendChild(row);
  });
  document.getElementById('matchupRules').textContent='Half court · First to '+CFG.winScore+' · '+CFG.pointsInside+'s & '+CFG.pointsOutside+'s';
  if(GL&&GL.matchupPortraits)GL.matchupPortraits();
}
const matchupPlay=document.getElementById('matchupPlay');
if(matchupPlay)matchupPlay.onclick=()=>{matchupScreen.classList.add('hide');reset('game');closeMenu();};
renderMatchup();
