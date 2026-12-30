// Only live projects have buildings. Future project imports extend a closed street.
export const PLACES=[
 {id:'music',name:'音乐空间',place:'唱片小屋',url:'/home',character:'rem',desc:'听一首属于此刻的歌',x:-7.2,z:-10,buildingX:-13.7,rotation:Math.PI/2,model:'music',color:'#73a99d',jp:'音楽室',subtitle:'SEKAI RECORDS',height:9.02,depth:6.49},
 {id:'fortune',name:'灵感伙伴签',place:'缘结小铺',url:'/fortune/',character:'ram',desc:'遇见今天的灵感',x:7.2,z:-10,buildingX:13.7,rotation:-Math.PI/2,model:'fortune',color:'#b89969',jp:'おみくじ',subtitle:'A LITTLE FORTUNE',height:6.06,depth:7.08},
 // 原「伙伴冒险」店铺改为 memory-14 Anime AI 入口；建筑沿用 nexus.glb，门面在 district-world.mjs 单独装修。
 {id:'animeai',name:'识番 AI',place:'AI 助手小屋',url:'/anime-ai/',character:'rem',desc:'问问 AI，今天看什么番',x:-7.2,z:10,buildingX:-13.7,rotation:Math.PI/2,model:'nexus',color:'#7b86c4',jp:'アニメAI',subtitle:'SEKAI AI',height:10.67,depth:7.11},
 {id:'heartlight',name:'心光',place:'心光花房',url:'/heartlight/',character:'ram',desc:'让心意化成星光',x:7.2,z:10,buildingX:13.7,rotation:-Math.PI/2,model:'heartlight',color:'#be929d',jp:'心の花屋',subtitle:'HEARTLIGHT',height:8.69,depth:7.26}
];
export const SPAWN={x:0,z:18};
export const OBSTACLES=[...[-1,1].flatMap(side=>[-18,18].map(z=>({minX:side*6.5-1.15,maxX:side*6.5+1.15,minZ:z-.425,maxZ:z+.425}))),...[-5.5,5.5].map(x=>({minX:x-.4,maxX:x+.4,minZ:-1,maxZ:1}))];
export function withinDistrict(x,z,margin=.28){return (Math.abs(x)<=8.8-margin&&Math.abs(z)<=22-margin)||(Math.abs(x)<=18-margin&&Math.abs(z)<=3-margin);}
export function walkAllowed(x,z,margin=.28){return withinDistrict(x,z,margin)&&!OBSTACLES.some(b=>x>b.minX-margin&&x<b.maxX+margin&&z>b.minZ-margin&&z<b.maxZ+margin);}
export function clampOverview(x,z){return {x:Math.max(-12,Math.min(12,x)),z:Math.max(-16,Math.min(16,z))};}
export function nearestPlace(player){return PLACES.map(place=>({place,distance:Math.hypot(player.x-place.x,player.z-place.z)})).sort((a,b)=>a.distance-b.distance)[0];}
export const GATES=[{x:0,z:-22,rotation:0,width:17.6,label:'新街区 · 暂未开放'},{x:0,z:22,rotation:Math.PI,width:17.6,label:'街区边界 · 请在店铺间漫步'},{x:-18,z:0,rotation:Math.PI/2,width:6,label:'后续项目 · 从这里延伸'},{x:18,z:0,rotation:-Math.PI/2,width:6,label:'后续项目 · 从这里延伸'}];
