'use strict';
// ============================================================================================
// Resolves the active preset over the defaults, validates everything, and exposes the globals the game reads:
//   CFG     flat gameplay tuning (CFG.shotWinDeep, CFG.stickMaxSpeed, ...): the groups in tuning.js merged
//   COLORS  LAYOUT  COURT  VIS  ROSTER   the data files, with any preset overrides applied
// Preset name: global WGN_PRESET (tests) > ?preset= in the URL > WGN.ACTIVE. Extra overrides: global WGN_OVERRIDES.
// A bad preset throws one error listing every problem, e.g.
//   Who Got Next config "mine" is invalid:
//    - shooting.shotWinDeep = 0.5: must be 0.005..0.31 meter½
//    - need shotWinNear >= shotWinMid >= shotWinDeep >= shotWinMin
// ============================================================================================
WGN.resolveConfig=function(name,extra,appearanceStart){
  const errs=[],clone=v=>v===undefined?v:JSON.parse(JSON.stringify(v)),isObj=v=>v&&typeof v==='object'&&!Array.isArray(v);
  if(!Object.prototype.hasOwnProperty.call(WGN.presets,name))throw new Error('Who Got Next: unknown preset "'+name+'". Known: '+Object.keys(WGN.presets).join(', '));
  const groups=WGN.tuning,flat={},owner={};
  for(const gname in groups)for(const k in groups[gname]){if(k in flat)errs.push('tuning key "'+k+'" is defined in both '+owner[k]+' and '+gname);flat[k]=clone(groups[gname][k].v);owner[k]=gname;}
  const data={colors:clone(WGN.colors),layout:clone(WGN.layout),court:clone(WGN.court),visuals:clone(WGN.visuals),roster:clone(appearanceStart==null?WGN.roster:WGN.generateRoster(appearanceStart))};
  const merge=(base,over,path)=>{for(const k in over){const p=path+'.'+k,b=base[k],o=over[k];
    if(!(k in base)){errs.push(p+': unknown name');continue;}
    if(Array.isArray(b)){if(!Array.isArray(o)){errs.push(p+': must be a list');continue;}base[k]=clone(o);}
    else if(isObj(b)){if(!isObj(o)){errs.push(p+': must be an object');continue;}merge(b,o,p);}
    else if(b===null){base[k]=clone(o);}                       // open slot (roster ratings): validated below
    else if(typeof o!==typeof b||(typeof o==='number'&&!Number.isFinite(o))){errs.push(p+' = '+JSON.stringify(o)+': must be a '+typeof b);}
    else base[k]=o;}};
  for(const [label,layer] of [['preset "'+name+'"',WGN.presets[name]],['overrides',extra]]){if(layer==null)continue;
    if(!isObj(layer)){errs.push(label+' must be an object');continue;}
    for(const sec in layer){const o=layer[sec];
      if(sec in groups){if(!isObj(o)){errs.push(sec+': must be an object');continue;}
        for(const k in o){if(!(k in groups[sec])){errs.push(sec+'.'+k+': unknown tuning name'+(k in owner?' (it lives in '+owner[k]+')':''));continue;}flat[k]=clone(o[k]);}}
      else if(sec==='roster'){if(!isObj(o)){errs.push('roster: override as {index: {...}}, e.g. {3:{jersey:9}}');continue;}
        // A ?body=v2&looks=N demo roster keeps its generated appearance over the preset's looks (explicit overrides still win).
        const demo=appearanceStart!=null&&layer===WGN.presets[name];
        for(const i in o){
          const player=data.roster[i];
          if(!player){errs.push('roster.'+i+': no such player (0-5)');continue;}
          if(!isObj(o[i])){errs.push('roster.'+i+': must be an object');continue;}
          const oi=demo?Object.fromEntries(Object.entries(o[i]).filter(([k])=>!['hair','skin','look'].includes(k))):o[i];
          if('look' in oi&&!('look' in player))player.look=null;
          // Admit only explicit boolean accessory overrides. Keep unstyled rosters unchanged.
          for(const flag of ['hasHeadband','hasRightArmband','hasLeftArmband']){
            if(flag in oi&&!(flag in player))player[flag]=false;
          }
          merge(player,oi,'roster.'+i);}}
      else if(sec in data){if(!isObj(o)){errs.push(sec+': must be an object');continue;}merge(data[sec],o,sec);}
      else errs.push(label+': unknown section "'+sec+'" (use '+Object.keys(groups).concat(Object.keys(data)).join(', ')+')');}}
  // per-value checks
  for(const k in flat){const s=groups[owner[k]][k],v=flat[k],p=owner[k]+'.'+k;
    if(s.check){const m=s.check(v);if(m)errs.push(p+' = '+JSON.stringify(v)+': '+m);}
    else if(typeof v!=='number'||!Number.isFinite(v))errs.push(p+' = '+JSON.stringify(v)+': must be a number ('+s.unit+')');
    else if(v<s.min||v>s.max)errs.push(p+' = '+v+': must be '+s.min+'..'+s.max+' '+s.unit);}
  const K=data.court,B=K.bounds;
  if(!(B.minX<B.maxX&&B.minY<B.maxY&&B.minX>=0&&B.maxX<=K.W&&B.minY>=0&&B.maxY<=K.H))errs.push('court.bounds must be inside the court with min < max');
  if(K.spots.length!==3||K.spots.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))errs.push('court.spots must be 3 {x, y} points');
  if(!(K.arc>0&&K.arc<Math.max(K.W,K.H)))errs.push('court.arc must be > 0 and fit the court');
  // roster
  const R=data.roster,skins=data.colors.scene.skin;
  if(R.length!==6)errs.push('roster must have exactly 6 players (3 Blue, 3 Red)');
  R.forEach((p,i)=>{const q='roster.'+i;
    if(!(Number.isInteger(p.jersey)&&p.jersey>=0&&p.jersey<=99))errs.push(q+'.jersey must be a whole number 0..99');
    if(!Number.isInteger(p.hair)||!WGN.hairStyles[p.hair])errs.push(q+'.hair must index WGN.hairStyles');
    if('look' in p&&!['brown','blond','bald'].includes(p.look))errs.push(q+'.look must be brown, blond or bald');
    // New hair explicitly selected for a historically bald slot needs a color.
    if(p.hair>=2&&p.look===undefined&&i%3===2)p.look='brown';
    if(!(Number.isInteger(p.skin)&&p.skin>=0&&p.skin<skins.length))errs.push(q+'.skin must index colors.scene.skin (0..'+(skins.length-1)+')');
    if(p.role!==undefined&&!WGN.roles.includes(p.role))errs.push(q+'.role must be one of '+WGN.roles.map(String).join(', '));
    if(p.ratings!==null){if(!isObj(p.ratings))errs.push(q+'.ratings must be null or {'+WGN.ratingKeys.join(', ')+'}');
      else for(const k in p.ratings){if(!WGN.ratingKeys.includes(k))errs.push(q+'.ratings.'+k+': unknown rating (allowed: '+WGN.ratingKeys.join(', ')+')');
        else if(!(Number.isFinite(p.ratings[k])&&p.ratings[k]>=0&&p.ratings[k]<=100))errs.push(q+'.ratings.'+k+' must be 0..100');}}});
  // colors: every leaf a non-empty string
  const leaf=(o,p)=>{for(const k in o){const v=o[k];if(Array.isArray(v)||isObj(v))leaf(v,p+'.'+k);else if(typeof v!=='string'||!v.trim())errs.push(p+'.'+k+' must be a CSS color string');}};leaf(data.colors,'colors');
  if(!errs.length)for(const [msg,ok] of WGN.tuningRules)if(!ok(flat,K))errs.push(msg);
  if(errs.length)throw new Error('Who Got Next config "'+name+'" is invalid:\n - '+errs.join('\n - '));
  return {CFG:Object.freeze(flat),COLORS:data.colors,LAYOUT:data.layout,COURT:data.court,VIS:data.visuals,ROSTER:data.roster,preset:name};
};
WGN.presetName=()=>{if(typeof WGN_PRESET==='string'&&WGN_PRESET)return WGN_PRESET;
  try{const q=typeof location!=='undefined'&&location.search&&location.search.match(/[?&]preset=([^&]+)/);if(q)return decodeURIComponent(q[1]);}catch(_){}return WGN.ACTIVE;};
// Only an explicit v2 request generates a new roster. Leave authored rosters
// and persistent device progress alone. Individual overrides still win.
WGN.appearanceStart=function(search){
  if(!search||typeof URLSearchParams==='undefined')return;
  const q=new URLSearchParams(search),value=q.get('looks');
  if(q.get('body')==='v2'&&/^[0-9]+$/.test(value)&&Number.isSafeInteger(Number(value)))return Number(value);
};
WGN.config=(()=>{try{return WGN.resolveConfig(WGN.presetName(),typeof WGN_OVERRIDES==='object'?WGN_OVERRIDES:null,
    WGN.appearanceStart(typeof location==='undefined'?'':location.search));}
  catch(e){try{const d=document.createElement('pre');d.textContent=e.message;d.style.cssText='position:fixed;inset:0;z-index:99;margin:0;padding:16px;background:#2a0f14;color:#ffd7d7;font:13px/1.4 monospace;white-space:pre-wrap';document.body.appendChild(d);}catch(_){}throw e;}})();
const {CFG,COLORS,LAYOUT,COURT,VIS,ROSTER}=WGN.config;
