const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),{load}=require('./harness.cjs');
test('Rec board: mystery boss flyer and local flyers with accessible visual states; the boss stage after qualification',()=>{
  const G=load(path.join(__dirname,'../dist/who-got-next.html'),{preset:'player-roles',storage:{'wgn-progress':'{"v":1,"unlocked":["rec"]}'}});
  G.run(`
    function recordRec(el){el.nodes=[];el.attrs={};let content='';Object.defineProperty(el,'textContent',{get(){return content+el.nodes.map(n=>n.textContent).join(' ')},set(v){content=v;el.nodes.length=0}});
      el.appendChild=x=>el.nodes.push(x);el.setAttribute=(k,v)=>el.attrs[k]=v;return el;}
    const oldCreateRec=document.createElement;document.createElement=(...args)=>recordRec(oldCreateRec(...args));
    recordRec(circuitBody);function recNodes(el=circuitBody){return el.nodes.flatMap(n=>[n,...recNodes(n)])}
    showScout('rec');
  `);
  assert.equal(G.run('circuitView'),'rec-pick','no separate intro');
  assert.doesNotMatch(G.run('circuitBody.textContent'),/Rebounding|Calling the shots|CIRCUIT RUN|Board Room/);
  const boss="recNodes().find(n=>n.attrs['data-challenge']==='boss')", local="recNodes().find(n=>n.attrs['data-challenge']==='0')";
  assert.equal(G.run(boss+'.disabled'),true);
  assert.match(G.run(boss+".attrs['aria-label']"),/locked/i);
  assert.doesNotMatch(G.run('circuitBody.textContent'),/Local game|#8 Slash/i);
  assert.equal(G.run(local+'.disabled'),false);
  G.run("CIRCUIT.run.cleared=[0];showCircuit('rec-pick')");
  assert.equal(G.run(local+'.disabled'),true);
  assert.match(G.run(local+".attrs['aria-label']"),/beaten/i);
  G.run("CIRCUIT.run.cleared=[0,1];showCircuit('rec-pick')");
  assert.equal(G.run(boss+'.disabled'),false);
  assert.equal(G.run("recNodes().filter(n=>(' '+(n.className||'')+' ').includes(' rec-stage ')).length"),1);
  assert.equal(G.run(boss+'.textContent'),'Play boss game');
  assert.match(G.run('circuitBody.textContent'),/Boss unlocked/);
  assert.equal(G.run('Boolean('+local+')'),false);
  assert.equal(G.run("recNodes().find(n=>n.attrs['data-challenge']==='2').disabled"),false);
});
