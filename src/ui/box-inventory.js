// Temporary DOM controls; artwork is independent of box state.
function refreshBoxUI(){
 const root=$('box-inventory');if(!root)return;root.replaceChildren();
 for(const q of s.ownedFurniture.filter(i=>i.kind==='box'&&i.location==='bag')){
   const row=document.createElement('div');row.className='ink-inventory-row';
   const name=document.createElement('span');name.textContent=q.name+'｜'+q.bag.join('×')+' 格';
   const b=document.createElement('button');b.textContent=q.folded?'展開':'折疊';b.disabled=!q.folded&&q.items.length>0;
   b.onclick=()=>{if(boxInventory.fold(s,q.id)){save();refreshInkUI()}else $('box-status').textContent='背包空間不足或紙箱非空。'};row.append(name,b);root.append(row);
 }
 if(!root.children.length)root.textContent='目前沒有紙箱。';
}
