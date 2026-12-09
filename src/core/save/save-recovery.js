// Storage replacement is deliberately separate from live game state.
// Validate first, archive both the on-disk and current in-memory state, then commit.
const saveRecovery=(()=>{
 function importText(storage,key,raw,current,validate){
   let data,encoded;
   try{data=validate(raw);encoded=JSON.stringify(data)}catch(e){return {ok:false,reason:'invalid',detail:e.message}}
   let previous,archive;
   try{
     previous=storage.getItem(key);
     archive=JSON.stringify({createdAt:new Date().toISOString(),original:previous,current:JSON.stringify(current)});
     storage.setItem(key+'-before-import',archive);
     if(storage.getItem(key+'-before-import')!==archive)throw Error('archive verification failed');
   }catch(e){return {ok:false,reason:'archive',detail:e.message}}
   try{
     storage.setItem(key,encoded);
     return {ok:true};
   }catch(e){return {ok:false,reason:'write',detail:e.message}}
 }
 return {importText};
})();
if(typeof module!=='undefined')module.exports=saveRecovery;
