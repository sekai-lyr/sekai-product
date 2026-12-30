import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { GameState, Player, createCardInstance } from "../js/model.js";
import { GameEngine } from "../js/engine.js";
import { GameController } from "../js/controller.js";
import { AI_POSTER_CARDS } from "../js/ai-poster-cards.js";
import { ALL_CARDS } from "../js/catalog.js";
import { applyAilment, ailmentStacks, ailmentValue } from "../js/status-effects.js";

const definition = kind => AI_POSTER_CARDS.find(row => row.enabled && row.ruleKind === kind);
const unit = id => createCardInstance({ id, name: id, type: "monster", level: 3, attack: 1000, defense: 800, effects: [] });
const spell = (id, effects) => createCardInstance({ id, name: id, type: "spell", effects });
function setup(kind) {
    const state = new GameState(); state.players = [new Player("A", []), new Player("B", [])];
    state.phase = "main_1"; state.turn = 2; state.firstTurn = false; state.currentPlayerIndex = 0;
    const engine = new GameEngine(state), [a, b] = state.players;
    a.hand.push(createCardInstance(definition(kind)));
    assert.equal(engine.activateRule(a, 0).success, true);
    return { state, engine, a, b };
}

test("未竟排练在规则到期后仍兑现已获得的延期机会，双方独立，且不能重复领取", () => {
    const { state, engine, a, b } = setup("summon_bank");
    engine.endTurn(); assert.equal(a.pendingRuleSummonCredit, 1);
    engine.startTurn({ skipDraw: true }); assert.equal(b.additionalNormalSummon, 0);
    b.hand.push(unit("b-unit")); state.phase = "main_1"; engine.normalSummon(b, 0);
    engine.endTurn(); assert.equal(a.ruleZone, null); assert.equal(b.pendingRuleSummonCredit, 0);
    engine.startTurn({ skipDraw: true }); assert.equal(a.additionalNormalSummon, 1);
    assert.equal(a.pendingRuleSummonCredit, 0); state.phase = "main_1";
    a.hand.push(unit("a-one"), unit("a-two"), unit("a-three"));
    assert.equal(engine.normalSummon(a, 0).success, true);
    assert.equal(engine.normalSummon(a, 0).success, true);
    assert.equal(engine.normalSummon(a, 0).success, false);
    engine.startTurn({ skipDraw: true }); assert.equal(a.additionalNormalSummon, 0);
});

test("延期机会跨PvP换座和JSON恢复保留，退出对局清除", () => {
    const local = setup("summon_bank"); local.engine.endTurn();
    const ui = { render() {}, addLog() {} }, controller = new GameController(local.state, local.engine, ui);
    const remote = setup("summon_bank"), peer = new GameController(remote.state, remote.engine, ui);
    peer._applyPvpSnapshot(JSON.parse(JSON.stringify(controller._serializePvpState())));
    assert.equal(remote.b.pendingRuleSummonCredit, 1); assert.equal(remote.a.pendingRuleSummonCredit, 0);
    peer.dispose(); assert.equal(remote.b.pendingRuleSummonCredit, 0); controller.dispose();
});

test("涟漪按结束阶段后的快照扩散同方异常，保留已有层数、首来源数值和里侧信息", () => {
    const { engine, a, b } = setup("ailment_ripple");
    const first = unit("first"), next = unit("next"), clean = unit("clean"), hidden = unit("hidden");
    hidden.faceUp = false; hidden.position = "defense";
    applyAilment(first, "venom", 2, 100); applyAilment(next, "venom", 3, 700);
    applyAilment(first, "burn", 2, 50); a.monsterZone.push(first, next, clean, hidden);
    const opposing = unit("opposing"); b.monsterZone.push(opposing);
    engine.endTurn();
    assert.equal(a.lp, 5600); // 原有剧毒200+2100和灼烧100；新增异常本次不再扣血。
    assert.equal(ailmentStacks(clean, "venom"), 1); assert.equal(ailmentValue(clean, "venom"), 100);
    assert.equal(ailmentStacks(next, "venom"), 3); assert.equal(ailmentValue(next, "venom"), 700);
    assert.equal(ailmentStacks(clean, "burn"), 1); assert.equal(ailmentStacks(hidden, "venom"), 0);
    assert.equal(ailmentStacks(opposing, "venom"), 0); assert.equal(b.lp, 8000);
});

