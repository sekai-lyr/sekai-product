/* 行程时间轴的纯计算层：按天分组、排序、衔接判定、色块分类。
   独立页面（itinerary-gantt.html）与对话页顶栏的日程面板共用这一份，
   避免两处各算一遍，出现「同一份行程、两个结论」。 */
(function(){
  "use strict";

  var KINDS = {
    rail:{name:"高铁 / 火车"},
    flight:{name:"航班"},
    local:{name:"市内交通 / 住宿"},
    sight:{name:"游览"},
    meal:{name:"餐饮"}
  };

  /* 分类只决定颜色，不参与任何结论；推断顺序：交通方式优先，其次按活动词判定。 */
  var RE_RAIL = /(高铁|动车|火车|列车|城际|铁路|二等座|一等座|硬卧|软卧|硬座|普速)/;
  var RE_FLIGHT = /(飞机|航班|航空|起飞|登机|经济舱|商务舱|头等舱)/;
  var RE_MEAL = /(早餐|午餐|晚餐|夜宵|用餐|餐|饭|火锅|面|小吃|咖啡|茶|烧烤|甜品|奶茶|食堂|酒吧)/;
  var RE_SIGHT = /(景区|景点|公园|博物馆|纪念馆|美术馆|展览|古城|古镇|古街|寺|庙|街|巷|坊|广场|塔|宫|园|观景|游览|观光|徒步|拍摄|拍照|夜景|温泉|滑雪|演出|基地|湖|山|江|海|岛|楼|阁|祠)/;
  var RE_LOCAL = /(地铁|公交|大巴|打车|出租|包车|步行|骑行|自驾|摆渡|接驳|网约车|专车|酒店|民宿|入住|退房|值机|托运|安检|寄存|返程|回家|送机|接机)/;

  function kindOf(activity, transport){
    var a = String(activity || ""), t = String(transport || "");
    if (RE_RAIL.test(a) || RE_RAIL.test(t)) return "rail";
    if (RE_FLIGHT.test(a) || RE_FLIGHT.test(t)) return "flight";
    if (RE_MEAL.test(a)) return "meal";
    if (RE_SIGHT.test(a)) return "sight";
    if (RE_LOCAL.test(a) || RE_LOCAL.test(t)) return "local";
    return "local";
  }

  /** 只认 HH:mm 或 H:mm；空串、null、"待定" 一律返回 null，不猜时间。 */
  function toMin(t){
    var m = /^(\d{1,2}):(\d{2})$/.exec(String(t == null ? "" : t).trim());
    if (!m || +m[1] > 23 || +m[2] > 59) return null;
    var v = (+m[1]) * 60 + (+m[2]);
    return (v >= 0 && v < 24*60) ? v : null;
  }
  function pad(n){ return n < 10 ? "0" + n : "" + n; }
  function hm(m){ return pad(Math.floor(m/60)) + ":" + pad(m%60); }
  /** 跨零点的结束时间写「次日 00:30」，不出现 25:00 这种刻度。 */
  function hmEnd(m){ return m >= 24*60 ? "次日 " + hm(m - 24*60) : hm(m); }
  function durText(m){
    if (m == null) return "未填时长";
    if (m < 60) return m + " 分钟";
    var h = Math.floor(m/60), r = m%60;
    return r ? h + " 小时 " + r + " 分" : h + " 小时";
  }
  function dateLabel(s){
    var d = new Date(s + "T00:00:00");
    if (isNaN(d.getTime())) return s;
    return (d.getMonth()+1) + "月" + d.getDate() + "日";
  }
  var WD = ["周日","周一","周二","周三","周四","周五","周六"];

  /**
   * 把接口返回的扁平 stops 整理成按天分组的结构。
   *
   * <p>衔接规则与后端 ItineraryService.gapNote 保持一致：上一段结束到下一段开始，
   * 小于 0 为重叠、小于 30 分钟为偏紧、其余为空档。未填时长的活动按 60 分钟画，
   * 但若重叠涉及这类示意值，只降级为「待确认」，不当成真实冲突。
   */
  function buildTrip(trip){
    var groups = {}, order = [];
    (trip.stops || []).forEach(function(st){
      var d = String(st.date || "").slice(0, 10);
      if (!d) return;
      if (!groups[d]){ groups[d] = []; order.push(d); }
      groups[d].push(st);
    });
    order.sort();

    var days = order.map(function(dateStr){
      var raw = groups[dateStr].slice().sort(function(a, b){
        var ta = toMin(a.time), tb = toMin(b.time);
        if (ta == null && tb == null) return 0;
        if (ta == null) return 1;
        if (tb == null) return -1;
        return ta - tb;
      });
      var timed = [], untimed = [];
      raw.forEach(function(st){
        var start = toMin(st.time);
        var item = {
          time: start == null ? null : String(st.time).trim(),
          activity: st.activity || "（未命名活动）",
          dur: (st.durationMinutes == null ? null : Number(st.durationMinutes)),
          kind: kindOf(st.activity, st.transport),
          note: st.transport || "",
          start: start,
          end: start == null ? null : start + (st.durationMinutes == null ? 60 : Number(st.durationMinutes)),
          unknown: st.durationMinutes == null,
          conflict: null, overlap: 0, gap: null
        };
        if (start == null) untimed.push(item); else timed.push(item);
      });
      var latestEnd = null;
      timed.forEach(function(s){
        var p = latestEnd;
        if (!latestEnd || s.end > latestEnd.end) latestEnd = s;
        if (!p) return;
        var overlap = p.end - s.start;
        if (overlap > 0){
          s.overlap = overlap;
          s.conflict = (p.unknown || s.unknown) ? "soft" : "hard";
        }
        s.gap = s.start - p.end;
      });
      var d0 = new Date(dateStr + "T00:00:00");
      return {
        date: dateStr,
        weekday: isNaN(d0.getTime()) ? "" : WD[d0.getDay()],
        weekend: !isNaN(d0.getTime()) && (d0.getDay() === 0 || d0.getDay() === 6),
        label: dateLabel(dateStr),
        stops: timed,
        untimed: untimed
      };
    });

    var all = days.reduce(function(a, d){ return a.concat(d.stops); }, []);
    var minS = all.length ? Math.min.apply(null, all.map(function(s){ return s.start; })) : 6*60;
    var maxE = all.length ? Math.max.apply(null, all.map(function(s){ return s.end; })) : 22*60;
    var axS = Math.min(6*60, Math.floor(minS/60)*60);
    var axE = Math.max(22*60, Math.min(24*60, Math.ceil(maxE/60)*60));
    return {trip: trip, days: days, all: all, axS: axS, axE: axE,
            untimedCount: days.reduce(function(n, d){ return n + d.untimed.length; }, 0)};
  }

  /** 一段衔接的中文说明，独立页详情卡与日程面板共用。 */
  function gapText(s){
    if (!s || s.gap == null) return "";
    if (s.conflict === "hard") return "与上一段重叠 " + s.overlap + " 分钟，请核对";
    if (s.conflict === "soft") return "与上一段重叠约 " + s.overlap + " 分钟，但含未填时长的活动，需人工确认";
    if (s.gap < 30) return "距上一段仅 " + s.gap + " 分钟衔接，估算偏紧（含进出站/步行），建议留 45 分钟以上";
    return "距上一段 " + s.gap + " 分钟空档（估算，未计排队与换乘绕行）";
  }

  window.ItineraryModel = {
    KINDS: KINDS, kindOf: kindOf, toMin: toMin, pad: pad, hm: hm, hmEnd: hmEnd,
    durText: durText, dateLabel: dateLabel, weekdays: WD, buildTrip: buildTrip, gapText: gapText
  };
})();
