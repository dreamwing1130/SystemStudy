const fresh=()=>({points:20,inks:{universal:100,ballpoint:0,fountain:0,quill:0,brush:0,typewriter:0},room:'study',storeCart:{},total:0,inv:{},dipGlyphs:{},dipClicks:0,unlocked:[0],pos:[1,0,0],selected:0,day:'',bought:[0,0,0],free:false});
const $=id=>document.getElementById(id);

let s=loadSave();
let gameStore=null;
function installGameStore(create){gameStore=create(s,{persist:()=>save(),onListenerError:error=>console.error('GameStore listener',error)});return gameStore}
// Compatibility boundary for legacy commands and isolated VM tests.
function mutateGame(label,domains,command,options){return gameStore?gameStore.transact(label,domains,command,options):command(s)}
if(!['ballpoint','fountain','quill','brush','typewriter','dip'].includes(s.pen))s.pen='ballpoint';
if(!Array.isArray(s.pos))s.pos=[1,0,0];if(s.pos[0]===0)s.pos[0]=1;
if(!s.storeCart||typeof s.storeCart!=='object'||Array.isArray(s.storeCart))s.storeCart={};
if(s.room!=='stationery')s.room='study';

// The former six-line diary was a placeholder, not a prefix of the published text.
// Preserve unlocks, inventory, points and all other book progress; restart only that title once.
if(s.diaryContentRevision!==1){s.pos[1]=0;s.diaryContentRevision=1;}
