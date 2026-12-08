let detailGlyph=null;function showGlyph(c){detailGlyph=c;$('inventory').hidden=c!==null;$('glyph-detail').hidden=c===null;if(c!==null){const n=s.inv[c]||0;$('glyph-detail-title').textContent='字材「'+c+'」';$('glyph-detail-count').textContent='持有 '+n+' 個';$('glyph-exchange').disabled=n<5}}function prepareEconomyState(){daily();notebookState();preparePenState()}
// Compatibility command for legacy callers; pure refreshes use renderEconomyView.
function render(options={}){prepareEconomyState();renderEconomyView(options);save({ifChanged:true})}
// View-only data presentation. Mutations are prepared by the caller.
const economyViewCache={shelf:null,paper:null,needed:null,glyphs:null};
function setText(id,value){const el=$(id),text=String(value);if(el.textContent!==text)el.textContent=text}
function updatePlayerView(){setText('player-name',s.systemName||'');$('player-name').hidden=!s.systemName;setText('menu-player-name',s.systemName||'尚未命名');setText('points',s.points)}
function updateBookList(){
 const key=s.unlocked.join(',')+'|'+s.spaceSigned;
 if(economyViewCache.shelf!==key){
   economyViewCache.shelf=key;
   $('books').replaceChildren();for(let i of s.unlocked){let b=document.createElement('button');b.textContent=books[i].name;b.className=i===s.selected?'selected':'';b.onclick=()=>{mutateGame('book.select',['books','tutorial'],state=>bookRules.select(state,i,active===panel&&shelfMode),{persistence:'immediate'});render();if(active===panel&&shelfMode){history.pushState({studyModal:true,book:true},'');showBook(true)}};$('books').append(b)}if(s.spaceSigned){const n=document.createElement('button');n.textContent='自由筆記本';n.onclick=()=>{history.pushState({studyModal:true,book:true},'');showBook(true,false,true)};$('books').append(n)}if(s.spaceSigned){const b=document.createElement('button');b.textContent='虛擬空間使用協議';b.onclick=()=>{history.pushState({studyModal:true,book:true},'');showBook(true,true)};$('books').append(b)}
 }
 for(const [j,i] of s.unlocked.entries())$('books').children[j]?.classList.toggle('selected',i===s.selected);
}
function updateBookProgress(){
 const book=books[s.selected],pos=s.pos[s.selected],line=book.lines[pos],key=s.selected+':'+pos;
 if(economyViewCache.paper!==key){
   economyViewCache.paper=key;
   setText('paper','《'+book.name+'》\n\n'+book.lines.slice(0,pos).join('\n')+(pos===0?'尚未書寫。':''));
   setText('progress',`進度 ${pos} / ${book.lines.length} 行`);
   $('needed').replaceChildren();
   for(const c of Array.from(line||'').filter(c=>!/\s/.test(c))){const el=document.createElement('span');el.textContent=c;$('needed').append(el)}
 }
 const used={};for(const el of $('needed').children){const k=normalizeGlyphs(el.textContent);used[k]=(used[k]||0)+1;el.classList.toggle('ready',(s.inv[k]||0)>=used[k])}
 $('write').disabled=!line||!has(line);setText('write',line?'書寫下一行':'已完本');
}
function updateGlyphView(){
 const entries=Object.entries(s.inv).filter(x=>x[1]>0).sort((a,b)=>(s.invOrder[b[0]]||0)-(s.invOrder[a[0]]||0));
 const key=JSON.stringify(entries);
 if(economyViewCache.glyphs!==key){
   economyViewCache.glyphs=key;
   setText('count',`${entries.length} 種 · ${entries.reduce((a,b)=>a+b[1],0)} 字`);
   const root=$('inventory'),existing=new Map([...root.children].map(el=>[el.dataset.glyph,el]));
   for(const [index,[c,n]] of entries.entries()){
     let tile=existing.get(c);existing.delete(c);
     if(!tile){tile=document.createElement('button');tile.className='tile';tile.dataset.glyph=c;tile.textContent=c;tile.append(document.createElement('small'));tile.onclick=()=>{history.pushState({folder:true,glyph:c},'');showGlyph(c);keyboardFocus($('glyph-exchange').disabled?$('folder-close'):$('glyph-exchange'))}}
     const count=tile.lastElementChild;if(count.textContent!=='×'+n)count.textContent='×'+n;
     if(root.children[index]!==tile)root.insertBefore(tile,root.children[index]||null);
   }
   for(const el of existing.values())el.remove();
 }
 showGlyph(detailGlyph);
}
function renderEconomyView({pen=true}={}){
 updatePlayerView();refreshInkUI();updateBookList();updateBookProgress();updateGlyphView();
 if(pen)renderPenView();renderNotebook();
 if(typeof paginateShelf==='function')requestAnimationFrame(paginateShelf);
}

