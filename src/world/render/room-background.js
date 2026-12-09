// Cache the static room at the actual backing-pixel scale. Dynamic actors and guides stay separate.
let roomLayer=null,roomChunks=null;
const BACKGROUND_PIXELS=4000000,CHUNK_PIXELS=512;
function releaseRoomLayer(){if(roomLayer){roomLayer.layer.width=roomLayer.layer.height=0;roomLayer=null}}
function releaseRoomChunks(){if(roomChunks){for(const c of roomChunks.entries.values())c.layer.width=c.layer.height=0;roomChunks=null}}
function drawRoomLayer(shopScene,pixelScale,view){
 const key=[shopScene,pixelScale,floor.x,floor.y,floor.cols,floor.rows,bounds.left,bounds.right,bounds.bottom,wall.y,shopScene?'shop':roomAssets.load('floor-wood-001').status].join('|');
 const width=bounds.right-bounds.left,height=bounds.bottom-wall.y;
 const bw=Math.ceil(width*pixelScale),bh=Math.ceil(height*pixelScale);
 // Extremely large canvases fall back to direct rendering rather than wasting memory.
 if(bw*bh>BACKGROUND_PIXELS||bw<1||bh<1){releaseRoomLayer();drawRoomChunks(shopScene,pixelScale,view,key,bw,bh);return}
 releaseRoomChunks();
 if(roomLayer?.key!==key){
   releaseRoomLayer();
   const layer=document.createElement('canvas');layer.width=bw;layer.height=bh;
   const p=layer.getContext('2d');p.setTransform(pixelScale,0,0,pixelScale,-bounds.left*pixelScale,-wall.y*pixelScale);p.imageSmoothingEnabled=true;p.imageSmoothingQuality='high';
   drawRoomBackground(p,shopScene);roomLayer={key,layer,pixelScale};
 }
 performanceMonitor.gauge('background bytes',bw*bh*4);ctx.drawImage(roomLayer.layer,bounds.left,wall.y,bw/pixelScale,bh/pixelScale);
}
// Chunk boundaries use integer backing pixels so adjacent canvases meet at the same world coordinate.
function drawRoomChunks(shopScene,pixelScale,view,key,bw,bh){
 if(!view||bw<1||bh<1||!Number.isFinite(bw*bh)){releaseRoomChunks();performanceMonitor.gauge('background bytes',0);drawRoomBackground(ctx,shopScene);return}
 if(roomChunks?.key!==key){releaseRoomChunks();roomChunks={key,entries:new Map()}}
 const entries=roomChunks.entries,x0=Math.max(0,Math.floor((view.x-bounds.left)*pixelScale/CHUNK_PIXELS)),y0=Math.max(0,Math.floor((view.y-wall.y)*pixelScale/CHUNK_PIXELS)),x1=Math.min(Math.ceil(bw/CHUNK_PIXELS)-1,Math.floor((view.x+view.w-bounds.left)*pixelScale/CHUNK_PIXELS)),y1=Math.min(Math.ceil(bh/CHUNK_PIXELS)-1,Math.floor((view.y+view.h-wall.y)*pixelScale/CHUNK_PIXELS));
 const needed=[];let pixels=0;
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const left=x*CHUNK_PIXELS,top=y*CHUNK_PIXELS,w=Math.min(CHUNK_PIXELS,bw-left),h=Math.min(CHUNK_PIXELS,bh-top);if(w>0&&h>0){needed.push({id:x+','+y,left,top,w,h});pixels+=w*h}}
 if(pixels>BACKGROUND_PIXELS){releaseRoomChunks();performanceMonitor.gauge('background bytes',0);drawRoomBackground(ctx,shopScene,view);return}
 const keep=new Set(needed.map(q=>q.id));
 for(const [id,c] of entries)if(!keep.has(id)){c.layer.width=c.layer.height=0;entries.delete(id)}
 for(const q of needed){
   let entry=entries.get(q.id);
   const x=bounds.left+q.left/pixelScale,y=wall.y+q.top/pixelScale,w=q.w/pixelScale,h=q.h/pixelScale;
   if(!entry){const layer=document.createElement('canvas');layer.width=q.w;layer.height=q.h;const p=layer.getContext('2d');p.setTransform(pixelScale,0,0,pixelScale,-bounds.left*pixelScale-q.left,-wall.y*pixelScale-q.top);p.imageSmoothingEnabled=true;p.imageSmoothingQuality='high';drawRoomBackground(p,shopScene,{x,y,w,h});entry={layer};entries.set(q.id,entry)}
   ctx.drawImage(entry.layer,x,y,w,h);
 }
 performanceMonitor.gauge('background bytes',pixels*4);
}
function drawRoomBackground(ctx,shopScene,clip=null){
 function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
 rect(bounds.left,floor.y,bounds.right-bounds.left,bounds.bottom-floor.y,'#795941');
rect(floor.x,floor.y,floor.cols*GRID,floor.rows*GRID,shopScene?'#c9bca4':'#d4ad79');
if(shopScene||!roomAssets.tile(ctx,'floor-wood-001',floor.x,floor.y,floor.cols*GRID,floor.rows*GRID,GRID,clip))for(let r=Math.max(0,clip?Math.floor((clip.y-floor.y)/GRID):0);r<Math.min(floor.rows,clip?Math.ceil((clip.y+clip.h-floor.y)/GRID):floor.rows);r++){for(let c=Math.max(0,clip?Math.floor((clip.x-floor.x)/GRID):0);c<Math.min(floor.cols,clip?Math.ceil((clip.x+clip.w-floor.x)/GRID):floor.cols);c++){const xx=floor.x+c*GRID,yy=floor.y+r*GRID;rect(xx,yy,GRID,GRID,(shopScene?['#dfd3bc','#d5c6ac','#dcd0b8']:['#d9b581','#d4ad79','#d6b17c'])[(r*7+c*11)%3]);rect(xx,yy+GRID-ART_UNIT,GRID,ART_UNIT,'#b88e5d');if((c+r%2)%3===0)rect(xx,yy,ART_UNIT,GRID,'#b88e5d');rect(xx+2,yy+2,GRID-4,.4,'#f0d2a244')}}
const ww=bounds.right-bounds.left;rect(bounds.left,wall.y,ww,WALL_ROWS*GRID,shopScene?'#cbd4c6':'#e5d9b8');rect(bounds.left,wall.y,ww,3,'#9d8060');rect(bounds.left,wall.y+3,ww,4,'#f6e9cc');for(let c=0;c<floor.cols;c++){rect(floor.x+c*GRID,wall.y+9,.5,WALL_ROWS*GRID-23,'#d1c3a0')}
rect(bounds.left,floor.y-15,ww,15,'#a68b68');rect(bounds.left,floor.y-15,ww,2,'#f0d4a4');rect(bounds.left,floor.y-3,ww,3,'#74563e');rect(bounds.left,floor.y,14,bounds.bottom-floor.y,'#a48765');rect(bounds.left+11,floor.y,3,bounds.bottom-floor.y,'#74563e');rect(bounds.right-14,floor.y,14,bounds.bottom-floor.y,'#a48765');rect(bounds.right-14,floor.y,3,bounds.bottom-floor.y,'#74563e');const edge=floor.y+floor.rows*GRID,exitX=floor.x+(floor.cols/2-1.5)*GRID,exitW=3*GRID;rect(bounds.left,edge,ww,GRID+12,'#171512');rect(bounds.left,edge,exitX-bounds.left,12,'#89684c');rect(exitX+exitW,edge,bounds.right-exitX-exitW,12,'#89684c');rect(exitX,edge,exitW,GRID,shopScene?'#d5c6ac':'#d4ad79');rect(exitX,edge+GRID,exitW,3,'#89684c');rect(exitX,edge,1,GRID,'#89684c');rect(exitX+exitW-1,edge,1,GRID,'#89684c');
}

