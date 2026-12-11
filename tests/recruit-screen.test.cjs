const test=require('node:test'), assert=require('node:assert/strict'), path=require('node:path');
const {load}=require('./harness.cjs');
const game=()=>{
  const G=load(path.join(__dirname,'../dist/who-got-next.html'),{preset:'player-roles'});
  G.run(`
    const installNode=(el,tag)=>{el.tag=tag;el.children=[];el.attrs={};el.dataset={};
      let content='';Object.defineProperty(el,'textContent',{get(){return content+el.children.map(x=>x.textContent).join('')},set(v){content=v??'';el.children.length=0;}});
      el.appendChild=x=>el.children.push(x);el.setAttribute=(k,v)=>el.attrs[k]=v;el.focus=()=>{document.activeElement=el};return el;};
    const createNode=document.createElement;document.createElement=tag=>installNode(createNode(),tag);
    installNode(circuitBody,'main');
    circuitBody.querySelector=s=>allRecruitNodes().find(x=>s==='#recruitNobody'?x.id==='recruitNobody':x.dataset.selection===s.split('"')[1]);
    function finishRecruitGame(win=true){matchupPlay.onclick();g.possession=win?0:1;g.score=win?[6,4]:[4,6];next('fixture',1);winMenu(1);winMenu(1e9)}
    function allRecruitNodes(root=circuitBody){return root.children.flatMap(x=>[x,...allRecruitNodes(x)])}
    function recruitButton(s){return allRecruitNodes().find(x=>x.tag==='button'&&(s.startsWith('#')?(x.children[0]?.textContent===s||x.children[0]?.textContent.startsWith(s+' ')):x.textContent.startsWith(s)))}
    function activate(s){const el=recruitButton(s);if(!el.disabled)el.onclick();}
    CIRCUIT.start();finishRecruitGame();
  `);
  return G;
};
test('offer compares six players at once and only recruits when both are selected',()=>{
  const G=game();
  assert.equal(G.run("allRecruitNodes().filter(x=>x.className==='recruit-card').length"),6);
  assert.equal(G.run("allRecruitNodes().find(x=>x.tag==='button'&&x.textContent==='Recruit').disabled"),true);
  G.run("activate('#5');");
  assert.equal(G.run("allRecruitNodes().find(x=>x.tag==='button'&&x.textContent==='Recruit').disabled"),true);
  G.run("activate('#22');");
  assert.equal(G.run("recruitButton('#5').attrs['aria-pressed']"),'true');
  assert.match(G.run("recruitButton('#5').textContent"),/60.*\+10.*55.*-5.*50.*\+34/);
  assert.equal(G.run("document.activeElement===recruitButton('#22')"),true);
  G.run("const commit=recruitButton('Recruit');commit.onclick();commit.onclick();");
  assert.equal(G.run("CIRCUIT.run.team[0].jersey"),22);
  assert.equal(G.run("CIRCUIT.run.game"),1);
});
test('Recruit Nobody warns, restores selections on No, then keeps the roster once on Yes',()=>{
  const G=game();
  G.run("activate('#22');activate('#3');activate('Recruit Nobody');");
  assert.match(G.run("circuitBody.textContent"),/won't get another chance/);
  assert.equal(G.run("(recruitButton('Yes').className||'')"),'');
  assert.equal(G.run("recruitButton('No').className"),'secondary');
  G.run("activate('No');");
  for(const name of ['#22','#3'])assert.equal(G.run(`recruitButton('${name}').attrs['aria-pressed']`),'true');
  G.run("activate('Recruit Nobody');const keep=recruitButton('Yes');keep.onclick();keep.onclick();");
  assert.equal(G.run("CIRCUIT.run.game"),1);
  assert.equal(G.run("CIRCUIT.run.team[1].jersey"),3);
});
test('missing ratings show as unknown rather than a fabricated delta',()=>{
  const G=game();G.run("CIRCUIT.run.team[0].ratings.three=null;activate('#22')");
  assert.match(G.run("recruitButton('#5').textContent"),/Shooting.*—/);
  assert.doesNotMatch(G.run("recruitButton('#5').textContent"),/\+70/);
});
test('a loss and a circuit clear never present a recruit offer',()=>{
  const loss=game();loss.run("activate('Recruit Nobody');activate('Yes');finishRecruitGame(false)");
  assert.equal(loss.run("circuitView"),'lost');
  assert.equal(loss.run("recruitButton('Recruit Nobody')===undefined"),true);
  const win=game();win.run("activate('Recruit Nobody');activate('Yes');finishRecruitGame();activate('Recruit Nobody');activate('Yes');finishRecruitGame()");
  assert.equal(win.run("circuitView"),'cleared');
  assert.equal(win.run("recruitButton('Recruit Nobody')===undefined"),true);
});
