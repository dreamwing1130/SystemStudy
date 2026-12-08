function switchPen(k){
 if(!penStateRules.supports(k))return false;
 if(typingRun)endTyping('本輪結束');
 mutateGame('pen.select',['pen'],state=>penStateRules.select(state,k));
 fill();save();return true;
}
$('pen-pair').onclick=()=>switchPen('ballpoint');$('pen-type').onclick=()=>switchPen('typewriter');
function preparePenState(){if(s.pen==='ballpoint')prepareBallpoint();else if(s.pen!=='typewriter')prepareExtraPen()}
function fill(){preparePenState();renderPenView()}
function renderPenView(){const t=s.pen==='typewriter',p=s.pen==='ballpoint';$('pair-area').hidden=!p;$('type-area').hidden=!t;$('extra-pen').hidden=p||t;for(const [k,id] of Object.entries({ballpoint:'pen-pair',fountain:'pen-fountain',quill:'pen-quill',brush:'pen-brush',typewriter:'pen-type'}))$(id).classList.toggle('selected',s.pen===k);if(p)renderBallpoint();else if(t)typingCoverage();else renderExtraView();$('panel').classList.toggle('typing',t&&$('panel-body').contains($('type-area')))}
// Explicit-state initialization; legacy callers use the adapter below.
const extraPenHelpers={sortBoard,makeBrushRecipes,makeChainBoard,shuffleCards};
function extraState(){return penStateRules.ensure(s,s.pen)}
function extraNew(p){penStateRules.reset(p,s.pen,pool(),extraPenHelpers)}

function extraAward(c,n,quiet=false){if(inkAvailable(s.pen)<1){$('extra-status').textContent='墨水不足。';sound(true);return false}inkSpend(s.pen,1);award(c,n);unlock();if(!quiet)sound(false);$('extra-status').textContent='獲得 '+n+' 個「'+c+'」';return true}

function selectExtraCell(state,p,i){
 if(state.penStates?.[state.pen]!==p||!Number.isInteger(i)||i<0||i>=p.board.length)return null;
 if(state.pen==='brush'){
 if(p.selected.length){const from=p.selected[0];p.selected=[];return {from}}
 if(p.board[i]){p.selected=[i];return {}}
 return null;
 }
 if(state.pen!=='fountain'||!p.board[i])return null;
 const c=p.board[i];
 if(p.selected.includes(i)){p.selected=p.selected.slice(0,p.selected.indexOf(i));return {}}
 if(!p.selected.length||p.board[p.selected[0]]===c&&extraAdjacent(p.selected.at(-1),i))p.selected.push(i);
 else p.selected=[i];
 return {chain:p.selected.length};
}
function extraPick(i){
 if(s.pen==='quill'){sortPick(i);return}
 const p=extraState(),result=mutateGame('pen.cell.select',['penStates'],state=>selectExtraCell(state,p,i));
 if(!result)return;
 if(s.pen==='brush'){if(result.from!==undefined&&result.from!==i)brushMerge(result.from,i);renderExtra();return}
 if(result.chain)penSfx('chain',result.chain);save();renderExtra();
}
function prepareExtraPen(){penStateRules.prepare(s,s.pen,pool(),extraPenHelpers)}
function renderExtra(){prepareExtraPen();renderExtraView()}
function renderExtraView(){const p=s.penStates[s.pen],chars=pool(),root=$('extra-board');if(s.pen==='quill'){root.replaceChildren();root.className='ink-sort';if(!p.board.length)root.textContent='目前沒有待收集的字。';$('brush-spawn').hidden=true;$('brush-sort').hidden=true;$('quill-tray').hidden=true;$('chain-lines').replaceChildren();$('extra-collect').hidden=true;$('extra-reset').textContent='重置本盤';$('extra-rule').textContent='選取墨水瓶，再選空瓶或頂端同字的瓶。四個同字裝滿即可收取（1 墨水）。';p.board.forEach((t,i)=>{const wrap=document.createElement('div');wrap.className='sort-wrap';const b=document.createElement('button');b.className='sort-bottle';b.classList.toggle('chosen',p.selected.includes(i));b.setAttribute('aria-label','墨水瓶 '+(i+1)+' '+t.join(' '));for(let j=3;j>=0;j--){const el=document.createElement('span');const c=t[j];el.textContent=c||'';if(c){el.style.background='hsl('+((c.codePointAt(0)*137.508)%360)+' 48% 76%)';el.style.color='#302820'}b.append(el)}b.onclick=()=>sortPick(i);wrap.append(b);if(t.length===4&&t.every(c=>c===t[0])){const collect=document.createElement('button');collect.className='sort-collect';collect.textContent='收取';collect.disabled=inkAvailable('quill')<1;collect.onclick=()=>sortCollect(i);wrap.append(collect)}root.append(wrap)});return}$('brush-spawn').hidden=s.pen!=='brush';$('brush-sort').hidden=s.pen!=='brush';$('brush-sort').disabled=!p.board.some(Boolean);$('brush-spawn').disabled=inkAvailable('brush')<1||!p.board.includes(null)||!chars.length;$('extra-reset').textContent=s.pen==='brush'?'清盤（返還 '+brushRefund(p)+' 墨水）':'重置本盤';root.replaceChildren();root.className=s.pen;const tray=$('quill-tray');tray.hidden=s.pen!=='quill';tray.replaceChildren();if(s.pen==='quill')for(let i=0;i<7;i++){const slot=document.createElement('span');slot.textContent=p.tray[i]||'';tray.append(slot)}$('chain-lines').replaceChildren();$('extra-collect').hidden=s.pen!=='fountain';$('extra-collect').disabled=p.selected.length<2;$('extra-rule').textContent=s.pen==='fountain'?'連接相鄰同字，N字獲得N−1字材。':s.pen==='quill'?'先取上層字牌，七格暫存，三同字合一。 暫存：'+(p.tray.join(' ')||'空'):'相同筆畫合成固定漢字，兩個同字收取。 本盤配方：'+Object.entries(p.recipes||{}).map(([a,b])=>a+'＋'+a+'＝'+b).join('　');if(!chars.length&&s.pen!=='brush'){root.textContent='目前沒有待收集的字。';return}p.board.forEach((c,i)=>{const b=document.createElement('button');b.textContent=s.pen==='brush'?(c?.c||''):(c||'');b.disabled=(s.pen!=='brush'&&!c)||(s.pen==='quill'&&(!!p.board[i+12]||p.tray.length>=7));b.classList.toggle('chosen',p.selected.includes(i));b.dataset.cell=i;b.onclick=()=>{if(!suppressExtraClick)extraPick(i)};root.append(b)});if(s.pen==='fountain')requestAnimationFrame(drawChainLines)}
let extraDrag=null,suppressExtraClick=false;

