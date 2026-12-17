'use strict';
// ============================================================================================
// Full-height court (opt-in prototype: ?overlay=1, src/config/prototypes.js). The stage fills the browser's available viewport (the
// visible area between Safari's bars: they are never hidden or scrolled away). The court band, the canvas that holds the 2D overlay
// and every tap / projection, keeps the game's W x H aspect at full width: the same box and the same camera as today. The 3D view
// renders the whole stage around it (gl3d.js renderPlay: a view offset, so the band shows exactly what it shows now and the rest is
// more of the venue above and the near floor below). The header (score, rules, pause), the live note and the pass / Shoot buttons
// overlay the stage inside the safe areas; the movement stick keeps its existing zone (bottom-left). Off by default.
// ============================================================================================
const OVERLAY=(()=>{
  if(!(typeof PROTO!=='undefined'&&PROTO.overlay)||typeof document==='undefined')return null;
  const stage=document.getElementById('stage');if(!app||!stage||!canvas||!app.classList)return null;
  app.classList.add('proto-overlay');
  const BAND_Y=.42;   // the band sits a little above centre: more near floor below it, under the thumbs
  const box={x:0,y:0,w:0,h:0,W:0,H:0};
  function layout(){
    const vh=Math.round((typeof visualViewport!=='undefined'&&visualViewport&&visualViewport.height)||innerHeight);
    document.documentElement.style.setProperty('--vvh',vh+'px');
    const sw=stage.clientWidth||innerWidth,sh=stage.clientHeight||vh,ar=W/H;let bw=sw,bh=sw/ar;if(bh>sh){bh=sh;bw=sh*ar;}
    const bx=(sw-bw)/2,by=Math.max(0,(sh-bh)*BAND_Y);Object.assign(box,{x:bx,y:by,w:bw,h:bh,W:sw,H:sh});
    const s=canvas.style;s.left=bx+'px';s.top=by+'px';s.width=bw+'px';s.height=bh+'px';
  }
  layout();
  if(typeof addEventListener==='function'){addEventListener('resize',layout);addEventListener('orientationchange',layout);}
  if(typeof visualViewport!=='undefined'&&visualViewport&&visualViewport.addEventListener)visualViewport.addEventListener('resize',layout);
  return {box,layout};
})();
