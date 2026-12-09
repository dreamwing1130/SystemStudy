// Generic directional sprite layers. Art pixels are independent of logical collision.
const furnitureSprites=(()=>{
 const directions=['front','right','back','left'],layers=['shadow','back','interior','body','front','effect'];
 function definition(id,rotation=0){const spec=artManifest.sprites[id];if(!spec)return null;const direction=directions[((rotation%4)+4)%4],entry=spec.directions[direction];return entry?{...entry,direction}:null}
 function draw(f,ctx,attachments=()=>{}){
   const def=definition(f.catalogId,f.rotation||0);if(!def)return false;
   const records=layers.filter(k=>def.layers[k]).map(k=>({key:k,spec:def.layers[k],record:roomAssets.imageRecord(def.layers[k].path,i=>i.naturalWidth>0&&i.naturalHeight>0)}));
   if(!records.length||records.some(x=>x.record.status!=='ready'))return false;
   const scale=GRID/artManifest.pixelsPerTile,baseX=f.x,baseY=f.y+f.h;
   function layer(k){const x=records.find(x=>x.key===k);if(!x)return;const {anchor,flipX}=x.spec,img=x.record.image;ctx.save();ctx.translate(baseX,baseY);if(flipX)ctx.scale(-1,1);ctx.drawImage(img,-anchor[0]*scale,-anchor[1]*scale,img.naturalWidth*scale,img.naturalHeight*scale);ctx.restore()}
   // Surface contents are drawn between body and foreground. Until an asset has
   // a supported internal layering definition, use the existing vector fallback.
   for(const k of ['shadow','back','interior','body'])layer(k);
   attachments();
   for(const k of ['front','effect'])layer(k);
   return true;
 }
 function bounds(f){
   const def=definition(f.catalogId,f.rotation||0);if(!def)return undefined;
   const scale=GRID/artManifest.pixelsPerTile,baseY=f.y+f.h;
   let left=f.x,right=f.x+f.w,top=f.y,bottom=baseY;
   for(const key of layers){const l=def.layers[key];if(!l)continue;const size=artManifest.files?.[l.path]?.dimensions;
     if(!Array.isArray(size)||size.length!==2||!size.every(n=>Number.isFinite(n)&&n>0))return null;
     const x=l.flipX?f.x+(l.anchor[0]-size[0])*scale:f.x-l.anchor[0]*scale,y=baseY-l.anchor[1]*scale;
     left=Math.min(left,x);right=Math.max(right,x+size[0]*scale);top=Math.min(top,y);bottom=Math.max(bottom,y+size[1]*scale);
   }
   return {x:left,y:top,w:right-left,h:bottom-top};
 }
 return {definition,draw,bounds,directions,layers};
})();
