// Procedural tabletop editor: half-cell anchors, overlapping micro items permitted.
function attachDeskSurfaceUI(f){
 const ui=document.createElement('details');ui.id='desk-surface-ui';
 const head=document.createElement('summary');head.textContent='桌面物品整理';const body=document.createElement('div');ui.append(head,body);
 const notice=document.createElement('p');notice.setAttribute('role','status');
 function update(message=''){
   body.replaceChildren();notice.textContent=message;
   const surface=f.space.surfaces.find(q=>q.id==='top'),step=surface.step;
   const select=document.createElement('select');select.setAttribute('aria-label','選擇桌面物品');
   const choices=()=>[...surfaceWorld.eligible(),...surfaceWorld.items(f,'top')];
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
