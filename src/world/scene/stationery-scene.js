const stationeryFurnitureSpecs=[
 {col:1,row:1,cols:8,rows:2,height:2.6,name:'紙張及裝訂用品',kind:'shelf',category:'paper'},
 {col:12,row:1,cols:8,rows:2,height:2.6,name:'書寫設備',kind:'shelf',category:'equipment'},
 {col:23,row:1,cols:8,rows:2,height:2.6,name:'玩具展示架',kind:'shelf',category:'toys'},
 {col:1,row:9,cols:3,rows:6,height:2.6,name:'筆芯與墨水管',kind:'shelf',category:'pens'},
 {col:28,row:9,cols:3,rows:6,height:2.6,name:'墨水瓶與墨條',kind:'shelf',category:'traditional'},
 {col:8,row:8,cols:5,rows:3,height:1.2,name:'筆芯陳列',kind:'island',category:'pens'},
 {col:19,row:8,cols:5,rows:3,height:1.2,name:'墨水陳列',kind:'island',category:'traditional'},
 {col:8,row:17,cols:5,rows:3,height:1.2,name:'色帶陳列',kind:'island',category:'typewriter'},
 {col:19,row:17,cols:5,rows:3,height:1.2,name:'玩具陳列',kind:'island',category:'toys'},
 {col:13,row:26,cols:3,rows:2,height:1,name:'家具待收取區',catalogId:'delivery-counter-001',kind:'delivery',category:'delivery'},
 {col:19,row:26,cols:3,rows:2,height:2,name:'紙箱收納架',catalogId:'rack-box-001',kind:'boxRack',category:'box-rack'},
 {col:25,row:26,cols:5,rows:2,height:0.8,name:'自助結帳',kind:'counter',category:'checkout'}
];
const studyFurniture=furniture;
const stationeryFurniture=stationeryFurnitureSpecs.map(f=>({...f,sizeClass:'fixed',ids:[],x:floor.x+f.col*GRID,y:floor.y+f.row*GRID,w:f.cols*GRID,h:f.rows*GRID}));
const sceneFurniture=sceneFurnitureRules.create(studyFurniture,stationeryFurniture);
let sceneManager=null;
function installSceneManager(create,definitions){
 sceneManager=create({definitions,collections:sceneFurniture,canEnter:def=>!def.requiresAgreement||!!s.spaceSigned,
   apply(def,items){
     resetMovementInput();near=null;
     floor.cols=def.cols;floor.rows=def.rows;wall.cols=def.cols;wall.rows=def.wallRows;
     bounds.right=floor.x+def.cols*GRID+14;bounds.bottom=floor.y+def.rows*GRID+GRID+12;
     px=floor.x+def.spawn[0]*GRID;py=floor.y+def.spawn[1]*GRID;
     furniture=items;playerFacing='up';s.room=def.id;safeSpawn(px,py);
   },
   release(){if(typeof worldRenderer!=='undefined')worldRenderer?.release()}
 });
 return sceneManager;
}
function setSpaceRoom(next,restoring=false){
 if(next!=='stationery'&&next!=='study')return;
 if(!restoring&&next===s.room)return;
 if(next==='stationery'&&!s.spaceSigned){$('status').textContent='請先簽署虛擬空間協議。';return}
 const changed=typeof mutateGame==='function'?mutateGame('scene.transition',['scene','furniture'],()=>sceneManager.transition(next,{force:restoring})):sceneManager.transition(next,{force:restoring});
 if(!changed)return;
 if(!restoring)save();if(typeof syncRoomMenu==='function')syncRoomMenu();
}
function initializeRoom(){if(s.room==='stationery'&&s.spaceSigned)setSpaceRoom('stationery',true);else {s.room='study';furniture=sceneFurniture.select('study')}boxWorld.sync();if(collision(px,py))safeSpawn(px,py)}
