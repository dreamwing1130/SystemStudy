// Shared rectangular inventory grid: the saved item occupies its entire footprint.
function renderInventoryGrid(id,container){
 const grid=document.createElement('div');grid.className='inventory-drag-grid';grid.dataset.inventoryGrid=id;
 grid.style.setProperty('--inventory-cols',container.width);grid.style.setProperty('--inventory-rows',container.height);
 for(let y=0;y<container.height;y++)for(let x=0;x<container.width;x++){
   const cell=document.createElement('span');cell.className='inventory-cell';cell.dataset.x=x;cell.dataset.y=y;cell.style.gridColumn=x+1;cell.style.gridRow=y+1;grid.append(cell);
 }
 for(const q of container.items){
   const b=document.createElement('button');b.type='button';b.className='inventory-drag-item';b.dataset.inventoryItem=q.id;
   b.style.gridColumn=(q.x+1)+' / span '+q.bag[0];b.style.gridRow=(q.y+1)+' / span '+q.bag[1];
   b.textContent=q.name||((inkLabels[q.type]||q.type||'墨水').slice(0,2)+' '+q.amount);b.title=q.name||(inkLabels[q.type]||'墨水')+' '+q.amount+'滴';
   b.setAttribute('aria-label',b.title);grid.append(b);
 }
 return grid;
}
(function bindInventoryDrag(){
 const dialog=$('bag-dialog');let drag=null;
 function clear(){dialog.querySelectorAll('.surface-drop-ok,.surface-drop-bad').forEach(e=>e.classList.remove('surface-drop-ok','surface-drop-bad'))}
 function finish(){if(!drag)return;const d=drag;drag=null;clear();d.ghost?.remove();if(dialog.hasPointerCapture(d.pointerId))dialog.releasePointerCapture(d.pointerId)}
 function target(e){
   const el=document.elementFromPoint(e.clientX,e.clientY),grid=el?.closest('[data-inventory-grid]');if(!grid||!dialog.contains(grid))return null;
   const id=grid.dataset.inventoryGrid,c=boxInventory.grid(s,id);if(!c)return null;
   const rect=grid.getBoundingClientRect(),style=getComputedStyle(grid),gap=parseFloat(style.columnGap)||0,px=parseFloat(style.paddingLeft)||0,py=parseFloat(style.paddingTop)||0;
   const cellW=(grid.clientWidth-px-(parseFloat(style.paddingRight)||0)-gap*(c.width-1))/c.width,cellH=(grid.clientHeight-py-(parseFloat(style.paddingBottom)||0)-gap*(c.height-1))/c.height;
   const cx=Math.floor((e.clientX-rect.left-grid.clientLeft-px)/(cellW+gap)),cy=Math.floor((e.clientY-rect.top-grid.clientTop-py)/(cellH+gap));
   const x=cx-drag.dx,y=cy-drag.dy,ok=boxInventory.transact(s,drag.from,id,drag.q.id,x,y,false);return {grid,id,x,y,cx,cy,ok};
 }
 function preview(e){
   clear();const t=target(e);if(!t)return;
   for(const cell of t.grid.querySelectorAll('.inventory-cell')){
     const x=Number(cell.dataset.x),y=Number(cell.dataset.y);
     if(t.ok?x>=t.x&&x<t.x+drag.q.bag[0]&&y>=t.y&&y<t.y+drag.q.bag[1]:x===t.cx&&y===t.cy)cell.classList.add(t.ok?'surface-drop-ok':'surface-drop-bad');
   }
   t.grid.classList.add(t.ok?'surface-drop-ok':'surface-drop-bad');
 }
 dialog.addEventListener('pointerdown',e=>{
   if(e.button!==0||drag)return;const item=e.target.closest('[data-inventory-item]'),grid=item?.closest('[data-inventory-grid]');if(!grid)return;
   const from=grid.dataset.inventoryGrid,q=boxInventory.grid(s,from)?.items.find(i=>i.id===item.dataset.inventoryItem);if(!q)return;
   const rect=item.getBoundingClientRect();drag={pointerId:e.pointerId,from,q,dx:Math.min(q.bag[0]-1,Math.max(0,Math.floor((e.clientX-rect.left)/rect.width*q.bag[0]))),dy:Math.min(q.bag[1]-1,Math.max(0,Math.floor((e.clientY-rect.top)/rect.height*q.bag[1]))),sx:e.clientX,sy:e.clientY,moved:false};
 });
 dialog.addEventListener('pointermove',e=>{
   if(!drag||drag.pointerId!==e.pointerId)return;
   if(!drag.moved&&Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<6)return;
   e.preventDefault();if(!drag.moved){drag.moved=true;dialog.setPointerCapture(e.pointerId);drag.ghost=document.createElement('div');drag.ghost.className='surface-drag-ghost';drag.ghost.textContent=drag.q.name||inkLabels[drag.q.type]||'物品';dialog.append(drag.ghost)}
   drag.ghost.style.left=(e.clientX+14)+'px';drag.ghost.style.top=(e.clientY+14)+'px';
   // Scroll the bag itself when dragging toward the edge, especially on mobile.
   const rect=dialog.getBoundingClientRect();if(e.clientY>rect.bottom-35)dialog.scrollTop+=12;else if(e.clientY<rect.top+35)dialog.scrollTop-=12;
   preview(e);
 });
 dialog.addEventListener('pointerup',e=>{
   if(!drag||drag.pointerId!==e.pointerId)return;const d=drag,t=d.moved?target(e):null;finish();if(!d.moved)return;e.preventDefault();
   const ok=t?.ok&&boxInventory.transact(s,d.from,t.id,d.q.id,t.x,t.y,true);
   if(ok){save();refreshInkUI()}$('box-status').textContent=ok?'已移動物品。':'無法放置，物品仍在原處。';
 });
 for(const event of ['pointercancel','lostpointercapture','close'])dialog.addEventListener(event,finish);
})();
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
     const inside=containerRules.interior(q),grid=renderInventoryGrid(q.id,inside);
     const move=(id,into)=>{if(boxInventory.move(s,q.id,id,into)){save();refreshInkUI()}else $('box-status').textContent='空間不足或物品不能收納。'};
     root.append(grid);
     for(const item of inside.items){const take=document.createElement('button');take.type='button';take.textContent='取回 '+(item.name||item.id);take.onclick=()=>move(item.id,false);root.append(take)}
     const select=document.createElement('select');for(const item of s.ownedFurniture.filter(i=>i.location==='bag'&&i.id!==q.id&&!containerRules.active(i))){const o=document.createElement('option');o.value=item.id;o.textContent=item.name||item.id;select.append(o)}
     const put=document.createElement('button');put.textContent='放入紙箱';put.disabled=!select.options.length;put.onclick=()=>move(select.value,true);const controls=document.createElement('div');controls.append(select,put);root.append(controls);
   }
 }
 if(!root.children.length)root.textContent='目前沒有紙箱。';
 const toys=$('portable-inventory');if(!toys)return;toys.replaceChildren();for(const q of s.ownedFurniture.filter(q=>q.location==='bag'&&q.kind!=='box'&&boxWorld.shape(q))){const item=document.createElement('details');const head=document.createElement('summary');head.textContent=q.name;item.append(head);if(s.room==='study')appendPortableGrid(item,q);else item.append('回到書房後可放置。');toys.append(item)}if(!toys.children.length)toys.textContent='目前沒有可放置的玩具。';
}

