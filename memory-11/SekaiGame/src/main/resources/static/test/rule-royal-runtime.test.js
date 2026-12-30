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
function setup({ empty = false } = {}) {
    const state = new GameState(); state.players = [new Player("A", []), new Player("B", [])]; state.turn = 2; state.phase = "main_1"; state.firstTurn = false;
    const engine = new GameEngine(state), [a, b] = state.players;
    if (!empty) { a.monsterZone.push(unit("A-anchor", 1000)); b.monsterZone.push(unit("B-anchor")); }
    a.hand.push(createCardInstance(definition("royal_anchor"))); assert.equal(engine.activateRule(a, 0).success, true);
    return { state, engine, a, b, zone: a.ruleZone };
}

test("发动只登记双方首个表侧非衍生物；之后首个真实登场补齐，不追溯旧破坏", () => {
    const { state, engine, a, b, zone } = setup({ empty: true });
    assert.deepEqual(zone.royalAnchors, undefined);
    const old = unit("old"); a.graveyard.push(old); a.hand.push(unit("new"));
    assert.equal(engine.normalSummon(a, 0).success, true); assert.equal(zone.royalAnchors[0].name, "new");
    const token = unit("token"); token.isToken = true; b.monsterZone.push(token); engine._emitSpecialSummon(b, token);
    assert.equal(zone.royalAnchors[1], undefined);
    const actual = unit("actual"); b.monsterZone.push(actual); engine._emitSpecialSummon(b, actual);
    assert.equal(zone.royalAnchors[1].name, "actual"); assert.equal(state.gameOver, false);
});

test("纯预览指出誓席败北且不改状态，实际战斗破坏后在结算检查时判胜", () => {
    const { state, engine, a, b } = setup(); state.phase = "battle"; const attacker = a.monsterZone[0], target = b.monsterZone[0]; attacker.canAttack = true;
    const before = JSON.stringify(state), preview = engine.predictBattle(attacker, target);
    assert.deepEqual(preview.ruleDefeatedSeats, [1]); assert.equal(JSON.stringify(state), before);
    assert.equal(engine.attack(attacker, target).success, true); assert.equal(b.ruleDefeatReason, "royal_anchor");
    assert.equal(b.lp, 7100); assert.equal(engine.checkGameOver(), true); assert.equal(state.winner, 0); assert.match(state.winReason, /花冠之誓/);
});

test("保护和墓灯成功阻止破坏时不败北；效果破坏、破坏后返手仍成立败北", () => {
    for (const mode of ["immune", "grave", "effect", "return"]) {
        const { state, engine, a, b } = setup(), attacker = a.monsterZone[0], target = b.monsterZone[0]; attacker.canAttack = true;
        if (mode === "immune") target.cannotBeDestroyedByBattle = true;
        if (mode === "grave") { b.ruleZone = { card: createCardInstance(definition("grave_bastion")), activatedTurn: 2 }; b.graveyard.push(unit("material")); }
        if (mode === "return") target.effects = [{ type: "reviveToHand" }];
        if (mode === "effect" || mode === "return") engine.destroyFieldMonster(b, target);
        else { state.phase = "battle"; engine.attack(attacker, target); }
        assert.equal(engine.checkGameOver(), mode === "effect" || mode === "return");
        if (mode === "return") assert.ok(b.hand.includes(target));
    }
});

test("非破坏离场重登场是新实例，不补选；控制权转移不会转移誓约败北所属", () => {
    const { state, engine, a, b, zone } = setup(), source = a.monsterZone[0];
    a.monsterZone = []; engine.resetFieldCard(source); a.monsterZone.push(source);
    engine.destroyFieldMonster(a, source); assert.equal(engine.checkGameOver(), false); assert.ok(zone.royalAnchors[0]);
    const other = setup(), crown = other.a.monsterZone.shift(); other.b.monsterZone.push(crown);
    other.engine.destroyFieldMonster(other.b, crown); assert.equal(other.engine.checkGameOver(), true); assert.equal(other.state.winner, 1);
    assert.equal(other.b.ruleDefeatReason, null); assert.equal(state.gameOver, false);
});

test("同列连锁使双方誓席同时破坏则平局；对手LP也归零时同样平局", () => {
    const { state, engine, a, b } = setup(); b.ruleZone = { card: createCardInstance(definition("column_chain")), activatedTurn: 2 };
    engine.destroyFieldMonster(a, a.monsterZone[0]); assert.equal(engine.checkGameOver(), true);
    assert.equal(state.isDraw, true); assert.equal(state.winner, null);
    const other = setup(); other.engine.destroyFieldMonster(other.a, other.a.monsterZone[0]); other.b.lp = 0;
    other.engine.checkGameOver(); assert.equal(other.state.isDraw, true);
});

