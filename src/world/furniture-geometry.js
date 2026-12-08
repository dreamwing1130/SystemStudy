// World-space rectangles derived independently from actor collision and placement masks.
const furnitureGeometry=(()=>{
 const cellCache=new WeakMap();
 function cells(f,kind,grid){
   let entry=cellCache.get(f);if(!entry||entry.space!==f.space||entry.x!==f.x||entry.y!==f.y||entry.w!==f.w||entry.h!==f.h||entry.cols!==f.cols||entry.rows!==f.rows||entry.grid!==grid){entry={space:f.space,x:f.x,y:f.y,w:f.w,h:f.h,cols:f.cols,rows:f.rows,grid,values:new Map()};cellCache.set(f,entry)}
   if(!entry.values.has(kind))entry.values.set(kind,buildCells(f,kind,grid));return entry.values.get(kind);
 }
 function buildCells(f,kind,grid){
   const spec=f.space,mask=kind==='actor'?spec?.collision:spec?.cover;
   if(!spec||!Array.isArray(mask)||!mask.length||spec.width!==f.cols||spec.depth!==f.rows)return [{x:f.x,y:f.y,w:f.w,h:f.h}];
   const step=spec.step*grid,out=[];
   for(let y=0;y<mask.length;y++)for(let x=0;x<mask[y].length;x++){
     if(kind==='actor'?!mask[y][x]:mask[y][x])continue;
     const w=Math.min(step,f.w-x*step),h=Math.min(step,f.h-y*step);
     if(w>0&&h>0)out.push({x:f.x+x*step,y:f.y+y*step,w,h});
   }
   return out;
 }
 function overlap(a,b){return a.x<b.x+b.w-1e-7&&a.x+a.w>b.x+1e-7&&a.y<b.y+b.h-1e-7&&a.y+a.h>b.y+1e-7}
 function blocks(a,b,grid){return cells(a,'placement',grid).some(x=>cells(b,'placement',grid).some(y=>overlap(x,y)))}
 function actorBlocks(f,actor,grid){return cells(f,'actor',grid).some(x=>overlap(x,actor))}
 // Vertical extents use logical grid units; ground footprint stays in world units.
 function contains(a,b){return b.x>=a.x-1e-7&&b.y>=a.y-1e-7&&b.x+b.w<=a.x+a.w+1e-7&&b.y+b.h<=a.y+a.h+1e-7}
 function under(parent,child,grid){
   if(parent===child||!Number.isFinite(child.height)||child.height<0||!overlap(parent,child))return false;
   const bottom=child.elevation||0;
   return bottom===0&&(parent.space?.clearances||[]).some(q=>child.height<=q.height+1e-7&&contains({x:parent.x+q.x*grid,y:parent.y+q.y*grid,w:q.width*grid,h:q.depth*grid},child));
 }
 function floorBlocks(a,b,grid){
   if(!overlap(a,b))return false;
   if(under(a,b,grid)||under(b,a,grid))return false;
   if((a.micro||a.folded&&a.kind==='box')&&(b.micro||b.folded&&b.kind==='box'))return false;
   return true;
 }
 function surfacePosition(parent,surfaceId,local,grid){
   const q=parent.space?.surfaces?.find(i=>i.id===surfaceId);
   if(!q||![local.x,local.y,local.width,local.depth,local.height].every(Number.isFinite)||local.width<=0||local.depth<=0||local.height<0)return null;
   const step=q.step||.5;
   if([local.x,local.y,local.width,local.depth].some(n=>Math.abs(n/step-Math.round(n/step))>1e-7))return null;
   if(!contains({x:q.x,y:q.y,w:q.width,h:q.depth},{x:local.x,y:local.y,w:local.width,h:local.depth})||Number.isFinite(q.clearance)&&local.height>q.clearance+1e-7)return null;
   return {x:parent.x+local.x*grid,y:parent.y+local.y*grid,w:local.width*grid,h:local.depth*grid,elevation:q.z};
 }
 function renderQueue(objects,grid){
   const sorted=objects.map((q,i)=>({q,i})).sort((a,b)=>(a.q.depthKey??a.q.y+a.q.h)-(b.q.depthKey??b.q.y+b.q.h)||a.i-b.i).map(a=>a.q);
   // Under-table objects must be behind the table's legs and front edge, regardless of their own foot depth.
   for(const q of objects){if(q.player)continue;const parent=objects.find(p=>!p.player&&under(p,q,grid));if(!parent)continue;const i=sorted.indexOf(q),j=sorted.indexOf(parent);if(i>j){sorted.splice(i,1);sorted.splice(j,0,q)}}
   return sorted;
 }
 // Rotation is clockwise in floor coordinates (x right, y down).
 function turns(n){if(!Number.isInteger(n))throw new RangeError('invalid rotation');return ((n%4)+4)%4}
 function rotateMatrix(matrix,n=1){
   let out=matrix.map(row=>row.slice());
   for(let i=0;i<turns(n);i++)out=out[0].map((_,x)=>out.map(row=>row[x]).reverse());
   return out;
 }
 function rotateRect(rect,width,depth,n=1){
   let out={...rect},w=width,d=depth;
   for(let i=0;i<turns(n);i++){
     out={...out,x:d-out.y-out.depth,y:out.x,width:out.depth,depth:out.width};
     [w,d]=[d,w];
   }
   return out;
 }
 function orient(spec,n=0){
   const k=turns(n),w=spec.width,d=spec.depth;
   return {...spec,width:k%2?d:w,depth:k%2?w:d,
     cover:rotateMatrix(spec.cover,k),collision:rotateMatrix(spec.collision,k),
     surfaces:(spec.surfaces||[]).map(q=>rotateRect(q,w,d,k)),
     clearances:(spec.clearances||[]).map(q=>rotateRect(q,w,d,k)),
     // Container internals retain their own coordinates; only room-space anchors rotate.
     containers:(spec.containers||[]).map(q=>q.anchor?{...q,anchor:rotateRect(q.anchor,w,d,k)}:{...q}),
     direction:['front','right','back','left'][k]};
 }
 return {cells,overlap,blocks,actorBlocks,rotateMatrix,rotateRect,orient,under,floorBlocks,surfacePosition,renderQueue};
})();
