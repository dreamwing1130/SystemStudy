// Pure rules shared by inventory, furniture and future storage containers.
const storageRules=(()=>{
 const tiers=[{min:1,size:'micro',floor:[.5,.5],bag:[1,1]},{min:10,size:'micro',floor:[1,.5],bag:[2,1]},{min:100,size:'small',floor:[1,1],bag:[2,2]},{min:1000,size:'small',floor:[2,2],bag:[4,4]},{min:10000,size:'medium',floor:[3,3],bag:null},{min:100000,size:'large',floor:[5,5],bag:null}];
 function count(n){if(!Number.isSafeInteger(n)||n<1)throw new RangeError('invalid quantity');return n}
 function bottleTier(n){count(n);const t=tiers.filter(t=>t.min<=n).pop();return {...t,floor:[...t.floor],bag:t.bag&&[...t.bag]}}
 function splitBottle(n){count(n);if(n===1)return null;const moved=Math.floor(n/2),remaining=n-moved;return {remaining:{quantity:remaining,...bottleTier(remaining)},moved:{quantity:moved,...bottleTier(moved)}}}
 function fits(container,item,x,y,ignoreId){const [w,h]=item.bag||[];return Number.isInteger(x)&&Number.isInteger(y)&&Number.isInteger(w)&&Number.isInteger(h)&&w>0&&h>0&&x>=0&&y>=0&&x+w<=container.width&&y+h<=container.height&&!container.items.some(q=>(ignoreId===undefined||q.id!==ignoreId)&&x<q.x+q.bag[0]&&x+w>q.x&&y<q.y+q.bag[1]&&y+h>q.y)}
 function firstFit(container,item){for(let y=0;y<container.height;y++)for(let x=0;x<container.width;x++)if(fits(container,item,x,y))return {x,y};return null}
 function backpack(){return {width:10,height:10,items:[]}}
 const inkTypes=['ballpoint','fountain','quill','brush','typewriter','universal'];
 function deskAccepts(items,type){return inkTypes.includes(type)&&items.filter(i=>i.type===type).length<10}
 return {bottleTier,splitBottle,fits,firstFit,backpack,deskAccepts};
})();
if(typeof module!=='undefined')module.exports=storageRules;
