import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { CardGameApp } from '../js/app.js';
import { ALL_CARDS } from '../js/catalog.js';
import { createDefaultCollection } from '../js/collection.js';

test('图鉴逐页覆盖可用卡牌，筛选重置页码并保留全量搜索', async () => {
    const dom = new JSDOM('<main id="screen"></main>', { url: 'http://127.0.0.1:8091' });
    Object.assign(globalThis, { window: dom.window, document: dom.window.document, localStorage: dom.window.localStorage });
    dom.window.HTMLElement.prototype.scrollIntoView = () => {};
    const collection = createDefaultCollection();
    const available = ALL_CARDS.filter(card => card.enabled !== false && !card.testOnly);
    for (const card of available) collection.cards[card.id] = 3;
    const app = Object.create(CardGameApp.prototype);
    Object.assign(app, {
        route: 'collection', screenRoot: document.querySelector('#screen'), collection,
        collectionFilters: { search: '', member: 'all', rarity: 'all', type: 'all', owned: 'all' },
    });
    app.renderCollection();
    const seen = new Set();
    for (;;) {
        const cards = [...document.querySelectorAll('.collection-grid .catalog-card')];
        assert.ok(cards.length > 0 && cards.length <= 72);
        for (const card of cards) {
            assert.ok(!seen.has(card.dataset.cardId));
            seen.add(card.dataset.cardId);
        }
        const next = [...document.querySelectorAll('[data-collection-page]')].at(-1);
        if (next.disabled) break;
        next.click();
    }
    assert.deepEqual([...seen].sort(), available.map(card => card.id).sort());
    const search = document.querySelector('#collection-search');
    search.value = '青眼白龙';
    search.dispatchEvent(new dom.window.Event('input'));
    await new Promise(resolve => setTimeout(resolve, 180));
    assert.equal(app.collectionPage, 1);
    assert.equal(document.querySelectorAll('.collection-grid .catalog-card').length, 1);
    assert.equal(document.querySelector('.collection-grid .catalog-card').dataset.cardId, 'ygo_n_89631139');
    document.querySelector('#collection-reset').click();
    assert.equal(document.querySelectorAll('.collection-grid .catalog-card').length, 72);
    assert.equal(document.querySelector('[data-collection-page]').disabled, true);
    dom.window.close();
});
