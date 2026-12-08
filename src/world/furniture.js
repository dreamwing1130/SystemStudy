const furnitureSpecs=[
 {catalogId:'desk-writing-001',col:2,row:2,cols:3,rows:2,height:TABLE_HEIGHT,name:'書寫檯',icon:'✎',ids:[0]},
 {catalogId:'bookshelf-001',col:10,row:0,cols:3,rows:1,height:4,name:'書櫃',icon:'▤',ids:[1]},
 {catalogId:'lamp-floor-001',col:1,row:10,cols:1,rows:1,height:3,name:'燈',icon:'☀',ids:[]},
];
function orientFurniture(f,n=0){const rotation=((n%4)+4)%4,base=f.baseSpace||f.space;if(!base)return {...f,rotation};const space=furnitureGeometry.orient(base,rotation);return {...f,baseSpace:base,space,rotation,cols:space.width,rows:space.depth,w:space.width*GRID,h:space.depth*GRID};}
const furniture=furnitureSpecs.map(f=>({...f,instanceId:'study-'+f.catalogId,sizeClass:f.sizeClass||'medium',space:furnitureCatalog.entries.find(e=>e.id===f.catalogId)?.space,x:floor.x+f.col*GRID,y:floor.y+f.row*GRID,w:f.cols*GRID,h:f.rows*GRID})).map(f=>orientFurniture(f));
function deliveredFurniture(q){const e=furnitureCatalog.entries.find(i=>i.id===q.catalogId);if(!e||!['medium','large'].includes(e.sizeClass)||!e.space)return null;return orientFurniture({instanceId:q.id,deliveryId:q.id,catalogId:e.id,name:e.renderKey||e.name,displayName:e.name,icon:'▣',ids:e.interaction==='writing'?[0]:e.interaction==='books'?[1]:[],sizeClass:e.sizeClass,space:e.space,height:e.height,col:q.col,row:q.row,x:floor.x+q.col*GRID,y:floor.y+q.row*GRID},q.rotation||0)}
function restoreFurniture(){const saved=s.furniturePositions;if(!saved)return;const layout=furniture.map(f=>{const p=saved[f.name];return f.sizeClass!=='fixed'&&p&&Number.isInteger(p.col)&&Number.isInteger(p.row)?orientFurniture({...f,col:p.col,row:p.row,x:floor.x+p.col*GRID,y:floor.y+p.row*GRID},Number.isInteger(p.rotation)?p.rotation:0):f});if(layout.some((f,i)=>f.col<0||f.row<0||f.col+f.cols>floor.cols||f.row+f.rows>floor.rows||layout.some((g,j)=>i!==j&&f.col<g.col+g.cols&&f.col+f.cols>g.col&&f.row<g.row+g.rows&&f.row+f.rows>g.row)))return;layout.forEach((f,i)=>Object.assign(furniture[i],f))}
function saveFurniture(){if(s.room==='stationery')return;for(const f of furniture.filter(f=>f.deliveryId)){const q=s.deliveredFurniture.find(q=>q.id===f.deliveryId);if(q)Object.assign(q,{col:f.col,row:f.row,rotation:f.rotation||0})}s.furniturePositions=Object.fromEntries(furniture.filter(f=>!f.itemId&&!f.boxId&&!f.deliveryId).map(f=>[f.name,{col:f.col,row:f.row,rotation:f.rotation||0}]));save()}
restoreFurniture();
if(!Array.isArray(s.deliveredFurniture))s.deliveredFurniture=[];
if(!Array.isArray(s.pendingFurniture))s.pendingFurniture=[];
for(const q of s.deliveredFurniture){const f=deliveredFurniture(q);if(f&&Number.isInteger(q.col)&&Number.isInteger(q.row))furniture.push(f)}
