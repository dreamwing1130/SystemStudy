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
 function localRect(f,q){const a=shape(q);if(!a)return null;return furnitureGeometry.rotateRect({x:q.localX,y:q.localY,width:a.width,depth:a.depth,height:a.height},(f.baseSpace||f.space).width,(f.baseSpace||f.space).depth,f.rotation||0)}
 function orientedShape(f,q){const a=shape(q);return a&&((f.rotation||0)%2?{...a,width:a.depth,depth:a.width}:a)}
 function position(f,id,q,x,y){const a=orientedShape(f,q);return a&&furnitureGeometry.surfacePosition(f,id,{...a,x,y},GRID)}
 function place(itemId,parentId,surfaceId,x,y){
   const f=parent(parentId),q=f&&s.ownedFurniture.find(i=>i.id===itemId&&(i.location==='bag'||i.location==='surface'&&i.parentId===parentId));
   if(!f||!q||f.catalogId!=='desk-writing-001'||!position(f,surfaceId,q,x,y))return false;
   const a=orientedShape(f,q),local=furnitureGeometry.rotateRect({x,y,width:a.width,depth:a.depth},f.cols,f.rows,-(f.rotation||0));
   Object.assign(q,{location:'surface',parentId,surfaceId,localX:local.x,localY:local.y});delete q.x;delete q.y;save();return true;
 }
 function pickup(id,parentId){
   const f=parent(parentId),q=f&&items(f).find(i=>i.id===id);if(!q)return false;
   const p=storageRules.firstFit(boxInventory.bag(s),q);if(!p)return false;
   Object.assign(q,p,{location:'bag'});for(const key of ['parentId','surfaceId','localX','localY'])delete q[key];save();return true;
 }
 function projections(f){
   if(s.room!=='study'||!f.instanceId)return [];
   return items(f).flatMap(q=>{const a=orientedShape(f,q),local=localRect(f,q),p=local&&position(f,q.surfaceId,q,local.x,local.y);return a&&p?[{...a,...p,cols:a.width,rows:a.depth,y:p.y-p.elevation*GRID,localDepth:local.y+a.depth,rotation:f.rotation||0,name:q.name}]:[]}).sort((a,b)=>a.elevation-b.elevation||a.localDepth-b.localDepth);
 }
 return {shape,eligible,items,position,place,pickup,projections,localRect};
})();
