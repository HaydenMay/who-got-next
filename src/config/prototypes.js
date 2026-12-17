'use strict';
// ============================================================================================
// OPT-IN PROTOTYPES (iPhone playtest, 2026-12-16). Each is off unless its URL flag is present; both may be on together.
// Flags: ?pumpfake=1 and ?overlay=1, or the hash #pumpfake / #overlay / #pumpfake-overlay (hosts that drop query strings).
//   ?pumpfake=1  A very short Shoot tap is a pump fake instead of an accidental airball. Hold and release still shoots.
//                After a fake the ball handler has picked up his dribble: he can pass, shoot or pivot (turn in place), but cannot
//                move again until a fresh catch or possession. A fake makes no shot, no flight and no match-ledger/feat event.
//                Defense AI is untouched.
//   ?overlay=1   Full-height court: the 3D court fills the browser's available viewport (Safari's bars are left alone) with the
//                movement zone bottom-left and pass/shoot bottom-right overlaid on it. Same camera; score, clock and pause stay visible.
// ============================================================================================
WGN.prototypes=(()=>{
  // ?pumpfake=1 / ?overlay=1, or a plain hash for hosts that drop query strings: #pumpfake, #overlay, #pumpfake-overlay.
  let q=null,hash='';try{q=typeof URLSearchParams!=='undefined'&&typeof location!=='undefined'?new URLSearchParams(location.search||''):null;hash=typeof location!=='undefined'&&location.hash||'';}catch(_){q=null;}
  const tags=hash.replace(/^#/,'').split('-');
  const on=k=>!!q&&q.get(k)==='1'||tags.includes(k);
  return {pumpFake:on('pumpfake'),overlay:on('overlay'),
    pumpFakeMs:160};   // a Shoot press released sooner than this is a pump fake (an early release under the shipped meter is an airball)
})();
const PROTO=WGN.prototypes;
