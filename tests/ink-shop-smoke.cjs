/* No external packages needed: run with node tests/ink-shop-smoke.cjs */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
(async()=>{
const {createGameStore}=await import('../src/core/game-store.mjs');
const {createSceneManager}=await import('../src/world/scene/scene-manager.mjs');
const {sceneDefinitions}=await import('../src/data/scene-definitions.mjs');
const {cameraFrame}=await import('../src/engine/camera.mjs');
const {createRenderer}=await import('../src/engine/renderer.mjs');
const stateSrc=read('src/features/furniture/stack-rules.js')+'\n'+read('src/core/save/save-schema.js')+'\n'+read('src/gameplay/economy/ink-rules.js')+'\n'+read('src/gameplay/books/book-rules.js')+'\n'+read('src/core/save/save-scheduler.js')+'\n'+read('src/data/books.js')+'\n'+read('src/core/save/local-save.js')+'\n'+read('src/core/state.js')+'\n'+read('src/gameplay/economy/ink-runtime.js')+'\n'+read('src/ui/ink-inventory.js')+'\n'+read('src/gameplay/books/book-progress.js')+'\n'+read('src/ui/save-management.js');
const catalogSrc=read('src/features/furniture/catalog.js');
const dom={getElementById:()=>null};
function bootState(saved){
  const storage=new Map(saved?[['system-beta-01',JSON.stringify(saved)]]:[]);
  const context=vm.createContext({document:dom,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},console});
  vm.runInContext(stateSrc+'\nglobalThis.testApi={s,inkAvailable,inkTotal,inkTake,inkSpend,inkGrant,refundInkState,inkSummary};',context);
  return context.testApi;
}
// Compound pen commands use actual ink rules and reject stale boards.
const penContext=vm.createContext({document:dom,localStorage:{getItem:()=>null,setItem:()=>{}},console});
vm.runInContext(stateSrc+'\n'+read('src/gameplay/pens/glyph-rules.js')+'\n'+read('src/gameplay/pens/ballpoint.js')+'\nglobalThis.api={s,collectTypingGlyphs,discardMahjong,claimMahjong,winMahjong,toggleMahjongOption,restartMahjong};',penContext);
const pen=penContext.api;
const dipContext=vm.createContext({document:dom,localStorage:{getItem:()=>null,setItem:()=>{}},console});
vm.runInContext(stateSrc+'\n'+read('src/gameplay/pens/glyph-rules.js')+'\n'+read('src/gameplay/pens/dip.js')+'\nglobalThis.api={s,dipPool,tapDipPen,awardGlyph,bookRules,counts,inkRules,pendingBookTitles,standardGlyphPool,books};',dipContext);
const dip=dipContext.api, dipBooks=[{name:'甲',lines:['乙','丙']},{name:'丙',lines:['丁']},{name:'戊',lines:['己']}];
dip.s.pen='dip';dip.s.unlocked=[0];dip.s.pos=[1,0,0];
assert.equal(dip.dipPool(dip.s,dipBooks).join(''),'甲乙丙');
dip.s.inkItems.push({id:'dip-test-quill',type:'quill',amount:1,location:'desk',bag:[1,2]});dip.inkRules.sync(dip.s);
// A reached title stays in the ordinary pens' pool, even when the source book is finished.
const titleBooks=[{name:'手冊',lines:['甲','乙','丁']},{name:'甲乙',lines:['丙']},{name:'甲丙',lines:['戊']}];
const reached={unlocked:[0],pos:[0,0,0]};
assert.equal(dip.pendingBookTitles(reached,titleBooks).length,0);
assert.equal(dip.standardGlyphPool(reached,titleBooks).join(''),'甲');
reached.pos[0]=1;
assert.equal(dip.pendingBookTitles(reached,titleBooks).join(','),'甲乙');
assert.equal(dip.standardGlyphPool(reached,titleBooks).join(''),'乙甲');
reached.pos[0]=3;
assert.equal(dip.standardGlyphPool(reached,titleBooks).join(''),'甲乙');
assert.equal(dip.pendingBookTitles(reached,titleBooks).join(','),'甲乙');
reached.unlocked.push(1);
assert.equal(dip.pendingBookTitles(reached,titleBooks).join(','),'甲丙');
assert.equal(dip.standardGlyphPool(reached,titleBooks).join(''),'丙甲');
reached.unlocked.push(2);
assert.equal(dip.pendingBookTitles(reached,titleBooks).length,0);
assert.equal(dip.standardGlyphPool(reached,titleBooks).join(''),'丙戊');
const actualReached={unlocked:[0],pos:[dip.books[0].lines.length,0,0]};
assert.equal(dip.pendingBookTitles(actualReached,dip.books).includes('系統日記'),true);
assert.equal([... '系統日記'].every(c=>dip.standardGlyphPool(actualReached,dip.books).includes(c)),true);
assert.equal(dip.pendingBookTitles({unlocked:[0],pos:[1,0,0]},dip.books).includes('系統日記'),false);
const dipInk=dip.s.inks.universal;
for(let i=1;i<5;i++){const r=dip.tapDipPen(dip.s,dipBooks,()=>.99);assert.equal(r.taps,i);assert.equal(r.glyph,null)}
assert.equal(dip.s.total,0);assert.equal(dip.s.inks.quill,1);assert.equal(dip.s.inks.universal,dipInk);
assert.equal(dip.tapDipPen(dip.s,dipBooks,()=>.99).glyph,'丙');
assert.equal(dip.s.inv.丙,1);assert.equal(dip.s.dipGlyphs.丙,1);assert.equal(dip.s.dipClicks,0);
assert.equal(dip.s.inks.universal,dipInk);assert.equal(dip.s.inks.quill,0);
assert.equal(dip.bookRules.unlock(dip.s,dipBooks,dip.counts).length,0);
dip.awardGlyph(dip.s,'丙',1);
assert.equal(dip.bookRules.unlock(dip.s,dipBooks,dip.counts).join(','),'1');
assert.equal(dip.dipPool(dip.s,dipBooks).join(''),'甲乙丙丁');
dip.s.selected=0;dip.s.pos[0]=1;
assert.ok(dip.bookRules.writeLine(dip.s,dipBooks,dip.counts));
assert.equal(dip.s.inv.丙,1);assert.equal(dip.s.dipGlyphs.丙,undefined);
dip.s.inv.甲=7;dip.s.dipGlyphs.甲=6;
assert.equal(dip.bookRules.exchange(dip.s,'甲'),true);
assert.equal(dip.s.inv.甲,2);assert.equal(dip.s.dipGlyphs.甲,1);
dip.s.pen='brush';const dipBefore=JSON.stringify(dip.s);
assert.equal(dip.tapDipPen(dip.s,dipBooks),null);assert.equal(JSON.stringify(dip.s),dipBefore);
// Universal fallback is charged only upon completing the fifth tap; no stock means no mutation.
const fallbackDip={pen:'dip',unlocked:[0],dipClicks:4,inv:{},invOrder:{},invSeq:0,total:0,inks:{universal:1,quill:0},inkItems:[{id:'dip-test-universal',type:'universal',amount:1,location:'desk'}]};
assert.equal(dip.tapDipPen(fallbackDip,dipBooks,()=>0).glyph,'甲');
assert.equal(fallbackDip.inks.universal,0);
assert.equal(fallbackDip.total,1);
const dryBefore=JSON.stringify(fallbackDip);
assert.equal(dip.tapDipPen(fallbackDip,dipBooks),null);assert.equal(JSON.stringify(fallbackDip),dryBefore);
fallbackDip.dipClicks=4;const partialBefore=JSON.stringify(fallbackDip);
assert.equal(dip.tapDipPen(fallbackDip,dipBooks),null);assert.equal(JSON.stringify(fallbackDip),partialBefore);
const dipSaved=bootState({points:20,pen:'dip',dipClicks:4,inv:{甲:2},dipGlyphs:{甲:1},unlocked:[0],pos:[1,0,0]});
assert.equal(dipSaved.s.pen,'dip');assert.equal(dipSaved.s.dipClicks,4);assert.equal(dipSaved.s.dipGlyphs.甲,1);

assert.equal(pen.collectTypingGlyphs(pen.s,['天','地']).join(','),'天,地');
assert.equal(pen.s.inks.universal,98);
assert.equal(pen.s.inv['天'],1);
const board={hand:['天'],draw:'地',wall:['玄'],river:[],done:false};
pen.s.penStates={ballpoint:{mahjong:board}};
assert.equal(pen.discardMahjong(pen.s,board,-1),false);
assert.equal(pen.discardMahjong(pen.s,{...board},0),false);
assert.equal(pen.discardMahjong(pen.s,board,0),true);
assert.equal(board.hand[0],'地');assert.equal(board.draw,'玄');assert.equal(board.river[0],'天');
const claim={hand:['天','天','天','天','地','玄','黃'],draw:'宇',wall:['宙','洪','荒','日'],river:[],size:7,done:false};
pen.s.penStates.ballpoint.mahjong=claim;
assert.equal(pen.claimMahjong(pen.s,claim,'天',4),true);
assert.equal(pen.s.inv['天'],9);
assert.equal(pen.s.inks.universal,94);
const rejected=JSON.stringify(pen.s);
assert.equal(pen.claimMahjong(pen.s,claim,'天',3),false);
assert.equal(JSON.stringify(pen.s),rejected);
const win={hand:Array(7).fill('地'),draw:'天',targets:['地地地地地地地'],done:false};
pen.s.penStates.ballpoint.mahjong=win;
assert.equal(pen.winMahjong(pen.s,win,win.targets[0]),true);
assert.equal(pen.s.inv['地'],29);
assert.equal(pen.s.inks.universal,87);
assert.equal(win.done,true);
assert.equal(pen.winMahjong(pen.s,win,win.targets[0]),false);
const owner=pen.s.penStates.ballpoint;
assert.equal(pen.toggleMahjongOption(pen.s,owner,'autoSort'),true);
assert.equal(owner.autoSort,false);
assert.equal(pen.toggleMahjongOption(pen.s,owner,'invalid'),false);
assert.equal(pen.restartMahjong(pen.s,claim,()=>null),false);
assert.equal(pen.restartMahjong(pen.s,win,()=>board),true);
assert.equal(owner.mahjong,board);
// Old save migration: never discard progress, old plain ink becomes universal once.
let a=bootState({points:27,ink:73,total:9,inv:{天:2},unlocked:[0,1],pos:[1,0,0],furniturePositions:{"書櫃":{col:10,row:0}}});
assert.equal(a.s.points,27);assert.equal(a.s.inks.universal,73);assert.equal(a.s.inks.ballpoint,0);
assert.equal(a.s.inv['天'],2);assert.equal(a.s.furniturePositions['書櫃'].col,10);
assert.equal(Object.prototype.hasOwnProperty.call(a.s,'ink'),false);
assert.equal(a.inkTotal(),73);
assert.equal(a.inkGrant('brush',3),true);
a.s.inks.brush=999; // Derived totals must not override physical inventory.
assert.equal(a.inkAvailable('brush'),76);
const sources=a.inkTake('brush',5);
assert.equal(sources.join(','),'brush,brush,brush,universal,universal');
assert.equal(a.s.inks.brush,0);assert.equal(a.s.inks.universal,71);
a.refundInkState(a.s,sources);
assert.equal(a.s.inks.brush,3);assert.equal(a.s.inks.universal,73);
assert.equal(a.inkSpend('typewriter',74),false);
assert.equal(a.s.inks.universal,73);
assert.equal(a.inkGrant('fountain',50),true);
assert.equal(a.s.inks.fountain,50);
assert.equal(a.inkTotal(),126);
const fresh=bootState(null);
assert.equal(fresh.s.inks.universal,100);
assert.equal(fresh.inkTotal(),100);
// The room switch must be reversible without replacing the saved study objects.
const furniture=[{name:'書櫃',x:10}];
const worldState={room:'study',spaceSigned:true,storeCart:{},points:20,inks:{ballpoint:0,fountain:0,quill:0,brush:0,typewriter:0,universal:100}};
const world=vm.createContext({s:worldState,furniture,GRID:11,floor:{x:62,y:100,cols:16,rows:16},wall:{cols:16},bounds:{},keys:new Set(),jx:0,jy:0,pointer:null,near:null,px:150,py:200,finishGridStep:()=>{},resetMovementInput:()=>{},safeSpawn:()=>true,save:()=>{},syncRoomMenu:()=>{},document:dom});
vm.runInContext(catalogSrc+'\n'+read('src/world/scene/scene-furniture.js')+'\n'+read('src/features/shop/catalog.js')+'\n'+read('src/features/shop/purchase.js')+'\n'+read('src/world/scene/stationery-scene.js')+'\n'+read('src/features/shop/shop-ui.js')+'\nglobalThis.testApi={setSpaceRoom,stationeryFurniture,stationeryCartTotal,stationeryCatalog,commitStorePurchase};',world);
world.createSceneManager=createSceneManager;world.sceneDefinitions=sceneDefinitions;vm.runInContext('installSceneManager(createSceneManager,sceneDefinitions)',world);
const w=world.testApi;
assert.equal(w.stationeryCatalog.length,11);
w.setSpaceRoom('stationery');assert.equal(worldState.room,'stationery');assert.equal(world.furniture.length,12);assert.ok(world.furniture.some(f=>f.kind==='delivery'));assert.ok(world.furniture.some(f=>f.kind==='boxRack'));assert.equal(furniture.length,1);assert.equal(world.floor.cols,32);
worldState.storeCart['refill-brush']=2;
assert.equal(w.stationeryCartTotal(),12);
w.setSpaceRoom('study');assert.equal(worldState.room,'study');assert.equal(furniture.length,1);assert.equal(world.floor.cols,16);
assert.equal(furniture[0].name,'書櫃');assert.equal(world.furniture,furniture);
// Mixed purchase is all-or-nothing, including points, cart and serial.
const purchaseContext=vm.createContext({document:dom,localStorage:{getItem:()=>null,setItem:()=>{}},console,furniture:[],GRID:11,floor:{x:62,y:100,cols:16,rows:16},wall:{cols:16},bounds:{}});
vm.runInContext(stateSrc+'\n'+catalogSrc+'\n'+read('src/world/scene/scene-furniture.js')+'\n'+read('src/features/shop/catalog.js')+'\n'+read('src/features/shop/purchase.js')+'\n'+read('src/world/scene/stationery-scene.js')+'\n'+read('src/features/shop/shop-ui.js')+'\nglobalThis.api={s,commitStorePurchase,inkTotal};',purchaseContext);
purchaseContext.createGameStore=createGameStore;vm.runInContext('installGameStore(createGameStore)',purchaseContext);
const p=purchaseContext.api;
p.s.points=100;p.s.storeCart={'refill-brush':1,'toy-duck-001':1};
assert.equal(p.commitStorePurchase().ok,true);
assert.equal(p.s.points,82);assert.equal(p.s.inks.brush,50);assert.equal(p.s.ownedFurniture.length,1);
assert.equal(p.s.furnitureHistory[0],'toy-duck-001');
p.s.ownedFurniture=[{location:'bag',x:0,y:0,bag:[10,10]}];
p.s.storeCart={'refill-brush':1,'toy-duck-001':1};
const before=JSON.stringify(p.s);
assert.equal(p.commitStorePurchase().reason,'space');
assert.equal(JSON.stringify(p.s),before);
p.s.points=0;
const poor=JSON.stringify(p.s);
assert.equal(p.commitStorePurchase().reason,'balance');
assert.equal(JSON.stringify(p.s),poor);
const rules=require('../src/features/furniture/stack-rules.js');
const bag=rules.backpack();
bag.items.push({x:0,y:0,bag:[1,2]});
assert.deepEqual(rules.firstFit(bag,{bag:[1,2]}),{x:1,y:0});
assert.equal(rules.fits(bag,{bag:[1,2]},0,0),false);
const assetContext=vm.createContext({Image:class{set src(v){this.path=v}}});
vm.runInContext(read('src/data/art-manifest.js')+'\n'+read('src/world/assets.js')+'\nglobalThis.api=roomAssets;',assetContext);
const assets=assetContext.api,record=assets.load('floor-wood-001');
assert.equal(assets.pixelsPerTile,128);
const draws=[];const ctx={save(){},restore(){},beginPath(){},rect(){},clip(){},drawImage(...args){draws.push(args)}};
assert.equal(assets.tile(ctx,'floor-wood-001',0,0,176,176,11),false);
record.variants.forEach(v=>v.image.onerror());
assert.equal(record.status,'loading');
record.legacy.image.naturalWidth=record.legacy.image.naturalHeight=512;record.legacy.image.onload();
assert.equal(assets.tile(ctx,'floor-wood-001',0,0,176,176,11),true);
assert.equal(draws.length,16);assert.equal(draws[0].length,5);assert.equal(draws[0][3],44);assert.equal(draws[1][1],44);
draws.length=0;record.variants[0].status='ready';assert.equal(assets.tile(ctx,'floor-wood-001',0,0,176,176,11),true);assert.equal(draws.length,16);assert.equal(draws[0].length,5);assert.equal(draws[0][3],44);record.variants[0].status='failed';
record.legacy.image.onerror();assert.equal(assets.tile(ctx,'floor-wood-001',0,0,176,176,11),false);
assert.ok(fs.existsSync(path.join(root,assets.specs['floor-wood-001'].path)));
const geometryContext=vm.createContext({});
vm.runInContext(read('src/world/furniture-geometry.js')+'\nglobalThis.api=furnitureGeometry;',geometryContext);
const geom=geometryContext.api;
const fixture={x:0,y:0,w:22,h:11,cols:2,rows:1,space:{width:2,depth:1,step:1,collision:[[true,false]],cover:[[false,true]]}};
assert.equal(geom.actorBlocks(fixture,{x:12,y:1,w:8,h:8},11),false);
assert.equal(geom.actorBlocks(fixture,{x:1,y:1,w:8,h:8},11),true);
assert.equal(geom.cells(fixture,'placement',11).length,1);
assert.equal(geom.actorBlocks({...fixture,space:null},{x:12,y:1,w:8,h:8},11),true);
const oriented=geom.orient({...fixture.space,surfaces:[{id:'top',x:0,y:0,width:1,depth:.5,z:2}],containers:[{id:'box',anchor:{x:0,y:0,width:1,depth:.5},width:3,depth:3}]},1);
assert.equal(oriented.width,1);assert.equal(oriented.depth,2);
assert.equal(JSON.stringify(oriented.collision),'[[true],[false]]');
assert.equal(oriented.surfaces[0].x,.5);assert.equal(oriented.surfaces[0].width,.5);assert.equal(oriented.surfaces[0].z,2);
assert.equal(oriented.containers[0].width,3);assert.equal(oriented.containers[0].anchor.x,.5);
assert.equal(JSON.stringify(geom.rotateMatrix(fixture.space.collision,4)),JSON.stringify(fixture.space.collision));
assert.equal(JSON.stringify(geom.rotateMatrix(fixture.space.collision,-1)),'[[false],[true]]');
assert.equal(JSON.stringify(geom.rotateRect({x:.5,y:0,width:1,depth:.5},2,1,4)),JSON.stringify({x:.5,y:0,width:1,depth:.5}));
const table={x:0,y:0,w:33,h:22,height:.6875,space:{clearances:[{x:1,y:0,width:1,depth:2,height:.5}],surfaces:[{id:'top',x:0,y:0,width:3,depth:2,z:.6875,step:.5}]}};
const low={x:11,y:16.5,w:11,h:5.5,height:.12,kind:'box',folded:true},tall={...low,height:.8};
assert.equal(geom.floorBlocks(table,low,11),false);assert.equal(geom.floorBlocks(table,tall,11),true);
assert.equal(geom.floorBlocks(table,{...low,x:0},11),true);
assert.equal(geom.renderQueue([table,low],11)[0],low);
assert.equal(geom.surfacePosition(table,'top',{x:.5,y:.5,width:1,depth:.5,height:.75},11).elevation,.6875);
assert.equal(geom.surfacePosition(table,'top',{x:2.5,y:0,width:1,depth:.5,height:.75},11),null);
assert.equal(geom.surfacePosition(table,'top',{x:.25,y:0,width:1,depth:.5,height:.75},11),null);
require('./container-rules.cjs');
const html=read('index.html');
assert.match(html,/id="notebook-pen"/);
assert.match(html,/id="ink-inventory"/);
assert.match(html,/Beta \d+\.\d+\.\d+/);assert.match(read('src/ui/development-log.js'),/Beta 0\.1\.0/);
const scripts=[...html.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1].split('?')[0]);
assert.ok(scripts.includes('src/world/scene/stationery-scene.js'));
for(const p of scripts)assert.ok(fs.existsSync(path.join(root,p)),p);
assert.ok(scripts.indexOf('src/world/scene/stationery-scene.js')>scripts.indexOf('src/world/movement.js'));
assert.ok(scripts.indexOf('src/world/scene/stationery-scene.js')<scripts.indexOf('src/ui/dialogs.js'));
console.log('OK: legacy save, six inks, refund sources, stationery scene, catalog, HTML wiring');

