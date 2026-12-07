// Loads src/config/*.js (the same files the game uses) into a Node vm context, so tools and tests
// validate and read config through the game's own resolveConfig.
import fs from 'node:fs';import vm from 'node:vm';import path from 'node:path';import {fileURLToPath} from 'node:url';
export const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export const CONFIG_FILES=['namespace','court','tuning','colors','layout','roster','visuals','presets'].map(f=>`src/config/${f}.js`);
export function loadConfig(){const ctx=vm.createContext({});for(const f of CONFIG_FILES)vm.runInContext(fs.readFileSync(path.join(ROOT,f),'utf8'),ctx,{filename:f});
  vm.runInContext(fs.readFileSync(path.join(ROOT,'src/config/resolve.js'),'utf8').split('WGN.config=')[0],ctx,{filename:'src/config/resolve.js'});return vm.runInContext('WGN',ctx);}
