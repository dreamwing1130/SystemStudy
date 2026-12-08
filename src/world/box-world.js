// Shared ground placement for portable toys and cardboard boxes.
const boxWorld=(()=>{
 function shape(q){
   if(q.kind==='box')return {kind:'box',folded:q.folded,width:q.floor[0],depth:q.floor[1],height:q.folded?.12:.8,micro:q.folded,catalogId:'box-'+q.size+'-'+(q.folded?'folded':'open')+'-001'};
   const e=furnitureCatalog.entries.find(i=>i.id===q.catalogId);
   if(e?.category!=='toy'||!['micro','small'].includes(e.sizeClass))return null;
   return {kind:'toy',width:e.footprint[0],depth:e.footprint[1],height:e.height,micro:e.sizeClass==='micro',toyIndex:e.toyIndex,catalogId:e.id};
 }
 function projection(q,col=q.col,row=q.row){
   const a=shape(q);if(!a)return null;
   const {width:cols,depth:rows}=a,step=.5,mask=Array.from({length:Math.ceil(rows/step)},()=>Array(Math.ceil(cols/step)).fill(!a.micro));
   return orientFurniture({...a,itemId:q.id,boxId:q.kind==='box'?q.id:undefined,name:q.name,icon:'▣',ids:[],sizeClass:'fixed',cols,rows,col,row,x:floor.x+col*GRID,y:floor.y+row*GRID,w:cols*GRID,h:rows*GRID,space:{width:cols,depth:rows,step,collision:mask,cover:mask.map(row=>row.map(v=>!v))}},Number.isInteger(q.rotation)?q.rotation:0);
 }
 function sync(){
   for(const list of [studyFurniture,...(s.room==='study'?[furniture]:[])])for(let i=list.length-1;i>=0;i--)if(list[i].itemId||list[i].boxId)list.splice(i,1);
   for(const q of s.ownedFurniture.filter(q=>q.location==='floor'&&q.room==='study')){
     const f=projection(q);if(!f||!Number.isFinite(f.col)||!Number.isFinite(f.row))continue;
     studyFurniture.push(f);if(s.room==='study')furniture.push(f);
   }
 }
 function valid(q,col,row){
   if(s.room!=='study'||!Number.isInteger(col)||!Number.isInteger(row))return false;
   const f=projection(q,col,row);if(!f||col<0||row<0||col+f.cols>16||row+f.rows>15)return false;
   if(Math.abs(f.x+f.w/2-px)>3*GRID||Math.abs(f.y+f.h/2-py)>3*GRID)return false;
   const actor={x:px-GRID,y:py-GRID/2,w:2*GRID,h:GRID};
   return (f.micro||!furnitureGeometry.overlap(f,actor))&&!furniture.some(g=>furnitureGeometry.floorBlocks(f,g,GRID));
 }
 function place(id,col,row){const q=s.ownedFurniture.find(i=>i.id===id&&i.location==='bag');if(!q||!valid(q,col,row))return false;Object.assign(q,{location:'floor',room:'study',col,row});delete q.x;delete q.y;sync();save();return true}
 function pickup(id){const q=s.ownedFurniture.find(i=>i.id===id&&i.location==='floor'&&i.room===s.room);if(!q||!shape(q))return false;const pos=storageRules.firstFit(boxInventory.bag(s),q);if(!pos)return false;Object.assign(q,pos,{location:'bag'});delete q.room;delete q.col;delete q.row;sync();save();return true}
 return {shape,projection,sync,valid,place,pickup};
})();
boxWorld.sync();
// Initial load must include portable ground objects before checking the player.
if(collision(px,py))safeSpawn(px,py);
