// Win by two (match.winBy, 2 in player-roles): first to winScore with a lead of at least winBy, no point cap. Every basket here
// goes through the real lifecycle: a Blue release at the green center (fire) or a Red release (aiRelease) from an open spot,
// the flight lands in update(), next() scores it, then either the match ends or the dead-ball wait runs into a normal check.
const test=require('node:test'),assert=require('node:assert/strict'),path=require('path'),{load}=require('./harness.cjs');
const DIST=path.join(__dirname,'../dist/who-got-next.html');
const J=(G,js)=>JSON.parse(G.run(`JSON.stringify(${js})`));
function game(preset='player-roles'){const G=load(DIST,{preset});
  G.run(`reset('game');globalThis.WINS=0;globalThis.MENUS=0;globalThis.OVERS=0;const _m=openMenu;openMenu=(...a)=>{MENUS++;return _m(...a)};
    const _w=TEXT.msg.win;TEXT.msg.win=t=>{WINS++;return _w(t)};0`);return G;}
// One real basket worth pts (1 inside, 2 outside) by team t from score s. Returns what the lifecycle did.
function basket(G,t,pts,s){const i=t*3,y=pts===2?G.run('h.y+arc+18'):G.run('h.y+45');
  G.run(`g.wait=0;g.ready=0;g.win=false;g.passFirst=false;g.mustClear=false;g.flight=null;g.shot=null;g.windup=null;g.possession=${t};g.carry=${i};g.control=${t===0?0:0};g.clock=12;g.score=${JSON.stringify(s)};
    for(let k=0;k<6;k++){g.p[k].x=k===${i}?205:30+k*12;g.p[k].y=k===${i}?${y}:380;}0`);   // shooter alone at the top; everyone else far away
  if(t===0)G.run(`(()=>{const q=windowFor(g.p[0],'planted');g.shot={time:q.center*CFG.meterTime,cls:'planted',mv:null,drift:0,pressOff:0};simTS={t:null,scale:1};fire();})()`);
  else G.run(`g.windup={t:0,need:CFG.shotWindup,corner:false};aiRelease()`);
  const f=J(G,'{make:g.flight.make,points:g.flight.points}');assert.equal(f.make,true,'a make');assert.equal(f.points,pts,'worth '+pts);
  for(let k=0;k<240&&G.run('!!g.flight');k++)G.run(`g.p[${i}].x=205;update(1/60)`);   // the ball lands: next() scores it
  return J(G,'{score:g.score,win:g.win,wait:g.wait>0,msg:g.msg}');}
const afterWait=G=>{for(let k=0;k<600&&(G.run('g.wait>0')||G.run('g.ready>0'));k++)G.run('update(1/60)');return J(G,'{poss:g.possession,passFirst:g.passFirst,live:live(),msg:g.msg,win:g.win}');};

test('player-roles is first to 7, win by 2; baseline presets keep first to 7 (winBy 1)',()=>{
  assert.deepEqual(J(game(),'[CFG.winScore,CFG.winBy]'),[7,2]);for(const p of ['possession-rules','v0.17'])assert.equal(game(p).run('CFG.winBy'),1,p);
  const B=game('possession-rules');assert.deepEqual(basket(B,0,1,[6,6]),{score:[7,6],win:true,wait:false,msg:B.run('TEXT.msg.win(0)')},'winBy 1: 7-6 ends as before');});

test('the score table: 7-5, 8-6, 9-7 end; 7-6, 7-7, 8-7 continue (both colors, one- and two-point buckets)',()=>{
  const cases=[   // [team, points, before, after, ends]
    [0,1,[6,5],[7,5],true],[0,2,[5,5],[7,5],true],[1,1,[5,6],[5,7],true],[1,2,[5,5],[5,7],true],
    [0,1,[6,6],[7,6],false],[1,1,[6,6],[6,7],false],[1,1,[7,6],[7,7],false],[0,1,[6,7],[7,7],false],
    [0,1,[7,7],[8,7],false],[1,1,[7,7],[7,8],false],[0,2,[6,6],[8,6],true],[1,2,[6,6],[6,8],true],
    [0,1,[8,7],[9,7],true],[1,1,[7,8],[7,9],true],[0,2,[5,6],[7,6],false],[1,2,[6,5],[6,7],false]];
  for(const [t,pts,s,after,ends] of cases){const G=game(),r=basket(G,t,pts,s),tag=`${t?'Red':'Blue'} +${pts} from ${s.join('-')}`;
    assert.deepEqual(r.score,after,tag);assert.equal(r.win,ends,tag+(ends?' ends':' continues'));assert.equal(r.wait,!ends,tag+': dead-ball wait only if it goes on');
    assert.equal(G.run('WINS'),ends?1:0,tag+': win message once');if(ends)assert.equal(r.msg,G.run(`TEXT.msg.win(${t})`),tag);}});

