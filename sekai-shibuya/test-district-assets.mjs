// Test the real glTF parser without connecting to or controlling a browser.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {PLACES} from './district-layout.mjs';
globalThis.self=globalThis;globalThis.ProgressEvent=class{constructor(type,options){this.type=type;Object.assign(this,options);}};
globalThis.createImageBitmap=async(blob)=>{const b=Buffer.from(await blob.arrayBuffer()),type=b.toString('ascii',12,16);let width,height;if(type==='VP8X'){width=1+b.readUIntLE(24,3);height=1+b.readUIntLE(27,3);}else if(type==='VP8 '){width=b.readUInt16LE(26)&16383;height=b.readUInt16LE(28)&16383;}else if(type==='VP8L'){const v=b.readUInt32LE(21);width=1+(v&16383);height=1+((v>>>14)&16383);}else throw new Error('Unexpected texture format');return {width,height,close(){}};};
const loader=new GLTFLoader();let total=0;
for(const p of PLACES){const b=fs.readFileSync(`public/district/models/${p.model}.glb`),result=await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');const box=new THREE.Box3().setFromObject(result.scene);assert(Math.abs(box.min.y)<.001);assert(Math.abs(box.max.y-p.height)<.03);result.scene.traverse(o=>{if(o.isMesh){total++;assert([...o.geometry.attributes.position.array].every(Number.isFinite));if(o.material.map){assert(o.material.map.image.width<=2048);assert(o.material.map.image.height<=2048);}const uv=o.geometry.attributes.uv;if(uv)assert([...uv.array].every(x=>x>=-.001&&x<=1.001));}});}
console.log(`PASS: all four actual GLB files parse with Three.js, correct human-scale dimensions, valid UVs, finite geometry and bounded texture dimensions (${total} mesh primitives).`);
