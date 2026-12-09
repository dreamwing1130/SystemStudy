// Dip pen: five taps, one random acquired-book glyph, one shared quill ink drop.
const DIP_TAPS=5,DIP_REPEAT_MS=200;
function dipPool(state,bookList){
 return [...new Set(state.unlocked.flatMap(i=>{const book=bookList[i];return book?materialChars([book.name,...book.lines].join('')):[]}))];
}
function tapDipPen(state,bookList,random=Math.random){
 if(state.pen!=='dip'||inkRules.available(state,'quill')<1)return null;
 const chars=dipPool(state,bookList);
 if(!chars.length)return null;
 const taps=(state.dipClicks||0)+1;
 if(taps<DIP_TAPS){state.dipClicks=taps;return {taps,glyph:null}}
 const c=chars[Math.min(chars.length-1,Math.floor(random()*chars.length))];
 if(!inkRules.take(state,'quill',1))return null;
 awardGlyph(state,c,1);
 state.dipGlyphs=state.dipGlyphs||{};
 state.dipGlyphs[c]=(state.dipGlyphs[c]||0)+1;
 state.dipClicks=0;
 return {taps:0,glyph:c};
}
let dipHoldTimer=null,dipHoldSource=null,dipMouseHandled=false;
function stopDipHold(source){
 if(source&&source!==dipHoldSource)return;
 if(dipHoldTimer!==null)clearInterval(dipHoldTimer);
 dipHoldTimer=null;dipHoldSource=null;
}
function canHoldDip(){
 return s.pen==='dip'&&active===panel&&panel.open&&!folderOpen&&!document.hidden&&
   $('panel-body').contains($('dip-area'))&&!$('dip-area').hidden&&!$('dip-bottle').disabled;
}
function renderDipPen(){
 const taps=s.dipClicks||0,available=inkAvailable('quill');
 setText('dip-progress',taps+' / '+DIP_TAPS);
 $('dip-meter').value=taps;
 setText('dip-ink','羽毛筆共用墨水：'+s.inks.quill+' 滴 · 萬能 '+s.inks.universal+' 滴');
 $('dip-bottle').disabled=available<1||!dipPool(s,books).length;
 if($('dip-bottle').disabled){
   stopDipHold();
   if(available<1)setText('dip-status','墨水不足，請補充羽毛筆墨水或萬能墨水。');
 }
}
function performDipTap(){
 const result=mutateGame('pen.dip',['penStates','glyphs','ink','inventory'],state=>tapDipPen(state,books));
 if(!result){renderDipPen();return false}
 if(result.glyph!==null){
   $('dip-status').textContent='獲得字材「'+result.glyph+'」×1，消耗 1 滴墨水';
   penSfx('collect');
   render({pen:false});
 }else{
   $('dip-status').textContent='沾水中…再點 '+(DIP_TAPS-result.taps)+' 下';
   if(!saveHealth.blocked)saveScheduler.defer();
 }
 renderDipPen();return true;
}
function startDipHold(source){
 if(dipHoldSource||!canHoldDip())return false;
 dipHoldSource=source;
 if(!performDipTap()||!canHoldDip()){stopDipHold();return true}
 dipHoldTimer=setInterval(()=>{if(!canHoldDip()||!performDipTap())stopDipHold()},DIP_REPEAT_MS);
 return true;
}
// Mouse-down counts once; suppress the matching mouse click on release. Touch and
// keyboard-generated clicks keep their ordinary single-tap behavior.
if($('dip-bottle')){
 const bottle=$('dip-bottle');
 bottle.addEventListener('pointerdown',e=>{
   dipMouseHandled=false;
   if(e.pointerType!=='mouse'||e.button!==0)return;
   dipMouseHandled=startDipHold('mouse');
   if(dipHoldSource==='mouse'){try{bottle.setPointerCapture(e.pointerId)}catch{}}
 });
 bottle.onclick=e=>{
   if(e.detail>0&&dipMouseHandled){dipMouseHandled=false;return}
   performDipTap();
 };
 bottle.addEventListener('lostpointercapture',()=>stopDipHold('mouse'));
 window.addEventListener('pointerup',e=>{if(e.pointerType==='mouse')stopDipHold('mouse')});
 window.addEventListener('pointercancel',e=>{if(e.pointerType==='mouse')stopDipHold('mouse')});
 window.addEventListener('blur',()=>stopDipHold());
 window.addEventListener('pagehide',()=>stopDipHold());
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopDipHold()});
}
