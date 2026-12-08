// Opt-in metrics. No sample arrays or DOM work when disabled.
const performanceMonitor=(()=>{
 let enabled=false,lastFrame=null,frames=[],samples=[],stats={},counts={},observer=null,lastReport=0,started=0;
 const limit=240;
 function set(on){enabled=!!on;lastFrame=null;frames=[];samples=[];stats={};counts={};lastReport=0;started=performance.now();if(observer){observer.disconnect();observer=null}if(enabled&&typeof MutationObserver==='function'){observer=new MutationObserver(records=>count('DOM mutations',records.filter(r=>r.target.id!=='perf-monitor').length));observer.observe(document.body,{childList:true,subtree:true})}const el=document.getElementById('perf-monitor');if(el)el.hidden=!enabled}
 function count(name,n=1){if(enabled)counts[name]=(counts[name]||0)+n}
 function gauge(name,n){if(enabled)stats[name]=n}
 function begin(){return enabled?performance.now():null}
 function end(name,start){if(start!==null&&enabled)stats[name+' ms']=performance.now()-start}
 function push(a,n){a.push(n);if(a.length>limit)a.shift()}
 function frame(now){if(!enabled)return;if(lastFrame!==null&&now-lastFrame<1000)push(frames,now-lastFrame);lastFrame=now;count('frames')}
 function percentile(a,q){if(!a.length)return 0;const b=[...a].sort((x,y)=>x-y);return b[Math.min(b.length-1,Math.ceil(b.length*q)-1)]}
 function snapshot(){const avg=frames.length?frames.reduce((a,b)=>a+b,0)/frames.length:0;return {durationMs:performance.now()-started,frameSamples:frames.length,fps:avg?1000/avg:0,averageMs:avg,p95Ms:percentile(frames,.95),p99Ms:percentile(frames,.99),...stats,counts:{...counts}}}
 function report(now){if(!enabled||now-lastReport<500)return;lastReport=now;const d=snapshot(),el=document.getElementById('perf-monitor');if(el)el.textContent='FPS '+d.fps.toFixed(1)+' | 平均 '+d.averageMs.toFixed(1)+' ms | P95 '+d.p95Ms.toFixed(1)+' | P99 '+d.p99Ms.toFixed(1)+'\n'+Object.entries(stats).map(([k,v])=>k+': '+(Number.isInteger(v)?v:v.toFixed(2))).join(' · ')+'\n'+Object.entries(counts).map(([k,v])=>k+': '+v).join(' · ')}
 return {set,count,gauge,begin,end,frame,report,snapshot,get enabled(){return enabled}};
})();
