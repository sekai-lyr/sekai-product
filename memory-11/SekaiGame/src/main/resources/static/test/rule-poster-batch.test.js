import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AI_POSTER_CARDS } from "../js/ai-poster-cards.js";
import { ALL_CARDS } from "../js/catalog.js";
import { GameState, Player, createCardInstance } from "../js/model.js";
import { GameEngine } from "../js/engine.js";
import { GameController } from "../js/controller.js";
import { hasRule } from "../js/rule-cards.js";
import { posterPoolCards, POSTER_RULE_CATEGORIES } from "../js/poster-pool.js";
import { openPack, openTenPacks, NIGHTCORD_PACK } from "../js/packs.js";
import { addCard, createDefaultCollection } from "../js/collection.js";
import { validateDeck } from "../js/deck.js";
import { AI_FALLBACK_DECK } from "../js/decks.js";

function game() {
    const s = new GameState();
    s.players = [new Player("A", []), new Player("B", [])];
    s.turn = 2; s.phase = "main_1"; s.currentPlayerIndex = 0; s.firstTurn = false;
    return { s, e: new GameEngine(s), a: s.players[0], b: s.players[1] };
}
function monster() {
    const c = createCardInstance({ id: "attacker", name: "角色", type: "monster", attack: 100, defense: 100, effects: [
        { trigger: "manual", type: "healPlayer", value: 100, cost: { type: "payLife", value: 500 }, oncePerTurn: true },
    ] });
    c.canAttack = true;
    return c;
}
function spell(type = "healPlayer", cost = 500) {
    return createCardInstance({ id: "spell", type: "spell", effects: [{ trigger: "manual", type, value: 0, cost: { type: "payLife", value: cost } }] });
}

for (const card of AI_POSTER_CARDS.filter(card => card.enabled && ["silent", "solo", "closed_grave", "no_spells", "spell_toll"].includes(card.ruleKind))) {
    test(`${card.id} ${card.ruleName}：双方实际限制、无误耗、独立期限`, () => {
        const { s, e, a } = game();
        assert.equal(card.enabled, true);
        assert.equal(card.rarity, "PR");
        const rule = createCardInstance(card);
        a.hand.push(rule);
        assert.equal(e.activateRule(a, 0).success, true);
        assert.equal(a.lp, 8000);
        for (const [index, p] of s.players.entries()) {
            s.currentPlayerIndex = index; s.phase = "main_1";
            const other = s.players[1 - index];
            p.monsterZone = []; other.monsterZone = []; p.hand = []; p.lp = 2000;
            switch (card.ruleKind) {
                case "silent": {
                    const c = monster(); p.monsterZone.push(c);
                    assert.equal(e.getMonsterEffectAvailability(p, c, 0).canActivate, false);
                    assert.equal(e.triggerAllEffects(p, c, "manual"), null);
                    assert.equal(p.lp, 2000); assert.equal(c.oncePerTurnUsed, false);
                    break;
                }
                case "solo": {
                    const first = monster(), second = monster(); p.monsterZone.push(first, second);
                    s.phase = "battle";
                    assert.equal(e.attack(first, "player").success, true);
                    assert.equal(e.attack(second, "player").success, false);
                    assert.equal(second.attacksMadeThisTurn, 0);
                    break;
                }
                case "closed_grave": {
                    const dead = monster(); p.graveyard.push(dead); p.hand.push(spell("reviveToHand"));
                    assert.equal(e.activateSpell(p, 0, dead).success, false);
                    assert.equal(p.graveyard.includes(dead), true); assert.equal(p.lp, 2000);
                    assert.equal(p.hand.length, 1);
                    break;
                }
                case "no_spells": {
                    const c = spell(); p.hand.push(c);
                    assert.equal(e.activateSpell(p, 0).success, false); assert.equal(p.lp, 2000);
                    assert.equal(e.setCard(p, 0).success, true);
                    assert.equal(e.activateSetSpell(p, c).success, false);
                    break;
                }
                case "spell_toll": {
                    const c = spell(); p.hand.push(c);
                    assert.equal(e.activateSpell(p, 0, null, c.instanceId).success, true);
                    assert.equal(p.lp, 1200);
                    assert.equal(e.activateSpell(p, 0, null, c.instanceId).success, false);
                    assert.equal(p.lp, 1200);
                    break;
                }
                default: assert.fail(`未实现的规则 ${card.ruleKind}`);
            }
        }
        s.currentPlayerIndex = 0; s.phase = "main_1";
        e.endTurn(); assert.equal(hasRule(s, card.ruleKind), true);
        e.endTurn(); assert.equal(a.ruleZone, null);
        assert.equal(a.graveyard.includes(rule), true);
    });
}

test("885规则全部与后端种子逐字段一致，且不带元素/星级/种族/攻防", () => {
    assert.equal(AI_POSTER_CARDS.length, 885);
    assert.equal(new Set(AI_POSTER_CARDS.map(c => c.id)).size, 885);
    const backend = new Map(JSON.parse(readFileSync(new URL("../../full-card-pool.json", import.meta.url), "utf8")).map(c => [c.id, c]));
    for (const card of AI_POSTER_CARDS) {
        assert.deepEqual(backend.get(card.id), card);
        for (const key of ["attribute", "element", "level", "race", "attack", "defense", "cost"]) assert.equal(Object.hasOwn(card, key), false);
        assert.ok(card.description && card.durationText && card.ruleCategory);
    }
});

test("四类独立规则池仅开放完成独立实现的规则，单抽十连仅得到对应PR规则", () => {
    assert.equal(posterPoolCards(ALL_CARDS, "poster").length, 55);
    assert.equal(posterPoolCards(ALL_CARDS, "poster:monster"), null);
    assert.equal(posterPoolCards(ALL_CARDS, "poster:rule:5"), null);
    const ids = [];
    for (const [key, category] of POSTER_RULE_CATEGORIES) {
        const pool = posterPoolCards(ALL_CARDS, `poster:${key}`);
        assert.ok(pool.length > 0); ids.push(...pool.map(c => c.id));
        for (const result of [openPack(NIGHTCORD_PACK, pool), openTenPacks(NIGHTCORD_PACK, pool)]) {
            assert.equal(result.success, true);
            assert.ok(result.cards.every(c => c.type === "rule" && c.rarity === "PR" && c.ruleCategory === category));
        }
    }
    assert.equal(new Set(ids).size, 55);
});

test("真实海报可以进入收藏与合法卡组，AI发动后PvP快照恢复同一机制", () => {
    const card = AI_POSTER_CARDS.find(c => c.ruleKind === "silent");
    const collection = createDefaultCollection();
    assert.equal(addCard(collection, card.id, 1, ALL_CARDS).added, 1);
    const deck = { ...AI_FALLBACK_DECK, main: [card.id, ...AI_FALLBACK_DECK.main.slice(1)] };
    assert.equal(validateDeck(deck, ALL_CARDS).valid, true);
    const { s, e, a } = game(); a.hand.push(createCardInstance(card));
    const ui = { addLog() {}, render() {} }, controller = new GameController(s, e, ui);
    assert.equal(controller._executeAiPlayAction(controller.chooseAiMainAction(), { visuals: false }).success, true);
    const peer = game(), receiver = new GameController(peer.s, peer.e, ui);
    receiver._applyPvpSnapshot(JSON.parse(JSON.stringify(controller._serializePvpState())));
    assert.equal(peer.b.ruleZone.card.id, card.id);
    assert.equal(peer.b.ruleZone.card.ruleKind, card.ruleKind);
    assert.equal(hasRule(peer.s, "silent"), true);
    controller.dispose(); receiver.dispose();
});
