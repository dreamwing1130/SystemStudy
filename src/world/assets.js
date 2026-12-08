// Floor tile registry: one full image per 4x4 logical cells.
const roomAssets=(()=>{
 const pixelsPerTile=artManifest.pixelsPerTile;
 const specs=Object.freeze(artManifest.floors);
 const cache=new Map(),images=new Map();let revision=0,clock=0,used=new Set();const budget=48*1024*1024;
 function changed(){revision++;if(typeof wakeWorld==='function')wakeWorld()}
 function beginFrame(){used=new Set()}
 function endFrame(shopScene){
   // Floor handles may hold references; release them when leaving the study.
   if(shopScene)cache.clear();
   let bytes=stats().bytes;
   if(bytes<=budget&&images.size<=128)return;
   const pinned=new Set(used);for(const [id] of cache){const spec=specs[id];for(const p of [spec.path,...spec.variants])pinned.add(p)}
   for(const [path,r] of [...images].sort((a,b)=>a[1].last-b[1].last)){if(bytes<=budget&&images.size<=128)break;if(pinned.has(path)||r.status==='loading')continue;bytes-=r.status==='ready'?r.image.naturalWidth*r.image.naturalHeight*4:0;images.delete(path);r.image=null}
 }
 const url=path=>path+(artManifest.files[path]?'?v='+artManifest.files[path].revision:'');
 function imageRecord(path,valid){
   used.add(path);if(images.has(path)){const r=images.get(path);r.last=++clock;return r}
   const started=typeof performanceMonitor!=='undefined'?performanceMonitor.begin():null;const record={status:'loading',image:null,last:++clock};images.set(path,record);
   try{const image=new Image();record.image=image;
     image.onload=()=>{if(record.status==='loading')record.status=valid(image)?'ready':'failed';if(typeof performanceMonitor!=='undefined')performanceMonitor.end('asset load',started);changed()};
     image.onerror=()=>{record.status='failed';changed()};
     image.src=url(path);
     if(typeof setTimeout==='function')setTimeout(()=>{if(record.status==='loading'){record.status='failed';changed()}},10000);
   }catch{record.status='failed'}
   return record;
 }
 function load(id){
   if(cache.has(id))return cache.get(id);
   const spec=specs[id];if(!spec)return null;
   const valid=i=>i.naturalWidth>0&&i.naturalHeight>0;
   const variants=spec.variants.map(path=>imageRecord(path,valid));
   let fallback=null;const legacy={get status(){return fallback?.status||'idle'},get image(){return fallback?.image||null}};
   function ensureFallback(){if(!fallback)fallback=imageRecord(spec.path,valid);return fallback.status}
   const record={legacy,variants,get status(){return variants[0].status==='loading'?'loading':variants.some(v=>v.status==='ready')?'ready':variants.some(v=>v.status==='loading')?'loading':ensureFallback()}};
   cache.set(id,record);return record;
 }
 function tile(ctx,id,x,y,w,h,grid,clip=null){
   const spec=specs[id],record=load(id);
   if(!spec||record?.status!=='ready'||w<=0||h<=0||grid<=0)return false;
   const variants=record.variants.filter(v=>v.status==='ready');
   const step=4*grid;
   ctx.save();
   try{ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
     for(let row=Math.max(0,clip?Math.floor((clip.y-y)/step):0);row<Math.min(Math.ceil(h/step),clip?Math.ceil((clip.y+clip.h-y)/step):Math.ceil(h/step));row++)for(let col=Math.max(0,clip?Math.floor((clip.x-x)/step):0);col<Math.min(Math.ceil(w/step),clip?Math.ceil((clip.x+clip.w-x)/step):Math.ceil(w/step));col++){
       const dx=x+col*step,dy=y+row*step;
       if(variants.length){const n=((Math.imul(col+1,73856093)^Math.imul(row+1,19349663))>>>0)%variants.length;ctx.drawImage(variants[n].image,dx,dy,step,step);}
       else{ctx.drawImage(record.legacy.image,dx,dy,step,step);}
     }
     return true;
   }catch{return false}finally{ctx.restore()}
 }
 function stats(){return {count:images.size,bytes:[...images.values()].reduce((n,r)=>n+(r.status==='ready'?r.image.naturalWidth*r.image.naturalHeight*4:0),0)}}
 return {specs,load,tile,pixelsPerTile,url,stats,imageRecord,beginFrame,endFrame,get revision(){return revision}};
})();
roomAssets.load('floor-wood-001');
