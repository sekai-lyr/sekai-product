import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {ORIGIN,ecef,localPoint,localFrame,sampleHeight,PLACES,nearestPlace} from './geo.mjs';
import {createCity,colorRoadModel} from './city.mjs';
import {buildStreetDetails} from './street.mjs';
import {TextureBudgetPlugin} from './texture-budget.mjs';
const terrain=JSON.parse(fs.readFileSync('public/city/terrain.json','utf8'));
assert(Math.abs(sampleHeight(terrain,ORIGIN.lat,ORIGIN.lon)-15.18)<1);
assert(localPoint(ORIGIN.lat,ORIGIN.lon,ORIGIN.height).every(v=>Math.abs(v)<1e-8));
const transformed=new THREE.Vector3(...ecef(ORIGIN.lat,ORIGIN.lon,ORIGIN.height)).applyMatrix4(new THREE.Matrix4().fromArray(localFrame()));assert(transformed.length()<1e-8);
const east=localPoint(ORIGIN.lat,ORIGIN.lon+.001);assert(east[0]>89&&east[0]<92);const north=localPoint(ORIGIN.lat+.001,ORIGIN.lon);assert(north[2]<-110&&north[2]>-112);
assert.equal(PLACES.filter(p=>p.url).length,4);assert.equal(PLACES.length,8);assert.equal(nearestPlace(PLACES[2]).place.id,'nexus');
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(50,1,.1,10000),renderer={capabilities:{getMaxAnisotropy:()=>4}};
const city=createCity(scene,camera,renderer,terrain,{mobile:true,onLoad(){},onError(){}});
assert(city.sets[0].lruCache.maxBytesSize<=110*1024*1024);assert(city.sets[0].errorTarget>6);
// Substitute a fixed building for streamed geometry to check wall and camera constraints.
city.sets[0].group.matrix.identity();city.sets[0].group.raycast=THREE.Object3D.prototype.raycast;
const building=new THREE.Mesh(new THREE.BoxGeometry(2,4,2),new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));building.position.y=2;city.sets[0].group.add(building);scene.updateMatrixWorld(true);
assert(city.blocked({x:-3,y:0,z:0},{x:0,y:0,z:0}));assert(!city.blocked({x:-3,y:0,z:0},{x:-2.9,y:0,z:0}));assert(!city.blocked({x:-3,y:5,z:0},{x:0,y:5,z:0}));
const limited=city.cameraLimit(new THREE.Vector3(-3,1,0),new THREE.Vector3(3,1,0));assert(limited.x<-1&&limited.x>-2);
const roadGroup=new THREE.Group(),geometry=new THREE.PlaneGeometry(3,3);geometry.setAttribute('_batchid',new THREE.Float32BufferAttribute([0,1,0,1],1));const road=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial());roadGroup.add(road);roadGroup.batchTable={getDataFromId:id=>({'tran:function':id?'歩道部':'車道部'})};colorRoadModel(roadGroup);const colors=road.geometry.attributes.color;assert(colors.getX(0)<colors.getX(1));
const details=buildStreetDetails(()=>2);details.updateGround(()=>3);assert(details.root.children.length>100);details.root.traverse(o=>{if(o.isMesh)assert([...o.geometry.attributes.position.array].every(Number.isFinite));});
const source=fs.readFileSync('app.mjs','utf8'),html=fs.readFileSync('public/index.html','utf8');assert.equal((source.match(/location\.assign/g)||[]).length,1);assert(source.includes("$('dialog-enter').onclick"));assert(source.includes("if(paused()||aerial)return"));assert(source.includes('resume=()=>{raf=requestAnimationFrame(tick);};'));for(const id of ['character-dialog','character-list','view-toggle','staff-dialog','joystick'])assert(html.includes(`id="${id}"`));
const references=[];for(const kind of ['buildings','roads']){const d=JSON.parse(fs.readFileSync(`public/city/${kind}/tileset.json`));const walk=n=>{if(n.content)references.push(`public/city/${kind}/`+(n.content.uri??n.content.url));n.children?.forEach(walk);};walk(d.root);}for(const path of references){const bytes=fs.readFileSync(path);assert.equal(bytes.toString('ascii',0,4),'b3dm');assert.equal(bytes.readUInt32LE(8),bytes.length);}assert(references.length>800);
console.log(`PASS: geographic alignment, terrain, 8 anchors, building collision, camera clipping, road semantics, crossing details, dialog-only navigation, ${references.length} valid tile containers.`);

// Shared atlas sources resize once, preserve aspect ratio, and release the large bitmap.
const priorBitmap=globalThis.createImageBitmap;let resizes=0,closed=0;
globalThis.createImageBitmap=async(image,options)=>{resizes++;return {width:options.resizeWidth,height:options.resizeHeight};};
const atlas=new THREE.Texture({width:4096,height:2048,close(){closed++;}}),shared=atlas.clone(),group=new THREE.Group();
group.add(new THREE.Mesh(new THREE.PlaneGeometry(),new THREE.MeshStandardMaterial({map:atlas,emissiveMap:shared})));
await new TextureBudgetPlugin(1024).afterRoot({scene:group});assert.equal(resizes,1);assert.equal(closed,1);assert.equal(atlas.image.width,1024);assert.equal(atlas.image.height,512);assert.equal(shared.image,atlas.image);globalThis.createImageBitmap=priorBitmap;
console.log('PASS: decoded atlas memory budget, shared texture lifetime and aspect ratio.');
