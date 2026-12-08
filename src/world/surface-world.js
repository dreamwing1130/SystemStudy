// Surface attachments are saved in parent-local coordinates, never projected into actor collision.
const surfaceWorld=(()=>{
 function shape(q){
   if(q.kind==='box'&&q.folded)return {kind:'box',folded:true,width:q.floor[0],depth:q.floor[1],height:.12};
   const e=furnitureCatalog.entries.find(i=>i.id===q.catalogId);
   if(e?.sizeClass!=='micro'||e.category!=='toy')return null;
   return {kind:'toy',toyIndex:e.toyIndex,width:e.footprint[0],depth:e.footprint[1],height:e.height};
 }
 function parent(id){return s.room==='study'?furniture.find(f=>f.instanceId===id):null}
 function eligible(){return s.ownedFurniture.filter(q=>q.location==='bag'&&shape(q))}
 function items(f,id){return s.ownedFurniture.filter(q=>q.location==='surface'&&q.parentId===f.instanceId&&(!id||q.surfaceId===id))}
 function position(f,id,q,x,y){const a=shape(q);return a&&furnitureGeometry.surfacePosition(f,id,{...a,x,y},GRID)}
 function place(itemId,parentId,surfaceId,x,y){
   const f=parent(parentId),q=f&&s.ownedFurniture.find(i=>i.id===itemId&&(i.location==='bag'||i.location==='surface'&&i.parentId===parentId));
   if(!f||!q||f.catalogId!=='desk-writing-001'||!position(f,surfaceId,q,x,y))return false;
   Object.assign(q,{location:'surface',parentId,surfaceId,localX:x,localY:y});delete q.x;delete q.y;save();return true;
 }
 function pickup(id,parentId){
   const f=parent(parentId),q=f&&items(f).find(i=>i.id===id);if(!q)return false;
   const p=storageRules.firstFit(boxInventory.bag(s),q);if(!p)return false;
   Object.assign(q,p,{location:'bag'});for(const key of ['parentId','surfaceId','localX','localY'])delete q[key];save();return true;
 }
 function projections(f){
   if(s.room!=='study'||!f.instanceId)return [];
   return items(f).flatMap(q=>{const a=shape(q),p=position(f,q.surfaceId,q,q.localX,q.localY);return a&&p?[{...a,...p,cols:a.width,rows:a.depth,y:p.y-p.elevation*GRID,localDepth:q.localY+a.depth,name:q.name}]:[]}).sort((a,b)=>a.elevation-b.elevation||a.localDepth-b.localDepth);
 }
 return {shape,eligible,items,position,place,pickup,projections};
})();
