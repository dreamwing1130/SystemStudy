// Procedural tabletop editor: half-cell anchors, overlapping micro items permitted.
function attachDeskSurfaceUI(f){
 const ui=document.createElement('details');ui.id='desk-surface-ui';
 const head=document.createElement('summary');head.textContent='桌面物品整理';const body=document.createElement('div');ui.append(head,body);
 const notice=document.createElement('p');notice.setAttribute('role','status');
 function update(message=''){
   body.replaceChildren();notice.textContent=message;
   const surface=f.space.surfaces.find(q=>q.id==='top'),step=surface.step;
   const select=document.createElement('select');select.setAttribute('aria-label','選擇桌面物品');
   const choices=()=>[...surfaceWorld.eligible(f),...surfaceWorld.items(f,'top')];
   for(const q of choices()){const o=document.createElement('option');o.value=q.id;o.textContent=(q.location==='surface'?'移動｜':'背包｜')+q.name;select.append(o)}
   const label=document.createElement('p');label.textContent='選擇背包或桌面物品，再點半格放置或移動。微型物品可以重疊。';body.append(label,select);
   const grid=document.createElement('div');grid.style.cssText='display:grid;grid-template-columns:repeat('+Math.round(surface.width/step)+',1fr);gap:3px;margin:8px 0';
   function drawGrid(){
     grid.replaceChildren();const q=choices().find(i=>i.id===select.value);
     for(let y=0;y<surface.depth;y+=step)for(let x=0;x<surface.width;x+=step){
       const b=document.createElement('button');b.type='button';b.textContent=(x/step+1)+','+(y/step+1);b.setAttribute('aria-label','桌面格 '+b.textContent);
       b.disabled=!q||!surfaceWorld.position(f,surface.id,q,x,y);b.style.cssText='min-width:0;padding:6px 0;background:'+(b.disabled?'#bca89e':'#8da98a');
       b.onclick=()=>{const ok=surfaceWorld.place(select.value,f.instanceId,surface.id,x,y);if(ok)refreshInkUI();update(ok?'已放置。':'不能放置於此。')};grid.append(b);
     }
   }
   select.onchange=drawGrid;drawGrid();body.append(grid);
   const caption=document.createElement('p');caption.textContent='桌面上 '+surfaceWorld.items(f,'top').length+' 件';body.append(caption);
   for(const q of surfaceWorld.items(f,'top')){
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
 function render(message=''){
   root.replaceChildren();
   const choices=[...surfaceWorld.eligible(f),...surfaceWorld.items(f)];
   const select=document.createElement('select');select.setAttribute('aria-label','選擇書櫃物品');
   for(const q of choices){const o=document.createElement('option');o.value=q.id;o.textContent=(q.location==='surface'?'移動｜':'背包｜')+q.name;select.append(o)}
   if(choices.some(q=>q.id===selectedId))select.value=selectedId;else selectedId=select.value;
   const label=document.createElement('p');label.textContent='選擇物品後點擊任一層板格位；微型物品可重疊，小型物品不能占用其他物品的空間。';root.append(label,select);
   select.onchange=()=>{selectedId=select.value;render()};
   for(const surface of [...f.space.surfaces].sort((a,b)=>b.z-a.z)){
     const tier=document.createElement('div');tier.className='shelf-organizer-tier';
     const name='第 '+surface.id.split('-').pop()+' 層';const title=document.createElement('strong');title.textContent=name+'（由下往上）';tier.append(title);
     const grid=document.createElement('div');grid.className='shelf-organizer-grid';grid.style.gridTemplateColumns='repeat('+Math.round(surface.width/surface.step)+',1fr)';
     for(let y=surface.y;y<surface.y+surface.depth;y+=surface.step)for(let x=surface.x;x<surface.x+surface.width;x+=surface.step){
       const btn=document.createElement('button');btn.type='button';const coord=(x/surface.step+1)+','+(y/surface.step+1);
       btn.setAttribute('aria-label',name+' 格 '+coord);
       const here=surfaceWorld.items(f,surface.id).filter(q=>{const p=surfaceWorld.localRect(f,q);return p&&x>=p.x&&x<p.x+p.width&&y>=p.y&&y<p.y+p.depth});
       btn.textContent=here.length?here.map(q=>q.name).join('／'):coord;
       const q=choices.find(q=>q.id===selectedId);btn.disabled=!q||!surfaceWorld.position(f,surface.id,q,x,y);
       btn.onclick=()=>{const ok=surfaceWorld.place(selectedId,f.instanceId,surface.id,x,y);if(ok)refreshInkUI();render(ok?'已放置或移動。':'尺寸或位置不合適。')};grid.append(btn)
     }
     tier.append(grid);
     for(const q of surfaceWorld.items(f,surface.id)){const btn=document.createElement('button');btn.type='button';btn.textContent='取回 '+q.name;btn.onclick=()=>{const ok=surfaceWorld.pickup(q.id,f.instanceId);if(ok)refreshInkUI();render(ok?'已取回。':'背包空間不足。')};tier.append(btn)}
     root.append(tier);
   }
   const note=document.createElement('p');note.setAttribute('role','status');note.textContent=message;root.append(note);
 }
 $('shelf-organizer-close').onclick=closeDialog;render();
}
$('shelf-organizer-dialog').addEventListener('cancel',e=>{e.preventDefault();closeDialog()});
