// Zero-dependency build: inlines index.html's stylesheet and scripts into ONE standalone HTML file (for phones / sharing).
//   node tools/build.mjs                      -> dist/who-got-next.html (active preset, see src/config/presets.js)
//   node tools/build.mjs --preset tight-deep  -> dist/who-got-next-tight-deep.html (that preset baked in)
//   node tools/build.mjs --preset player-roles --playtest -> Pages build with stick-aim controls and the Circuit draft enabled
// Every preset is validated first; the build fails with the full error list if any is invalid.
import fs from 'node:fs';import path from 'node:path';import {ROOT,loadConfig} from './config-node.mjs';
const arg=process.argv.indexOf('--preset'),preset=arg>0?process.argv[arg+1]:null;
const WGN=loadConfig();let bad=0;
for(const name of Object.keys(WGN.presets)){try{WGN.resolveConfig(name,null);}catch(e){bad++;console.error(e.message);}}
if(bad){console.error(`build failed: ${bad} invalid preset(s)`);process.exit(1);}
if(preset&&!(preset in WGN.presets)){console.error(`unknown preset "${preset}". Known: ${Object.keys(WGN.presets).join(', ')}`);process.exit(1);}
const cfg=WGN.resolveConfig(preset||WGN.ACTIVE,null);
let html=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');
const read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
html=html.replace('<script src="src/ui/early-home.js"></script>','<script data-home-early>\n'+read('src/ui/early-home.js')+'</script>');
html=html.replace('src="assets/wordmark.webp"', 'src="data:image/webp;base64,'+fs.readFileSync(path.join(ROOT,'assets','wordmark.webp')).toString('base64')+'"');
html=html.replace(/<link rel=stylesheet href="([^"]+)">/,(_,f)=>'<style>\n'+read(f).replace(/url\('\.\.\/assets\/(home-court|circuit-map)\.webp'\)/g,(_m,name)=>"url('data:image/webp;base64,"+fs.readFileSync(path.join(ROOT,'assets',name+'.webp')).toString('base64')+"')")+'</style>');
const block=(name,prefix='')=>{html=html.replace(new RegExp(`<!-- build:${name}[\\s\\S]*?-->([\\s\\S]*?)<!-- /build:${name} -->`),(_,body)=>{
  const files=[...body.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>m[1]);
  return '<script>\n'+prefix+files.map(f=>`// ---- ${f} ----\n`+read(f).replace(/<\/script/gi,'<\\/script')).join('\n')+'</script>';});};
const playtest=process.argv.includes('--playtest');
block('game',(preset?`var WGN_PRESET=${JSON.stringify(preset)};\n`:'')+(playtest?'var WGN_PROCEDURAL=true;\n':''));block('gfx');
if(playtest){
  const passDefault='const passReviewDefault=null;';
  if(html.split(passDefault).length!==2)throw new Error('Expected one pass-mode default in the playtest build');
  html=html.replace(passDefault,"const passReviewDefault='aim';");
}
html=html.replace(/<!--[\s\S]*?-->\n?/g,'').replace('<title>Who Got Next</title>',`<title>Who Got Next v${cfg.CFG.version}</title>`);
fs.mkdirSync(path.join(ROOT,'dist'),{recursive:true});const out=path.join(ROOT,'dist',preset?`who-got-next-${preset}.html`:'who-got-next.html');
fs.writeFileSync(out,html);console.log(`built ${path.relative(ROOT,out)} (${(html.length/1024).toFixed(1)} KB, preset ${cfg.preset})`);
