// Boxes share the existing backpack grid; no free boxes are granted on migration.
const boxInventory=(()=>{
 function init(s){if(!s.boxRack||typeof s.boxRack!=='object')s.boxRack={normal:0,large:0};if(!Number.isSafeInteger(s.boxSerial))s.boxSerial=0;return s}
 function bag(s){return {width:10,height:10,items:[...s.inkItems,...s.ownedFurniture].filter(q=>q.location==='bag')}}
 function replace(s,c){const byId=new Map(c.items.map(q=>[q.id,q]));s.inkItems=s.inkItems.map(q=>byId.get(q.id)||q);s.ownedFurniture=s.ownedFurniture.filter(q=>q.location!=='bag'||byId.has(q.id)).map(q=>byId.get(q.id)||q);for(const q of c.items)if(q.kind==='box'&&!s.ownedFurniture.some(i=>i.id===q.id))s.ownedFurniture.push(q)}
 function named(q){return {...q,location:'bag',name:(q.size==='large'?'大型':'普通')+'紙箱'+(q.folded?'（折疊）':'')}}
 function grant(s,size){init(s);const q=named(containerRules.box('box-'+(s.boxSerial+1),size));const next=containerRules.place(bag(s),q);if(next){s.boxSerial++;replace(s,next);return true}const rack=containerRules.rackChange(s.boxRack,size,1);if(!rack)return false;s.boxRack=rack;return true}
 function withdraw(s,size){init(s);const rack=containerRules.rackChange(s.boxRack,size,-1);if(!rack)return false;const q=named(containerRules.box('box-'+(s.boxSerial+1),size));const next=containerRules.place(bag(s),q);if(!next)return false;s.boxSerial++;replace(s,next);s.boxRack=rack;return true}
 function deposit(s,id){const q=s.ownedFurniture.find(i=>i.id===id&&i.location==='bag'&&i.kind==='box'&&i.folded&&!i.items.length);if(!q)return false;const rack=containerRules.rackChange(s.boxRack,q.size,1);if(!rack)return false;s.ownedFurniture=s.ownedFurniture.filter(i=>i!==q);s.boxRack=rack;return true}
 function fold(s,id){const q=s.ownedFurniture.find(i=>i.id===id&&i.location==='bag'&&i.kind==='box');if(!q)return false;const next=containerRules.fold(bag(s),id,!q.folded);if(!next)return false;next.items=next.items.map(i=>i.id===id?named(i):i);replace(s,next);return true}
 return {init,bag,grant,withdraw,deposit,fold};
})();
if(typeof module!=='undefined')module.exports=boxInventory;
