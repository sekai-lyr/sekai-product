const state = {
    logType: 'all',
    level: '',
    keyword: '',
    autoScroll: true,
    logs: [],
    sse: null,
    reconnectTimer: null
};

const TYPE_LABEL = {
    lidar: '雷达',
    nav: '导航',
    usb: '串口',
    autoaim: '自瞄',
    system: '系统'
};

const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));

function escapeHtml(s) {
    if (s === null || s === undefined) return '';
    return String(s)
        .replaceAll('&', '&amp;').replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

async function api(url, options = {}) {
    const resp = await fetch(url, {
        headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
        ...options
    });
    const json = await resp.json();
    if (!resp.ok || !json.ok) throw new Error(json.message || `HTTP ${resp.status}`);
    return json;
}

function toast(msg, kind = 'ok') {
    const el = document.createElement('div');
    el.className = `toast ${kind}`;
    el.textContent = msg;
    $('#toastBox').prepend(el);
    setTimeout(() => el.remove(), 3500);
}

/* ==================== 加载日志与统计 ==================== */
async function loadLogs() {
    try {
        const params = new URLSearchParams({ limit: '200' });
        if (state.logType && state.logType !== 'all') params.set('logType', state.logType);
        if (state.level) params.set('level', state.level);
        if (state.keyword) params.set('keyword', state.keyword);

        const res = await api('/api/logs?' + params.toString());
        // Backend returns newest-first; reverse so terminal reads top->bottom with newest at bottom
        state.logs = (res.data || []).slice().reverse();

        const src = $('#sourceTag');
        src.textContent = res.fromCache ? 'Redis 缓存' : 'MySQL 查询';
        src.className = `src-tag ${res.fromCache ? 'cache' : 'db'}`;

        renderConsole();
    } catch (e) {
        toast('加载日志失败: ' + e.message, 'err');
    }
}

async function loadStats() {
    try {
        const [logStatsRes, sumRes] = await Promise.all([
            api('/api/logs/stats'),
            api('/api/dashboard/summary')
        ]);
        const st = logStatsRes.data || {};
        $('#cnt-all').textContent = st.total ?? 0;
        const byType = st.byType || {};
        ['lidar', 'nav', 'usb', 'autoaim', 'system'].forEach(t => {
            const el = $(`#cnt-${t}`);
            if (el) el.textContent = byType[t] ?? 0;
        });
        const byLevel = st.byLevel || {};
        ['ERROR', 'WARN', 'INFO', 'DEBUG'].forEach(lv => {
            const el = $(`#lv-${lv}`);
            if (el) el.textContent = byLevel[lv] ?? 0;
        });

        const mysql = sumRes.data?.mysql || {};
        const redis = sumRes.data?.redis || {};
        const mChip = $('#chipMysql');
        mChip.textContent = mysql.connected ? `MySQL ${mysql.latencyMs}ms` : 'MySQL 断开';
        mChip.className = `infra-chip ${mysql.connected ? 'ok' : 'bad'}`;
        const rChip = $('#chipRedis');
        rChip.textContent = redis.connected ? `Redis ${redis.pingLatencyMs}ms` : 'Redis 断开';
        rChip.className = `infra-chip ${redis.connected ? 'ok' : 'bad'}`;
    } catch (e) {
        console.error(e);
    }
}

function matchesCurrentFilter(item) {
    if (state.logType !== 'all' && item.logType !== state.logType) return false;
    if (state.level && item.level !== state.level) return false;
    if (state.keyword) {
        const kw = state.keyword.toLowerCase();
        const hay = `${item.message || ''} ${item.source || ''} ${item.detail || ''}`.toLowerCase();
        if (!hay.includes(kw)) return false;
    }
    return true;
}

function buildLogRowHtml(item) {
    const lv = item.level || 'INFO';
    const type = item.logType || 'system';
    const typeText = TYPE_LABEL[type] || type;
    const ts = String(item.createdAt || '').slice(11, 23) || String(item.createdAt || '');
    const detailText = item.detail
        ? item.detail
        : `完整时间: ${item.createdAt || '--'} | 类型: ${type} | 级别: ${lv} | 来源: ${item.source || '--'}`;

    return `
        <div class="log-row lv-${escapeHtml(lv)}" onclick="this.classList.toggle('expanded')">
            <div class="log-line">
                <span class="log-ts">${escapeHtml(ts)}</span>
                <span class="log-badge lv-tag-${escapeHtml(lv)}">${escapeHtml(lv)}</span>
                <span class="log-badge type-tag-${escapeHtml(type)}">${escapeHtml(typeText)}</span>
                <span class="log-src">[${escapeHtml(item.source || type)}]</span>
                <span class="log-msg">${escapeHtml(item.message || '')}</span>
            </div>
            <div class="log-detail">${escapeHtml(detailText)}</div>
        </div>
    `;
}

function renderConsole() {
    const box = $('#logConsole');
    $('#visibleCount').textContent = state.logs.length;
    if (!state.logs.length) {
        box.innerHTML = '<div class="log-empty">当前筛选条件下暂无日志。点右上角「发一组测试日志」或启动小电脑上报，日志就会在这里实时滚屏。</div>';
        return;
    }
    box.innerHTML = state.logs.map(buildLogRowHtml).join('');
    if (state.autoScroll) {
        box.scrollTop = box.scrollHeight;
    }
}

function appendLiveLog(item) {
    // Update badge counts optimistically
    const inc = (sel) => {
        const el = $(sel);
        if (el) el.textContent = (Number(el.textContent) || 0) + 1;
    };
    inc('#cnt-all');
    inc(`#cnt-${item.logType}`);
    inc(`#lv-${item.level}`);

    if (!matchesCurrentFilter(item)) return;

    const box = $('#logConsole');
    if (state.logs.length === 0) box.innerHTML = '';

    state.logs.push(item);
    if (state.logs.length > 500) {
        state.logs.shift();
        if (box.firstElementChild) box.firstElementChild.remove();
    }

    box.insertAdjacentHTML('beforeend', buildLogRowHtml(item));
    $('#visibleCount').textContent = state.logs.length;

    if (state.autoScroll) {
        box.scrollTop = box.scrollHeight;
    }
}

/* ==================== SSE 实时推送 ==================== */
function connectSse() {
    if (state.sse) state.sse.close();
    const es = new EventSource('/api/stream/events');
    state.sse = es;

    es.addEventListener('connected', () => {
        $('#sseDot').classList.remove('off');
        $('#sseText').classList.remove('off');
        $('#sseText').textContent = '实时推送中';
    });

    es.addEventListener('log', (e) => {
        try {
            const ev = JSON.parse(e.data);
            if (ev.payload) appendLiveLog(ev.payload);
        } catch (err) {
            console.error(err);
        }
    });

    es.onerror = () => {
        $('#sseDot').classList.add('off');
        $('#sseText').classList.add('off');
        $('#sseText').textContent = '重连中...';
        es.close();
        clearTimeout(state.reconnectTimer);
        state.reconnectTimer = setTimeout(connectSse, 2500);
    };
}

/* ==================== 交互事件 ==================== */
function formatPlainLines() {
    return state.logs.map(l =>
        `${l.createdAt || ''} [${l.level}] [${l.logType}] [${l.source}] ${l.message}${l.detail ? ' | ' + l.detail : ''}`
    ).join('\n');
}

function bindEvents() {
    $$('.type-tab').forEach(btn => {
        btn.addEventListener('click', () => {
            state.logType = btn.dataset.type;
            $$('.type-tab').forEach(b => b.classList.toggle('active', b === btn));
            loadLogs();
        });
    });

    $$('.lv-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            state.level = btn.dataset.level;
            $$('.lv-btn').forEach(b => b.classList.toggle('active', b === btn));
            loadLogs();
        });
    });

    $('#searchInput').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            state.keyword = e.target.value.trim();
            loadLogs();
        }
    });

    $('#btnRefresh').addEventListener('click', () => {
        state.keyword = $('#searchInput').value.trim();
        loadLogs();
        loadStats();
    });

    $('#btnAutoScroll').addEventListener('click', () => {
        state.autoScroll = !state.autoScroll;
        const btn = $('#btnAutoScroll');
        btn.classList.toggle('active', state.autoScroll);
        btn.textContent = state.autoScroll ? '⬇ 自动跟新：开' : '⏸ 自动跟新：已暂停';
        if (state.autoScroll) {
            const box = $('#logConsole');
            box.scrollTop = box.scrollHeight;
        }
    });

    $('#btnCopyLogs').addEventListener('click', async () => {
        const text = formatPlainLines();
        if (!text) return toast('当前屏幕没有日志', 'err');
        try {
            await navigator.clipboard.writeText(text);
            toast(`已复制 ${state.logs.length} 条日志`, 'ok');
        } catch {
            toast('复制失败，请手动选中复制', 'err');
        }
    });

    $('#btnExportLogs').addEventListener('click', () => {
        const text = formatPlainLines();
        if (!text) return toast('当前没有可导出的日志', 'err');
        const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `sentry-${state.logType}-${new Date().toISOString().slice(0, 19).replaceAll(':', '-')}.log`;
        a.click();
        URL.revokeObjectURL(url);
        toast('已导出 .log 日志文件', 'ok');
    });

    $('#btnClearLogs').addEventListener('click', async () => {
        if (!confirm('确认清空 MySQL 和 Redis 里的全部历史日志？')) return;
        try {
            const res = await api('/api/logs', { method: 'DELETE' });
            state.logs = [];
            renderConsole();
            loadStats();
            toast(`已清空 ${res.data.removed} 条日志`, 'ok');
        } catch (e) {
            toast(e.message, 'err');
        }
    });

    $('#btnEmitDemo').addEventListener('click', async () => {
        const batch = [
            { logType: 'lidar', level: 'INFO', source: 'sentry-lidar', message: 'ping=OK cloud=10.0Hz scan=10.0Hz 最近障碍=0.82m(-148°)' },
            { logType: 'nav', level: 'INFO', source: 'sentry-nav2', message: 'state=NAVIGATING odom=10.0Hz pos=(0.15,-0.04,3.2°) cmd=(vx=0.18,wz=0.15)' },
            { logType: 'usb', level: 'ERROR', source: 'sentry-usb', message: '/big_yaw/joint_states 断流 > 1.0s，当前 0.0Hz', detail: '请检查 /dev/ttyACM0 串口接线或大转盘供电' },
            { logType: 'autoaim', level: 'WARN', source: 'sentry-autoaim', message: '/autoaim/target 帧间最大间隔 168.5ms > 150ms 阈值', detail: 'targetLocked=true targetId=3 dist=2.40m' },
            { logType: 'system', level: 'DEBUG', source: 'sentry-01/sys', message: 'CPU=34.2% MEM=41.0% 本地 MySQL/Redis 同步正常' }
        ];
        try {
            await api('/api/logs/batch', { method: 'POST', body: JSON.stringify(batch) });
            toast('已发送 5 类测试日志（雷达/导航/串口/自瞄/系统）', 'ok');
        } catch (e) {
            toast(e.message, 'err');
        }
    });
}

async function init() {
    bindEvents();
    await Promise.all([loadLogs(), loadStats()]);
    connectSse();
    setInterval(loadStats, 15000);
}

document.addEventListener('DOMContentLoaded', init);
