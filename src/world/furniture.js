const furnitureSpecs=[
 {col:2,row:2,cols:3,rows:2,height:TABLE_HEIGHT,name:'書寫檯',icon:'✎',ids:[0]},
 {col:10,row:0,cols:3,rows:1,height:4,name:'書櫃',icon:'▤',ids:[1]},
 {col:12,row:12,cols:2,rows:2,height:TABLE_HEIGHT,name:'文具訂購',icon:'▣',ids:[3]},
 {col:1,row:10,cols:1,rows:1,height:3,name:'燈',icon:'☀',ids:[]},
 {col:7,row:0,cols:2,rows:1,height:3,name:'文具店入口',icon:'➜',ids:[],kind:'portal',sizeClass:'fixed'}
];
const furniture=furnitureSpecs.map(f=>({...f,sizeClass:f.sizeClass||'medium',x:floor.x+f.col*GRID,y:floor.y+f.row*GRID,w:f.cols*GRID,h:f.rows*GRID}));
function restoreFurniture(){const saved=s.furniturePositions;if(!saved)return;const layout=furniture.map(f=>{const p=saved[f.name];return p&&Number.isInteger(p.col)&&Number.isInteger(p.row)?{...f,col:p.col,row:p.row,x:floor.x+p.col*GRID,y:floor.y+p.row*GRID}:f});if(layout.some((f,i)=>f.col<0||f.row<0||f.col+f.cols>floor.cols||f.row+f.rows>floor.rows||layout.some((g,j)=>i!==j&&f.col<g.col+g.cols&&f.col+f.cols>g.col&&f.row<g.row+g.rows&&f.row+f.rows>g.row)))return;layout.forEach((f,i)=>Object.assign(furniture[i],f))}
function saveFurniture(){s.furniturePositions=Object.fromEntries(furniture.map(f=>[f.name,{col:f.col,row:f.row}]));save()}
restoreFurniture();
