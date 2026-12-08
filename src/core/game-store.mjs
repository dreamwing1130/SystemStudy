// Native module: explicit state commands, revision tracking and post-commit notifications.
// Commands must validate before mutating; this is not an implicit snapshot/rollback engine.
export function createGameStore(state,{persist=()=>true,onListenerError=()=>{}}={}){
 const listeners=new Set(),versions=new Map();let revision=0;
 function transact(label,domains,command,{accepted=result=>result!==false&&result!==null,persistence='caller'}={}){
   const result=command(state);
   if(!accepted(result))return result;
   const changed=[...new Set(domains)];revision++;
   for(const key of changed)versions.set(key,(versions.get(key)||0)+1);
   const saved=persistence==='immediate'?persist():null;
   const event=Object.freeze({label,domains:Object.freeze(changed),revision,saved});
   for(const listener of [...listeners])try{listener(event)}catch(error){onListenerError(error)}
   return result;
 }
 function subscribe(listener){listeners.add(listener);return ()=>listeners.delete(listener)}
 return Object.freeze({transact,subscribe,version:key=>versions.get(key)||0,get revision(){return revision}});
}
