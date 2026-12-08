
(function(){
 const dialog=$('furniture-catalog-dialog'),root=$('furniture-catalog-items');
 function itemMatches(q,item){return q.catalogId===item.id||q.kind==='box'&&item.boxSize===q.size&&item.folded===q.folded}
 function matches(item){return furniture.filter(g=>g.catalogId===item.id||(!g.catalogId&&(g.name===item.renderKey||g.kind===item.renderKey&&!item.boxSize))||s.room==='study'&&surfaceWorld.items(g).some(q=>itemMatches(q,item)))}
 function owns(item){const scan=qs=>qs.some(q=>itemMatches(q,item)||Array.isArray(q.items)&&scan(q.items));return scan(s.ownedFurniture)||item.boxSize&&item.folded&&(s.boxRack?.[item.boxSize]||0)>0||s.pendingFurniture?.some(q=>q.catalogId===item.id)}
 const labels={large:'大型',medium:'中型',small:'小型',micro:'微型',door:'門',wallDecor:'牆飾',floorDecor:'地飾',wall:'牆',floor:'地板'};
 const filter=$('furniture-catalog-filter'),previews=new Map();
 for(const [value,label] of Object.entries(labels)){const o=document.createElement('option');o.value=value;o.textContent=label;filter.append(o)}
 filter.onchange=renderCatalog;
 function showCatalog(){
   openDialog(dialog);
   if(!dialog.open)return;
   renderCatalog();
 }
 function renderCatalog(){
   root.replaceChildren();
   if(!Array.isArray(s.furnitureHistory))s.furnitureHistory=[];
   for(const item of furnitureCatalog.entries.filter(e=>e.status==='integrated')){
     const owned=item.id==='floor-wood-001'||studyFurniture.some(g=>g.catalogId===item.id||(!g.catalogId&&item.renderKey&&g.name===item.renderKey))||owns(item);
     if(filter.value&&item.space.placementClass!==filter.value)continue;
     if(owned&&!s.furnitureHistory.includes(item.id))s.furnitureHistory.push(item.id);
     for(const variant of item.variants||[null]){
       const card=document.createElement('article');card.style.cssText='border:2px solid '+(owned?'#729c78':s.furnitureHistory.includes(item.id)?'#c6a15b':'#929292')+';border-radius:8px;padding:8px;min-width:0';
       const name=variant?.name||item.name,dims=variant?.footprint||item.footprint||[1,1];
       const button=document.createElement('button');button.style.cssText='display:block;width:100%;padding:0;background:transparent;border:0';button.setAttribute('aria-label','查看'+name);
       const preview=document.createElement(item.preview?'img':'canvas');preview.width=180;preview.height=130;preview.style.cssText='width:100%;height:auto;background:#e8d6b7;border-radius:4px';
       if(item.preview){preview.loading='lazy';preview.decoding='async';preview.src=roomAssets.url(item.preview);preview.alt=name;preview.style.objectFit='contain';preview.style.aspectRatio='180/130';}else try{const key=item.id+':'+(variant?.id||'');const p=preview.getContext('2d');if(previews.has(key)){p.drawImage(previews.get(key),0,0);}else{const w=dims[0]*GRID,d=dims[1]*GRID,z=(item.height||1)*GRID,k=Math.min(140/w,100/(d+z));p.setTransform(k,0,0,k,(180-w*k)/2,(130-(d+z)*k)/2+z*k);drawFurniture({x:0,y:0,w,h:d,cols:dims[0],rows:dims[1],height:item.height??1,name:item.renderKey,kind:item.renderKey,category:variant?.id,toyIndex:item.toyIndex,folded:item.folded,preview:true},p);previews.set(key,preview);}}catch(e){console.warn('Furniture preview',item.id,e)}
       const title=document.createElement('strong');title.textContent=name;button.append(preview,title);
       const status=document.createElement('small');status.textContent=owned?'目前持有':s.furnitureHistory.includes(item.id)?'曾經持有':'尚未取得';
       const details=document.createElement('div');details.hidden=true;const info=document.createElement('p');info.textContent=(labels[item.space.placementClass]||'')+'｜'+dims.join(' × ')+' 格'+(item.space.fixed?'｜固定設施':'');details.append(info);
       const locate=document.createElement('button');locate.textContent='顯示家具位置';locate.disabled=!matches(item).length;locate.hidden=item.sizeClass==='floor';locate.onclick=()=>{const g=matches(item)[0];if(!g)return;window.catalogHighlight={target:g,until:performance.now()+10000};roomMenu(false);closeDialog()};details.append(locate);
       if(locate.disabled&&item.sizeClass!=='floor'){const hint=document.createElement('small');hint.textContent='目前房間未擺放此家具';details.append(hint)}
       button.onclick=()=>{details.hidden=!details.hidden};card.append(button,status,details);root.append(card);
     }
   }
   save();
 }
 const b=document.createElement('button');b.textContent='家具圖鑑';b.setAttribute('aria-label','家具圖鑑');b.dataset.entry='furniture-catalog';b.onfocus=()=>menuSelection=b.dataset.entry;b.onclick=()=>{menuSelection=b.dataset.entry;showCatalog();syncRoomMenu();keyboardFocus($('furniture-catalog-close'))};$('rpg-options').insertBefore(b,$('rpg-options').querySelector('[data-entry="settings"]'));$('furniture-catalog-close').onclick=closeDialog;dialog.addEventListener('cancel',e=>{e.preventDefault();closeDialog()});
})();
