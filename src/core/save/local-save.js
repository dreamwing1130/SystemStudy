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
