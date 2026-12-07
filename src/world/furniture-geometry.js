// World-space rectangles derived independently from actor collision and placement masks.
const furnitureGeometry=(()=>{
 function cells(f,kind,grid){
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
     // Container internals retain their own coordinates; only room-space anchors rotate.
     containers:(spec.containers||[]).map(q=>q.anchor?{...q,anchor:rotateRect(q.anchor,w,d,k)}:{...q}),
     direction:['front','right','back','left'][k]};
 }
 return {cells,overlap,blocks,actorBlocks,rotateMatrix,rotateRect,orient};
})();
