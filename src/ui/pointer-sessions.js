// Shared pointer lifecycle. Editors own hit-testing, previews and transaction rules.
const pointerSessions=(()=>{
 const bindings=new WeakMap(),active=new Set();
 function bind(root,handlers,{owner=null}={}){
   bindings.get(root)?.dispose();
   let id=null;
   function cancel(e){if(id===null)return;const old=id;id=null;active.delete(cancel);handlers.cancel?.({type:e?.type||'pointercancel',pointerId:old});if(root.hasPointerCapture?.(old))root.releasePointerCapture(old)}
   function down(e){if(id!==null||e.button!==0)return;handlers.down(e);const current=handlers.pointerId();if(current!==e.pointerId)return;id=current;active.add(cancel)}
   function move(e){if(e.pointerId===id)handlers.move(e)}
   function up(e){if(e.pointerId!==id)return;id=null;active.delete(cancel);handlers.up(e)}
   function lost(e){if(e.pointerId===id)cancel(e)}
   const events={pointerdown:down,pointermove:move,pointerup:up,pointercancel:lost,lostpointercapture:lost};
   for(const [name,fn] of Object.entries(events))root.addEventListener(name,fn);
   function close(e){if(e.target===owner){cancel(e);if(!root.isConnected)dispose()}}
   function dispose(){cancel();for(const [name,fn] of Object.entries(events))root.removeEventListener(name,fn);owner?.removeEventListener('close',close)}
   owner?.addEventListener('close',close);
   const api={dispose,cancel};bindings.set(root,api);return api;
 }
 function cancelAll(){for(const cancel of [...active])cancel()}
 return {bind,cancelAll};
})();
window.addEventListener('blur',pointerSessions.cancelAll);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pointerSessions.cancelAll()});
