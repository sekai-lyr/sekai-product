import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { GameState, Player, createCardInstance } from "../js/model.js";
import { GameEngine } from "../js/engine.js";
import { GameController } from "../js/controller.js";
import { AI_POSTER_CARDS } from "../js/ai-poster-cards.js";
import { getCardById } from "../js/catalog.js";

const definition = kind => AI_POSTER_CARDS.find(card => card.enabled && card.ruleKind === kind);
const unit = id => createCardInstance({ id, name: id, type: "monster", attack: 100, defense: 100, level: 3, effects: [] });
const spell = (effects, extra = {}) => createCardInstance({ id: "spell", name: "spell", type: "spell", effects, ...extra });
function setup() {
    const state = new GameState(); state.players = [new Player("A", []), new Player("B", [])]; state.turn = 2; state.phase = "main_1"; state.firstTurn = false;
    const engine = new GameEngine(state), [a, b] = state.players;
    a.hand.push(createCardInstance(definition("deferred_spell"))); assert.equal(engine.activateRule(a, 0).success, true);
    return { state, engine, a, b, zone: a.ruleZone };
}

test("双方手牌和盖放魔法均暂存，到期按原发动顺序结算，费用仅支付一次", () => {
    const { state, engine, a, b, zone } = setup(); a.lp = 5000; b.lp = 5000;
    const first = spell([{ trigger: "manual", type: "healPlayer", value: 700, cost: { type: "payLife", value: 500 } }]);
    const second = spell([{ trigger: "manual", type: "directDamage", value: 300 }]); second.faceDown = true;
    a.hand.push(first); assert.equal(engine.activateSpell(a, 0).success, true); assert.equal(a.lp, 4500); assert.equal(a.graveyard.length, 0);
    engine.endTurn(); state.phase = "main_1"; b.spellTrapZone.push(second);
    assert.equal(engine.activateSetSpell(b, second).success, true); assert.equal(a.lp, 4500); assert.equal(zone.suspendedSpells.length, 2);
    const order = []; engine.eventBus.on("onDeferredSpellResolved", event => order.push(event.player.name)); engine.endTurn();
    assert.deepEqual(order, ["A", "B"]); assert.equal(a.lp, 4900); assert.equal(b.lp, 5000);
    assert.ok(a.graveyard.includes(first)); assert.ok(b.graveyard.includes(second)); assert.equal(a.ruleZone, null); assert.equal(zone.suspendedSpells.length, 0);
});

test("目标选择、取消、失效目标和重复点击均不提前扣费；正式发动后已付费用不再付", () => {
    const { engine, a, b, zone } = setup(), target = unit("target"); b.monsterZone.push(target);
    const card = spell([{ trigger: "manual", type: "destroyTarget", cost: { type: "payLife", value: 500 } }]); a.hand.push(card);
    assert.equal(engine.activateSpell(a, 0).needsTarget, true); assert.equal(a.lp, 8000); assert.equal(zone.suspendedSpells, undefined);
    assert.equal(engine.activateSpell(a, 0, unit("missing")).success, false); assert.equal(a.lp, 8000);
    assert.equal(engine.activateSpell(a, 0, target, card.instanceId).success, true); assert.equal(a.lp, 7500);
    assert.equal(engine.activateSpell(a, 0, target, card.instanceId).success, false); assert.equal(a.lp, 7500);
    engine.endTurn(); engine.endTurn(); assert.equal(a.lp, 7500); assert.equal(b.monsterZone.length, 0);
});

test("目标离场重登场或转移控制后不改选目标；未指定目标的其余部分仍结算", () => {
    for (const mode of ["generation", "control"]) {
        const { engine, a, b } = setup(), target = unit("target"); b.monsterZone.push(target); a.lp = 5000;
        const card = spell([{ trigger: "manual", type: "destroyTarget" }, { trigger: "manual", type: "healPlayer", value: 400 }]); a.hand.push(card);
        engine.activateSpell(a, 0, target);
        if (mode === "generation") { engine.resetFieldCard(target); }
        else { b.monsterZone.pop(); a.monsterZone.push(target); }
        engine.endTurn(); engine.endTurn(); assert.equal(a.lp, 5400); assert.ok([...a.monsterZone, ...b.monsterZone].includes(target));
    }
});

