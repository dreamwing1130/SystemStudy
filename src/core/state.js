

const books=[{name:'新手系統使用手冊',lines:['歡迎來到屬於你的書房','打開書寫台取字','字材會存放在文件夾中','集齊文字即可書寫正文','墨水可在文具店內購買','系統日記記載生活點滴','願你在此找到片刻安寧']},{name:'系統日記',lines:['今天終於有自己的房間','宿主還沒有睜開過眼睛','我想先為自己泡一杯茶','也許安靜就是一種幸福','窗外沒有風也沒有雨','我開始閱讀千字文了']},{name:'千字文',lines:['天地玄黃宇宙洪荒','日月盈昃辰宿列張','寒來暑往秋收冬藏','閏餘成歲律呂調陽','雲騰致雨露結為霜','金生麗水玉出崑岡','劍號巨闕珠稱夜光','果珍李柰菜重芥薑']}];
const fresh=()=>({points:20,inks:{universal:100,ballpoint:0,fountain:0,quill:0,brush:0,typewriter:0},room:'study',storeCart:{},total:0,inv:{},unlocked:[0],pos:[1,0,0],selected:0,day:'',bought:[0,0,0],free:false});let s;try{s=JSON.parse(localStorage.getItem('system-beta-01'))||fresh()}catch{s=fresh()}if(!Array.isArray(s.pos))s.pos=[1,0,0];if(s.pos[0]===0)s.pos[0]=1;const $=id=>document.getElementById(id);const save=()=>{try{localStorage.setItem('system-beta-01',JSON.stringify(s))}catch{}};function normalizeGlyphs(t){return t.replace(/[！-～]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0)).replace(/。/g,'.').replace(/　/g,' ')}
const materialChars=t=>Array.from(normalizeGlyphs(t)).filter(c=>!(/\s/.test(c)));

/* Beta 0.20.0: six independent supplies. Old saves migrate their single ink
   balance to universal ink once, without deleting unrelated progress. */
const INK_TYPES=['ballpoint','fountain','quill','brush','typewriter','universal'];
if(!s.inks||typeof s.inks!=='object')s.inks={universal:Number.isFinite(+s.ink)?Math.max(0,Math.floor(+s.ink)):0};
for(const k of INK_TYPES)s.inks[k]=Number.isFinite(+s.inks[k])?Math.max(0,Math.floor(+s.inks[k])):0;
delete s.ink;
// Transitional physical inventory: legacy overflow remains accessible until moved.
const inkLabels={ballpoint:'原子筆替芯',fountain:'鋼筆墨水管',quill:'羽毛筆墨水瓶',brush:'毛筆墨條',typewriter:'打字機色帶',universal:'萬能墨水'};
function inkNew(type,amount,location='bag'){return {id:'ink-'+(++s.inkSerial),type,amount,location,bag:[1,2]}}
function inkPlace(items,item){const container=storageRules.backpack();container.items=items.filter(q=>q.location==='bag'&&q!==item);const pos=storageRules.firstFit(container,item);if(!pos)return false;Object.assign(item,pos,{location:'bag'});return true}
if(!Array.isArray(s.inkItems)){s.inkItems=[];s.inkSerial=0;for(const type of INK_TYPES){let n=s.inks[type];while(n>0){const item=inkNew(type,Math.min(50,n));if(s.inkItems.filter(q=>q.type===type&&q.location==='desk').length<10)item.location='desk';else if(!inkPlace(s.inkItems,item))item.location='legacy';s.inkItems.push(item);n-=item.amount}}}
function inkSync(){for(const type of INK_TYPES)s.inks[type]=s.inkItems.filter(q=>q.type===type).reduce((n,q)=>n+q.amount,0)}
inkSync();
if(!Array.isArray(s.ownedFurniture))s.ownedFurniture=[];
if(typeof boxInventory!=='undefined')boxInventory.init(s);
function inkCanCarry(grants){const items=[...s.inkItems,...s.ownedFurniture].map(q=>({...q}));for(const [type,n] of grants){for(let left=n;left>0;left-=50){const item={type,amount:Math.min(50,left),location:'bag',bag:[1,2]};if(!inkPlace(items,item))return false;items.push(item)}}return true}
function inkTransfer(id,to){const item=s.inkItems.find(q=>q.id===id);if(!item||item.location===to)return false;if(to==='desk'){if(s.inkItems.filter(q=>q.location==='desk'&&q.type===item.type).length>=10)return false;item.location='desk';delete item.x;delete item.y}else if(to==='bag'){if(!inkPlace([...s.inkItems,...s.ownedFurniture],item))return false}else return false;save();refreshInkUI();return true}

