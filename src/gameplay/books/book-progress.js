function normalizeGlyphs(t){return t.replace(/[！-～]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0)).replace(/。/g,'.').replace(/　/g,' ')}
const materialChars=t=>Array.from(normalizeGlyphs(t)).filter(c=>!(/\s/.test(c)));
const migratedInv={};for(const [c,n] of Object.entries(s.inv||{})){let k=normalizeGlyphs(c);migratedInv[k]=(migratedInv[k]||0)+n}s.inv=migratedInv;
const migratedDipGlyphs={};for(const [c,n] of Object.entries(s.dipGlyphs||{})){const k=normalizeGlyphs(c);migratedDipGlyphs[k]=(migratedDipGlyphs[k]||0)+n}
s.dipGlyphs=Object.fromEntries(Object.entries(migratedDipGlyphs).filter(([c,n])=>n>0&&(s.inv[c]||0)>0).map(([c,n])=>[c,Math.min(n,s.inv[c])]));
s.invOrder=s.invOrder||Object.fromEntries(Object.keys(s.inv).map((c,i)=>[c,i+1]));s.invSeq=Math.max(s.invSeq||0,0,...Object.values(s.invOrder));
if(s.penStates?.ballpoint?.board)for(const card of s.penStates.ballpoint.board)if(card)card.c=normalizeGlyphs(card.c);
const counts=t=>materialChars(t).reduce((a,c)=>(a[c]=(a[c]||0)+1,a),{});const has=t=>bookRules.has(s,counts(t));const day=()=>new Date().toLocaleDateString('sv-SE');
function daily(){if(s.day!==day()){s.day=day();s.bought=[0,0,0];s.free=false}}function unlock(){const added=mutateGame('book.unlock',['books','points'],state=>bookRules.unlock(state,books,counts),{accepted:result=>result.length>0});if(added.length)$('status').textContent='發現新書：《'+books[added.at(-1)].name+'》！獲得 5 積分。'}function pool(){return [...new Set(s.unlocked.flatMap(i=>materialChars(books[i].lines[s.pos[i]]||'')))]}// Each pen owns its saved board; future modes register their own renderer.