test("暗幕复演重新盖放最新陷阱，不触发发动或收费，满后场不丢失卡牌", () => {
    const { state, engine, a, b } = setup("trap_reprise");
    b.ruleZone = { card: createCardInstance(definition("closed_grave")), activatedTurn: state.turn };
    const trap = id => createCardInstance({ id, type: "trap", effects: [{ type: "healPlayer", trigger: "manual", value: 100, cost: { type: "payLife", value: 1000 } }] });
    const old = trap("old"), newest = trap("newest"); newest.oncePerTurnUsed = true;
    a.graveyard.push(old, newest); b.graveyard.push(trap("blocked"));
    b.spellTrapZone = Array.from({ length: 5 }, (_, i) => trap(`full-${i}`));
    engine.endTurn();
    assert.equal(a.spellTrapZone[0], newest); assert.equal(newest.faceDown, true);
    assert.equal(newest.canActivate, false); assert.equal(newest.oncePerTurnUsed, false);
    assert.equal(newest.setTurn, state.turn); assert.equal(a.graveyard[0], old);
    assert.equal(b.spellTrapZone.length, 5); assert.equal(b.graveyard[0].id, "blocked");
    assert.equal(a.lp, 8000); assert.equal(b.lp, 8000);
    engine.startTurn({ skipDraw: true }); assert.equal(newest.canActivate, true);
});

test("合声复写双方回复及抽牌，复制不是发动，不递归、不消耗对方发动次数", () => {
    const { state, engine, a, b } = setup("spell_choir");
    for (const [seat, owner, other] of [[0, a, b], [1, b, a]]) {
        state.currentPlayerIndex = seat;
        owner.deck.push(unit(`own-${seat}`)); other.deck.push(unit(`other-${seat}`));
        const source = spell(`s-${seat}`, [{ type: "healPlayer", trigger: "manual", value: 100, oncePerTurn: true }, { type: "drawCards", trigger: "manual", value: 1 }]);
        owner.hand.push(source); const ownerLp = owner.lp, otherLp = other.lp;
        const result = engine.activateSpell(owner, owner.hand.indexOf(source));
        assert.equal(result.success, true); assert.match(result.message, /合声复写/);
        assert.equal(owner.lp, ownerLp + 100); assert.equal(other.lp, otherLp + 100);
        assert.equal(owner.deck.length, 0); assert.equal(other.deck.length, 0);
        assert.equal(other.oncePerTurnEffectsUsed.size, 0);
    }
});

test("合声目标从复制者角度重选；费用部分与不支持部分跳过且不误扣LP", () => {
    const { engine, a, b } = setup("spell_choir");
    const own = unit("own"), enemy = unit("enemy"); a.monsterZone.push(own); b.monsterZone.push(enemy);
    a.hand.push(spell("debuff", [{ type: "debuffEnemyAttack", trigger: "manual", value: 200 }]));
    assert.equal(engine.activateSpell(a, 0, enemy).success, true);
    assert.equal(own.currentAttack, 800); assert.equal(enemy.currentAttack, 800);
    const paid = spell("paid", [{ type: "healPlayer", trigger: "manual", value: 100, cost: { type: "payLife", value: 300 } }]);
    a.hand.push(paid); const lp = b.lp;
    assert.equal(engine.activateSpell(a, 0).success, true); assert.equal(b.lp, lp);
    assert.equal(a.lp, 7800);
});

