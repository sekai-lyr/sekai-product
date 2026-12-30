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
const unit = (id, type, value, attack = 1000) => createCardInstance({ id, name: id, type: "monster", level: 3, attack, defense: 700,
    effects: [{ type, value, trigger: "manual" }] });
function setup() {
    const state = new GameState(); state.players = [new Player("A", []), new Player("B", [])];
    state.phase = "main_1"; state.turn = 2; state.firstTurn = false; state.currentPlayerIndex = 0;
    const engine = new GameEngine(state), [a, b] = state.players;
    a.hand.push(createCardInstance(definition("script_circuit"))); assert.equal(engine.activateRule(a, 0).success, true);
    return { state, engine, a, b };
}

test("换页双方循环传递完整效果条文，身体数值与已用次数不交换，借用效果实际结算", () => {
    const { state, engine, a, b } = setup();
    const first = unit("first", "healPlayer", 100, 100), next = unit("next", "drawCards", 1, 200), last = unit("last", "directDamage", 300, 300);
    first.oncePerTurnUsed = true;
    a.monsterZone.push(first, next, last);
    b.monsterZone.push(unit("b-first", "healPlayer", 200), unit("b-next", "directDamage", 400));
    engine.endTurn();
    assert.deepEqual(a.monsterZone.map(card => card.effects[0].type), ["directDamage", "healPlayer", "drawCards"]);
    assert.deepEqual(a.monsterZone.map(card => card.currentAttack), [100, 200, 300]);
    assert.equal(first.oncePerTurnUsed, true);
    state.phase = "main_1";
    assert.equal(engine.getMonsterEffectAvailability(b, b.monsterZone[0], 0).canActivate, true);
    engine.triggerAllEffects(b, b.monsterZone[0], "manual"); assert.equal(a.lp, 7600);
    engine.triggerAllEffects(b, b.monsterZone[1], "manual"); assert.equal(b.lp, 8200);
});

test("换页排除里侧与衍生物，不足两只时不变，不提前执行借来的登场效果", () => {
    const { engine, a, b } = setup();
    const source = unit("source", "healPlayer", 500), hidden = unit("hidden", "directDamage", 900), token = unit("token", "drawCards", 1);
    hidden.faceUp = false; token.isToken = true; a.monsterZone.push(source, hidden, token);
    b.monsterZone.push(unit("alone", "directDamage", 100));
    engine.endTurn();
    assert.equal(source.ruleEffectSourceId, undefined); assert.equal(hidden.ruleEffectSourceId, undefined);
    assert.equal(token.ruleEffectSourceId, undefined); assert.equal(b.monsterZone[0].ruleEffectSourceId, undefined);
    assert.equal(a.lp, 8000); assert.equal(b.lp, 8000);
});

test("规则到期还原离场到手牌、牌库、墓地、除外和临时除外中的同一实例", () => {
    const { engine, a, b } = setup();
    const actors = [unit("a", "healPlayer", 100), unit("b", "directDamage", 200), unit("c", "drawCards", 1), unit("d", "healPlayer", 400), unit("e", "directDamage", 500)];
    a.monsterZone.push(...actors.slice(0, 3)); b.monsterZone.push(...actors.slice(3));
    const originals = actors.map(card => structuredClone(card.effects)); engine.endTurn();
    a.monsterZone = []; b.monsterZone = [];
    a.hand.push(actors[0]); a.deck.push(actors[1]); a.graveyard.push(actors[2]);
    b.banished.push(actors[3]); b._tempBanished.push({ card: actors[4], returnTurn: 99, ownerIndex: 1 });
    engine.endTurn(); assert.equal(a.ruleZone, null);
    for (const [index, actor] of actors.entries()) {
        assert.deepEqual(actor.effects, originals[index]); assert.equal(actor.ruleEffectLeaseId, undefined);
        assert.equal(actor.ruleEffectSourceId, undefined); assert.equal(actor._ruleOriginalEffects, undefined);
    }
});

