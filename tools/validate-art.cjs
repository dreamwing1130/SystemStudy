/* Validate runtime art declarations without changing source artwork. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..'),manifest=require('../src/data/art-manifest.js'),catalog=require('../src/features/furniture/catalog.js');
const ids=new Set(),used=new Set();
for(const item of catalog.entries){assert.ok(!ids.has(item.id),'duplicate catalog id: '+item.id);ids.add(item.id)}
function file(name){
 assert.ok(typeof name==='string'&&/^assets\/[^\\]+\.(png|webp)$/i.test(name)&&!name.split('/').includes('..'),'invalid asset path '+name);
 const record=manifest.files[name];assert.ok(record,'missing file manifest: '+name);const bytes=fs.readFileSync(path.join(root,name));used.add(name);
 const hash=crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex').slice(0,12);assert.equal(record.revision,hash,'asset revision mismatch: '+name);
 assert.ok(Number.isInteger(record.budgetBytes)&&record.budgetBytes>0);
 if(bytes.length>record.budgetBytes)console.warn('Budget warning:',name,bytes.length,'>',record.budgetBytes);
 let dimensions;
 if(name.endsWith('.png')){assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');assert.equal(bytes.subarray(12,16).toString(),'IHDR');dimensions=[bytes.readUInt32BE(16),bytes.readUInt32BE(20)]}
 else{assert.equal(bytes.subarray(0,4).toString(),'RIFF');assert.equal(bytes.subarray(8,12).toString(),'WEBP');const kind=bytes.subarray(12,16).toString();if(kind==='VP8X')dimensions=[1+bytes.readUIntLE(24,3),1+bytes.readUIntLE(27,3)];else if(kind==='VP8L'){assert.equal(bytes[20],0x2f);const packed=bytes.readUInt32LE(21);dimensions=[1+(packed&0x3fff),1+((packed>>>14)&0x3fff)]}else if(kind==='VP8 '){assert.equal(bytes.subarray(23,26).toString('hex'),'9d012a');dimensions=[bytes.readUInt16LE(26)&0x3fff,bytes.readUInt16LE(28)&0x3fff]}else throw Error('unsupported WebP header: '+name)}
 assert.ok(dimensions.every(n=>n>0),'invalid dimensions '+name);
 if(record.dimensions)assert.deepEqual(dimensions,record.dimensions,'declared dimensions: '+name);
 console.log(name,dimensions.join('x'),bytes.length+' bytes');return dimensions;
}
assert.equal(manifest.pixelsPerTile,128);
for(const [id,f] of Object.entries(manifest.floors)){assert.ok(ids.has(id),'unknown floor '+id);assert.deepEqual(f.tiles,[4,4]);for(const name of new Set([f.path,...f.variants])){const dim=file(name);assert.ok(dim[0]===dim[1],'square floor expected');if(dim[0]!==512)console.warn('Legacy floor resolution; preserve original, convert derivative to 512x512:',name)}}
for(const [id,s] of Object.entries(manifest.sprites)){
 assert.ok(ids.has(id),'unknown furniture '+id);assert.ok(s.fallback==='procedural','explicit fallback required: '+id);
 for(const dir of ['front','right','back','left']){
   const d=s.directions?.[dir];assert.ok(d,'missing direction '+id+'/'+dir);assert.ok(d.layers?.body,'missing body '+id+'/'+dir);
   for(const [key,l] of Object.entries(d.layers)){assert.ok(['shadow','back','interior','body','front','effect'].includes(key),'unsupported layer '+key);const size=file(l.path);assert.ok(Array.isArray(l.anchor)&&l.anchor.length===2&&l.anchor.every(Number.isFinite),'invalid anchor '+id+'/'+dir+'/'+key);assert.ok(l.anchor[0]>=0&&l.anchor[0]<=size[0]&&l.anchor[1]>=0&&l.anchor[1]<=size[1],'anchor outside image');if(l.flipX!==undefined)assert.equal(typeof l.flipX,'boolean')}
 }
 if(s.thumbnail)file(s.thumbnail);
}
for(const name of Object.keys(manifest.files))if(!used.has(name))console.warn('Unreferenced manifest asset:',name);
const revisions=new Map();for(const name of used){const h=manifest.files[name].revision;if(revisions.has(h))console.warn('Duplicate content:',revisions.get(h),name);else revisions.set(h,name)}
console.log('Art manifest passed:',used.size,'files,',Object.keys(manifest.sprites).length,'sprite definitions');
