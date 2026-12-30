import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { GameState, Player, createCardInstance } from "../js/model.js";
import { GameEngine } from "../js/engine.js";
import { GameController } from "../js/controller.js";
import { AI_POSTER_CARDS } from "../js/ai-poster-cards.js";

const definition = kind => AI_POSTER_CARDS.find(card => card.enabled && card.ruleKind === kind);
const unit = (id, attack = 100) => createCardInstance({ id, name: id, type: "monster", level: 3, attack, defense: 100, effects: [] });
function setup() {
    const state = new GameState(); state.players = [new Player("A", []), new Player("B", [])]; state.turn = 2; state.phase = "main_1"; state.firstTurn = false;
    const engine = new GameEngine(state), [a, b] = state.players;
    a.hand.push(createCardInstance(definition("curtain_rebirth"))); assert.equal(engine.activateRule(a, 0).success, true);
    return { state, engine, a, b, zone: a.ruleZone };
}

test("双方实际破坏先正常入墓，下一结束阶段换席重登场，状态重置而实例唯一", () => {
    const { engine, a, b, zone } = setup(), one = unit("one"), two = unit("two");
    one.currentAttack = 5000; one.themedState = { charges: 3 }; a.monsterZone.push(one); b.monsterZone.push(two);
    engine.destroyFieldMonster(a, one); engine.destroyFieldMonster(b, two);
    assert.equal(a.graveyard[0], one); assert.equal(b.graveyard[0], two); assert.equal(zone.rebirthQueue.length, 2);
    const events = []; engine.eventBus.on("onSpecialSummon", event => events.push(event)); engine.endTurn();
    assert.equal(a.monsterZone[0], two); assert.equal(b.monsterZone[0], one); assert.equal(one.currentAttack, 100);
    assert.equal(one.position, "defense"); assert.deepEqual(one.themedState, {}); assert.equal(one.canAttack, false);
    assert.equal(zone.rebirthQueue.length, 0); assert.equal(a.graveyard.length + b.graveyard.length, 0); assert.equal(events.length, 2);
    assert.deepEqual(engine.checkStateIntegrity(), []);
});

test("不追溯旧墓地、不登记祭品、衍生物、破坏后自返手牌或已除外的角色", () => {
    for (const mode of ["old", "token", "return", "exile", "tribute"]) {
        const { state, engine, a, b, zone } = setup(), card = unit("source");
        if (mode === "old") a.graveyard.push(card);
        else {
            a.monsterZone.push(card);
            if (mode === "token") card.isToken = true;
            if (mode === "return") card.effects = [{ type: "reviveToHand" }];
            if (mode === "exile") b.ruleZone = { card: createCardInstance(definition("grave_exile")), activatedTurn: 2 };
            if (mode === "tribute") {
                const high = unit("high"); high.level = 5; a.hand.push(high); engine.normalSummon(a, 0); engine.selectTribute(card); engine.confirmTribute();
            } else engine.destroyFieldMonster(a, card);
        }
        assert.equal(zone.rebirthQueue?.length || 0, 0); assert.equal(state.gameOver, false);
    }
});

test("闭墓、特殊召唤禁令与满场不移牌，该次登记放弃，不留待以后绕过", () => {
    for (const mode of ["closed", "blocked", "full"]) {
        const { engine, a, b, zone } = setup(), card = unit("source"); a.monsterZone.push(card); engine.destroyFieldMonster(a, card);
        if (mode === "closed") b.ruleZone = { card: createCardInstance(definition("closed_grave")), activatedTurn: 2 };
        if (mode === "blocked") b.cannotSpecialSummonThisTurn = true;
        if (mode === "full") b.monsterZone.push(...Array.from({ length: 5 }, (_, i) => unit(`full${i}`)));
        engine.endTurn(); assert.ok(a.graveyard.includes(card)); assert.equal(zone.rebirthQueue.length, 0);
        assert.equal(a.lp + b.lp, 16000); assert.ok(!b.monsterZone.includes(card));
        b.monsterZone = []; b.cannotSpecialSummonThisTurn = false; engine.endTurn(); assert.ok(!b.monsterZone.includes(card));
    }
});

test("墓地实例已经移走或重置为新登场实例，不追踪到其他区域、不复制", () => {
    for (const mode of ["hand", "generation"]) {
        const { engine, a, b, zone } = setup(), card = unit("source"); a.monsterZone.push(card); engine.destroyFieldMonster(a, card);
        if (mode === "hand") { a.graveyard.pop(); a.hand.push(card); }
        else card.fieldGeneration = (card.fieldGeneration || 0) + 1;
        engine.endTurn(); assert.ok(!b.monsterZone.includes(card)); assert.equal(zone.rebirthQueue.length, 0);
        assert.equal(mode === "hand" ? a.hand[0] : a.graveyard[0], card);
    }
});

test("结束阶段原有效果新登记，以及重登场后被破坏的新登记，都等待下一结束阶段", () => {
    const { state, engine, a, b, zone } = setup(), card = unit("source"); a.monsterZone.push(card);
    let killed = false; engine.eventBus.on("onTurnEnd", () => { if (!killed) { killed = true; engine.destroyFieldMonster(a, card); } });
    engine.endTurn(); assert.equal(a.graveyard[0], card); assert.equal(zone.rebirthQueue.length, 1); assert.equal(b.monsterZone.length, 0);
    engine.endTurn(); assert.equal(b.monsterZone[0], card); assert.equal(a.ruleZone, null);
    const second = setup(), first = unit("first"); second.a.monsterZone.push(first); second.engine.destroyFieldMonster(second.a, first);
    second.engine._emitSpecialSummon = (owner, summoned) => second.engine.destroyFieldMonster(owner, summoned);
    second.engine.endTurn(); assert.equal(second.zone.rebirthQueue.length, 1); assert.equal(second.b.graveyard[0], first);
    assert.equal(second.zone.rebirthQueue[0].graveOwnerIndex, 1); assert.equal(state.gameOver, false);
});

