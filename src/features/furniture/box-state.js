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
 function grid(s,id){
   if(id==='bag')return bag(s);
   const q=s.ownedFurniture.find(i=>i.id===id&&i.location==='bag'&&containerRules.active(i));return q?containerRules.interior(q):null;
 }
 function transact(s,fromId,toId,itemId,x,y,apply=false){
   const from=grid(s,fromId),to=grid(s,toId);if(!from||!to)return false;
   const item=from.items.find(q=>q.id===itemId);if(!item)return false;
   if(toId!=='bag'&&(itemId===toId||containerRules.active(item)||item.items?.length||s.inkItems.some(q=>q.id===itemId)))return false;
   const same=fromId===toId,tx=same?containerRules.reposition(from,itemId,x,y):containerRules.transfer(from,to,itemId,{inside:toId!=='bag',pos:{x,y}});
   if(!tx)return false;if(!apply)return true;
   const grids=new Map(same?[[fromId,tx]]:[[fromId,tx.from],[toId,tx.to]]);
   const nextBag=grids.get('bag')||bag(s);
   const bagItems=nextBag.items.map(q=>grids.has(q.id)?{...q,items:grids.get(q.id).items.map(i=>({...i,location:'box'}))}:q);
   const inkIds=new Set(s.inkItems.map(q=>q.id)),byId=new Map(bagItems.map(q=>[q.id,q]));
   s.inkItems=s.inkItems.map(q=>q.location==='bag'?{...byId.get(q.id),location:'bag'}:q);
   s.ownedFurniture=[...s.ownedFurniture.filter(q=>q.location!=='bag'),...bagItems.filter(q=>!inkIds.has(q.id)).map(q=>({...q,location:'bag'}))];
   return true;
 }
 function move(s,boxId,itemId,into){
   const fromId=into?'bag':boxId,toId=into?boxId:'bag',from=grid(s,fromId),to=grid(s,toId);
   if(!from||!to)return false;const item=from.items.find(q=>q.id===itemId);if(!item)return false;
   for(let y=0;y<to.height;y++)for(let x=0;x<to.width;x++)if(transact(s,fromId,toId,itemId,x,y,true))return true;return false;
 }
 return {init,bag,grant,withdraw,deposit,fold,move,grid,transact};
})();
if(typeof module!=='undefined')module.exports=boxInventory;
