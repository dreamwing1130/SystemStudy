'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
(async()=>{
 const {createGameStore}=await import('../src/core/game-store.mjs');
 const storage=new Map();
 const core=['src/features/furniture/stack-rules.js','src/core/save/save-schema.js','src/gameplay/economy/ink-rules.js','src/gameplay/books/book-rules.js','src/core/save/save-scheduler.js','src/data/books.js','src/core/state-defaults.js','src/core/save/local-save.js','src/core/state.js','src/gameplay/economy/ink-runtime.js','src/ui/ink-inventory.js','src/gameplay/books/book-progress.js','src/ui/save-management.js'].map(read).join('\n');
 const source=['src/gameplay/economy/economy-view.js','src/gameplay/books/book-ui.js','src/gameplay/economy/glyph-ui.js','src/gameplay/books/notebook.js'].map(read).join('\n');
 function boot(){
  const nodes=new Map();
  const ctx=vm.createContext({console,setTimeout,clearTimeout,createGameStore,document:{getElementById:id=>null,addEventListener(){}},window:{addEventListener(){}},localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}});
  vm.runInContext(core,ctx);
  ctx.document.getElementById=id=>{if(!nodes.has(id))nodes.set(id,{addEventListener(){},dataset:{}});return nodes.get(id)};
  vm.runInContext(source+'\ninstallGameStore(createGameStore);globalThis.api={s,save,notebookState,writeNotebookEntry,mutateGame,inkGrant,inkAvailable};',ctx);
  return ctx.api;
 }
 let a=boot();a.s.spaceSigned=true;let n=a.notebookState();n.earned=99;n.draft='天地';assert.equal(a.inkGrant('ballpoint',1),true);const points=a.s.points;
 const write=()=>a.mutateGame('notebook.write',['notebook','ink','inventory','points'],a.writeNotebookEntry,{persistence:'immediate'});
 assert.equal(write().reward,1);assert.equal(a.s.points,points+1);assert.equal(a.s.inks.ballpoint,0);assert.equal(a.s.inks.universal,99);assert.equal(n.draft,'');
 a=boot();n=a.notebookState();assert.equal(n.entries[0].text,'天地');assert.equal(n.earned,100);assert.equal(a.s.points,points+1);assert.equal(a.s.inks.universal,99);
 n.draft='天'.repeat(100);const before=JSON.stringify(a.s);assert.equal(write(),null);assert.equal(JSON.stringify(a.s),before);
 n.draft='草稿';a.save();a=boot();assert.equal(a.notebookState().draft,'草稿');assert.equal(a.s.notebook.entries.length,1);
 console.log('OK notebook transaction, reward cap, ink priority, rejection and save reload');
})().catch(e=>{console.error(e);process.exitCode=1});
