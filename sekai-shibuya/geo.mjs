export const ORIGIN={lat:35.6595,lon:139.7005,height:52};
const rad=Math.PI/180,a=6378137,e2=.00669437999014;
export function ecef(lat,lon,height=0){lat*=rad;lon*=rad;const n=a/Math.sqrt(1-e2*Math.sin(lat)**2);return [(n+height)*Math.cos(lat)*Math.cos(lon),(n+height)*Math.cos(lat)*Math.sin(lon),(n*(1-e2)+height)*Math.sin(lat)];}
const lat=ORIGIN.lat*rad,lon=ORIGIN.lon*rad;
const basis=[[-Math.sin(lon),Math.cos(lon),0],[Math.cos(lat)*Math.cos(lon),Math.cos(lat)*Math.sin(lon),Math.sin(lat)],[Math.sin(lat)*Math.cos(lon),Math.sin(lat)*Math.sin(lon),-Math.cos(lat)]];
const center=ecef(ORIGIN.lat,ORIGIN.lon,ORIGIN.height),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
export function localPoint(lat,lon,height=52){const p=ecef(lat,lon,height).map((v,i)=>v-center[i]);return basis.map(row=>dot(row,p));}
export function localFrame(){return [basis[0][0],basis[1][0],basis[2][0],0,basis[0][1],basis[1][1],basis[2][1],0,basis[0][2],basis[1][2],basis[2][2],0,-dot(basis[0],center),-dot(basis[1],center),-dot(basis[2],center),1];}
export function latLon(x,z){return {lat:ORIGIN.lat-z/110950,lon:ORIGIN.lon+x/(111320*Math.cos(lat))};}
export function sampleHeight(terrain,lat,lon){const n=terrain.size,x=Math.max(0,Math.min(n-1,(lon-terrain.west)/(terrain.east-terrain.west)*(n-1))),y=Math.max(0,Math.min(n-1,(terrain.north-lat)/(terrain.north-terrain.south)*(n-1)));const i=Math.min(n-2,Math.floor(x)),j=Math.min(n-2,Math.floor(y)),u=x-i,v=y-j,h=terrain.heights;return h[j*n+i]*(1-u)*(1-v)+h[j*n+i+1]*u*(1-v)+h[(j+1)*n+i]*(1-u)*v+h[(j+1)*n+i+1]*u*v;}
export const PLACES=[
 {id:'music',name:'音乐空间',place:'八公广场',lat:35.65911,lon:139.70058,url:'/home',character:'rem',desc:'听一首属于此刻的歌'},
 {id:'fortune',name:'灵感伙伴签',place:'十字路口北侧',lat:35.65977,lon:139.70028,url:'/fortune/',character:'ram',desc:'遇见今天的灵感'},
 {id:'nexus',name:'伙伴冒险',place:'SHIBUYA 109 前',lat:35.65942,lon:139.69925,url:'/nexus/',character:'rem',desc:'开启伙伴的冒险'},
 {id:'heartlight',name:'心光',place:'涩谷站东侧',lat:35.65863,lon:139.70251056,url:'/heartlight/',character:'ram',desc:'让心意化成星光'},
 {id:'miyashita',name:'宫下公园',place:'MIYASHITA PARK',lat:35.66213,lon:139.70115,url:null,character:'rem',desc:'城市散步点'},
 {id:'parco',name:'PARCO 街角',place:'宇田川町',lat:35.66166259,lon:139.69861572,url:null,character:'ram',desc:'城市散步点'},
 {id:'stream',name:'涩谷 STREAM',place:'涩谷川步道',lat:35.65756134,lon:139.70230457,url:null,character:'rem',desc:'城市散步点'},
 {id:'sakura',name:'樱丘街角',place:'樱丘町',lat:35.65722,lon:139.69929,url:null,character:'ram',desc:'城市散步点'}
].map(p=>{const [x,,z]=localPoint(p.lat,p.lon);return {...p,x,z};});
export function nearestPlace(player){return PLACES.map(p=>({place:p,distance:Math.hypot(player.x-p.x,player.z-p.z)})).sort((a,b)=>a.distance-b.distance)[0];}
