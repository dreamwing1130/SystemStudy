// Free writing: append-only entries, local-day reward cap, reusable publishing data.
const NOTEBOOK_DAILY_LIMIT=100,NOTEBOOK_PAGE_SIZE=10;let notebookPage=-1;
function notebookPageData(entries,page){const pages=Math.max(1,Math.ceil(entries.length/NOTEBOOK_PAGE_SIZE));const index=page<0?pages-1:Math.max(0,Math.min(page,pages-1));return {pages,index,entries:entries.slice(index*NOTEBOOK_PAGE_SIZE,(index+1)*NOTEBOOK_PAGE_SIZE)}}
function notebookState(){const n=s.notebook||(s.notebook={entries:[],day:'',earned:0,draft:'',pen:'ballpoint'});if(!['ballpoint','fountain','quill','brush','typewriter'].includes(n.pen))n.pen='ballpoint';if(n.day!==day()){n.day=day();n.earned=0}return n}
function notebookQuote(t,ink,earned){const chars=materialChars(t);return {chars,cost:chars.length,missing:Math.max(0,chars.length-ink),reward:Math.min(chars.length,Math.max(0,NOTEBOOK_DAILY_LIMIT-earned))}}
function renderNotebook(){const n=s.notebook,input=$('notebook-draft');if(input.value!==n.draft)input.value=n.draft||'';const select=$('notebook-pen');if(select&&select.value!==n.pen)select.value=n.pen;const available=inkAvailable(n.pen);const q=notebookQuote(input.value,available,n.earned);$('notebook-limit').textContent='今日書寫收益 '+n.earned+' / '+NOTEBOOK_DAILY_LIMIT+' 積分 · 可用 '+available+' 滴（含萬能 '+s.inks.universal+' 滴）';const page=notebookPageData(n.entries,notebookPage);setText('notebook-pages',page.entries.length?page.entries.map(x=>x.text).join('\n\n'):'尚未書寫任何筆記。');setText('notebook-page-label',(page.index+1)+' / '+page.pages);$('notebook-prev').disabled=page.index===0;$('notebook-next').disabled=page.index>=page.pages-1;$('notebook-status').textContent='本次 '+q.chars.length+' 字，消耗 '+q.cost+' 滴墨水，預計獲得 '+q.reward+' 積分'+(q.missing?'（墨水不足 '+q.missing+' 滴）':q.reward<q.chars.length?'（超出每日上限的文字不計分）':'');$('notebook-write').disabled=!s.spaceSigned||!q.chars.length||q.missing>0}
$('notebook-prev').onclick=()=>{notebookPage=notebookPageData(s.notebook.entries,notebookPage).index-1;renderNotebook()};
$('notebook-next').onclick=()=>{notebookPage=notebookPageData(s.notebook.entries,notebookPage).index+1;renderNotebook()};
$('notebook-pen').addEventListener('change',()=>{const value=$('notebook-pen').value;mutateGame('notebook.pen',['notebook'],state=>{if(value==='dip'||!penStateRules.supports(value)||state.notebook.pen===value)return false;state.notebook.pen=value;return true},{persistence:'immediate'});renderNotebook()});
window.addEventListener('pagehide',()=>saveScheduler.flush());
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveScheduler.flush()});
$('notebook-draft').addEventListener('input',()=>{const value=$('notebook-draft').value;mutateGame('notebook.draft',['notebook'],state=>{if(state.notebook.draft===value)return false;state.notebook.draft=value;return true});if(!saveHealth.blocked)saveScheduler.defer();renderNotebook()});
// One state transaction: validate first, then consume ink and append the entry.
function writeNotebookEntry(state){
 const n=state.notebook,t=n.draft||'',q=notebookQuote(t,inkRules.available(state,n.pen),n.earned);
 if(!state.spaceSigned||!q.chars.length||q.missing>0)return null;
 if(!inkRules.take(state,n.pen,q.cost))return null;
 n.entries.push({id:(n.entries.at(-1)?.id||0)+1,text:t,createdAt:new Date().toISOString(),reward:q.reward,inkCost:q.cost,pen:n.pen});
 n.earned+=q.reward;state.points+=q.reward;n.draft='';return q;
}
$('notebook-write').onclick=()=>{
 refreshDailyState();
 const q=mutateGame('notebook.write',['notebook','ink','inventory','points'],writeNotebookEntry,{persistence:'immediate'});
 if(!q)return;
 notebookPage=-1;renderEconomyView();
 $('notebook-status').textContent='已寫入筆記，消耗 '+q.cost+' 滴墨水，獲得 '+q.reward+' 積分。';penSfx('collect');
};
