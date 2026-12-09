// Versioned save validation. Unknown fields survive; unsafe data is rejected, not silently erased.
const saveSchema=(()=>{
 const version=1, object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
 const integer=v=>Number.isSafeInteger(v)&&v>=0, finite=v=>typeof v==='number'&&Number.isFinite(v);
 const types=['ballpoint','fountain','quill','brush','typewriter','universal'];
 const assert=(ok,path)=>{if(!ok)throw Error('Invalid save: '+path)};
 const optional=(v,test,path)=>{if(v!==undefined)assert(test(v),path)};
 const string=v=>typeof v==='string', glyph=v=>string(v)&&v.length>0;
 const dims=v=>Array.isArray(v)&&v.length===2&&v.every(n=>integer(n)&&n>0&&n<=10);
 const coords=(q,w,h)=>integer(q.x)&&integer(q.y)&&dims(q.bag)&&q.x+q.bag[0]<=w&&q.y+q.bag[1]<=h;
 function nonOverlap(items,w,h,path){for(let i=0;i<items.length;i++){const a=items[i];assert(coords(a,w,h),path+' position');for(let j=0;j<i;j++){const b=items[j];assert(!(a.x<b.x+b.bag[0]&&a.x+a.bag[0]>b.x&&a.y<b.y+b.bag[1]&&a.y+a.bag[1]>b.y),path+' overlap')}}}
 function migrate(data,defaults,books){
   assert(object(data),'root');const old=data.saveVersion??0;assert(integer(old)&&old<=version,'version');
   const d={...defaults,...data};
   // v0 had no schema number. Keep the old ink field until the existing physical-ink migration runs.
   if(old===0&&data.inks===undefined&&data.ink!==undefined)delete d.inks;
   d.saveVersion=version;
   for(const k of ['points','total'])assert(integer(d[k]),k);
   optional(d.ink,integer,'ink');if(d.inks!==undefined){assert(object(d.inks),'inks');for(const k of types)optional(d.inks[k],integer,'inks.'+k)}
   assert(object(d.inv)&&Object.values(d.inv).every(integer),'inv');
   optional(d.dipGlyphs,v=>object(v)&&Object.entries(v).every(([c,n])=>glyph(c)&&integer(n)&&n<=(d.inv[c]||0)),'dip glyphs');
   optional(d.dipClicks,n=>integer(n)&&n<5,'dip clicks');
   assert(Array.isArray(d.unlocked)&&d.unlocked.length>0&&d.unlocked.every(i=>integer(i)&&i<books.length)&&new Set(d.unlocked).size===d.unlocked.length,'unlocked');
   assert(integer(d.selected)&&d.unlocked.includes(d.selected),'selected');
   assert(Array.isArray(d.pos)&&d.pos.length<=books.length&&d.pos.every((n,i)=>integer(n)&&n<=books[i].lines.length),'pos');
   d.pos=books.map((_,i)=>d.pos[i]??0);
   assert(['study','stationery'].includes(d.room),'room');
   assert(object(d.storeCart)&&Object.values(d.storeCart).every(n=>integer(n)&&n<=99),'storeCart');
   optional(d.invOrder,v=>object(v)&&Object.values(v).every(integer),'invOrder');optional(d.invSeq,integer,'invSeq');
   const catalog=typeof furnitureCatalog==='undefined'?null:new Map(furnitureCatalog.entries.map(e=>[e.id,e]));
   const ids=new Set();
   function id(q,path){assert(object(q)&&glyph(q.id)&&!ids.has(q.id),path+' id');ids.add(q.id)}
   const ink=d.inkItems??[];assert(Array.isArray(ink),'inkItems');
   for(const q of ink){id(q,'ink');assert(types.includes(q.type)&&integer(q.amount)&&q.amount>0&&dims(q.bag)&&['bag','desk','legacy'].includes(q.location),'ink item')}
   const owned=d.ownedFurniture??[];assert(Array.isArray(owned),'ownedFurniture');
   function item(q,nested=false){id(q,'furniture');assert(dims(q.bag),'item size');assert(nested||['bag','floor','surface'].includes(q.location),'item location');
     if(q.kind==='box'){assert(['normal','large'].includes(q.size)&&typeof q.folded==='boolean'&&Array.isArray(q.items)&&Array.isArray(q.floor)&&q.floor.length===2&&q.floor.every(n=>finite(n)&&n>0),'box');assert(!q.folded||!q.items.length,'folded contents');assert(!nested||q.folded,'nested box');for(const i of q.items)item(i,true);if(!q.folded)nonOverlap(q.items,q.size==='large'?5:3,q.size==='large'?5:3,'box')}
     else {assert(glyph(q.catalogId),'catalogId');if(catalog)assert(catalog.get(q.catalogId)?.category==='toy','unknown portable catalogId')}
     if(!nested&&q.location==='floor')assert(integer(q.col)&&integer(q.row)&&q.col<16&&q.row<16&&q.room==='study','floor position');
     if(!nested&&q.location==='surface')assert(glyph(q.parentId)&&glyph(q.surfaceId)&&finite(q.localX)&&finite(q.localY)&&q.localX>=0&&q.localY>=0,'surface position');
     optional(q.rotation,n=>integer(n)&&n<4,'rotation');
   }
   for(const q of owned)item(q);
   nonOverlap([...ink,...owned].filter(q=>q.location==='bag'),10,10,'bag');
   optional(d.boxRack,v=>object(v)&&['normal','large'].every(k=>v[k]===undefined||integer(v[k])),'boxRack');
   optional(d.furniturePositions,v=>object(v)&&Object.values(v).every(q=>object(q)&&integer(q.col)&&integer(q.row)&&q.col<16&&q.row<16&&(q.rotation===undefined||integer(q.rotation)&&q.rotation<4)),'furniturePositions');
   for(const k of ['pendingFurniture','deliveredFurniture'])if(d[k]!==undefined){assert(Array.isArray(d[k]),k);for(const q of d[k]){id(q,k);assert(glyph(q.catalogId),k+' catalog');if(catalog)assert(['medium','large'].includes(catalog.get(q.catalogId)?.sizeClass),k+' catalog type');if(k==='deliveredFurniture')assert(integer(q.col)&&integer(q.row)&&q.col<16&&q.row<16&&(q.rotation===undefined||integer(q.rotation)&&q.rotation<4),k+' position')}}
   // Check surface ownership and canonical local bounds when the furniture catalog is available.
   if(catalog){const parents=new Map(['desk-writing-001','bookshelf-001','lamp-floor-001'].map(id=>['study-'+id,id]));for(const q of d.deliveredFurniture||[])parents.set(q.id,q.catalogId);
     for(const q of owned.filter(q=>q.location==='surface')){const e=catalog.get(parents.get(q.parentId)),surface=e?.space?.surfaces?.find(x=>x.id===q.surfaceId);const shape=q.kind==='box'?{footprint:q.floor,height:q.folded?.12:.8}:catalog.get(q.catalogId);assert(surface&&shape&&q.localX>=surface.x&&q.localY>=surface.y&&q.localX+shape.footprint[0]<=surface.x+surface.width+1e-7&&q.localY+shape.footprint[1]<=surface.y+surface.depth+1e-7&&(!Number.isFinite(surface.clearance)||shape.height<=surface.clearance),'surface geometry');}
     for(const q of owned.filter(q=>q.location==='floor')){const dim=q.kind==='box'?q.floor:catalog.get(q.catalogId).footprint;const [w,h]=(q.rotation||0)%2?[dim[1],dim[0]]:dim;assert(q.col+w<=16&&q.row+h<=16,'floor extent')}
   }
   // Derive serial lower bounds to avoid reusing existing identifiers after legacy migration.
   d.inkSerial=Math.max(integer(d.inkSerial)?d.inkSerial:0,0,...[...ids].map(id=>/^(ink|toy)-\d+$/.test(id)?Number(id.split('-')[1]):0));
   d.boxSerial=Math.max(integer(d.boxSerial)?d.boxSerial:0,0,...[...ids].map(id=>/^box-\d+$/.test(id)?Number(id.slice(4)):0));
   optional(d.pen,p=>p==='dip'||types.slice(0,5).includes(p),'pen');
   if(d.penStates!==undefined){assert(object(d.penStates),'penStates');for(const [k,p] of Object.entries(d.penStates)){assert(object(p),'pen '+k);optional(p.board,Array.isArray,k+' board');
     if(k==='ballpoint'){optional(p.board,v=>v.every(q=>q===null||object(q)&&glyph(q.c)),'pair board');if(p.mahjong?.version===3){const m=p.mahjong;assert([m.hand,m.wall].every(a=>Array.isArray(a)&&a.every(glyph))&&Array.isArray(m.targets)&&m.targets.every(glyph)&&(m.draw===null||glyph(m.draw))&&integer(m.size)&&Array.isArray(m.river)&&m.river.every(glyph),'mahjong')}}
     if(['fountain','quill','brush'].includes(k)){assert(Array.isArray(p.board)&&Array.isArray(p.selected)&&Array.isArray(p.tray),'extra pen');assert(p.selected.every(i=>integer(i)&&i<p.board.length),'selected cells');
       if(k==='quill'&&p.layoutVersion===4)assert(p.board.every(a=>Array.isArray(a)&&a.length<=4&&a.every(glyph)),'quill board');
       if(k==='fountain'&&p.layoutVersion===2)assert(p.board.every(q=>q===null||glyph(q)),'fountain board');
       if(k==='brush'&&p.layoutVersion===3)assert(p.board.every(q=>q===null||object(q)&&['char','stroke'].includes(q.kind)&&glyph(q.c)&&(!q.sources||Array.isArray(q.sources)&&q.sources.every(t=>types.includes(t)))),'brush board');
     }
   }}
   if(d.notebook!==undefined){const n=d.notebook;assert(object(n)&&Array.isArray(n.entries)&&n.entries.every(q=>object(q)&&string(q.text))&&string(n.draft)&&integer(n.earned),'notebook')}
   return d;
 }
 return {version,migrate};
})();
if(typeof module!=='undefined')module.exports=saveSchema;
