// Node integration harness: real glTF/Draco/tile traversal, no browser control.
import fs from 'node:fs';
import {createRequire} from 'node:module';
import * as THREE from 'three';
import {TilesRenderer} from '3d-tiles-renderer/three';
import {GLTFExtensionsPlugin} from '3d-tiles-renderer/three/plugins';
import {localFrame} from './geo.mjs';
import {configureCityTiles,CORE_TILES} from './city.mjs';
import {TextureBudgetPlugin} from './texture-budget.mjs';
import assert from 'node:assert/strict';
const baseline=process.argv.includes('--baseline'),mobile=process.argv.includes('--mobile');
const require=createRequire(import.meta.url);
fs.copyFileSync('public/draco/draco_wasm_wrapper.js','debug-draco.cjs');
const draco=await require('./debug-draco.cjs')({wasmBinary:fs.readFileSync('public/draco/draco_decoder.wasm')});
export class NodeDraco{
 preload(){return this;}
 decodeDracoFile(buffer,onLoad,attributeIDs,attributeTypes,space,onError){
  try{const decoder=new draco.Decoder(),mesh=new draco.Mesh(),bytes=new Int8Array(buffer),status=decoder.DecodeArrayToMesh(bytes,bytes.byteLength,mesh);if(!status.ok())throw new Error(status.error_msg());const g=new THREE.BufferGeometry();
   for(const name in attributeIDs){const attribute=decoder.GetAttributeByUniqueId(mesh,attributeIDs[name]),Type=globalThis[attributeTypes[name]],size=attribute.num_components(),count=mesh.num_points()*size;const types={Float32Array:draco.DT_FLOAT32,Uint8Array:draco.DT_UINT8,Uint16Array:draco.DT_UINT16,Uint32Array:draco.DT_UINT32,Int8Array:draco.DT_INT8,Int16Array:draco.DT_INT16,Int32Array:draco.DT_INT32};const ptr=draco._malloc(count*Type.BYTES_PER_ELEMENT);decoder.GetAttributeDataArrayForAllPoints(mesh,attribute,types[Type.name],count*Type.BYTES_PER_ELEMENT,ptr);const array=new Type(draco.HEAPF32.buffer,ptr,count).slice();draco._free(ptr);g.setAttribute(name,new THREE.BufferAttribute(array,size));}
   const count=mesh.num_faces()*3,ptr=draco._malloc(count*4);decoder.GetTrianglesUInt32Array(mesh,count*4,ptr);g.setIndex(new THREE.BufferAttribute(new Uint32Array(draco.HEAPF32.buffer,ptr,count).slice(),1));draco._free(ptr);draco.destroy(mesh);draco.destroy(decoder);onLoad(g);return Promise.resolve(g);
  }catch(error){onError(error);return Promise.reject(error);}
 }
}
globalThis.window={location:{href:'http://unit.test/'}};globalThis.self=globalThis;globalThis.requestAnimationFrame=fn=>setTimeout(()=>fn(performance.now()),8);globalThis.cancelAnimationFrame=clearTimeout;
globalThis.ProgressEvent=class{constructor(type,args){this.type=type;Object.assign(this,args);}};
globalThis.ImageBitmap=class{constructor(width,height){this.width=width;this.height=height;}close(){this.closed=true;}};
globalThis.createImageBitmap=async(input,options={})=>{let width=input.width,height=input.height;if(input instanceof Blob){const bytes=Buffer.from(await input.arrayBuffer());const type=bytes.toString('ascii',12,16);if(type==='VP8X'){width=1+bytes.readUIntLE(24,3);height=1+bytes.readUIntLE(27,3);}else if(type==='VP8 '){width=bytes.readUInt16LE(26)&16383;height=bytes.readUInt16LE(28)&16383;}else if(type==='VP8L'){const value=bytes.readUInt32LE(21);width=1+(value&16383);height=1+((value>>>14)&16383);}else throw new Error('Unexpected image '+type);}return new ImageBitmap(options.resizeWidth??width,options.resizeHeight??height);};
const realFetch=globalThis.fetch;
globalThis.fetch=async(input,options)=>{const url=typeof input==='string'?input:input.url??String(input);if(url.startsWith('http://unit.test/sekai/')){const file='public/'+new URL(url).pathname.slice('/sekai/'.length);if(!fs.existsSync(file))return new Response('',{status:404});return new Response(fs.readFileSync(file));}return realFetch(input,options);};
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(50,1600/1000,.12,10000);camera.position.set(0,170,280);camera.lookAt(0,10,0);camera.updateMatrixWorld(true);
const tiles=new TilesRenderer('http://unit.test/sekai/city/buildings/tileset.json');tiles.registerPlugin(new GLTFExtensionsPlugin({dracoLoader:new NodeDraco(),metadata:false,autoDispose:false,plugins:baseline?[]:[()=>new TextureBudgetPlugin(mobile?1024:2048)]}));tiles.setCamera(camera);tiles.setResolution(camera,1600,1000);if(baseline){tiles.errorTarget=6;tiles.lruCache.maxBytesSize=240*1024*1024;tiles.lruCache.minBytesSize=180*1024*1024;}else configureCityTiles(tiles,mobile);tiles.group.matrixAutoUpdate=false;tiles.group.matrix.fromArray(localFrame());tiles.group.matrixWorldNeedsUpdate=true;scene.add(tiles.group);
let loaded=0,errors=0;tiles.addEventListener('load-model',({scene:model,tile})=>{loaded++;if(loaded<5){console.log('loaded',tile.content.uri,new THREE.Box3().setFromObject(model).min.toArray());}});tiles.addEventListener('load-error',e=>{errors++;console.log('load-error',e.error?.message??e);});
for(let i=0;i<240;i++){if(i===140){camera.position.set(7,2,48);camera.lookAt(0,1,30);}scene.updateMatrixWorld(true);camera.updateMatrixWorld();tiles.update();await new Promise(resolve=>setTimeout(resolve,20));if(i%50===0)console.log('tick',i,'loaded',loaded,'visible',tiles.visibleTiles.size,'cached',tiles.lruCache.itemList.length,'camECEF',tiles.cameraInfo[0]?.position.toArray());}
scene.updateMatrixWorld(true);let meshes=0;const boxes=[];tiles.group.traverse(o=>{if(o.isMesh){meshes++;o.geometry.computeBoundingBox();const b=new THREE.Box3().setFromObject(o,true);boxes.push({min:b.min.toArray(),max:b.max.toArray(),quaternion:o.parent.quaternion.toArray(),uri:o.userData.tile?.content?.uri});}});console.log(JSON.stringify({loaded,errors,visible:tiles.visibleTiles.size,meshes,boxes:boxes.slice(0,8)}));
const visibleURIs=[...tiles.visibleTiles].map(tile=>tile.content.uri),coreVisible=[...CORE_TILES].every(uri=>visibleURIs.includes(uri)),report={mode:baseline?'baseline':mobile?'mobile':'desktop',loaded,errors,visible:tiles.visibleTiles.size,coreVisible,cacheBytes:tiles.lruCache.cachedBytes,visibleURIs,boxes};fs.writeFileSync(`loader-${report.mode}-result.json`,JSON.stringify(report,null,2));if(!baseline){assert.equal(errors,0);assert(coreVisible,'Both detailed crossing blocks must remain visible after entering walking view');assert(tiles.visibleTiles.size>=6);assert(boxes.every(b=>b.min[1]>-100&&b.max[1]<400),'No malformed coarse city geometry');}console.log('RESULT',JSON.stringify({mode:report.mode,loaded,visible:report.visible,coreVisible,cacheMiB:Math.round(report.cacheBytes/1048576)}));process.exit(0);
