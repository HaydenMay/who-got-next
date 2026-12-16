"""Make a private standalone fixture. Run after building player-roles with --playtest.
Usage: python3 tools/art/hair_review.py /path/to/three.min.js /tmp/Hair-Review.html
"""
import base64
from pathlib import Path
import sys

here=Path(__file__).resolve().parent
src=(here.parents[1]/'dist/who-got-next-player-roles.html').read_text()
data="""(()=>{
  const look=i=>({hair:9+i,look:i%3===2?'blond':'brown',hasHeadband:true,hasRightArmband:i===0||i===1,hasLeftArmband:i===0||i===3});
  const blue=[0,1,2].map(look),red=[3,4,5].map(look);
  const dress=(players,looks)=>players.forEach((ro,i)=>Object.assign(ro,looks[i]));
  window.WGN_OVERRIDES={roster:{...blue.concat(red)}};
  for(const league of [WGN.circuit,WGN.circuit.rec,WGN.circuit.underpass]){
    for(const team of league.opponents)dress(team.players,red);
    if(league.boss)dress(league.boss.players,red);
  }
})();
"""
boot="""<script>
// Isolate all progress and unlock the inspection venues only in this file.
(()=>{
  const store=new Map([['wgn-progress','{"v":1,"unlocked":["rec"]}'],['wgn-underpass-v1','1'],['wgn-howto-seen','1']]);
  Object.defineProperty(window,'localStorage',{value:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k),clear:()=>store.clear()}});
  const url=new URL(location.href);
  url.searchParams.set('body','hybrid');
  history.replaceState(null,'',url);
})();
</script>"""
needle='WGN.config=(()=>{try{return WGN.resolveConfig('
three=base64.b64encode(Path(sys.argv[1]).read_bytes()).decode()
controls=(here/'hair_review.js').read_text()
# Only this fixture repaints every portrait after every single tap. Reuse
# one offscreen renderer to avoid evicting the main WebGL context.
for a,b in [(needle,data+needle),
            ('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js','data:application/javascript;base64,'+three),
            ('</title>',' · Hair review</title>'+boot),
            ('</html>','<script>'+controls+'</script></html>'),
            ('  function renderPortraits(entries){','  let portraitRenderer;\n  function renderPortraits(entries){'),
            ('    let portraitRenderer;',''),('portraitRenderer=new T.WebGLRenderer','portraitRenderer??=new T.WebGLRenderer'),
            ('finally{if(portraitRenderer)portraitRenderer.dispose();}','')]:
    if src.count(a)!=1:
        raise ValueError('Review build changed near '+a)
    src=src.replace(a,b)
Path(sys.argv[2]).write_text(src)
