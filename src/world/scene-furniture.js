// One live collection per room. Active views reference that collection, never a synchronized copy.
const sceneFurnitureRules=(()=>{
 function create(study,stationery){
   const rooms={study,stationery};
   let active='study';
   function select(room){if(!Object.hasOwn(rooms,room))throw new RangeError('unknown room');active=room;return rooms[room]}
   function get(room=active){if(!Object.hasOwn(rooms,room))throw new RangeError('unknown room');return rooms[room]}
   function replacePortable(projected){const items=rooms.study;for(let i=items.length-1;i>=0;i--)if(items[i].itemId||items[i].boxId)items.splice(i,1);items.push(...projected);return items}
   function capture(state){
     const items=rooms.study;
     for(const f of items){if(!f.deliveryId)continue;const q=state.deliveredFurniture.find(q=>q.id===f.deliveryId);if(q)Object.assign(q,{col:f.col,row:f.row,rotation:f.rotation||0})}
     state.furniturePositions=Object.fromEntries(items.filter(f=>!f.itemId&&!f.boxId&&!f.deliveryId).map(f=>[f.name,{col:f.col,row:f.row,rotation:f.rotation||0}]));
     return state.furniturePositions;
   }
   return {select,get,replacePortable,capture,get active(){return active}};
 }
 return {create};
})();
if(typeof module!=='undefined')module.exports=sceneFurnitureRules;
