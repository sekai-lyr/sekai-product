import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ALL_CARDS } from '../js/catalog.js';

const playableOnly = cards => cards.filter(card => card.type !== "rule");
const byId = cards => new Map(cards.map(card => [card.id, card]));
const stableFields = card => ({
    name: card.name,
    series: card.series,
    type: card.type,
    rarity: card.rarity,
    attack: card.attack,
    defense: card.defense,
});

test('撤销审美评级后，前后端可玩卡池与评分前快照一致', () => {
    const snapshot = playableOnly(JSON.parse(readFileSync(new URL('../../../../../reports/card-art/baseline.json', import.meta.url))));
    const backend = playableOnly(JSON.parse(readFileSync(new URL('../../full-card-pool.json', import.meta.url))));
    const frontend = playableOnly(ALL_CARDS);

    const snapshotById = byId(snapshot);
    for (const [label, cards] of [["frontend", frontend], ["backend", backend]]) {
        assert.deepEqual([...byId(cards).keys()].sort(), [...snapshotById.keys()].sort(), `${label} card ids drifted`);
        for (const card of cards) {
            assert.deepEqual(stableFields(card), stableFields(snapshotById.get(card.id)), `${label}/${card.id} drifted`);
        }
    }
});
