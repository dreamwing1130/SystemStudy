// One explicit startup boundary after all scripts have registered their functions and UI.
const gameBootstrap=(()=>{
 let started=false,dailyTimer=null;
 function start(){
   if(started)return false;
   started=true;
   initializeRoom();
   initializeViewport();
   initializeIntro();
   render();
   performanceMonitor.set(settings.performance);
   dailyTimer=startDailyRefresh();
   requestAnimationFrame(tick);
   return true;
 }
 return {start,get started(){return started}};
})();
gameBootstrap.start();
