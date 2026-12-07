// Pure container transactions: callers commit returned copies only on success.
const containerRules=(()=>{
 const sizes={normal:{floor:[1,1],bag:[2,2],folded:[1,1],inside:3},large:{floor:[2,2],bag:[4,4],folded:[2,1],inside:5}};
 function box(id,size='normal',folded=true){
   const q=sizes[size];if(!q||typeof id!=='string'||!id)throw new RangeError('invalid box');
   return {id,kind:'box',size,folded,bag:[...(folded?q.folded:q.bag)],floor:folded?[.5*q.folded[0],.5]:[...q.floor],items:[]};
 }
 function active(q){return q.kind==='box'&&!q.folded}
 function interior(q){return active(q)?{width:sizes[q.size].inside,height:sizes[q.size].inside,items:q.items}:null}
 function fits(c,q,x,y){const [w,h]=q.bag||[];return Number.isInteger(x)&&Number.isInteger(y)&&Number.isInteger(w)&&Number.isInteger(h)&&w>0&&h>0&&x>=0&&y>=0&&x+w<=c.width&&y+h<=c.height&&!c.items.some(i=>x<i.x+i.bag[0]&&x+w>i.x&&y<i.y+i.bag[1]&&y+h>i.y)}
 function place(c,q){if(c.items.some(i=>i.id===q.id))return null;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(fits(c,q,x,y))return {...c,items:[...c.items,{...q,x,y}]};return null}
 function transfer(from,to,id,{inside=false}={}){
   if(from===to)return null;const q=from.items.find(i=>i.id===id);if(!q||inside&&(active(q)||q.items?.length))return null;
   const next=place(to,q);return next?{from:{...from,items:from.items.filter(i=>i.id!==id)},to:next}:null;
 }
 function fold(c,id,folded){
   const q=c.items.find(i=>i.id===id);if(!q||q.kind!=='box'||q.folded===folded||q.items.length)return null;
   const next=box(q.id,q.size,folded),rest={...c,items:c.items.filter(i=>i.id!==id)};
   return place(rest,next);
 }
 function rackChange(rack,size,delta){if(!sizes[size]||!Number.isSafeInteger(delta))return null;const n=(rack[size]||0)+delta;if(!Number.isSafeInteger(n)||n<0)return null;return {...rack,[size]:n}}
 return {box,active,interior,place,transfer,fold,rackChange};
})();
if(typeof module!=='undefined')module.exports=containerRules;
