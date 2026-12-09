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
function spawnBrush(state,p,i,createStroke){
 if(state.pen!=='brush'||state.penStates?.brush!==p||p.board[i]!==null)return false;
 const used=inkRules.take(state,'brush',1);if(!used)return false;
 p.board[i]={kind:'stroke',c:createStroke(),sources:used};return true;
}
$('extra-collect').onclick=extraCommit;$('brush-spawn').onclick=()=>{const p=extraState(),i=p.board.indexOf(null);if(s.pen!=='brush'||i<0||inkAvailable('brush')<1||!pool().length)return;const r=$('brush-spawn').getBoundingClientRect(),origin={x:r.left+r.width/2,y:r.top+r.height/2};if(!mutateGame('brush.spawn',['penStates','ink','inventory'],state=>spawnBrush(state,p,i,randomStroke)))return;penSfx('spawn');save();render();animateBrushSpawn(i,origin,p.board[i].c)};$('extra-reset').onclick=()=>{const p=extraState();if(s.pen==='brush'&&!confirm('清盤並返還 '+brushRefund(p)+' 滴墨水？'))return;if(!mutateGame('pen.reset',['penStates','ink','inventory'],state=>{if(state.penStates?.[state.pen]!==p)return false;if(state.pen==='brush')refundInkState(state,p.board.flatMap(x=>x?.sources||(x?.kind==='char'?['universal','universal']:x?.kind==='stroke'?['universal']:[])));extraNew(p);return true}))return;save();render()};for(const k of ['fountain','quill','brush'])$('pen-'+k).onclick=()=>switchPen(k);


