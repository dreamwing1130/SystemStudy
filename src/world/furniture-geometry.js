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
 return {cells,overlap,blocks,actorBlocks};
})();
