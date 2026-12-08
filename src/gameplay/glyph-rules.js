// Shared glyph rewards and sampling used by all five pens.
function shuffleCards(a){for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}

function awardGlyph(state,c,n){c=normalizeGlyphs(c);state.inv[c]=(state.inv[c]||0)+n;state.invOrder[c]=++state.invSeq;state.total+=n;return true}
function award(c,n){return mutateGame('glyph.award',['glyphs'],state=>awardGlyph(state,c,n))}
function collectTypingGlyphs(state,eligible){
 const g=Math.min(eligible.length,inkRules.available(state,'typewriter'));
 if(!g||!inkRules.take(state,'typewriter',g))return [];
 const collected=eligible.slice(0,g);
 for(const c of collected)awardGlyph(state,c,1);
 return collected;
}

function priorityGlyph(chars){const missing=chars.filter(c=>!(s.inv[c]>0)),owned=chars.filter(c=>s.inv[c]>0);const group=!missing.length?owned:!owned.length?missing:Math.random()<.75?missing:owned;return group[Math.floor(Math.random()*group.length)]}

function priorityUnique(chars,n){const rest=[...new Set(chars)],out=[];while(rest.length&&out.length<n){const c=priorityGlyph(rest);out.push(c);rest.splice(rest.indexOf(c),1)}return out}