$('write').onclick=()=>{
 const result=mutateGame('book.write',['books','glyphs','points'],state=>bookRules.writeLine(state,books,counts));if(!result)return;
 const {earned,completed}=result;
 $('status').textContent=completed?'完本！獲得 '+earned+' 書寫積分及 10 完本積分。':'成功書寫一行，獲得 '+earned+' 積分。';
 render();
};$('reset').onclick=()=>replaceLocalSave(JSON.stringify(fresh()),'重置試玩進度？舊資料會先封存，確認後重新載入新遊戲。');
// Free writing: append-only entries, local-day reward cap, reusable publishing data.
const NOTEBOOK_DAILY_LIMIT=100,NOTEBOOK_PAGE_SIZE=10;let notebookPage=-1;
function notebookPageData(entries,page){const pages=Math.max(1,Math.ceil(entries.length/NOTEBOOK_PAGE_SIZE));const index=page<0?pages-1:Math.max(0,Math.min(page,pages-1));return {pages,index,entries:entries.slice(index*NOTEBOOK_PAGE_SIZE,(index+1)*NOTEBOOK_PAGE_SIZE)}}
function notebookState(){const n=s.notebook||(s.notebook={entries:[],day:'',earned:0,draft:'',pen:'ballpoint'});if(!['ballpoint','fountain','quill','brush','typewriter'].includes(n.pen))n.pen='ballpoint';if(n.day!==day()){n.day=day();n.earned=0}return n}
function notebookQuote(t,ink,earned){const chars=materialChars(t);return {chars,cost:chars.length,missing:Math.max(0,chars.length-ink),reward:Math.min(chars.length,Math.max(0,NOTEBOOK_DAILY_LIMIT-earned))}}
function renderNotebook(){const n=s.notebook,input=$('notebook-draft');if(input.value!==n.draft)input.value=n.draft||'';const select=$('notebook-pen');if(select&&select.value!==n.pen)select.value=n.pen;const available=inkAvailable(n.pen);const q=notebookQuote(input.value,available,n.earned);$('notebook-limit').textContent='今日書寫收益 '+n.earned+' / '+NOTEBOOK_DAILY_LIMIT+' 積分 · 可用 '+available+' 滴（含萬能 '+s.inks.universal+' 滴）';const page=notebookPageData(n.entries,notebookPage);setText('notebook-pages',page.entries.length?page.entries.map(x=>x.text).join('\n\n'):'尚未書寫任何筆記。');setText('notebook-page-label',(page.index+1)+' / '+page.pages);$('notebook-prev').disabled=page.index===0;$('notebook-next').disabled=page.index>=page.pages-1;$('notebook-status').textContent='本次 '+q.chars.length+' 字，消耗 '+q.cost+' 滴墨水，預計獲得 '+q.reward+' 積分'+(q.missing?'（墨水不足 '+q.missing+' 滴）':q.reward<q.chars.length?'（超出每日上限的文字不計分）':'');$('notebook-write').disabled=!s.spaceSigned||!q.chars.length||q.missing>0}
$('notebook-prev').onclick=()=>{notebookPage=notebookPageData(s.notebook.entries,notebookPage).index-1;renderNotebook()};
$('notebook-next').onclick=()=>{notebookPage=notebookPageData(s.notebook.entries,notebookPage).index+1;renderNotebook()};
$('notebook-pen').addEventListener('change',()=>{const value=$('notebook-pen').value;mutateGame('notebook.pen',['notebook'],state=>{if(!penStateRules.supports(value)||state.notebook.pen===value)return false;state.notebook.pen=value;return true},{persistence:'immediate'});renderNotebook()});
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

// Daily rollover is a state operation, not a pen-board initialization.
function refreshDailyState(){
 const today=day();
 if(s.day===today&&s.notebook?.day===today)return false;
 daily();notebookState();save({ifChanged:true});
 renderEconomyView({pen:false});return true;
}
function startDailyRefresh(){return setInterval(refreshDailyState,30000)}

