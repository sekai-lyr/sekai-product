import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { animateSkillCards, graveyardTransfers } from '../js/skill-card-motion.js';
import { cancelDuelMotion } from '../js/duel-motion.js';

test('展示保留不可选卡透明度；送墓只响应手牌和牌库新增变化', async () => {
    const dom = new JSDOM('<body><div id="player-deck-pile"></div><div id="player-graveyard-pile"></div><article class="card in-hand" style="opacity:.4"></article></body>', { pretendToBeVisual: true });
    globalThis.window = dom.window; globalThis.document = dom.window.document;
    globalThis.innerWidth = 1200; globalThis.innerHeight = 900;
    window.matchMedia = () => ({ matches: false });
    const calls = [];
    window.HTMLElement.prototype.getBoundingClientRect = () => ({ left: 10, top: 20, width: 90, height: 120 });
    window.HTMLElement.prototype.animate = function(frames, options) {
        calls.push(frames);
        return { finished: Promise.resolve(), cancel() {}, effect: { getComputedTiming: () => ({ endTime: options.duration }) } };
    };
    try {
        const element = document.querySelector('article');
        await animateSkillCards([element], () => document.getElementById('player-deck-pile'), true);
        assert.equal(calls[0][0].opacity, 0);
        assert.equal(calls[0][1].opacity, .4);
        await animateSkillCards([element], () => document.getElementById('player-deck-pile'));
        assert.equal(calls[1][1].opacity, 0);
        const hand = { instanceId: 'h' }, deck = { instanceId: 'd' }, field = { instanceId: 'f' };
        const player = { hand: [hand], deck: [deck], graveyard: [] };
        const state = { players: [player] };
        let snapshot = graveyardTransfers(state, null, () => '<div>card</div>');
        player.hand = []; player.deck = []; player.graveyard = [hand, deck, field];
        snapshot = graveyardTransfers(state, snapshot, () => '<div>card</div>');
        assert.equal(document.querySelectorAll('[data-duel-motion="skill-graveyard"]').length, 2);
        graveyardTransfers(state, snapshot, () => '<div>card</div>');
        assert.equal(document.querySelectorAll('[data-duel-motion="skill-graveyard"]').length, 2);
    } finally {
        cancelDuelMotion(); dom.window.close();
        for (const key of ['window', 'document', 'innerWidth', 'innerHeight']) delete globalThis[key];
    }
});
