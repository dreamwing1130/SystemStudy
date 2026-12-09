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
