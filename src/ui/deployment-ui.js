// Grid preview uses the same staged rectangles as the world; no saved state changes on edit.
function openDeployment(){
 if(!deploymentWorld.start())return;
 const dialog=$('deployment-dialog');openDialog(dialog);if(!dialog.open){deploymentWorld.cancel();return}
 const select=$('deployment-item'),col=$('deployment-col'),row=$('deployment-row'),preview=$('deployment-preview');
 select.replaceChildren();col.replaceChildren();row.replaceChildren();
 for(const f of deploymentWorld.items().filter(deploymentWorld.movable)){const o=document.createElement('option');o.value=deploymentWorld.key(f);o.textContent=f.name;select.append(o)}
 for(let i=0;i<floor.cols;i++){const a=document.createElement('option');a.value=i;a.textContent=i+1;col.append(a)}
 for(let i=0;i<floor.rows;i++){const a=document.createElement('option');a.value=i;a.textContent=i+1;row.append(a)}
 function selected(){return deploymentWorld.items().find(f=>deploymentWorld.key(f)===select.value)}
 function refresh(message=''){
   const f=selected();if(f){col.value=f.col;row.value=f.row;$('deployment-direction').textContent=['正面','右側','背面','左側'][f.rotation||0]}
   $('deployment-status').textContent=message||'持有 '+s.points+' 積分｜'+(deploymentWorld.changed()?'已修改，完成需 100 積分':'尚未修改，取消免費');
   $('deployment-confirm').disabled=deploymentWorld.changed()&&(s.points<deploymentWorld.cost||!deploymentWorld.valid(deploymentWorld.items()));
   const p=preview.getContext('2d'),step=20;preview.width=floor.cols*step;preview.height=floor.rows*step;
   p.fillStyle='#ead7b7';p.fillRect(0,0,preview.width,preview.height);p.strokeStyle='#c9b38f';p.lineWidth=1;
   for(let y=0;y<floor.rows;y++)for(let x=0;x<floor.cols;x++)p.strokeRect(x*step,y*step,step,step);
   p.fillStyle='#87a88a';p.fillRect((floor.cols/2-1)*step,(floor.rows-1)*step,2*step,step);
   for(const q of deploymentWorld.items()){p.fillStyle=q===f?'#759dbe':'#a48362';p.fillRect(q.col*step+1,q.row*step+1,q.cols*step-2,q.rows*step-2);p.fillStyle='#fff';p.font='11px sans-serif';p.strokeStyle='#fff';p.lineWidth=2;p.beginPath();const cx=(q.col+q.cols/2)*step,cy=(q.row+q.rows/2)*step,angle=(q.rotation||0)*Math.PI/2;p.moveTo(cx,cy);p.lineTo(cx-Math.sin(angle)*Math.min(7,q.cols*step/3),cy+Math.cos(angle)*Math.min(7,q.rows*step/3));p.stroke();p.fillText(q.name.slice(0,Math.max(1,Math.floor(q.cols*1.5))),q.col*step+3,q.row*step+13)}
 }
 select.onchange=()=>refresh();
 $('deployment-move').onclick=()=>{const ok=deploymentWorld.move(select.value,Number(col.value),Number(row.value));refresh(ok?'已暫存位置。':'位置不合法：超出房間、入口或與物品衝突。')};
 $('deployment-rotate').onclick=()=>{const ok=deploymentWorld.rotate(select.value);refresh(ok?'已暫存旋轉。':'旋轉後超出房間或與物品衝突。')};
 $('deployment-confirm').onclick=()=>{const result=deploymentWorld.commit();if(result.ok){roomMenu(false);closeDialog()}else refresh(result.reason==='balance'?'積分不足。':'配置已變更或不合法，請重新檢查。')};
 $('deployment-cancel').onclick=closeDialog;
 preview.onclick=e=>{const rect=preview.getBoundingClientRect();col.value=Math.min(floor.cols-1,Math.max(0,Math.floor((e.clientX-rect.left)/rect.width*floor.cols)));row.value=Math.min(floor.rows-1,Math.max(0,Math.floor((e.clientY-rect.top)/rect.height*floor.rows)));$('deployment-move').click()};
 refresh();
}
$('deployment-dialog').addEventListener('cancel',e=>{e.preventDefault();closeDialog()});
