/* No external packages needed: run with node tests/ink-shop-smoke.cjs */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const stateSrc=read('src/core/state.js');
const dom={getElementById:()=>null};
function bootState(saved){
  const storage=new Map(saved?[['system-beta-01',JSON.stringify(saved)]]:[]);
  const context=vm.createContext({document:dom,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},console});
  vm.runInContext(stateSrc+'\nglobalThis.testApi={s,inkAvailable,inkTotal,inkTake,inkSpend,inkGrant,inkRefundSources,inkSummary};',context);
  return context.testApi;
}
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
a.inkRefundSources(sources);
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
const world=vm.createContext({s:worldState,furniture,GRID:11,floor:{x:62,y:100,cols:16,rows:16},wall:{cols:16},bounds:{},keys:new Set(),jx:0,jy:0,pointer:null,near:null,px:150,py:200,finishGridStep:()=>{},save:()=>{},syncRoomMenu:()=>{},document:dom});
vm.runInContext(read('src/world/shop-world.js')+'\nglobalThis.testApi={setSpaceRoom,stationeryFurniture,stationeryCartTotal,stationeryCatalog,commitStorePurchase};',world);
const w=world.testApi;
assert.equal(w.stationeryCatalog.length,11);
w.setSpaceRoom('stationery');assert.equal(worldState.room,'stationery');assert.equal(furniture.length,10);assert.equal(world.floor.cols,32);
worldState.storeCart['refill-brush']=2;
assert.equal(w.stationeryCartTotal(),12);
w.setSpaceRoom('study');assert.equal(worldState.room,'study');assert.equal(furniture.length,1);assert.equal(world.floor.cols,16);
assert.equal(furniture[0].name,'書櫃');
// Mixed purchase is all-or-nothing, including points, cart and serial.
const purchaseContext=vm.createContext({document:dom,localStorage:{getItem:()=>null,setItem:()=>{}},console,furniture:[],GRID:11,floor:{x:62,y:100,cols:16,rows:16},wall:{cols:16},bounds:{}});
vm.runInContext(stateSrc+'\n'+read('src/world/shop-world.js')+'\nglobalThis.api={s,commitStorePurchase,inkTotal};',purchaseContext);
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
const html=read('index.html');
assert.match(html,/id="notebook-pen"/);
assert.match(html,/id="ink-inventory"/);
assert.match(html,/Beta \d+\.\d+\.\d+/);
const scripts=[...html.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1].split('?')[0]);
assert.ok(scripts.includes('src/world/shop-world.js'));
for(const p of scripts)assert.ok(fs.existsSync(path.join(root,p)),p);
assert.ok(scripts.indexOf('src/world/shop-world.js')>scripts.indexOf('src/world/movement.js'));
assert.ok(scripts.indexOf('src/world/shop-world.js')<scripts.indexOf('src/ui/dialogs.js'));
console.log('OK: legacy save, six inks, refund sources, stationery scene, catalog, HTML wiring');
