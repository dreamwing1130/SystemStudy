/* Optional browser smoke test. Requires playwright and Chromium installed.
   Run node tests/shop-browser.cjs from repo root. */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {chromium}=require('playwright');
const ROOT=path.join(__dirname,'..');
const ART=path.join(ROOT,'artifacts');
fs.mkdirSync(ART,{recursive:true});
const server=spawn('python3',['-m','http.server','8765','--bind','127.0.0.1'],{cwd:ROOT,stdio:'ignore'});
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
(async()=>{
 let browser;
 try{
   let ready=false;
   for(let i=0;i<40;i++){try{const r=await fetch('http://127.0.0.1:8765/index.html');if(r.ok){ready=true;break}}catch{}await sleep(250)}
   assert.ok(ready,'Local HTTP server did not start');
   browser=await chromium.launch({headless:true});
   const page=await browser.newPage({viewport:{width:900,height:650},deviceScaleFactor:1});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:8765/index.html',{waitUntil:'load'});
   await page.evaluate(()=>{
     localStorage.setItem('system-beta-01',JSON.stringify({
       points:50,ink:83,total:0,inv:{},unlocked:[0],pos:[1,0,0],selected:0,
       day:'',bought:[0,0,0],free:false,systemName:'商店驗收系統',spaceSigned:true,introSeen:true
     }));
   });
   await page.reload({waitUntil:'load'});
   await page.waitForTimeout(500);
   assert.deepEqual(await page.evaluate(()=>[s.inks.universal,s.points,s.room]),[83,50,'study']);
   assert.ok(await page.locator('#notebook-pen').count());
   assert.ok(await page.locator('#ink-inventory').count());
   await page.waitForFunction(()=>roomAssets.load('floor-wood-001').status!=='loading');
   await page.locator('#room-loading').waitFor({state:'hidden'});
   const floorInfo=await page.evaluate(()=>{const r=roomAssets.load('floor-wood-001');return {status:r.status,legacy:r.legacy.status,dimensions:[r.legacy.image?.naturalWidth||0,r.legacy.image?.naturalHeight||0],variants:r.variants.map(v=>({status:v.status,dimensions:[v.image.naturalWidth,v.image.naturalHeight],src:v.image.src}))}});
   console.log('Floor asset diagnostics:',JSON.stringify(floorInfo));
   assert.equal(floorInfo.status,'ready','Actual floor asset failed to load');
   await page.waitForFunction(()=>roomAssets.load('floor-wood-001').variants[0].status!=='loading');
   const single=await page.evaluate(()=>{const v=roomAssets.load('floor-wood-001').variants[0];return {status:v.status,width:v.image.naturalWidth,height:v.image.naturalHeight}});
   console.log('Single tile:',JSON.stringify(single));assert.equal(single.status,'ready','Uploaded single tile must load');
   assert.equal(await page.evaluate(()=>{let count=0;const mock={save(){},restore(){},beginPath(){},rect(){},clip(){},drawImage(){count++}};return roomAssets.tile(mock,'floor-wood-001',0,0,176,176,11)?count:0}),16);
   await page.screenshot({path:path.join(ART,'study-floor.png')});
   await page.evaluate(()=>roomMenu(true));
   await page.getByRole('button',{name:'家具圖鑑',exact:true}).click();
   assert.equal(await page.locator('#furniture-catalog-dialog').evaluate(d=>d.matches(':modal')),true);
   await page.locator('#furniture-catalog-filter').selectOption('floor');
   assert.equal(await page.locator('#furniture-catalog-items article').count(),2);
   await page.waitForFunction(()=>[...document.querySelectorAll('#furniture-catalog-items img')].length===2&&[...document.querySelectorAll('#furniture-catalog-items img')].every(i=>i.complete&&i.naturalWidth>0));
   await page.getByRole('button',{name:'查看暖木地板'}).click();
   await page.screenshot({path:path.join(ART,'furniture-catalog.png')});
   await page.locator('#furniture-catalog-close').click();
   await page.waitForFunction(()=>!active);
   await page.evaluate(()=>roomMenu(false));
   // Test-only grant: production acquisition remains tied to future furniture delivery.
   await page.evaluate(()=>{px=floor.x+8*GRID;py=floor.y+8.5*GRID;boxInventory.grant(s,'normal');const q=s.ownedFurniture.find(i=>i.kind==='box');if(!boxInventory.fold(s,q.id)||!boxWorld.place(q.id,8,6))throw Error('box placement failed');});
   assert.equal(await page.evaluate(()=>furniture.filter(f=>f.kind==='box').length),1);
   await page.screenshot({path:path.join(ART,'study-box.png')});
   await page.evaluate(()=>{const q=s.ownedFurniture.find(i=>i.kind==='box');if(!boxWorld.pickup(q.id)||!boxInventory.fold(s,q.id))throw Error('box pickup failed');save()});
   assert.equal(await page.evaluate(()=>furniture.filter(f=>f.kind==='box').length),0);
   // Start just outside the new study door; exercise the existing keyboard interaction.
   await page.evaluate(()=>{px=floor.x+8*GRID;py=floor.y+14.5*GRID});
   await page.waitForTimeout(230);
   await page.keyboard.down('ArrowDown');await page.waitForTimeout(500);await page.keyboard.up('ArrowDown');
   assert.equal(await page.evaluate(()=>s.room),'stationery','The study door did not enter the stationery shop');
   await page.screenshot({path:path.join(ART,'stationery-room.png')});
   await page.evaluate(()=>{px=floor.x+20*GRID;py=floor.y+29*GRID});
   await page.waitForTimeout(230);await page.keyboard.press('Enter');
   await page.locator('#stationery-ui').waitFor();
   await page.getByRole('button',{name:'存入',exact:true}).click();
   assert.equal(await page.evaluate(()=>s.boxRack.normal),1);
   await page.getByRole('button',{name:'取回一個',exact:true}).first().click();
   assert.equal(await page.evaluate(()=>s.boxRack.normal),0);
   await page.getByRole('button',{name:'返回店內'}).click();
   await page.waitForFunction(()=>!active);
   // Walk to a shelf and interact via the keyboard, then use the real basket UI.
   await page.evaluate(()=>{px=floor.x+5*GRID;py=floor.y+11*GRID});
   await page.waitForTimeout(230);
   await page.keyboard.press('Enter');
   await page.locator('#stationery-ui').waitFor();
   assert.ok((await page.locator('#stationery-ui').innerText()).includes('原子筆替芯'));
   await page.locator('#stationery-ui .store-actions button').first().click();
   assert.equal(await page.evaluate(()=>s.storeCart['refill-ballpoint']),1);
   await page.getByRole('button',{name:'查看購物籃／結帳'}).click();
   await page.getByRole('button',{name:'確認結帳'}).click();
   assert.deepEqual(await page.evaluate(()=>[s.inks.ballpoint,s.inks.universal,s.points]),[50,83,44]);
   await page.screenshot({path:path.join(ART,'stationery-checkout.png')});
   await page.getByRole('button',{name:'返回店內'}).click();
   await page.waitForTimeout(220);
   await page.evaluate(()=>{px=floor.x+16*GRID;py=floor.y+30.5*GRID});
   await page.waitForTimeout(230);
   await page.keyboard.down('ArrowDown');await page.waitForTimeout(500);await page.keyboard.up('ArrowDown');
   assert.equal(await page.evaluate(()=>s.room),'study','The store exit did not return to the study');
   assert.equal(await page.evaluate(()=>s.inks.ballpoint),50);
   // Two test-only owned toys: use normal placement/return operations, preserve shop prices.
   await page.evaluate(()=>{const desk=furniture.find(f=>f.catalogId==='desk-writing-001');for(let i=0;i<2;i++){const q={id:'surface-test-'+i,catalogId:'toy-cube-001',name:'魔術方塊',location:'bag',bag:[1,1]};if(!inkPlace([...s.inkItems,...s.ownedFurniture],q))throw Error('test bag full');s.ownedFurniture.push(q)}px=desk.x+desk.w/2;py=desk.y+desk.h+GRID/2;});
   await page.waitForTimeout(230);await page.keyboard.press('Enter');
   await page.locator('#desk-surface-ui summary').click();
   await page.getByRole('button',{name:'桌面格 1,1',exact:true}).click();
   await page.getByRole('button',{name:'桌面格 1,1',exact:true}).click();
   assert.equal(await page.evaluate(()=>s.ownedFurniture.filter(q=>q.location==='surface').length),2);
   assert.equal(await page.evaluate(()=>{const desk=furniture.find(f=>f.catalogId==='desk-writing-001');const x=surfaceWorld.projections(desk)[0].x;return surfaceWorld.projections({...desk,x:desk.x+GRID})[0].x-x}),11);
   await page.getByRole('button',{name:/取回 魔術方塊/}).first().click();
   assert.equal(await page.evaluate(()=>s.ownedFurniture.filter(q=>q.location==='surface').length),1);
   await page.reload({waitUntil:'load'});
   assert.equal(await page.evaluate(()=>{const desk=furniture.find(f=>f.catalogId==='desk-writing-001');return surfaceWorld.projections(desk).length}),1);
   assert.equal(await page.evaluate(()=>{const desk=furniture.find(f=>f.catalogId==='desk-writing-001'),q=surfaceWorld.items(desk)[0];return surfaceWorld.place(q.id,desk.instanceId,'top',1,.5)&&q.localX===1}),true);
   assert.equal(await page.evaluate(()=>{px=floor.x+8*GRID;py=floor.y+8.5*GRID;const q=s.ownedFurniture.find(q=>q.catalogId==='toy-cube-001'&&q.location==='bag');return boxWorld.place(q.id,8,8)&&!furnitureGeometry.actorBlocks(furniture.find(f=>f.itemId===q.id),{x:px-GRID,y:py-GRID/2,w:2*GRID,h:GRID},GRID)}),true);
   await page.reload({waitUntil:'load'});
   assert.equal(await page.evaluate(()=>{const f=furniture.find(f=>f.kind==='toy');return !!f&&boxWorld.pickup(f.itemId)}),true);
   // Deployment: cancel, insufficient funds, unchanged commit, and paid atomic commit.
   await page.evaluate(()=>{s.points=150;save();roomMenu(true)});
   await page.getByRole('button',{name:'空間部署',exact:true}).click();
   const lamp='study-lamp-floor-001';
   await page.locator('#deployment-item').selectOption(lamp);
   await page.locator('#deployment-col').selectOption({value:'c5'});
   await page.locator('#deployment-row').selectOption({value:'r10'});
   await page.locator('#deployment-move').click();
   assert.equal(await page.evaluate(()=>furniture.find(f=>f.instanceId==='study-lamp-floor-001').col),1);
   await page.locator('#deployment-cancel').click();await page.waitForFunction(()=>!active);
   assert.equal(await page.evaluate(()=>s.points),150);
   await page.evaluate(()=>{if(!deploymentWorld.start())throw Error('start');if(deploymentWorld.move('study-lamp-floor-001',7,15))throw Error('entrance allowed');if(!deploymentWorld.move('study-lamp-floor-001',5,10))throw Error('move');s.points=99});
   assert.equal(await page.evaluate(()=>deploymentWorld.commit().reason),'balance');
   await page.evaluate(()=>{deploymentWorld.cancel();s.points=150;if(!deploymentWorld.start())throw Error('start');});
   assert.equal(await page.evaluate(()=>deploymentWorld.commit().charged),0);
   await page.evaluate(()=>roomMenu(true));
   assert.equal(await page.locator('[data-entry="deployment"]').getAttribute('aria-label'),'空間部署');
   await page.getByRole('button',{name:'空間部署',exact:true}).click();
   await page.locator('#deployment-item').selectOption(lamp);
   await page.locator('#deployment-col').selectOption({value:'c5'});
   await page.locator('#deployment-row').selectOption({value:'r10'});
   await page.locator('#deployment-move').click();
   await page.screenshot({path:path.join(ART,'deployment.png')});
   await page.locator('#deployment-confirm').click();await page.waitForFunction(()=>!active);
   assert.deepEqual(await page.evaluate(()=>[s.points,furniture.find(f=>f.instanceId==='study-lamp-floor-001').col]),[50,5]);
   await page.reload({waitUntil:'load'});
   assert.deepEqual(await page.evaluate(()=>[s.points,furniture.find(f=>f.instanceId==='study-lamp-floor-001').col]),[50,5]);
   // Rotation is a draft operation and must preserve attached item local coordinates.
   await page.evaluate(()=>{s.points=150;save();roomMenu(true)});
   await page.getByRole('button',{name:'空間部署',exact:true}).click();
   await page.locator('#deployment-item').selectOption('study-desk-writing-001');
   await page.locator('#deployment-rotate').click();
   assert.deepEqual(await page.evaluate(()=>{const f=deploymentWorld.items().find(f=>f.catalogId==='desk-writing-001');return [f.cols,f.rows,f.rotation,surfaceWorld.projections(f).length]}),[2,3,1,1]);
   assert.equal(await page.evaluate(()=>furniture.find(f=>f.catalogId==='desk-writing-001').rotation),0);
   await page.locator('#deployment-confirm').click();await page.waitForFunction(()=>!active);
   await page.reload({waitUntil:'load'});
   assert.deepEqual(await page.evaluate(()=>{const f=furniture.find(f=>f.catalogId==='desk-writing-001');return [s.points,f.cols,f.rows,f.rotation,surfaceWorld.projections(f).length]}),[50,2,3,1,1]);
   assert.equal(await page.evaluate(()=>{const f=furniture.find(f=>f.catalogId==='desk-writing-001');const q=surfaceWorld.items(f)[0],local=surfaceWorld.localRect(f,q);return !!surfaceWorld.position(f,'top',q,local.x,local.y)}),true);
   // Pending furniture can be canceled and collected without consuming points or existing furniture.
   await page.evaluate(()=>{setSpaceRoom('stationery');if(!queueFurnitureDelivery('lamp-floor-001','delivery-test-1'))throw Error('queue failed');px=floor.x+14*GRID;py=floor.y+29*GRID});
   await page.waitForTimeout(230);await page.keyboard.press('Enter');
   await page.getByRole('button',{name:'首次部署',exact:true}).click();
   await page.locator('#deployment-dialog').waitFor();
   await page.locator('#deployment-cancel').click();await page.waitForFunction(()=>!active);
   assert.deepEqual(await page.evaluate(()=>[s.room,s.pendingFurniture.length,s.points]),['stationery',1,50]);
   await page.evaluate(()=>{openStationeryShelf('delivery')});
   await page.getByRole('button',{name:'首次部署',exact:true}).click();await page.locator('#deployment-dialog').waitFor();
   await page.locator('#deployment-confirm').click();await page.waitForFunction(()=>!active);
   assert.deepEqual(await page.evaluate(()=>[s.room,s.pendingFurniture.length,s.deliveredFurniture.length,s.points]),['study',0,1,50]);
   await page.reload({waitUntil:'load'});
   assert.equal(await page.evaluate(()=>furniture.some(f=>f.instanceId==='delivery-test-1')),true);
   assert.equal(await page.evaluate(()=>s.ownedFurniture.filter(q=>q.kind==='box').length),2);
   await page.evaluate(()=>roomMenu(true));await page.getByRole('button',{name:'家具圖鑑',exact:true}).click();
   await page.locator('#furniture-catalog-filter').selectOption('micro');
   const card=page.locator('#furniture-catalog-items article').filter({has:page.getByRole('button',{name:'查看普通紙箱（折疊）',exact:true})});
   assert.equal(await card.count(),1);assert.match(await card.innerText(),/目前持有/);
   await page.locator('#furniture-catalog-filter').selectOption('small');
   assert.equal(await page.getByRole('button',{name:'查看大型紙箱',exact:true}).count(),1);
   await page.locator('#furniture-catalog-close').click();await page.waitForFunction(()=>!active);
   // Shelf sorting remains separate from reading, and all tiers persist.
   await page.evaluate(()=>{roomMenu(false);const f=furniture.find(f=>f.catalogId==='bookshelf-001');px=f.x+f.w/2;py=f.y+f.h+GRID/2});
   await page.waitForTimeout(230);await page.keyboard.press('Enter');
   await page.getByRole('button',{name:'整理書櫃',exact:true}).click();
   await page.locator('#shelf-organizer-dialog').waitFor();
   await page.getByRole('combobox',{name:'選擇書櫃物品'}).selectOption({value:'surface-test-0'});
   await page.getByRole('button',{name:'第 1 層 格 1,1',exact:true}).click();
   assert.equal(await page.evaluate(()=>s.ownedFurniture.find(q=>q.id==='surface-test-0').surfaceId),'shelf-1');
   await page.getByRole('button',{name:'第 3 層 格 2,1',exact:true}).click();
   assert.equal(await page.evaluate(()=>s.ownedFurniture.find(q=>q.id==='surface-test-0').surfaceId),'shelf-3');
   // Real pointer drag, including an invalid drop and a transfer back to the backpack.
   async function dragSurface(source,target,expectedHighlight){
     await source.scrollIntoViewIfNeeded();await target.scrollIntoViewIfNeeded();
     const a=await source.boundingBox(),b=await target.boundingBox();
     assert.ok(a&&b,'drag endpoints must be rendered');
     await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();
     await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:12});
     if(expectedHighlight)assert.ok(await target.evaluate((el,cls)=>el.classList.contains(cls),expectedHighlight),'drop feedback missing');
     await page.mouse.up();
   }
   await dragSurface(page.locator('[data-surface-cell="shelf-3"][data-x="0.5"][data-y="0"]'),page.locator('[data-surface-cell="shelf-2"][data-x="1"][data-y="0"]'),'surface-drop-ok');
   assert.equal(await page.evaluate(()=>s.ownedFurniture.find(q=>q.id==='surface-test-0').surfaceId),'shelf-2');
   await dragSurface(page.locator('.surface-item-chip[data-drag-id="surface-test-0"]'),page.locator('#shelf-organizer-dialog h2'));
   assert.equal(await page.evaluate(()=>s.ownedFurniture.find(q=>q.id==='surface-test-0').surfaceId),'shelf-2');
   await dragSurface(page.locator('.surface-item-chip[data-drag-id="surface-test-0"]'),page.locator('[data-surface-bag] strong'));
   assert.equal(await page.evaluate(()=>s.ownedFurniture.find(q=>q.id==='surface-test-0').location),'bag');
   await dragSurface(page.locator('.surface-item-chip[data-drag-id="surface-test-0"]'),page.locator('[data-surface-cell="shelf-3"][data-x="0.5"][data-y="0"]'),'surface-drop-ok');
   assert.equal(await page.evaluate(()=>s.ownedFurniture.find(q=>q.id==='surface-test-0').surfaceId),'shelf-3');
   await page.screenshot({path:path.join(ART,'shelf-organizer.png')});
   await page.locator('#shelf-organizer-close').click();await page.waitForFunction(()=>!active);
   await page.reload({waitUntil:'load'});
   assert.equal(await page.evaluate(()=>{const f=furniture.find(f=>f.catalogId==='bookshelf-001');return surfaceWorld.projections(f,'shelf-3').length}),1);
   await page.evaluate(()=>{const f=furniture.find(f=>f.catalogId==='bookshelf-001');px=f.x+f.w/2;py=f.y+f.h+GRID/2});
   await page.waitForTimeout(230);await page.keyboard.press('Enter');await page.getByRole('button',{name:'整理書櫃',exact:true}).click();
   await page.getByRole('button',{name:'取回 魔術方塊',exact:true}).click();
   assert.equal(await page.evaluate(()=>s.ownedFurniture.find(q=>q.id==='surface-test-0').location),'bag');
   await page.locator('#shelf-organizer-close').click();await page.waitForFunction(()=>!active);
   // Shared drag controller works in the tabletop editor too, including rotated desks.
   await page.evaluate(()=>{const f=furniture.find(f=>f.catalogId==='desk-writing-001');px=f.x+f.w/2;py=f.y+f.h+GRID/2});
   await page.waitForTimeout(230);await page.keyboard.press('Enter');
   await page.locator('#desk-surface-ui summary').click();
   const deskUI=page.locator('#desk-surface-ui');
   const deskChip=deskUI.locator('.surface-item-chip[data-drag-id="surface-test-0"]');
   const deskCell=deskUI.locator('[data-surface-cell="top"][data-x="0"][data-y="0"]');
   await dragSurface(deskChip,deskCell,'surface-drop-ok');
   assert.equal(await page.evaluate(()=>s.ownedFurniture.find(q=>q.id==='surface-test-0').location),'surface');
   await dragSurface(deskUI.locator('.surface-item-chip[data-drag-id="surface-test-0"]'),deskUI.locator('[data-surface-bag] strong'));
   assert.equal(await page.evaluate(()=>s.ownedFurniture.find(q=>q.id==='surface-test-0').location),'bag');
   await page.screenshot({path:path.join(ART,'desk-organizer.png')});
   await page.evaluate(()=>closeDialog());await page.waitForFunction(()=>!active);
   await page.evaluate(()=>{const q=s.ownedFurniture.find(q=>q.kind==='box'&&q.folded&&q.location==='bag');if(!q||!boxInventory.fold(s,q.id))throw Error('test box expand');roomMenu(true);refreshInkUI()});
   await page.getByRole('button',{name:'背包',exact:true}).click();
   const inventory=page.locator('[data-inventory-grid="bag"]');
   const toy=inventory.locator('[data-inventory-item="surface-test-0"]');
   await dragSurface(toy,inventory.locator('.inventory-cell[data-x="9"][data-y="9"]'),'surface-drop-ok');
   assert.deepEqual(await page.evaluate(()=>{const q=s.ownedFurniture.find(q=>q.id==='surface-test-0');return [q.x,q.y]}),[9,9]);
   const opened=await page.evaluate(()=>s.ownedFurniture.find(q=>q.kind==='box'&&!q.folded&&q.location==='bag').id);
   assert.equal(await page.evaluate(id=>boxInventory.transact(s,'bag',id,'surface-test-0',1,1,true),opened),true);
   await page.evaluate(()=>{save();refreshInkUI()});
   assert.equal(await page.locator('[data-inventory-grid="'+opened+'"] [data-inventory-item="surface-test-0"]').count(),1);
   await page.screenshot({path:path.join(ART,'inventory-grid.png')});
   // Drag the plan directly: preview does not move the live furniture; invalid drop is atomic.
   await page.evaluate(()=>closeDialog());await page.waitForFunction(()=>!active);
   await page.evaluate(()=>{s.points=150;save();roomMenu(true)});
   await page.getByRole('button',{name:'空間部署',exact:true}).click();
   const plan=page.locator('#deployment-preview');
   async function planPoint(c,r){
     return plan.evaluate((el,p)=>{const b=el.getBoundingClientRect();return {x:b.left+el.clientLeft+(p.c+.5)*el.clientWidth/16,y:b.top+el.clientTop+(p.r+.5)*el.clientHeight/16}}, {c,r});
   }
   async function planDrag(x,y,c,r,valid){
     const a=await planPoint(x,y),b=await planPoint(c,r);
     await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(b.x,b.y,{steps:12});
     assert.equal(await plan.getAttribute('data-drop-state'),valid?'valid':'invalid');
     assert.equal(await page.evaluate(()=>furniture.find(q=>q.instanceId==='study-lamp-floor-001').col),5);
     await page.mouse.up();
   }
   await planDrag(5,10,6,10,true);
   assert.equal(await page.evaluate(()=>deploymentWorld.items().find(q=>q.instanceId==='study-lamp-floor-001').col),6);
   await planDrag(6,10,7,15,false);
   assert.equal(await page.evaluate(()=>deploymentWorld.items().find(q=>q.instanceId==='study-lamp-floor-001').col),6);
   await page.screenshot({path:path.join(ART,'deployment-drag.png')});
   await page.locator('#deployment-cancel').click();await page.waitForFunction(()=>!active);
   assert.deepEqual(await page.evaluate(()=>[s.points,furniture.find(q=>q.instanceId==='study-lamp-floor-001').col]),[150,5]);
   await page.evaluate(()=>roomMenu(true));await page.getByRole('button',{name:'空間部署',exact:true}).click();
   await planDrag(5,10,6,10,true);
   await page.locator('#deployment-confirm').click();await page.waitForFunction(()=>!active);
   assert.deepEqual(await page.evaluate(()=>[s.points,furniture.find(q=>q.instanceId==='study-lamp-floor-001').col]),[50,6]);
   await page.reload({waitUntil:'load'});
   assert.deepEqual(await page.evaluate(()=>[s.points,furniture.find(q=>q.instanceId==='study-lamp-floor-001').col]),[50,6]);
   // Returning to a room with an occupied former spawn must choose a collision-free point.
   await page.evaluate(()=>{const f=furniture.find(q=>q.instanceId==='study-lamp-floor-001');Object.assign(f,{col:7,row:12,x:floor.x+7*GRID,y:floor.y+12*GRID});saveFurniture();setSpaceRoom('stationery');setSpaceRoom('study')});
   assert.equal(await page.evaluate(()=>collision(px,py)),false);
   await page.evaluate(()=>{grabHeld=true;grabbed=furniture[0];keys.add('ArrowUp');jx=1;jy=1;window.dispatchEvent(new Event('blur'))});
   assert.deepEqual(await page.evaluate(()=>[grabHeld,grabbed,keys.size,jx,jy]),[false,null,0,0,0]);
   await page.reload({waitUntil:'load'});
   await page.evaluate(()=>roomMenu(true));await page.getByRole('button',{name:'背包',exact:true}).click();
   assert.equal(await page.locator('[data-inventory-grid="bag"]').count(),1);
   assert.equal(await page.evaluate(()=>keyboardOptions($('bag-dialog')).some(el=>el.tagName==='SUMMARY')),true);
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
   await page.locator('.inventory-keyboard summary').focus();
   await page.waitForFunction(()=>document.activeElement===$('ink-inventory').querySelector('.inventory-keyboard summary'));
   await page.keyboard.press('Enter');
   await page.waitForFunction(()=>$('ink-inventory').querySelector('.inventory-keyboard').open);
   await page.getByRole('combobox',{name:'來源容器',exact:true}).focus();
   await page.keyboard.press('ArrowRight'); // select the open box
   await page.getByRole('combobox',{name:'移動物品',exact:true}).focus();
   await page.getByRole('combobox',{name:'目標欄',exact:true}).focus();await page.keyboard.press('ArrowLeft');
   await page.getByRole('combobox',{name:'目標列',exact:true}).focus();await page.keyboard.press('ArrowLeft');
   await page.getByRole('button',{name:'確認指定格位移動',exact:true}).focus();await page.keyboard.press('Enter');
   assert.deepEqual(await page.evaluate(()=>{const q=s.ownedFurniture.find(q=>q.id==='surface-test-0');return [q?.location,q?.x,q?.y]}),['bag',9,9]);
   await page.locator('#bag-close').click();await page.waitForFunction(()=>!active);
   // Force a write failure without damaging the real save; then retry.
   await page.evaluate(()=>{const old=Storage.prototype.setItem;Storage.prototype.setItem=function(){throw new Error('quota')};try{save()}finally{Storage.prototype.setItem=old}});
   assert.equal(await page.locator('#save-recovery').isVisible(),true);
   await page.locator('#save-retry').click();assert.equal(await page.locator('#save-recovery').isVisible(),false);
   // Malformed imports cannot overwrite an active save, and valid imports preserve the prior data.
   const beforeImport=await page.evaluate(()=>localStorage.getItem(SAVE_KEY));
   await page.locator('#save-import-file').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{}')});
   await page.waitForFunction(()=>$('save-management-status').textContent.includes('無法匯入'));
   assert.equal(await page.evaluate(()=>localStorage.getItem(SAVE_KEY)),beforeImport);
   const imported=JSON.parse(beforeImport);imported.points=321;
   page.once('dialog',dialog=>dialog.accept());
   await Promise.all([page.waitForNavigation({waitUntil:'load'}),page.locator('#save-import-file').setInputFiles({name:'valid.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(imported))})]);
   assert.equal(await page.evaluate(()=>s.points),321);
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(SAVE_KEY+'-before-import')).original),beforeImport);
   assert.equal(await page.evaluate(()=>saveHealth.blocked),false);
   // Reopening either scene initializes it exactly once, after all UI modules are loaded.
   assert.equal(await page.evaluate(()=>gameBootstrap.started&&gameBootstrap.start()===false),true);
   await page.evaluate(()=>{setSpaceRoom('stationery');save()});
   await page.reload({waitUntil:'load'});
   assert.deepEqual(await page.evaluate(()=>[s.room,floor.cols,collision(px,py),s.points]),['stationery',32,false,321]);
   await page.evaluate(()=>setSpaceRoom('study'));
   assert.deepEqual(await page.evaluate(()=>[s.room,floor.cols,collision(px,py)]),['study',16,false]);
   // Scene views are aliases rather than manually synchronized duplicate arrays.
   assert.equal(await page.evaluate(()=>furniture===sceneFurniture.get('study')),true);
   await page.evaluate(()=>{boxWorld.sync();boxWorld.sync();setSpaceRoom('stationery')});
   assert.equal(await page.evaluate(()=>furniture===sceneFurniture.get('stationery')),true);
   await page.evaluate(()=>{boxWorld.sync();setSpaceRoom('study')});
   assert.equal(await page.evaluate(()=>furniture===sceneFurniture.get('study')&&new Set(furniture.map(f=>f.itemId||f.instanceId)).size===furniture.length),true);
   // Prepared rendering must not change saved game data; static layer is reused until scene changes.
   await page.evaluate(()=>{s.pen='ballpoint';render();});
   assert.equal(await page.evaluate(()=>{const before=JSON.stringify(s);renderEconomyView();return JSON.stringify(s)===before}),true);
   await page.evaluate(()=>draw());assert.equal(await page.evaluate(()=>{const previous=roomLayer;draw();return !!previous&&roomLayer===previous}),true);
   await page.evaluate(()=>{for(const pen of ['fountain','quill','brush','typewriter','ballpoint'])switchPen(pen);});
   assert.equal(await page.evaluate(()=>s.pen), 'ballpoint');
   assert.equal(await page.evaluate(()=>{const entries=Array.from({length:23},(_,i)=>({text:String(i)}));return notebookPageData(entries,-1).entries.length===3&&notebookPageData(entries,0).entries.length===10}),true);
   // Graphics settings change backing resolution only, not world coordinates or collision.
   await page.evaluate(()=>{performanceMonitor.set(true);settings.quality='eco';draw()});
   const eco=await page.evaluate(()=>({width:canvas.width,height:canvas.height,x:px,y:py,collision:collision(px,py),cols:floor.cols}));
   await page.evaluate(()=>{settings.quality='native';draw()});
   const native=await page.evaluate(()=>({width:canvas.width,height:canvas.height,x:px,y:py,collision:collision(px,py),cols:floor.cols}));
   assert.ok(native.width>=eco.width&&native.height>=eco.height);assert.deepEqual([native.x,native.y,native.collision,native.cols],[eco.x,eco.y,eco.collision,eco.cols]);
   await page.waitForTimeout(350);
   const idleStart=await page.evaluate(()=>performanceMonitor.snapshot().counts['draw frames']||0);
   await page.waitForTimeout(500);
   assert.equal(await page.evaluate(()=>performanceMonitor.snapshot().counts['draw frames']||0),idleStart,'idle scene must not redraw');
   await page.evaluate(()=>{px=floor.x+8*GRID;py=floor.y+13*GRID;safeSpawn(px,py);wakeWorld()});
   await page.waitForTimeout(150);
   await page.keyboard.down('ArrowDown');await page.waitForTimeout(220);await page.keyboard.up('ArrowDown');
   await page.waitForTimeout(150);
   const metrics=await page.evaluate(()=>performanceMonitor.snapshot());
   assert.ok(metrics.counts['draw frames']>idleStart,'movement must wake rendering');
   fs.writeFileSync(path.join(ART,'browser-performance.json'),JSON.stringify(metrics,null,2));
   await page.evaluate(()=>{performanceMonitor.set(false);settings.quality='standard';draw()});
   // An unrelated points update must preserve the book and glyph DOM nodes.
   assert.equal(await page.evaluate(()=>{s.inv['測']=2;s.invOrder['測']=++s.invSeq;renderEconomyView({pen:false});const book=$('books').firstElementChild,tile=$('inventory').querySelector('[data-glyph="測"]');s.points++;renderEconomyView({pen:false});const same=book===$('books').firstElementChild&&tile===$('inventory').querySelector('[data-glyph="測"]');s.inv['測']=3;renderEconomyView({pen:false});return same&&tile===$('inventory').querySelector('[data-glyph="測"]')&&tile.lastElementChild.textContent==='×3'}),true);
   // A burst of deferred updates stays in memory until flushed; urgent save cancels the timer.
   assert.equal(await page.evaluate(()=>{save();const prior=localStorage.getItem(SAVE_KEY);s.notebook.draft='測試草稿';saveScheduler.defer();saveScheduler.defer();const unchanged=localStorage.getItem(SAVE_KEY)===prior;saveScheduler.flush();return unchanged&&!saveScheduler.pending&&JSON.parse(localStorage.getItem(SAVE_KEY)).notebook.draft==='測試草稿'}),true);
   // Force a synthetic oversized background, then change view and release all chunks.
   assert.equal(await page.evaluate(()=>{const view={x:bounds.left,y:wall.y,w:8,h:8};drawRoomLayer(false,32,view);const old=roomChunks?.entries.values().next().value?.layer;if(!old)return false;drawRoomLayer(false,32,{...view,x:bounds.left+80});const released=old.width===0&&old.height===0;releaseRoomChunks();draw();return released&&roomChunks===null}),true);
   // Real module entry must install one store, scene manager and renderer.
   assert.equal(await page.evaluate(()=>gameBootstrap.started&&!!gameStore&&!!sceneManager&&!!worldRenderer),true);
   assert.equal(await page.evaluate(()=>{const events=[],off=gameStore.subscribe(e=>events.push(e));const before=gameStore.revision;mutateGame('test.reject',['points'],()=>false);const rejected=gameStore.revision===before;mutateGame('glyph.award',['glyphs'],state=>awardGlyph(state,'測',1));off();return rejected&&events.length===1&&events[0].label==='glyph.award'&&events[0].domains.includes('glyphs')}),true);
   assert.equal(await page.evaluate(()=>{const before=JSON.stringify(s);draw();return JSON.stringify(s)===before}),true);
   await page.evaluate(()=>{setSpaceRoom('stationery');setSpaceRoom('study')});
   assert.equal(await page.evaluate(()=>sceneManager.current==='study'&&sceneManager.definition('study').cols===16&&furniture===sceneFurniture.get('study')&&!collision(px,py)),true);
   // The diary uses the actual shelf reader, with automatic pagination and no future text.
   // The contents appear exactly at chapter two unlock; navigation cannot award points or expose unwritten text.
   assert.equal(await page.evaluate(()=>{if(!s.unlocked.includes(1))s.unlocked.push(1);s.selected=1;const diary=books[1],boundary=diary.chapterRanges[0].end;s.pos[1]=boundary-1;bookPage=-1;renderEconomyView({pen:false});const hidden=$('book-contents').hidden;s.pos[1]=boundary;renderEconomyView({pen:false});const toc=$('book-contents'),buttons=$('book-contents-list').querySelectorAll('button'),before=JSON.stringify(s);if(!hidden||toc.hidden||buttons.length!==2)return false;toc.open=true;buttons[1].click();const blank=$('paper').textContent.endsWith('本章尚未書寫。')&&$('book-chapter-label').textContent===diary.chapterRanges[1].title&&$('book-next').disabled;toc.open=true;buttons[0].click();const first=$('book-chapter-label').textContent===diary.chapterRanges[0].title&&$('paper').textContent.endsWith(bookRules.pageData(diary,boundary,0).text);return blank&&first&&!toc.open&&JSON.stringify(s)===before}),true);
   assert.equal(await page.evaluate(()=>{s.selected=0;renderEconomyView({pen:false});return $('book-contents').hidden&&$('book-contents-list').children.length===0}),true);

   assert.equal(await page.evaluate(()=>{if(!s.unlocked.includes(1))s.unlocked.push(1);s.selected=1;const diary=books[1],boundary=diary.chapterRanges[0].end;s.pos[1]=boundary-1;const required=counts(diary.lines[boundary-1]);for(const [c,n] of Object.entries(required))s.inv[c]=n;const before=s.points;bookPage=-1;renderEconomyView({pen:false});$('write').click();const after=s.points,expected=Object.values(required).reduce((a,b)=>a+b,0)+50+500;const shown=$('book-reward-status').textContent.includes('500 完章積分');renderEconomyView({pen:false});return after-before===expected&&s.points===after&&s.pos[1]===boundary&&shown&&$('book-chapter-label').textContent===diary.chapterRanges[0].title&&$('progress').textContent.includes(diary.chapterRanges[1].title)}),true);
   assert.equal(await page.evaluate(()=>{if(!s.unlocked.includes(1))s.unlocked.push(1);s.selected=1;const diary=books[1];s.pos[1]=diary.lines.length-1;const required=counts(diary.lines.at(-1));for(const [c,n] of Object.entries(required))s.inv[c]=n;const before=s.points;renderEconomyView({pen:false});$('write').click();const after=s.points,expected=Object.values(required).reduce((a,b)=>a+b,0)+50+500+1000;const shown=$('book-reward-status').textContent.includes('1000 完本積分')&&$('book-reward-status').textContent.includes('500 完章積分');$('write').click();return after-before===expected&&s.points===after&&s.pos[1]===diary.lines.length&&shown&&$('write').disabled}),true);
   assert.equal(await page.evaluate(()=>{if(!s.unlocked.includes(1))s.unlocked.push(1);s.selected=1;const diary=books[1],boundary=diary.pageStarts[1];s.pos[1]=boundary-1;const required=counts(diary.lines[boundary-1]);for(const [c,n] of Object.entries(required))s.inv[c]=n;const before=s.points;renderEconomyView({pen:false});$('write').click();const expected=Object.values(required).reduce((a,b)=>a+b,0)+50;const after=s.points;const shown=$('book-reward-status').textContent.includes('50 完頁積分');renderEconomyView({pen:false});$('book-prev').click();$('book-next').click();return s.pos[1]===boundary&&after-before===expected&&s.points===after&&shown}),true);
   assert.equal(await page.evaluate(()=>{if(!s.unlocked.includes(1))s.unlocked.push(1);s.selected=1;s.pos[1]=0;bookPage=-1;renderEconomyView({pen:false});return $('paper').textContent.includes('尚未書寫。')&&$('book-next').disabled}),true);
   assert.equal(await page.evaluate(()=>{const diary=books[1],boundary=diary.pageStarts[1];s.pos[1]=boundary;bookPage=-1;renderEconomyView({pen:false});const previous=$('paper').textContent;for(const [c,n] of Object.entries(counts(diary.lines[boundary])))s.inv[c]=n;renderEconomyView({pen:false});$('write').click();const latest=$('paper').textContent;const label=$('book-page-label').textContent;$('book-prev').click();const first=$('paper').textContent;$('book-next').click();return s.pos[1]===boundary+1&&label==='2 / 2'&&latest.endsWith(diary.lines[boundary])&&first===previous&&$('paper').textContent===latest&&$('book-next').disabled}),true);
   // Reached but still locked titles survive advancing past the source line.
   assert.equal(await page.evaluate(()=>{const prev={unlocked:s.unlocked,pos:s.pos,article:$('type-article').value};try{s.unlocked=[0];s.pos=[books[0].lines.length,0,0];$('type-article').value='0';return pendingBookTitles(s,books).includes('系統日記')&&materialChars('系統日記').every(c=>pool().includes(c))&&typingWords().includes('系統日記')&&!pendingBookTitles(s,books).includes('千字文')}finally{s.unlocked=prev.unlocked;s.pos=prev.pos;$('type-article').value=prev.article}}),true);
   // Dip pen: full acquired-book pool, five taps, one shared quill ink drop, no title discovery.
   assert.equal(await page.evaluate(()=>{s.inkItems.push(inkNew('quill',20,'desk'));inkSync();switchPen('dip');s.dipClicks=0;const before=s.total,ink=inkTotal(),quill=s.inks.quill,unlocked=s.unlocked.join(','),pool=dipPool(s,books);if($('dip-area').hidden||!$('pair-area').hidden||!$('extra-pen').hidden||!$('type-area').hidden||!pool.length)return false;for(let i=0;i<4;i++)$('dip-bottle').click();if(s.total!==before||inkTotal()!==ink||$('dip-progress').textContent!=='4 / 5')return false;$('dip-bottle').click();const glyph=$('dip-status').textContent.match(/「(.*?)」/)?.[1];return s.total===before+1&&s.dipClicks===0&&pool.includes(glyph)&&s.dipGlyphs[glyph]>=1&&inkTotal()===ink-1&&s.inks.quill===quill-1&&s.unlocked.join(',')===unlocked}),true);
   await page.evaluate(()=>{for(let i=0;i<3;i++)$('dip-bottle').click();save()});
   await page.reload({waitUntil:'load'});await page.waitForFunction(()=>gameBootstrap.started);
   assert.equal(await page.evaluate(()=>s.pen==='dip'&&s.dipClicks===3&&$('dip-progress').textContent==='3 / 5'),true);
   // Actual desktop mouse hold and spacebar hold use one repeat timer and stop on release.
   await page.evaluate(()=>{roomMenu(false);near=furniture.find(f=>f.catalogId==='desk-writing-001');interact();});
   const bottle=page.locator('#dip-bottle');
   await bottle.waitFor({state:'visible'});
   await page.evaluate(()=>{s.dipClicks=0;renderDipPen()});
   await bottle.click();
   assert.equal(await page.evaluate(()=>s.dipClicks),1,'short mouse click must count once');
   const mouseBefore=await page.evaluate(()=>s.total);
   await bottle.hover();await page.mouse.down();
   await page.waitForFunction(n=>s.total>n,mouseBefore);
   await page.mouse.up();
   const mouseAfter=await page.evaluate(()=>[s.total,s.dipClicks,inkTotal()]);
   await page.waitForTimeout(450);
   assert.deepEqual(await page.evaluate(()=>[s.total,s.dipClicks,inkTotal()]),mouseAfter,'mouse release must stop repeating');
   const spaceBefore=await page.evaluate(()=>s.total);
   await page.keyboard.down('Space');
   await page.waitForFunction(n=>s.total>n,spaceBefore);
   await page.keyboard.up('Space');
   const spaceAfter=await page.evaluate(()=>[s.total,s.dipClicks,inkTotal()]);
   await page.waitForTimeout(450);
   assert.deepEqual(await page.evaluate(()=>[s.total,s.dipClicks,inkTotal()]),spaceAfter,'space release must stop repeating');
   await page.keyboard.down('Space');
   await page.evaluate(()=>switchPen('ballpoint'));
   const switched=await page.evaluate(()=>[s.total,s.dipClicks,inkTotal()]);
   await page.waitForTimeout(450);
   await page.keyboard.up('Space');
   assert.deepEqual(await page.evaluate(()=>[s.total,s.dipClicks,inkTotal()]),switched,'pen switch must stop repeating');
   assert.equal(await page.evaluate(()=>$('dip-area').hidden&&!$('pair-area').hidden&&dipHoldTimer===null),true);
   await page.evaluate(()=>closeDialog());await page.waitForFunction(()=>!active);
   assert.deepEqual(errors,[],'Uncaught browser errors');
   // A real high-DPR mobile viewport must use native backing pixels by default.
   const mobile=await browser.newPage({viewport:{width:390,height:780},deviceScaleFactor:3,isMobile:true,hasTouch:true});
   const mobileErrors=[];mobile.on('pageerror',e=>mobileErrors.push(e.message));
   await mobile.goto('http://127.0.0.1:8765/index.html',{waitUntil:'load'});
   await mobile.waitForFunction(()=>gameBootstrap.started);
   const checkNative=async()=>{assert.equal(await mobile.evaluate(()=>{draw();return settings.quality==='native'&&canvas.width===Math.round(room.clientWidth*devicePixelRatio)&&canvas.height===Math.round(room.clientHeight*devicePixelRatio)&&devicePixelRatio===3}),true)};
   await checkNative();
   await mobile.evaluate(()=>localStorage.setItem('system-settings-v1',JSON.stringify({quality:'standard',sfx:25})));
   await mobile.reload({waitUntil:'load'});await mobile.waitForFunction(()=>gameBootstrap.started);await checkNative();
   assert.equal(await mobile.evaluate(()=>settings.sfx),25);
   await mobile.evaluate(()=>{settings.quality='standard';saveSettings()});
   await mobile.reload({waitUntil:'load'});await mobile.waitForFunction(()=>gameBootstrap.started);
   assert.equal(await mobile.evaluate(()=>{draw();return settings.quality==='standard'&&canvas.width===Math.round(room.clientWidth*1.5)}),true);
   await mobile.evaluate(()=>{settings.quality='eco';saveSettings()});
   await mobile.reload({waitUntil:'load'});await mobile.waitForFunction(()=>gameBootstrap.started);
   assert.equal(await mobile.evaluate(()=>{draw();return settings.quality==='eco'&&canvas.width===room.clientWidth}),true);
   assert.deepEqual(mobileErrors,[],'Uncaught high-DPR mobile browser errors');
   await mobile.close();

   console.log('OK: browser loaded, signed save migrated, door, shelf, basket, purchase, exit and no page exceptions');
 }finally{if(browser)await browser.close();server.kill()}
})().catch(e=>{console.error(e);process.exitCode=1});
