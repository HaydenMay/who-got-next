const test=require('node:test'),assert=require('node:assert/strict'),path=require('path'),{load}=require('./harness.cjs');
const file=path.join(__dirname,'../dist/who-got-next.html');
test('identifier uses authored display name or jersey and follows only the human carrier',()=>{const G=load(file,{preset:'possession-rules'}),el=()=>G.el['#carrierId'];
 G.run("reset('game');renderCarrierId()");assert.equal(el().hidden,true,'during check');G.run('update(.5);update(.6);renderCarrierId()');assert.equal(el().hidden,false);assert.equal(el().textContent,'#5');assert.equal(parseFloat(el().style.left),G.run('g.p[g.control].x'),'centered under player');assert.ok(parseFloat(el().style.top)>G.run('g.p[g.control].y+LAYOUT.player.ringDy'),'below control marker');
 G.run("matchupRoster[0].displayName='  May  ';renderCarrierId()");assert.equal(el().textContent,'May');G.run("matchupRoster[0].displayName='   ';renderCarrierId()");assert.equal(el().textContent,'#5');
 G.run('pick(1);pick(1);renderCarrierId()');assert.equal(el().hidden,true,'pass in flight');for(let t=0;t<2&&G.run('!!g.flight');t+=1/60)G.run('update(1/60)');assert.equal(G.run('g.carry'),1);G.run('renderCarrierId()');assert.equal(el().textContent,'#3');assert.equal(el().hidden,false,'after catch');
 for(const setup of ['g.flight={kind:"reb",loose:true}','g.possession=1;g.flight=null','g.possession=0;g.carry=0;g.control=1','g.carry=1;g.win=true','g.win=false;g.active=false']){G.run(setup+';renderCarrierId()');assert.equal(el().hidden,true,setup);}
});
