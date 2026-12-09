// Explicit-state economy commands, independent of rendering and persistence.
const bookRules=(()=>{
 function has(state,requirements){return Object.entries(requirements).every(([c,n])=>(state.inv[c]||0)>=n)}
 // Dip-pen glyphs can be spent normally, but cannot satisfy automatic book titles.
 function spendGlyph(state,c,n){
   state.inv[c]-=n;
   if(state.dipGlyphs?.[c]){
     const remaining=Math.max(0,state.dipGlyphs[c]-n);
     if(remaining)state.dipGlyphs[c]=remaining;else delete state.dipGlyphs[c];
   }
 }
 function hasTitle(state,requirements){return Object.entries(requirements).every(([c,n])=>(state.inv[c]||0)-(state.dipGlyphs?.[c]||0)>=n)}
 const PAGE_REWARD=50, CHAPTER_REWARD=500, BOOK_REWARD=1000;
 function pageStarts(book){return book.pageStarts||Array.from({length:Math.max(1,Math.ceil(book.lines.length/8))},(_,i)=>i*8)}
 function writeLine(state,books,countGlyphs){
   const i=state.selected,book=books[i],line=book?.lines[state.pos[i]];
   if(!line)return null;
   const required=countGlyphs(line);
   if(!has(state,required))return null;
   for(const [c,n] of Object.entries(required))spendGlyph(state,c,n);
   const earned=Object.values(required).reduce((a,b)=>a+b,0);
   state.pos[i]++;const completed=state.pos[i]===book.lines.length;
   const pageCompleted=completed||pageStarts(book).includes(state.pos[i]);
   const pageBonus=pageCompleted?PAGE_REWARD:0;
   const chapterBonus=book.chapterRanges?.some(ch=>ch.end===state.pos[i])?CHAPTER_REWARD:0;
   state.points+=earned+pageBonus+chapterBonus+(completed?BOOK_REWARD:0);
   return {earned,completed,pageCompleted,pageBonus,chapterBonus};
 }
 function exchange(state,c){if(c===null||(state.inv[c]||0)<5)return false;spendGlyph(state,c,5);state.points++;return true}
 function unlock(state,books,countGlyphs){
   const added=[];
   for(let i=1;i<books.length;i++)if(!state.unlocked.includes(i)&&hasTitle(state,countGlyphs(books[i].name))){state.unlocked.push(i);state.points+=5;added.push(i)}
   return added;
 }
 function select(state,index,markTutorial=false){
   if(!Number.isInteger(index)||!state.unlocked.includes(index))return false;
   const tutorial=markTutorial&&index===0&&!state.shelfTutorialDone;
   if(state.selected===index&&!tutorial)return false;
   state.selected=index;if(tutorial)state.shelfTutorialDone=true;return true;
 }
 // Only written content is readable. Fixed page boundaries do not change with viewport size.
 function pageData(book,progress,page=-1){
   const starts=pageStarts(book);
   const written=starts.filter(start=>start===0||start<progress);
   // A just-unlocked chapter may be opened before its first line is written.
   const available=starts.filter(start=>start===0||start<progress||(start===progress&&book.chapterRanges?.some(ch=>ch.start===start)));
   const index=page<0?written.length-1:Math.max(0,Math.min(page,available.length-1));
   const start=available[index],end=Math.min(progress,starts[index+1]??book.lines.length);
   return {index,pages:available.length,text:book.lines.slice(start,end).join(book.joiner??'\n'),chapter:chapterData(book,start)};
 }
 function chapterContents(book,progress){
   const starts=pageStarts(book);
   return (book.chapterRanges||[]).filter(ch=>ch.start<=progress).map(ch=>({title:ch.title,page:starts.indexOf(ch.start),complete:progress>=ch.end}));
 }
 function chapterData(book,position){return book.chapterRanges?.find(ch=>ch.start<=position&&position<ch.end)||null}
 return {has,writeLine,exchange,unlock,select,pageData,chapterData,chapterContents,PAGE_REWARD,CHAPTER_REWARD,BOOK_REWARD};
})();
if(typeof module!=='undefined')module.exports=bookRules;
