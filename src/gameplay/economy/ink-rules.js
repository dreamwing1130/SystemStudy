// State-in/state-out rules. No DOM, storage, timers or global game state.
const inkRules=(()=>{
 const types=Object.freeze(['ballpoint','fountain','quill','brush','typewriter','universal']);
 const order=['desk','bag','legacy'];
 function totals(state){
   const result=Object.fromEntries(types.map(k=>[k,0]));
   for(const item of state.inkItems)if(types.includes(item.type))result[item.type]+=item.amount;
   return result;
 }
 function sync(state){Object.assign(state.inks,totals(state));return state.inks}
 function available(state,type){const n=totals(state);return type==='universal'?n.universal:(n[type]||0)+n.universal}
 function take(state,type,count){
   count=Math.floor(count);
   if(!types.includes(type)||!Number.isFinite(count)||count<1)return null;
   const n=totals(state);
   if((type==='universal'?n.universal:n[type]+n.universal)<count)return null;
   const sources=[],empty=new Set();
   // The old implementation selected the smallest remaining container in each location.
   // Once selected, its decreasing balance keeps it first until exhausted.
   for(const source of type==='universal'?['universal']:[type,'universal']){
     const items=state.inkItems.filter(q=>q.type===source&&q.amount>0).sort((a,b)=>order.indexOf(a.location)-order.indexOf(b.location)||a.amount-b.amount);
     for(const q of items){
       const used=Math.min(count-sources.length,q.amount);
       if(!used)break;
       q.amount-=used;n[source]-=used;
       for(let i=0;i<used;i++)sources.push(source);
       if(!q.amount){empty.add(q);state.emptyInkPending=state.emptyInkPending||{};state.emptyInkPending[source]=(state.emptyInkPending[source]||0)+1}
       if(sources.length===count)break;
     }
     if(sources.length===count)break;
   }
   if(empty.size)state.inkItems=state.inkItems.filter(q=>!empty.has(q));
   Object.assign(state.inks,n);
   return sources;
 }
 return {types,totals,sync,available,take};
})();
if(typeof module!=='undefined')module.exports=inkRules;
