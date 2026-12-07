// Floor tile registry: one logical cell per draw, with legacy atlas fallback.
const roomAssets=(()=>{
 const pixelsPerTile=128;
 const specs=Object.freeze({'floor-wood-001':Object.freeze({path:'assets/furniture/floor-wood-001/tile.png',variants:['assets/furniture/floor-wood-001/tile01.png',... [1,2,3,4].map(n=>'assets/furniture/floor-wood-001/tile-0'+n+'.png')],tiles:[4,4]})});
 const cache=new Map();
 function imageRecord(path,valid){
   const record={status:'loading',image:null};
   try{const image=new Image();record.image=image;
     image.onload=()=>{if(record.status==='loading')record.status=valid(image)?'ready':'failed'};
     image.onerror=()=>{record.status='failed'};
     image.src=path;
     if(typeof setTimeout==='function')setTimeout(()=>{if(record.status==='loading')record.status='failed'},10000);
   }catch{record.status='failed'}
   return record;
 }
 function load(id){
   if(cache.has(id))return cache.get(id);
   const spec=specs[id];if(!spec)return null;
   const legacy=imageRecord(spec.path,i=>i.naturalWidth>0&&i.naturalHeight>0);
   const variants=spec.variants.map(path=>imageRecord(path,i=>i.naturalWidth>0&&i.naturalHeight>0));
   const record={legacy,variants,get status(){return variants.some(v=>v.status==='ready')||legacy.status==='ready'?'ready':variants.some(v=>v.status==='loading')?'loading':legacy.status}};
   cache.set(id,record);return record;
 }
 function tile(ctx,id,x,y,w,h,grid){
   const spec=specs[id],record=load(id);
   if(!spec||record?.status!=='ready'||w<=0||h<=0||grid<=0)return false;
   const variants=record.variants.filter(v=>v.status==='ready');
   ctx.save();
   try{ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
     for(let row=0;row<Math.ceil(h/grid);row++)for(let col=0;col<Math.ceil(w/grid);col++){
       const dx=x+col*grid,dy=y+row*grid;
       if(variants.length){const n=((Math.imul(col+1,73856093)^Math.imul(row+1,19349663))>>>0)%variants.length;ctx.drawImage(variants[n].image,dx,dy,grid,grid);}
       else{const image=record.legacy.image,sw=image.naturalWidth/spec.tiles[0],sh=image.naturalHeight/spec.tiles[1];ctx.drawImage(image,col%spec.tiles[0]*sw,row%spec.tiles[1]*sh,sw,sh,dx,dy,grid,grid);}
     }
     return true;
   }catch{return false}finally{ctx.restore()}
 }
 return {specs,load,tile,pixelsPerTile};
})();
roomAssets.load('floor-wood-001');
