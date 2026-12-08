function bindSurfaceDrag(root,dialog,f,onChange){
 let drag=null,suppressClick=false;
 function clearPreview(){
   root.querySelectorAll('.surface-drop-ok,.surface-drop-bad').forEach(el=>el.classList.remove('surface-drop-ok','surface-drop-bad'));
 }
 function endDrag(){
   if(!drag)return;const old=drag;drag=null;clearPreview();old.ghost?.remove();
   if(root.hasPointerCapture(old.pointerId))root.releasePointerCapture(old.pointerId);
 }
 function dropTarget(e){
   const el=document.elementFromPoint(e.clientX,e.clientY);
   if(!el||!root.contains(el))return null;
   const bag=el.closest('[data-surface-bag]');
   if(bag)return {bag,ok:drag.q.location==='surface'&&!!storageRules.firstFit(boxInventory.bag(s),drag.q)};
   const cell=el.closest('[data-surface-cell]');if(!cell)return null;
   const surfaceId=cell.dataset.surfaceCell,x=Number(cell.dataset.x)-drag.dx,y=Number(cell.dataset.y)-drag.dy;
   const pos=surfaceWorld.position(f,surfaceId,drag.q,x,y);
   return {cell,surfaceId,x,y,ok:!!pos,pos};
 }
 function showPreview(e){
   clearPreview();const target=dropTarget(e);if(!target)return;
   if(target.bag){target.bag.classList.add(target.ok?'surface-drop-ok':'surface-drop-bad');return}
   if(!target.ok){target.cell.classList.add('surface-drop-bad');return}
   const p=target.pos;
   for(const cell of root.querySelectorAll('[data-surface-cell]'))if(cell.dataset.surfaceCell===target.surfaceId&&Number(cell.dataset.x)>=target.x&&Number(cell.dataset.x)<target.x+p.w/GRID&&Number(cell.dataset.y)>=target.y&&Number(cell.dataset.y)<target.y+p.h/GRID)cell.classList.add('surface-drop-ok');
 }
 root.onpointerdown=e=>{
   if(drag||e.button!==0)return;
   const source=e.target.closest('[data-drag-id]');if(!source)return;
   const q=[...surfaceWorld.eligible(f),...surfaceWorld.items(f)].find(i=>i.id===source.dataset.dragId);if(!q)return;
   const local=q.location==='surface'&&surfaceWorld.localRect(f,q);
   drag={pointerId:e.pointerId,q,startX:e.clientX,startY:e.clientY,dx:local&&source.dataset.surfaceCell?Number(source.dataset.x)-local.x:0,dy:local&&source.dataset.surfaceCell?Number(source.dataset.y)-local.y:0,moved:false};
 };
 root.onpointermove=e=>{
   if(!drag||drag.pointerId!==e.pointerId)return;
   if(!drag.moved&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<6)return;
   e.preventDefault();
   if(!drag.moved){drag.moved=true;root.setPointerCapture(e.pointerId);const ghost=document.createElement('div');ghost.className='surface-drag-ghost';ghost.textContent=drag.q.name;dialog.append(ghost);drag.ghost=ghost}
   drag.ghost.style.left=(e.clientX+14)+'px';drag.ghost.style.top=(e.clientY+14)+'px';showPreview(e);
 };
 root.onpointerup=e=>{
   if(!drag||drag.pointerId!==e.pointerId)return;
   const moved=drag.moved,q=drag.q,target=moved?dropTarget(e):null;endDrag();
   if(!moved)return;
   e.preventDefault();suppressClick=true;setTimeout(()=>{suppressClick=false},0);
   if(!target?.ok){onChange(q.id,'未移動：請放在有效格位或背包區。');return}
   const ok=target.bag?surfaceWorld.pickup(q.id,f.instanceId):surfaceWorld.place(q.id,f.instanceId,target.surfaceId,target.x,target.y);
   if(ok)refreshInkUI();onChange(q.id,ok?(target.bag?'已取回背包。':'已移動。'):'無法移動，物品仍在原處。');
 };
 root.onpointercancel=endDrag;root.onlostpointercapture=endDrag;
 if(root._surfaceClickGuard)root.removeEventListener('click',root._surfaceClickGuard,true);root._surfaceClickGuard=e=>{if(suppressClick){e.preventDefault();e.stopImmediatePropagation()}};root.addEventListener('click',root._surfaceClickGuard,true);
 dialog.addEventListener('close',endDrag,{once:true});
 return endDrag;
}

