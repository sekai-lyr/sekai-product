import * as THREE from 'three';
import {TilesRenderer} from '3d-tiles-renderer/three';
import {GLTFExtensionsPlugin} from '3d-tiles-renderer/three/plugins';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {localFrame,localPoint,latLon,sampleHeight} from './geo.mjs';
import {TextureBudgetPlugin} from './texture-budget.mjs';

export const CORE_TILES=new Set(['data/data503.b3dm','data/data518.b3dm']);
export function configureCityTiles(tiles,mobile){
 tiles.loadAncestors=false;tiles.loadSiblings=false;tiles.errorTarget=mobile?12:6;
 tiles.lruCache.maxSize=mobile?160:300;tiles.lruCache.minSize=mobile?100:220;tiles.lruCache.maxBytesSize=(mobile?100:240)*1024*1024;tiles.lruCache.minBytesSize=(mobile?70:180)*1024*1024;tiles.downloadQueue.maxJobsPerOrigin=mobile?3:5;tiles.parseQueue.maxJobs=1;
}

export function colorRoadModel(model){
 const table=model.batchTable;
 model.traverse(object=>{if(!object.isMesh)return;const geometry=object.geometry,batch=geometry.getAttribute('_batchid')??geometry.getAttribute('_BATCHID'),position=geometry.attributes.position,colors=new Float32Array(position.count*3),palette=new Map();
  for(let i=0;i<position.count;i++){const id=batch?batch.getX(i):0;if(!palette.has(id)){const info=table?.getDataFromId(id),pedestrian=info?.['tran:function']==='歩道部';palette.set(id,new THREE.Color(pedestrian?'#9c9a90':'#50545b'));}const c=palette.get(id);colors.set([c.r,c.g,c.b],i*3);}
  geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));const previous=Array.isArray(object.material)?object.material:[object.material];object.material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide});for(const mat of previous)mat.dispose();
 });
}

