// Dip pen: five deliberate taps, one random glyph from the full acquired-book collection.
const DIP_TAPS=5;
function dipPool(state,bookList){
 return [...new Set(state.unlocked.flatMap(i=>{const book=bookList[i];return book?materialChars([book.name,...book.lines].join('')):[]}))];
}
function tapDipPen(state,bookList,random=Math.random){
 if(state.pen!=='dip')return null;
 const chars=dipPool(state,bookList);
 if(!chars.length)return null;
 const taps=(state.dipClicks||0)+1;
 if(taps<DIP_TAPS){state.dipClicks=taps;return {taps,glyph:null}}
 const c=chars[Math.min(chars.length-1,Math.floor(random()*chars.length))];
 awardGlyph(state,c,1);
 state.dipGlyphs=state.dipGlyphs||{};
 state.dipGlyphs[c]=(state.dipGlyphs[c]||0)+1;
 state.dipClicks=0;
 return {taps:0,glyph:c};
}
function renderDipPen(){
 const taps=s.dipClicks||0;
 $('dip-progress').textContent=taps+' / '+DIP_TAPS;
 $('dip-meter').value=taps;
 $('dip-bottle').disabled=!dipPool(s,books).length;
}
if($('dip-bottle'))$('dip-bottle').onclick=()=>{
 const result=mutateGame('pen.dip',['penStates','glyphs'],state=>tapDipPen(state,books));
 if(!result)return;
 if(result.glyph!==null){
   $('dip-status').textContent='獲得字材「'+result.glyph+'」×1';
   penSfx('collect');
   render({pen:false});
 }else{
   $('dip-status').textContent='沾水中…再點 '+(DIP_TAPS-result.taps)+' 下';
   if(!saveHealth.blocked)saveScheduler.defer();
 }
 renderDipPen();
};
