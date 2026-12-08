// Whole-room deployment uses an isolated draft. Only a valid changed layout costs points.
const deploymentWorld=(()=>{
 const cost=100;let draft=null;
 const key=f=>f.itemId||f.boxId||f.instanceId;
 function snapshot(){return furniture.map(f=>({...f}))}
 function start(){if(s.room!=='study'||!s.spaceSigned||draft)return false;draft={original:snapshot(),items:snapshot()};return true}
 function startDelivery(ids){if(s.room!=='stationery'||!s.spaceSigned||draft||!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length)return false;const records=ids.map(id=>s.pendingFurniture.find(q=>q.id===id));if(records.some(q=>!q||!deliveredFurniture(q)))return false;const original=sceneFurniture.get('study').map(f=>({...f}));draft={delivery:true,original,items:[...original],pending:records.map(q=>({...q}))};for(const q of records){const f=deliveredFurniture({...q,col:0,row:0});let placed=false;for(let row=0;row<16&&!placed;row++)for(let col=0;col<16&&!placed;col++){const candidate={...f,col,row,x:floor.x+col*GRID,y:floor.y+row*GRID};if(valid([...draft.items,candidate],16,16)){draft.items.push(candidate);placed=true}}if(!placed){cancel();return false}}return true}
 function items(){return draft?.items||[]}
 function movable(f){if(draft?.delivery)return draft.pending.some(q=>q.id===key(f));return !!key(f)&&(!!f.itemId||!!f.boxId||f.sizeClass!=='fixed')}
 function changed(){return !!draft&&(draft.delivery||draft.items.some((f,i)=>f.col!==draft.original[i].col||f.row!==draft.original[i].row||(f.rotation||0)!==(draft.original[i].rotation||0)))}
 function valid(layout,cols=draft?.delivery?16:floor.cols,rows=draft?.delivery?16:floor.rows){
   return layout.every((f,i)=>Number.isInteger(f.col)&&Number.isInteger(f.row)&&f.col>=0&&f.row>=0&&f.col+f.cols<=cols&&f.row+f.rows<=rows&&
     !(f.row+f.rows>rows-1&&f.col<cols/2+1&&f.col+f.cols>cols/2-1)&&
     layout.every((g,j)=>j<=i||!furnitureGeometry.floorBlocks(f,g,GRID)));
 }
 function candidate(id,col,row){
   if(!draft||!Number.isInteger(col)||!Number.isInteger(row))return false;
   const i=draft.items.findIndex(f=>key(f)===id&&movable(f));if(i<0)return false;
   const next=draft.items.map((f,j)=>j===i?{...f,col,row,x:floor.x+col*GRID,y:floor.y+row*GRID}:f);
   // Validate candidate position against all other items; old invalid layouts can be repaired.
   const f=next[i],cols=draft.delivery?16:floor.cols,rows=draft.delivery?16:floor.rows;
   if(col<0||row<0||col+f.cols>cols||row+f.rows>rows||row+f.rows>rows-1&&col<cols/2+1&&col+f.cols>cols/2-1||next.some((g,j)=>j!==i&&furnitureGeometry.floorBlocks(f,g,GRID)))return false;
   return next;
 }
 function canMove(id,col,row){return !!candidate(id,col,row)}
 function move(id,col,row){const next=candidate(id,col,row);if(!next)return false;draft.items=next;return true}
 function rotate(id){
   if(!draft)return false;const i=draft.items.findIndex(f=>key(f)===id&&movable(f)&&f.space);if(i<0)return false;
   const next=draft.items.map((f,j)=>j===i?orientFurniture(f,(f.rotation||0)+1):f);
   if(!valid(next))return false;draft.items=next;return true;
 }
 function cancel(){draft=null}
 function commit(){return mutateGame('furniture.deploy',['furniture','inventory','points'],commitCommand,{accepted:r=>r.ok&&r.changed!==false})}
 function commitCommand(){
   if(draft?.delivery)return commitDelivery();
   if(!draft||s.room!=='study')return {ok:false,reason:'room'};
   if(!changed()){cancel();return {ok:true,charged:0,changed:false}}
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
   s.points-=cost;cancel();boxWorld.sync();safeSpawn(floor.x+floor.cols/2*GRID,floor.y+(floor.rows-.5)*GRID);playerFacing='up';near=null;saveFurniture();
   return {ok:true,charged:cost};
 }
 function commitDelivery(){
   if(s.room!=='stationery'||!valid(draft.items))return {ok:false,reason:'layout'};
   if(draft.pending.some(q=>!s.pendingFurniture.some(p=>p.id===q.id&&p.catalogId===q.catalogId))||sceneFurniture.get('study').length!==draft.original.length||draft.original.some((q,i)=>key(q)!==key(sceneFurniture.get('study')[i])||q.col!==sceneFurniture.get('study')[i].col||q.row!==sceneFurniture.get('study')[i].row||(q.rotation||0)!==(sceneFurniture.get('study')[i].rotation||0)))return {ok:false,reason:'stale'};
   const added=draft.items.filter(f=>draft.pending.some(q=>q.id===key(f)));
   // Stage box awards against a copy; no packaging or furniture is lost on failure.
   const next=JSON.parse(JSON.stringify(s));for(const f of added){if(!boxInventory.grant(next,f.sizeClass==='large'?'large':'normal'))return {ok:false,reason:'space'};next.deliveredFurniture.push({id:f.deliveryId,catalogId:f.catalogId,col:f.col,row:f.row,rotation:f.rotation||0});next.pendingFurniture=next.pendingFurniture.filter(q=>q.id!==f.deliveryId)}
   Object.assign(s,next);sceneFurniture.get('study').push(...added);cancel();setSpaceRoom('study');safeSpawn(floor.x+floor.cols/2*GRID,floor.y+(floor.rows-.5)*GRID);playerFacing='up';save();return {ok:true,charged:0};
 }
 return {cost,key,start,startDelivery,items,movable,changed,valid,canMove,move,rotate,cancel,commit,get delivery(){return !!draft?.delivery},get active(){return !!draft}};
})();