test("素色舞台禁止原发动时不产生合声；额外发动费不向复制者收取，场地魔法保持原效果", () => {
    const { state, engine, a, b } = setup("spell_choir");
    b.ruleZone = { card: createCardInstance(definition("no_spells")), activatedTurn: state.turn };
    a.hand.push(spell("heal", [{ type: "healPlayer", trigger: "manual", value: 100 }]));
    assert.equal(engine.activateSpell(a, 0).success, false); assert.equal(b.lp, 8000);
    b.ruleZone.card = createCardInstance(definition("spell_toll"));
    assert.equal(engine.activateSpell(a, 0).success, true); assert.equal(a.lp, 7800); assert.equal(b.lp, 8100);
    const field = spell("field", [{ type: "healPlayer", trigger: "field", value: 100 }]); field.isFieldSpell = true;
    a.hand.push(field); engine.activateSpell(a, 0); assert.equal(a.fieldZone, field); assert.equal(b.lp, 8100);
});

test("服务器工作进程结算异常扩散和召唤储存，并保留跨请求领取的机会", () => {
    const invoke = payload => JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/backend-rule-resolver.mjs", import.meta.url))], { input: JSON.stringify(payload), encoding: "utf8" }));
    const ripple = definition("ailment_ripple");
    const response = invoke({ ruleId: ripple.id, state: { players: [
        { ruleZone: { card: { id: ripple.id } }, monsterZone: [{ id: "water_007", themedState: { statuses: { bleed: 2 }, bleedDamage: 200 } }, { id: "water_007" }] }, {},
    ] }, action: { type: "endTurn" } });
    assert.equal(response.success, true, JSON.stringify(response));
    assert.equal(response.state.players[0].monsterZone[1].themedState.statuses.bleed, 1);
    const bank = definition("summon_bank");
    const first = invoke({ ruleId: bank.id, state: { players: [{ ruleZone: { card: { id: bank.id } } }, {}] }, action: { type: "endTurn" } });
    assert.equal(first.state.players[0].pendingRuleSummonCredit, 1);
    const expired = invoke({ ruleId: bank.id, state: first.state, action: { type: "endTurn" } });
    assert.equal(expired.state.players[0].ruleZone, null);
    assert.equal(expired.state.players[0].graveyard[0].id, bank.id);
    const second = invoke({ ruleId: bank.id, state: expired.state, action: { type: "startTurn", skipDraw: true } });
    assert.equal(second.success, true, JSON.stringify(second));
    assert.equal(second.state.players[0].additionalNormalSummon, 1);
    const third = invoke({ ruleId: bank.id, state: second.state, action: { type: "startTurn", skipDraw: true } });
    assert.equal(third.state.players[0].additionalNormalSummon, 0);
    const choir = definition("spell_choir");
    const byAttribute = new Map();
    for (const card of ALL_CARDS) {
        if (card.enabled !== false && card.type === "monster" && !byAttribute.has(card.attribute)) byAttribute.set(card.attribute, card.id);
    }
    assert.ok(byAttribute.size >= 4);
    const formation = [...byAttribute.values()].slice(0, 4).map(id => ({ id }));
    const echoed = invoke({ ruleId: choir.id, state: { phase: "main_1", players: [
        { lp: 5000, ruleZone: { card: { id: choir.id } }, monsterZone: formation, hand: [{ id: "nc_sp_ss_005", instanceId: "chorus" }], deck: ["water_007"] },
        { lp: 5000, monsterZone: formation, deck: ["water_007"] },
    ] }, action: { type: "activateSpell", instanceId: "chorus" } });
    assert.equal(echoed.success, true, JSON.stringify(echoed));
    assert.equal(echoed.result.success, true, JSON.stringify(echoed.result));
    assert.equal(echoed.state.players[0].lp, 5650); assert.equal(echoed.state.players[1].lp, 5650);
    assert.equal(echoed.state.players[0].hand.length, 1); assert.equal(echoed.state.players[1].hand.length, 1);
    assert.equal(Object.keys(echoed.state.players[1].themedUses || {}).length, 0);
});