if(!s.storeCart||typeof s.storeCart!=='object'||Array.isArray(s.storeCart))s.storeCart={};
if(s.room!=='stationery')s.room='study';
function inkTotal(){inkSync();return INK_TYPES.reduce((sum,k)=>sum+s.inks[k],0)}
function inkAvailable(type){inkSync();return type==='universal'?s.inks.universal:(s.inks[type]||0)+s.inks.universal}
function inkTake(type,count){
  count=Math.floor(count);
  if(!INK_TYPES.includes(type)||!Number.isFinite(count)||count<1||inkAvailable(type)<count)return null;
  const sources=[];
  for(let i=0;i<count;i++){const source=type!=='universal'&&s.inks[type]>0?type:'universal';const q=s.inkItems.filter(q=>q.type===source&&q.amount>0).sort((a,b)=>['desk','bag','legacy'].indexOf(a.location)-['desk','bag','legacy'].indexOf(b.location)||a.amount-b.amount)[0];q.amount--;if(!q.amount){s.inkItems=s.inkItems.filter(i=>i!==q);s.emptyInkPending=s.emptyInkPending||{};s.emptyInkPending[source]=(s.emptyInkPending[source]||0)+1}s.inks[source]--;sources.push(source)}
  refreshInkUI();
  return sources;
}
function inkSpend(type,count){return inkTake(type,count)!==null}
function inkGrant(type,count){if(!INK_TYPES.includes(type)||!Number.isInteger(count)||count<1)return false;if(!inkCanCarry([[type,count]]))return false;for(let n=count;n>0;n-=50){const q=inkNew(type,Math.min(50,n));inkPlace([...s.inkItems,...s.ownedFurniture],q);s.inkItems.push(q)}inkSync();refreshInkUI();return true}
function inkRefundSources(sources){for(const k of sources){if(!INK_TYPES.includes(k))continue;let q=s.inkItems.find(i=>i.type===k&&i.amount<50);if(!q){q=inkNew(k,0);if(!inkPlace([...s.inkItems,...s.ownedFurniture],q))q.location='legacy';s.inkItems.push(q);if(s.emptyInkPending?.[k]>0)s.emptyInkPending[k]--}q.amount++}inkSync();refreshInkUI()}
function inkSummary(){return '萬能 '+s.inks.universal+' / 總 '+inkTotal()}
function refreshInkUI(){
 if(typeof refreshBoxUI==='function')refreshBoxUI();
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
   const grid=document.createElement('div');grid.style.cssText='display:grid;grid-template-columns:repeat(10,1fr);grid-template-rows:repeat(10,24px);gap:2px;margin:10px 0;background:#c8b89e;padding:3px';
   for(let i=0;i<100;i++){const cell=document.createElement('span');cell.style.cssText='background:#f1e6d1;grid-column:'+(i%10+1)+';grid-row:'+(Math.floor(i/10)+1);grid.append(cell)}
   for(const q of s.inkItems.filter(q=>q.location==='bag')){const b=document.createElement('button');b.style.cssText='grid-column:'+(q.x+1)+';grid-row:'+(q.y+1)+' / span 2;z-index:1;padding:0;font-size:10px;min-width:0';b.textContent=inkLabels[q.type].slice(0,2)+' '+q.amount;b.title=inkLabels[q.type]+' '+q.amount+'滴';grid.append(b)}
   for(const q of s.ownedFurniture.filter(q=>q.location==='bag')){const b=document.createElement('button');b.style.cssText='grid-column:'+(q.x+1)+' / span '+q.bag[0]+';grid-row:'+(q.y+1)+' / span '+q.bag[1]+';z-index:1;padding:0;font-size:10px;min-width:0;background:#d9bd90';b.textContent=q.name;b.title=q.name;grid.append(b)}
   inventory.append(grid);
   const note=document.createElement('small');note.textContent='背包 '+([...s.inkItems,...s.ownedFurniture].filter(q=>q.location==='bag').reduce((n,q)=>n+q.bag[0]*q.bag[1],0))+' / 100 格；書寫檯 '+s.inkItems.filter(q=>q.location==='desk').length+' 件；舊存檔暫存 '+s.inkItems.filter(q=>q.location==='legacy').length+' 件';inventory.append(note);
 }
}

const migratedInv={};for(const [c,n] of Object.entries(s.inv||{})){let k=normalizeGlyphs(c);migratedInv[k]=(migratedInv[k]||0)+n}s.inv=migratedInv;s.invOrder=s.invOrder||Object.fromEntries(Object.keys(s.inv).map((c,i)=>[c,i+1]));s.invSeq=Math.max(s.invSeq||0,0,...Object.values(s.invOrder));
if(s.penStates?.ballpoint?.board)for(const card of s.penStates.ballpoint.board)if(card)card.c=normalizeGlyphs(card.c);
const counts=t=>materialChars(t).reduce((a,c)=>(a[c]=(a[c]||0)+1,a),{});const has=t=>Object.entries(counts(t)).every(([c,n])=>(s.inv[c]||0)>=n);const day=()=>new Date().toLocaleDateString('sv-SE');function daily(){if(s.day!==day()){s.day=day();s.bought=[0,0,0];s.free=false}}function unlock(){for(let i=1;i<books.length;i++)if(!s.unlocked.includes(i)&&has(books[i].name)){s.unlocked.push(i);s.points+=5;$('status').textContent='發現新書：《'+books[i].name+'》！獲得 5 積分。'}}function pool(){return [...new Set(s.unlocked.flatMap(i=>materialChars(books[i].lines[s.pos[i]]||'')))]}// Each pen owns its saved board; future modes register their own renderer.
