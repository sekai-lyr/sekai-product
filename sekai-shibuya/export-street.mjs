import fs from 'node:fs';
import {buildStreetDetails} from './street.mjs';
import {latLon,sampleHeight,localPoint} from './geo.mjs';
const terrain=JSON.parse(fs.readFileSync('public/city/terrain.json'));
const height=(x,z)=>{const p=latLon(x,z);return localPoint(p.lat,p.lon,sampleHeight(terrain,p.lat,p.lon)+36.8)[1];};
const street=buildStreetDetails(height);street.root.updateMatrixWorld(true);const meshes=[];
street.root.traverse(o=>{if(!o.isMesh)return;const geometry=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();geometry.applyMatrix4(o.matrixWorld);meshes.push({positions:Array.from(geometry.attributes.position.array),normals:Array.from(geometry.attributes.normal.array),color:o.material.color.toArray()});});
fs.writeFileSync('preview-data/street.json',JSON.stringify(meshes));
