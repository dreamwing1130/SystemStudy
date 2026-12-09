// Brush: stroke composition, refunds and brush-specific presentation.
function randomStroke(){return ['丶','一','丨','丿','乛'][Math.floor(Math.random()*5)]}

function brushWeight(c,p){let need=0;for(const i of s.unlocked)need+=(counts(books[i].lines[s.pos[i]]||'')[c]||0);return Math.max(1,8*(need-(s.inv[c]||0)-p.board.filter(x=>x?.kind==='char'&&x.c===c).length/2))}

function makeBrushRecipes(p){const cs=pool(),recipes={};for(const stroke of ['丶','一','丨','丿','乛']){if(!cs.length)break;recipes[stroke]=priorityGlyph(cs)}return recipes}

function mergeBrush(state,p,a,b){
 if(state.pen!=='brush'||state.penStates?.brush!==p||!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||a>=p.board.length||b>=p.board.length)return null;
 const x=p.board[a],y=p.board[b];if(!x||a===b)return null;
 let kind;
 if(!y){p.board[b]=x;p.board[a]=null;kind='move'}
 else if(x.kind==='stroke'&&y.kind==='stroke'&&x.c===y.c){
 const c=p.recipes?.[x.c];if(!c)return null;
 p.board[b]={kind:'char',c,sources:[...(x.sources||['universal']),...(y.sources||['universal'])]};p.board[a]=null;kind='merge';
 }else if(x.kind==='char'&&y.kind==='char'&&x.c===y.c){awardGlyph(state,x.c,1);p.board[a]=p.board[b]=null;kind='collect'}
 else return null;
 p.selected=[];return kind;
}
function brushMerge(a,b){
 const p=extraState(),kind=mutateGame('brush.merge',['penStates','glyphs'],state=>mergeBrush(state,p,a,b));
 if(!kind)return;if(kind==='collect')unlock();if(kind!=='move')penSfx(kind);save();render();
}

function brushRefund(p){return p.board.reduce((n,x)=>n+(x?.kind==='char'?2:x?.kind==='stroke'?1:0),0)}


function brushDropKind(board,from,to){const x=board[from],y=board[to];if(!x||from===to||to<0||to>=board.length)return '';if(!y)return 'move';if(x.kind===y.kind&&x.c===y.c)return x.kind==='stroke'?'merge':'collect';return ''}
function brushTarget(e){const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-cell]');return b&&extraBoard.contains(b)?b:null}
function clearBrushHighlight(){extraBoard.querySelectorAll('.brush-drop-ok,.brush-drop-no').forEach(b=>b.classList.remove('brush-drop-ok','brush-drop-no'))}
function brushGhost(d,e){const b=extraBoard.children[d.last],r=b.getBoundingClientRect();const g=document.createElement('div');g.className='brush-ghost';g.textContent=b.textContent;g.style.width=r.width+'px';g.style.height=r.height+'px';g.style.fontSize=getComputedStyle(b).fontSize;mountBrushGhost(g);d.ghost=g;d.source=b;d.origin={x:r.left+r.width/2,y:r.top+r.height/2};d.offset={x:d.origin.x-d.x,y:d.origin.y-d.y};b.classList.add('brush-drag-source');moveBrushGhost(d,e)}
function moveBrushGhost(d,e){d.cx=e.clientX+d.offset.x;d.cy=e.clientY+d.offset.y;d.ghost.style.left=d.cx+'px';d.ghost.style.top=d.cy+'px';clearBrushHighlight();const b=brushTarget(e);if(b&&+b.dataset.cell!==d.last)b.classList.add(brushDropKind(extraState().board,d.last,+b.dataset.cell)?'brush-drop-ok':'brush-drop-no')}
function finishBrushGhost(d,target,kind){clearBrushHighlight();const g=d.ghost;if(!g)return;const r=target?.getBoundingClientRect(),x=r?r.left+r.width/2:d.origin.x,y=r?r.top+r.height/2:d.origin.y;const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;const anim=g.animate([{left:d.cx+'px',top:d.cy+'px',transform:'translate(-50%,-50%) scale(1.08)',opacity:1},{left:x+'px',top:y+'px',transform:'translate(-50%,-50%) scale(1)',opacity:kind==='collect'?0:1}],{duration:reduced?0:kind?110:170,easing:'cubic-bezier(.2,.75,.25,1)',fill:'forwards'});const cleanup=()=>{g.remove();d.source.classList.remove('brush-drag-source')};anim.onfinish=cleanup;anim.oncancel=cleanup;setTimeout(cleanup,240)}

function sortBrushBoard(board){const strokes=['丶','一','丨','丿','乛'];const items=board.filter(Boolean).sort((a,b)=>a.kind!==b.kind?(a.kind==='stroke'?-1:1):a.kind==='stroke'?strokes.indexOf(a.c)-strokes.indexOf(b.c):a.c.localeCompare(b.c,'zh-Hant'));return items.concat(Array(board.length-items.length).fill(null))}
$('brush-sort').onclick=()=>{if(s.pen!=='brush')return;const p=extraState();mutateGame('brush.sort',['penStates'],state=>{if(state.penStates?.brush!==p)return false;p.board=sortBrushBoard(p.board);p.selected=[];return true});save();render()};

function animateBrushSpawn(i,origin,c){const cell=extraBoard.children[i];if(!cell||s.pen!=='brush'||matchMedia('(prefers-reduced-motion: reduce)').matches||!cell.animate)return;const r=cell.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,g=document.createElement('div');g.className='brush-ghost brush-spawn-ghost';g.textContent=c;g.style.width=r.width+'px';g.style.height=r.height+'px';g.style.fontSize=getComputedStyle(cell).fontSize;g.style.left=x+'px';g.style.top=y+'px';mountBrushGhost(g);cell.classList.add('brush-spawn-pending');const dx=origin.x-x,dy=origin.y-y;const anim=g.animate([{transform:'translate(-50%,-50%) translate('+dx+'px,'+dy+'px) scale(.45)',opacity:.65},{transform:'translate(-50%,-50%) translate('+dx*.45+'px,'+(dy*.45-28)+'px) scale(1.08)',opacity:1,offset:.55},{transform:'translate(-50%,-50%) scale(1)',opacity:1}],{duration:260,easing:'cubic-bezier(.2,.7,.3,1)',fill:'forwards'});const cleanup=()=>{if(!g.isConnected)return;g.remove();cell.classList.remove('brush-spawn-pending');if(cell.isConnected&&s.pen==='brush'){cell.classList.add('brush-merged');setTimeout(()=>cell.classList.remove('brush-merged'),300)}};anim.onfinish=cleanup;anim.oncancel=cleanup;setTimeout(cleanup,350)}

function mountBrushGhost(g){document.body.append(g);if(typeof g.showPopover==='function'){g.setAttribute('popover','manual');try{g.showPopover()}catch{g.removeAttribute('popover')}}}

function spawnBrush(state,p,i,createStroke){
 if(state.pen!=='brush'||state.penStates?.brush!==p||p.board[i]!==null)return false;
 const used=inkRules.take(state,'brush',1);if(!used)return false;
 p.board[i]={kind:'stroke',c:createStroke(),sources:used};return true;
}
