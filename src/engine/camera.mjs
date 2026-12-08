// Camera coordinates are logical; backing resolution is independent of zoom.
export function cameraFrame({width:w,height:h,grid,bounds,x,y,deviceDpr=1,quality='standard'}){
 if(!(w>0&&h>0&&grid>0))return null;
 const dpr=Math.min(deviceDpr||1,({eco:1,standard:1.5,high:2,native:Infinity})[quality]??1.5);
 const scale=Math.min(w,h)/(32*grid),vw=w/scale,vh=h/scale;
 const cx=vw>=bounds.right-bounds.left?(bounds.left+bounds.right)/2:Math.max(bounds.left+vw/2,Math.min(bounds.right-vw/2,x));
 const cy=vh>=bounds.bottom-bounds.top?(bounds.top+bounds.bottom)/2:Math.max(bounds.top+vh/2,Math.min(bounds.bottom-vh/2,y));
 const view={x:cx-vw/2,y:cy-vh/2,w:vw,h:vh};
 return {dpr,scale,view,bw:Math.round(w*dpr),bh:Math.round(h*dpr),transform:[scale*dpr,0,0,scale*dpr,(w/2-cx*scale)*dpr,(h/2-cy*scale)*dpr],worldToScreen:(x,y)=>({x:(x-view.x)*scale,y:(y-view.y)*scale}),screenToWorld:(x,y)=>({x:view.x+x/scale,y:view.y+y/scale})};
}