function spawnBrush(state,p,i,createStroke){
 if(state.pen!=='brush'||state.penStates?.brush!==p||p.board[i]!==null)return false;
 const used=inkRules.take(state,'brush',1);if(!used)return false;
 p.board[i]={kind:'stroke',c:createStroke(),sources:used};return true;
}
const extraBoard=$('extra-board');
// Brush drag visuals are separate from the saved board.

function penPointerDown(e){if(extraDrag||!['fountain','brush'].includes(s.pen)||e.button!==0)return;const b=e.target.closest('[data-cell]');if(!b||b.disabled)return;e.preventDefault();extraDrag={id:e.pointerId,last:+b.dataset.cell,moved:false,x:e.clientX,y:e.clientY,pen:s.pen};suppressExtraClick=true;extraBoard.setPointerCapture(e.pointerId);if(s.pen==='fountain')extraPick(extraDrag.last);else if(extraState().board[extraDrag.last])brushGhost(extraDrag,e)}
function penPointerMove(e){const d=extraDrag;if(!d||d.id!==e.pointerId||d.pen!==s.pen)return;if(s.pen==='brush'){if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)>5){d.moved=true;if(!d.ghost&&extraState().board[d.last])brushGhost(d,e)}if(d.ghost)moveBrushGhost(d,e);return}const b=brushTarget(e);if(!b||b.disabled)return;const i=+b.dataset.cell;if(i===d.last)return;d.last=i;d.moved=true;const p=extraState();if(!p.selected.length||p.board[p.selected[0]]!==p.board[i]||!extraAdjacent(p.selected.at(-1),i))return;extraPick(i)}
function finishExtraDrag(e){const d=extraDrag;if(!d||d.id!==e.pointerId)return;extraDrag=null;const up=e.type==='pointerup'&&d.pen===s.pen;if(d.pen==='brush'){const b=up?brushTarget(e):null,to=b?+b.dataset.cell:-1,kind=up&&d.moved?brushDropKind(extraState().board,d.last,to):'';if(d.ghost){if(!d.moved){d.ghost.remove();d.source.classList.remove('brush-drag-source');clearBrushHighlight()}else finishBrushGhost(d,kind?b:null,kind)}if(up&&!d.moved&&to===d.last)extraPick(to);else if(kind){brushMerge(d.last,to);const cell=extraBoard.children[to];if(cell&&kind!=='move'){cell.classList.add(kind==='collect'?'brush-collected':'brush-merged');setTimeout(()=>cell.classList.remove('brush-collected','brush-merged'),350)}}}else if(up&&d.moved)extraCommit();setTimeout(()=>suppressExtraClick=false,0)}
pointerSessions.bind(extraBoard,{down:penPointerDown,move:penPointerMove,up:finishExtraDrag,cancel:finishExtraDrag,pointerId:()=>extraDrag?.id},{owner:$('panel')});
$('extra-collect').onclick=extraCommit;$('brush-spawn').onclick=()=>{const p=extraState(),i=p.board.indexOf(null);if(s.pen!=='brush'||i<0||inkAvailable('brush')<1||!pool().length)return;const r=$('brush-spawn').getBoundingClientRect(),origin={x:r.left+r.width/2,y:r.top+r.height/2};if(!mutateGame('brush.spawn',['penStates','ink','inventory'],state=>spawnBrush(state,p,i,randomStroke)))return;penSfx('spawn');save();render();animateBrushSpawn(i,origin,p.board[i].c)};$('extra-reset').onclick=()=>{const p=extraState();if(s.pen==='brush'&&!confirm('清盤並返還 '+brushRefund(p)+' 滴墨水？'))return;if(!mutateGame('pen.reset',['penStates','ink','inventory'],state=>{if(state.penStates?.[state.pen]!==p)return false;if(state.pen==='brush')refundInkState(state,p.board.flatMap(x=>x?.sources||(x?.kind==='char'?['universal','universal']:x?.kind==='stroke'?['universal']:[])));extraNew(p);return true}))return;save();render()};for(const k of ['fountain','quill','brush'])$('pen-'+k).onclick=()=>switchPen(k);

