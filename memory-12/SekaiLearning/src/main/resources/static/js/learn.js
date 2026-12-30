(function() {
    async function api(url, options) {
        const res = await fetch(url, options);
        if (res.status === 401) {
            window.location.href = '/login';
            throw new Error('未登录');
        }
        return res.json();
    }

    loadUserData();
    loadDailyTasks();

    async function loadUserData() {
        try {
            const data = await api('/api/auth/me/stats');
            if (data.success) {
                const stats = data.data;

                animateNumber('navCoins', stats.coins || 0);
                animateNumber('navLevel', stats.level || 1);
                animateNumber('statLevel', stats.level || 1);
                animateNumber('statExp', stats.expPoints || 0);
                animateNumber('statStreak', stats.streakDays || 0);

                const expIntoLevel = stats.expIntoLevel || 0;
                const expForNext = stats.expForNextLevel || 100;
                document.getElementById('expProgress').textContent = `${expIntoLevel} / ${expForNext}`;
                const pct = Math.min((expIntoLevel / expForNext) * 100, 100);

                setTimeout(() => {
                    document.getElementById('expBarFill').style.width = pct + '%';
                }, 300);
            }
        } catch (e) {
            console.error('Failed to load user data:', e);
        }

        try {
            const data = await api('/api/paper/me');
            if (data.success) {
                animateNumber('statPapers', (data.data || []).length);
            }
        } catch (e) {
            console.error('Failed to load papers:', e);
        }
    }

    async function loadDailyTasks() {
        const list = document.getElementById('tasksList');
        try {
            const data = await api('/api/daily-task/today');
            if (!data.success) throw new Error(data.message || '加载失败');
            const tasks = data.data || [];
            if (tasks.length === 0) {
                list.innerHTML = '<div class="empty-hint">暂无任务</div>';
                return;
            }
            list.innerHTML = tasks.map(t => `
                <div class="task-item ${t.done ? 'task-done' : ''}">
                    <span class="task-icon">${t.icon || '⭐'}</span>
                    <span class="task-text">${escapeHtml(t.title)}${t.done ? ' ✅' : ''}</span>
                    <span class="task-reward">${t.reward > 0 ? '+' + t.reward + ' EXP' : '今日目标'}</span>
                </div>
            `).join('');
        } catch (e) {
            list.innerHTML = '<div class="empty-hint">任务加载失败</div>';
        }
    }

    function escapeHtml(str) {
        return String(str == null ? '' : str)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function animateNumber(elementId, target) {
        const el = document.getElementById(elementId);
        if (!el) return;

        const current = parseInt(el.textContent) || 0;
        if (current === target) return;

        const duration = 800;
        const startTime = performance.now();

        function update(now) {
            const elapsed = now - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            const value = Math.round(current + (target - current) * eased);
            el.textContent = value;

            if (progress < 1) {
                requestAnimationFrame(update);
            }
        }

        requestAnimationFrame(update);
    }

    window.showCheckin = function() {
        document.getElementById('checkinModal').style.display = 'flex';
    };

    window.hideCheckin = function() {
        const modal = document.getElementById('checkinModal');
        modal.style.opacity = '0';
        setTimeout(() => {
            modal.style.display = 'none';
            modal.style.opacity = '';
        }, 200);
    };

    window.doCheckin = async function() {
        const btn = document.querySelector('.checkin-confirm-btn');
        btn.disabled = true;
        btn.textContent = '处理中...';

        try {
            const data = await api('/api/user/checkin', { method: 'POST' });
            if (data.success && data.data.success) {
                btn.textContent = '✅ 已打卡！';
                btn.style.background = 'linear-gradient(135deg, var(--sage), var(--blue))';
                if (window.showMotionToast) window.showMotionToast('今日签到完成，金币已到账');

                animateNumber('navCoins', data.data.totalCoins);

                setTimeout(() => {
                    hideCheckin();
                    btn.disabled = false;
                    btn.textContent = '确认';
                    btn.style.background = '';
                    loadUserData();
                    loadDailyTasks();
                }, 1000);
            } else {
                if (window.showMotionToast) window.showMotionToast(data.data.message || '签到失败', 'error');
                else alert(data.data.message || '签到失败');
                btn.disabled = false;
                btn.textContent = '确认';
                hideCheckin();
            }
        } catch (e) {
            if (window.showMotionToast) window.showMotionToast('签到失败，请稍后重试', 'error');
            else alert('签到失败，请稍后重试');
            btn.disabled = false;
            btn.textContent = '确认';
        }
    };

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            hideCheckin();
        }
    });
})();
