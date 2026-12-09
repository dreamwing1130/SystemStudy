function refreshInkUI(){
 const el=$('ink'),menu=$('menu-ink'),inventory=$('ink-inventory');
 const summary=inkSummary();
 if(el&&el.textContent!==summary)el.textContent=summary;
 if(menu&&menu.textContent!==summary)menu.textContent=summary;
 if(inventory&&$('bag-dialog')?.open){
   if(typeof refreshBoxUI==='function')refreshBoxUI();
   inventory.replaceChildren();
   const labels={ballpoint:'原子筆替芯',fountain:'鋼筆墨水管',quill:'羽毛筆玻璃墨水瓶',brush:'毛筆墨條',typewriter:'打字機色帶',universal:'萬能墨水'};
   for(const type of INK_TYPES){
     const line=document.createElement('div');line.className='ink-inventory-row';
     const name=document.createElement('span');name.textContent=labels[type];
     const count=document.createElement('strong');count.textContent=s.inks[type]+' 滴';
     line.append(name,count);inventory.append(line);
   }
   const grid=typeof renderInventoryGrid==='function'?renderInventoryGrid('bag',boxInventory.bag(s)):document.createElement('div');
   inventory.append(grid);if(typeof renderInventoryKeyboard==='function')inventory.append(renderInventoryKeyboard());
   const note=document.createElement('small');note.textContent='背包 '+([...s.inkItems,...s.ownedFurniture].filter(q=>q.location==='bag').reduce((n,q)=>n+q.bag[0]*q.bag[1],0))+' / 100 格；書寫檯 '+s.inkItems.filter(q=>q.location==='desk').length+' 件；舊存檔暫存 '+s.inkItems.filter(q=>q.location==='legacy').length+' 件';inventory.append(note);
 }
}