// Procedural tabletop editor: half-cell anchors, overlapping micro items permitted.
function attachDeskSurfaceUI(f){
 const ui=document.createElement('details');ui.id='desk-surface-ui';
 const head=document.createElement('summary');head.textContent='桌面物品整理';const body=document.createElement('div');ui.append(head,body);
 const notice=document.createElement('p');notice.setAttribute('role','status');
 let selectedId='';bindSurfaceDrag(body,$('panel'),f,(id,message)=>{selectedId=id;update(message)});
 function update(message=''){
   body.replaceChildren();notice.textContent=message;
   const surface=f.space.surfaces.find(q=>q.id==='top'),step=surface.step;
   const select=document.createElement('select');select.setAttribute('aria-label','選擇桌面物品');
   const choices=()=>[...surfaceWorld.eligible(f),...surfaceWorld.items(f,'top')];
   for(const q of choices()){const o=document.createElement('option');o.value=q.id;o.textContent=(q.location==='surface'?'移動｜':'背包｜')+q.name;select.append(o)}
   if(choices().some(q=>q.id===selectedId))select.value=selectedId;else selectedId=select.value;
   const label=document.createElement('p');label.textContent='直接拖移物品到桌面或背包；也可選擇物品後點擊半格。微型物品可重疊。';body.append(label,select);
   const bag=document.createElement('div');bag.className='surface-bag-zone';bag.dataset.surfaceBag='true';const title=document.createElement('strong');title.textContent='背包（拖回此處取回）';bag.append(title);
   for(const q of surfaceWorld.eligible(f)){const chip=document.createElement('button');chip.type='button';chip.className='surface-item-chip';chip.dataset.dragId=q.id;chip.textContent=q.name;chip.onclick=()=>{selectedId=q.id;update()};bag.append(chip)}body.append(bag);
   const grid=document.createElement('div');grid.style.cssText='display:grid;grid-template-columns:repeat('+Math.round(surface.width/step)+',1fr);gap:3px;margin:8px 0';
   function drawGrid(){
     grid.replaceChildren();const q=choices().find(i=>i.id===select.value);
     for(let y=0;y<surface.depth;y+=step)for(let x=0;x<surface.width;x+=step){
       const b=document.createElement('button');b.type='button';const coord=(x/step+1)+','+(y/step+1);b.setAttribute('aria-label','桌面格 '+coord);b.dataset.surfaceCell=surface.id;b.dataset.x=x;b.dataset.y=y;
       const here=surfaceWorld.items(f,surface.id).filter(q=>{const p=surfaceWorld.localRect(f,q);return p&&x>=p.x&&x<p.x+p.width&&y>=p.y&&y<p.y+p.depth});b.textContent=here.length?here.map(q=>q.name).join('／'):coord;
       if(here.length){b.dataset.dragId=here[here.length-1].id;b.classList.add('surface-item-cell')}
       const ok=!!q&&!!surfaceWorld.position(f,surface.id,q,x,y);b.setAttribute('aria-disabled',String(!ok));b.style.cssText='min-width:0;padding:6px 0;background:'+(ok?'#8da98a':'#bca89e');
       b.onclick=()=>{const ok=surfaceWorld.place(select.value,f.instanceId,surface.id,x,y);if(ok){selectedId='';refreshInkUI()}update(ok?'已放置。':'不能放置於此。')};grid.append(b);
     }
   }
   select.onchange=()=>{selectedId=select.value;drawGrid()};drawGrid();body.append(grid);
   const caption=document.createElement('p');caption.textContent='桌面上 '+surfaceWorld.items(f,'top').length+' 件';body.append(caption);
   for(const q of surfaceWorld.items(f,'top')){
     const chip=document.createElement('button');chip.type='button';chip.className='surface-item-chip';chip.dataset.dragId=q.id;chip.textContent='移動 '+q.name;chip.onclick=()=>{selectedId=q.id;update()};body.append(chip);
     const b=document.createElement('button');b.type='button';const local=surfaceWorld.localRect(f,q);b.textContent='取回 '+q.name+'（'+(local.x/step+1)+','+(local.y/step+1)+'）';
     b.onclick=()=>{const ok=surfaceWorld.pickup(q.id,f.instanceId);if(ok)refreshInkUI();update(ok?'已取回。':'背包空間不足。')};body.append(b);
   }
   body.append(notice);
 }
 update();$('panel-body').prepend(ui);
}

