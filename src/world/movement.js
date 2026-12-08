const PLAYER_COLLISION={width:2,depth:1};
function exitAligned(x){return Math.abs(x-(floor.x+floor.cols*GRID/2))<=GRID/2+1e-7}
function collision(x,y){performanceMonitor.count('collision queries');const hx=PLAYER_COLLISION.width*GRID/2,hy=PLAYER_COLLISION.depth*GRID/2;const eps=1e-7;return x<floor.x+hx-eps||x>floor.x+floor.cols*GRID-hx+eps||y<floor.y+hy-eps||y>floor.y+floor.rows*GRID-hy+(exitAligned(x)?GRID:0)+eps||furniture.some(f=>furnitureGeometry.actorBlocks(f,{x:x-hx,y:y-hy,w:hx*2,h:hy*2},GRID))}
// Use the same actor collision rules for all spawn paths, after furniture is loaded.
function safeSpawn(x=floor.x+floor.cols*GRID/2,y=floor.y+(floor.rows-3)*GRID){
 const preferred={x,y};
 const cells=[preferred];
 for(let row=0;row<floor.rows;row++)for(let col=1;col<floor.cols;col++)cells.push({x:floor.x+col*GRID,y:floor.y+(row+.5)*GRID});
 cells.sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y));
 const spot=cells.find(q=>!collision(q.x,q.y));
 if(!spot){$('room-hint').textContent='沒有安全出生格，請使用空間部署調整家具。';return false}
 px=spot.x;py=spot.y;return true;
}
let stepDistance=0,lastBump=-Infinity,gridStep=null,lastTickTime=null;
function contactFraction(x,y,dx,dy){
const hx=PLAYER_COLLISION.width*GRID/2,hy=PLAYER_COLLISION.depth*GRID/2;
const edgesX=[floor.x+hx,floor.x+floor.cols*GRID-hx,...furniture.flatMap(f=>furnitureGeometry.cells(f,'actor',GRID).flatMap(q=>[q.x-hx,q.x+q.w+hx]))],edgesY=[floor.y+hy,floor.y+floor.rows*GRID-hy,floor.y+floor.rows*GRID-hy+GRID,...furniture.flatMap(f=>furnitureGeometry.cells(f,'actor',GRID).flatMap(q=>[q.y-hy,q.y+q.h+hy]))];
const ts=[0,1];for(const [delta,start,edges] of [[dx,x,edgesX],[dy,y,edgesY]])if(Math.abs(delta)>1e-8)for(const edge of edges){const t=(edge-start)/delta;if(t>0&&t<1)ts.push(t)}
ts.sort((a,b)=>a-b);let best=0;for(let i=1;i<ts.length;i++){const t=ts[i],mid=(ts[i-1]+t)/2;if(collision(x+dx*mid,y+dy*mid)||collision(x+dx*t,y+dy*t))break;best=t}return best}
function finishGridStep(){if(gridStep){px=gridStep.x;py=gridStep.y;gridStep=null}}
function canGridStep(dx,dy){const x=dx*GRID,y=dy*GRID;if(contactFraction(px,py,x,y)<1-1e-8)return false;if(dx&&dy&&(contactFraction(px,py,x,0)<1-1e-8||contactFraction(px,py,0,y)<1-1e-8))return false;return true}
function movementSound(bump){try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{});const t=audio.currentTime,len=bump?.075:.045,o=audio.createOscillator(),g=audio.createGain();o.type=bump?'triangle':'sine';o.frequency.setValueAtTime(bump?145:230,t);o.frequency.exponentialRampToValueAtTime(bump?65:95,t+len);if(!settings.sfx)return;g.gain.setValueAtTime((bump?.3:.14)*settings.sfx/100,t);g.gain.exponentialRampToValueAtTime(.00001,t+len);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+len)}catch(e){}}
function nearPushable(){const hx=PLAYER_COLLISION.width*GRID/2,hy=PLAYER_COLLISION.depth*GRID/2;return furniture.some(f=>{if(f.sizeClass!=='medium'&&f.sizeClass!=='large')return false;const dx=Math.max(f.x-(px+hx),px-hx-f.x-f.w,0),dy=Math.max(f.y-(py+hy),py-hy-f.y-f.h,0);return Math.hypot(dx,dy)<GRID&&((dx<1e-7&&py+hy>f.y&&py-hy<f.y+f.h)||(dy<1e-7&&px+hx>f.x&&px-hx<f.x+f.w))})}
function tryFurnitureStep(dx,dy){if(dx&&dy)return false;const hx=PLAYER_COLLISION.width*GRID/2,hy=PLAYER_COLLISION.depth*GRID/2;const overlap=(a,b)=>a.x<b.x+b.w-1e-7&&a.x+a.w>b.x+1e-7&&a.y<b.y+b.h-1e-7&&a.y+a.h>b.y+1e-7;const actor={x:px-hx,y:py-hy,w:hx*2,h:hy*2};if(!grabbed){const front={...actor,x:actor.x+dx*GRID,y:actor.y+dy*GRID},back={...actor,x:actor.x-dx*GRID,y:actor.y-dy*GRID};grabbed=furniture.find(f=>overlap(front,f))||furniture.find(f=>overlap(back,f))||null}if(!grabbed||grabbed.sizeClass==='fixed'){grabbed=null;return false}const f=grabbed,tx=f.x+dx*GRID,ty=f.y+dy*GRID,next={...f,x:tx,y:ty},player={...actor,x:actor.x+dx*GRID,y:actor.y+dy*GRID};if(tx<floor.x||ty<floor.y||tx+f.w>floor.x+floor.cols*GRID||ty+f.h>floor.y+floor.rows*GRID||s.room==='study'&&ty+f.h>floor.y+(floor.rows-1)*GRID&&tx<floor.x+(floor.cols/2+1)*GRID&&tx+f.w>floor.x+(floor.cols/2-1)*GRID||furniture.some(g=>g!==f&&furnitureGeometry.floorBlocks(next,g,GRID))||furnitureGeometry.actorBlocks(next,player,GRID))return false;const ox=f.x,oy=f.y;f.x=tx;f.y=ty;if(collision(px+dx*GRID,py+dy*GRID)){f.x=ox;f.y=oy;return false}f.col=(tx-floor.x)/GRID;f.row=(ty-floor.y)/GRID;saveFurniture();return true}
$('grab-mobile').onpointerdown=e=>{e.preventDefault();$('grab-mobile').setPointerCapture(e.pointerId);grabHeld=true;$('grab-mobile').setAttribute('aria-pressed','true')};for(const ev of ['pointerup','pointercancel','lostpointercapture'])$('grab-mobile').addEventListener(ev,()=>{grabHeld=false;grabbed=null;$('grab-mobile').setAttribute('aria-pressed','false')});
function tick(now=performance.now()){performanceMonitor.frame(now);const dt=lastTickTime===null?1/60:Math.min(.05,Math.max(0,(now-lastTickTime)/1000));lastTickTime=now;playerMoving=false;if(!active&&!folderOpen&&!keyboardMenu&&$('intro-story').hidden){
let dx=(keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0),dy=(keys.has('ArrowDown')?1:0)-(keys.has('ArrowUp')?1:0);
if(Math.hypot(jx,jy)>.15){const angle=Math.round(Math.atan2(jy,jx)/(Math.PI/4))*Math.PI/4;dx+=Math.round(Math.cos(angle));dy+=Math.round(Math.sin(angle))}
dx=Math.sign(dx);dy=Math.sign(dy);let budget=144*dt;
for(let i=0;i<3&&budget>1e-8;i++){
if(!gridStep){if(!dx&&!dy)break;playerFacing=dy?(dy<0?'up':'down'):(dx<0?'left':'right');if(!(grabHeld?tryFurnitureStep(dx,dy):canGridStep(dx,dy))){if(now-lastBump>=350){movementSound(true);lastBump=now}break}gridStep={x:px+dx*GRID,y:py+dy*GRID}}
const vx=gridStep.x-px,vy=gridStep.y-py,d=Math.hypot(vx,vy),travel=Math.min(d,budget);if(d>1e-8){px+=vx*travel/d;py+=vy*travel/d;playerMoving=true;walkPhase+=travel*.23/2.4;stepDistance+=travel;if(stepDistance>=GRID*1.5){movementSound(false);stepDistance%=GRID*1.5}}budget-=travel;if(d-travel<1e-7){finishGridStep();if(s.spaceSigned&&playerFacing==='down'&&exitAligned(px)&&py>=floor.y+(floor.rows-.5)*GRID-1e-7){setSpaceRoom(s.room==='stationery'?'study':'stationery');break}}else break;
}
if(!playerMoving&&!dx&&!dy)stepDistance=GRID*1.5;
near=furniture.map(f=>({f,d:Math.hypot(Math.max(f.x-px,0,px-f.x-f.w),Math.max(f.y-py,0,py-f.y-f.h))})).sort((a,b)=>a.d-b.d).find(a=>a.d<22)?.f||null;$('interact').hidden=!near;$('interact').textContent=near?.icon||'✦'}$('tutorial-hint').hidden=!s.introSeen||!!s.shelfTutorialDone||!!active||folderOpen||keyboardMenu;$('grab-mobile').hidden=!!active||folderOpen||keyboardMenu||(!grabHeld&&!nearPushable());draw();if(performanceMonitor.enabled){const a=roomAssets.stats();performanceMonitor.gauge('asset count',a.count);performanceMonitor.gauge('asset bytes estimate',a.bytes);performanceMonitor.report(now)}requestAnimationFrame(tick)}
