import * as THREE from 'three';

// Hand-finished street furniture around the real Scramble Crossing footprint.
export function buildStreetDetails(heightAt){
 const root=new THREE.Group(),surfaces=[];root.name='Shibuya crossing details';
 const paint=new THREE.MeshStandardMaterial({color:'#eee9da',roughness:1,side:THREE.DoubleSide}),metal=new THREE.MeshStandardMaterial({color:'#5a6269',roughness:.6,metalness:.65}),black=new THREE.MeshStandardMaterial({color:'#202a2d',roughness:.8});
 function box(size,pos,mat,parent=root){const m=new THREE.Mesh(new THREE.BoxGeometry(...size),mat);m.position.set(...pos);m.castShadow=true;parent.add(m);return m;}
 for(const [a,b,width] of [[[-22,-24],[8,-27],5.5],[[20,-21],[30,10],5.5],[[-24,24],[11,32],5.5],[[-33,16],[-27,-16],5.5],[[9,27],[-21,-17],7]]){
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),n=Math.floor(length/1.5),angle=Math.atan2(dx,dz);
  for(let i=0;i<n;i++){const t=(i+.5)/n,x=a[0]+dx*t,z=a[1]+dz*t;const m=new THREE.Mesh(new THREE.PlaneGeometry(width,.72),paint);m.rotation.set(-Math.PI/2,0,-angle);m.position.set(x,heightAt(x,z)+.035,z);m.receiveShadow=true;root.add(m);surfaces.push(m);}
 }
 for(const [x,z,angle] of [[-34,19,0],[17,35,Math.PI],[-25,-29,0],[24,-23,Math.PI],[-43,8,Math.PI/2],[37,4,-Math.PI/2]]){
  const group=new THREE.Group();group.position.set(x,heightAt(x,z),z);group.rotation.y=angle;root.add(group);surfaces.push(group);
  const pole=new THREE.Mesh(new THREE.CylinderGeometry(.055,.075,4,12),metal);pole.position.y=2;pole.castShadow=true;group.add(pole);
  box([1.7,.07,.07],[.8,3.65,0],metal,group);box([.95,.3,.27],[1.3,3.6,.02],black,group);
  for(let i=0;i<3;i++){const color=i===0?'#52ad8e':i===1?'#665c3c':'#6e3b3c';const m=new THREE.Mesh(new THREE.CylinderGeometry(.105,.105,.03,16),new THREE.MeshStandardMaterial({color,emissive:i===0?color:'#000000',emissiveIntensity:.7}));m.rotation.x=Math.PI/2;m.position.set(.99+i*.31,3.6,.172);group.add(m);}
  box([.28,.44,.2],[0,2.45,.07],black,group);box([.17,.2,.01],[0,2.5,.18],new THREE.MeshStandardMaterial({color:'#d95653',emissive:'#b42b2b',emissiveIntensity:.5}),group);
 }
 return {root,updateGround(fn){for(const m of surfaces)m.position.y=fn(m.position.x,m.position.z)+(m.isGroup?0:.035);}};
}
