const assert=require('node:assert/strict'),r=require('../src/features/furniture/container-rules.js');
const bag={width:10,height:10,items:[]};
let b=r.place(bag,r.box('a'));assert.equal(bag.items.length,0);assert.deepEqual(b.items[0].bag,[1,1]);
b=r.fold(b,'a',false);assert.deepEqual(b.items[0].bag,[2,2]);assert.equal(r.interior(b.items[0]).width,3);
const toy={id:'toy',bag:[1,1]},from=r.place(bag,toy),inside=r.interior(b.items[0]);
const moved=r.transfer(from,inside,'toy',{inside:true});assert.equal(moved.from.items.length,0);assert.equal(from.items.length,1);
assert.equal(r.transfer(b,inside,'a',{inside:true}),null);
assert.equal(r.fold({ ...b,items:[{...b.items[0],items:moved.to.items}]},'a',true),null);
assert.equal(r.transfer(from,{width:0,height:0,items:[]},'toy'),null);
assert.deepEqual(r.box('large','large',false).bag,[4,4]);assert.equal(r.interior(r.box('large','large',false)).width,5);
assert.equal(r.rackChange({},'normal',-1),null);assert.equal(r.rackChange({},'normal',100).normal,100);
console.log('OK container rules');

 global.containerRules=r;const boxes=require('../src/features/furniture/box-state.js');const s=boxes.init({inkItems:[],ownedFurniture:[]});assert.equal(boxes.grant(s,'normal'),true);assert.equal(boxes.fold(s,s.ownedFurniture[0].id),true);assert.equal(s.ownedFurniture[0].folded,false);assert.equal(boxes.fold(s,s.ownedFurniture[0].id),true);assert.equal(boxes.deposit(s,s.ownedFurniture[0].id),true);assert.equal(s.boxRack.normal,1);assert.equal(boxes.withdraw(s,'normal'),true);assert.equal(s.boxRack.normal,0);

const boxId=s.ownedFurniture[0].id;assert.equal(boxes.fold(s,boxId),true);s.ownedFurniture.push({id:'toy2',name:'toy',location:'bag',bag:[1,1],x:3,y:0});assert.equal(boxes.move(s,boxId,'toy2',true),true);assert.equal(s.ownedFurniture.length,1);assert.equal(s.ownedFurniture[0].items[0].id,'toy2');assert.equal(boxes.fold(s,boxId),false);assert.equal(boxes.move(s,boxId,'toy2',false),true);assert.equal(s.ownedFurniture.length,2);

// Explicit anchors, same-grid rearrangement, cross-grid transfer and atomic rejection.
assert.equal(boxes.transact(s,'bag','bag','toy2',9,9,true),true);
assert.equal(s.ownedFurniture.find(q=>q.id==='toy2').x,9);
assert.equal(boxes.transact(s,'bag',boxId,'toy2',2,2,true),true);
assert.equal(s.ownedFurniture.find(q=>q.id===boxId).items[0].x,2);
assert.equal(boxes.transact(s,boxId,boxId,'toy2',0,1,true),true);
assert.equal(s.ownedFurniture.find(q=>q.id===boxId).items[0].y,1);
const unchanged=JSON.stringify(s);
assert.equal(boxes.transact(s,boxId,'bag','toy2',0,0,true),false);
assert.equal(boxes.transact(s,'bag',boxId,boxId,0,0,true),false);
assert.equal(JSON.stringify(s),unchanged);
assert.equal(boxes.transact(s,boxId,'bag','toy2',8,8,true),true);
s.inkItems.push({id:'ink-test',type:'brush',amount:50,location:'bag',bag:[1,2],x:9,y:0});
assert.equal(boxes.transact(s,'bag','bag','ink-test',9,2,true),true);
const inkBefore=JSON.stringify(s);
assert.equal(boxes.transact(s,'bag',boxId,'ink-test',0,0,true),false);
assert.equal(JSON.stringify(s),inkBefore);
console.log('OK exact inventory transactions');
