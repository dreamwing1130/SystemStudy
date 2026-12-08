function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function block(x,y,w,h,z,top,front){rect(x,y-z,w,h,top);rect(x,y+h-z,w,z,front);rect(x+w-5,y-z,5,h,'#0002')}
// Art grid is independent of placement and collision. Local coordinates are 1/16 tile.
const ART_UNIT=GRID/16;
function drawFurniture(f,ctx=canvas.getContext('2d')){if(!f.preview&&furnitureSprites.draw(f,ctx,()=>{for(const q of surfaceWorld.projections(f))drawFurniture(q,ctx)}))return true;ctx.save();ctx.translate(f.x,f.y);ctx.scale(ART_UNIT,ART_UNIT);const w=f.cols*16,d=f.rows*16,z=f.height*16,base=d;
function rr(x,y,w,h,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
function ellipse(x,y,rx,ry,c){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill()}
function line(x,y,x2,y2,c,width=1){ctx.strokeStyle=c;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke()}
ellipse(w/2,base-2,w/2,5,'#50362122');
function toy(x,y,i,scale=1){ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);const colors=['#e3bc62','#a77d59','#e4d5c9','#829b91','#b78a62','#8d9da8'];const c=colors[i%6];if(i%6<3){ellipse(0,2,5,5,c);ellipse(0,-4,4,4,c);if(i%6===0){ellipse(4,-3,3,1.5,'#bc793e');ellipse(1,-5,.7,.8,'#493a32')}else{ellipse(-3,-8,1.8,i%6===2?5:2,c);ellipse(3,-8,1.8,i%6===2?5:2,c);ellipse(-1.5,-4,.6,.7,'#493a32');ellipse(1.5,-4,.6,.7,'#493a32');ellipse(0,-2,1,.7,'#78584b')}}else if(i%6===3){rr(-7,-4,14,7,1,c);rr(-6,-8,5,5,1,'#a97750');ellipse(-4,4,2,2,'#59483a');ellipse(4,4,2,2,'#59483a')}else if(i%6===4){rr(-5,-3,10,5,2,c);rr(2,-8,4,7,1,c);line(-4,1,-4,5,'#79543b',2);line(3,1,3,5,'#79543b',2);line(-7,5,7,5,'#79543b',2)}else{rr(-5,-7,10,10,1,'#514b43');for(let a=0;a<3;a++)for(let b=0;b<3;b++)rr(-4+a*3,-6+b*3,2.5,2.5,.3,['#b76b5c','#d8b55f','#829c82'][(a+b)%3])}ctx.restore()}
if(f.kind==='box'){rr(0,base-z,w,z,1,'#9a7049');rr(1,-z,w-2,d,1,'#d8b586');rr(2,base-z+2,w-4,Math.max(1,z-3),1,'#bb8e5e');line(w/2,-z,w/2,d-z,'#ead1a6',2);}
else if(f.kind==='delivery'){rr(0,base-z,w,z,1,'#987451');rr(0,-z,w,d,1,'#d3b48a');const count=f.preview?3:Math.min(3,s.pendingFurniture?.length||0);for(let i=0;i<count;i++){const xx=3+i*(w-5)/3;rr(xx,-z+3,(w-12)/3,d-6,1,'#b88757');line(xx+4,-z+3,xx+4,d-z-3,'#e9cda1',2)}}
else if(f.kind==='boxRack'){rr(0,-z,w,d+z,2,'#674b35');rr(3,-z+3,w-6,d+z-6,1,'#a17a52');for(let tier=0;tier<3;tier++){const y=-z+5+tier*(z+d-7)/3;for(let i=0;i<3;i++){rr(5+i*(w-10)/3,y+2,(w-14)/3,4,1,'#d8b586');line(6+i*(w-10)/3,y+4,4+(i+1)*(w-10)/3,y+4,'#ac8157')}rr(2,y+8,w-4,2,0,'#5d4634')}}
else if(f.kind==='toy'){toy(w/2,base-5,Number(f.toyIndex)||0,Math.min(w/16,2))}
else if(f.kind==='island'){rr(0,-z,w,d+z,2,'#684e38');rr(2,-z+2,w-4,d-4,2,'#d0ad81');rr(3,d-z,w-6,z-2,1,'#98724f');line(3,d/2-z,w-3,d/2-z,'#73543c',2);for(let i=0;i<8;i++){const x=9+i*(w-18)/7;for(const y of [d/4-z,3*d/4-z]){if(f.category==='toys')toy(x,y,i,.7);else{rr(x-3,y-5,6,10,1,f.category==='pens'?'#718b9a':f.category==='traditional'?'#615c50':'#879a87');rr(x-2,y-6,4,2,1,'#e0c8a0')}}}}
else if(f.kind==='portal'){
  rr(1,-z,w-2,z+d,1,'#614936');rr(4,-z+4,w-8,z-4,1,'#a99067');
  rr(7,-z+6,w-14,z-11,1,s.room==='stationery'?'#5e7767':'#668275');
  rr(w-11,-z+z/2,3,3,2,'#e1cb88');rr(3,base-2,w-6,3,1,'#c9ab7c');
  rr(w/2-10,-z-5,20,6,1,'#eee2c1');
  ctx.fillStyle='#5c5540';ctx.textAlign='center';ctx.font='bold 5px sans-serif';ctx.fillText(s.room==='stationery'?'書房':'文具',w/2,-z-.5);
}else if(f.kind==='shelf'){
  rr(0,-z,w,d+z,2,'#5e4938');rr(3,-z+3,w-6,z+d-7,1,'#9f7952');
  const palette=f.category==='pens'?['#41667e','#d7c8a7','#879aa3']:f.category==='traditional'?['#2e3742','#51433c','#b99b6a']:f.category==='typewriter'?['#56695f','#a09a87','#343c38']:['#eee6c9','#a4b2a4','#bfa38b'];
  for(let tier=0;tier<3;tier++){
    const yy=-z+8+tier*14;
    rr(6,yy,w-12,16,1,'#d5b28b');
    for(let i=0;i<6;i++){
      const xx=10+i*(w-18)/6;
      if(f.category==='toys'){toy(xx+3,yy+9,i,.7)}else if(f.category==='pens'){
        rr(xx+1,yy+3,4,11,2,palette[i%3]);rr(xx+2,yy+1,2,3,1,'#d1d8d2');
      }else if(f.category==='traditional'){
        if(i%2===0){rr(xx,yy+4,7,10,2,'#526674');rr(xx+1,yy+2,5,3,1,'#c8b6a1')}
        else{rr(xx+1,yy+2,6,12,1,'#303030');line(xx+2,yy+5,xx+6,yy+5,'#c8a76c')}
      }else if(f.category==='equipment'){
        rr(xx,yy+3,3,12,1,'#344f65');rr(xx+4,yy+5,5,10,1,'#a78b55');
      }else if(f.category==='typewriter'){
        rr(xx,yy+6,9,7,1,'#52635a');ellipse(xx+2,yy+8,2,2,'#31393d');ellipse(xx+7,yy+8,2,2,'#31393d')
      }else{rr(xx,yy+4,8,10,1,palette[i%3]);line(xx+1,yy+7,xx+7,yy+7,'#ffffff99')}
    }
    rr(3,yy+15,w-6,3,1,'#6c503c');
  }
  rr(2,base-5,w-4,5,1,'#72543d');
}else if(f.kind==='counter'){
  rr(2,-z+5,w-4,d+z-6,2,'#648174');rr(0,-z,w,d,2,'#d9c6a4');
  rr(4,-z+4,w-8,d-8,1,'#c2d1bc');
  rr(w-23,-z+3,18,12,1,'#465e54');rr(w-21,-z+1,14,9,1,'#d3dfbe');
  for(let i=0;i<4;i++)rr(9+i*5,d-z-4,3,3,1,'#856e55');
}else if(f.name==='書寫檯'||f.name==='文具訂購'){
const order=f.name==='文具訂購',wood=order?'#647d70':'#98653f',edge=order?'#40594d':'#6b442c',top=order?'#a3b2a0':'#c79b69';
const thickness=TABLE_TOP_THICKNESS*16,leg=TABLE_LEG_HEIGHT*16;
for(const x of [4,w-8])rr(x,-z+thickness,4,leg,1,edge);
for(const x of [3,w-8]){rr(x,d-z+thickness,5,leg,1,edge);rr(x,base-1,5,1,0,'#4d3c30')}
rr(-.5,-z-.5,w+1,d+thickness+1,2,edge);rr(0,-z,w,d,1,top);rr(0,d-z,w,thickness,1,wood);line(3,-z+2,w-3,-z+2,'#ffffff55');
if(!(f.rotation||0)){rr(w-19,d-z+thickness,16,4,1,wood);line(w-14,d-z+thickness+2,w-8,d-z+thickness+2,'#e2c7a0',1);}
if(order){rr(7,-z+5,w-14,19,2,'#43594f');rr(9,-z+7,w-18,12,1,'#dce5c9');for(let i=0;i<3;i++)rr(9+i*5,-z+21,3,2,1,'#c8bca0')}
else{ctx.save();ctx.translate(0,-z);const r=f.rotation||0;if(r===1)ctx.translate(w,0);if(r===2)ctx.translate(w,d);if(r===3)ctx.translate(0,d);ctx.rotate(r*Math.PI/2);ctx.translate(0,z);rr(10,-z+6,25,19,1,'#9d794f');rr(9,-z+5,25,18,1,'#fff0d1');line(21,-z+6,21,-z+22,'#c9b99a');for(let i=0;i<3;i++){line(12,-z+10+i*4,18,-z+10+i*4,'#c3b395');line(24,-z+10+i*4,31,-z+10+i*4,'#c3b395')}rr(36,-z+7,2,16,1,'#424e56');rr(40,-z+5,6,8,2,'#65564b');rr(41,-z+4,4,2,1,'#b9a58d');ctx.restore()}
}else if(f.name==='書櫃'&&(f.rotation||0)!==0){rr(-.5,-z-.5,w+1,d+z+1,2,'#4f392c');rr(0,-z,w,d+z,1,'#986d49');rr(2,-z+2,w-4,d-2,1,'#b88a5d');rr(3,d-z,w-6,z-4,1,'#a47b54');for(let x=6;x<w-4;x+=12)line(x,d-z+2,x,d-5,'#855d40',1);rr(0,d-5,w,5,1,'#72503a');
}else if(f.name==='書櫃'){
rr(-.5,-z-.5,w+1,d+z+1,2,'#4f392c');rr(0,-z,w,d+z,1,'#6b442e');rr(2,-z+2,w-4,d-2,1,'#b88a5d');const top=-z+d;rr(4,top,w-8,z-5,1,'#48352a');const colors=['#a96756','#79917c','#d1b477','#71899a','#b88b68'];
for(let r=0;r<3;r++){let y=top+2+r*19;let x=6;for(let i=0;i<8;i++){let bw=4+(i%2),bh=10+((i*7+r*3)%5);if(x+bw>w-5)break;rr(x,y+15-bh,bw,bh,1,colors[(i+r)%colors.length]);line(x+1,y+13,x+bw-1,y+13,'#e9d4aa88');x+=bw+1}rr(3,y+15,w-6,3,1,'#a5764d')}
if(f.instanceId){ctx.save();ctx.scale(1/ART_UNIT,1/ART_UNIT);ctx.translate(-f.x,-f.y);for(const q of surfaceWorld.projections(f))drawFurniture(q,ctx);ctx.restore();for(let r=0;r<3;r++)rr(3,top+17+r*19,w-6,3,1,'#a5764d')}rr(0,base-5,w,5,1,'#8a5d3d');line(3,top,3,base-5,'#c39465',2);line(w-3,top,w-3,base-5,'#4e3528',2);
}else{
ellipse(w/2,base-3,7,4,'#73563d');ellipse(w/2,base-5,6,3,'#a78558');rr(w/2-1, -z+10,2,z+base-15,1,'#846744');line(w/2,-z+11,w/2,base-7,'#c2a477');
ctx.fillStyle=lit?'#f5d991':'#918776';ctx.beginPath();ctx.moveTo(w/2-6,-z);ctx.lineTo(w/2+6,-z);ctx.lineTo(w/2+10,-z+13);ctx.lineTo(w/2-10,-z+13);ctx.closePath();ctx.fill();ellipse(w/2,-z+13,10,2,lit?'#e9bc6c':'#736c61');if(lit){const g=ctx.createRadialGradient(w/2,-z+14,0,w/2,-z+14,25);g.addColorStop(0,'#ffe5a333');g.addColorStop(1,'#ffe5a300');ellipse(w/2,-z+14,25,25,g)}
}ctx.restore()}
let playerFacing="down",playerMoving=false,walkPhase=0;
function drawPlayer(){if(!s.spaceSigned){ctx.save();ctx.translate(px,py-8+Math.sin(performance.now()/350)*1.5);const g=ctx.createRadialGradient(0,0,1,0,0,13);g.addColorStop(0,'#fff');g.addColorStop(.45,'#fff5cf');g.addColorStop(1,'#ffe6a000');ctx.fillStyle=g;ctx.fillRect(-13,-13,26,26);ctx.strokeStyle='#fff8dc';ctx.lineWidth=.7;ctx.beginPath();ctx.ellipse(0,0,9,3,-.5,0,Math.PI*2);ctx.stroke();ctx.restore();return}
const phase=playerMoving?Math.floor(walkPhase/1.5)%4:0,step=phase===1?2:phase===3?-2:0,bob=step?0.6:0;
const side=playerFacing==='left'||playerFacing==='right',back=playerFacing==='up';
ctx.save();ctx.translate(px,py);ctx.fillStyle='#493b382b';ctx.beginPath();ctx.ellipse(0,7,8,3,0,0,Math.PI*2);ctx.fill();ctx.translate(0,-bob);ctx.scale(playerFacing==='left'?-1:1,1);
function shape(points,fill,stroke='#55483e',width=.65){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.lineJoin='round';ctx.stroke()}
function oval(x,y,rx,ry,fill){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill()}
const skin='#f2d0a7',hair='#655044',shirt='#79a6b2',dark='#405b6a';
for(const k of [-1,1]){const x=side?k*1.5:k*3,dx=side?k*step:0,dy=side?0:k*step;shape([[x-1.8,0],[x+1.8,0],[x+dx+1.8,5+dy],[x+dx-1.8,5+dy]],dark);oval(x+dx+(side?1:0),6+dy,2.6,1.7,'#51483e')}
shape([[-(side?3.5:5),-10],[side?3.5:5,-10],[side?4:5,0],[0,1],[-(side?4:5),0]],shirt,'#405e67');
if(side){shape([[-2,-9],[1,-9],[2+step*.5,-3],[-1+step*.5,-2]],'#5b8796','#405e67');oval(step*.5,-2,1.7,1.7,skin)}
else{for(const k of [-1,1]){shape([[k*4,-9],[k*7,-7],[k*7,-3+k*step*.5],[k*4,-3]],'#5b8796','#405e67');oval(k*6,-2+k*step*.5,1.6,1.7,skin)}if(!back){shape([[-2,-10],[0,-7],[2,-10]],'#e8e4ce','#526b70',.4);rect(-.4,-7,.8,6,'#d4e1db')}else rect(-3,-8,6,.7,'#567c89')}
if(back){shape([[-7,-17],[-5,-22],[0,-24],[5,-22],[7,-18],[7,-12],[4,-9],[-4,-9],[-7,-12]],hair);oval(-6.8,-13,1.2,1.8,skin);oval(6.8,-13,1.2,1.8,skin);shape([[-5,-19],[-2,-22],[3,-22],[5,-19],[1,-20],[-2,-18]],'#8b7160','#8b7160',.2)}
else if(side){shape([[-6,-20],[-2,-23],[3,-22],[6,-18],[6,-15],[8,-13],[6,-12],[5,-10],[0,-9],[-5,-12]],skin);shape([[-7,-16],[-6,-21],[-2,-24],[3,-23],[6,-20],[6,-17],[3,-18],[1,-15],[-1,-17],[-3,-12],[-6,-13]],hair);oval(-1,-13,1.6,2,skin);oval(4.5,-15,.8,1.25,'#423b36')}
else{shape([[-7,-18],[-5,-22],[0,-23],[5,-22],[7,-18],[7,-13],[4,-9],[-4,-9],[-7,-13]],skin);shape([[-7,-14],[-8,-18],[-5,-23],[0,-24],[5,-22],[8,-18],[7,-14],[4,-17],[1,-15],[-1,-18],[-4,-15],[-5,-17]],hair);oval(-2.8,-14,.85,1.3,'#423b36');oval(2.8,-14,.85,1.3,'#423b36');oval(-4.2,-11.8,1.2,.55,'#dfa58d');oval(4.2,-11.8,1.2,.55,'#dfa58d')}
ctx.restore()}
let guideKey='',guidePath=[];function drawShelfGuide(){if(!s.introSeen||s.shelfTutorialDone||active||folderOpen||keyboardMenu)return;const shelf=furniture.find(f=>f.name==='書櫃');if(!shelf)return;const sx=gridStep?.x??px,sy=gridStep?.y??py,key=[sx,sy,...furniture.flatMap(f=>[f.x,f.y])].join(',');if(key!==guideKey){guideKey=key;guidePath=[];const queue=[{x:sx,y:sy,path:[]}],seen=new Set([sx+','+sy]);for(let i=0;i<queue.length&&i<400;i++){const n=queue[i];const distance=f=>Math.hypot(Math.max(f.x-n.x,0,n.x-f.x-f.w),Math.max(f.y-n.y,0,n.y-f.y-f.h));if(distance(shelf)<22&&furniture.every(f=>distance(f)>=distance(shelf))){guidePath=n.path;break}for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=n.x+dx*GRID,y=n.y+dy*GRID,k=x+','+y;if(seen.has(k)||contactFraction(n.x,n.y,dx*GRID,dy*GRID)<1-1e-8)continue;seen.add(k);queue.push({x,y,path:[...n.path,{x,y,dx,dy}]})}}}ctx.save();ctx.globalAlpha=.55;ctx.fillStyle='#fff4bd';for(const p of guidePath){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(Math.atan2(p.dy,p.dx));ctx.beginPath();ctx.moveTo(4,0);ctx.lineTo(-2,-4);ctx.lineTo(-2,-1.5);ctx.lineTo(-5,-1.5);ctx.lineTo(-5,1.5);ctx.lineTo(-2,1.5);ctx.lineTo(-2,4);ctx.closePath();ctx.fill();ctx.restore()}ctx.restore()}function draw(){const start=performanceMonitor.begin();try{roomAssets.beginFrame();drawScene()}finally{roomAssets.endFrame(s.room==='stationery');performanceMonitor.end('draw',start);performanceMonitor.count('draw frames')}}
function drawScene(){const shopScene=s.room==='stationery';let w=room.clientWidth,h=room.clientHeight;if(!w||!h)return;const dpr=Math.min(window.devicePixelRatio||1,({eco:1,standard:1.5,high:2,native:Infinity})[settings.quality]??1.5);performanceMonitor.gauge('DPR',dpr);const bw=Math.round(w*dpr),bh=Math.round(h*dpr);if(canvas.width!==bw||canvas.height!==bh){canvas.width=bw;canvas.height=bh}ctx.setTransform(1,0,0,1,0,0);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';rect(0,0,bw,bh,'#171512');const loading=!shopScene&&roomAssets.load('floor-wood-001').status==='loading';const overlay=$('room-loading');if(overlay.hidden===loading)overlay.hidden=!loading;if(loading)return;let scale=Math.min(w,h)/(32*GRID);let vw=w/scale,vh=h/scale;let cx=vw>=bounds.right-bounds.left?(bounds.left+bounds.right)/2:Math.max(bounds.left+vw/2,Math.min(bounds.right-vw/2,px)),cy=vh>=bounds.bottom-bounds.top?(bounds.top+bounds.bottom)/2:Math.max(bounds.top+vh/2,Math.min(bounds.bottom-vh/2,py));ctx.setTransform(scale*dpr,0,0,scale*dpr,(w/2-cx*scale)*dpr,(h/2-cy*scale)*dpr);// Original vector tiles: consistent top/front planes and warm, outlined GBA-era room proportions.
const view={x:cx-vw/2,y:cy-vh/2,w:vw,h:vh};
drawRoomLayer(shopScene,scale*dpr,view);
if(shopScene){rect(floor.x+(floor.cols/2-2)*GRID,wall.y+17,4*GRID,14,'#657d6c');ctx.fillStyle='#fff4da';ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.fillText('文 具 店',floor.x+floor.cols/2*GRID,wall.y+28)}else drawShelfGuide();const editing=typeof deploymentWorld!=='undefined'&&deploymentWorld.active;const actors=furnitureGeometry.renderQueue(editing?deploymentWorld.items():furniture,GRID,editing?null:{x:px-12,y:py-12,w:24,h:19,depthKey:py+7,player:true});performanceMonitor.gauge('furniture',actors.length-(editing?0:1));let visibleCount=0;for(const f of actors){if(f.player){performanceMonitor.count('actor draws');drawPlayer();continue}if(f!==near&&!furnitureGeometry.visible(furnitureVisualBounds(f),view))continue;visibleCount++;performanceMonitor.count('actor draws');const spriteDrawn=drawFurniture(f);if(!spriteDrawn&&f.catalogId!=='bookshelf-001')for(const q of surfaceWorld.projections(f))drawFurniture(q);if(f===near){ctx.fillStyle='#fff5d9';ctx.font='bold 15px sans-serif';ctx.textAlign='center';ctx.fillText(f.name,f.x+f.w/2,f.y-f.height*GRID-6)}}performanceMonitor.gauge('visible furniture',visibleCount);if(!lit&&!shopScene)rect(bounds.left,wall.y,bounds.right-bounds.left,bounds.bottom-wall.y,'#0009');if(settings.collision){ctx.save();ctx.strokeStyle='#ff3434';ctx.lineWidth=.85;ctx.strokeRect(floor.x,floor.y,floor.cols*GRID,floor.rows*GRID);for(const f of furniture){if(!furnitureGeometry.visible({x:f.x,y:f.y,w:f.w,h:f.h},view))continue;ctx.strokeRect(f.x,f.y,f.w,f.h);for(let i=1;i<f.cols;i++){ctx.beginPath();ctx.moveTo(f.x+i*GRID,f.y);ctx.lineTo(f.x+i*GRID,f.y+f.h);ctx.stroke()}for(let i=1;i<f.rows;i++){ctx.beginPath();ctx.moveTo(f.x,f.y+i*GRID);ctx.lineTo(f.x+f.w,f.y+i*GRID);ctx.stroke()}}const pw=PLAYER_COLLISION.width*GRID,ph=PLAYER_COLLISION.depth*GRID;ctx.strokeRect(px-pw/2,py-ph/2,pw,ph);ctx.beginPath();ctx.moveTo(px,py-ph/2);ctx.lineTo(px,py+ph/2);ctx.stroke();ctx.restore()}}

// Cache the static room at the actual backing-pixel scale. Dynamic actors and guides stay separate.
function furnitureVisualBounds(f){const children=surfaceWorld.projections(f).map(q=>furnitureGeometry.visibleBounds(q,GRID,furnitureSprites.bounds(q)));return furnitureGeometry.visibleBounds(f,GRID,furnitureSprites.bounds(f),children)}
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
