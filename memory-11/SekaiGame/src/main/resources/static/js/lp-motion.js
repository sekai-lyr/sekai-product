import { getDuelMotion, motionDuration, onMotionCancel } from './duel-motion.js';

let values = new WeakMap();
const active = new Set();

export function resetLifePointMotion() {
    for (const state of [...active]) state.finish();
    values = new WeakMap();
}
onMotionCancel(resetLifePointMotion);

// Animate only the readout. The state and accessible label already hold the final LP.
export function animateLifePoints(host, target, maximum) {
    const number = host.querySelector('.hp-text strong');
    const fill = host.querySelector('.hp-fill');
    if (!number || !fill) return;
    const previous = values.get(host);
    const from = previous?.displayed ?? target;
    const change = target - (previous?.target ?? target);
    previous?.finish();
    const state = { target, displayed: target, finish() {} };
    values.set(host, state);
    if (from === target || getDuelMotion().reduced || document.hidden || typeof number.animate !== 'function') return;

    const animations = [];
    let frame, start, delta;
    const duration = motionDuration(900);
    state.displayed = from;
    state.finish = () => {
        cancelAnimationFrame(frame);
        for (const animation of animations) {
            animation.finished?.catch(() => {});
            animation.cancel();
        }
        delta?.remove();
        number.textContent = target.toLocaleString();
        fill.style.width = `${Math.max(0, Math.min(100, target / maximum * 100))}%`;
        state.displayed = target;
        active.delete(state);
    };
    active.add(state);
    const paint = value => {
        state.displayed = value;
        number.textContent = value.toLocaleString();
        fill.style.width = `${Math.max(0, Math.min(100, value / maximum * 100))}%`;
    };
    paint(from);
    const tick = now => {
        if (!number.isConnected) { state.finish(); return; }
        start ??= now;
        const progress = Math.min(1, (now - start) / duration);
        paint(Math.round(from + (target - from) * (1 - (1 - progress) ** 3)));
        if (progress < 1) frame = requestAnimationFrame(tick);
        else state.finish();
    };
    try {
        if (change) {
            const damage = change < 0;
            const color = damage ? '#ff727f' : '#83ffc8';
            animations.push(number.animate([
                { transform: 'translate(0,0) scale(1)', color },
                { transform: `translate(${damage ? -8 : 0}px,-3px) scale(1.16)`, color, offset: .12 },
                { transform: `translate(${damage ? 7 : 0}px,1px) scale(1.08)`, color, offset: .24 },
                { transform: `translate(${damage ? -5 : 0}px,-1px) scale(1.12)`, color, offset: .36 },
                { transform: `translate(${damage ? 3 : 0}px,0) scale(1.04)`, color, offset: .52 },
                { transform: 'translate(0,0) scale(1)', color: '#f4f9ff' },
            ], { duration, easing: 'ease-out' }));
            delta = document.createElement('span');
            delta.className = 'lp-change-number';
            delta.setAttribute('aria-hidden', 'true');
            delta.textContent = `${damage ? '−' : '+'}${Math.abs(change).toLocaleString()}`;
            delta.style.cssText = `position:absolute;right:12px;top:-12px;z-index:4;pointer-events:none;color:${color};font:italic 800 26px/1 Arial,sans-serif;text-shadow:0 2px 8px #000;`;
            host.querySelector('.player-hud').appendChild(delta);
            animations.push(delta.animate([
                { opacity: 0, transform: 'translateY(6px) scale(.6)' },
                { opacity: 1, transform: 'translateY(-8px) scale(1.2)', offset: .18 },
                { opacity: 1, transform: 'translateY(-16px) scale(1)', offset: .6 },
                { opacity: 0, transform: 'translateY(-32px) scale(.95)' },
            ], { duration, easing: 'ease-out' }));
        }
        frame = requestAnimationFrame(tick);
    } catch {
        state.finish();
    }
}
