/*
 * 系统状态看板前端逻辑。
 *
 * 四个只读接口并发拉取，任一失败不影响其它区块渲染——这与后端「Redis 挂了不阻断服务」
 * 是同一个原则：看板本身也要能局部降级。
 */
(function () {
  'use strict';

  var refreshTimer = null;

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function text(id, value) {
    var el = document.getElementById(id);
    if (el) el.textContent = value == null || value === '' ? '—' : String(value);
  }

  function setTag(key, status) {
    var el = document.querySelector('.st-tag[data-key="' + key + '"]');
    if (!el) return;
    el.textContent = status || '—';
    el.dataset.s = status || '';
  }

  async function getJson(url, options) {
    var response = await fetch(url, Object.assign({ credentials: 'same-origin' }, options || {}));
    var body = null;
    try { body = await response.json(); } catch (error) { body = null; }
    return { ok: response.ok, status: response.status, body: body };
  }

  /* ---------------- 总体徽章 ---------------- */

  function renderBadge(state, label) {
    var badge = document.getElementById('stBadge');
    badge.dataset.state = state;
    badge.querySelector('.st-badge-text').textContent = label;
  }

  function describeState(state) {
    switch (state) {
      case 'UP': return '全部组件正常';
      case 'DEGRADED': return '服务可用 · 缓存已降级';
      case 'DOWN': return '数据库不可用 · 服务中断';
      case 'ERROR': return '健康检查不可达';
      default: return '检测中…';
    }
  }

  /* ---------------- /api/health ---------------- */

  function renderHealth(result) {
    document.getElementById('rawHealth').textContent =
      result.body ? JSON.stringify(result.body, null, 2) : '（无响应）';

    if (!result.body) {
      renderBadge('ERROR', describeState('ERROR'));
      document.getElementById('stTitle').textContent = '系统状态 · 接口不可达';
      text('appName', '—');
      return;
    }

    var body = result.body;
    var state = body.status || 'DOWN';
    renderBadge(state, String(state) + ' · ' + describeState(state));
    document.getElementById('stTitle').textContent =
      state === 'UP' ? '系统状态 · 全部正常' : '系统状态 · ' + state;

    text('appName', body.app);
    text('appProfiles', body.profiles);
    text('appPort', body.port);
    text('appTime', body.time);
    setTag('app', 'UP');

    var components = body.components || {};
    var mysql = components.mysql || {};
    var redis = components.redis || {};

    setTag('mysql', mysql.status);
    text('mysqlStatus', mysql.status);
    text('mysqlDb', mysql.database);
    text('mysqlLatency', mysql.latencyMs == null ? '—' : mysql.latencyMs + ' ms');
    text('mysqlError', mysql.error);

    setTag('redis', redis.status);
    text('redisStatus', redis.status);
    text('redisPing', redis.ping);
    text('redisLatency', redis.latencyMs == null ? '—' : redis.latencyMs + ' ms');
    text('redisError', redis.error);

    // 降级提示：把「为什么 DEGRADED 还能用」直接写进 meta，答辩时不靠嘴解释
    var meta = [];
    meta.push('HTTP ' + result.status);
    if (state === 'DEGRADED') {
      meta.push('Redis 不可用 → 缓存退回内存，对话继续可用');
    }
    if (state === 'DOWN') {
      meta.push('数据库不可用 → 返回 503，便于负载均衡摘除');
    }
    document.getElementById('stMeta').innerHTML = meta
      .map(function (item) { return '<span>' + esc(item) + '</span>'; }).join('');
  }

  /* ---------------- /api/ai/knowledge ---------------- */

  function renderKnowledge(result) {
    var raw = document.getElementById('rawKnowledge');
    raw.textContent = result.body ? JSON.stringify(result.body, null, 2) : '（无响应）';
    if (!result.body) return;

    var data = result.body;
    var total = 0;
    ['travel'].forEach(function (domain) {
      var card = document.querySelector('.st-kb-card[data-domain="' + domain + '"]');
      var value = Number(data[domain]);
      if (isNaN(value)) value = 0;
      total += value;
      if (card) card.querySelector('b').textContent = value.toLocaleString('zh-CN');
    });
    // 接口可能带额外键，未被上面三域覆盖的一并计入合计
    Object.keys(data).forEach(function (key) {
      if (['travel'].indexOf(key) >= 0) return;
      var extra = Number(data[key]);
      if (!isNaN(extra)) total += extra;
    });
    var totalCard = document.querySelector('.st-kb-card.total b');
    if (totalCard) totalCard.textContent = total.toLocaleString('zh-CN');
  }

  /* ---------------- /api/ai/tools/registered ---------------- */

  function renderTools(results) {
    var labels = ['远行向导'];
    // catalog 是权威清单：注册表里还有 7 个衣食住行工具不在 /tools/registered 的旧口径里，
    // 看板只贴 registered.total 会让人以为「提示词说的订票工具根本不存在」。这里以 catalog 为准。
    var catalog = results[1] && results[1].body && results[1].body.data ? results[1].body.data : null;
    var cards = document.querySelectorAll('.st-tool-card');
    results.forEach(function (result, index) {
      var card = cards[index];
      if (!card) return;
      var total = result.body && typeof result.body.total === 'number' ? result.body.total : null;
      if (catalog && index === 0 && typeof catalog.total === 'number') total = catalog.total;
      var b = card.querySelector('b');
      var span = card.querySelector('span');
      if (total == null) { b.textContent = '—'; return; }
      b.textContent = total;
      if (index === 0) {
        span.textContent = labels[index] + ' · 能力清单工具';
        card.title = catalog
          ? '其中对旅行助手可见 ' + catalog.visible + ' 个；分组：' + Object.keys(catalog.groups || {}).length + ' 类'
          : '';
      }
    });
  }

  /* ---------------- /api/search/usage ---------------- */

  function renderUsage(result) {
    var raw = document.getElementById('rawUsage');
    raw.textContent = result.body ? JSON.stringify(result.body, null, 2) : '（无响应）';
    if (!result.body || !result.body.usage) {
      document.getElementById('stChannels').innerHTML =
        '<div class="ch-empty">检索用量接口未返回数据（该通道可能未配置 Key）。</div>';
      return;
    }
    var usage = result.body.usage;
    text('usageRequests', usage.requests);
    text('usageCache', usage.cacheHitRate == null ? '—'
      : (Number(usage.cacheHitRate) * 100).toFixed(1) + '%');
    text('usageCalls', usage.totalCalls);
    text('usageCost', usage.totalCostYuan == null ? '—'
      : Number(usage.totalCostYuan).toFixed(3));

    var channels = Array.isArray(usage.channels) ? usage.channels : [];
    if (!channels.length) {
      document.getElementById('stChannels').innerHTML =
        '<div class="ch-empty">今日暂无检索调用记录。</div>';
      return;
    }
    var head = '<div class="ch-row head"><span>通道</span><span class="ch-num">调用</span>'
      + '<span class="ch-num">成功</span><span class="ch-num">平均耗时</span>'
      + '<span class="ch-num">估算花费</span></div>';
    var rows = channels.map(function (channel) {
      return '<div class="ch-row">'
        + '<span class="ch-name">' + esc(channel.channel) + '</span>'
        + '<span class="ch-num">' + esc(channel.calls) + '</span>'
        + '<span class="ch-num">' + esc(channel.succeeded) + '</span>'
        + '<span class="ch-num">' + esc(channel.avgLatencyMs) + ' ms</span>'
        + '<span class="ch-num">' + (channel.costYuan == null ? '—'
          : Number(channel.costYuan).toFixed(3)) + ' 元</span>'
        + '</div>';
    }).join('');
    document.getElementById('stChannels').innerHTML = head + rows;
  }

  /* ---------------- 主流程 ---------------- */

  async function refresh() {
    var button = document.getElementById('stRefresh');
    button.disabled = true;
    button.textContent = '检测中…';
    renderBadge('pending', '检测中…');

    var stamp = new Date();
    document.getElementById('stStamp').textContent =
      '本次检测 ' + stamp.toLocaleTimeString('zh-CN');
    document.getElementById('stFootTime').textContent =
      '页面打开于 ' + stamp.toLocaleString('zh-CN');

    var results = await Promise.all([
      getJson('/api/health').catch(function (e) { return { ok: false, status: 0, body: null, error: e }; }),
      getJson('/api/ai/knowledge').catch(function () { return { ok: false, body: null }; }),
      getJson('/api/search/usage').catch(function () { return { ok: false, body: null }; }),
      getJson('/api/ai/tools/registered?assistant=travel').catch(function () { return { ok: false, body: null }; }),
      getJson('/api/ai/tools/catalog?assistant=travel').catch(function () { return { ok: false, body: null }; })
    ]);

    renderHealth(results[0]);
    renderKnowledge(results[1]);
    renderUsage(results[2]);
    renderTools([results[3], results[4]]);

    button.disabled = false;
    button.textContent = '重新检测';
  }

  function bindAuto() {
    var el = document.getElementById('stAuto');
    el.style.cursor = 'pointer';
    el.title = '点击切换每 30 秒自动检测';
    el.addEventListener('click', function () {
      if (refreshTimer) {
        clearInterval(refreshTimer);
        refreshTimer = null;
        el.textContent = '自动刷新：关闭';
      } else {
        refreshTimer = setInterval(refresh, 30000);
        el.textContent = '自动刷新：每 30 秒';
      }
    });
  }

  async function boot() {
    try {
      var me = await getJson('/api/auth/me');
      // 健康检查端点本身公开，但页面按登录态要求与其它页一致
      if (!me.body || me.body.code !== 200) { window.location.href = '/login'; return; }
    } catch (error) {
      window.location.href = '/login';
      return;
    }
    document.getElementById('stRefresh').addEventListener('click', refresh);
    bindAuto();
    refresh();
  }

  boot();
})();
