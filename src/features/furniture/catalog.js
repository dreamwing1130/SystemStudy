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
  schemaVersion: 1,
  artReference: 'src/world/render.js#drawFurniture',
  entries: [
    {id:'desk-writing-001',name:'書寫檯',category:'desk',sizeClass:'medium',footprint:[3,2],height:0.6875,material:'wood',surface:{step:0.5,implemented:false},interaction:'writing',asset:'src/world/render.js#drawFurniture',renderKey:'書寫檯',status:'integrated',preview:null,price:null},
    {id:'bookshelf-001',name:'書櫃',category:'storage',sizeClass:'medium',footprint:[3,1],height:4,material:'wood',surface:null,interaction:'books',asset:'src/world/render.js#drawFurniture',renderKey:'書櫃',status:'integrated',preview:null,price:null},
    {id:'lamp-floor-001',name:'立燈',category:'lighting',sizeClass:'medium',footprint:[1,1],height:3,material:null,surface:null,interaction:'light',asset:'src/world/render.js#drawFurniture',renderKey:'燈',status:'integrated',preview:null,price:null},
    {id:'shelf-shop-001',name:'商店貨架',category:'retail',sizeClass:'fixed',footprint:[4,2],height:2.6,material:'wood',surface:null,interaction:'shop',asset:'src/world/render.js#drawFurniture',renderKey:'shelf',variants:[{id:'pens',name:'筆芯與墨水管'},{id:'traditional',name:'墨水瓶與墨條'},{id:'typewriter',name:'打字機耗材'},{id:'paper',name:'紙張及裝訂用品'},{id:'equipment',name:'書寫設備',footprint:[5,2]}],status:'integrated',preview:null,price:null},
    {id:'counter-shop-001',name:'自助結帳櫃台',category:'retail',sizeClass:'fixed',footprint:[3,2],height:0.8,material:null,surface:null,interaction:'checkout',asset:'src/world/render.js#drawFurniture',renderKey:'counter',status:'integrated',preview:null,price:null},
    {id:'shelf-wall-001',name:'靠牆貨架',category:'retail',status:'planned',asset:null,preview:null,footprint:null,price:null},
    {id:'shelf-island-001',name:'中央雙面貨架',category:'retail',status:'planned',asset:null,preview:null,footprint:null,price:null},
    {id:'shelf-toy-001',name:'玩具展示架',category:'retail',status:'planned',asset:null,preview:null,footprint:null,price:null}
  ]
};
if(typeof module!=='undefined')module.exports=furnitureCatalog;
