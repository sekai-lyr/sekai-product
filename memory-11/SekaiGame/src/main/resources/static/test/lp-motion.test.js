import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { animateLifePoints, resetLifePointMotion } from '../js/lp-motion.js';
import { configureDuelMotion, cancelDuelMotion } from '../js/duel-motion.js';

test('LP数字滚动、连续伤害、回血和取消均准确落到最终值，不改动状态或布局', () => {
    const dom = new JSDOM('<body><section></section></body>', { pretendToBeVisual: true });
    const frames = new Map();
    let nextFrame = 0;
    globalThis.document = dom.window.document;
    globalThis.requestAnimationFrame = callback => { frames.set(++nextFrame, callback); return nextFrame; };
    globalThis.cancelAnimationFrame = id => frames.delete(id);
    dom.window.HTMLElement.prototype.animate = () => ({ cancel() {} });
    const host = document.querySelector('section');
    const render = target => {
        host.innerHTML = `<div class="player-hud"><span class="hp-text" aria-label="生命值 ${target}"><strong>${target.toLocaleString()}</strong></span><div class="hp-fill" style="width:${target / 80}%"></div></div>`;
        animateLifePoints(host, target, 8000);
    };
    const tick = time => { const pending = [...frames.values()]; frames.clear(); for (const callback of pending) callback(time); };
    const number = () => Number(host.querySelector('strong').textContent.replaceAll(',', ''));
    try {
        render(8000);
        assert.equal(frames.size, 0);
        render(6000);
        assert.equal(number(), 8000);
        assert.equal(host.querySelector('.lp-change-number').textContent, '−2,000');
        tick(0); tick(300);
        const intermediate = number();
        assert.ok(intermediate < 8000 && intermediate > 6000);
        render(5000);
        assert.equal(number(), intermediate);
        assert.equal(host.querySelectorAll('.lp-change-number').length, 1);
        assert.equal(host.querySelector('.lp-change-number').textContent, '−1,000');
        tick(400); tick(1400);
        assert.equal(number(), 5000);
        assert.equal(frames.size, 0);
        assert.equal(host.querySelector('.lp-change-number'), null);
        render(7000);
        assert.equal(host.querySelector('.lp-change-number').textContent, '+2,000');
        cancelDuelMotion('resize');
        assert.equal(number(), 7000);
        assert.equal(frames.size, 0);
        assert.equal(host.querySelector('.hp-fill').style.width, '87.5%');
        render(0);
        assert.equal(number(), 0);
        configureDuelMotion({ reduceAnimations: true });
        render(8000);
        assert.equal(number(), 8000);
        assert.equal(frames.size, 0);
    } finally {
        resetLifePointMotion();
        configureDuelMotion({});
        dom.window.close();
        for (const key of ['document', 'requestAnimationFrame', 'cancelAnimationFrame']) delete globalThis[key];
    }
});