test('no cap: 10-10 → 11-10 plays on, 12-10 ends; 12-12 → 12-14 ends for Red on a two',()=>{
  let G=game();assert.equal(basket(G,0,1,[10,10]).win,false);G=game();assert.equal(basket(G,0,1,[11,10]).win,true);
  G=game();assert.equal(basket(G,0,1,[12,12]).win,false);G=game();const r=basket(G,1,2,[12,12]);assert.deepEqual([r.score,r.win],[[12,14],true]);});

test('a non-final basket flows into a normal check: the other team\'s ball, ready, then pass first (both colors)',()=>{
  for(const t of [0,1]){const G=game();const r=basket(G,t,1,[6,6]);assert.equal(r.win,false);const c=afterWait(G);
    assert.deepEqual([c.poss,c.passFirst,c.live,c.win],[1-t,true,true,false],`${t?'Red':'Blue'} scores to 7-6: check to the other side`);}});

test('a real run from 6-6: 7-6, 7-7, 8-7, 9-7, each through the check; the end fires once and the menu opens once',()=>{
  const G=game();let s=[6,6];const seq=[[0,1],[1,1],[0,1],[0,1]],ends=[false,false,false,true];
  seq.forEach(([t,pts],k)=>{const r=basket(G,t,pts,s);s=r.score;assert.equal(r.win,ends[k],'step '+k+' '+s.join('-'));if(!ends[k])assert.equal(afterWait(G).poss,1-t);});
  assert.deepEqual(s,[9,7]);for(let k=0;k<120;k++)G.run('update(1/60)');assert.deepEqual(J(G,'g.score'),[9,7],'nothing scores after the end');
  G.run('winMenu(1);winMenu(1e9);winMenu(2e9);winMenu(3e9)');assert.equal(G.run('MENUS'),1,'menu once');assert.equal(G.run('WINS'),1,'win once');});

test('circuit: 7-6 is not a result; 8-6 records one win and one recruit offer; a Red 6-8 ends the run once',()=>{
  const G=load(DIST,{preset:'player-roles'});G.run(`CIRCUIT.start();matchupPlay.onclick();for(let i=0;i<5;i++)update(1/60);globalThis.SHOW=[];const _s=showCircuit;showCircuit=(v,p)=>{SHOW.push(v);return _s(v,p)};0`);
  let r=basket(G,0,1,[6,6]);assert.equal(r.win,false);G.run('winMenu(1);winMenu(1e9)');assert.deepEqual(J(G,'[CIRCUIT.run.wins,SHOW]'),[0,[]],'7-6: no result');
  afterWait(G);r=basket(G,0,1,[7,6]);assert.deepEqual([r.score,r.win],[[8,6],true]);G.run('winMenu(1);winMenu(1e9);winMenu(2e9)');
  assert.deepEqual(J(G,'[CIRCUIT.run.wins,SHOW,CIRCUIT.run.last.s0,CIRCUIT.run.last.s1]'),[1,['offer'],8,6],'one win, one offer');assert.equal(G.run('circuitAfterGame()'),false,'counted once');
  G.run('CIRCUIT.keep();matchupPlay.onclick();for(let i=0;i<5;i++)update(1/60);SHOW.length=0');
  r=basket(G,1,2,[6,6]);assert.deepEqual([r.score,r.win],[[6,8],true]);G.run('winMenu(1);winMenu(1e9);winMenu(2e9)');
  assert.deepEqual(J(G,'[CIRCUIT.run.over,CIRCUIT.run.wins,SHOW]'),['lost',1,['lost']],'Red wins 8-6 by two: the run ends once');});

test('Blue still starts every matchup with the ball (quick play and each circuit game); drills are untouched',()=>{
  const G=game();assert.equal(G.run('g.possession'),0);G.run("reset('game')");assert.deepEqual(J(G,'[g.possession,g.score]'),[0,[0,0]]);
  const C=load(DIST,{preset:'player-roles'});C.run('CIRCUIT.start();matchupPlay.onclick()');assert.equal(C.run('g.possession'),0);
  const D=game();D.run("reset('drill');g.wait=0;g.ready=0;g.possession=1;g.drill.buckets=6;next('x',2)");assert.deepEqual(J(D,'[g.win,g.drill.buckets,g.score]'),[false,7,[0,0]]);});
