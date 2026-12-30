/* 顶栏「日程」面板：把最近一份行程画成单日时间轴。
   计算全部走 /js/itinerary-model.js（与 /itinerary-gantt 同源），这里只负责布局与交互，
   所以「偏紧 / 重叠」的判定在对话页和独立页不会出现两个答案。 */
(function(){
  "use strict";

  var M = window.ItineraryModel;
  var btn = document.getElementById("scheduleBtn");
  var panel = document.getElementById("schedulePanel");
  if (!M || !btn || !panel) return;

  var PXH = 30;               // 每小时 30px：16 小时视野 480px，一屏能装下 06:00–22:00
  var state = {trips:[], day:0, prepared:null, loading:false, loaded:false};

  var $ = function(id){ return document.getElementById(id); };
  function esc(v){
    return String(v == null ? "" : v).replace(/[&<>"']/g, function(c){
      return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
    });
  }
  function canvas(html){ $("spCanvas").innerHTML = html; }
  function todayIso(){
    var d = new Date();
    return d.getFullYear() + "-" + M.pad(d.getMonth() + 1) + "-" + M.pad(d.getDate());
  }
  function datesOf(trip){
    return (trip.stops || []).map(function(s){ return String(s.date || "").slice(0, 10); })
      .filter(Boolean).sort();
  }
  /** 优先选「覆盖今天」的那份，其次选最近一次未来行程，都没有就用最新创建的一份。 */
  function pickTrip(list){
    var iso = todayIso(), covering = null, upcoming = null, upcomingStart = "";
    list.forEach(function(t){
      var dates = datesOf(t);
      if (!dates.length) return;
      if (dates[0] <= iso && iso <= dates[dates.length-1]){ if (!covering) covering = t; }
      else if (dates[0] > iso && (!upcoming || dates[0] < upcomingStart)){ upcoming = t; upcomingStart = dates[0]; }
    });
    return covering || upcoming || list[0];
  }

  function open(){
    panel.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    load();
  }
  function close(){
    panel.hidden = true;
    btn.setAttribute("aria-expanded", "false");
  }
  function toggle(){ panel.hidden ? open() : close(); }

  function load(){
    if (state.loading) return;
    state.loading = true;
    if (!state.loaded) canvas('<p class="sp-state">正在读取行程…</p>');
    fetch("/api/travel/itineraries", {headers: {"Accept": "application/json"}})
      .then(function(r){
        if (r.status === 401 || r.status === 403){ location.href = "/login"; throw new Error("未登录"); }
        return r.json().then(function(d){
          if (!r.ok) throw new Error((d && (d.message || d.error)) || "读取行程失败");
          return d;
        });
      })
      .then(function(rows){
        state.loading = false;
        state.loaded = true;
        var list = (Array.isArray(rows) ? rows : []).filter(function(x){
          return x && x.status !== "CANCELLED" && Array.isArray(x.stops) && x.stops.length;
        });
        list.sort(function(a, b){ return String(b.createdAt || "").localeCompare(String(a.createdAt || "")); });
        state.trips = list;
        if (!list.length){ renderEmpty(); return; }
        var trip = pickTrip(list);
        state.prepared = M.buildTrip(trip);
        state.day = 0;
        for (var i = 0; i < state.prepared.days.length; i++){
          if (state.prepared.days[i].date === todayIso()){ state.day = i; break; }
        }
        render();
      })
      .catch(function(err){
        state.loading = false;
        canvas('<p class="sp-state">没能读到行程：' + esc(err && err.message ? err.message : "未知错误") +
          '<br>请确认已登录，然后重新打开这个面板。</p>');
      });
  }

  function render(){
    var p = state.prepared;
    if (!p || !p.days.length) return renderEmpty();
    var trip = p.trip;
    var first = p.days[0].date, last = p.days[p.days.length-1].date;
    $("spTitle").textContent = trip.title || "未命名行程";
    $("spMeta").textContent = (first === last ? first : first + " ~ " + last) + " · 共 " + p.days.length + " 天";
    $("spMore").href = "/itinerary-gantt?id=" + encodeURIComponent(trip.id || "");
    $("spDetail").hidden = true;
    renderDays();
    renderDay();
  }

  function renderDays(){
    var p = state.prepared;
    $("spDays").innerHTML = p.days.map(function(d, i){
      var md = d.date.slice(5).replace("-", "/");
      return '<button type="button" role="tab" data-day="' + i + '" aria-selected="' + (i === state.day) + '"' +
        ' aria-label="第' + (i+1) + '天 ' + esc(d.label) + '">第' + (i+1) + '天' +
        '<span style="opacity:.55;margin-left:4px">' + esc(md) + '</span></button>';
    }).join("");
  }

  function renderDay(){
    var p = state.prepared, d = p.days[state.day];
    var gh = (p.axE - p.axS)/60*PXH;

    var ticks = "";
    for (var t = p.axS; t <= p.axE; t += 60){
      var ty = (t - p.axS)/60*PXH;
      /* 首刻度向下对齐、末刻度向上对齐，否则文字有一半落在容器外被裁掉。 */
      var anchor = t === p.axS ? ";transform:none"
        : t === p.axE ? ";transform:translateY(-100%)" : "";
      ticks += '<div class="sp-tick' + (t % 180 === 0 ? " major" : "") + '" style="top:' + ty + 'px' +
        anchor + '">' + M.hm(t) + '</div>';
    }

    var inner = "";
    if (!d.stops.length){
      inner += '<p class="sp-state" style="position:absolute;left:10px;top:8px;margin:0">' +
        '这一天只填了日期，没有具体钟点，画不到轴上。</p>';
    }
    d.stops.forEach(function(s, i){
      var top = (s.start - p.axS)/60*PXH;
      var hgt = Math.max(16, (Math.min(s.end, 24*60) - s.start)/60*PXH);
      var cls = "sp-blk" + (hgt < 32 ? " tiny" : "") + (s.unknown ? " unknown" : "") +
                (s.conflict === "hard" ? " hard" : s.conflict === "soft" ? " soft" : "");
      /* 横轴不是时间轴，冲突段向右缩进不会篡改时间，两段的文字才都读得到。 */
      var shift = s.conflict ? ";left:calc(4px + 30%)" : "";
      var label = s.time + " " + s.activity + "，" + M.durText(s.dur);
      inner += '<div class="' + cls + '" data-kind="' + s.kind + '" data-i="' + i + '" tabindex="0" role="button"' +
        ' style="top:' + top + 'px;height:' + hgt + 'px' + shift + '"' +
        ' title="' + esc(label + "（" + M.KINDS[s.kind].name + "）") + '"' +
        ' aria-label="' + esc(label) + '">' +
        '<span class="sp-t">' + esc(s.activity) + '</span>' +
        '<span class="sp-d">' + esc(s.time) + (s.dur == null ? "" : " · " + esc(M.durText(s.dur))) + '</span></div>';

      if (i > 0 && s.gap != null && s.gap >= 25 && !s.conflict){
        var gTop = (d.stops[i-1].end - p.axS)/60*PXH;
        var gH = s.gap/60*PXH;
        var known = !d.stops[i-1].unknown && !s.unknown;
        inner += '<div class="sp-gap' + (known && s.gap < 30 ? " tight" : "") + '" style="top:' + gTop + 'px;height:' + gH + 'px">' +
          '<span>' + (gH >= 14 ? s.gap + " 分钟" + (known ? (s.gap < 30 ? " 偏紧" : " 空档") : " 估算") : "") + '</span></div>';
      }
    });

    var untimedNote = "";
    if (d.untimed.length){
      untimedNote = '<p class="sp-note">这一天还有 ' + d.untimed.length + ' 项只写了日期、没有钟点：' +
        esc(d.untimed.map(function(s){ return s.activity; }).join("、")) + '，未画在轴上。</p>';
    }
    canvas('<div class="sp-grid" style="height:' + gh + 'px"><div class="sp-axis">' + ticks +
      '</div><div class="sp-col" style="--ph:' + PXH + 'px">' + inner + '</div></div>' + untimedNote);

    var tight = 0, hard = 0, soft = 0;
    p.all.forEach(function(s){
      if (s.gap != null && s.gap >= 0 && s.gap < 30) tight++;
      if (s.conflict === "hard") hard++;
      if (s.conflict === "soft") soft++;
    });
    var bits = ["全程 " + (p.all.length + p.untimedCount) + " 个时间点"];
    bits.push(hard ? hard + " 处重叠" : (tight ? tight + " 处偏紧" : "衔接未见冲突"));
    if (hard && tight) bits.push(tight + " 处偏紧");
    if (soft) bits.push(soft + " 处待确认");
    if (p.untimedCount) bits.push(p.untimedCount + " 项时段待定");
    $("spStats").textContent = bits.join(" · ");
  }

  function showDetail(i){
    var p = state.prepared;
    if (!p) return;
    var d = p.days[state.day], s = d.stops[i];
    if (!s) return;
    var gap = M.gapText(s);
    var gapCls = s.conflict === "hard" ? "bad"
      : (s.conflict === "soft" || (s.gap != null && s.gap >= 0 && s.gap < 30) ? "warn" : "");
    /* 本段的 gap 说的是「距上一段」，下一段撞上本段时它自己会标红，
       但用户点的是这一块，所以这里要把「下一段压过来了」也说出来。 */
    var next = d.stops[i+1];
    var nextNote = "";
    if (next && next.conflict){
      nextNote = '<div class="' + (next.conflict === "hard" ? "bad" : "warn") + '">下一段 ' +
        esc(next.time + " " + next.activity) + ' 与本段重叠 ' + next.overlap + ' 分钟' +
        (next.conflict === "soft" ? "（含未填时长的活动，需人工确认）" : "，请核对") + '</div>';
    }
    var box = $("spDetail");
    box.innerHTML = '<b>' + esc(s.activity) + '</b>　' + esc(s.time + " – " + M.hmEnd(s.end)) +
      '　' + esc(M.KINDS[s.kind].name) + ' · ' + esc(M.durText(s.dur)) +
      (gap ? '<div class="' + gapCls + '">' + esc(gap) + '</div>' : (i === 0 ? '<div>这一天从这里开始。</div>' : '')) +
      nextNote;
    box.hidden = false;
  }

  function renderEmpty(){
    $("spTitle").textContent = "还没有行程";
    $("spMeta").textContent = "让向导排一份，这里就会显示时间轴";
    $("spMore").href = "/itinerary-gantt";
    $("spDays").innerHTML = "";
    $("spDetail").hidden = true;
    $("spStats").textContent = "";
    canvas('<p class="sp-state">还没有可画成时间轴的行程。<br>' +
      '在下面对话框里说一句「帮我排一份三日行程」，生成后回到这里就能看到每天的时间分布。</p>');
  }

  btn.addEventListener("click", function(e){ e.stopPropagation(); toggle(); });

  /* 面板内部的处理要拦下冒泡：切换日期会把按钮重建，等到 document 的
     「点外面就关」逻辑执行时，事件目标已经脱离文档，会被误判成外部点击。 */
  panel.addEventListener("click", function(e){
    var dayBtn = e.target.closest("[data-day]");
    if (dayBtn){
      e.stopPropagation();
      state.day = +dayBtn.dataset.day;
      $("spDetail").hidden = true;
      renderDays(); renderDay();
      return;
    }
    var blk = e.target.closest(".sp-blk");
    if (blk){ e.stopPropagation(); showDetail(+blk.dataset.i); }
  });

  document.addEventListener("click", function(e){
    if (panel.hidden) return;
    /* 目标若已被重渲染移除，contains() 会判成「外部」，这里按内部处理。 */
    if (!e.target || !e.target.isConnected) return;
    if (panel.contains(e.target) || btn.contains(e.target)) return;
    close();
  });

  document.addEventListener("keydown", function(e){
    if (e.key === "Escape" && !panel.hidden){ close(); btn.focus(); return; }
    if ((e.key === "Enter" || e.key === " ") && e.target.classList &&
        e.target.classList.contains("sp-blk")){
      e.preventDefault();
      showDetail(+e.target.dataset.i);
    }
  });
})();
