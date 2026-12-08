/* Synthetic isolated geometry benchmark; no production limits or saves are changed. */
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const {performance}=require('node:perf_hooks');
const root=path.join(__dirname,'..'),context=vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(root,'src/world/furniture-geometry.js'),'utf8')+'\nglobalThis.geometry=furnitureGeometry',context);
const g=context.geometry;
function sample(fn,n){const a=[];for(let i=0;i<n;i++){const t=performance.now();fn(i);a.push(performance.now()-t)}a.sort((a,b)=>a-b);return {samples:n,meanMs:a.reduce((a,b)=>a+b,0)/n,p95Ms:a[Math.ceil(n*.95)-1],p99Ms:a[Math.ceil(n*.99)-1]}}
const result=[];
for(const n of [30,100,300,1000]){
 const items=Array.from({length:n},(_,i)=>({instanceId:'test-'+i,x:(i%40)*22,y:Math.floor(i/40)*22,w:11,h:11,cols:1,rows:1,height:.75,space:{width:1,depth:1,step:1,collision:[[true]],cover:[[false]]}}));
 assert.equal(g.renderQueue(items,11).length,n);
 const cold=sample(i=>{items[0].x=i%2;g.renderQueue(items,11)},20);
 const sort=sample(()=>g.renderQueue(items,11),20),collision=sample(i=>{const q=items[i%n],rect={x:q.x,y:q.y,w:11,h:11};assert.ok(g.spatialQuery(items,rect,11).some(f=>g.actorBlocks(f,rect,11)))},100);
 const player=sample(i=>g.renderQueue(items,11,{player:true,x:0,y:i,w:22,h:11,depthKey:i+11}),100);
 const rotation=sample(i=>{const q=items[i%n];assert.equal(g.orient(q.space,i%4).width,1)},100);
 result.push({objects:n,cold,sort,player,collision,rotation});
}
fs.mkdirSync(path.join(root,'artifacts'),{recursive:true});fs.writeFileSync(path.join(root,'artifacts','geometry-performance.json'),JSON.stringify({node:process.version,platform:process.platform,results:result},null,2));console.log(JSON.stringify(result,null,2));
