// Whole-room deployment uses an isolated draft. Only a valid changed layout costs points.
const deploymentWorld=(()=>{
 const cost=100;let draft=null;
 const key=f=>f.itemId||f.boxId||f.instanceId;
 function snapshot(){return furniture.map(f=>({...f}))}
 function start(){if(s.room!=='study'||!s.spaceSigned||draft)return false;draft={original:snapshot(),items:snapshot()};return true}
 function items(){return draft?.items||[]}
 function movable(f){return !!key(f)&&(!!f.itemId||!!f.boxId||f.sizeClass!=='fixed')}
 function changed(){return !!draft&&draft.items.some((f,i)=>f.col!==draft.original[i].col||f.row!==draft.original[i].row||(f.rotation||0)!==(draft.original[i].rotation||0))}
 function valid(layout){
   return layout.every((f,i)=>Number.isInteger(f.col)&&Number.isInteger(f.row)&&f.col>=0&&f.row>=0&&f.col+f.cols<=floor.cols&&f.row+f.rows<=floor.rows&&
     !(f.row+f.rows>floor.rows-1&&f.col<floor.cols/2+1&&f.col+f.cols>floor.cols/2-1)&&
     layout.every((g,j)=>j<=i||!furnitureGeometry.floorBlocks(f,g,GRID)));
 }
 function move(id,col,row){
   if(!draft||!Number.isInteger(col)||!Number.isInteger(row))return false;
   const i=draft.items.findIndex(f=>key(f)===id&&movable(f));if(i<0)return false;
   const next=draft.items.map((f,j)=>j===i?{...f,col,row,x:floor.x+col*GRID,y:floor.y+row*GRID}:f);
   // Validate candidate position against all other items; old invalid layouts can be repaired.
   const f=next[i];
   if(col<0||row<0||col+f.cols>floor.cols||row+f.rows>floor.rows||row+f.rows>floor.rows-1&&col<floor.cols/2+1&&col+f.cols>floor.cols/2-1||next.some((g,j)=>j!==i&&furnitureGeometry.floorBlocks(f,g,GRID)))return false;
   draft.items=next;return true;
 }
 function rotate(id){
   if(!draft)return false;const i=draft.items.findIndex(f=>key(f)===id&&movable(f)&&f.space);if(i<0)return false;
   const next=draft.items.map((f,j)=>j===i?orientFurniture(f,(f.rotation||0)+1):f);
   if(!valid(next))return false;draft.items=next;return true;
 }
 function cancel(){draft=null}
 function commit(){
   if(!draft||s.room!=='study')return {ok:false,reason:'room'};
   if(!changed()){cancel();return {ok:true,charged:0}}
   if(!valid(draft.items))return {ok:false,reason:'layout'};
   if(s.points<cost)return {ok:false,reason:'balance'};
   // Verify all source instances before changing anything.
   if(draft.items.length!==furniture.length||draft.original.some((q,i)=>key(q)!==key(furniture[i])||q.col!==furniture[i].col||q.row!==furniture[i].row||(q.rotation||0)!==(furniture[i].rotation||0)))return {ok:false,reason:'stale'};
   const updates=[];
   for(const f of draft.items){
     const live=furniture.find(q=>key(q)===key(f));
     if(!live)return {ok:false,reason:'stale'};
     const item=f.itemId||f.boxId?s.ownedFurniture.find(q=>q.id===(f.itemId||f.boxId)&&q.location==='floor'):null;
     if((f.itemId||f.boxId)&&!item)return {ok:false,reason:'stale'};
     updates.push({f,live,item});
   }
   for(const {f,live,item} of updates){Object.assign(live,{col:f.col,row:f.row,x:f.x,y:f.y,rotation:f.rotation||0,space:f.space,baseSpace:f.baseSpace,cols:f.cols,rows:f.rows,w:f.w,h:f.h});if(item)Object.assign(item,{col:f.col,row:f.row,rotation:f.rotation||0})}
   s.points-=cost;cancel();boxWorld.sync();px=floor.x+floor.cols/2*GRID;py=floor.y+(floor.rows-.5)*GRID;playerFacing='up';near=null;saveFurniture();
   return {ok:true,charged:cost};
 }
 return {cost,key,start,items,movable,changed,valid,move,rotate,cancel,commit,get active(){return !!draft}};
})();
