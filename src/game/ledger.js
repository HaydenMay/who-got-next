'use strict';
// ============================================================================================
// MATCH LEDGER: evidence for the Circuit Locker feats (src/config/locker.js). Read-only bookkeeping: nothing in gameplay reads it.
// Fed only by authoritative sim events, on the sim clock (update dt), never by animation:
//   pass thrown (pass), pass caught (caught), pass intercepted (stolen), shot released (release), shot landed (land),
//   rebound / loose ball secured (board).
// One ledger per match, created by fresh(); a new match starts a new one, so a stale flight or a late event from the
// previous match can never reach it (every shot carries this ledger's id and a sequence number).
//
// Extra Pass (qualifying make), exactly:
//   - a chain counts completed Blue-to-Blue passes inside ONE live possession. A possession is g.turn: any live change
//     (steal, rebound, loose ball) and any dead ball (make, violation) starts a new one, so the chain resets there;
//   - the mandatory pass after a check (g.passFirst when the pass is thrown) never counts; an intercepted pass is not completed;
//   - every Blue shot release ends the chain. A live offensive rebound is a new possession (g.turn), so passes before a miss
//     never carry over to the putback or the next shot;
//   - a release qualifies when the chain holds >= 2 counted passes, the shooter caught the last of them, and he released
//     within extraPassWindow gameplay seconds of that catch;
//   - it is decided at release and credited only when that same shot lands as a make (delayed make). Misses credit nothing.
// ============================================================================================
const LEDGER={extraPassWindow:3,minPasses:2};
let ledgerSerial=0,LED=null;
// Per-flight bookkeeping lives here, never on the flight object (game state and its snapshots stay exactly as before).
const ledgerTag=new WeakMap();   // LED: the current match's ledger (kept off g so game-state snapshots are unchanged)
function matchLedger(){
  const id=++ledgerSerial;
  const L={id,t:0,seq:0,pts:[0,0,0],outsideTries:0,lostLive:0,redOreb:0,extra:0,shots:0,
    chain:{turn:-1,n:0,by:-1,at:0}};
  const chainFor=()=>{if(L.chain.turn!==g.turn)L.chain={turn:g.turn,n:0,by:-1,at:0};return L.chain;};
  L.tick=dt=>{L.t+=dt;};
  L.pass=f=>{if(f)ledgerTag.set(f,{led:id,mandatory:!!g.passFirst});};
  // A Blue pass reached its receiver (the catch branch of update).
  L.caught=f=>{const t=f&&ledgerTag.get(f);if(g.possession!==0||!t||t.led!==id)return;const c=chainFor();if(!t.mandatory)c.n++;c.by=f.to;c.at=L.t;};
  // A pass was intercepted: if Blue threw it, Blue lost the ball live.
  L.stolen=throwing=>{if(throwing===0)L.lostLive++;};
  L.release=(f,by)=>{if(!f)return;const t={led:id,sid:++L.seq,by,team:g.possession,xp:false};ledgerTag.set(f,t);
    if(g.possession!==0)return;L.shots++;if(f.points===CFG.pointsOutside)L.outsideTries++;
    const c=chainFor();t.xp=c.n>=LEDGER.minPasses&&c.by===by&&L.t-c.at<=LEDGER.extraPassWindow+1e-9;
    L.chain={turn:g.turn,n:0,by:-1,at:0};};   // the release ends this chain
  L.land=f=>{const t=f&&ledgerTag.get(f);if(!t||t.led!==id||!f.make||t.team!==0)return;L.pts[t.by]+=f.points;if(t.xp)L.extra++;};
  // A miss was secured. was = the shooting side (possession before the flip).
  L.board=(f,was)=>{if(f&&was===1&&f.team===1)L.redOreb++;};
  L.evidence=()=>({pts:L.pts.slice(),outsideTries:L.outsideTries,lostLive:L.lostLive,redOreb:L.redOreb,extra:L.extra,shots:L.shots});
  return L;
}