// Save errors must be observable and corrupt primary data must never be overwritten automatically.
function persistence(raw,fail=false){
 const storage=new Map(raw===null?[]:[['system-beta-01',raw]]);
 const ctx=vm.createContext({document:dom,localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>{if(fail)throw Error('quota');storage.set(k,v)}},console});
 vm.runInContext(stateSrc+'\nglobalThis.persistenceApi={s,save,saveHealth};',ctx);return {api:ctx.persistenceApi,storage};
}
const corrupt=persistence('{bad JSON');
assert.equal(corrupt.api.saveHealth.blocked,true);assert.equal(corrupt.api.save(),false);assert.equal(corrupt.storage.get('system-beta-01'),'{bad JSON');
const quota=persistence(null,true);assert.equal(quota.api.save(),false);assert.equal(quota.api.saveHealth.state,'failed');
const validRaw=JSON.stringify({points:72,ink:50,inv:{},unlocked:[0],pos:[1,0,0],selected:0});
const healthy=persistence(validRaw);healthy.api.s.points=80;assert.equal(healthy.api.save(),true);assert.equal(healthy.storage.get('system-beta-01-backup'),validRaw);assert.equal(JSON.parse(healthy.storage.get('system-beta-01')).points,80);assert.equal(healthy.api.saveHealth.state,'saved');
console.log('OK save health and non-destructive recovery');

