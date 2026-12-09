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
function furnitureVisualBounds(f){const children=surfaceWorld.projections(f).map(q=>furnitureGeometry.visibleBounds(q,GRID,furnitureSprites.bounds(q)));return furnitureGeometry.visibleBounds(f,GRID,furnitureSprites.bounds(f),children)}
