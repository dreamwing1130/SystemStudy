/* Beta 0.20.0 — independent stationery shop and physical shelf checkout.
   Reuses the study's actor, collision grid, dialog and inventory.
   No paid server or background simulation required. */
const stationeryCatalog=[
 {id:'refill-ballpoint',name:'原子筆替芯',description:'替換式筆芯，一盒 50 滴。',ink:'ballpoint',amount:50,price:6,category:'pens'},
 {id:'refill-fountain',name:'鋼筆墨水管',description:'透明墨水管，一盒 50 滴。',ink:'fountain',amount:50,price:6,category:'pens'},
 {id:'refill-quill',name:'羽毛筆玻璃墨水瓶',description:'封口玻璃瓶，一瓶 50 滴。',ink:'quill',amount:50,price:6,category:'traditional'},
 {id:'refill-brush',name:'毛筆墨條',description:'刻紋長條墨，一條 50 滴。',ink:'brush',amount:50,price:6,category:'traditional'},
 {id:'refill-typewriter',name:'打字機色帶',description:'雙軸墨水色帶，一組 50 滴。',ink:'typewriter',amount:50,price:6,category:'typewriter'}
];
const toyProducts=furnitureCatalog.entries.filter(g=>g.category==='toy').map(g=>({id:g.id,name:g.name,bag:[...g.bag],price:g.price,category:'toys',description:'實體玩具 · 背包 '+g.bag.join('×')+' 格'}));
stationeryCatalog.push(...toyProducts);
// Plan all placements before changing points, inventory or serials.
function planStorePurchase(cart,state=s){
 const items=[...state.inkItems,...state.ownedFurniture].map(q=>({...q})), grants=[];
 for(const g of [...cart.filter(g=>g.ink),...cart.filter(g=>!g.ink)]){
   for(let i=0;i<g.quantity;i++){
     const q=g.ink?{type:g.ink,amount:g.amount,location:'bag',bag:[1,2]}:{location:'bag',bag:g.bag,catalogId:g.id,name:g.name};
     if(!inkPlace(items,q))return null;
     items.push(q);grants.push(q);
   }
 }
 return grants;
}
function commitStorePurchase(){return mutateGame('shop.purchase',['points','ink','inventory','cart'],commitStorePurchaseCommand,{accepted:result=>result.ok,persistence:'immediate'})}
function commitStorePurchaseCommand(state){
 const cart=stationeryCartItems(state),total=cart.reduce((n,g)=>n+g.price*g.quantity,0);
 if(!cart.length||total>state.points)return {ok:false,reason:'balance'};
 const planned=planStorePurchase(cart,state);
 if(!planned)return {ok:false,reason:'space'};
 let serial=state.inkSerial;
 const inks=[...state.inkItems],toys=[...state.ownedFurniture],history=[...new Set(Array.isArray(state.furnitureHistory)?state.furnitureHistory:[])];
 for(const q of planned){
   if(q.type)inks.push({...q,id:'ink-'+(++serial)});
   else {toys.push({...q,id:'toy-'+(++serial)});if(!history.includes(q.catalogId))history.push(q.catalogId)}
 }
 Object.assign(state,{inkItems:inks,ownedFurniture:toys,furnitureHistory:history,inkSerial:serial,points:state.points-total,storeCart:{}});
 inkRules.sync(state);if(!gameStore)save();
 return {ok:true,total};
}