const schema=require('../src/core/save/save-schema.js');
assert.equal(JSON.parse(healthy.storage.get('system-beta-01')).saveVersion,schema.version);
for(const data of [{selected:99},{unlocked:[99]},{points:-1},{pos:[999]},{ownedFurniture:[{id:'x',bag:[1,1],location:'bag',catalogId:'toy-cube-001',x:20,y:0}]},{saveVersion:999},{penStates:{ballpoint:{board:[{c:42}]}}}]){
 const raw=JSON.stringify(data),p=persistence(raw);assert.equal(p.api.saveHealth.blocked,true,raw);assert.equal(p.api.save(),false);assert.equal(p.storage.get('system-beta-01'),raw);
}
const realBoard=persistence(JSON.stringify({points:25,ink:50,penStates:{ballpoint:{board:[],items:{},mahjong:{version:3,targets:['天地玄黃宇宙洪'],hand:['天'],draw:null,wall:['地'],river:[],size:7,done:false}}}}));
assert.equal(realBoard.api.saveHealth.blocked,false);assert.equal(realBoard.api.s.points,25);

const recovery=require('../src/core/save/save-recovery.js');
const original='{"points":12}',current={points:21},next='{"points":34}';
const rawStorage=new Map([['test',original]]);
const adapter={getItem:k=>rawStorage.get(k)??null,setItem:(k,v)=>rawStorage.set(k,v)};
const validate=raw=>JSON.parse(raw);
assert.equal(recovery.importText(adapter,'test','{broken',current,validate).reason,'invalid');
assert.equal(rawStorage.get('test'),original);
assert.equal(recovery.importText({...adapter,setItem:()=>{throw Error('quota')}},'test',next,current,validate).reason,'archive');
assert.equal(rawStorage.get('test'),original);
assert.equal(recovery.importText({...adapter,setItem:(k,v)=>{if(k==='test')throw Error('quota');adapter.setItem(k,v)}},'test',next,current,validate).reason,'write');
assert.equal(rawStorage.get('test'),original);
assert.equal(recovery.importText(adapter,'test',next,current,validate).ok,true);
assert.equal(rawStorage.get('test'),next);
assert.equal(JSON.parse(rawStorage.get('test-before-import')).original,original);
assert.deepEqual(JSON.parse(JSON.parse(rawStorage.get('test-before-import')).current),current);
console.log('OK recovery archive and atomic replacement');