test("墓地封锁在实际结算再次生效；魔法禁令只阻止新发动，不无效已暂存的效果", () => {
    for (const kind of ["closed_grave", "no_spells"]) {
        const { state, engine, a, b } = setup(), dead = unit("dead"); a.graveyard.push(dead); a.lp = 5000;
        const card = spell([{ trigger: "manual", type: "reviveToHand" }, { trigger: "manual", type: "healPlayer", value: 400 }]); a.hand.push(card);
        assert.equal(engine.activateSpell(a, 0, dead).success, true); engine.endTurn(); state.phase = "main_1";
        b.hand.push(createCardInstance(definition(kind))); engine.activateRule(b, 0); engine.endTurn();
        assert.equal(a.lp, 5400); assert.equal(a.hand.includes(dead), kind !== "closed_grave");
        if (kind === "closed_grave") assert.ok(a.graveyard.includes(dead));
    }
});

test("场地魔法保持即时原效果；手牌额外费用只在发动时扣，盖放不收取", () => {
    const { state, engine, a, b } = setup(); b.ruleZone = { card: createCardInstance(definition("spell_toll")), activatedTurn: 2 };
    const card = spell([{ trigger: "manual", type: "healPlayer", value: 100, cost: { type: "payLife", value: 200 } }]); a.lp = 5000; a.hand.push(card);
    engine.activateSpell(a, 0); assert.equal(a.lp, 4500); engine.endTurn(); engine.endTurn(); assert.equal(a.lp, 4600);
    const other = setup(); other.a.lp = 5000;
    const field = spell([{ trigger: "field", type: "healPlayer", value: 300 }], { isFieldSpell: true }); other.a.hand.push(field);
    assert.equal(other.engine.activateSpell(other.a, 0).isFieldSpell, true); assert.equal(other.a.lp, 5300);
    assert.equal(other.a.fieldZone, field); assert.equal(other.zone.suspendedSpells, undefined); assert.equal(state.gameOver, false);
});

test("封缄在实际结算时处理去向；合声只复制实际执行部分，不提前复制", () => {
    const { state, engine, a, b, zone } = setup();
    const card = spell([{ trigger: "manual", type: "healPlayer", value: 100 }]); a.hand.push(card); engine.activateSpell(a, 0);
    assert.equal(a.banished.length, 0); engine.endTurn(); state.phase = "main_1";
    b.hand.push(createCardInstance(definition("bottled_spell"))); engine.activateRule(b, 0); engine.endTurn();
    assert.equal(a.banished[0], card); assert.equal(zone.suspendedSpells.length, 0); engine.endTurn(); assert.equal(a.hand[0], card);
    const choir = setup();
    choir.a.lp = 5000; choir.b.lp = 5000; const song = spell([{ trigger: "manual", type: "healPlayer", value: 400 }]);
    choir.a.hand.push(song); choir.engine.activateSpell(choir.a, 0); assert.equal(choir.b.lp, 5000);
    choir.engine.endTurn(); choir.state.phase = "main_1"; choir.b.hand.push(createCardInstance(definition("spell_choir")));
    choir.engine.activateRule(choir.b, 0); choir.engine.endTurn(); assert.equal(choir.a.lp, 5400); assert.equal(choir.b.lp, 5400);
});

test("同名次数在发动时登记；同名再发动不扣费，延迟结算不重新消耗次数", () => {
    const { engine, a } = setup(); a.lp = 5000; a.graveyard.push(unit("dead"));
    const card = createCardInstance(getCardById("nc_sp_ss_004")), another = createCardInstance(getCardById("nc_sp_ss_004"));
    a.hand.push(card, another); assert.equal(engine.activateSpell(a, 0).success, true);
    const lp = a.lp; assert.equal(engine.activateSpell(a, 0).success, false); assert.equal(a.lp, lp);
    const used = structuredClone(a.themedUses); engine.endTurn(); engine.endTurn(); assert.deepEqual(a.themedUses, used);
});

