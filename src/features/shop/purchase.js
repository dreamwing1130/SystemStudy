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
function stationeryCartItems(state=s){return stationeryCatalog.map(g=>({...g,quantity:Math.max(0,Math.min(99,Math.floor(+state.storeCart[g.id]||0)))})).filter(g=>g.quantity>0)}
function stationeryCartTotal(){return stationeryCartItems().reduce((n,g)=>n+g.price*g.quantity,0)}
function stationeryChangeCart(id,delta){
 const g=stationeryCatalog.find(x=>x.id===id);if(!g)return;
 const count=Math.max(0,Math.min(99,Math.floor(+s.storeCart[id]||0)+delta));
 if(count)s.storeCart[id]=count;else delete s.storeCart[id];
 save();renderStationeryUI();
}