test("到期阶段实际破坏不能通过规则移除逃避败北；正常到期之后不再触发", () => {
    const one = setup(); one.engine.endTurn();
    one.engine.eventBus.on("onTurnEnd", () => one.engine.destroyFieldMonster(one.a, one.a.monsterZone[0]));
    one.engine.endTurn(); assert.equal(one.a.ruleZone, null); assert.equal(one.state.gameOver, true); assert.equal(one.state.winner, 1);
    const two = setup(); two.engine.endTurn(); two.engine.endTurn(); assert.equal(two.a.ruleZone, null);
    two.engine.destroyFieldMonster(two.a, two.a.monsterZone[0]); assert.equal(two.engine.checkGameOver(), false);
});

test("誓席破坏后的原有效果仍结算，但已经成立的败北不能被六色终章反转", () => {
    const { state, engine, a, b } = setup();
    b.ruleZone = { card: createCardInstance(definition("sixfold_finale")), activatedTurn: 2, summonedAttributes: { 0: ["fire", "water", "wind", "earth", "light", "dark"] } };
    let resolved = false; engine.eventBus.on("onDestroyed", () => { resolved = true; a.heal(100); });
    engine.destroyFieldMonster(a, a.monsterZone[0]); assert.equal(resolved, true); assert.equal(state.gameOver, false);
    assert.equal(engine.checkSpecialVictory(a).success, false); engine.checkGameOver(); assert.equal(state.winner, 1);
});

test("AI优先摧毁可获胜誓席，避免因同列连带摧毁自己誓席的攻击", () => {
    const one = setup(), ui = { addLog() {}, render() {} }; one.state.phase = "battle"; one.a.monsterZone[0].canAttack = true;
    one.b.monsterZone.push(unit("weak", 0));
    const controller = new GameController(one.state, one.engine, ui), action = controller.chooseAiBattleAction();
    assert.equal(action.target, one.b.monsterZone[0]); assert.equal(action.score, 100000);
    one.b.ruleZone = { card: createCardInstance(definition("column_chain")), activatedTurn: 2 };
    const safe = controller.chooseAiBattleAction(); assert.equal(safe?.target, one.b.monsterZone[1]); controller.dispose();
});

test("PvP换座保留誓约所属与身份；破坏时按原所属判负，双方LP不被改写", () => {
    const one = setup(), two = setup(), ui = { addLog() {}, render() {} };
    const local = new GameController(one.state, one.engine, ui), peer = new GameController(two.state, two.engine, ui);
    peer._applyPvpSnapshot(JSON.parse(JSON.stringify(local._serializePvpState())));
    assert.equal(two.b.ruleZone.royalAnchors[1].name, "A-anchor");
    two.engine.destroyFieldMonster(two.b, two.b.monsterZone[0]); two.engine.checkGameOver();
    assert.equal(two.state.winner, 0); assert.equal(two.a.lp + two.b.lp, 16000); local.dispose(); peer.dispose();
});

test("服务器真实登记、战斗破坏触发败北，后续请求不能继续行动", () => {
    const rule = definition("royal_anchor");
    const invoke = request => JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/backend-rule-resolver.mjs", import.meta.url))], { encoding: "utf8", input: JSON.stringify(request) }));
    const opened = invoke({ ruleId: rule.id, state: { turn: 2, phase: "main_1", players: [
        { hand: [{ id: rule.id, instanceId: "rule" }], monsterZone: [{ id: "water_007", instanceId: "attacker", currentAttack: 1000, canAttack: true }] },
        { monsterZone: [{ id: "water_007", instanceId: "victim", currentAttack: 100 }] },
    ] }, action: { type: "activateRule", cardId: rule.id } });
    assert.equal(opened.result.success, true); assert.equal(opened.state.players[0].ruleZone.royalAnchors[1].identity, "victim:0");
    opened.state.phase = "battle";
    const battle = invoke({ ruleId: rule.id, state: opened.state, action: { type: "attack", attackerId: "attacker", targetId: "victim" } });
    assert.equal(battle.state.gameOver, true); assert.equal(battle.state.winner, 0); assert.equal(battle.state.players[1].lp, 7100);
    const replay = invoke({ ruleId: rule.id, state: battle.state, action: { type: "draw" } }); assert.equal(replay.result.success, false);
});
