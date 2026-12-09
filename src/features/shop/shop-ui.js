let stationeryCategory='checkout',stationeryNotice='';
function renderStationeryUI(){
 const ui=$('stationery-ui');if(!ui)return;ui.replaceChildren();
 const head=document.createElement('h2');head.textContent=stationeryCategory==='delivery'?'家具待收取區':stationeryCategory==='box-rack'?'紙箱收納架':stationeryCategory==='toys'?'玩具與玩偶':stationeryCategory==='checkout'?'自助結帳':stationeryCategory==='paper'?'紙張與裝訂架':stationeryCategory==='equipment'?'書寫設備貨架':'文具貨架';ui.append(head);
 const balance=document.createElement('p');balance.className='store-balance';balance.textContent='持有 '+s.points+' 積分 · 購物籃 '+stationeryCartItems().reduce((n,g)=>n+g.quantity,0)+' 件';ui.append(balance);
 function row(title,info,actions){
   const r=document.createElement('div');r.className='store-product';
   const copy=document.createElement('div');const strong=document.createElement('strong');strong.textContent=title;const desc=document.createElement('small');desc.textContent=info;copy.append(strong,desc);r.append(copy);
   const a=document.createElement('div');a.className='store-actions';
   for(const spec of actions){const b=document.createElement('button');b.type='button';b.textContent=spec.label;b.disabled=!!spec.disabled;b.onclick=spec.action;a.append(b)}
   r.append(a);ui.append(r);
 }
 if(stationeryCategory==='delivery'){
   const packages=s.pendingFurniture||[];
   const note=document.createElement('p');note.textContent='密封家具永久保留；首次部署免費，取消不拆箱。';ui.append(note);
   function collect(ids){window.addEventListener('popstate',()=>{if(!openDeployment(ids)){openStationeryShelf('delivery');stationeryNotice='書房空間不足，家具仍在待收取區。';renderStationeryUI()}},{once:true});closeDialog()}
   if(!packages.length){const empty=document.createElement('p');empty.textContent='目前沒有待收取家具。';ui.append(empty)}
   for(const q of packages){const e=furnitureCatalog.entries.find(i=>i.id===q.catalogId);row(e?.name||q.catalogId,'密封包裝',[{label:'首次部署',action:()=>collect([q.id])}])}
   if(packages.length>1)row('全部家具','批次首次部署',[{label:'全部部署',action:()=>collect(packages.map(q=>q.id))}]);
 }else if(stationeryCategory==='box-rack'){
   const note=document.createElement('p');note.textContent='免費存取空的折疊紙箱，無容量及期限限制。';ui.append(note);
   for(const [size,label] of [['normal','普通紙箱'],['large','大型紙箱']]){
     const count=s.boxRack[size]||0;
     row(label,'架上 '+count+' 件',[{label:'取回一個',disabled:!count,action:()=>{stationeryNotice=boxInventory.withdraw(s,size)?'已收入背包。':'背包空間不足。';save();refreshInkUI();renderStationeryUI()}}]);
   }
   for(const q of s.ownedFurniture.filter(i=>i.kind==='box'&&i.location==='bag'&&i.folded&&!i.items.length)){
     row(q.name,'可免費存入',[{label:'存入',action:()=>{stationeryNotice=boxInventory.deposit(s,q.id)?'已存入紙箱收納架。':'無法存入。';save();refreshInkUI();renderStationeryUI()}}]);
   }
 }else if(stationeryCategory==='equipment'){
   for(const name of ['原子筆','鋼筆','羽毛筆','毛筆','打字機'])row(name,'設備展示；新設備規格及售價待確認。',[{label:'尚未開售',disabled:true}]);
 }else if(stationeryCategory==='paper'){
   const note=document.createElement('p');note.textContent='普通紙張、書封與文件夾仍可免費取得。特殊紙材與裝訂工具待其使用功能完成後上架。';ui.append(note);
 }else if(stationeryCategory==='checkout'){
   daily();
   row('應急墨水','所有墨水耗盡時，每日免費領取 50 滴萬能墨水。',[{label:s.free?'今日已領取':'免費領取',disabled:s.free||inkTotal()>0,action:()=>{daily();if(s.free||inkTotal()>0)return;if(!inkGrant('universal',50)){stationeryNotice='背包空間不足。';renderStationeryUI();return}s.free=true;save();render();stationeryNotice='已領取 50 滴應急墨水。';renderStationeryUI()}}]);
   const items=stationeryCartItems();
   if(!items.length){const p=document.createElement('p');p.textContent='購物籃是空的。請先到貨架挑選耗材。';ui.append(p)}
   for(const g of items)row(g.name,(g.ink?'每件 '+g.amount+' 滴':g.description)+' · 單價 '+g.price+' 積分 · 共 '+g.quantity+' 件',[{label:'−',action:()=>stationeryChangeCart(g.id,-1)},{label:'＋',disabled:g.quantity>=99,action:()=>stationeryChangeCart(g.id,1)}]);
   const sum=document.createElement('p');sum.className='store-total';sum.textContent='應付 '+stationeryCartTotal()+' 積分';ui.append(sum);
   const pay=document.createElement('button');pay.className='wide';pay.textContent='確認結帳';pay.disabled=!items.length||stationeryCartTotal()>s.points;pay.onclick=()=>{
     const result=commitStorePurchase();
     if(!result.ok){if(result.reason==='space'){stationeryNotice='背包空間不足，請先整理耗材。';renderStationeryUI()}return}
     refreshInkUI();
     stationeryNotice='結帳完成，商品已收進背包。花費 '+result.total+' 積分。';
     render();renderStationeryUI();penSfx('collect');
   };ui.append(pay);
 }else{
   for(const g of stationeryCatalog.filter(x=>x.category===stationeryCategory))row(g.name,g.description+' · '+g.price+' 積分',[{label:'加入購物籃',disabled:(s.storeCart[g.id]||0)>=99,action:()=>{stationeryNotice='已加入購物籃。';stationeryChangeCart(g.id,1)}}]);
 }
 if(stationeryNotice){const note=document.createElement('p');note.className='store-notice';note.setAttribute('role','status');note.textContent=stationeryNotice;ui.append(note)}
 const bottom=document.createElement('div');bottom.className='store-bottom';
 if(stationeryCategory!=='checkout'){const checkout=document.createElement('button');checkout.textContent='查看購物籃／結帳';checkout.onclick=()=>{stationeryCategory='checkout';stationeryNotice='';renderStationeryUI()};bottom.append(checkout)}
 const close=document.createElement('button');close.textContent='返回店內';close.onclick=closeDialog;bottom.append(close);ui.append(bottom);
 const inventory=document.createElement('p');inventory.className='store-ink-stock';inventory.textContent='墨水庫存　'+[['ballpoint','原子筆'],['fountain','鋼筆'],['quill','羽毛筆'],['brush','毛筆'],['typewriter','打字機'],['universal','萬能']].map(([k,v])=>v+' '+s.inks[k]).join(' · ');ui.append(inventory);
}
function openStationeryShelf(category){
 stationeryCategory=category||'checkout';stationeryNotice='';
 const old=$('stationery-ui');if(old)old.remove();
 const ui=document.createElement('div');ui.id='stationery-ui';$('panel-body').append(ui);
 panel.classList.remove('shelf');shelfMode=false;
 openDialog(panel);
 renderStationeryUI();
}

