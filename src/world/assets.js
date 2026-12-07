// Shared raster asset registry. Loading failures never block procedural rendering.
const roomAssets=(()=>{
 const specs=Object.freeze({'floor-wood-001':Object.freeze({path:'assets/furniture/floor-wood-001/tile.png',tiles:[4,4]})});
 const cache=new Map();
 const pixelsPerTile=128;
 function load(id){
   if(cache.has(id))return cache.get(id);
   const spec=specs[id];if(!spec)return null;
   const record={status:'loading',image:null};cache.set(id,record);
   try{const image=new Image();record.image=image;
     image.onload=()=>{record.status=image.naturalWidth>0&&image.naturalHeight>0&&image.naturalWidth===image.naturalHeight?'ready':'failed'};
     image.onerror=()=>{record.status='failed'};
     image.src=spec.path;
     if(typeof setTimeout==='function')setTimeout(()=>{if(record.status==='loading')record.status='failed'},10000);
   }catch{record.status='failed'}
   return record;
 }
 function tile(ctx,id,x,y,w,h,grid){
   const spec=specs[id],record=load(id);
   if(!spec||record?.status!=='ready'||w<=0||h<=0||grid<=0)return false;
   const tw=spec.tiles[0]*grid,th=spec.tiles[1]*grid;
   ctx.save();
   try{ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
     for(let dy=0;dy<h;dy+=th)for(let dx=0;dx<w;dx+=tw)ctx.drawImage(record.image,x+dx,y+dy,tw,th);
     return true;
   }catch{record.status='failed';return false}finally{ctx.restore()}
 }
 return {specs,load,tile,pixelsPerTile};
})();
roomAssets.load('floor-wood-001');
