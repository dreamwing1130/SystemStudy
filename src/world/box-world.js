// Runtime scene objects are projections of saved box instances.
const boxWorld=(()=>{
 function sync(){
   for(let i=studyFurniture.length-1;i>=0;i--)if(studyFurniture[i].kind==='box')studyFurniture.splice(i,1);
   if(s.room==='study')for(let i=furniture.length-1;i>=0;i--)if(furniture[i].kind==='box')furniture.splice(i,1);
   for(const q of s.ownedFurniture.filter(q=>q.kind==='box'&&q.location==='floor'&&q.room==='study')){
     const [cols,rows]=q.floor, f={kind:'box',boxId:q.id,name:q.name,icon:'▣',ids:[],sizeClass:'fixed',cols,rows,height:q.folded?.12:.8,folded:q.folded,col:q.col,row:q.row,x:floor.x+q.col*GRID,y:floor.y+q.row*GRID,w:cols*GRID,h:rows*GRID};
     if(q.folded)f.space={width:cols,depth:rows,step:.5,collision:[Array(Math.ceil(cols*2)).fill(false)],cover:[Array(Math.ceil(cols*2)).fill(true)]};
     studyFurniture.push(f);if(s.room==='study')furniture.push(f);
   }
 }
 function valid(q,col,row){
   if(s.room!=='study'||!Number.isInteger(col)||!Number.isInteger(row))return false;
   const [w,h]=q.floor;if(col<0||row<0||col+w>16||row+h>16||row+h>15)return false;
   const rect={x:floor.x+col*GRID,y:floor.y+row*GRID,w:w*GRID,h:h*GRID};
   if(Math.abs(rect.x+rect.w/2-px)>3*GRID||Math.abs(rect.y+rect.h/2-py)>3*GRID)return false;
   const actor={x:px-GRID,y:py-GRID/2,w:2*GRID,h:GRID};
   return (q.folded||!furnitureGeometry.overlap(rect,actor))&&!furniture.some(f=>furnitureGeometry.floorBlocks({...rect,kind:'box',folded:q.folded,height:q.folded?.12:.8},f,GRID));
 }
 function place(id,col,row){const q=s.ownedFurniture.find(i=>i.id===id&&i.kind==='box'&&i.location==='bag');if(!q||!valid(q,col,row))return false;Object.assign(q,{location:'floor',room:'study',col,row});delete q.x;delete q.y;sync();save();return true}
 function pickup(id){const q=s.ownedFurniture.find(i=>i.id===id&&i.kind==='box'&&i.location==='floor'&&i.room===s.room);if(!q)return false;const pos=storageRules.firstFit(boxInventory.bag(s),q);if(!pos)return false;Object.assign(q,pos,{location:'bag'});delete q.room;delete q.col;delete q.row;sync();save();return true}
 return {sync,valid,place,pickup};
})();
boxWorld.sync();
