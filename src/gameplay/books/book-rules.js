// Explicit-state economy commands, independent of rendering and persistence.
const bookRules=(()=>{
 function has(state,requirements){return Object.entries(requirements).every(([c,n])=>(state.inv[c]||0)>=n)}
 function writeLine(state,books,countGlyphs){
   const i=state.selected,book=books[i],line=book?.lines[state.pos[i]];
   if(!line)return null;
   const required=countGlyphs(line);
   if(!has(state,required))return null;
   for(const [c,n] of Object.entries(required))state.inv[c]-=n;
   const earned=Object.values(required).reduce((a,b)=>a+b,0);
   state.pos[i]++;const completed=state.pos[i]===book.lines.length;
   state.points+=earned+(completed?10:0);
   return {earned,completed};
 }
 function exchange(state,c){if(c===null||(state.inv[c]||0)<5)return false;state.inv[c]-=5;state.points++;return true}
 function unlock(state,books,countGlyphs){
   const added=[];
   for(let i=1;i<books.length;i++)if(!state.unlocked.includes(i)&&has(state,countGlyphs(books[i].name))){state.unlocked.push(i);state.points+=5;added.push(i)}
   return added;
 }
 function select(state,index,markTutorial=false){
   if(!Number.isInteger(index)||!state.unlocked.includes(index))return false;
   const tutorial=markTutorial&&index===0&&!state.shelfTutorialDone;
   if(state.selected===index&&!tutorial)return false;
   state.selected=index;if(tutorial)state.shelfTutorialDone=true;return true;
 }
 return {has,writeLine,exchange,unlock,select};
})();
if(typeof module!=='undefined')module.exports=bookRules;
