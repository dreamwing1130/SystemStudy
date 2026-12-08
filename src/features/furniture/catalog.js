/* Furniture master registry v1 — 2026-12-05.
 * Read before creating any furniture. IDs are permanent; instances and variants are separate.
 * Current world still uses legacy placement specs. This registry is an inventory, not a migration.
 * Art baseline: src/world/render.js drawFurniture, GRID=11, ART_UNIT=GRID/16.
 * Warm muted wood, dark brown outlines, top/front orthographic planes, soft ground shadow.
 * Preserve existing perspective and proportions; no isometric rotation or mixed pixel scales.
 * New art: compare against desk/bookshelf/lamp in actual room; transparent background if raster.
 * Floor placement integer tiles, tabletop half tiles. Collision independent of visual overhang.
 * Record asset revision, actual commit timestamp, source/license, preview and acceptance before release.
 * Do not duplicate existing geometry for a color or merchandise variant.
 * null means unconfirmed, not zero. No prices or new mechanics are authorized by this registry.
 */
const furnitureCatalog = {
  schemaVersion: 2,
  artReference: 'src/world/render.js#drawFurniture',
  entries: [
    {id:'floor-wood-001',name:'暖木地板',category:'floor',sizeClass:'floor',footprint:[4,4],height:0,material:'wood',asset:'assets/furniture/floor-wood-001/tile01.png',status:'integrated',preview:'assets/furniture/floor-wood-001/tile01.png',price:null},
    {id:'floor-checker-001',name:'黑白棋盤地板',category:'floor',sizeClass:'floor',footprint:[4,4],height:0,asset:'assets/furniture/floor-checker-001/tile01.png',status:'integrated',preview:'assets/furniture/floor-checker-001/tile01.png',price:null},
    {id:'desk-writing-001',name:'書寫檯',category:'desk',sizeClass:'medium',footprint:[3,2],height:0.6875,material:'wood',surface:{step:0.5,implemented:true},interaction:'writing',asset:'src/world/render.js#drawFurniture',renderKey:'書寫檯',status:'integrated',preview:null,price:null},
    {id:'bookshelf-001',name:'書櫃',category:'storage',sizeClass:'medium',footprint:[3,1],height:4,material:'wood',surface:null,interaction:'books',asset:'src/world/render.js#drawFurniture',renderKey:'書櫃',status:'integrated',preview:null,price:null},
    {id:'lamp-floor-001',name:'立燈',category:'lighting',sizeClass:'medium',footprint:[1,1],height:3,material:null,surface:null,interaction:'light',asset:'src/world/render.js#drawFurniture',renderKey:'燈',status:'integrated',preview:null,price:null},
    {id:'shelf-shop-001',name:'商店貨架',category:'retail',sizeClass:'fixed',footprint:[4,2],height:2.6,material:'wood',surface:null,interaction:'shop',asset:'src/world/render.js#drawFurniture',renderKey:'shelf',variants:[{id:'pens',name:'筆芯與墨水管'},{id:'traditional',name:'墨水瓶與墨條'},{id:'typewriter',name:'打字機耗材'},{id:'paper',name:'紙張及裝訂用品'},{id:'equipment',name:'書寫設備',footprint:[5,2]}],status:'integrated',preview:null,price:null},
    {id:'counter-shop-001',name:'自助結帳櫃台',category:'retail',sizeClass:'fixed',footprint:[3,2],height:0.8,material:null,surface:null,interaction:'checkout',asset:'src/world/render.js#drawFurniture',renderKey:'counter',status:'integrated',preview:null,price:null},
    {id:'shelf-wall-001',name:'靠牆貨架',category:'retail',sizeClass:'fixed',status:'integrated',asset:'src/world/render.js#drawFurniture',renderKey:'shelf',footprint:[8,2],height:2.6,price:null,preview:null},
    {id:'shelf-island-001',name:'中央雙面貨架',category:'retail',sizeClass:'fixed',status:'integrated',asset:'src/world/render.js#drawFurniture',renderKey:'island',footprint:[5,3],height:1.2,price:null,preview:null},
    {id:'shelf-toy-001',name:'玩具展示架',category:'retail',sizeClass:'fixed',status:'integrated',asset:'src/world/render.js#drawFurniture',renderKey:'shelf',footprint:[8,2],height:2.6,variants:[{id:'toys',name:'玩具展示架'}],price:null,preview:null},
    {id:'rack-box-001',name:'紙箱收納架',category:'retail',sizeClass:'fixed',footprint:[3,2],height:2,renderKey:'boxRack',status:'integrated',preview:null,price:null},
    {id:'delivery-counter-001',name:'家具待收取區',category:'retail',sizeClass:'fixed',footprint:[3,2],height:1,renderKey:'delivery',status:'integrated',preview:null,price:null},
    ...['normal','large'].flatMap(size=>[true,false].map(folded=>({id:'box-'+size+'-'+(folded?'folded':'open')+'-001',name:(size==='large'?'大型':'普通')+'紙箱'+(folded?'（折疊）':''),category:'container',sizeClass:folded?'micro':'small',footprint:folded?[size==='large'?1:.5,.5]:size==='large'?[2,2]:[1,1],bag:folded?[size==='large'?2:1,1]:size==='large'?[4,4]:[2,2],height:folded?.12:.8,folded,boxSize:size,renderKey:'box',status:'integrated',preview:null,price:null}))),
    ...[['duck','小鴨玩偶',[2,2],[.5,.5],12],['bear','泰迪熊',[2,3],[1,1],18],['rabbit','兔子玩偶',[3,3],[1,1],24],['train','木製小火車',[3,1],[1,.5],15],['horse','木馬模型',[2,2],[.5,.5],15],['cube','魔術方塊',[1,1],[.5,.5],8]].map(([key,name,bag,footprint,price],toyIndex)=>({id:'toy-'+key+'-001',name,bag,footprint,price,toyIndex,category:'toy',sizeClass:footprint[1]===.5?'micro':'small',height:.75,renderKey:'toy',asset:'src/world/render.js#drawFurniture',status:'integrated',preview:null,interaction:'decoration'}))
  ]
};
// Canonical placement classes; legacy category remains a functional tag.
const furnitureClasses=Object.freeze(['large','medium','small','micro','door','wallDecor','floorDecor','wall','floor']);
function furnitureSpace(entry){
 const [w,d]=entry.footprint;
 const step=entry.sizeClass==='micro'?0.5:1;
 const cols=Math.ceil(w/step),rows=Math.ceil(d/step);
 const matrix=v=>Array.from({length:rows},()=>Array(cols).fill(v));
 const placementClass=entry.sizeClass==='fixed'?'large':entry.sizeClass;
 const passable=['micro','floorDecor','floor'].includes(placementClass);
 return {placementClass,fixed:entry.sizeClass==='fixed',width:w,depth:d,height:entry.height,step,cover:matrix(passable),collision:matrix(!passable),surfaces:[],containers:[],facing:['front','right','back','left'],art:{base:true,foreground:false},status:'provisional'};
}
function rotateFurnitureMatrix(matrix,turns=1){
 let out=matrix.map(row=>row.slice());
 for(let i=0;i<((turns%4)+4)%4;i++)out=out[0].map((_,x)=>out.map(row=>row[x]).reverse());
 return out;
}
for(const entry of furnitureCatalog.entries)entry.space=furnitureSpace(entry);
const deskSpec=furnitureCatalog.entries.find(e=>e.id==='desk-writing-001').space;
deskSpec.cover=[[false,true,false],[false,true,false]];
deskSpec.surfaces=[{id:'top',x:0,y:0,width:3,depth:2,z:deskSpec.height,step:0.5}];
deskSpec.clearances=[{id:'under-desk',x:1,y:0,width:1,depth:2,height:.5}];
deskSpec.art.foreground=true;
const shelfSpec=furnitureCatalog.entries.find(e=>e.id==='bookshelf-001').space;
shelfSpec.surfaces=[{id:'shelf-1',x:0,y:0,width:3,depth:1,z:.5,step:.5,clearance:1},{id:'shelf-2',x:0,y:0,width:3,depth:1,z:1.6875,step:.5,clearance:1},{id:'shelf-3',x:0,y:0,width:3,depth:1,z:2.875,step:.5,clearance:1}];
shelfSpec.art.foreground=true;
furnitureCatalog.classes=furnitureClasses;
furnitureCatalog.rotateMatrix=rotateFurnitureMatrix;
if(typeof module!=='undefined')module.exports=furnitureCatalog;