// Separate free shelf organizer; the existing reading panel and rewards stay untouched.
function openShelfOrganizer(f){
 const dialog=$('shelf-organizer-dialog'),root=$('shelf-organizer-body');
 if(s.room!=='study'||!f?.instanceId||!s.spaceSigned)return;
 openDialog(dialog);if(!dialog.open)return;
 let selectedId='';
 bindSurfaceDrag(root,dialog,f,(id,message)=>{selectedId=id;render(message)});
 function render(message=''){
   root.replaceChildren();
   const choices=[...surfaceWorld.eligible(f),...surfaceWorld.items(f)];
   const select=document.createElement('select');select.setAttribute('aria-label','選擇書櫃物品');
   for(const q of choices){const o=document.createElement('option');o.value=q.id;o.textContent=(q.location==='surface'?'移動｜':'背包｜')+q.name;select.append(o)}
   if(choices.some(q=>q.id===selectedId))select.value=selectedId;else selectedId=select.value;
   const label=document.createElement('p');label.textContent='直接拖曳物品到任一層板或背包區；綠色可放置、紅色不可放置。也可選擇物品後點擊格位。';root.append(label,select);
   select.onchange=()=>{selectedId=select.value;render()};
   const bag=document.createElement('div');bag.className='surface-bag-zone';bag.dataset.surfaceBag='true';const bagTitle=document.createElement('strong');bagTitle.textContent='背包（拖回此處取回）';bag.append(bagTitle);
   for(const q of surfaceWorld.eligible(f)){const chip=document.createElement('button');chip.type='button';chip.className='surface-item-chip';chip.dataset.dragId=q.id;chip.textContent=q.name;chip.onclick=()=>{selectedId=q.id;render()};bag.append(chip)}root.append(bag);
   for(const surface of [...f.space.surfaces].sort((a,b)=>b.z-a.z)){
     const tier=document.createElement('div');tier.className='shelf-organizer-tier';
     const name='第 '+surface.id.split('-').pop()+' 層';const title=document.createElement('strong');title.textContent=name+'（由下往上）';tier.append(title);
     const grid=document.createElement('div');grid.className='shelf-organizer-grid';grid.style.gridTemplateColumns='repeat('+Math.round(surface.width/surface.step)+',1fr)';
     for(let y=surface.y;y<surface.y+surface.depth;y+=surface.step)for(let x=surface.x;x<surface.x+surface.width;x+=surface.step){
       const btn=document.createElement('button');btn.type='button';const coord=(x/surface.step+1)+','+(y/surface.step+1);
       btn.setAttribute('aria-label',name+' 格 '+coord);
       const here=surfaceWorld.items(f,surface.id).filter(q=>{const p=surfaceWorld.localRect(f,q);return p&&x>=p.x&&x<p.x+p.width&&y>=p.y&&y<p.y+p.depth});
       btn.dataset.surfaceCell=surface.id;btn.dataset.x=x;btn.dataset.y=y;
       if(here.length){btn.dataset.dragId=here[here.length-1].id;btn.classList.add('surface-item-cell')}
       btn.textContent=here.length?here.map(q=>q.name).join('／'):coord;
       const q=choices.find(q=>q.id===selectedId);btn.setAttribute('aria-disabled',String(!q||!surfaceWorld.position(f,surface.id,q,x,y)));
       btn.onclick=()=>{const ok=surfaceWorld.place(selectedId,f.instanceId,surface.id,x,y);if(ok)refreshInkUI();render(ok?'已放置或移動。':'尺寸或位置不合適。')};grid.append(btn)
     }
     tier.append(grid);
     for(const q of surfaceWorld.items(f,surface.id)){const chip=document.createElement('button');chip.type='button';chip.className='surface-item-chip';chip.dataset.dragId=q.id;chip.textContent='移動 '+q.name;chip.onclick=()=>{selectedId=q.id;render()};tier.append(chip);const btn=document.createElement('button');btn.type='button';btn.textContent='取回 '+q.name;btn.onclick=()=>{const ok=surfaceWorld.pickup(q.id,f.instanceId);if(ok)refreshInkUI();render(ok?'已取回。':'背包空間不足。')};tier.append(btn)}
     root.append(tier);
   }
   const note=document.createElement('p');note.setAttribute('role','status');note.textContent=message;root.append(note);
 }
 $('shelf-organizer-close').onclick=closeDialog;render();
}
$('shelf-organizer-dialog').addEventListener('cancel',e=>{e.preventDefault();closeDialog()});
