// Shared glyph rewards and sampling used by all five pens.
function shuffleCards(a){for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}

function award(c,n){c=normalizeGlyphs(c);return mutateGame('glyph.award',['glyphs'],state=>{state.inv[c]=(state.inv[c]||0)+n;state.invOrder[c]=++state.invSeq;state.total+=n;return true})}

function priorityGlyph(chars){const missing=chars.filter(c=>!(s.inv[c]>0)),owned=chars.filter(c=>s.inv[c]>0);const group=!missing.length?owned:!owned.length?missing:Math.random()<.75?missing:owned;return group[Math.floor(Math.random()*group.length)]}

function priorityUnique(chars,n){const rest=[...new Set(chars)],out=[];while(rest.length&&out.length<n){const c=priorityGlyph(rest);out.push(c);rest.splice(rest.indexOf(c),1)}return out}