// Startup order and idempotency; legacy runtime removed but legacy save data retained.
const initCalls=[];
const startup=vm.createContext({performanceMonitor:{set:()=>{}},settings:{performance:false},initializeRoom:()=>initCalls.push('room'),initializeViewport:()=>initCalls.push('viewport'),initializeIntro:()=>initCalls.push('intro'),render:()=>initCalls.push('render'),startDailyRefresh:()=>initCalls.push('daily'),startWorldLoop:()=>initCalls.push('frame')});
vm.runInContext(read('src/core/bootstrap.js')+'\nglobalThis.api=gameBootstrap;',startup);
assert.equal(startup.api.started,false);assert.equal(startup.api.start(),true);assert.equal(startup.api.start(),false);
assert.deepEqual(initCalls,['room','viewport','intro','render','daily','frame']);
assert.equal(scripts.at(-1),'src/core/bootstrap.js');assert.match(html,/<script type="module" src="src\/main\.mjs\?v=/);
assert.ok(scripts.indexOf('src/gameplay/pens/glyph-rules.js')<scripts.indexOf('src/gameplay/pens/ballpoint.js'));
assert.doesNotMatch(read('src/gameplay/pens/ballpoint.js'),/function (newPairBoard|finishPair|selectPair|usePairItem)\(/);
const legacyPair=persistence(JSON.stringify({points:25,ink:50,penStates:{ballpoint:{board:[{c:'天',item:'clear'}],items:{clear:2},boost:true,selected:null}}}));
assert.equal(legacyPair.api.saveHealth.blocked,false);assert.equal(legacyPair.api.s.penStates.ballpoint.items.clear,2);
console.log('OK single bootstrap and legacy pair save compatibility');

// Pure transaction regression: explicit state, no DOM or localStorage.
const inkRules=require('../src/gameplay/economy/ink-rules.js');
const bookRules=require('../src/gameplay/books/book-rules.js');
const diaryContext=vm.createContext({});
vm.runInContext(read('src/data/books.js')+'\nglobalThis.api={books,diaryChapters,buildDiary};',diaryContext);
const {books:publishedBooks,diaryChapters,buildDiary}=diaryContext.api;
const diary=publishedBooks[1];
assert.equal(diaryChapters.length,2);
assert.equal(diary.lines.join(''),diaryChapters.join(''),'all original text including punctuation and spacing survives splitting');
const crypto=require('node:crypto');
const gitBlobHash=text=>{const bytes=Buffer.from(text,'utf8');return crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')};
assert.equal(gitBlobHash(diaryChapters[0]),'7b81d4fabe5f560c43d20db0e1e2ce92394ed476');
assert.equal(gitBlobHash(diaryChapters[1]),'541dc8e0a47afd0732c3f2f35605cfc631ad33da');
assert.ok(diary.lines.every(line=>Array.from(line).filter(c=>!/\s/.test(c)).length<=18));
assert.ok(diary.pageStarts.every((start,i)=>i===0||start>diary.pageStarts[i-1]));
const chapter2=diary.lines.findIndex(line=>line.startsWith('第002章'));
assert.ok(chapter2>0&&diary.pageStarts.includes(chapter2));
assert.equal(diary.chapterRanges.length,2);
assert.equal(diary.chapterRanges[0].start,0);
assert.equal(diary.chapterRanges[0].end,chapter2);
assert.equal(diary.chapterRanges[1].start,chapter2);
assert.equal(diary.chapterRanges[1].end,diary.lines.length);
assert.equal(bookRules.chapterData(diary,chapter2).title,diary.chapterRanges[1].title);
assert.equal(bookRules.pageData(diary,chapter2).chapter.title,diary.chapterRanges[0].title);
assert.equal(bookRules.pageData(diary,chapter2+1).chapter.title,diary.chapterRanges[1].title);
const firstOnly=bookRules.chapterContents(diary,chapter2-1);
assert.equal(firstOnly.length,1);
assert.equal(firstOnly[0].complete,false);
const contents=bookRules.chapterContents(diary,chapter2);
assert.equal(contents.length,2);
assert.equal(contents[0].complete,true);
assert.equal(contents[1].complete,false);
assert.equal(contents[1].page,diary.pageStarts.indexOf(chapter2));
const emptyChapter=bookRules.pageData(diary,chapter2,contents[1].page);
assert.equal(emptyChapter.chapter.title,diary.chapterRanges[1].title);
assert.equal(emptyChapter.text,'');
assert.equal(bookRules.pageData(diary,chapter2,999).text,'');
assert.equal(bookRules.chapterContents(diary,diary.lines.length).every(ch=>ch.complete),true);
assert.equal(bookRules.chapterContents(publishedBooks[0],1).length,0);

const extended=buildDiary([...diaryChapters,'第003章　測試\n']);
assert.equal(extended.lines.slice(0,diary.lines.length).join(''),diary.lines.join(''));
assert.equal(JSON.stringify(extended.pageStarts.slice(0,diary.pageStarts.length)),JSON.stringify(diary.pageStarts));
assert.equal(bookRules.pageData(diary,0).text,'');
assert.equal(bookRules.pageData(diary,0).pages,1);
const boundary=diary.pageStarts[1];
assert.equal(bookRules.pageData(diary,boundary).pages,1);
assert.equal(bookRules.pageData(diary,boundary+1).pages,2);
assert.equal(bookRules.pageData(diary,boundary+1).text,diary.lines[boundary]);
assert.equal(diary.pageStarts.map((_,i)=>bookRules.pageData(diary,diary.lines.length,i).text).join(''),diary.lines.join(''));
const legacyDiary=bootState({points:77,ink:50,total:9,inv:{天:2},unlocked:[0,1,2],pos:[3,6,2],selected:1});
assert.equal(JSON.stringify(legacyDiary.s.pos),'[3,0,2]');assert.equal(legacyDiary.s.points,77);assert.equal(legacyDiary.s.inv.天,2);
legacyDiary.s.pos[1]=3;assert.equal(bootState(JSON.parse(JSON.stringify(legacyDiary.s))).s.pos[1],3);
console.log('OK: exact published diary text, stable chapter pagination, no unwritten pages and one-time migration');

const selection={selected:0,unlocked:[0,2],shelfTutorialDone:false};
assert.equal(bookRules.select(selection,1,true),false);
assert.equal(selection.selected,0);
assert.equal(bookRules.select(selection,0,true),true);
assert.equal(selection.shelfTutorialDone,true);
assert.equal(bookRules.select(selection,0,true),false);
assert.equal(bookRules.select(selection,2),true);
assert.equal(selection.selected,2);
function inkFixture(){return {inks:{universal:999},inkItems:[
 {id:'a',type:'typewriter',amount:3,location:'desk'},
 {id:'b',type:'typewriter',amount:1,location:'desk'},
 {id:'c',type:'typewriter',amount:2,location:'bag'},
 {id:'d',type:'universal',amount:5,location:'legacy'}
]}}
const batched=inkFixture(),single=inkFixture(),snapshot=JSON.stringify(batched);
assert.equal(inkRules.available(batched,'typewriter'),11);
assert.equal(JSON.stringify(batched),snapshot);
assert.equal(inkRules.take(batched,'typewriter',12),null);
assert.equal(JSON.stringify(batched),snapshot);
const collected=inkRules.take(batched,'typewriter',8);
assert.deepEqual(collected,['typewriter','typewriter','typewriter','typewriter','typewriter','typewriter','universal','universal']);
const individual=[];for(let i=0;i<8;i++)individual.push(...inkRules.take(single,'typewriter',1));
assert.deepEqual(collected,individual);assert.deepEqual(batched,single);
assert.equal(batched.inkItems[0].amount,3);
assert.deepEqual(batched.emptyInkPending,{typewriter:3});
const bookList=[{name:'甲',lines:['天地天']},{name:'地',lines:['乙']}];
const counter=t=>Array.from(t).reduce((a,c)=>(a[c]=(a[c]||0)+1,a),{});
const reader={selected:0,pos:[0,0],inv:{天:1,地:5},unlocked:[0],points:20};
// Each actual page boundary pays once, including the final (possibly short) page.
const pageBook={name:'測試',lines:['甲','乙','丙','丁','戊'],pageStarts:[0,2,4]};
const pageReader={selected:0,pos:[0],points:0,inv:{甲:1,乙:1,丙:1,丁:1,戊:1}};
for(const [i,bonus] of [0,50,0,50,50].entries()){
 const prior=pageReader.points;
 const result=bookRules.writeLine(pageReader,[pageBook],counter);
 assert.equal(result.pageBonus,bonus);
 assert.equal(pageReader.points-prior,1+bonus+(i===4?1000:0));
}
assert.equal(pageReader.points,1155);
assert.equal(bookRules.writeLine(pageReader,[pageBook],counter),null);
assert.equal(pageReader.points,1155);
const resumed={selected:0,pos:[2],points:70,inv:{丙:1}};
bookRules.pageData(pageBook,2,0);
assert.equal(bookRules.writeLine(resumed,[pageBook],counter).pageBonus,0);
assert.equal(resumed.points,71);
const fallback={name:'普通書籍',lines:Array(9).fill('甲')};
const fallbackReader={selected:0,pos:[7],points:0,inv:{甲:2}};
assert.equal(bookRules.writeLine(fallbackReader,[fallback],counter).pageBonus,50);
assert.equal(bookRules.writeLine(fallbackReader,[fallback],counter).pageBonus,50);
assert.equal(fallbackReader.points,1102);
// Chapter boundaries pay once, without changing the page or book reward.
const chapterBook={name:'章節測試',lines:['甲','乙','丙','丁'],pageStarts:[0,2],chapterRanges:[{title:'一',start:0,end:2},{title:'二',start:2,end:4}]};
const chapterReader={selected:0,pos:[0],points:0,inv:{甲:1,乙:1,丙:1,丁:1}};
for(const [i,bonus] of [0,500,0,500].entries()){
 const prior=chapterReader.points;
 const result=bookRules.writeLine(chapterReader,[chapterBook],counter);
 assert.equal(result.chapterBonus,bonus);
 assert.equal(chapterReader.points-prior,1+bonus+(i%2===1?50:0)+(i===3?1000:0));
}
assert.equal(chapterReader.points,2104);
assert.equal(bookRules.writeLine(chapterReader,[chapterBook],counter),null);
assert.equal(chapterReader.points,2104);
const resumedChapter={selected:0,pos:[2],points:600,inv:{丙:1}};
assert.equal(bookRules.writeLine(resumedChapter,[chapterBook],counter).chapterBonus,0);
assert.equal(resumedChapter.points,601);
const beforeRead=JSON.stringify(reader);assert.equal(bookRules.writeLine(reader,bookList,counter),null);assert.equal(JSON.stringify(reader),beforeRead);
reader.inv.天=2;assert.deepEqual(bookRules.writeLine(reader,bookList,counter),{earned:3,completed:true,pageCompleted:true,pageBonus:50,chapterBonus:0});
assert.equal(reader.points,1073);assert.equal(reader.inv.天,0);assert.equal(reader.inv.地,4);assert.equal(bookRules.writeLine(reader,bookList,counter),null);
assert.deepEqual(bookRules.unlock(reader,bookList,counter),[1]);assert.equal(reader.points,1078);assert.deepEqual(bookRules.unlock(reader,bookList,counter),[]);
assert.equal(bookRules.exchange(reader,'地'),false);reader.inv.地=5;assert.equal(bookRules.exchange(reader,'地'),true);assert.equal(reader.points,1079);assert.equal(reader.inv.地,0);
console.log('OK explicit-state ink and book transactions');

// A room's active view aliases its sole live collection; projection updates cannot duplicate items.
const sceneRules=require('../src/world/scene/scene-furniture.js');
const baseDesk={name:'書寫檯',instanceId:'study-desk',col:2,row:2},delivered={name:'燈',deliveryId:'lamp-1',col:4,row:5,rotation:1};
const study=[baseDesk,delivered],shop=[{name:'貨架'}],scene=sceneRules.create(study,shop);
assert.equal(scene.get(),study);assert.equal(scene.select('stationery'),shop);
scene.replacePortable([{itemId:'toy-1',col:1,row:1}]);scene.replacePortable([{itemId:'toy-1',col:2,row:1}]);
assert.equal(scene.get(),shop);assert.equal(study.length,3);assert.equal(study[2].col,2);
assert.equal(scene.select('study'),study);assert.equal(scene.get()[0],baseDesk);
baseDesk.col=3;const layoutState={deliveredFurniture:[{id:'lamp-1'}]};
scene.capture(layoutState);assert.deepEqual(layoutState.furniturePositions,{'書寫檯':{col:3,row:2,rotation:0}});
assert.deepEqual(layoutState.deliveredFurniture,[{id:'lamp-1',col:4,row:5,rotation:1}]);
assert.throws(()=>scene.select('missing'),RangeError);
console.log('OK room furniture single collection and capture');

// Collision cache must invalidate on movement, rotation or scale changes.
const cacheFixture={...fixture};const firstCells=geom.cells(cacheFixture,'actor',11);assert.equal(geom.cells(cacheFixture,'actor',11),firstCells);cacheFixture.x=44;assert.notEqual(geom.cells(cacheFixture,'actor',11),firstCells);assert.equal(geom.cells(cacheFixture,'actor',11)[0].x,44);cacheFixture.space=oriented;assert.notEqual(geom.cells(cacheFixture,'actor',11),firstCells);
for(const pen of ['fountain','quill','brush'])assert.ok(scripts.includes('src/gameplay/pens/'+pen+'.js'));
assert.ok(scripts.indexOf('src/ui/input/pointer-sessions.js')<scripts.indexOf('src/gameplay/pens/other-pens.js'));
console.log('OK modular pen wiring and collision cache');

// Runtime sprite placement uses art pixels and explicit direction, never alters collision geometry.
const spriteContext=vm.createContext({GRID:11,artManifest:{pixelsPerTile:128,sprites:{demo:{directions:{front:{layers:{body:{path:'body',anchor:[16,128]},front:{path:'front',anchor:[16,128]}}}}}}},roomAssets:{imageRecord:path=>({status:'ready',image:{naturalWidth:128,naturalHeight:128,path}})}});
vm.runInContext(read('src/world/render/furniture-sprites.js')+'\nglobalThis.api=furnitureSprites;',spriteContext);
const spriteCalls=[],spriteCtx={save(){},restore(){},translate(...args){spriteCalls.push(args)},scale(){},drawImage(img,...args){spriteCalls.push([img.path,...args])}};
const demo={catalogId:'demo',rotation:0,x:22,y:33,w:11,h:11,cols:1,rows:1};
assert.equal(spriteContext.api.draw(demo,spriteCtx,()=>spriteCalls.push(['attachments'])),true);
assert.deepEqual(spriteCalls,[[22,44],['body',-1.375,-11,11,11],['attachments'],[22,44],['front',-1.375,-11,11,11]]);
assert.equal(spriteContext.api.draw({...demo,rotation:1},spriteCtx),false);
console.log('OK direction, sprite anchoring and foreground composition');

const spatial=[{...fixture,instanceId:'a',height:1},{...fixture,x:55,instanceId:'b',height:1}];
const firstLayout=geom.layout(spatial,11);
assert.equal(geom.layout(spatial,11),firstLayout);
assert.equal(geom.spatialQuery(spatial,{x:2,y:2,w:5,h:5},11)[0],spatial[0]);
assert.equal(geom.spatialQuery(spatial,{x:30,y:2,w:5,h:5},11).length,0);
spatial[1].x=30;assert.notEqual(geom.layout(spatial,11),firstLayout);
assert.equal(geom.spatialQuery(spatial,{x:30,y:2,w:5,h:5},11)[0],spatial[1]);
const renderItems=[table,low],actor={player:true,x:0,y:0,w:11,h:11,depthKey:table.y+table.h};
function legacyQueue(objects){const sorted=objects.map((q,i)=>({q,i})).sort((a,b)=>(a.q.depthKey??a.q.y+a.q.h)-(b.q.depthKey??b.q.y+b.q.h)||a.i-b.i).map(a=>a.q);for(const q of objects){if(q.player)continue;const parent=objects.find(p=>!p.player&&geom.under(p,q,11));if(!parent)continue;const i=sorted.indexOf(q),j=sorted.indexOf(parent);if(i>j){sorted.splice(i,1);sorted.splice(j,0,q)}}return sorted}
for(let y=-20;y<=60;y++){actor.depthKey=y;assert.deepEqual(Array.from(geom.renderQueue(renderItems,11,actor)),legacyQueue([...renderItems,actor]))}
console.log('OK spatial index invalidation and original occlusion ordering');

const schedulerRules=require('../src/core/save/save-scheduler.js');const pendingTimers=new Map();let timerId=0,writes=0;
const scheduler=schedulerRules.create(()=>++writes,{schedule:(fn,ms)=>{pendingTimers.set(++timerId,{fn,ms});return timerId},cancel:id=>pendingTimers.delete(id)});
scheduler.defer();scheduler.defer();scheduler.defer();assert.equal(writes,0);assert.equal(pendingTimers.size,2);
assert.equal(scheduler.flush(),1);assert.equal(pendingTimers.size,0);assert.equal(scheduler.pending,false);
scheduler.defer();assert.equal(scheduler.immediate(),2);assert.equal(pendingTimers.size,0);assert.equal(scheduler.flush(),true);assert.equal(writes,2);
scheduler.defer();[...pendingTimers.values()].find(t=>t.ms===1500).fn();assert.equal(writes,3);assert.equal(pendingTimers.size,0);
console.log('OK bounded save scheduler and immediate critical writes');

// Conservative visibility: elevated art, overhang and unknown image dimensions.
const visual={x:44,y:88,w:11,h:11,height:4};
const vb=geom.visibleBounds(visual,11);assert.equal(geom.visible(vb,{x:45,y:45,w:8,h:8}),true);assert.equal(geom.visible(vb,{x:200,y:200,w:8,h:8}),false);
assert.equal(geom.visible(geom.visibleBounds(visual,11,{x:0,y:0,w:70,h:100}),{x:1,y:1,w:1,h:1}),true);
assert.equal(geom.visible(geom.visibleBounds(visual,11,null),{x:200,y:200,w:8,h:8}),true);
assert.equal(geom.visible(geom.visibleBounds(visual,11,undefined,[{x:0,y:0,w:10,h:10}]),{x:1,y:1,w:2,h:2}),true);
console.log('OK conservative render bounds and unknown-art fallback');

const model={points:10},events=[];let saves=0;
const store=createGameStore(model,{persist:()=>{saves++;return true}});
const unsub=store.subscribe(e=>events.push(e));
assert.equal(store.transact('reject',['points'],()=>false),false);assert.equal(store.revision,0);assert.equal(saves,0);
assert.equal(store.transact('award',['points','points'],state=>{state.points+=5;return true},{persistence:'immediate'}),true);
assert.equal(model.points,15);assert.equal(store.version('points'),1);assert.equal(events.length,1);assert.equal(events[0].saved,true);assert.equal(saves,1);
unsub();store.transact('deferred',['ink'],()=>true);assert.equal(events.length,1);assert.equal(saves,1);
const selected=[],released=[],applied=[];let signed=false;
const manager=createSceneManager({definitions:sceneDefinitions,collections:{select:id=>(selected.push(id),[id])},canEnter:d=>!d.requiresAgreement||signed,apply:(d,items)=>applied.push([d.id,items[0],d.cols]),release:(a,b)=>released.push([a,b])});
assert.equal(manager.transition('stationery'),false);assert.equal(manager.transition('missing'),false);assert.equal(selected.length,0);
signed=true;assert.equal(manager.transition('stationery'),true);assert.equal(manager.current,'stationery');assert.equal(manager.transition('stationery'),false);assert.equal(manager.transition('study'),true);
assert.deepEqual(applied,[['stationery','stationery',32],['study','study',16]]);assert.deepEqual(released,[['study','stationery'],['stationery','study']]);
const params={width:900,height:650,grid:11,bounds:{left:48,right:428,top:34,bottom:475},x:100,y:200,deviceDpr:3};
const ecoCam=cameraFrame({...params,quality:'eco'}),nativeCam=cameraFrame({...params,quality:'native'});
assert.deepEqual(ecoCam.view,nativeCam.view);assert.equal(nativeCam.bw,ecoCam.bw*3);const point=ecoCam.worldToScreen(100,200);assert.ok(Math.abs(ecoCam.screenToWorld(point.x,point.y).x-100)<1e-8);
const backendCalls=[],renderer=createRenderer({render:f=>backendCalls.push(f),release:()=>backendCalls.push('release')});renderer.render(null);renderer.render(ecoCam);renderer.release();assert.deepEqual(backendCalls,[ecoCam,'release']);
console.log('OK native store, scene manager, camera and renderer contract');
})().catch(e=>{console.error(e);process.exitCode=1});
