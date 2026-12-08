function appendPortableGrid(root,q){
     const grid=document.createElement('div');grid.style.cssText='display:grid;grid-template-columns:repeat(5,1fr);gap:2px;margin:6px 0';
     const col=Math.floor((px-floor.x)/GRID),row=Math.floor((py-floor.y)/GRID);
     for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const x=col+dx,y=row+dy,btn=document.createElement('button');btn.textContent=(x+1)+','+(y+1);btn.disabled=!boxWorld.valid(q,x,y);btn.style.cssText='padding:4px;min-width:0;background:'+(btn.disabled?'#b88b83':'#8da98a');btn.onclick=()=>{if(boxWorld.place(q.id,x,y)){refreshInkUI();closeDialog()}else $('box-status').textContent='此處無法放置。'};grid.append(btn)}
     const label=document.createElement('small');label.textContent='地面放置（附近5×5格）';root.append(label,grid);
}
// Temporary DOM controls; artwork is independent of box state.
function refreshBoxUI(){
 const root=$('box-inventory');if(!root)return;root.replaceChildren();
 for(const q of s.ownedFurniture.filter(i=>i.kind==='box'&&i.location==='bag')){
   const row=document.createElement('div');row.className='ink-inventory-row';
   const name=document.createElement('span');name.textContent=q.name+'｜'+q.bag.join('×')+' 格';
   const b=document.createElement('button');b.textContent=q.folded?'展開':'折疊';b.disabled=!q.folded&&q.items.length>0;
   b.onclick=()=>{if(boxInventory.fold(s,q.id)){save();refreshInkUI()}else $('box-status').textContent='背包空間不足或紙箱非空。'};row.append(name,b);root.append(row);
   if(s.room==='study')appendPortableGrid(root,q);
   if(!q.folded){
     const inside=containerRules.interior(q),grid=document.createElement('div');
     grid.style.cssText='display:grid;grid-template-columns:repeat('+inside.width+',1fr);grid-template-rows:repeat('+inside.height+',32px);gap:2px;background:#b79a74;padding:4px;margin:6px 0';
     for(let y=0;y<inside.height;y++)for(let x=0;x<inside.width;x++){const cell=document.createElement('span');cell.style.cssText='background:#e8d6b7;grid-column:'+(x+1)+';grid-row:'+(y+1);grid.append(cell)}
     const move=(id,into)=>{if(boxInventory.move(s,q.id,id,into)){save();refreshInkUI()}else $('box-status').textContent='空間不足或物品不能收納。'};
     for(const item of inside.items){const btn=document.createElement('button');btn.textContent=item.name||item.id;btn.title='取回 '+btn.textContent;btn.style.cssText='z-index:1;min-width:0;padding:2px;grid-column:'+(item.x+1)+' / span '+item.bag[0]+';grid-row:'+(item.y+1)+' / span '+item.bag[1];btn.onclick=()=>move(item.id,false);grid.append(btn)}
     root.append(grid);
     const select=document.createElement('select');for(const item of s.ownedFurniture.filter(i=>i.location==='bag'&&i.id!==q.id&&!containerRules.active(i))){const o=document.createElement('option');o.value=item.id;o.textContent=item.name||item.id;select.append(o)}
     const put=document.createElement('button');put.textContent='放入紙箱';put.disabled=!select.options.length;put.onclick=()=>move(select.value,true);const controls=document.createElement('div');controls.append(select,put);root.append(controls);
   }
 }
 if(!root.children.length)root.textContent='目前沒有紙箱。';
 const toys=$('portable-inventory');if(!toys)return;toys.replaceChildren();for(const q of s.ownedFurniture.filter(q=>q.location==='bag'&&q.kind!=='box'&&boxWorld.shape(q))){const item=document.createElement('details');const head=document.createElement('summary');head.textContent=q.name;item.append(head);if(s.room==='study')appendPortableGrid(item,q);else item.append('回到書房後可放置。');toys.append(item)}if(!toys.children.length)toys.textContent='目前沒有可放置的玩具。';
}
