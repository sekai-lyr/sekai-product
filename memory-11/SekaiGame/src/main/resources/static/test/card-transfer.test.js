import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { playCardTransfer } from '../js/card-transfer.js';
import { cancelDuelMotion, configureDuelMotion, motionDiagnostics } from '../js/duel-motion.js';

test('七月版抽卡与出牌保留镜头放大、停留、亮度模糊和旋转；中断清理整段演出', async () => {
    const dom = new JSDOM('<body></body>', { pretendToBeVisual: true });
    globalThis.window = dom.window;
    globalThis.document = dom.window.document;
    globalThis.innerWidth = 1440;
    globalThis.innerHeight = 1080;
    window.matchMedia = () => ({ matches: false });
    const calls = [];
    window.HTMLElement.prototype.animate = function (frames, options) {
        calls.push({ frames, options, node: this });
        return { finished: new Promise(() => {}), cancel() {}, effect: { getComputedTiming: () => ({ endTime: options.duration + (options.delay || 0) }) } };
    };
    window.SVGElement.prototype.animate = window.HTMLElement.prototype.animate;
    const source = { left: 1100, top: 800, width: 100, height: 140 };
    const target = { left: 400, top: 500, width: 90, height: 120 };
    try {
        configureDuelMotion({ effectQuality: 'low' });
        for (const kind of ['draw', 'play', 'graveyard']) {
            calls.length = 0;
            const done = playCardTransfer({ type: 'monster' }, '<div>card</div>', source, target, kind);
            const { frames, options } = calls[0];
            const draw = kind !== 'play';
            assert.equal(options.duration, draw ? 3700 : 1100);
            const centerX = 720 - 1150;
            const centerY = 1080 * (kind === 'draw' ? .35 : kind === 'play' ? .38 : .4) - 870;
            assert.ok(frames[2].transform.includes(`translate3d(${centerX}px,${centerY}px,0)`));
            assert.ok(frames[2].transform.includes(`scale(${draw ? 3.2 : 2.8})`));
            assert.equal(frames[1].filter, draw ? 'brightness(1.5) blur(2px)' : 'brightness(2) blur(1px)');
            assert.equal(frames[2].filter, draw ? 'brightness(1.6) blur(0px)' : 'brightness(2.5) blur(0px)');
            if (draw) assert.equal(Math.round((frames[3].offset - frames[2].offset) * options.duration), 1000);
            const landing = frames[draw ? 4 : 3];
            assert.ok(landing.transform.includes('translate3d(-705px,-310px,0)'));
            assert.equal(landing.offset * options.duration, draw ? 3200 : 800);
            cancelDuelMotion('resize');
            assert.equal((await done).reason, 'resize');
            assert.equal(document.querySelector('[data-duel-motion]'), null);
            assert.equal(motionDiagnostics().active, 0);
        }
        calls.length = 0;
        const destroyed = playCardTransfer({ type: 'monster' }, '<div class="card">art</div>', source, target, 'destroy');
        assert.equal(document.querySelectorAll('.destroy-glass-shard').length, 8);
        assert.equal(document.querySelectorAll('.destroy-fracture-map path').length, 8);
        assert.equal(calls[0].options.duration, 700);
        const shards = calls.filter(call => call.node.className === 'destroy-glass-shard');
        assert.equal(shards.length, 8);
        assert.ok(shards.every(call => call.options.delay === 700 && call.frames.at(-1).opacity === 0));
        assert.ok([...document.querySelectorAll('.destroy-glass-shard')].every(node => node.querySelector('.card')?.textContent === 'art'));
        cancelDuelMotion('resize');
        assert.equal((await destroyed).reason, 'resize');
        assert.equal(document.querySelector('[data-duel-motion]'), null);
        assert.equal(motionDiagnostics().active, 0);
    } finally {
        cancelDuelMotion();
        configureDuelMotion({});
        dom.window.close();
        for (const key of ['window', 'document', 'innerWidth', 'innerHeight']) delete globalThis[key];
    }
});
