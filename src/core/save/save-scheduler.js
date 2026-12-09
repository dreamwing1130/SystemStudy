// Explicit save policy: critical operations remain synchronous, drafts coalesce.
const saveSchedulerRules=(()=>{
 function create(write,{schedule,cancel,delay=350,maxWait=1500}){
   let timer=null,deadline=null,pending=false;
   function clear(){if(timer!==null)cancel(timer);if(deadline!==null)cancel(deadline);timer=deadline=null;pending=false}
   function immediate(options){clear();return write(options)}
   function flush(){return pending?immediate({ifChanged:true}):true}
   function defer(){if(!pending){pending=true;deadline=schedule(flush,maxWait)}if(timer!==null)cancel(timer);timer=schedule(flush,delay)}
   return {immediate,defer,flush,clear,get pending(){return pending}};
 }
 return {create};
})();
if(typeof module!=='undefined')module.exports=saveSchedulerRules;
