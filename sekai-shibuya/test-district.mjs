import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {PLACES,SPAWN,GATES,walkAllowed,withinDistrict,nearestPlace,clampOverview} from './district-layout.mjs';
import {buildDistrictWorld} from './district-world.mjs';
assert.equal(PLACES.length,4);assert(PLACES.every(p=>p.url));assert.equal(new Set(PLACES.map(p=>p.model)).size,4);
assert(walkAllowed(SPAWN.x,SPAWN.z));assert(!walkAllowed(0,-23));assert(!walkAllowed(0,23));assert(!walkAllowed(-19,0));assert(!walkAllowed(19,0));assert(!walkAllowed(13,10));assert(!walkAllowed(5.5,0));
for(const gate of GATES){assert(!walkAllowed(gate.x,gate.z));assert(withinDistrict(gate.x*.95,gate.z*.95));}
assert.deepEqual(clampOverview(500,-500),{x:12,z:-16});
// A 50 cm flood fill proves every actual NPC can be reached within the open district.
const queue=[[SPAWN.x,SPAWN.z]],seen=new Set([`${SPAWN.x},${SPAWN.z}`]);for(let i=0;i<queue.length;i++){const [x,z]=queue[i];for(const [dx,dz] of [[.5,0],[-.5,0],[0,.5],[0,-.5]]){const xx=x+dx,zz=z+dz,key=`${xx},${zz}`;if(!seen.has(key)&&walkAllowed(xx,zz)){seen.add(key);queue.push([xx,zz]);}}}
for(const p of PLACES){assert(queue.some(([x,z])=>Math.hypot(x-p.x,z-p.z)<.6),p.id+' must be reachable');assert(Math.hypot(p.x-SPAWN.x,p.z-SPAWN.z)<30);assert.equal(nearestPlace(p).place.id,p.id);}
const world=buildDistrictWorld();let count=0;world.traverse(o=>{if(o.isMesh){count++;assert([...o.geometry.attributes.position.array].every(Number.isFinite));}});assert(count<130);
let bytes=0;for(const p of PLACES){const path=`public/district/models/${p.model}.glb`,b=fs.readFileSync(path);bytes+=b.length;assert.equal(b.toString('ascii',0,4),'glTF');assert.equal(b.readUInt32LE(8),b.length);const size=b.readUInt32LE(12),g=JSON.parse(b.toString('utf8',20,20+size)),a=g.accessors.filter(a=>a.type==='VEC3'&&a.min&&a.max);assert(a.every(a=>a.min[0]>-10&&a.max[0]<10&&a.max[1]<14));}
assert(bytes<8*1024*1024);const app=fs.readFileSync('app.mjs','utf8'),bundle=fs.readFileSync('public/shibuya-app.js','utf8');assert(!app.includes('/sekai/city/'));assert(!bundle.includes('/sekai/city/'));assert(app.includes('walkAllowed(saved.x,saved.z)'));assert.equal((app.match(/location\.assign/g)||[]).length,1);assert(app.includes('boundaryUntil=now+1800'));
console.log(`PASS: 4 distinct project buildings (${(bytes/1048576).toFixed(2)} MiB), all NPCs reachable, all four expansion gates block passage, old outside return positions rejected, no large-city requests, ${count} static world draws.`);
