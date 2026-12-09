let bookPage=-1,bookContentsKey=null;
function updateBookList(){
 const key=s.unlocked.join(',')+'|'+s.spaceSigned;
 if(economyViewCache.shelf!==key){
   economyViewCache.shelf=key;
   $('books').replaceChildren();for(let i of s.unlocked){let b=document.createElement('button');b.textContent=books[i].name;b.className=i===s.selected?'selected':'';b.onclick=()=>{bookPage=-1;$('book-contents').open=false;$('book-reward-status').textContent='';mutateGame('book.select',['books','tutorial'],state=>bookRules.select(state,i,active===panel&&shelfMode),{persistence:'immediate'});render();if(active===panel&&shelfMode){history.pushState({studyModal:true,book:true},'');showBook(true)}};$('books').append(b)}if(s.spaceSigned){const n=document.createElement('button');n.textContent='自由筆記本';n.onclick=()=>{history.pushState({studyModal:true,book:true},'');showBook(true,false,true)};$('books').append(n)}if(s.spaceSigned){const b=document.createElement('button');b.textContent='虛擬空間使用協議';b.onclick=()=>{history.pushState({studyModal:true,book:true},'');showBook(true,true)};$('books').append(b)}
 }
 for(const [j,i] of s.unlocked.entries())$('books').children[j]?.classList.toggle('selected',i===s.selected);
}
function updateBookProgress(){
 const book=books[s.selected],pos=s.pos[s.selected],line=book.lines[pos],key=s.selected+':'+pos;
 if(economyViewCache.paper!==key){
   economyViewCache.paper=key;
   const chapter=bookRules.chapterData(book,pos);
   const chapterProgress=chapter?`${chapter.title}（${pos-chapter.start} / ${chapter.end-chapter.start} 行） · `:'';
   setText('progress',`${chapterProgress}全書 ${pos} / ${book.lines.length} 行 · 完頁 +${bookRules.PAGE_REWARD}${book.chapterRanges?.length?' · 完章 +'+bookRules.CHAPTER_REWARD:''} · 完本 +${bookRules.BOOK_REWARD} 積分`);
   $('needed').replaceChildren();
   for(const c of Array.from(line||'').filter(c=>!/\s/.test(c))){const el=document.createElement('span');el.textContent=c;$('needed').append(el)}
 }
 renderBookContents(book,pos);
 renderBookPage();
 const used={};for(const el of $('needed').children){const k=normalizeGlyphs(el.textContent);used[k]=(used[k]||0)+1;el.classList.toggle('ready',(s.inv[k]||0)>=used[k])}
 $('write').disabled=!line||!has(line);setText('write',line?'書寫下一行':'已完本');
}
function renderBookContents(book,pos){
 const entries=bookRules.chapterContents(book,pos),toc=$('book-contents'),list=$('book-contents-list');
 toc.hidden=entries.length<2;
 if(toc.hidden)toc.open=false;
 const key=s.selected+':'+JSON.stringify(entries);
 if(key===bookContentsKey)return;
 bookContentsKey=key;
 list.replaceChildren();
 if(toc.hidden)return;
 for(const entry of entries){
   const button=document.createElement('button');
   button.type='button';button.textContent=entry.title+'　'+(entry.complete?'已完成':'書寫中')+'　第 '+(entry.page+1)+' 頁';
   button.onclick=()=>{bookPage=entry.page;toc.open=false;renderBookPage();$('paper').scrollTop=0;toc.querySelector('summary').focus({preventScroll:true})};
   list.append(button);
 }
}
function renderBookPage(){
 const book=books[s.selected],pos=s.pos[s.selected],page=bookRules.pageData(book,pos,bookPage);
 setText('paper','《'+book.name+'》\n\n'+(pos===0?'尚未書寫。':page.text||'本章尚未書寫。'));
 setText('book-page-label',(page.index+1)+' / '+page.pages);
 setText('book-chapter-label',page.chapter?.title||'');
 $('book-chapter-label').hidden=!page.chapter;
 $('book-prev').disabled=page.index===0;
 $('book-next').disabled=page.index===page.pages-1;
}
$('book-prev').onclick=()=>{bookPage=bookRules.pageData(books[s.selected],s.pos[s.selected],bookPage).index-1;renderBookPage();$('paper').scrollTop=0};
$('book-next').onclick=()=>{bookPage=bookRules.pageData(books[s.selected],s.pos[s.selected],bookPage).index+1;renderBookPage();$('paper').scrollTop=0};
$('write').onclick=()=>{
 const result=mutateGame('book.write',['books','glyphs','points'],state=>bookRules.writeLine(state,books,counts));if(!result)return;
 bookPage=-1;
 const {earned,completed,pageBonus,chapterBonus}=result;
 const message=(completed?'完本！':chapterBonus?'完成一章！':pageBonus?'完成一頁！':'成功書寫一行，')+'獲得 '+earned+' 書寫積分'+(pageBonus?'、'+pageBonus+' 完頁積分':'')+(chapterBonus?'、'+chapterBonus+' 完章積分':'')+(completed?'及 '+bookRules.BOOK_REWARD+' 完本積分':'')+'。';
 $('status').textContent=message;
 $('book-reward-status').textContent=message;
 render();
};
$('reset').onclick=()=>replaceLocalSave(JSON.stringify(fresh()),'重置試玩進度？舊資料會先封存，確認後重新載入新遊戲。');
