// Fountain pen: chain generation, collection and chain-line presentation.
function makeChainBoard(chars){const board=Array(36).fill(null),order=shuffleCards(Array.from({length:36},(_,i)=>i));let group=0;for(const i of order){if(board[i])continue;const c=priorityGlyph(chars);board[i]=c;let last=i;const count=2+Math.floor(Math.random()*3);for(let j=1;j<count;j++){const options=order.filter(k=>!board[k]&&extraAdjacent(last,k));if(!options.length)break;last=options[0];board[last]=c}}return board}
function hasChain(board){return board.some((c,i)=>c&&board.some((d,j)=>d===c&&extraAdjacent(i,j)))}

function extraAdjacent(a,b){return Math.max(Math.abs(a%6-b%6),Math.abs(Math.floor(a/6)-Math.floor(b/6)))===1}
function collectFountain(state,p){
 if(state.pen!=='fountain'||state.penStates?.fountain!==p||p.selected.length<2)return null;
 const indices=p.selected,c=p.board[indices[0]];
 if(!c||new Set(indices).size!==indices.length||indices.some((i,j)=>p.board[i]!==c||(j>0&&!extraAdjacent(indices[j-1],i))))return null;
 if(!inkRules.take(state,'fountain',1))return null;
 const n=indices.length-1;awardGlyph(state,c,n);
 for(const i of indices)p.board[i]=null;p.selected=[];return {c,n};
}
function extraCommit(){
 const p=extraState();if(s.pen!=='fountain'||p.selected.length<2)return;
 const result=mutateGame('fountain.collect',['penStates','ink','inventory','glyphs'],state=>collectFountain(state,p));
 if(!result){$('extra-status').textContent='墨水不足。';sound(true);return}
 unlock();sound(false);$('extra-status').textContent='獲得 '+result.n+' 個「'+result.c+'」';
 if(!hasChain(p.board))extraNew(p);save();render();
}

function drawChainLines(){const svg=$('chain-lines'),root=$('extra-board'),p=extraState();svg.replaceChildren();if(s.pen!=='fountain'||p.selected.length<2)return;const r=root.getBoundingClientRect();const pts=p.selected.map(i=>{const b=root.children[i].getBoundingClientRect();return (b.left-r.left+b.width/2)+','+(b.top-r.top+b.height/2)});const line=document.createElementNS('http://www.w3.org/2000/svg','polyline');line.setAttribute('points',pts.join(' '));line.setAttribute('fill','none');line.setAttribute('stroke','#ad7635');line.setAttribute('stroke-width','3');line.setAttribute('stroke-linecap','round');line.setAttribute('stroke-linejoin','round');svg.append(line)}
