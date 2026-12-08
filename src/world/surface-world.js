// Surface attachments are saved in parent-local coordinates, never projected into actor collision.
const surfaceWorld=(()=>{
 const projectionCache=new WeakMap();let index=null,source=null,revision=0;
 function invalidate(){index=null;revision++}
 function attachments(){if(!index||source!==s.ownedFurniture){source=s.ownedFurniture;index=new Map();for(const q of source)if(q.location==='surface'){if(!index.has(q.parentId))index.set(q.parentId,[]);index.get(q.parentId).push(q)}revision++}return index}
 function shape(q){
   if(q.kind==='box')return {kind:'box',catalogId:'box-'+q.size+'-'+(q.folded?'folded':'open')+'-001',folded:q.folded,width:q.floor[0],depth:q.floor[1],height:q.folded?.12:.8,micro:q.folded};
   const e=furnitureCatalog.entries.find(i=>i.id===q.catalogId);
   if(!['micro','small'].includes(e?.sizeClass)||e.category!=='toy')return null;
   return {kind:'toy',catalogId:e.id,toyIndex:e.toyIndex,width:e.footprint[0],depth:e.footprint[1],height:e.height,micro:e.sizeClass==='micro'};
 }
 function parent(id){return s.room==='study'?furniture.find(f=>f.instanceId===id):null}
 function eligible(f){return s.ownedFurniture.filter(q=>q.location==='bag'&&shape(q)&&(f?.catalogId==='bookshelf-001'||shape(q).micro))}
 function items(f,id){const all=attachments().get(f.instanceId)||[];return id?all.filter(q=>q.surfaceId===id):all}
 function localRect(f,q){const a=shape(q);if(!a)return null;return furnitureGeometry.rotateRect({x:q.localX,y:q.localY,width:a.width,depth:a.depth,height:a.height},(f.baseSpace||f.space).width,(f.baseSpace||f.space).depth,f.rotation||0)}
 function orientedShape(f,q){const a=shape(q);return a&&((f.rotation||0)%2?{...a,width:a.depth,depth:a.width}:a)}
 function position(f,id,q,x,y){
   const a=orientedShape(f,q);if(!a||f.catalogId==='desk-writing-001'&&!a.micro)return null;
   const p=furnitureGeometry.surfacePosition(f,id,{...a,x,y},GRID);if(!p)return null;
   for(const other of items(f,id)){if(other.id===q.id)continue;const b=orientedShape(f,other),local=localRect(f,other);if(!b||!local||a.micro&&b.micro)continue;
     if(furnitureGeometry.overlap(p,{x:f.x+local.x*GRID,y:f.y+local.y*GRID,w:b.width*GRID,h:b.depth*GRID}))return null;
   }return p;
 }
 function place(itemId,parentId,surfaceId,x,y){
   const f=parent(parentId),q=f&&s.ownedFurniture.find(i=>i.id===itemId&&(i.location==='bag'||i.location==='surface'&&i.parentId===parentId));
   if(!f||!q||!['desk-writing-001','bookshelf-001'].includes(f.catalogId)||!position(f,surfaceId,q,x,y))return false;
   const a=orientedShape(f,q),local=furnitureGeometry.rotateRect({x,y,width:a.width,depth:a.depth},f.cols,f.rows,-(f.rotation||0));
   Object.assign(q,{location:'surface',parentId,surfaceId,localX:local.x,localY:local.y});delete q.x;delete q.y;invalidate();save();return true;
 }
 function pickup(id,parentId){
   const f=parent(parentId),q=f&&items(f).find(i=>i.id===id);if(!q)return false;
   const p=storageRules.firstFit(boxInventory.bag(s),q);if(!p)return false;
   Object.assign(q,p,{location:'bag'});for(const key of ['parentId','surfaceId','localX','localY'])delete q[key];invalidate();save();return true;
 }
 function projections(f,surfaceId){
   if(s.room!=='study'||!f.instanceId)return [];
   attachments();const signature=[revision,f.x,f.y,f.rotation,f.cols,f.rows,surfaceId].join('|');
   const prior=projectionCache.get(f);if(prior?.signature===signature&&prior.space===f.space)return prior.value;
   const value=items(f,surfaceId).flatMap(q=>{const a=orientedShape(f,q),local=localRect(f,q),p=local&&position(f,q.surfaceId,q,local.x,local.y);return a&&p?[{...a,...p,cols:a.width,rows:a.depth,y:p.y-p.elevation*GRID,localDepth:local.y+a.depth,rotation:f.rotation||0,name:q.name,itemId:q.id,surfaceId:q.surfaceId}]:[]}).sort((a,b)=>a.elevation-b.elevation||a.localDepth-b.localDepth);
   projectionCache.set(f,{signature,space:f.space,value});return value;
 }
 return {shape,eligible,items,position,place,pickup,projections,localRect,invalidate,get revision(){attachments();return revision}};
})();
