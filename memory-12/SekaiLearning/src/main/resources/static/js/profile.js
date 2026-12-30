(function() {
    async function api(url, options) {
        const res = await fetch(url, options);
        if (res.status === 401) {
            window.location.href = '/login';
            throw new Error('未登录');
        }
        return res.json();
    }

    loadProfile();
    loadAchievements();
    loadCoinLogs();

    async function loadProfile() {
        try {
            const data = await api('/api/auth/me');
            if (data.success) {
                const user = data.data;
                document.getElementById('profileNickname').textContent = user.nickname || user.username;
                document.getElementById('profileUsername').textContent = '@' + user.username;
                document.getElementById('navCoins').textContent = user.coins || 0;
                document.getElementById('navLevel').textContent = user.level || 1;
                document.getElementById('pstatLevel').textContent = user.level || 1;
                document.getElementById('pstatExp').textContent = user.expPoints || 0;
                document.getElementById('pstatCoins').textContent = user.coins || 0;
                document.getElementById('pstatStreak').textContent = user.streakDays || 0;

                const expIntoLevel = user.expIntoLevel || 0;
                const expForNext = user.expForNextLevel || 100;
                document.getElementById('expText').textContent = `${expIntoLevel} / ${expForNext} EXP`;
                const pct = Math.min((expIntoLevel / expForNext) * 100, 100);
                document.getElementById('expFill').style.width = pct + '%';
            }
        } catch (e) {
            console.error('Failed to load profile:', e);
        }
    }

    async function loadAchievements() {
        try {
            const data = await api('/api/achievement/me');
            if (data.success) {
                renderAchievements(data.data || []);
            }
        } catch (e) {
            console.error('Failed to load achievements:', e);
        }
    }

    async function loadCoinLogs() {
        const list = document.getElementById('coinLogList');
        try {
            const data = await api('/api/user/coins');
            const logs = data.success ? (data.data || []) : [];
            if (logs.length === 0) {
                list.innerHTML = '<div class="empty-hint">暂无记录</div>';
                return;
            }
            list.innerHTML = logs.map(log => `
                <div class="coin-log-item">
                    <span class="coin-reason">${escapeHtml(log.reason || '金币变动')} · ${(log.createdAt || '').substring(0, 10)}</span>
                    <span class="coin-amount ${log.amount >= 0 ? 'coin-positive' : 'coin-negative'}">${log.amount >= 0 ? '+' : ''}${log.amount}</span>
                </div>
            `).join('');
        } catch (e) {
            list.innerHTML = '<div class="empty-hint">流水加载失败</div>';
        }
    }

    function renderAchievements(achievements) {
        const grid = document.getElementById('achievementsGrid');
        if (achievements.length === 0) {
            grid.innerHTML = '<div class="empty-hint">暂无成就</div>';
            return;
        }
        grid.innerHTML = achievements.map(a => `
            <div class="achievement-card ${a.unlocked ? 'unlocked' : ''}">
                <div class="ach-icon">${a.icon || '🏆'}</div>
                <div class="ach-info">
                    <div class="ach-name">${escapeHtml(a.name)}</div>
                    <div class="ach-desc">${escapeHtml(a.description)}</div>
                </div>
            </div>
        `).join('');
    }

    window.logout = async function() {
        try {
            await fetch('/api/auth/logout', { method: 'POST' });
        } catch (e) {
            // 忽略登出异常
        }
        sessionStorage.clear();
        window.location.href = '/login';
    };

    function escapeHtml(str) {
        if (!str) return '';
        return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
})();
