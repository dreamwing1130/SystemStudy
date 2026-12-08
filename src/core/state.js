

const books=[{name:'新手系統使用手冊',lines:['歡迎來到屬於你的書房','打開書寫台取字','字材會存放在文件夾中','集齊文字即可書寫正文','墨水可在文具店內購買','系統日記記載生活點滴','願你在此找到片刻安寧']},{name:'系統日記',lines:['今天終於有自己的房間','宿主還沒有睜開過眼睛','我想先為自己泡一杯茶','也許安靜就是一種幸福','窗外沒有風也沒有雨','我開始閱讀千字文了']},{name:'千字文',lines:['天地玄黃宇宙洪荒','日月盈昃辰宿列張','寒來暑往秋收冬藏','閏餘成歲律呂調陽','雲騰致雨露結為霜','金生麗水玉出崑岡','劍號巨闕珠稱夜光','果珍李柰菜重芥薑']}];
const fresh=()=>({points:20,inks:{universal:100,ballpoint:0,fountain:0,quill:0,brush:0,typewriter:0},room:'study',storeCart:{},total:0,inv:{},unlocked:[0],pos:[1,0,0],selected:0,day:'',bought:[0,0,0],free:false});const $=id=>document.getElementById(id);
const SAVE_KEY='system-beta-01',BACKUP_KEY=SAVE_KEY+'-backup';
const saveHealth={state:'loading',message:'',blocked:false,original:null,lastGood:null,backupDone:false};
function saveStatus(state,message){
 Object.assign(saveHealth,{state,message});
 const node=$('save-status');if(node){node.textContent=message;node.hidden=state==='saved';node.dataset.state=state}
 const tools=$('save-recovery');if(tools)tools.hidden=state==='saved';
}
function parseSave(raw){const data=JSON.parse(raw);if(!data||typeof data!=='object'||Array.isArray(data))throw Error('invalid save root');return saveSchema.migrate(data,fresh(),books)}
function loadSave(){
 let raw;try{raw=localStorage.getItem(SAVE_KEY)}catch(e){saveHealth.blocked=true;saveStatus('blocked','無法讀取本機存檔；目前進度不會覆寫原始資料，請匯出備份。');return fresh()}
 if(raw===null)return fresh();
 try{const data=parseSave(raw);saveHealth.lastGood=raw;return data}catch(e){
   saveHealth.original=raw;saveHealth.blocked=true;
   let backup=null;try{const candidate=localStorage.getItem(BACKUP_KEY);if(candidate!==null)backup=parseSave(candidate)}catch{}
   saveStatus('blocked',backup?'原始存檔異常，已載入備份供檢視；自動存檔暫停。':'原始存檔異常，自動存檔暫停；原始資料未被覆寫。');
   return backup||fresh();
 }
}
let s=loadSave();
let gameStore=null;
function installGameStore(create){gameStore=create(s,{persist:()=>save(),onListenerError:error=>console.error('GameStore listener',error)});return gameStore}
// Compatibility boundary for legacy commands and isolated VM tests.
function mutateGame(label,domains,command,options){return gameStore?gameStore.transact(label,domains,command,options):command(s)}
if(!['ballpoint','fountain','quill','brush','typewriter'].includes(s.pen))s.pen='ballpoint';
if(!Array.isArray(s.pos))s.pos=[1,0,0];if(s.pos[0]===0)s.pos[0]=1;
const saveScheduler=saveSchedulerRules.create(writeSave,{schedule:(fn,ms)=>setTimeout(fn,ms),cancel:id=>clearTimeout(id)});
function save(options){return saveScheduler.immediate(options)}
function writeSave(options){if(typeof wakeWorld==='function')wakeWorld();const started=typeof performanceMonitor!=='undefined'?performanceMonitor.begin():null;try{return persistSave(options)}finally{if(typeof performanceMonitor!=='undefined'){performanceMonitor.end('save',started);performanceMonitor.count('save attempts')}}}
function persistSave({ifChanged=false}={}){
 if(saveHealth.blocked)return false;
 try{
   s.saveVersion=saveSchema.version;const raw=JSON.stringify(s);
   if(ifChanged&&saveHealth.state==='saved'&&raw===saveHealth.lastGood){performanceMonitorIfPresent('unchanged save skips');return true}
   if(!saveHealth.backupDone&&saveHealth.lastGood!==null&&saveHealth.lastGood!==raw){
     // Keep the previous session snapshot; never sacrifice the primary write to update the backup.
     try{localStorage.setItem(BACKUP_KEY,saveHealth.lastGood);saveHealth.backupDone=true}catch(e){saveHealth.backupDone=true}
   }
   localStorage.setItem(SAVE_KEY,raw);performanceMonitorIfPresent('primary writes');saveHealth.lastGood=raw;saveStatus('saved','已儲存');return true;
 }catch(e){saveStatus('failed','存檔失敗！目前進度尚未保存，請匯出備份或重試。');return false}
}
function performanceMonitorIfPresent(key){if(typeof performanceMonitor!=='undefined')performanceMonitor.count(key)}
function exportLocalSave(original=false){
 const raw=original?saveHealth.original:JSON.stringify(s,null,2);if(raw===null)return;
 const url=URL.createObjectURL(new Blob([raw],{type:'application/json;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=original?'systemstudy-original-save.json':'systemstudy-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
if($('save-export'))$('save-export').onclick=()=>exportLocalSave();
if($('save-original'))$('save-original').onclick=()=>{if(saveHealth.original!==null)exportLocalSave(true);else if(saveHealth.lastGood!==null){saveHealth.original=saveHealth.lastGood;exportLocalSave(true)}};
if($('save-retry'))$('save-retry').onclick=()=>{if(!saveHealth.blocked)save();else saveStatus('blocked','原始存檔已保護；可復原上一份備份或匯入經驗證的存檔。')};
function validateImportedSave(raw){
 const data=JSON.parse(raw);
 if(!data||typeof data!=='object'||!Object.hasOwn(data,'points')||!Object.hasOwn(data,'inv')||!Array.isArray(data.unlocked)||!Array.isArray(data.pos)||!['ink','inks','inkItems'].some(k=>Object.hasOwn(data,k)))throw Error('缺少遊戲存檔必要欄位');
 const validated=saveSchema.migrate(data,fresh(),books);
 // Legacy ink must still be migrated at boot, not marked as already migrated without the balance.
 if(data.inks===undefined&&data.ink!==undefined)validated.inks={universal:data.ink};
 return validated;
}
function recoveryMessage(message){const note=$('save-management-status');if(note)note.textContent=message;if(saveHealth.blocked||saveHealth.state==='failed')saveStatus(saveHealth.state,message)}
function replaceLocalSave(raw,promptMessage){
 let data;try{data=validateImportedSave(raw)}catch(e){recoveryMessage('無法匯入：'+e.message+'。目前存檔未變更。');return false}
 if(!window.confirm(promptMessage||'確定載入存檔？原本本機資料及目前進度會先備份，成功後重新載入遊戲。\n匯入積分：'+data.points+'；書籍：'+data.unlocked.length+' 本。'))return false;
 const result=saveRecovery.importText(localStorage,SAVE_KEY,raw,s,validateImportedSave);
 if(!result.ok){recoveryMessage('復原失敗（'+(result.reason==='archive'?'無法建立復原前備份':result.reason==='write'?'無法寫入存檔':'存檔驗證失敗')+'），未重新載入遊戲。');return false}
 saveScheduler.clear();saveHealth.blocked=true;
 location.reload();return true;
}
function restorePreviousSave(){
 let raw;try{raw=localStorage.getItem(BACKUP_KEY)}catch(e){recoveryMessage('無法讀取備份。');return}
 if(raw===null){recoveryMessage('目前沒有上一份備份。');return}replaceLocalSave(raw);
}
function exportBeforeImport(){
 let raw;try{raw=localStorage.getItem(SAVE_KEY+'-before-import')}catch(e){recoveryMessage('無法讀取復原前備份。');return}
 if(raw===null){recoveryMessage('目前沒有復原前備份。');return}
 const url=URL.createObjectURL(new Blob([raw],{type:'application/json;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='systemstudy-before-import.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
for(const id of ['save-import','save-import-settings'])if($(id))$(id).onclick=()=>$('save-import-file').click();
if($('save-import-file'))$('save-import-file').onchange=async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;try{if(file.size>10*1024*1024)throw Error('檔案過大');replaceLocalSave(await file.text())}catch(err){recoveryMessage('讀取存檔失敗：'+err.message)}};
for(const id of ['save-restore','save-restore-settings'])if($(id))$(id).onclick=restorePreviousSave;
if($('save-export-settings'))$('save-export-settings').onclick=()=>exportLocalSave();
if($('save-archive-settings'))$('save-archive-settings').onclick=exportBeforeImport;
function normalizeGlyphs(t){return t.replace(/[！-～]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0)).replace(/。/g,'.').replace(/　/g,' ')}
const materialChars=t=>Array.from(normalizeGlyphs(t)).filter(c=>!(/\s/.test(c)));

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

if(!s.storeCart||typeof s.storeCart!=='object'||Array.isArray(s.storeCart))s.storeCart={};
if(s.room!=='stationery')s.room='study';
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

const migratedInv={};for(const [c,n] of Object.entries(s.inv||{})){let k=normalizeGlyphs(c);migratedInv[k]=(migratedInv[k]||0)+n}s.inv=migratedInv;s.invOrder=s.invOrder||Object.fromEntries(Object.keys(s.inv).map((c,i)=>[c,i+1]));s.invSeq=Math.max(s.invSeq||0,0,...Object.values(s.invOrder));
if(s.penStates?.ballpoint?.board)for(const card of s.penStates.ballpoint.board)if(card)card.c=normalizeGlyphs(card.c);
const counts=t=>materialChars(t).reduce((a,c)=>(a[c]=(a[c]||0)+1,a),{});const has=t=>bookRules.has(s,counts(t));const day=()=>new Date().toLocaleDateString('sv-SE');function daily(){if(s.day!==day()){s.day=day();s.bought=[0,0,0];s.free=false}}function unlock(){const added=mutateGame('book.unlock',['books','points'],state=>bookRules.unlock(state,books,counts),{accepted:result=>result.length>0});if(added.length)$('status').textContent='發現新書：《'+books[added.at(-1)].name+'》！獲得 5 積分。'}function pool(){return [...new Set(s.unlocked.flatMap(i=>materialChars(books[i].lines[s.pos[i]]||'')))]}// Each pen owns its saved board; future modes register their own renderer.
