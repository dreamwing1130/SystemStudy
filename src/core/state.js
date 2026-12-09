let s=loadSave();
let gameStore=null;
function installGameStore(create){gameStore=create(s,{persist:()=>save(),onListenerError:error=>console.error('GameStore listener',error)});return gameStore}
// Compatibility boundary for legacy commands and isolated VM tests.
function mutateGame(label,domains,command,options){return gameStore?gameStore.transact(label,domains,command,options):command(s)}
if(!['ballpoint','fountain','quill','brush','typewriter'].includes(s.pen))s.pen='ballpoint';
if(!Array.isArray(s.pos))s.pos=[1,0,0];if(s.pos[0]===0)s.pos[0]=1;
if(!s.storeCart||typeof s.storeCart!=='object'||Array.isArray(s.storeCart))s.storeCart={};
if(s.room!=='stationery')s.room='study';
