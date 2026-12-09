function prepareEconomyState(){daily();notebookState();preparePenState()}
// Compatibility command for legacy callers; pure refreshes use renderEconomyView.
function render(options={}){prepareEconomyState();renderEconomyView(options);save({ifChanged:true})}
// View-only data presentation. Mutations are prepared by the caller.
const economyViewCache={shelf:null,paper:null,needed:null,glyphs:null};
function setText(id,value){const el=$(id),text=String(value);if(el.textContent!==text)el.textContent=text}
function updatePlayerView(){setText('player-name',s.systemName||'');$('player-name').hidden=!s.systemName;setText('menu-player-name',s.systemName||'尚未命名');setText('points',s.points)}
function renderEconomyView({pen=true}={}){
 updatePlayerView();refreshInkUI();updateBookList();updateBookProgress();updateGlyphView();
 if(pen)renderPenView();renderNotebook();
 if(typeof paginateShelf==='function')requestAnimationFrame(paginateShelf);
}
// Daily rollover is a state operation, not a pen-board initialization.
function refreshDailyState(){
 const today=day();
 if(s.day===today&&s.notebook?.day===today)return false;
 daily();notebookState();save({ifChanged:true});
 renderEconomyView({pen:false});return true;
}
function startDailyRefresh(){return setInterval(refreshDailyState,30000)}


