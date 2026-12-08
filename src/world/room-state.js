const canvas=$('world'),ctx=canvas.getContext('2d'),room=$('room'),panel=$('panel'),journal=$('log-dialog'),sections=[...document.querySelectorAll('main section')];let px=150,py=215.5,lit=true,keys=new Set(),jx=0,jy=0,pointer=null,originX=0,originY=0,near=null,active=null,grabHeld=false,grabbed=null;
const GRID=11;
const WALL_ROWS=6;
const BUILD_STEP=1;
const TABLETOP_BUILD_STEP=0.5;
const floor={x:62,y:100,cols:16,rows:16};
const wall={x:floor.x,y:floor.y-WALL_ROWS*GRID,cols:floor.cols,rows:WALL_ROWS};
const bounds={left:floor.x-14,right:floor.x+floor.cols*GRID+14,top:wall.y,bottom:floor.y+floor.rows*GRID+GRID+12};
const TABLE_LEG_HEIGHT=0.5;
const TABLE_TOP_THICKNESS=3/16;
const TABLE_HEIGHT=TABLE_LEG_HEIGHT+TABLE_TOP_THICKNESS;

// Finish an already accepted step, then clear every transient movement input.
function resetMovementInput(){
 if(typeof finishGridStep==='function')finishGridStep();
 keys.clear();jx=jy=0;
 const id=pointer;pointer=null;
 if(id!==null&&room.hasPointerCapture?.(id))room.releasePointerCapture(id);
 grabHeld=false;grabbed=null;
 $('stick').hidden=true;$('grab-mobile').setAttribute('aria-pressed','false');
}
