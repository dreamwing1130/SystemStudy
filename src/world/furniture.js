const furnitureSpecs=[
 {catalogId:'desk-writing-001',col:2,row:2,cols:3,rows:2,height:TABLE_HEIGHT,name:'書寫檯',icon:'✎',ids:[0]},
 {catalogId:'bookshelf-001',col:10,row:0,cols:3,rows:1,height:4,name:'書櫃',icon:'▤',ids:[1]},
 {catalogId:'lamp-floor-001',col:1,row:10,cols:1,rows:1,height:3,name:'燈',icon:'☀',ids:[]},
];
const furniture=furnitureSpecs.map(f=>({...f,instanceId:'study-'+f.catalogId,sizeClass:f.sizeClass||'medium',space:furnitureCatalog.entries.find(e=>e.id===f.catalogId)?.space,x:floor.x+f.col*GRID,y:floor.y+f.row*GRID,w:f.cols*GRID,h:f.rows*GRID}));
function restoreFurniture(){const saved=s.furniturePositions;if(!saved)return;const layout=furniture.map(f=>{const p=saved[f.name];return f.sizeClass!=='fixed'&&p&&Number.isInteger(p.col)&&Number.isInteger(p.row)?{...f,col:p.col,row:p.row,x:floor.x+p.col*GRID,y:floor.y+p.row*GRID}:f});if(layout.some((f,i)=>f.col<0||f.row<0||f.col+f.cols>floor.cols||f.row+f.rows>floor.rows||layout.some((g,j)=>i!==j&&f.col<g.col+g.cols&&f.col+f.cols>g.col&&f.row<g.row+g.rows&&f.row+f.rows>g.row)))return;layout.forEach((f,i)=>Object.assign(furniture[i],f))}
function saveFurniture(){if(s.room==='stationery')return;s.furniturePositions=Object.fromEntries(furniture.filter(f=>!f.itemId&&!f.boxId).map(f=>[f.name,{col:f.col,row:f.row}]));save()}
restoreFurniture();