test("同列连锁各自登记；墓灯成功替代原破坏不登记，交织移走墓地后不复生", () => {
    const pair = setup(), one = unit("one"), two = unit("two"); pair.a.monsterZone.push(one); pair.b.monsterZone.push(two);
    pair.b.ruleZone = { card: createCardInstance(definition("column_chain")), activatedTurn: 2 }; pair.engine.destroyFieldMonster(pair.a, one);
    assert.equal(pair.zone.rebirthQueue.length, 2); pair.engine.endTurn(); assert.equal(pair.a.monsterZone[0], two); assert.equal(pair.b.monsterZone[0], one);
    const woven = setup(), victim = unit("victim"); woven.a.monsterZone.push(victim); woven.engine.destroyFieldMonster(woven.a, victim);
    woven.b.ruleZone = { card: createCardInstance(definition("grave_weave")), activatedTurn: 2 }; woven.engine.endTurn();
    assert.ok(woven.a.deck.includes(victim)); assert.equal(woven.b.monsterZone.length, 0);
    const guard = setup(), attacker = unit("attacker", 1000), target = unit("target"); attacker.canAttack = true;
    guard.state.phase = "battle"; guard.a.monsterZone.push(attacker); guard.b.monsterZone.push(target); guard.b.graveyard.push(unit("material"));
    guard.b.ruleZone = { card: createCardInstance(definition("grave_bastion")), activatedTurn: 2 }; guard.engine.attack(attacker, target);
    assert.equal(guard.zone.rebirthQueue?.length || 0, 0);
});

test("规则到期丢弃未执行登记，不遗留复生限制；对手规则不受影响", () => {
    const { engine, a, b, zone } = setup(); engine.endTurn();
    b.ruleZone = { card: createCardInstance(definition("silent")), activatedTurn: 2 };
    const source = unit("source"); b.monsterZone.push(source);
    engine.eventBus.on("onTurnEnd", () => { if (b.monsterZone.includes(source)) engine.destroyFieldMonster(b, source); });
    engine.endTurn(); assert.equal(a.ruleZone, null); assert.equal(zone.rebirthQueue.length, 1); assert.ok(b.ruleZone);
    engine.endTurn(); assert.equal(a.monsterZone.length, 0); assert.ok(b.graveyard.includes(source));
});

test("PvP换座恢复墓地归属与目的玩家，同一实例在对手控制下登场", () => {
    const local = setup(), remote = setup(), card = unit("source"); local.a.monsterZone.push(card); local.engine.destroyFieldMonster(local.a, card);
    const ui = { addLog() {}, render() {} }, controller = new GameController(local.state, local.engine, ui), peer = new GameController(remote.state, remote.engine, ui);
    peer._applyPvpSnapshot(JSON.parse(JSON.stringify(controller._serializePvpState())));
    assert.equal(remote.b.ruleZone.rebirthQueue[0].graveOwnerIndex, 1); assert.equal(remote.b.ruleZone.rebirthQueue[0].destinationIndex, 0);
    remote.engine.endTurn(); assert.equal(remote.a.monsterZone[0].instanceId, card.instanceId); assert.equal(remote.b.graveyard.length, 0);
    assert.deepEqual(remote.engine.checkStateIntegrity(), []); controller.dispose(); peer.dispose();
});

test("服务器战斗登记后跨请求重登场，拒绝伪造效果，闭墓实际阻止复生", () => {
    const rule = definition("curtain_rebirth");
    const invoke = request => JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/backend-rule-resolver.mjs", import.meta.url))], { encoding: "utf8", input: JSON.stringify(request) }));
    const request = { ruleId: rule.id, state: { turn: 2, phase: "battle", players: [
        { ruleZone: { card: { id: rule.id } }, monsterZone: [{ id: "water_007", instanceId: "attacker", currentAttack: 1000, canAttack: true }] },
        { monsterZone: [{ id: "water_007", instanceId: "victim", currentAttack: 100 }] },
    ] }, action: { type: "attack", attackerId: "attacker", targetId: "victim" } };
    const battle = invoke(request); assert.equal(battle.result.success, true, JSON.stringify(battle)); assert.equal(battle.state.players[0].ruleZone.rebirthQueue.length, 1);
    const tampered = structuredClone(battle.state); tampered.players[1].graveyard[0].effects = [{ type: "forgedDamage" }];
    const end = invoke({ ruleId: rule.id, state: tampered, action: { type: "endTurn" } });
    assert.equal(end.state.players[0].monsterZone[1].instanceId, "victim"); assert.equal(end.state.players[1].graveyard.length, 0);
    assert.equal(end.state.players[0].monsterZone[1].position, "defense"); assert.equal(end.state.players[1].lp, 7100);
    assert.ok(!end.state.players[0].monsterZone[1].effects.some(effect => effect.type === "forgedDamage"));
    const closed = structuredClone(battle.state); closed.players[1].ruleZone = { card: { id: definition("closed_grave").id } };
    const blocked = invoke({ ruleId: rule.id, state: closed, action: { type: "endTurn" } });
    assert.equal(blocked.state.players[1].graveyard[0].instanceId, "victim"); assert.equal(blocked.state.players[0].ruleZone.rebirthQueue.length, 0);
});
