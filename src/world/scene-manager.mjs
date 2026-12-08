// Scene transitions are injected with platform/world adapters; no direct DOM access.
export function createSceneManager({definitions,collections,apply,canEnter=()=>true,release=()=>{}}){
 let current='study';
 function transition(id,{force=false}={}){
   const def=Object.hasOwn(definitions,id)?definitions[id]:null;
   if(!def||!canEnter(def)||(!force&&id===current))return false;
   const previous=current;
   const items=collections.select(id);
   apply(def,items);
   current=id;
   if(previous!==id)release(previous,id);
   return true;
 }
 return Object.freeze({transition,definition:id=>Object.hasOwn(definitions,id)?definitions[id]:null,get current(){return current}});
}
