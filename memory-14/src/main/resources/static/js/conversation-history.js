/* 历史旅程复用主仓聊天渲染，不替换背景、工具和流式响应。 */
(() => {
  const container = document.getElementById('conversationHistory');
  let archived = false;
  let activeMenu = null;
  // 使用页面弹窗，避免浏览器原生提示框固定在窗口顶部。
  function showDialog({title, description, value, danger = false, notice = false, submit}) {
    const previousFocus = document.activeElement;
    const dialog = document.createElement('dialog');
    dialog.className = 'history-dialog';
    dialog.setAttribute('aria-labelledby', 'history-dialog-title');
    dialog.setAttribute('aria-describedby', 'history-dialog-description');
    dialog.innerHTML = `<form novalidate>
      <header><h2 id="history-dialog-title"></h2><button class="history-dialog-close" type="button" aria-label="关闭">×</button></header>
      <p id="history-dialog-description"></p>
      <label class="history-dialog-label" for="history-dialog-input">对话名称</label>
      <input id="history-dialog-input" class="history-dialog-input" maxlength="100" autocomplete="off">
      <p class="history-dialog-error" role="alert" hidden></p>
      <footer><button type="button" class="history-dialog-cancel">取消</button><button type="submit" class="history-dialog-submit"></button></footer>
    </form>`;
    const form = dialog.querySelector('form');
    const input = dialog.querySelector('input');
    const error = dialog.querySelector('.history-dialog-error');
    const confirmButton = dialog.querySelector('.history-dialog-submit');
    const cancelButton = dialog.querySelector('.history-dialog-cancel');
    const closeButton = dialog.querySelector('.history-dialog-close');
    dialog.querySelector('h2').textContent = title;
    dialog.querySelector('#history-dialog-description').textContent = description;
    const editing = value !== undefined;
    input.hidden = !editing;
    dialog.querySelector('label').hidden = !editing;
    input.value = value || '';
    confirmButton.textContent = notice ? '知道了' : danger ? '删除对话' : '保存';
    confirmButton.classList.toggle('is-danger', danger);
    cancelButton.hidden = notice;
    document.body.append(dialog);
    let pending = false;
    const viewport = window.visualViewport;
    function position() {
      dialog.style.left = ((viewport ? viewport.offsetLeft : 0) + (viewport ? viewport.width : innerWidth) / 2) + 'px';
      dialog.style.top = ((viewport ? viewport.offsetTop : 0) + (viewport ? viewport.height : innerHeight) / 2) + 'px';
      dialog.style.maxHeight = Math.max(120, (viewport ? viewport.height : innerHeight) - 32) + 'px';
    }
    return new Promise(resolve => {
      function finish(result) {
        if (pending) return;
        dialog.close();
        dialog.remove();
        window.removeEventListener('resize', position);
        viewport?.removeEventListener('resize', position);
        viewport?.removeEventListener('scroll', position);
        const focus = previousFocus?.isConnected ? previousFocus : container.querySelector('.history-title');
        focus?.focus();
        resolve(result);
      }
      closeButton.onclick = cancelButton.onclick = () => finish(false);
      dialog.addEventListener('cancel', event => { event.preventDefault(); finish(false); });
      dialog.addEventListener('click', event => {
        const rect = dialog.getBoundingClientRect();
        if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) finish(false);
      });
      form.onsubmit = async event => {
        event.preventDefault();
        if (pending) return;
        if (editing && (!input.value.trim() || input.value.trim().length > 100)) {
          error.textContent = '请输入1—100个字符的对话名称';
          error.hidden = false;
          input.setAttribute('aria-invalid', 'true');
          input.focus();
          return;
        }
        error.hidden = true;
        input.removeAttribute('aria-invalid');
        pending = true;
        [confirmButton, cancelButton, closeButton, input].forEach(control => control.disabled = true);
        confirmButton.textContent = '处理中…';
        try {
          if (submit) await submit(input.value.trim());
          pending = false;
          finish(true);
        } catch (failure) {
          pending = false;
          [confirmButton, cancelButton, closeButton, input].forEach(control => control.disabled = false);
          confirmButton.textContent = notice ? '知道了' : danger ? '删除对话' : '保存';
          error.textContent = failure.message || '操作失败，请重试';
          error.hidden = false;
          (editing ? input : confirmButton).focus();
        }
      };
      dialog.showModal();
      position();
      window.addEventListener('resize', position);
      viewport?.addEventListener('resize', position);
      viewport?.addEventListener('scroll', position);
      if (editing) { input.focus(); input.select(); }
      else (notice ? confirmButton : cancelButton).focus();
    });
  }
  function showError(error) {
    return showDialog({title: '操作未完成', description: error.message, notice: true});
  }
  function closeMenu(restoreFocus = false) {
    if (!activeMenu) return;
    const {menu, trigger} = activeMenu;
    menu.remove();
    trigger.setAttribute('aria-expanded', 'false');
    if (restoreFocus && trigger.isConnected) trigger.focus();
    activeMenu = null;
  }
  document.addEventListener('pointerdown', event => {
    if (activeMenu && !activeMenu.menu.contains(event.target) && !activeMenu.trigger.contains(event.target)) closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (!activeMenu) return;
    if (event.key === 'Escape') { event.preventDefault(); closeMenu(true); }
    if (event.key === 'Tab') closeMenu();
  });
  container.addEventListener('scroll', () => closeMenu());
  window.addEventListener('resize', () => closeMenu());
  const archiveToggle = document.createElement('button');
  archiveToggle.className = 'history-archive-toggle';
  archiveToggle.textContent = '查看归档';
  archiveToggle.setAttribute('aria-pressed', 'false');
  container.before(archiveToggle);
  archiveToggle.onclick = () => {
    if (busy) return;
    archived = !archived;
    archiveToggle.textContent = archived ? '返回历史对话' : '查看归档';
    archiveToggle.setAttribute('aria-pressed', String(archived));
    refresh();
  };
  async function request(url, options) {
    const response = await fetch(url, options);
    if (response.status === 401) { location.href = '/login'; throw new Error('请先登录'); }
    if (!response.ok) throw new Error('历史旅程加载失败，请稍后重试');
    const result = await response.json();
    return result.data;
  }
  async function open(item) {
    if (busy) return;
    closeMenu();
    busy = true;
    try {
      const messages = await request('/api/conversations/messages?id=' + encodeURIComponent(item.id));
      conversationId = item.clientId;
      localStorage.setItem(conversationKey, conversationId);
      document.getElementById('messages').replaceChildren();
      clearImage(); clearFile();
      for (const message of messages) addMessage(message.role === 'assistant' ? 'ai' : 'user', message.content);
      document.getElementById('sidebar').classList.remove('open');
      container.querySelectorAll('.history-row').forEach(row => row.classList.toggle('is-current', row.dataset.id === item.id));
    } catch (error) { await showError(error); }
    finally { busy = false; }
  }
  async function refresh() {
    try {
      const items = await request('/api/conversations?assistant=travel&archived=' + archived);
      closeMenu();
      container.replaceChildren();
      if (!items.length) container.textContent = archived ? '暂无归档对话' : '暂无历史旅程';
      for (const item of items) {
        const row = document.createElement('div');
        const button = document.createElement('button');
        button.className = 'history-title';
        button.textContent = item.title;
        button.title = item.title;
        button.onclick = () => open(item);
        row.className = 'history-row';
        row.dataset.id = item.id;
        row.classList.toggle('is-current', conversationId === item.clientId);
        const trigger = document.createElement('button');
        trigger.className = 'history-more';
        trigger.type = 'button';
        trigger.textContent = '⋯';
        trigger.setAttribute('aria-label', '对话操作：' + item.title);
        trigger.setAttribute('aria-haspopup', 'menu');
        trigger.setAttribute('aria-expanded', 'false');
        const actions = document.createElement('div');
        actions.className = 'history-menu';
        actions.setAttribute('role', 'menu');
        actions.setAttribute('aria-label', item.title + '的操作');
        trigger.onclick = () => {
          if (busy) return;
          const wasOpen = activeMenu && activeMenu.trigger === trigger;
          closeMenu();
          if (wasOpen) return;
          document.body.append(actions);
          activeMenu = {menu: actions, trigger};
          trigger.setAttribute('aria-expanded', 'true');
          // 浮层放在 body，避免被历史列表的滚动区域裁切。
          const rect = trigger.getBoundingClientRect();
          const width = actions.offsetWidth;
          const height = actions.offsetHeight;
          actions.style.left = Math.max(8, Math.min(rect.right - width, innerWidth - width - 8)) + 'px';
          actions.style.top = Math.max(8, Math.min(rect.bottom + 5, innerHeight - height - 8)) + 'px';
          actions.querySelector('button').focus();
        };
        actions.addEventListener('keydown', event => {
          const controls = [...actions.querySelectorAll('button')];
          const current = controls.indexOf(document.activeElement);
          let next;
          if (event.key === 'ArrowDown') next = (current + 1) % controls.length;
          if (event.key === 'ArrowUp') next = (current - 1 + controls.length) % controls.length;
          if (event.key === 'Home') next = 0;
          if (event.key === 'End') next = controls.length - 1;
          if (next !== undefined) { event.preventDefault(); controls[next].focus(); }
        });
        function action(label, operation) {
          const control = document.createElement('button');
          control.className = 'history-menu-item';
          control.type = 'button';
          control.setAttribute('role', 'menuitem');
          control.textContent = label;
          control.setAttribute('aria-label', label + '对话：' + item.title);
          control.onclick = async () => {
            if (busy) return;
            closeMenu(true);
            busy = true;
            try { await operation(); }
            catch (error) { await showError(error); }
            finally { busy = false; }
          };
          actions.append(control);
        }
        action('重命名', async () => {
          await showDialog({title: '重命名对话', description: '为这段对话起一个容易找到的名字。', value: item.title,
            submit: async title => {
              await request('/api/conversations/title?id=' + encodeURIComponent(item.id), {
                method: 'PATCH', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({title})
              });
              await refresh();
            }});
        });
        action(archived ? '恢复' : '归档', async () => {
          await request('/api/conversations/archive?id=' + encodeURIComponent(item.id), {
            method: 'PATCH', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({archived: !archived})
          });
          await refresh();
        });
        const remove = document.createElement('button');
        remove.className = 'history-menu-item is-danger';
        remove.type = 'button';
        remove.setAttribute('role', 'menuitem');
        remove.textContent = '删除';
        remove.setAttribute('aria-label', '删除旅程：' + item.title);
        remove.onclick = async () => {
          closeMenu(true);
          if (busy) return;
          busy = true;
          try {
            await showDialog({title: '删除这段对话？',
              description: '“' + item.title + '”的消息及对应记忆将永久删除，无法恢复。其他对话和其他账号的数据不受影响。',
              danger: true, submit: async () => {
                await request('/api/conversations?id=' + encodeURIComponent(item.id), {method: 'DELETE'});
                if (conversationId === item.clientId) {
                  localStorage.removeItem(conversationKey); location.reload(); return;
                }
                await refresh();
              }});
          } finally { busy = false; }
        };
        actions.append(remove);
        row.append(button, trigger); container.append(row);
      }
    } catch (error) { container.textContent = error.message; }
  }
  // 新消息请求完成后刷新标题列表；切换历史时不触发额外轮询。
  window.addEventListener('conversation-saved', refresh);
  window.addEventListener('conversation-ready', async () => {
    await refresh();
    try {
      const items = await request('/api/conversations?assistant=travel&archived=' + archived);
      let current = items.find(item => item.clientId === conversationId);
      if (!current) {
        const saved = await request('/api/conversations?assistant=travel&archived=true');
        current = saved.find(item => item.clientId === conversationId);
      }
      if (current) await open(current);
    } catch (error) { container.textContent = error.message; }
  });
})();
