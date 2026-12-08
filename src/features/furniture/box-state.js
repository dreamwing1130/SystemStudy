// Boxes share the existing backpack grid; no free boxes are granted on migration.
const boxInventory=(()=>{
 function init(s){if(!s.boxRack||typeof s.boxRack!=='object')s.boxRack={normal:0,large:0};if(!Number.isSafeInteger(s.boxSerial))s.boxSerial=0;return s}
 function bag(s){return {width:10,height:10,items:[...s.inkItems,...s.ownedFurniture].filter(q=>q.location==='bag')}}
 function replace(s,c){const byId=new Map(c.items.map(q=>[q.id,q]));s.inkItems=s.inkItems.map(q=>byId.get(q.id)||q);s.ownedFurniture=s.ownedFurniture.filter(q=>q.location!=='bag'||byId.has(q.id)).map(q=>byId.get(q.id)||q);for(const q of c.items)if(q.kind==='box'&&!s.ownedFurniture.some(i=>i.id===q.id))s.ownedFurniture.push(q)}
 function seen(s,q){const id='box-'+q.size+'-'+(q.folded?'folded':'open')+'-001';if(!Array.isArray(s.furnitureHistory))s.furnitureHistory=[];if(!s.furnitureHistory.includes(id))s.furnitureHistory.push(id)}
 function named(q){return {...q,location:'bag',name:(q.size==='large'?'大型':'普通')+'紙箱'+(q.folded?'（折疊）':'')}}
 function grant(s,size){init(s);const q=named(containerRules.box('box-'+(s.boxSerial+1),size));const next=containerRules.place(bag(s),q);if(next){s.boxSerial++;replace(s,next);seen(s,q);return true}const rack=containerRules.rackChange(s.boxRack,size,1);if(!rack)return false;s.boxRack=rack;seen(s,q);return true}
 function withdraw(s,size){init(s);const rack=containerRules.rackChange(s.boxRack,size,-1);if(!rack)return false;const q=named(containerRules.box('box-'+(s.boxSerial+1),size));const next=containerRules.place(bag(s),q);if(!next)return false;s.boxSerial++;replace(s,next);s.boxRack=rack;seen(s,q);return true}
 function deposit(s,id){const q=s.ownedFurniture.find(i=>i.id===id&&i.location==='bag'&&i.kind==='box'&&i.folded&&!i.items.length);if(!q)return false;const rack=containerRules.rackChange(s.boxRack,q.size,1);if(!rack)return false;s.ownedFurniture=s.ownedFurniture.filter(i=>i!==q);s.boxRack=rack;return true}
 function fold(s,id){const q=s.ownedFurniture.find(i=>i.id===id&&i.location==='bag'&&i.kind==='box');if(!q)return false;const next=containerRules.fold(bag(s),id,!q.folded);if(!next)return false;next.items=next.items.map(i=>i.id===id?named(i):i);replace(s,next);seen(s,next.items.find(i=>i.id===id));return true}
 function move(s,boxId,itemId,into){
   const box=s.ownedFurniture.find(q=>q.id===boxId&&q.location==='bag'&&containerRules.active(q));if(!box)return false;
   const inside=containerRules.interior(box),backpack=bag(s);
   // Ink is still managed by the existing consumption system; do not hide it in boxes yet.
   if(into&&!s.ownedFurniture.some(q=>q.id===itemId&&q.location==='bag'))return false;
   const tx=into?containerRules.transfer(backpack,inside,itemId,{inside:true}):containerRules.transfer(inside,backpack,itemId);
   if(!tx)return false;
   const nextBag=into?tx.from:tx.to,nextInside=into?tx.to:tx.from;
   const items=nextBag.items.map(q=>q.id===boxId?{...q,items:nextInside.items}:q);
   const old=s.ownedFurniture;
   const byId=new Map(old.map(q=>[q.id,q]));
   for(const q of inside.items)byId.set(q.id,q);
   s.ownedFurniture=[...old.filter(q=>q.location!=='bag'),...items.filter(q=>byId.has(q.id)).map(q=>({...q,location:'bag'}))];
   return true;
 }
 return {init,bag,grant,withdraw,deposit,fold,move};
})();
if(typeof module!=='undefined')module.exports=boxInventory;