// Exact-coordinate alternative to drag: all fields are reachable with the game's keyboard controls.
function renderInventoryKeyboard(){
 const root=document.createElement('details');root.className='inventory-keyboard';
 const head=document.createElement('summary');head.textContent='指定格位移動（鍵盤）';root.append(head);
 const fields=document.createElement('div');fields.className='inventory-keyboard-fields';root.append(fields);
 const boxes=()=>s.ownedFurniture.filter(q=>q.location==='bag'&&containerRules.active(q));
 const options=()=>[{id:'bag',name:'背包'},...boxes().map(q=>({id:q.id,name:q.name}))];
 function field(label){const wrap=document.createElement('label');wrap.textContent=label;const el=document.createElement('select');el.setAttribute('aria-label',label);wrap.append(el);fields.append(wrap);return el}
 const from=field('來源容器'),item=field('移動物品'),to=field('目的容器'),x=field('目標欄'),y=field('目標列');
 function fill(el,values){const prior=el.value;el.replaceChildren();for(const v of values){const o=document.createElement('option');o.value=v.id;o.textContent=v.name;el.append(o)}if(values.some(v=>String(v.id)===prior))el.value=prior}
 const note=document.createElement('p');note.setAttribute('role','status');const move=document.createElement('button');move.type='button';move.textContent='確認指定格位移動';root.append(note,move);
 function validate(){const ok=!!item.value&&boxInventory.transact(s,from.value,to.value,item.value,Number(x.value),Number(y.value),false);move.disabled=!ok;note.textContent=ok?'可放置':'不可放置：空間不足、重疊或容器限制'}
 function source(){fill(item,(boxInventory.grid(s,from.value)?.items||[]).map(q=>({id:q.id,name:q.name||inkLabels[q.type]||q.id})));validate()}
 function dest(){const c=boxInventory.grid(s,to.value);fill(x,Array.from({length:c?.width||0},(_,i)=>({id:i,name:i+1})));fill(y,Array.from({length:c?.height||0},(_,i)=>({id:i,name:i+1})));validate()}
 fill(from,options());fill(to,options());source();dest();
 from.onchange=source;to.onchange=dest;item.onchange=x.onchange=y.onchange=validate;
 move.onclick=()=>{const ok=boxInventory.transact(s,from.value,to.value,item.value,Number(x.value),Number(y.value),true);if(ok){save();refreshInkUI();const next=$('ink-inventory').querySelector('.inventory-keyboard');if(next){next.open=true;keyboardFocus(next.querySelector('summary'))}}$('box-status').textContent=ok?'已移動物品。':'無法放置，物品仍在原處。'};
 return root;
}
