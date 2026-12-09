let detailGlyph=null;function showGlyph(c){detailGlyph=c;$('inventory').hidden=c!==null;$('glyph-detail').hidden=c===null;if(c!==null){const n=s.inv[c]||0;$('glyph-detail-title').textContent='字材「'+c+'」';$('glyph-detail-count').textContent='持有 '+n+' 個';$('glyph-exchange').disabled=n<5}}
function updateGlyphView(){
 const entries=Object.entries(s.inv).filter(x=>x[1]>0).sort((a,b)=>(s.invOrder[b[0]]||0)-(s.invOrder[a[0]]||0));
 const key=JSON.stringify(entries);
 if(economyViewCache.glyphs!==key){
   economyViewCache.glyphs=key;
   setText('count',`${entries.length} 種 · ${entries.reduce((a,b)=>a+b[1],0)} 字`);
   const root=$('inventory'),existing=new Map([...root.children].map(el=>[el.dataset.glyph,el]));
   for(const [index,[c,n]] of entries.entries()){
     let tile=existing.get(c);existing.delete(c);
     if(!tile){tile=document.createElement('button');tile.className='tile';tile.dataset.glyph=c;tile.textContent=c;tile.append(document.createElement('small'));tile.onclick=()=>{history.pushState({folder:true,glyph:c},'');showGlyph(c);keyboardFocus($('glyph-exchange').disabled?$('folder-close'):$('glyph-exchange'))}}
     const count=tile.lastElementChild;if(count.textContent!=='×'+n)count.textContent='×'+n;
     if(root.children[index]!==tile)root.insertBefore(tile,root.children[index]||null);
   }
   for(const el of existing.values())el.remove();
 }
 showGlyph(detailGlyph);
}
