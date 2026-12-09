// Single native ES module entry; legacy scripts are registered before this executes.
import {createGameStore} from './core/game-store.mjs?v=0.25.20';
import {sceneDefinitions} from './data/scene-definitions.mjs?v=0.25.20';
import {createSceneManager} from './world/scene/scene-manager.mjs?v=0.25.20';
import {cameraFrame} from './engine/camera.mjs?v=0.25.20';
import {createRenderer} from './engine/renderer.mjs?v=0.25.20';

const store=installGameStore(createGameStore);
installWorldRenderer(createRenderer,cameraFrame);
installSceneManager(createSceneManager,sceneDefinitions);
store.subscribe(event=>{
 if(event.domains.includes('points'))updatePlayerView();
 if(event.domains.some(k=>k==='scene'||k==='furniture'||k==='inventory'))wakeWorld();
});
gameBootstrap.start();
