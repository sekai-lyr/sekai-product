/*
 * 能力中心前端逻辑。
 *
 * 只做三件事：拉三套工具 schema → 合并成一张全量表 → 按当前助手标记可见 / 被裁。
 * 不写业务状态、不缓存到 localStorage：注册表是服务端事实，页面每次打开重新取。
 */
(function () {
  'use strict';

  var ASSISTANTS = [
    { key: 'travel', label: '远行向导' }
  ];

  var state = {
    /** toolName -> { name, description, params: [{name,type,description,required}] } */
    tools: {},
    /** assistantKey -> Set(toolName) */
    visible: {},
    /** assistantKey -> 数量 */
    counts: {},
    /** 当前视图：travel */
    view: 'travel',
    keyword: '',
    onlyDiff: false
  };

  var els = {
    body: document.getElementById('capBody'),
    search: document.getElementById('capSearch'),
    onlyDiff: document.getElementById('capOnlyDiff'),
    hint: document.getElementById('capHint'),
    legend: document.getElementById('capLegend'),
    time: document.getElementById('capTime')
  };

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  /* ---------------- 取数 ---------------- */

  async function fetchSchema(assistant) {
    var response = await fetch('/api/ai/tools/schema?assistant=' + encodeURIComponent(assistant),
      { credentials: 'same-origin' });
    if (!response.ok) throw new Error('schema ' + assistant + ' HTTP ' + response.status);
    var payload = await response.json();
    var list = payload && payload.data ? payload.data : [];
    var names = new Set();
    list.forEach(function (entry) {
      var fn = entry.function || {};
      var name = fn.name;
      if (!name) return;
      names.add(name);
      // 首次出现时记录定义；旅行助手给出的 FunctionDefinition 是同一份，后到的只用补缺
      if (!state.tools[name]) {
        state.tools[name] = {
          name: name,
          description: fn.description || '',
          params: normalizeParams(fn.parameters)
        };
      }
    });
    state.visible[assistant] = names;
    state.counts[assistant] = names.size;
    return names;
  }

  /*
   * 工具清单优先走 catalog：它按「时间 → 天气 → 资料 → 衣食住行 → 提醒 → 识图 → 生成」排好序，
   * 并且带中文用途。catalog 不可用（旧后端）时退回 schema，页面照常能显示，只是顺序与用途缺失。
   */
  async function fetchCatalog(assistant) {
    var response = await fetch('/api/ai/tools/catalog?assistant=' + encodeURIComponent(assistant),
      { credentials: 'same-origin' });
    if (!response.ok) throw new Error('catalog HTTP ' + response.status);
    var payload = await response.json();
    var data = (payload && payload.data) || {};
    var tools = Array.isArray(data.tools) ? data.tools : [];
    if (!tools.length) throw new Error('catalog empty');
    var names = new Set();
    tools.forEach(function (item) {
      if (!item || !item.name) return;
      names.add(item.name);
      state.tools[item.name] = {
        name: item.name,
        group: item.group || '',
        purpose: item.purpose || '',
        order: item.order || 0,
        description: item.description || '',
        params: normalizeParams(item.parameters)
      };
    });
    state.visible[assistant] = names;
    state.counts[assistant] = data.visible != null ? data.visible : names.size;
    return names;
  }

  var GROUP_LABELS = {
    time: '时间与天气', location: '地点定位',
    knowledge: '资料检索', vision: '图片与文件识读',
    plan: '衣食住行查询', care: '提醒与记录',
    media: '图片 / 语音', other: '其他'
  };

  function normalizeParams(schema) {
    var out = [];
    if (!schema || !schema.properties) return out;
    var required = Array.isArray(schema.required) ? schema.required : [];
    Object.keys(schema.properties).forEach(function (key) {
      var prop = schema.properties[key] || {};
      out.push({
        name: key,
        type: prop.type || '—',
        description: prop.description || '',
        required: required.indexOf(key) >= 0
      });
    });
    return out;
  }

  async function fetchKnowledgeCount() {
    try {
      var response = await fetch('/api/ai/knowledge', { credentials: 'same-origin' });
      if (!response.ok) return null;
      var data = await response.json();
      var total = 0;
      Object.keys(data || {}).forEach(function (key) {
        var value = Number(data[key]);
        if (!isNaN(value)) total += value;
      });
      return total || null;
    } catch (error) {
      return null;
    }
  }

  /* ---------------- 统计 ---------------- */

  function unionNames() {
    var union = new Set();
    ASSISTANTS.forEach(function (item) {
      (state.visible[item.key] || new Set()).forEach(function (name) { union.add(name); });
    });
    return union;
  }

  function sharedNames() {
    var lists = ASSISTANTS.map(function (item) { return state.visible[item.key] || new Set(); });
    var shared = new Set();
    lists[0].forEach(function (name) {
      if (lists[1].has(name) && lists[2].has(name)) shared.add(name);
    });
    return shared;
  }

  function renderStats(totalRegistry, knowledgeTotal) {
    document.getElementById('statTotal').textContent = totalRegistry;
    document.getElementById('statShared').textContent = sharedNames().size;
    document.getElementById('statUnion').textContent = unionNames().size;
    document.getElementById('statKnowledge').textContent =
      knowledgeTotal == null ? '—' : knowledgeTotal.toLocaleString('zh-CN');
    ASSISTANTS.forEach(function (item) {
      var id = 'count' + item.key.charAt(0).toUpperCase() + item.key.slice(1);
      var el = document.getElementById(id);
      if (el) el.textContent = state.counts[item.key] + ' 个工具';
    });
    document.getElementById('countAll').textContent = unionNames().size + ' 个去重工具';
  }

  /* ---------------- 渲染：单助手卡片 ---------------- */

  function visibleToolsFor(view) {
    var union = unionNames();
    // catalog 给了 order（时间→天气→资料→衣食住行→提醒→识图→生成）；没有 order 的旧后端退回字典序
    var ordered = Array.from(union).sort(function (a, b) {
      var ta = state.tools[a] || {};
      var tb = state.tools[b] || {};
      var oa = ta.order || 999;
      var ob = tb.order || 999;
      return oa !== ob ? oa - ob : a.localeCompare(b);
    });
    var keyword = state.keyword.trim().toLowerCase();
    return ordered.filter(function (name) {
      var tool = state.tools[name];
      var on = (state.visible[view] || new Set()).has(name);
      if (state.onlyDiff) {
        var count = ASSISTANTS.filter(function (item) {
          return (state.visible[item.key] || new Set()).has(name);
        }).length;
        if (count === 3) return false;
      }
      if (!keyword) return true;
      var haystack = (name + ' ' + (tool ? tool.description + ' ' + (tool.purpose || '') : '')).toLowerCase();
      return haystack.indexOf(keyword) >= 0;
    });
  }

  function renderCards(view) {
    var names = visibleToolsFor(view);
    if (!names.length) {
      els.body.innerHTML = '<div class="cap-loading">没有符合条件的工具。</div>';
      els.legend.hidden = true;
      return;
    }
    var html = names.map(function (name) {
      var tool = state.tools[name] || { name: name, description: '', params: [] };
      var on = (state.visible[view] || new Set()).has(name);
      var paramCount = tool.params.length;
      var rows = tool.params.map(function (param) {
        return '<tr><td>' + esc(param.name) + (param.required ? '<span class="req">*</span>' : '') + '</td>'
          + '<td>' + esc(param.type) + '</td>'
          + '<td>' + esc(param.description) + '</td></tr>';
      }).join('');
      var table = paramCount
        ? '<table class="param-table"><thead><tr><th>参数</th><th>类型</th><th>说明</th></tr></thead><tbody>'
          + rows + '</tbody></table>'
        : '<p style="color:rgba(194,204,213,.6);font-size:12.5px">该工具不接受参数。</p>';
      return '<article class="tool' + (on ? '' : ' off') + '" data-tool="' + esc(name) + '">'
        + '<div class="tool-head">'
        + '<span class="tool-flag ' + (on ? 'on' : 'off') + '">' + (on ? '✓' : '✕') + '</span>'
        + '<span class="tool-name">' + esc(name) + '</span>'
        + (tool.purpose ? '<span class="tool-flag on" style="width:auto;padding:0 6px;font-size:11.5px">'
          + esc(GROUP_LABELS[tool.group] || GROUP_LABELS.other) + '</span>' : '')
        + '<span class="tool-desc">' + esc(tool.purpose || tool.description || '（无描述）') + '</span>'
        + '<span class="tool-params">' + paramCount + ' 参数</span>'
        + '</div>'
        + '<div class="tool-body"><p>' + esc(tool.description || '（无描述）') + '</p>' + table + '</div>'
        + '</article>';
    }).join('');
    els.body.innerHTML = html;
    els.legend.hidden = false;
    els.body.querySelectorAll('.tool-head').forEach(function (head) {
      head.addEventListener('click', function () {
        head.parentElement.classList.toggle('open');
      });
    });
  }

  /* ---------------- 渲染：三助手矩阵 ---------------- */

  function renderMatrix() {
    var names = visibleToolsFor('all');
    if (!names.length) {
      els.body.innerHTML = '<div class="cap-loading">没有符合条件的工具。</div>';
      els.legend.hidden = true;
      return;
    }
    var head = '<tr><th style="min-width:210px">工具</th><th>说明</th>'
      + ASSISTANTS.map(function (item) { return '<th style="text-align:center">' + esc(item.label) + '</th>'; }).join('')
      + '</tr>';
    var rows = names.map(function (name) {
      var tool = state.tools[name] || { description: '' };
      var cells = ASSISTANTS.map(function (item) {
        var on = (state.visible[item.key] || new Set()).has(name);
        return '<td class="cell ' + (on ? 'y' : 'n') + '">' + (on ? '✓' : '✕') + '</td>';
      }).join('');
      return '<tr><td class="tname">' + esc(name) + '</td>'
        + '<td class="tdesc">' + esc(tool.description || '') + '</td>' + cells + '</tr>';
    }).join('');
    var sum = '<tr class="matrix-sum"><td>合计</td><td>可见工具数</td>'
      + ASSISTANTS.map(function (item) {
        return '<td style="text-align:center">' + state.counts[item.key] + '</td>';
      }).join('') + '</tr>';
    els.body.innerHTML = '<div class="matrix"><table><thead>' + head + '</thead><tbody>'
      + rows + sum + '</tbody></table></div>';
    els.legend.hidden = false;
  }

  /* ---------------- 渲染入口 ---------------- */

  function render() {
    if (state.view === 'all') {
      renderMatrix();
    } else {
      renderCards(state.view);
    }
    var shown = els.body.querySelectorAll('.tool, .matrix tbody tr:not(.matrix-sum)').length;
    els.hint.textContent = '显示 ' + shown + ' / ' + unionNames().size + ' 个工具';
  }

  /* ---------------- 事件 ---------------- */

  function bindEvents() {
    document.querySelectorAll('#capSwitch button').forEach(function (button) {
      button.addEventListener('click', function () {
        document.querySelectorAll('#capSwitch button').forEach(function (other) {
          other.setAttribute('aria-selected', String(other === button));
        });
        state.view = button.dataset.assistant;
        render();
      });
    });

    els.search.addEventListener('input', function () {
      state.keyword = els.search.value || '';
      render();
    });

    els.onlyDiff.addEventListener('change', function () {
      state.onlyDiff = els.onlyDiff.checked;
      render();
    });
  }

  /* ---------------- 启动 ---------------- */

  async function boot() {
    try {
      // 未登录直接带回登录页，和其它页面保持一致
      var me = await fetch('/api/auth/me', { credentials: 'same-origin' }).then(function (r) { return r.json(); });
      if (!me || me.code !== 200) { window.location.href = '/login'; return; }
    } catch (error) {
      window.location.href = '/login';
      return;
    }

    try {
      // 先试 catalog（带分组与用途），失败再退回 schema；两次都失败才算真错
      var schemas = await Promise.all(ASSISTANTS.map(function (item) { return fetchCatalog(item.key); }))
        .catch(function () {
          return Promise.all(ASSISTANTS.map(function (item) { return fetchSchema(item.key); }));
        });
      // 注册表总数：取任一助手 schema 的并集，再与不带 assistant 的注册表对照
      var registryResponse = await fetch('/api/ai/tools/registered', { credentials: 'same-origin' });
      var registryTotal = unionNames().size;
      if (registryResponse.ok) {
        var registry = await registryResponse.json();
        if (registry && typeof registry.total === 'number') registryTotal = registry.total;
      }
      renderStats(registryTotal, null);
      render();
      fetchKnowledgeCount().then(function (total) {
        if (total != null) document.getElementById('statKnowledge').textContent = total.toLocaleString('zh-CN');
      });
      els.time.textContent = '读取于 ' + new Date().toLocaleString('zh-CN');
    } catch (error) {
      els.body.innerHTML = '<div class="cap-error">工具注册表读取失败：' + esc(error.message)
        + '<br><span style="font-size:12px;opacity:.75">请确认应用已启动，且当前账号已登录。</span></div>';
    }
  }

  bindEvents();
  boot();
})();