// Future furniture purchases can enqueue a sealed package without touching the backpack.
function queueFurnitureDelivery(catalogId,id){
 const e=furnitureCatalog.entries.find(q=>q.id===catalogId);
 if(!e||!['medium','large'].includes(e.sizeClass)||typeof id!=='string'||!id||s.pendingFurniture.some(q=>q.id===id)||s.deliveredFurniture.some(q=>q.id===id)||studyFurniture.some(q=>q.instanceId===id))return false;
 s.pendingFurniture.push({id,catalogId});save();return true;
}
const stationeryFurnitureSpecs=[
 {col:1,row:1,cols:8,rows:2,height:2.6,name:'紙張及裝訂用品',kind:'shelf',category:'paper'},
 {col:12,row:1,cols:8,rows:2,height:2.6,name:'書寫設備',kind:'shelf',category:'equipment'},
 {col:23,row:1,cols:8,rows:2,height:2.6,name:'玩具展示架',kind:'shelf',category:'toys'},
 {col:1,row:9,cols:3,rows:6,height:2.6,name:'筆芯與墨水管',kind:'shelf',category:'pens'},
 {col:28,row:9,cols:3,rows:6,height:2.6,name:'墨水瓶與墨條',kind:'shelf',category:'traditional'},
 {col:8,row:8,cols:5,rows:3,height:1.2,name:'筆芯陳列',kind:'island',category:'pens'},
 {col:19,row:8,cols:5,rows:3,height:1.2,name:'墨水陳列',kind:'island',category:'traditional'},
 {col:8,row:17,cols:5,rows:3,height:1.2,name:'色帶陳列',kind:'island',category:'typewriter'},
 {col:19,row:17,cols:5,rows:3,height:1.2,name:'玩具陳列',kind:'island',category:'toys'},
 {col:13,row:26,cols:3,rows:2,height:1,name:'家具待收取區',catalogId:'delivery-counter-001',kind:'delivery',category:'delivery'},
 {col:19,row:26,cols:3,rows:2,height:2,name:'紙箱收納架',catalogId:'rack-box-001',kind:'boxRack',category:'box-rack'},
 {col:25,row:26,cols:5,rows:2,height:0.8,name:'自助結帳',kind:'counter',category:'checkout'}
];
const studyFurniture=furniture;
const stationeryFurniture=stationeryFurnitureSpecs.map(f=>({...f,sizeClass:'fixed',ids:[],x:floor.x+f.col*GRID,y:floor.y+f.row*GRID,w:f.cols*GRID,h:f.rows*GRID}));
const sceneFurniture=sceneFurnitureRules.create(studyFurniture,stationeryFurniture);
let sceneManager=null;
function installSceneManager(create,definitions){
 sceneManager=create({definitions,collections:sceneFurniture,canEnter:def=>!def.requiresAgreement||!!s.spaceSigned,
   apply(def,items){
     resetMovementInput();near=null;
     floor.cols=def.cols;floor.rows=def.rows;wall.cols=def.cols;wall.rows=def.wallRows;
     bounds.right=floor.x+def.cols*GRID+14;bounds.bottom=floor.y+def.rows*GRID+GRID+12;
     px=floor.x+def.spawn[0]*GRID;py=floor.y+def.spawn[1]*GRID;
     furniture=items;playerFacing='up';s.room=def.id;safeSpawn(px,py);
   },
   release(){if(typeof worldRenderer!=='undefined')worldRenderer?.release()}
 });
 return sceneManager;
}
function setSpaceRoom(next,restoring=false){
 if(next!=='stationery'&&next!=='study')return;
 if(!restoring&&next===s.room)return;
 if(next==='stationery'&&!s.spaceSigned){$('status').textContent='請先簽署虛擬空間協議。';return}
 const changed=typeof mutateGame==='function'?mutateGame('scene.transition',['scene','furniture'],()=>sceneManager.transition(next,{force:restoring})):sceneManager.transition(next,{force:restoring});
 if(!changed)return;
 if(!restoring)save();if(typeof syncRoomMenu==='function')syncRoomMenu();
}
function initializeRoom(){if(s.room==='stationery'&&s.spaceSigned)setSpaceRoom('stationery',true);else {s.room='study';furniture=sceneFurniture.select('study')}boxWorld.sync();if(collision(px,py))safeSpawn(px,py)}
function stationeryCartItems(state=s){return stationeryCatalog.map(g=>({...g,quantity:Math.max(0,Math.min(99,Math.floor(+state.storeCart[g.id]||0)))})).filter(g=>g.quantity>0)}
function stationeryCartTotal(){return stationeryCartItems().reduce((n,g)=>n+g.price*g.quantity,0)}
function stationeryChangeCart(id,delta){
 const g=stationeryCatalog.find(x=>x.id===id);if(!g)return;
 const count=Math.max(0,Math.min(99,Math.floor(+s.storeCart[id]||0)+delta));
 if(count)s.storeCart[id]=count;else delete s.storeCart[id];
 save();renderStationeryUI();
}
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
