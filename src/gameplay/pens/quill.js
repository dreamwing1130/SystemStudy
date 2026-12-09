// Quill: bottle generation and transfer commands.
function sortBoard(chars){const kinds=priorityUnique(chars,5),n=kinds.length;if(!n)return [];const board=kinds.map(c=>Array(4).fill(c));board.push([],[]);for(let k=0;k<180;k++){const moves=[];for(let a=0;a<board.length;a++){const x=board[a],c=x.at(-1);if(!x.length||(x.length>1&&x.at(-2)!==c))continue;for(let b=0;b<board.length;b++)if(a!==b&&board[b].length<4&&board[b].at(-1)!==c)moves.push([a,b])}if(!moves.length)break;const [a,b]=moves[Math.floor(Math.random()*moves.length)];board[b].push(board[a].pop())}return board}

function transferQuill(state,p,i){
 if(state.pen!=='quill'||state.penStates?.quill!==p||!Number.isInteger(i)||!p.board[i])return null;
 const a=p.selected[0],dest=p.board[i];
 if(a===undefined){if(!dest.length)return {sound:'tubeEmpty'};p.selected=[i];return {sound:'tubeSelect'}}
 p.selected=[];
 if(a===i)return {sound:'tubeCancel'};
 const src=p.board[a],c=src?.at(-1);
 if(!src?.length||dest.length>=4||(dest.length&&dest.at(-1)!==c))return {sound:'tubeInvalid'};
 const wasEmpty=!dest.length;let n=0;
 while(src.length&&src.at(-1)===c&&dest.length<4){dest.push(src.pop());n++}
 const collected=collectQuill(state,p,i);
 return {sound:wasEmpty?'pourEmpty':'pour',n,collected};
}
function sortPick(i){
 const p=extraState(),result=mutateGame('quill.transfer',['penStates','ink','inventory','glyphs'],state=>transferQuill(state,p,i));
 if(!result)return;
 penSfx(result.sound,result.n);
 if(result.collected){unlock();$('extra-status').textContent='獲得 1 個「'+result.collected+'」';penSfx('tubeComplete',result.n)}
 save();render();
}

function collectQuill(state,p,i){
 if(state.pen!=='quill'||state.penStates?.quill!==p)return null;
 const t=p.board[i];if(!t||t.length!==4||!t.every(c=>c===t[0]))return null;
 if(!inkRules.take(state,'quill',1))return null;
 const c=t[0];awardGlyph(state,c,1);t.length=0;p.selected=[];return c;
}
function sortCollect(i){
 const p=extraState(),c=mutateGame('quill.collect',['penStates','ink','inventory','glyphs'],state=>collectQuill(state,p,i));
 if(!c)return;
 unlock();$('extra-status').textContent='獲得 1 個「'+c+'」';penSfx('tubeComplete',0);save();render();
}
