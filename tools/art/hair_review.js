// Standalone inspection file only. Never loaded from the game's index.
(()=>{
  const labels=['Waves','Curtains','Brushback','Modern Mullet','Textured Spikes','Layered Shag',
    'Rounded Afro','High Puff','Sponge Twists','Two-Strand Twists','Box Braid Bob','Tied-Back Locs'];
  const bar=document.createElement('div');
  bar.id='hairReview';
  bar.innerHTML='<button id="hpPrev" aria-label="Previous style">‹</button><strong></strong><button id="hpNext" aria-label="Next style">›</button><button id="hpBand">Band</button>';
  const css=document.createElement('style');
  css.textContent=`
    #hairReview {position:fixed;inset:6px 0 auto;margin:auto;width:min(354px,95vw);height:36px;
      padding:2px;box-sizing:border-box;border-radius:9px;z-index:9000;background:#112337;
      color:#edf6f7;display:flex;gap:4px;align-items:center;font:600 12px system-ui;text-align:center}
    #hairReview[hidden] {display:none}
    #hairReview strong {flex:1}
    #hairReview button {all:unset;box-sizing:border-box;cursor:pointer;min-width:36px;height:32px;
      border-radius:7px;background:#2d475c;color:white;font:700 22px system-ui;touch-action:manipulation}
    #hairReview #hpBand {width:70px;font:700 12px system-ui}
    #hairReview #hpBand[aria-pressed=true] {color:#0a2029;background:#81dfcd}
    @media(max-height:720px) {#hairReview[data-lineup=true]{top:0;height:24px}#hairReview[data-lineup=true] button{height:22px;font-size:16px}}
  `;
  bar.hidden=true;document.head.append(css);document.body.append(bar);
  let start=0,band=false;
  const match=document.getElementById('matchup');
  const toggle=bar.querySelector('#hpBand');
  function visibility(){
    const lineup=match.getClientRects().length>0;
    bar.dataset.lineup=String(lineup);
    bar.hidden=!(lineup||(g.active&&!PAUSED));
  }
  function display(){
    bar.querySelector('strong').textContent=String(start+1).padStart(2,'0')+' · '+labels[start];
    toggle.textContent=band?'Band on':'Band off';
    toggle.setAttribute('aria-pressed',String(band));
    // Swap the socket geometry and toggle the existing band on each actor.
    // All twelve styles have the same tapered base and fabric profile.
    const actors=GL.scene.children.filter(o=>o.userData.identity);
    actors.forEach((actor,i)=>{
      const style=WGN.hairStyles[9+(start+i)%12];
      actor.traverse(m=>{
        if(m.userData.bodyV2==='hair')m.geometry=hybridParts.heads[style].hair;
        if(m.userData.bodyV2==='headband')m.visible=band;
      });
      actor.userData.bodyV2.style=style;
    });
    if(match.getClientRects().length)GL.matchupPortraits();
  }
  function mount(){
    if(typeof GL==='undefined'||!GL||!window.WGNEarlyHome?.ready){requestAnimationFrame(mount);return;}
    if(!HYBRID)return;
    const rebuild=GL.refreshRoster;
    GL.refreshRoster=()=>{rebuild();display()};
    bar.querySelector('#hpPrev').onclick=()=>{start=(start+11)%12;display()};
    bar.querySelector('#hpNext').onclick=()=>{start=(start+1)%12;display()};
    toggle.onclick=()=>{band=!band;display()};
    const observer=new MutationObserver(visibility);
    for(const x of document.querySelectorAll('#stage,[role=dialog],#menu'))if(x)observer.observe(x,{attributes:true,attributeFilter:['class','style']});
    display();visibility();
  }
  mount();
})();
