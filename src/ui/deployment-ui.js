// Grid preview uses the same staged rectangles as the world; no saved state changes on edit.
function openDeployment(ids){
 if(!(Array.isArray(ids)?deploymentWorld.startDelivery(ids):deploymentWorld.start()))return false;
 const dialog=$('deployment-dialog');openDialog(dialog);if(!dialog.open){deploymentWorld.cancel();return}
 const cols=deploymentWorld.delivery?16:floor.cols,rows=deploymentWorld.delivery?16:floor.rows;
 const select=$('deployment-item'),col=$('deployment-col'),row=$('deployment-row'),preview=$('deployment-preview');
 select.replaceChildren();col.replaceChildren();row.replaceChildren();
 for(const f of deploymentWorld.items().filter(deploymentWorld.movable)){const o=document.createElement('option');o.value=deploymentWorld.key(f);o.textContent=f.name;select.append(o)}
 for(let i=0;i<cols;i++){const a=document.createElement('option');a.value='c'+i;a.textContent=i+1;col.append(a)}
 for(let i=0;i<rows;i++){const a=document.createElement('option');a.value='r'+i;a.textContent=i+1;row.append(a)}
 let drag=null;
 function selected(){return deploymentWorld.items().find(f=>deploymentWorld.key(f)===select.value)}
 function refresh(message=''){
   const f=selected();if(f){col.value='c'+f.col;row.value='r'+f.row;$('deployment-direction').textContent=['正面','右側','背面','左側'][f.rotation||0]}
   $('deployment-status').textContent=message||(deploymentWorld.delivery?'新家具首次免費部署；取消保留密封箱。':'持有 '+s.points+' 積分｜'+(deploymentWorld.changed()?'已修改，完成需 100 積分':'尚未修改，取消免費'));
   $('deployment-confirm').disabled=deploymentWorld.changed()&&(!deploymentWorld.delivery&&s.points<deploymentWorld.cost||!deploymentWorld.valid(deploymentWorld.items()));
   drawPreview();
 }
 function drawPreview(hover=null){
   const f=selected(),p=preview.getContext('2d'),step=20;if(preview.width!==cols*step)preview.width=cols*step;if(preview.height!==rows*step)preview.height=rows*step;
   p.fillStyle='#ead7b7';p.fillRect(0,0,preview.width,preview.height);p.strokeStyle='#c9b38f';p.lineWidth=1;
   for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)p.strokeRect(x*step,y*step,step,step);
   p.fillStyle='#87a88a';p.fillRect((cols/2-1)*step,(rows-1)*step,2*step,step);
   for(const q of deploymentWorld.items()){p.fillStyle=q===f?'#759dbe':deploymentWorld.movable(q)?'#a48362':'#8e8981';p.globalAlpha=hover&&deploymentWorld.key(q)===hover.id?.45:1;p.fillRect(q.col*step+1,q.row*step+1,q.cols*step-2,q.rows*step-2);p.fillStyle='#fff';p.font='11px sans-serif';p.strokeStyle='#fff';p.lineWidth=2;p.beginPath();const cx=(q.col+q.cols/2)*step,cy=(q.row+q.rows/2)*step,angle=(q.rotation||0)*Math.PI/2;p.moveTo(cx,cy);p.lineTo(cx-Math.sin(angle)*Math.min(7,q.cols*step/3),cy+Math.cos(angle)*Math.min(7,q.rows*step/3));p.stroke();p.fillText(q.name.slice(0,Math.max(1,Math.floor(q.cols*1.5))),q.col*step+3,q.row*step+13);p.globalAlpha=1}
   if(hover){const q=deploymentWorld.items().find(q=>deploymentWorld.key(q)===hover.id);if(q){p.fillStyle=hover.ok?'#57945c55':'#b34d4455';p.strokeStyle=hover.ok?'#397647':'#a13930';p.lineWidth=3;p.fillRect(hover.col*step,hover.row*step,q.cols*step,q.rows*step);p.strokeRect(hover.col*step+1.5,hover.row*step+1.5,q.cols*step-3,q.rows*step-3);}}
 }
 select.onchange=()=>refresh();
 $('deployment-move').onclick=()=>{const ok=deploymentWorld.move(select.value,Number(col.value.slice(1)),Number(row.value.slice(1)));refresh(ok?'已暫存位置。':'位置不合法：超出房間、入口或與物品衝突。')};
 $('deployment-rotate').onclick=()=>{const ok=deploymentWorld.rotate(select.value);refresh(ok?'已暫存旋轉。':'旋轉後超出房間或與物品衝突。')};
 $('deployment-confirm').onclick=()=>{const result=deploymentWorld.commit();if(result.ok){roomMenu(false);closeDialog()}else refresh(result.reason==='balance'?'積分不足。':'配置已變更或不合法，請重新檢查。')};
 $('deployment-cancel').onclick=closeDialog;
 // Pointer capture keeps the drag stable even if the pointer leaves the map.
 function point(e){const rect=preview.getBoundingClientRect();return {x:(e.clientX-rect.left-preview.clientLeft)/preview.clientWidth*cols,y:(e.clientY-rect.top-preview.clientTop)/preview.clientHeight*rows}}
 function hit(p){return [...deploymentWorld.items()].reverse().find(q=>p.x>=q.col&&p.x<q.col+q.cols&&p.y>=q.row&&p.y<q.row+q.rows)}
 function location(e){const p=point(e),col=Math.floor(p.x-drag.dx+1e-7),row=Math.floor(p.y-drag.dy+1e-7);return {id:drag.id,col,row,ok:deploymentWorld.canMove(drag.id,col,row)}}
 function release(){if(!drag)return;const id=drag.pointerId;drag=null;delete preview.dataset.dropState;if(preview.hasPointerCapture(id))preview.releasePointerCapture(id)}
 preview.onpointerdown=e=>{
   if(drag||e.button!==0||!deploymentWorld.active)return;
   const p=point(e),q=hit(p),id=q&&deploymentWorld.movable(q)?deploymentWorld.key(q):null;
   if(id){select.value=id;refresh()}
   drag={pointerId:e.pointerId,id,blocked:!!q&&!id,dx:q?p.x-q.col:0,dy:q?p.y-q.row:0,startX:e.clientX,startY:e.clientY,moved:false};
   preview.setPointerCapture(e.pointerId);
 };
 preview.onpointermove=e=>{
   if(!drag||drag.pointerId!==e.pointerId)return;
   if(!drag.moved&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<5)return;
   drag.moved=true;if(!drag.id)return;e.preventDefault();const target=location(e);preview.dataset.dropState=target.ok?'valid':'invalid';drawPreview(target);
 };
 preview.onpointerup=e=>{
   if(!drag||drag.pointerId!==e.pointerId)return;
   const d=drag,p=point(e),t=d.moved&&d.id?location(e):null;release();
   if(t){const ok=t.ok&&deploymentWorld.move(t.id,t.col,t.row);refresh(ok?'已暫存拖移位置。':'位置不合法，家具保持原處。');return}
   if(!d.moved&&!d.id&&!d.blocked&&p.x>=0&&p.y>=0&&p.x<cols&&p.y<rows){const ok=deploymentWorld.move(select.value,Math.floor(p.x),Math.floor(p.y));refresh(ok?'已暫存位置。':'位置不合法，家具保持原處。');return}
   refresh(d.blocked?'此家具不屬於本次可部署範圍。':'');
 };
 preview.onpointercancel=preview.onlostpointercapture=()=>{if(drag){release();if(deploymentWorld.active)refresh()}};
 dialog.addEventListener('close',release,{once:true});
 refresh();return true;
}
$('deployment-dialog').addEventListener('cancel',e=>{e.preventDefault();closeDialog()});