test("同一到期阶段两条法笺分别破坏双方誓席后平局，不提前丢弃后续应结算部分", () => {
    const { state, engine, a, b } = setup(), one = unit("A-anchor"), two = unit("B-anchor"); a.monsterZone.push(one); b.monsterZone.push(two);
    const first = spell([{ trigger: "manual", type: "destroyTarget" }]); a.hand.push(first); engine.activateSpell(a, 0, two);
    engine.endTurn(); state.phase = "main_1"; b.hand.push(createCardInstance(definition("royal_anchor"))); engine.activateRule(b, 0);
    const second = spell([{ trigger: "manual", type: "destroyTarget" }]); b.hand.push(second); engine.activateSpell(b, 0, one);
    engine.endTurn(); assert.equal(state.gameOver, true); assert.equal(state.isDraw, true); assert.equal(a.monsterZone.length + b.monsterZone.length, 0);
});

test("PvP换座保留暂存原卡、目标实例和发动者；退出归墓不执行效果、不复制", () => {
    const local = setup(), remote = setup(), card = createCardInstance(getCardById("nc_sp_ss_004")); local.a.lp = 5000; local.a.graveyard.push(unit("dead"));
    local.a.hand.push(card); local.engine.activateSpell(local.a, 0);
    const ui = { addLog() {}, render() {} }, controller = new GameController(local.state, local.engine, ui), peer = new GameController(remote.state, remote.engine, ui);
    peer._applyPvpSnapshot(JSON.parse(JSON.stringify(controller._serializePvpState())));
    assert.equal(remote.b.ruleZone.suspendedSpells[0].ownerIndex, 1); assert.equal(remote.b.ruleZone.suspendedSpells[0].card.instanceId, card.instanceId);
    assert.deepEqual(remote.engine.checkStateIntegrity(), []); peer.dispose();
    assert.equal(remote.b.lp, 5000); assert.equal(remote.b.graveyard.filter(c => c.instanceId === card.instanceId).length, 1); controller.dispose();
});

test("AI和玩家共用发动入口，真实效果到期才执行", () => {
    const { state, engine, a, zone } = setup(); a.lp = 5000; a.graveyard.push(unit("dead")); const card = createCardInstance(getCardById("nc_sp_ss_004")); a.hand.push(card);
    const ui = { addLog() {}, render() {} }, controller = new GameController(state, engine, ui);
    const action = { kind: "spell", instanceId: card.instanceId };
    assert.equal(controller._executeAiPlayAction(action, { visuals: false }).success, true);
    assert.equal(a.lp, 5000); assert.equal(zone.suspendedSpells.length, 1); engine.endTurn(); engine.endTurn(); assert.equal(a.lp, 5000); controller.dispose();
});

test("后端跨请求真实延迟魔法，可信目录恢复效果、到期不重扣费用或次数", () => {
    const rule = definition("deferred_spell");
    const invoke = request => JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/backend-rule-resolver.mjs", import.meta.url))], { encoding: "utf8", input: JSON.stringify(request) }));
    const request = { ruleId: rule.id, state: { turn: 2, phase: "main_1", players: [
        { lp: 5000, ruleZone: { card: { id: rule.id } }, hand: [{ id: "nc_sp_ss_004", instanceId: "spell" }], graveyard: ["water_009"] }, {},
    ] }, action: { type: "activateSpell", instanceId: "spell" } };
    const cast = invoke(request); assert.equal(cast.result.success, true, JSON.stringify(cast)); assert.equal(cast.state.players[0].lp, 5000);
    assert.equal(cast.state.players[0].ruleZone.suspendedSpells[0].card.instanceId, "spell");
    cast.state.players[0].ruleZone.suspendedSpells[0].card.effects = [{ type: "forgedDamage" }];
    const endA = invoke({ ruleId: rule.id, state: cast.state, action: { type: "endTurn" } });
    const endB = invoke({ ruleId: rule.id, state: endA.state, action: { type: "endTurn" } });
    assert.equal(endB.state.players[0].ruleZone, null); assert.equal(endB.state.players[0].lp, 5000);
    assert.equal(endB.state.players[0].graveyard.filter(c => c.instanceId === "spell").length, 1);
    assert.deepEqual(endB.state.players[0].themedUses, cast.state.players[0].themedUses);
});
