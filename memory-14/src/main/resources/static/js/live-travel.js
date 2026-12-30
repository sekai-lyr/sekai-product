(function(){
'use strict';
const $=id=>document.getElementById(id);
const chatMode=$('chatTravelPanel')?.dataset?.chatIntegrated==='true';
function draftQuestion(message){if(chatMode)window.dispatchEvent(new CustomEvent('travel-chat-question',{detail:{message}}));}
let active=false,epoch=0,watch=null,timer=null,stream=null,busy=false,lastSend=0,autoTimer=null,starting=false,cameraOpening=false,cameraEpoch=0;
const requests=new Set(),conversationId='live-area-'+Date.now()+'-'+Math.random().toString(36).slice(2);
function reveal(id){const node=$(id);node.open=true;node.scrollIntoView({behavior:'smooth',block:'nearest'});}
function controls(){
 $('liveStart').disabled=starting||active;
 $('liveStart').textContent=starting?'正在开启…':active?'出行中':'开始 / 继续';
 $('liveStop').disabled=!active&&!starting;
 $('liveCapture').textContent=busy?'正在观察…':stream?'拍摄分析':'观察周围';
 $('liveCamera').disabled=cameraOpening;
}
function rememberDestination(){
 try{sessionStorage.setItem('travelDestinationDraft',JSON.stringify({city:$('liveCity').value,destination:$('liveDestination').value}));}catch(e){/*存储不可用时仍可正常出行*/}
}
try{
 const draft=JSON.parse(sessionStorage.getItem('travelDestinationDraft')||'{}');
 $('liveCity').value=typeof draft.city==='string'?draft.city:'';
 $('liveDestination').value=typeof draft.destination==='string'?draft.destination:'';
}catch(e){/*不恢复无效草稿*/}
$('liveCity').onchange=rememberDestination;$('liveDestination').onchange=rememberDestination;
$('liveCity').oninput=rememberDestination;$('liveDestination').oninput=rememberDestination;
const names={NO_FIX:'未获取位置',STALE:'位置已过期，请重新定位',LOW_ACCURACY:'定位误差过大',ROAD_LEVEL_REFERENCE:'道路级定位参考',OFF_ROUTE:'可能偏离路线，请停下确认并重新规划',AMBIGUOUS_POSITION:'附近路段重叠，无法可靠匹配',NEAR_DESTINATION:'接近目的地，入口仍需现场确认',ON_ROUTE_REFERENCE:'在地图路线附近',INCOMPLETE_GEOMETRY:'路线几何不完整，暂停引导'};
async function request(path,body,method){
 const controller=new AbortController();requests.add(controller);
 try{
  const multipart=body instanceof FormData;
  const response=await fetch(path,{method:method||(body?'POST':'GET'),headers:body&&!multipart?{'Content-Type':'application/json'}:{},body:multipart?body:body?JSON.stringify(body):undefined,signal:controller.signal});
  const data=await response.json();if(!response.ok||data.success===false)throw new Error(data.error||data.message||'操作未完成');return data;
 }finally{requests.delete(controller);}
}
const api=(path,body,method)=>request('/api/travel/live'+path,body,method);
function error(e){
 if(e.name==='AbortError')return;
 const hint=e.code===1||e.name==='NotAllowedError'||e.name==='SecurityError'?'设备权限未允许。请在系统或应用设置中允许定位 / 相机，然后点击继续。':e.code===2?'暂时无法确定位置，请到信号较好的位置重试。':e.code===3?'定位超时，请停下确认位置后重试。':e.name==='NotFoundError'?'未找到可用相机，请检查设备相机或改用支持相机的设备。':e.name==='NotReadableError'?'相机暂不可用，可能被其他应用占用。关闭占用后重试。':e.message||'定位或设备权限不可用';
 $('liveStatus').textContent=hint;$('liveStatus').scrollIntoView({behavior:'smooth',block:'center'});
}
function autoStop(){clearInterval(autoTimer);autoTimer=null;$('liveAuto').checked=false;}
function cameraStop(){cameraEpoch++;cameraOpening=false;autoStop();if(stream)stream.getTracks().forEach(track=>track.stop());stream=null;$('liveVideo').srcObject=null;$('liveVideo').removeAttribute('data-preview');controls();}
function stop(preserveSnapshot=false){
 const wasActive=active||starting;active=false;starting=false;epoch++;if(watch!==null)navigator.geolocation.clearWatch(watch);watch=null;
 clearInterval(timer);timer=null;cameraStop();requests.forEach(c=>c.abort());requests.clear();
 fetch(preserveSnapshot===true?'/api/travel/live/pause':'/api/travel/live/session',{method:preserveSnapshot===true?'POST':'DELETE',keepalive:true}).catch(()=>{});
 controls();$('liveStart').textContent=wasActive?'继续出行':'开始出行';$('liveStatus').textContent='已暂停，设备传感器已关闭。目的地已保留，点击继续出行。';$('liveGuidance').textContent='';$('liveSteps').replaceChildren();
 $('liveRegion').textContent='';$('liveObservation').textContent='';$('liveAnswer').textContent='';$('liveReplan').hidden=true;$('liveTarget').textContent='目的地草稿保留，继续后需重新规划路线';
 $('liveMap').getContext('2d').clearRect(0,0,900,430);
 if(preserveSnapshot===true)$('liveStatus').textContent='已暂停设备采集，聊天可读取最近位置和路线快照；位置超过30秒过期。回到此页后请点击继续出行。';
}
function fix(position){const p=position.coords;return {longitude:p.longitude,latitude:p.latitude,accuracy:p.accuracy,timestamp:Math.round(position.timestamp),heading:Number.isFinite(p.heading)?p.heading:null,speed:Number.isFinite(p.speed)?p.speed:null};}
async function send(position,token){if(!active||token!==epoch)return;const state=await api('/position',fix(position));if(active&&token===epoch)render(state);}
async function fresh(){
 if(!active)throw new Error('请先开启定位');
 const token=epoch;
 const position=await new Promise((resolve,reject)=>navigator.geolocation.getCurrentPosition(resolve,reject,{enableHighAccuracy:true,maximumAge:0,timeout:12000}));
 if(!active||token!==epoch)throw new Error('定位已停止');
 await send(position,token);if(token!==epoch)throw new Error('定位已停止');return token;
}
function draw(state){
 const canvas=$('liveMap'),ctx=canvas.getContext('2d');ctx.clearRect(0,0,900,430);
 if(!state.position)return;
 const p=state.position,points=state.route?.points||[],all=[[p.longitude,p.latitude],...points];
 const cos=Math.cos(p.latitude*Math.PI/180);
 const xy=a=>[(a[0]-p.longitude)*111320*cos,(a[1]-p.latitude)*111320];
 const coords=all.map(xy),extent=Math.max(100,p.accuracy*2,...coords.flatMap(a=>[Math.abs(a[0])*430/900,Math.abs(a[1])]));
 const scale=180/extent,screen=a=>{const q=xy(a);return [450+q[0]*scale,215-q[1]*scale];};
 ctx.strokeStyle='#61c8ff';ctx.lineWidth=4;ctx.beginPath();points.forEach((a,i)=>{const q=screen(a);if(i===0)ctx.moveTo(...q);else ctx.lineTo(...q);});ctx.stroke();
 ctx.fillStyle='rgba(255,205,90,.2)';ctx.beginPath();ctx.arc(450,215,Math.min(200,p.accuracy*scale),0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#ffd36c';ctx.beginPath();ctx.arc(450,215,7,0,Math.PI*2);ctx.fill();
 if(state.route?.target){const q=screen(state.route.target);ctx.fillStyle='#ff8ca2';ctx.fillRect(q[0]-6,q[1]-6,12,12);}
 ctx.fillStyle='white';ctx.font='22px sans-serif';ctx.fillText('北 ↑',15,30);
}
function render(state){
 $('liveTarget').textContent=state.route?.destination?'目的地：'+state.route.destination:'尚未规划路线';
 $('liveReplan').hidden=state.guidance?.status!=='OFF_ROUTE';
 $('liveStatus').textContent=(names[state.quality]||state.quality)+(state.position?'；误差约'+Math.round(state.position.accuracy)+'米；'+state.positionAgeSeconds+'秒前':'');
 const g=state.guidance||{};$('liveGuidance').textContent=(names[g.status]||g.status||'')+(g.mapInstruction?'；地图指令：'+g.mapInstruction:'')+(g.remainingRouteMeters!==undefined?'；地图剩余约'+g.remainingRouteMeters+'米':'')+'。仅供道路级参考，不能据此判断过街或近场障碍安全。';
 $('liveSteps').replaceChildren();(state.route?.steps||[]).forEach(step=>{const li=document.createElement('li');li.textContent=step.instruction||step.road||'地图未提供指令';$('liveSteps').appendChild(li);});draw(state);
}
$('liveStart').onclick=async()=>{
 if(active||starting)return;
 if(!window.isSecureContext||!navigator.geolocation){error(new Error('请通过HTTPS或localhost访问并允许设备定位'));return;}
 const token=++epoch;starting=true;lastSend=0;controls();
 try{
  await api('/session',{});if(token!==epoch)return;active=true;
  watch=navigator.geolocation.watchPosition(position=>{if(Date.now()-lastSend<5000)return;lastSend=Date.now();send(position,token).catch(error);},e=>{stop();error(e);},{enableHighAccuracy:true,maximumAge:0,timeout:15000});
  timer=setInterval(()=>{api('/state').then(s=>{if(active&&token===epoch)render(s);}).catch(error);},5000);
  $('liveStatus').textContent='正在获取设备位置…';
 }catch(e){if(token===epoch){stop();error(e);}}finally{if(token===epoch)starting=false;controls();}
};
$('liveStop').onclick=stop;
$('liveReplan').onclick=()=>$('liveRoute').requestSubmit();
$('liveRoute').onsubmit=async event=>{event.preventDefault();rememberDestination();$('liveRouteSubmit').disabled=true;try{if(!active)await $('liveStart').onclick();const token=await fresh();const s=await api('/route',{city:$('liveCity').value,destination:$('liveDestination').value});if(token===epoch){render(s);draftQuestion('读取我当前的步行路线，说明下一段道路和仍需核实的通行情况。');$('liveRoutePanel').open=false;$('liveTravel').scrollIntoView({behavior:'smooth',block:'start'});}}catch(e){error(e);}finally{$('liveRouteSubmit').disabled=false;}};
$('liveArea').onclick=async()=>{try{const token=await fresh(),data=await api('/area');if(token===epoch)$('liveRegion').textContent='地图数据库（并非实时设施）：'+(data.address||'')+'\n道路：'+(data.roads||[]).map(r=>(r.name||'未命名')+'，距地图点约'+(r.distanceMeters||'未知')+'米').join('；')+'\n路口：'+(data.crossings||[]).map(r=>(r.firstRoad||'未知')+' / '+(r.secondRoad||'未知')).join('；')+'\n地点：'+(data.places||[]).map(r=>r.name||'未命名').join('；');}catch(e){error(e);}};
$('liveCamera').onclick=async()=>{
 if(cameraOpening)return;let requestEpoch=null;
 try{
  if(!active)throw new Error('请先开始出行');
  if(!navigator.mediaDevices?.getUserMedia)throw new Error('当前设备不支持相机预览，请使用支持相机的应用或安全连接');
  const token=epoch;cameraStop();const cameraToken=cameraEpoch;requestEpoch=cameraToken;cameraOpening=true;controls();
  const acquired=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
  if(!active||token!==epoch||cameraToken!==cameraEpoch){acquired.getTracks().forEach(t=>t.stop());return;}
  stream=acquired;$('liveVideo').srcObject=stream;$('liveVideo').setAttribute('data-preview','true');
  reveal('liveCameraPanel');$('liveStatus').textContent='相机仅本地预览。对准目标后，再点击底部“拍摄分析”。';
 }catch(e){if(requestEpoch===null||requestEpoch===cameraEpoch)error(e);}finally{if(requestEpoch===cameraEpoch)cameraOpening=false;controls();}
};
$('liveCameraStop').onclick=cameraStop;
$('liveCapture').onclick=async()=>{
 if(busy||cameraOpening||starting)return;
 if(!active)await $('liveStart').onclick();
 if(!active)return;
 if(!stream){await $('liveCamera').onclick();return;}
 busy=true;$('liveCapture').disabled=true;controls();
 try{
  const token=await fresh(),video=$('liveVideo');if(!stream||!video.videoWidth)throw new Error('请开启相机并等待画面');
  const capturedAt=Date.now(),canvas=document.createElement('canvas');canvas.width=Math.min(1280,video.videoWidth);canvas.height=Math.round(canvas.width*video.videoHeight/video.videoWidth);canvas.getContext('2d').drawImage(video,0,0,canvas.width,canvas.height);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw new Error('拍摄失败');
  const form=new FormData();form.append('file',blob,'region.png');
  const photo=await request('/api/travel/lab/photos',form);
  if(!active||token!==epoch)return;
  const heading=$('liveHeading').value;
  const result=await api('/observe',{photoId:photo.id,capturedAt,cameraHeading:heading===''?null:Number(heading)});
  if(token===epoch)$('liveObservation').textContent='拍摄时间：'+new Date(capturedAt).toLocaleTimeString()+'；超过30秒或移动超过10米即不作当前画面。单帧存在盲区。\n'+(result.data.analysis.visibleItems||[]).map(item=>item.description+'（模型置信度：'+({HIGH:'高',MEDIUM:'中',LOW:'低'}[item.confidence]||'未知')+'）').join('\n')+'\n未确认：'+(result.data.analysis.uncertainties||[]).join('；');
  if(token===epoch)draftQuestion('根据我刚拍摄上传的现场观测，描述可见道路和设施线索，区分已看到与仍需核实的情况。');
 }catch(e){autoStop();error(e);}finally{busy=false;$('liveCapture').disabled=false;controls();}
};
$('liveAuto').onchange=()=>{
 if(!$('liveAuto').checked){autoStop();return;}
 if(!active||!stream){autoStop();error(new Error('请先开启定位和相机预览'));return;}
 clearInterval(autoTimer);
 autoTimer=setInterval(()=>{if(!active||!stream||document.hidden){autoStop();return;}if(!busy)$('liveCapture').onclick();},30000);
};
$('liveAsk').onsubmit=async event=>{
 event.preventDefault();if($('liveAskSubmit').disabled)return;const token=epoch;$('liveAskSubmit').disabled=true;
 try{await fresh();$('liveAnswer').textContent='正在查询当前区域…';const answer=await request('/api/ai/chat',{assistant:'travel',conversationId,message:$('liveQuestion').value});if(token===epoch)$('liveAnswer').textContent=answer.response||answer.content||answer.result||JSON.stringify(answer);}
 catch(e){error(e);}finally{$('liveAskSubmit').disabled=false;}
};
$('liveAskFocus').onclick=()=>{if(chatMode){draftQuestion('根据当前位置、路线和已有现场观察，哪些情况还需要我核实？');return;}reveal('liveAskPanel');$('liveQuestion').focus();};
$('liveQuickRoad').onclick=()=>{$('liveQuestion').value='我现在附近有哪些道路和路口？请区分地图信息与当前画面。';$('liveQuestion').focus();};
$('liveQuickCheck').onclick=()=>{$('liveQuestion').value='根据当前位置、路线和已有现场观察，哪些情况还需要我核实？';$('liveQuestion').focus();};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop(true);});
window.addEventListener('pagehide',()=>stop(true));
window.addEventListener('travel-pause',()=>{if(active||starting||stream)stop(true);});
window.addEventListener('offline',()=>{stop();$('liveStatus').textContent='网络已断开，已暂停采集。恢复网络后点击继续；目的地仍保留。';});
controls();
})();