test("已记录的发动次数不被轮换重置，静默展厅仍禁止借来的主动技且不支付代价", () => {
    const { state, engine, a, b } = setup();
    const first = unit("first", "directDamage", 300), second = unit("second", "healPlayer", 100);
    first.effects[0].cost = { type: "payLife", value: 300 }; b.monsterZone.push(first, second);
    engine.endTurn(); state.phase = "main_1";
    b.hand.push(createCardInstance(definition("silent"))); assert.equal(engine.activateRule(b, 0).success, true);
    assert.equal(engine.getMonsterEffectAvailability(b, second, 0).canActivate, false);
    assert.equal(engine.triggerAllEffects(b, second, "manual"), null); assert.equal(b.lp, 8000);
    assert.equal(a.lp, 8000);
});

test("PvP按可信原始ID恢复借用条文，退出及无主快照清除临时借用", () => {
    const local = setup();
    const water = createCardInstance(getCardById("water_007")), fire = createCardInstance(getCardById("source_monster_014"));
    local.b.monsterZone.push(water, fire); local.engine.endTurn();
    const ui = { render() {}, addLog() {} }, controller = new GameController(local.state, local.engine, ui);
    const snapshot = JSON.parse(JSON.stringify(controller._serializePvpState()));
    const remote = setup(), peer = new GameController(remote.state, remote.engine, ui);
    peer._applyPvpSnapshot(snapshot);
    assert.equal(remote.a.monsterZone[0].effects[0].action, "ignite");
    assert.equal(remote.a.monsterZone[0].ruleEffectSourceId, "source_monster_014");
    const orphan = structuredClone(snapshot); orphan.players[0].ruleZone = null;
    peer._applyPvpSnapshot(orphan);
    assert.equal(remote.a.monsterZone[0].effects[0].action, "recover");
    assert.equal(remote.a.monsterZone[0].ruleEffectSourceId, undefined);
    peer._applyPvpSnapshot(snapshot); peer.dispose();
    assert.equal(remote.a.monsterZone[0].effects[0].action, "recover"); controller.dispose();
});

test("服务器跨请求真正发动借来的点燃，忽略伪造效果，重复发动不再结算，到期还原", () => {
    const invoke = payload => JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/backend-rule-resolver.mjs", import.meta.url))], { input: JSON.stringify(payload), encoding: "utf8" }));
    const rule = definition("script_circuit");
    const first = invoke({ ruleId: rule.id, state: { turn: 2, phase: "main_1", players: [
        { ruleZone: { card: { id: rule.id } }, monsterZone: [{ id: "water_007", instanceId: "target" }] },
        { monsterZone: [{ id: "water_007", instanceId: "borrower" }, { id: "source_monster_014", instanceId: "donor" }] },
    ] }, action: { type: "endTurn" } });
    assert.equal(first.success, true, JSON.stringify(first));
    first.state.phase = "main_1";
    first.state.players[1].monsterZone[0].effects = [{ type: "directDamage", value: 99999 }];
    const action = { type: "activateMonsterEffect", instanceId: "borrower", effectIndex: 0, targetId: "target" };
    const cast = invoke({ ruleId: rule.id, state: first.state, action });
    assert.equal(cast.success, true, JSON.stringify(cast)); assert.equal(cast.result.success, true, JSON.stringify(cast.result));
    assert.equal(cast.state.players[0].monsterZone[0].themedState.statuses.burn, 1);
    assert.equal(cast.state.players[0].lp, 8000);
    const repeated = invoke({ ruleId: rule.id, state: cast.state, action });
    assert.equal(repeated.result.success, false);
    assert.equal(repeated.state.players[0].monsterZone[0].themedState.statuses.burn, 1);
    const expired = invoke({ ruleId: rule.id, state: repeated.state, action: { type: "endTurn" } });
    assert.equal(expired.state.players[0].ruleZone, null);
    assert.equal(expired.state.players[1].monsterZone[0].effects[0].action, "recover");
    assert.equal(expired.state.players[1].monsterZone[0].ruleEffectSourceId, undefined);
    cast.state.gameOver = true; cast.state.winner = 1; cast.state.winReason = "已结束对局";
    const terminal = invoke({ ruleId: rule.id, state: cast.state, action: { type: "draw" } });
    assert.equal(terminal.result.success, false); assert.equal(terminal.state.gameOver, true);
    assert.equal(terminal.state.winner, 1); assert.equal(terminal.state.winReason, "已结束对局");
    assert.equal(terminal.state.players[1].monsterZone[0].effects[0].action, "recover");
});
