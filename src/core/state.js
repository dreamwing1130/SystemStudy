

const books=[{name:'新手系統使用手冊',lines:['歡迎來到屬於你的書房','打開書寫台取字','字材會存放在文件夾中','集齊文字即可書寫正文','墨水可在文具店內購買','系統日記記載生活點滴','願你在此找到片刻安寧']},{name:'系統日記',lines:['今天終於有自己的房間','宿主還沒有睜開過眼睛','我想先為自己泡一杯茶','也許安靜就是一種幸福','窗外沒有風也沒有雨','我開始閱讀千字文了']},{name:'千字文',lines:['天地玄黃宇宙洪荒','日月盈昃辰宿列張','寒來暑往秋收冬藏','閏餘成歲律呂調陽','雲騰致雨露結為霜','金生麗水玉出崑岡','劍號巨闕珠稱夜光','果珍李柰菜重芥薑']}];
const fresh=()=>({points:20,inks:{universal:100,ballpoint:0,fountain:0,quill:0,brush:0,typewriter:0},room:'study',storeCart:{},total:0,inv:{},unlocked:[0],pos:[1,0,0],selected:0,day:'',bought:[0,0,0],free:false});let s;try{s=JSON.parse(localStorage.getItem('system-beta-01'))||fresh()}catch{s=fresh()}if(!Array.isArray(s.pos))s.pos=[1,0,0];if(s.pos[0]===0)s.pos[0]=1;const $=id=>document.getElementById(id);const save=()=>{try{localStorage.setItem('system-beta-01',JSON.stringify(s))}catch{}};function normalizeGlyphs(t){return t.replace(/[！-～]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0)).replace(/。/g,'.').replace(/　/g,' ')}
const materialChars=t=>Array.from(normalizeGlyphs(t)).filter(c=>!(/\s/.test(c)));

/* Beta 0.20.0: six independent supplies. Old saves migrate their single ink
   balance to universal ink once, without deleting unrelated progress. */
const INK_TYPES=['ballpoint','fountain','quill','brush','typewriter','universal'];
if(!s.inks||typeof s.inks!=='object')s.inks={universal:Number.isFinite(+s.ink)?Math.max(0,Math.floor(+s.ink)):0};
for(const k of INK_TYPES)s.inks[k]=Number.isFinite(+s.inks[k])?Math.max(0,Math.floor(+s.inks[k])):0;
delete s.ink;
if(!s.storeCart||typeof s.storeCart!=='object'||Array.isArray(s.storeCart))s.storeCart={};
if(s.room!=='stationery')s.room='study';
function inkTotal(){return INK_TYPES.reduce((sum,k)=>sum+s.inks[k],0)}
function inkAvailable(type){return type==='universal'?s.inks.universal:(s.inks[type]||0)+s.inks.universal}
function inkTake(type,count){
  count=Math.floor(count);
  if(!INK_TYPES.includes(type)||!Number.isFinite(count)||count<1||inkAvailable(type)<count)return null;
  const sources=[];
  for(let i=0;i<count;i++){const source=type!=='universal'&&s.inks[type]>0?type:'universal';s.inks[source]--;sources.push(source)}
  refreshInkUI();
  return sources;
}
function inkSpend(type,count){return inkTake(type,count)!==null}
function inkGrant(type,count){if(!INK_TYPES.includes(type)||!Number.isInteger(count)||count<1)return false;s.inks[type]+=count;refreshInkUI();return true}
function inkRefundSources(sources){for(const k of sources){if(INK_TYPES.includes(k))s.inks[k]++}refreshInkUI()}
function inkSummary(){return '萬能 '+s.inks.universal+' / 總 '+inkTotal()}
function refreshInkUI(){
 const el=$('ink'),menu=$('menu-ink'),inventory=$('ink-inventory');
 if(el)el.textContent=inkSummary();
 if(menu)menu.textContent=inkSummary();
 if(inventory){
   inventory.replaceChildren();
   const labels={ballpoint:'原子筆替芯',fountain:'鋼筆墨水管',quill:'羽毛筆玻璃墨水瓶',brush:'毛筆墨條',typewriter:'打字機色帶',universal:'萬能墨水'};
   for(const type of INK_TYPES){
     const line=document.createElement('div');line.className='ink-inventory-row';
     const name=document.createElement('span');name.textContent=labels[type];
     const count=document.createElement('strong');count.textContent=s.inks[type]+' 滴';
     line.append(name,count);inventory.append(line);
   }
 }
}

const migratedInv={};for(const [c,n] of Object.entries(s.inv||{})){let k=normalizeGlyphs(c);migratedInv[k]=(migratedInv[k]||0)+n}s.inv=migratedInv;s.invOrder=s.invOrder||Object.fromEntries(Object.keys(s.inv).map((c,i)=>[c,i+1]));s.invSeq=Math.max(s.invSeq||0,0,...Object.values(s.invOrder));
if(s.penStates?.ballpoint?.board)for(const card of s.penStates.ballpoint.board)if(card)card.c=normalizeGlyphs(card.c);
const counts=t=>materialChars(t).reduce((a,c)=>(a[c]=(a[c]||0)+1,a),{});const has=t=>Object.entries(counts(t)).every(([c,n])=>(s.inv[c]||0)>=n);const day=()=>new Date().toLocaleDateString('sv-SE');function daily(){if(s.day!==day()){s.day=day();s.bought=[0,0,0];s.free=false}}function unlock(){for(let i=1;i<books.length;i++)if(!s.unlocked.includes(i)&&has(books[i].name)){s.unlocked.push(i);s.points+=5;$('status').textContent='發現新書：《'+books[i].name+'》！獲得 5 積分。'}}function pool(){return [...new Set(s.unlocked.flatMap(i=>materialChars(books[i].lines[s.pos[i]]||'')))]}// Each pen owns its saved board; future modes register their own renderer.
