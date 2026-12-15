const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),{load}=require('./harness.cjs');
const file=path.join(__dirname,'../dist/who-got-next.html');
const legacy='{"v":1,"unlocked":["rec"]}',key='wgn-underpass-v1';
const game=storage=>load(file,{preset:'player-roles',storage});
function finish(G,id,won=true){
  assert.equal(G.run('CIRCUIT.choose('+JSON.stringify(id)+')'),true);
  G.run(`matchupPlay.onclick();for(let i=0;i<5;i++)update(1/60);
    g.possession=${won?0:1};g.score=${won?'[6,4]':'[5,6]'};next('fixture',1);winMenu(1);winMenu(1e9)`);
  assert.equal(G.run('CIRCUIT.gameOver([7,0])'),false);
}
function qualify(G){
  finish(G,2);
  assert.equal(G.run('CIRCUIT.choose(1)'),false);
  assert.equal(G.run('CIRCUIT.swap(0,0)'),true);
  assert.equal(G.run('CIRCUIT.choose(2)'),false);
  assert.equal(G.run("CIRCUIT.choose('boss')"),false);
  finish(G,1);
  assert.equal(G.run('CIRCUIT.keep()&&CIRCUIT.recState().boss.available'),true);
}
test('Rec boss alone opens The Underpass and leaves the old reader’s entire record intact',()=>{
  const store={'wgn-progress':legacy},G=game(store);
  assert.equal(G.run("CIRCUIT.start('underpass')"),false);
  G.run("CIRCUIT.start('rec')");qualify(G);assert.equal(store[key],undefined);
  finish(G,'boss',false);assert.equal(store[key],undefined);
  G.run("CIRCUIT.start('rec')");qualify(G);finish(G,'boss');
  assert.equal(store[key],'1');assert.equal(store['wgn-progress'],legacy);
  const N=game(store),starter=N.run('JSON.stringify(ROSTER)');
  assert.equal(N.run("CIRCUIT.start('underpass')"),true);
  assert.equal(N.run("CIRCUIT.choose('boss')"),false);qualify(N);finish(N,'boss',false);
  assert.equal(N.run("CIRCUIT.run.over==='lost'&&!CIRCUIT.run.offer&&!CIRCUIT.recState().qualified"),true);
  assert.equal(N.run("CIRCUIT.start('underpass')&&!CIRCUIT.recState().qualified"),true);
  assert.equal(N.run('JSON.stringify(CIRCUIT.run.team)'),JSON.stringify(JSON.parse(starter).slice(0,3)));
  qualify(N);finish(N,'boss');
  assert.equal(N.run("CIRCUIT.run.last.opp==='Deadbolt'&&CIRCUIT.run.over==='cleared'&&!CIRCUIT.canSwap()&&!CIRCUIT.choose('boss')"),true);
  N.run('CIRCUIT.quit()');assert.equal(N.run('JSON.stringify(ROSTER)'),starter);
  assert.equal(store['wgn-progress'],legacy);assert.equal(store[key],'1');
});
test('blocked writes keep only the current session open and leave Rec untouched',()=>{
  const store={'wgn-progress':legacy,__failWrites:true},G=game(store);
  G.run("CIRCUIT.start('rec')");qualify(G);finish(G,'boss');
  assert.match(G.run('circuitUnlockNote()'),/Underpass.*could not be saved/);
  assert.equal(G.run("CIRCUIT.start('underpass')"),true);
  assert.equal(game(store).run("PROGRESS.unlocked('rec')&&!PROGRESS.unlocked('underpass')"),true);
  for(const invalid of [{[key]:'1'},{'wgn-progress':'bad',[key]:'1'},{'wgn-progress':legacy,[key]:'yes'}]){
    assert.equal(game(invalid).run("CIRCUIT.start('underpass')"),false);
  }
});
test('all four trios use distinct players and real bounded defensive plan weights',()=>{
  const G=game({'wgn-progress':legacy,[key]:'1'});
  const data=JSON.parse(G.run('JSON.stringify([WGN.circuit.underpass,CFG.recLeanMin,CFG.recLeanMax])'));
  const [u,min,max]=data,teams=[...u.opponents,u.boss];
  assert.equal(teams.length,4);assert.equal(new Set(teams.flatMap(t=>t.players.map(p=>p.name))).size,12);
  for(const team of teams){
    assert.ok(team.players.reduce((n,p)=>n+p.ratings.defense,0)>=3*78);
    for(const group of Object.values(team.tendency))for(const v of Object.values(group))assert.ok(v>=min&&v<=max);
  }
  for(let i=0;i<3;i++){
    G.run("CIRCUIT.start('underpass');CIRCUIT.choose("+i+");matchupPlay.onclick()");
    assert.deepEqual(JSON.parse(G.run('JSON.stringify(circuitTendency())')),teams[i].tendency);
    assert.equal(G.run('matchupData.teams[1].name'),teams[i].name);
    G.run('CIRCUIT.quit()'); // Each preview matchup starts from a clean checkpoint now that attempts persist.
  }
});

test('a local loss clears only this attempt and the next visit starts with the original trio',()=>{
  const store={'wgn-progress':legacy,[key]:'1'},G=game(store);
  const original=G.run('JSON.stringify(ROSTER.slice(0,3))');
  G.run("CIRCUIT.start('underpass')");finish(G,1);G.run('CIRCUIT.swap(2,1)');
  assert.notEqual(G.run('JSON.stringify(CIRCUIT.run.team)'),original);
  finish(G,0,false);
  assert.equal(G.run('CIRCUIT.run.cleared.length'),0);
  assert.equal(G.run('JSON.stringify(CIRCUIT.run.team)'),original);
  assert.equal(G.run("CIRCUIT.choose('boss')"),false);
  const next=game(store);
  assert.equal(next.run("!CIRCUIT.run.active&&CIRCUIT.start('underpass')"),true);
  assert.equal(next.run('JSON.stringify(CIRCUIT.run.team)'),original);
  assert.equal(store['wgn-progress'],legacy);assert.equal(store[key],'1');
});
