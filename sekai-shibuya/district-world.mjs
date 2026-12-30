import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {PLACES,GATES} from './district-layout.mjs';

export function buildDistrictWorld(makeSign){
 const root=new THREE.Group();root.name='Sekai compact district';const materials=new Map();
 function mat(color,extra={}){const key=JSON.stringify([color,extra]);if(!materials.has(key))materials.set(key,new THREE.MeshStandardMaterial({color,roughness:.85,...extra}));return materials.get(key);}
 function mesh(g,m,at,parent=root){const o=new THREE.Mesh(g,m);o.position.set(...at);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
 const box=(size,at,color,parent=root,extra={})=>mesh(new THREE.BoxGeometry(...size),mat(color,extra),at,parent);
 const cylinder=(radius,height,at,color,parent=root)=>mesh(new THREE.CylinderGeometry(radius,radius,height,12),mat(color),at,parent);
 function sign(text,sub,width,height,at,parent,color='#f2ebd9',ink='#283f46'){const m=new THREE.MeshStandardMaterial({color,roughness:1,side:THREE.DoubleSide});m.userData.sign={text,sub,width,height,color,ink};if(makeSign)m.map=makeSign(m.userData.sign);return mesh(new THREE.PlaneGeometry(width,height),m,at,parent);}
 function curve(points,radius,color,parent=root){return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),18,radius,6,false),mat(color),[0,0,0],parent);}
 function planter(at,size=[1,.5,.6],parent=root){box(size,[at[0],at[1]+size[1]/2,at[2]],'#7b827b',parent);box([size[0]-.1,.06,size[2]-.1],[at[0],at[1]+size[1]-.02,at[2]],'#4c5141',parent);for(let i=0;i<5;i++){const x=at[0]+(i-2)*size[0]/5;const m=mesh(new THREE.SphereGeometry(.2,8,6),mat(i%2?'#63785c':'#7b8b64'),[x,at[1]+size[1]+.1,at[2]],parent);m.scale.y=.7;}}
 function bench(x,z,rotation){const g=new THREE.Group();g.position.set(x,.12,z);g.rotation.y=rotation;root.add(g);for(const side of [-1,1]){box([.08,.5,.5],[side*.7,.25,0],'#39494b',g);box([.08,.55,.07],[side*.7,.65,-.2],'#39494b',g);}for(let i=0;i<4;i++)box([1.8,.06,.1],[0,.52,-.17+i*.115],'#a48665',g);for(let i=0;i<3;i++)box([1.8,.085,.055],[0,.74+i*.1,-.2],'#a48665',g);}
 // A compact asphalt lane, tiled pavements and a small central crossing.
 box([57,.35,57],[0,-.24,0],'#bec9ba');box([17.6,.14,44],[0,-.01,0],'#969e9b');box([36,.13,6],[0,-.005,0],'#929b98');box([5.6,.09,44],[0,.035,0],'#47545c');
 for(const side of [-1,1]){box([.12,.15,44],[side*2.85,.07,0],'#c8cfca');box([.11,.018,43.4],[side*2.6,.09,0],'#e2ddc5');for(let z=-21.5;z<22;z+=.65){box([5.65,.012,.018],[side*5.9,.067,z],'#7a8584');box([.33,.018,.58],[side*3.45,.082,z],'#cfb957');}for(let x=3.2;x<8.8;x+=.66)box([.018,.012,43.8],[side*x,.067,0],'#7a8584');}
 for(let z=-20;z<22;z+=5)if(Math.abs(z)>5)box([.07,.008,2.1],[0,.087,z],'#dfd9bb');
 for(const z of [-2.5,2.5])for(let i=0;i<7;i++)box([.48,.01,1.35],[-2.25+i*.75,.092,z],'#e6e4d4');
 for(const side of [-1,1])for(const z of [-18,18])planter([side*6.5,.07,z],[2.3,.48,.85]);
 bench(-5.5,0,Math.PI/2);bench(5.5,0,-Math.PI/2);
 // Utility poles, warm shop lights, drains and individually dressed storefronts.
 for(const side of [-1,1])for(const z of [-18,18]){cylinder(.065,5.6,[side*8.4,2.87,z],'#6c777b');curve([[side*8.4,5.5,z],[side*8.1,5.8,z],[side*7.4,5.8,z]],.045,'#6c777b');box([.42,.09,.28],[side*7.4,5.77,z],'#f1e2b5',root,{emissive:'#e8d4a0',emissiveIntensity:.4});}
 for(const side of [-1,1])curve([[side*8.4,5.6,-18],[side*8.4,5.2,0],[side*8.4,5.6,18]],.012,'#414d55');
 for(const p of PLACES){
  const g=new THREE.Group();g.position.set(p.buildingX,0,p.z);g.rotation.y=p.rotation;g.name='Project entrance '+p.id;root.add(g);const front=p.depth/2+.07;
  // Ground-floor fit-out is designed for the project rather than copied across shops.
  box([6.3,.08,2.2],[0,.06,front+.45],'#b9bcb0',g);box([6.3,3,.12],[0,1.64,front],p.id==='fortune'?'#665b4e':'#425b63',g);box([5.8,2.4,.07],[0,1.45,front+.09],'#789398',g,{metalness:.4,roughness:.22});
  for(const x of [-2.95,-.72,.72,2.95])box([.07,2.55,.15],[x,1.52,front+.16],'#d2d4c7',g);
  box([1.3,2.4,.04],[0,1.48,front+.18],'#6e8b8e',g,{metalness:.35,roughness:.2});for(const x of [-.55,.55])box([.025,.45,.04],[x,1.4,front+.23],'#ddd4b8',g);
  box([6.5,.62,.28],[0,3.16,front+.1],p.color,g);sign(p.jp,p.subtitle,6.18,.48,[0,3.17,front+.25],g);
  box([6.55,.12,1.1],[0,2.8,front+.48],p.color,g);box([5.9,.035,.09],[0,2.71,front+.94],'#f7e6ba',g,{emissive:'#eddbac',emissiveIntensity:.5});
  sign(p.name,'与店员交谈进入',1.25,.62,[2,1.28,front+.19],g,'#f5ecd9','#35444e');box([1.8,.016,.65],[0,.19,front+.75],p.color,g);
  if(p.id==='music'){
   for(let i=0;i<9;i++)box([.1,1.9,.06],[-2.65+i*.12,1.3,front+.21],'#a17d59',g);
   for(const x of [-2.1,2.1]){const disc=mesh(new THREE.CylinderGeometry(.38,.38,.025,36),mat('#273037'),[x,1.65,front+.23],g);disc.rotation.x=Math.PI/2;const label=mesh(new THREE.CylinderGeometry(.1,.1,.03,20),mat('#c4b47f'),[x,1.65,front+.25],g);label.rotation.x=Math.PI/2;}
   box([.9,.75,.45],[-2.3,.53,front+1.05],'#a48667',g);sign('VINYL','NEW ARRIVALS',.8,.4,[-2.3,.94,front+1.29],g);
  }else if(p.id==='fortune'){
   for(let i=0;i<5;i++){box([1.17,.54,.04],[-2.38+i*1.19,2.35,front+.93],'#b3a27f',g);sign(i===2?'縁':'', '',.7,.35,[-2.38+i*1.19,2.35,front+.957],g,'#b3a27f','#4a4c40');}
   for(const x of [-2.75,2.75]){const lantern=mesh(new THREE.SphereGeometry(.24,20,14),mat('#e4cc95',{emissive:'#b29354',emissiveIntensity:.2}),[x,2.2,front+.53],g);lantern.scale.y=1.35;for(const yy of [1.89,2.5])cylinder(.14,.05,[x,yy,front+.53],'#514a43',g);}
   box([1.1,.7,.55],[2.3,.5,front+1.05],'#7a624e',g);for(let i=0;i<6;i++)box([.12,.28,.12],[1.9+i*.15,1,front+1.05],'#e7d9b3',g);
  }else if(p.id==='animeai'){
   for(const x of [-2.9,2.9])box([.025,2.3,.03],[x,1.58,front+.25],'#a5d2db',g,{emissive:'#73b8c7',emissiveIntensity:.4});
   box([.72,1.55,.6],[-2.5,.95,front+.85],'#3a5668',g);box([.52,.62,.03],[-2.5,1.2,front+1.165],'#8cb5be',g);sign('ASK','AI',.45,.35,[-2.5,1.22,front+1.185],g,'#95c1ca','#2d4c5b');box([.55,.08,.3],[-2.5,.78,front+1.2],p.color,g);
   sign('アニメ','ANIME AI',.72,1.7,[3.15,3.8,front+.23],g,p.color,'#edf2e5');
  }else{
   for(const x of [-2.5,2.4]){planter([x,.18,front+.85],[.75,.48,.65],g);for(let i=0;i<5;i++){const xx=x+(i-2)*.13;cylinder(.008,.5,[xx,.95,front+.85],'#6a8161',g);for(let petal=0;petal<5;petal++){const a=petal*Math.PI*2/5;mesh(new THREE.SphereGeometry(.055,8,6),mat(i%2?'#dbb0ba':'#e5d8b6'),[xx+Math.cos(a)*.065,1.22+Math.sin(a)*.065,front+.85],g);}}}
   curve([[-.95,.25,front+.25],[-.95,2.15,front+.25],[0,2.65,front+.25],[.95,2.15,front+.25],[.95,.25,front+.25]],.025,'#d3c8b4',g);
  }
  box([.75,.48,.42],[2.6,p.height-.15,-1.5],'#b6bcb5',g);for(let i=0;i<5;i++)box([.63,.02,.02],[2.6,p.height-.3+i*.06,-1.27],'#66787b',g);
  // Refit the small upper facade with actual depth: windows, sills and balconies.
  // The retained source roof/side silhouette keeps each building distinct.
  const upper=p.height-3.65,plaster=p.id==='fortune'?'#c8c2ac':p.id==='music'?'#aebcb5':p.id==='heartlight'?'#d0c3bd':'#a5b2bc';
  box([6.4,upper,.13],[0,3.6+upper/2,front-.02],plaster,g);box([6.65,.15,.3],[0,p.height+.02,front+.04],'#cbd0c7',g);
  const floors=Math.max(1,Math.floor(upper/2.5)),columns=p.id==='animeai'?3:2;
  for(let floor=0;floor<floors;floor++){
   const yy=4.65+floor*2.55;
   for(let col=0;col<columns;col++){
    const xx=(col-(columns-1)/2)*(columns===3?1.9:3.0),width=columns===3?1.25:1.75;
    box([width+.15,1.5,.13],[xx,yy,front+.1],p.id==='fortune'?'#776c57':'#d4d9d0',g);
    box([width,1.34,.035],[xx,yy,front+.18],p.id==='heartlight'?'#8c9c9c':'#627b85',g,{roughness:.28,metalness:.35});
    box([.045,1.35,.05],[xx,yy,front+.22],'#cbd1c8',g);box([width,.035,.05],[xx,yy-.17,front+.22],'#cbd1c8',g);box([width+.25,.09,.28],[xx,yy-.79,front+.15],'#cbd1c8',g);
    if(p.id==='fortune')for(let slat=0;slat<5;slat++)box([.025,1.3,.03],[xx-width/2+.1+slat*(width-.2)/4,yy,front+.23],'#9c8d6f',g);
    else for(let slat=0;slat<4;slat++)box([width-.1,.032,.025],[xx,yy+.42-slat*.12,front+.24],'#a8b8b9',g);
   }
   if(p.id==='heartlight'){
    box([5.5,.11,.8],[0,yy-.89,front+.36],'#c7c9bd',g);for(let rail=0;rail<15;rail++)box([.025,.65,.025],[-2.6+rail*.37,yy-.54,front+.74],'#7e8d89',g);box([5.3,.035,.035],[0,yy-.2,front+.74],'#7e8d89',g);planter([-1.8,yy-.83,front+.42],[1,.32,.32],g);planter([1.8,yy-.83,front+.42],[1,.32,.32],g);
   }
  }
  if(p.id==='music')for(let slat=0;slat<13;slat++)box([.08,upper,.055],[-3.15+slat*.08,3.6+upper/2,front+.1],'#8c967e',g);
  box([.7,.018,.3],[0,.08,front+2],'#354c54',g);for(let i=0;i<7;i++)box([.025,.02,.28],[-.28+i*.09,.092,front+2],'#96a19d',g);
 }
 // Every end of the playable path has a visible physical boundary.
 for(const gate of GATES){const g=new THREE.Group();g.position.set(gate.x,0,gate.z);g.rotation.y=gate.rotation;root.add(g);for(let x=-gate.width/2;x<=gate.width/2;x+=2){box([1.85,.8,.1],[x+.9,.7,0],'#738584',g);for(const sx of [x,x+1.8])cylinder(.04,1.4,[sx,.7,0],'#435e65',g);box([1.7,.13,.12],[x+.9,1.14,.015],'#c8b471',g);}sign(gate.label,'随项目加入逐步开放',Math.min(4.4,gate.width-.4),.65,[0,1.8,.09],g,'#ede4ce','#415a61');}
 for(const side of [-1,1])for(const z of [-18,18]){planter([side*9.1,.05,z],[.65,.7,5.5]);}
 // Batch static parts by material, retaining readable signs as separate surfaces.
 root.updateMatrixWorld(true);const batches=new Map(),remove=[];root.traverse(o=>{if(!o.isMesh||o.material.userData.sign)return;const key=o.material;if(!batches.has(key))batches.set(key,[]);batches.get(key).push(o.geometry.clone().applyMatrix4(o.matrixWorld));remove.push(o);});for(const o of remove){o.parent.remove(o);o.geometry.dispose();}for(const [material,list] of batches){const m=new THREE.Mesh(mergeGeometries(list),material);m.castShadow=true;m.receiveShadow=true;root.add(m);list.forEach(g=>g.dispose());}
 return root;
}
