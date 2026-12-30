/** Native cylindrical carousel. Returns an explicit lifecycle cleanup. */
export function mountCircularCarousel(root, { selected = 0, reducedMotion = false, onSelect = () => {} } = {}) {
    const cards = [...root.querySelectorAll('[data-recruit-card]')];
    const count = cards.length;
    const caption = root.parentElement.querySelector('.recruit-caption');
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const controller = new AbortController();
    const listen = (target, type, callback, options = {}) => target.addEventListener(type, callback, { ...options, signal: controller.signal });
    const step = count ? 360 / count : 360;
    const radius = count > 1 ? Math.max(125, 305 / (2 * Math.sin(Math.PI / count))) : 0;
    let angle = -selected * step;
    let visible = true, destroyed = false;
    let frame = 0, last = 0, active = -1;
    const reduced = () => reducedMotion || media.matches;
    const normalize = value => ((value % count) + count) % count;
    const announce = index => {
        if (index === active || !count) return;
        active = index;
        cards.forEach((card, i) => {
            card.classList.toggle('is-selected', i === index);
            card.setAttribute('data-front', String(i === index));
        });
        if (caption) caption.textContent = cards[index].dataset.cardName || '';
        onSelect(index);
    };
    const paint = () => {
        cards.forEach((card, i) => {
            const theta = angle + i * step;
            const depth = (Math.cos(theta * Math.PI / 180) + 1) / 2;
            card.style.transform = `translate(-50%, -50%) rotateY(${theta}deg) translateZ(${radius}px)`;
            card.style.setProperty('--ring-light', String(.32 + depth * .68));
        });
        if (count) announce(normalize(Math.round(-angle / step)));
    };
    const canRun = () => !destroyed && visible && !document.hidden && root.isConnected;
    const tick = now => {
        frame = 0;
        if (!canRun()) { last = 0; return; }
        const dt = Math.min((now - (last || now)) / 1000, .04);
        last = now;
        if (!reduced() && count > 1) angle -= 14 * dt;
        paint();
        if (!reduced() && count > 1) frame = requestAnimationFrame(tick);
    };
    function wake() { if (!frame && canRun()) { last = 0; frame = requestAnimationFrame(tick); } }
    listen(root, 'dragstart', event => event.preventDefault());
    const pause = () => { cancelAnimationFrame(frame); frame = 0; last = 0; };
    listen(document, 'visibilitychange', () => document.hidden ? pause() : wake());
    listen(media, 'change', () => { root.classList.toggle('ring-static', reduced()); angle = -Math.max(0, active) * step; paint(); wake(); });
    const resize = new ResizeObserver(() => {
        const scale = Math.min(1, root.clientWidth / 520, root.clientHeight / 660);
        root.style.setProperty('--ring-scale', String(scale));
    });
    resize.observe(root);
    const observer = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; visible ? wake() : pause(); });
    observer.observe(root);
    cards.forEach((card, i) => {
        card.style.setProperty('--rise-delay', `${i * 85}ms`);
        const image = card.querySelector('.recruit-cover img');
        const ready = () => { if (!destroyed) card.classList.add('is-loaded'); };
        if (!image || image.complete) ready();
        else { image.loading = 'eager'; listen(image, 'load', ready); listen(image, 'error', ready); }
    });
    if (!count) root.innerHTML = '<p class="recruit-empty">暂无可展示的卡牌</p>';
    root.classList.toggle('ring-static', reduced());
    paint(); wake();
    return () => { destroyed = true; pause(); controller.abort(); resize.disconnect(); observer.disconnect(); };
}
