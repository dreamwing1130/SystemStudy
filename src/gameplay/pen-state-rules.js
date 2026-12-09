// Pure pen board state ownership; callers provide game state, pen and puzzle helpers.
// No DOM access, storage, rendering or global player state.
const penStateRules=(()=>{
 const supported=Object.freeze(['ballpoint','fountain','quill','brush','typewriter']);
 function supports(pen){return supported.includes(pen)}
 function select(state,pen){if(!supports(pen)||state.pen===pen)return false;state.pen=pen;return true}
 function ensure(state,pen){
  state.penStates=state.penStates||{};
  return state.penStates[pen]||(state.penStates[pen]={board:[],selected:[],tray:[],signature:''});
 }
 function reset(p,pen,chars,helpers){
  p.signature=chars.join('|');p.selected=[];p.tray=[];p.board=[];
  if(!chars.length)return p;
  if(pen==='quill'){p.board=helpers.sortBoard(chars);p.layoutVersion=4;return p}
  if(pen==='brush'){p.board=Array(30).fill(null);p.layoutVersion=3;p.recipes=helpers.makeBrushRecipes(p);return p}
  if(pen==='fountain'){p.board=helpers.makeChainBoard(helpers.shuffleCards(chars.slice()));p.layoutVersion=2}
  return p;
 }
 function needsReset(p,pen,chars){
  if(pen==='quill')return p.layoutVersion!==4||!p.board.length||p.board.every(t=>!t.length);
  if(pen==='brush')return p.layoutVersion!==3;
  return !p.board.length||(!p.board.some(Boolean)&&!p.tray.length)||p.signature!==chars.join('|')||(pen==='fountain'&&p.layoutVersion!==2);
 }
 function needsPrepare(state,pen,chars){
  const p=state.penStates?.[pen];
  if(!p)return true;
  if(needsReset(p,pen,chars))return true;
  return pen==='brush'&&(!p.recipes||(!Object.keys(p.recipes).length&&chars.length>0));
 }
 function prepare(state,pen,chars,helpers){
  const p=ensure(state,pen);
  if(needsReset(p,pen,chars))reset(p,pen,chars,helpers);
  if(pen==='brush'&&(!p.recipes||(!Object.keys(p.recipes).length&&chars.length)))p.recipes=helpers.makeBrushRecipes(p);
  return p;
 }
 return Object.freeze({supports,select,ensure,reset,needsReset,needsPrepare,prepare});
})();
if(typeof module!=='undefined')module.exports=penStateRules;
