/* Beta 0.20.0: six independent supplies. Old saves migrate their single ink
   balance to universal ink once, without deleting unrelated progress. */
const INK_TYPES=inkRules.types;
if(!s.inks||typeof s.inks!=='object')s.inks={universal:Number.isFinite(+s.ink)?Math.max(0,Math.floor(+s.ink)):0};
for(const k of INK_TYPES)s.inks[k]=Number.isFinite(+s.inks[k])?Math.max(0,Math.floor(+s.inks[k])):0;
delete s.ink;
// Transitional physical inventory: legacy overflow remains accessible until moved.
const inkLabels={ballpoint:'原子筆替芯',fountain:'鋼筆墨水管',quill:'羽毛筆墨水瓶',brush:'毛筆墨條',typewriter:'打字機色帶',universal:'萬能墨水'};
function inkNew(type,amount,location='bag'){return {id:'ink-'+(++s.inkSerial),type,amount,location,bag:[1,2]}}
function inkPlace(items,item){const container=storageRules.backpack();container.items=items.filter(q=>q.location==='bag'&&q!==item);const pos=storageRules.firstFit(container,item);if(!pos)return false;Object.assign(item,pos,{location:'bag'});return true}
if(!Array.isArray(s.inkItems)){s.inkItems=[];s.inkSerial=0;for(const type of INK_TYPES){let n=s.inks[type];while(n>0){const item=inkNew(type,Math.min(50,n));if(s.inkItems.filter(q=>q.type===type&&q.location==='desk').length<10)item.location='desk';else if(!inkPlace(s.inkItems,item))item.location='legacy';s.inkItems.push(item);n-=item.amount}}}
function inkSync(){return inkRules.sync(s)}
inkSync();
if(!Array.isArray(s.ownedFurniture))s.ownedFurniture=[];
if(typeof boxInventory!=='undefined')boxInventory.init(s);
function inkCanCarry(grants){const items=[...s.inkItems,...s.ownedFurniture].map(q=>({...q}));for(const [type,n] of grants){for(let left=n;left>0;left-=50){const item={type,amount:Math.min(50,left),location:'bag',bag:[1,2]};if(!inkPlace(items,item))return false;items.push(item)}}return true}
function inkTransfer(id,to){const item=s.inkItems.find(q=>q.id===id);if(!item||item.location===to)return false;if(to==='desk'){if(s.inkItems.filter(q=>q.location==='desk'&&q.type===item.type).length>=10)return false;item.location='desk';delete item.x;delete item.y}else if(to==='bag'){if(!inkPlace([...s.inkItems,...s.ownedFurniture],item))return false}else return false;save();refreshInkUI();return true}

function inkTotal(){return Object.values(inkRules.totals(s)).reduce((a,b)=>a+b,0)}
function inkAvailable(type){return inkRules.available(s,type)}
function takeInkTransaction(type,count){return mutateGame('ink.take',['ink','inventory'],state=>inkRules.take(state,type,count))}
function inkTake(type,count){const sources=takeInkTransaction(type,count);if(sources)refreshInkUI();return sources}
function inkSpend(type,count){return inkTake(type,count)!==null}
function inkGrant(type,count){if(!INK_TYPES.includes(type)||!Number.isInteger(count)||count<1)return false;if(!inkCanCarry([[type,count]]))return false;for(let n=count;n>0;n-=50){const q=inkNew(type,Math.min(50,n));inkPlace([...s.inkItems,...s.ownedFurniture],q);s.inkItems.push(q)}inkSync();refreshInkUI();return true}
function refundInkState(state,sources){
 for(const k of sources){if(!INK_TYPES.includes(k))continue;let q=state.inkItems.find(i=>i.type===k&&i.amount<50);if(!q){q={id:'ink-'+(++state.inkSerial),type:k,amount:0,location:'bag',bag:[1,2]};if(!inkPlace([...state.inkItems,...state.ownedFurniture],q))q.location='legacy';state.inkItems.push(q);if(state.emptyInkPending?.[k]>0)state.emptyInkPending[k]--}q.amount++}
 inkRules.sync(state);return true;
}
function inkRefundSources(sources){mutateGame('ink.refund',['ink','inventory'],state=>refundInkState(state,sources));refreshInkUI()}
function inkSummary(){const n=inkRules.totals(s);return '萬能 '+n.universal+' / 總 '+Object.values(n).reduce((a,b)=>a+b,0)}