export function createCity(scene,camera,renderer,terrain,{mobile,onLoad,onError}){
 const frame=new THREE.Matrix4().fromArray(localFrame()),sets=[],ground=[],pendingRoads=new Set(),coreLoaded=new Set(),loader=new THREE.TextureLoader(),ray=new THREE.Raycaster(),down=new THREE.Vector3(0,-1,0);
 for(const name of ['buildings','roads']){
  const tiles=new TilesRenderer('/sekai/city/'+name+'/tileset.json');
  const draco=new DRACOLoader();draco.setDecoderPath('/sekai/draco/');draco.setWorkerLimit(mobile?1:2);
  tiles.registerPlugin(new GLTFExtensionsPlugin({dracoLoader:draco,metadata:false,autoDispose:false,plugins:[()=>new TextureBudgetPlugin(mobile?1024:2048)]}));
  tiles.setCamera(camera);configureCityTiles(tiles,mobile);
  tiles.group.matrixAutoUpdate=false;tiles.group.matrix.copy(frame);tiles.group.matrixWorldNeedsUpdate=true;
  tiles.addEventListener('load-model',({scene:model,tile})=>{if(name==='roads'){colorRoadModel(model);pendingRoads.add(model);}if(name==='buildings'&&CORE_TILES.has(tile.content.uri))coreLoaded.add(tile.content.uri);model.traverse(o=>{if(o.isMesh){o.castShadow=name==='buildings';o.receiveShadow=true;if(o.material){for(const m of Array.isArray(o.material)?o.material:[o.material]){m.side=THREE.DoubleSide;if(m.map)m.map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());}}}});onLoad(name,{coreReady:coreLoaded.size===CORE_TILES.size});});
  tiles.addEventListener('dispose-model',({scene:model})=>pendingRoads.delete(model));
  tiles.addEventListener('load-error',event=>onError(event));scene.add(tiles.group);sets.push(tiles);
 }
 function floorHeight(x,z){const ll=latLon(x,z),h=sampleHeight(terrain,ll.lat,ll.lon)+terrain.geoid;return localPoint(ll.lat,ll.lon,h)[1];}
 for(const tile of terrain.imagery){
  const segments=tile.z===18?12:8,positions=[],uv=[],indices=[];
  for(let j=0;j<=segments;j++)for(let i=0;i<=segments;i++){const lat=tile.north+(tile.south-tile.north)*j/segments,lon=tile.west+(tile.east-tile.west)*i/segments,h=sampleHeight(terrain,lat,lon)+terrain.geoid-(tile.z===18?.07:.1);positions.push(...localPoint(lat,lon,h));uv.push(i/segments,1-j/segments);}
  for(let j=0;j<segments;j++)for(let i=0;i<segments;i++){const a=j*(segments+1)+i,b=a+segments+1;indices.push(a,a+1,b,b,a+1,b+1);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
  const m=new THREE.MeshBasicMaterial({color:'#667061',polygonOffset:true,polygonOffsetFactor:tile.z===18?-2:0,side:THREE.DoubleSide});const mesh=new THREE.Mesh(g,m);scene.add(mesh);ground.push({mesh,tile,loading:false,lastVisible:0});
 }
 let now=0,lastGround=0;
 return {sets,floorHeight,update(time){
  now=time;camera.updateMatrixWorld();for(const tiles of sets){tiles.group.updateMatrixWorld(true);tiles.setResolutionFromRenderer(camera,renderer);tiles.update();}
  // The DEM and survey roads differ slightly in height. Keep the authored road
  // surfaces above the imagery terrain so the two datasets do not intersect.
  for(const model of pendingRoads){if(!model.parent)continue;model.updateWorldMatrix(true,true);model.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position,inverse=o.matrixWorld.clone().invert(),point=new THREE.Vector3();for(let i=0;i<p.count;i++){point.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);point.y=Math.max(point.y,floorHeight(point.x,point.z)+.025);point.applyMatrix4(inverse);p.setXYZ(i,point.x,point.y,point.z);}p.needsUpdate=true;o.geometry.computeVertexNormals();o.geometry.computeBoundingBox();o.geometry.computeBoundingSphere();});pendingRoads.delete(model);}
  if(now-lastGround>400){lastGround=now;const radius=Math.max(650,camera.position.y*4);for(const record of ground){const {mesh,tile}=record,visible=mesh.geometry.boundingSphere.center.distanceTo(camera.position)<radius+(tile.z===18?100:400);mesh.visible=visible;if(visible){record.lastVisible=now;if(!record.loading&&!mesh.material.map){record.loading=true;loader.load(`/sekai/city/ground/${tile.z}/${tile.x}/${tile.y}.jpg`,texture=>{texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;mesh.material.map=texture;mesh.material.color.set('#ffffff');mesh.material.needsUpdate=true;record.loading=false;},undefined,()=>{record.loading=false;});}}else if(mesh.material.map&&now-record.lastVisible>20000){mesh.material.map.dispose();mesh.material.map=null;mesh.material.needsUpdate=true;}}}
 },groundAt(x,z){const base=floorHeight(x,z);ray.set(new THREE.Vector3(x,base+5,z),down);ray.far=10;ray.firstHitOnly=true;const hits=ray.intersectObject(sets[1].group,true);return hits.length&&Math.abs(hits[0].point.y-base)<4?hits[0].point.y:base;},blocked(from,to){
  const d=new THREE.Vector3(to.x-from.x,0,to.z-from.z),length=d.length();if(!length)return false;d.divideScalar(length);ray.far=length+.27;ray.firstHitOnly=true;
  for(const height of [.55,1.2]){ray.set(new THREE.Vector3(from.x,from.y+height,from.z),d);if(ray.intersectObject(sets[0].group,true).length)return true;}return false;
 },cameraLimit(target,desired){const delta=desired.clone().sub(target),length=delta.length();ray.set(target,delta.normalize());ray.far=length;ray.firstHitOnly=true;const hits=ray.intersectObject(sets[0].group,true);return hits.length?target.clone().addScaledVector(delta,Math.max(.8,hits[0].distance-.4)):desired;},stats(){return {visible:sets[0].visibleTiles.size,cached:sets[0].lruCache.itemList.length};}};
}
