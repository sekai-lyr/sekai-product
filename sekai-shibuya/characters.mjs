import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export const CHARACTERS=[{id:'rem',name:'雷姆',color:'#83c9fa'},{id:'ram',name:'拉姆',color:'#f0a6bc'}];
export const characterId=value=>CHARACTERS.some(c=>c.id===value)?value:'rem';
export const clerkCharacter=index=>CHARACTERS[index%CHARACTERS.length];

// Custom surfaces; dimensions are metres, facing +Z. Feet sit at y=.06.
function surface(rows,columns,point){
 const p=[],uv=[],idx=[];
 for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){p.push(...point(i/columns,j/rows));uv.push(i/columns,j/rows);}
 for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){const a=j*(columns+1)+i,b=a+columns+1;idx.push(a,b,a+1,b,b+1,a+1);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}
function loft(rings,segments=40,folds=0){
 rings=[...rings].sort((a,b)=>b[0]-a[0]);
 return surface(rings.length-1,segments,(u,v)=>{const r=rings[Math.round(v*(rings.length-1))],a=u*Math.PI*2,w=1+folds*Math.cos(a*12);return [Math.sin(a)*r[1]*w,r[0],Math.cos(a)*r[2]*w+(r[3]||0)];});
}
export function buildCharacter(id='rem',{stage='full'}={}){
 const root=new THREE.Group(),body=new THREE.Group();root.name=id==='ram'?'Ram':'Rem';root.add(body);
 const colors={skin:'#ffe2d6',black:'#242237',white:'#fcf6ff',shade:'#c5b9df',hair:id==='ram'?'#f0a6bc':'#83c9fa',hairShade:id==='ram'?'#cd739b':'#5395d2',purple:'#ad86c5',eye:id==='ram'?'#c54067':'#398bd3',ink:'#303047'};
 const mats=Object.fromEntries(Object.entries(colors).map(([k,color])=>[k,new THREE.MeshToonMaterial({color,side:THREE.DoubleSide})]));
 function mesh(g,mat,parent=body,pos=[0,0,0]){const m=new THREE.Mesh(g,mats[mat]);m.position.set(...pos);m.castShadow=true;parent.add(m);return m;}
 function oval(mat,pos,size,parent=body){const small=Math.max(...size)<.025;const m=mesh(new THREE.SphereGeometry(1,small?10:18,small?6:12),mat,parent,pos);m.scale.set(...size);return m;}
 const torsoGeometry=loft([[.99,.108,.075],[1.05,.111,.077],[1.13,.123,.082],[1.22,.15,.096],[1.3,.162,.092],[1.36,.145,.075],[1.41,.102,.062]]);
 const positions=torsoGeometry.attributes.position;for(let i=0;i<positions.count;i++){if(positions.getZ(i)<0&&positions.getY(i)>1.22)positions.setY(i,1.22+(positions.getY(i)-1.22)*.12);}torsoGeometry.computeVertexNormals();mesh(torsoGeometry,'black');
 mesh(loft([[1.22,.147,.09],[1.3,.159,.09],[1.34,.151,.078],[1.39,.156,.066],[1.425,.115,.055],[1.46,.043,.041],[1.51,.043,.04]]),'skin');
 const skirt=new THREE.Group();skirt.position.y=1.03;body.add(skirt);
 mesh(loft([[0,.115,.084],[-.06,.151,.107],[-.16,.209,.146],[-.26,.26,.183],[-.32,.282,.2]],56,.025),'black',skirt);
 const legs=[],arms=[];
 for(const s of [-1,1]){
  const leg=new THREE.Group();leg.position.set(s*.084,.93,0);body.add(leg);const knee=new THREE.Group();knee.position.y=-.43;leg.add(knee);
  mesh(loft([[0,.074,.069],[-.09,.071,.067],[-.2,.061,.057],[-.33,.048,.049],[-.43,.042,.043],[-.445,.041,.042]],28),'white',leg);
  mesh(loft([[.016,.042,.043],[-.07,.05,.048],[-.16,.048,.046],[-.25,.034,.035],[-.34,.027,.029],[-.37,.029,.032]],28),'white',knee);
  oval('black',[0,-.395,.035],[.041,.045,.091],knee);legs.push({leg,knee});
  const arm=new THREE.Group();arm.position.set(s*.165,1.375,0);arm.rotation.z=s*.12;body.add(arm);const elbow=new THREE.Group();elbow.position.y=-.255;arm.add(elbow);
  oval('skin',[0,0,0],[.045,.043,.047],arm);
  mesh(loft([[.018,.043,.047],[-.03,.054,.054],[-.09,.048,.048]],24),'skin',arm);
  mesh(loft([[-.07,.057,.055],[-.105,.061,.059],[-.14,.05,.05],[-.2,.044,.042],[-.266,.042,.041]],28),'black',arm);
  mesh(loft([[.012,.043,.042],[-.05,.047,.044],[-.13,.057,.05],[-.205,.075,.061],[-.24,.092,.071]],28),'black',elbow);
  oval('skin',[0,-.277,.006],[.032,.055,.018],elbow);arms.push({arm,elbow});
 }
 const head=new THREE.Group(),eyes=[];head.position.y=1.625;body.add(head);
 mesh(loft([[-.14,.015,.032,.017],[-.126,.052,.06,.013],[-.1,.087,.077,.007],[-.055,.115,.09],[0,.126,.099],[.055,.13,.102],[.1,.115,.094],[.142,.077,.067],[.16,.005,.005]],48),'skin',head);
 function line(points,radius,mat,parent=body){return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),24,radius,5,false),mat,parent);}
 function lock(points,width,mat='hair',parent=head){
  const c=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  return mesh(surface(20,10,(u,t)=>{const p=c.getPoint(t),a=-u*Math.PI*2,w=width*(.55+.7*Math.sin(t*Math.PI))*(1-Math.pow(t,5))+.00015;return [p.x+Math.cos(a)*w,p.y,p.z+Math.sin(a)*.009*(1-t)];}),mat,parent);
 }
 if(stage!=='blockout'){
  for(const s of [-1,1]){
   oval('skin',[s*.122,-.035,-.005],[.019,.035,.016],head);
   const eye=new THREE.Group();eye.position.set(s*.053,-.014,.093);eye.rotation.y=s*.22;head.add(eye);
   eyes.push(eye);
   mesh(surface(8,40,(u,v)=>{const a=u*Math.PI*2;return [Math.cos(a)*.043*v,Math.sin(a)*(.023+(Math.sin(a)>0?.006:0))*v,.004*(1-v*v)];}),'white',eye);
   oval('ink',[0,.001,.005],[.0225,.027,.003],eye);
   oval('eye',[0,.0,.008],[.0195,.024,.003],eye);
   oval('hair',[0,-.009,.011],[.015,.012,.002],eye);
   oval('ink',[0,.004,.013],[.008,.017,.002],eye);
   oval('white',[-.009,.014,.015],[.0065,.008,.002],eye);
   oval('white',[.009,-.012,.015],[.003,.003,.002],eye);
   line([[-.043,.004,.002],[-.026,.024,.004],[0,.03,.004],[.026,.024,.004],[.045,.008,.002]],.0025,'ink',eye);
   line([[-.036,-.01,.002],[0,-.022,.003],[.034,-.012,.002]],.0012,'purple',eye);
   line([[s*.029,.047,.097],[s*.055,.052,.094],[s*.087,.043,.08]],.002,'hairShade',head);
  }
  oval('skin',[0,-.052,.098],[.009,.013,.014],head);
  line([[-.014,-.09,.082],[0,-.093,.086],[.014,-.089,.082]],.0017,'purple',head);
  mesh(surface(20,64,(u,v)=>{const a=u*Math.PI*2,end=1.12+(1-Math.cos(a))*.66,p=v*end;return [Math.sin(a)*Math.sin(p)*.148,Math.cos(p)*.18+.005,Math.cos(a)*Math.sin(p)*.122-.009];}),'hair',head);
  for(let i=0;i<14;i++){
   const a=.9+i/13*(Math.PI*2-1.8),x=Math.sin(a),z=Math.cos(a);
   lock([[x*.09,.13,z*.08],[x*.148,.04,z*.125-.01],[x*.146,-.065,z*.123-.012],[x*.105,-.143,z*.085]],.022);
  }
  // Separate tapered locks form the asymmetric bob, covering Rem's right eye.
  const bangs=[
   [[-.02,.158,.045],[-.075,.09,.115],[-.109,-.015,.102],[-.109,-.086,.073]],
   [[.005,.165,.04],[-.035,.09,.127],[-.068,-.012,.121],[-.079,-.075,.097]],
   [[.025,.16,.043],[.002,.09,.132],[-.024,-.015,.125],[-.042,-.067,.1]],
   [[.041,.15,.058],[.037,.09,.129],[.025,.01,.12],[.008,-.035,.111]],
   [[.057,.14,.062],[.066,.091,.115],[.073,.048,.109],[.081,.021,.095]],
   [[.078,.127,.06],[.106,.075,.098],[.121,-.018,.073],[.111,-.106,.048]]
  ];bangs.forEach((p,i)=>lock(p,i===4?.017:.024));
  line([[.04,.15,.067],[.034,.115,.113],[.022,.067,.135]],.001,'white',head);
  // Ruffled cap follows the skull instead of floating above it.
  const cap=[];for(let i=0;i<=18;i++){const a=-1.08+i/18*2.16;cap.push([Math.sin(a)*.151,.025+Math.cos(a)*.161,-.012]);}
  line(cap,.008,'shade',head);
  for(let i=0;i<11;i++){const a=-1.06+i/10*2.12;const o=oval('white',[Math.sin(a)*.154,.027+Math.cos(a)*.167,-.006],[.017,.018,.01],head);o.rotation.z=-a;}
  // Flower and crossing ribbon on the exposed side.
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5;oval('white',[.14+Math.cos(a)*.012,.074+Math.sin(a)*.014,.062],[.01,.012,.006],head);}
  oval('purple',[.14,.074,.069],[.007,.007,.004],head);
  line([[.115,.057,.083],[.15,.019,.073],[.115,-.018,.085]],.003,'purple',head);
  line([[.15,.057,.073],[.115,.019,.085],[.15,-.018,.071]],.003,'purple',head);
  line([[.141,.032,.076],[.167,-.05,.043],[.157,-.166,.02]],.004,'purple',head);
  line([[.141,.032,.075],[.176,-.035,.014],[.186,-.144,-.006]],.003,'purple',head);
  // White bust panel, scalloped neckline, corset piping and cross lacing.
  mesh(surface(12,40,(u,v)=>{const a=(u-.5)*2.8;return [Math.sin(a)*(.164-.008*v),1.315-.09*v-.01*Math.cos(a*2),Math.cos(a)*(.1+Math.sin(v*Math.PI)*.012)+.005];}),'white');
  for(const s of [-1,1]){
   line([[s*.06,1.32,.089],[s*.1,1.2,.087],[s*.07,1.07,.073],[s*.11,.98,.088]],.003,'shade');
   for(let i=0;i<4;i++){const y=1.18-i*.041;line([[s*.033,y,.085],[-s*.03,y-.026,.087]],.002,'white');}
   mesh(surface(24,12,(u,v)=>[s*(.045+v*.126),1.425-v*.034+Math.sin(u*Math.PI)*.016+Math.sin(v*Math.PI*10)*.008,(u-.5)*(.045+v*.035)+.03]),'white');
   for(let i=0;i<9;i++){const a=i/8*Math.PI*2;oval('white',[Math.sin(a)*.057,-.098,Math.cos(a)*.055],[.013,.02,.013],arms[s<0?0:1].arm);}
   const elbow=arms[s<0?0:1].elbow;
   mesh(loft([[-.222,.087,.069],[-.239,.094,.074],[-.25,.092,.072]],32,.025),'white',elbow);
   mesh(loft([[-.242,.082,.064],[-.257,.085,.067]],32),'purple',elbow);
   // Individual fingers; cuffs conceal the wrist seam.
   for(let i=0;i<4;i++){const x=(i-1.5)*.012;line([[x,-.29,.012],[x,-.317,.018],[x-.003,-.338+Math.abs(i-1.5)*.006,.023]],.006,'skin',elbow);}
   line([[s*.024,-.27,.01],[s*.038,-.289,.019],[s*.039,-.311,.023]],.008,'skin',elbow);
   // Shoe strap and low heel.
   const knee=legs[s<0?0:1].knee;
   line([[-.036,-.375,.017],[0,-.36,.02],[.036,-.375,.017]],.006,'black',knee);
   oval('black',[0,-.42,-.016],[.032,.014,.034],knee);
  }
  mesh(loft([[1.46,.048,.044],[1.433,.061,.049],[1.417,.067,.051]],36,.06),'white');
  for(let i=0;i<9;i++){const a=i*Math.PI*2/9;oval('white',[Math.sin(a)*.066,1.418,Math.cos(a)*.052],[.012,.014,.011]);}
  line([[0,1.423,.06],[-.029,1.401,.074],[-.027,1.381,.078],[0,1.403,.074],[.027,1.381,.078],[.029,1.401,.074],[0,1.423,.06]],.003,'black');
  line([[0,1.402,.076],[-.011,1.352,.101]],.003,'black');line([[0,1.402,.076],[.015,1.355,.101]],.003,'black');
  // Apron is a curved panel sitting above the flared dress.
  const apron=(u,v)=>{const a=(u-.5)*2.2,y=-.012-v*(.278-.12*Math.pow(Math.abs(Math.sin(a)),3));return [Math.sin(a)*(.121-y/.32*.167),y,Math.cos(a)*(.096-y/.32*.116)];};
  mesh(surface(20,32,apron),'white',skirt);
  const edge=[];for(let i=0;i<=28;i++)edge.push(apron(i/28,1));line(edge,.006,'shade',skirt);
  for(let i=0;i<23;i++){const p=apron(i/22,1);oval('white',p,[.012,.014,.006],skirt);}
  mesh(loft([[-.314,.285,.202],[-.326,.287,.204],[-.346,.28,.201]],64,.04),'white',skirt);
  mesh(loft([[-.343,.276,.197],[-.36,.27,.192]],64,.035),'purple',skirt);
  mesh(loft([[-.298,.274,.196],[-.303,.278,.199]],64,.025),'shade',skirt);
  for(let i=0;i<42;i++){const a=i/42*Math.PI*2;oval('white',[Math.sin(a)*.282,-.341,Math.cos(a)*.202],[.014,.017,.012],skirt);}
  function bow(parent,y,z,scale=1){
   for(const s of [-1,1]){
    mesh(surface(12,12,(u,v)=>{const x=s*(.006+u*.079)*scale;return [x,y+(v-.5)*(.015+Math.sin(u*Math.PI*.7)*.07)*scale,z+Math.sin(v*Math.PI)*.009];}),'white',parent);
    mesh(surface(10,8,(u,v)=>[s*(.009+v*.025)+(u-.5)*.025,y-v*.095,z-v*.018]),'white',parent);
   }oval('white',[0,y,z+.008],[.013,.018,.009],parent);
  }
  bow(body,1.035,-.096,1.5);
  line([[-.13,1.39,-.062],[0,1.3,-.102],[.08,1.24,-.105]],.006,'black');line([[.13,1.39,-.062],[0,1.3,-.102],[-.08,1.24,-.105]],.006,'black');
 }
 if(id==='ram')head.scale.x=-1;
 // Merge static pieces within each moving joint to keep nine characters economical.
 function mergeJoint(group){for(const child of [...group.children])if(child.isGroup)mergeJoint(child);const batches=new Map();for(const child of group.children){if(!child.isMesh)continue;child.updateMatrix();const k=child.material;if(!batches.has(k))batches.set(k,[]);batches.get(k).push(child);}for(const [material,list] of batches){if(list.length<2)continue;const geometries=list.map(m=>m.geometry.clone().applyMatrix4(m.matrix));const merged=new THREE.Mesh(mergeGeometries(geometries),material);merged.castShadow=true;for(const m of list){group.remove(m);m.geometry.dispose();}for(const g of geometries)g.dispose();group.add(merged);}}
 mergeJoint(body);
 return {root,body,arms,legs,head,skirt,animate(phase,speed,time=0){const w=Math.min(speed/2.65,1.45),swing=Math.sin(phase)*.4*w;legs.forEach(({leg,knee},i)=>{const a=i===0?swing:-swing;leg.rotation.x=a;knee.rotation.x=Math.max(0,-a)*.8;});arms.forEach(({arm,elbow},i)=>{arm.rotation.x=(i===0?-swing:swing)*.65;arm.rotation.z=(i===0?-1:1)*.12;elbow.rotation.x=-.12-Math.abs(swing)*.2;});body.position.y=Math.abs(Math.sin(phase*2))*.013*w+Math.sin(time*1.7)*.002;skirt.rotation.x=Math.sin(phase)*.015*w;head.rotation.z=Math.sin(time*.8)*.015;const blink=time%4.7;eyes.forEach(e=>e.scale.y=blink>4.5?Math.max(.08,Math.abs(blink-4.6)*10):1);},greet(time,near){this.animate(0,0,time);if(near){arms[1].arm.rotation.z=-.5;arms[1].elbow.rotation.x=-1.8+Math.sin(time*4)*.12;}}};
}
