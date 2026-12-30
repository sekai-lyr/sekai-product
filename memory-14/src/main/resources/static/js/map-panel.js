/* 极简路线地图：A → B（后端代理 geocode/route，前端只负责画） */
(function(){
  let map = null, AMap = null;

  async function loadAmap(){
    if(AMap) return AMap;
    const cfg = await fetch('/api/amap/config').then(r=>r.json());
    if(!cfg.jsApiKey) throw new Error('AMAP_API_KEY 未配置');
    // 基础地图（画底图 + marker + polyline）不需要任何插件
    await new Promise((resolve,reject)=>{
      const s = document.createElement('script');
      s.src = `https://webapi.amap.com/maps?v=1.4.15&key=${encodeURIComponent(cfg.jsApiKey)}`;
      s.onload = resolve; s.onerror = ()=>reject(new Error('高德 SDK 加载失败'));
      document.head.appendChild(s);
    });
    AMap = window.AMap;
    return AMap;
  }

  function initMap(){
    if(map) return map;
    map = new AMap.Map('amapContainer',{
      zoom:11, center:[116.397428,39.90923],
      viewMode:'2D'
    });
    return map;
  }

  /* 调后端 geocode API */
  async function toCoord(address, cityHint){
    const qs = new URLSearchParams({ address });
    if(cityHint) qs.set('city', cityHint);
    const r = await fetch('/api/amap/geocode?' + qs).then(r=>r.json());
    if(r.ok && r.location){
      return [parseFloat(r.location.lng), parseFloat(r.location.lat), r.location.formattedAddress || address];
    }
    throw new Error(r.error || '找不到地址：' + address);
  }

  /* 调后端 route API，返回 polyline 路径点 */
  async function getRoute(originCoord, destCoord, mode, cityHint){
    const qs = new URLSearchParams({
      origin: originCoord[0] + ',' + originCoord[1],
      destination: destCoord[0] + ',' + destCoord[1],
      mode
    });
    if(cityHint) qs.set('city', cityHint);
    const r = await fetch('/api/amap/route?' + qs).then(r=>r.json());
    if(r.ok && r.data) return r.data;
    throw new Error(r.error || '路线查询失败');
  }

  /* 把 polyline 字符串 "lng,lat;lng,lat;..." 转成 [[lng,lat], ...] 数组 */
  function parsePolyline(str){
    if(!str) return [];
    return str.split(';').filter(Boolean).map(p=>{
      const [lng, lat] = p.split(',').map(Number);
      return [lng, lat];
    });
  }

  /* 画路线 polyline */
  function drawRoute(routeData){
    map.clearMap();
    const paths = [];
    // driving/walking: data.route.paths[0].steps[].polyline
    // transit: data.route.transits[].segments[].bus.buslines[].polyline（复杂，先不管）
    if(routeData.route && routeData.route.paths){
      for(const path of routeData.route.paths){
        if(path.steps){
          for(const step of path.steps){
            const pts = parsePolyline(step.polyline);
            pts.forEach(p=>paths.push(p));
          }
        }
      }
    }
    // 去重
    const uniq = [];
    for(const p of paths){
      if(!uniq.length || Math.abs(uniq[uniq.length-1][0]-p[0])+Math.abs(uniq[uniq.length-1][1]-p[1]) > 0.00001){
        uniq.push(p);
      }
    }
    if(uniq.length >= 2){
      new AMap.Polyline({
        map, path: uniq, strokeColor:'#1E88E5',
        strokeWeight:6, strokeOpacity:0.9, showDir:true
      });
    }
    return { paths: uniq, routeData };
  }

  function addMarkers(originCoord, originAddr, destCoord, destAddr){
    new AMap.Marker({ map, position: originCoord, label:{ content:'起点<br><small>'+originAddr+'</small>', direction:'top' } });
    new AMap.Marker({ map, position: destCoord, label:{ content:'终点<br><small>'+destAddr+'</small>', direction:'top' } });
  }

  let currentAudio = null;
  function showSummary(mode, routeData, originAddr, destAddr){
    const box = document.getElementById('mapSummary');
    box.hidden = false;
    let distance='', duration='';
    // driving/walking
    const route = routeData.route?.paths?.[0];
    if(route){
      distance = (route.distance/1000).toFixed(1)+' km';
      // path.time 有时为空（高德返回不一致），fallback 累加各 step.duration
      let totalSec = parseInt(route.time);
      if(!totalSec && route.steps){
        totalSec = route.steps.reduce((s,step)=>s+(parseInt(step.duration)||0),0);
      }
      if(totalSec) duration = Math.round(totalSec/60)+' 分钟';
    }
    const lineSteps = (route?.steps||[])
      .filter(s=>s.instruction || s.road)
      .slice(0,5)
      .map((s,i)=>`第${i+1}步，${(s.instruction||'').replace(/<[^>]+>/g,'').replace(/沿|朝/g,'')}${s.road?`，经过${s.road}`:''}`)
      .join('。');
    box.innerHTML = `<strong>${escapeHtml(originAddr)} → ${escapeHtml(destAddr)}</strong><br>
      📏 ${distance||'—'} &nbsp; ⏱ ${duration||'—'} &nbsp; 
      <button class="map-tts-btn" type="button" id="mapTtsBtn" title="AI 语音导览">🔊 听介绍</button><br>
      <span style="font-size:11px;color:#888">${mode==='driving'?'🚗 自驾':mode==='transit'?'🚇 公交':'🚶 步行'}</span>`;

    // 🔊 TTS 按钮
    document.getElementById('mapTtsBtn').onclick = ()=>{
      const intro = `${originAddr}到${destAddr}，全程${distance||'约'+(route.distance/1000).toFixed(1)+'公里'}，预计${duration||'若干'}。${lineSteps}`;
      if(currentAudio){ try{ currentAudio.pause(); currentAudio=null; }catch(e){} }
      const a = new Audio(`/api/tts?text=${encodeURIComponent(intro)}`);
      a.onended = ()=>currentAudio=null;
      currentAudio = a;
      a.play().catch(err=>alert('语音播放失败：'+err.message));
    };
  }

  function escapeHtml(s){ return String(s||'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])); }

  async function handleSubmit(e){
    e.preventDefault();
    const origin=document.getElementById('mapOrigin').value.trim();
    const dest=document.getElementById('mapDestination').value.trim();
    const city=(document.getElementById('mapCity')?.value || '').trim();
    const mode = document.querySelector('input[name="mapMode"]:checked').value;
    if(!origin||!dest) return;

    const err = document.getElementById('mapError');
    const summary = document.getElementById('mapSummary');
    err.hidden = true; err.textContent = '';
    summary.hidden = true;

    try{
      await loadAmap();
      initMap();

      // 1) 后端 geocode → 坐标
      const oc = await toCoord(origin, city);
      const dc = await toCoord(dest, city);

      // 2) 后端 route → polyline 数据
      const routeData = await getRoute([oc[0],oc[1]], [dc[0],dc[1]], mode, city);

      // 3) 前端画 polyline
      drawRoute(routeData);

      // 4) 加起终点标记
      addMarkers([oc[0],oc[1]], oc[2]||origin, [dc[0],dc[1]], dc[2]||dest);

      // 5) 显示摘要
      showSummary(mode, routeData, oc[2]||origin, dc[2]||dest);

      // 6) 视野包含所有 overlay
      map.setFitView();
    }catch(e){
      err.hidden = false;
      err.textContent = e.message;
    }
  }

  function togglePanel(show){
    const panel = document.getElementById('mapPanel');
    if(show === undefined) show = panel.hidden;
    panel.hidden = !show;
    if(show) setTimeout(()=>{ if(map) map.resize?.(); }, 150);
  }

  document.addEventListener('DOMContentLoaded',()=>{
    document.getElementById('toggleMapPanel').addEventListener('click', ()=> togglePanel());
    document.getElementById('closeMapPanel').addEventListener('click', ()=> togglePanel(false));
    document.getElementById('mapRouteForm').addEventListener('submit', handleSubmit);
  });
})();
