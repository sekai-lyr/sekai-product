import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('../src/main/resources/static/js/local-library-covers.js',import.meta.url),'utf8');

async function scenario({refs={},global={},pictures=[],metadata=null,mobile=false}){
 let reveal;
 const stored=new Map([['user:1:playlist:2:song:3',refs],['user:1:song:3',global]]);
 const root={name:'album',queryPermission:async()=> 'granted',async *entries(){for(const file of pictures)yield [file.name,{queryPermission:async()=> 'granted',getFile:async()=>file}];}};
 stored.set('user:1:directories',[root]);
 const image={src:'placeholder',dataset:{fallback:'1'}};
 const button={dataset:{playlistId:'2',id:'3',cover:'/images/login-music-room.png'},querySelector:()=>image,closest:()=>null,dispatchEvent:()=>{}};
 let parses=0;
 const context={Blob,File,console,CustomEvent:class {},URL:{createObjectURL:()=> 'blob:cover',revokeObjectURL:()=>{}},
  document:{querySelectorAll:selector=>selector==='[data-selection-track][data-id]'?[button]:[],querySelector:()=>button},
  window:{addEventListener:()=>{},sekaiParseLocalMetadata:async()=>{parses++;return {common:{picture:metadata?[metadata]:[]}};}},
  fetch:async()=>({ok:true,json:async()=>({user:{id:1}})}),
  indexedDB:{open(){const request={result:{transaction:()=>({objectStore:()=>({get(key){const q={result:stored.get(key)};queueMicrotask(()=>q.onsuccess());return q;}})})}};queueMicrotask(()=>request.onsuccess());return request;}}};
 if(mobile){const Observer=class{constructor(callback){reveal=callback;}observe(){}unobserve(){}disconnect(){}};context.IntersectionObserver=Observer;context.window.IntersectionObserver=Observer;context.window.SekaiMobile={enabled:true,thumbnail:async file=>file};}
 vm.runInNewContext(source,context);
 for(let i=0;i<12;i++)await new Promise(resolve=>setImmediate(resolve));
 return {image,button,parses,reveal:async()=>{reveal([{target:button,isIntersecting:true}]);for(let i=0;i<12;i++)await new Promise(resolve=>setImmediate(resolve));}};
}
const audio={name:'Artist - Song.flac',queryPermission:async()=> 'granted',getFile:async()=>new File(['audio'],'Artist - Song.flac')};
test('audio sidecar PNG takes precedence over parsing large FLAC metadata',async()=>{
 const result=await scenario({refs:{audio},pictures:[new File(['png'],'artist - song.PNG')]});
 assert.equal(result.image.src,'blob:cover');assert.equal(result.parses,0);assert.equal(result.button.dataset.coverState,'ready');
});
test('expired cover handle falls back to same-name PNG',async()=>{
 const result=await scenario({refs:{audio,cover:{queryPermission:async()=> 'granted',getFile:async()=>{throw Error('moved');}}},pictures:[new File(['png'],'Artist - Song.png')]});
 assert.equal(result.image.src,'blob:cover');
});
test('global audio binding is used when playlist binding is absent',async()=>{
 const result=await scenario({global:{audio},pictures:[new File(['png'],'Artist - Song.png')]});
 assert.equal(result.image.src,'blob:cover');
});
test('file input cover Blob works without persistent file handles',async()=>{
 const result=await scenario({refs:{coverBlob:new Blob(['png'])}});
 assert.equal(result.image.src,'blob:cover');assert.equal(result.parses,0);
});
test('unavailable files retain placeholder and mark unavailable without crashing',async()=>{
 const result=await scenario({refs:{audio:{...audio,queryPermission:async()=> 'denied'}}});
 assert.equal(result.image.src,'placeholder');assert.equal(result.button.dataset.coverState,'unavailable');
});
const playerSource=await readFile(new URL('../src/main/resources/static/js/local-player.js',import.meta.url),'utf8');
test('existing-playlist confirmation stores file-input cover without requiring a handle',()=>{
 const start=playerSource.indexOf('Object.assign(track,{file,handle:handles.get(file),videoFile,videoHandle:');
 const end=playerSource.indexOf("report('通知服务器')",start);
 assert.ok(start>0 && end>start);
 const file=new File(['audio'],'Artist - Song.flac');const picture=new File(['png'],'Artist - Song.png');
 const track={};
 vm.runInNewContext(playerSource.slice(start,end),{
  track,file,videoFile:null,handles:new WeakMap(),coverFiles:new Map([['Artist - Song',picture]]),
  lyricHandles:new Map(),sidecars:new Map(),stem:f=>f.name.replace(/\.[^.]+$/,'')
 });
 assert.equal(track.coverBlob,picture);
});

test('mobile cover is read only after entering the viewport',async()=>{
 const result=await scenario({mobile:true,refs:{coverBlob:new Blob(['png'])}});
 assert.equal(result.image.src,'placeholder');
 await result.reveal();assert.equal(result.image.src,'blob:cover');
});
