import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { GameState, Player, createCardInstance } from "../js/model.js";
import { GameEngine } from "../js/engine.js";
import { GameController } from "../js/controller.js";
import { AI_POSTER_CARDS } from "../js/ai-poster-cards.js";
import { getCardById } from "../js/catalog.js";
import { ruleFormationAvailability } from "../js/rule-formation-runtime.js";
import { ruleFormationHtml } from "../js/rule-formation-view.js";

const unit = (id, attack = 1000) => { const card = createCardInstance({ id, name: id, type: "monster", level: 3, attack, defense: 100, effects: [] }); card.canAttack = true; return card; };
function setup() {
    const state = new GameState(); state.players = [new Player("A", []), new Player("B", [])]; state.turn = 2; state.phase = "main_1"; state.firstTurn = false;
    const engine = new GameEngine(state), [a, b] = state.players;
    a.ruleZone = { card: createCardInstance({ id: "formation", type: "rule", ruleKind: "formation_shift" }), activatedTurn: 2 };
    for (const player of state.players) player.monsterZone.push(unit(`${player.name}-1`), unit(`${player.name}-2`));
    const shift = (player = state.currentPlayer, first = player.monsterZone[0], second = player.monsterZone[1]) => engine.shiftRuleFormation(player, a.ruleZone?.card.instanceId, first.instanceId, first.fieldGeneration || 0, second.instanceId, second.fieldGeneration || 0);
    return { state, engine, a, b, shift };
}

test("双方各自一次换位，无离场登场事件且不重置任何卡牌资源", () => {
    const { state, engine, a, b, shift } = setup();
    for (const seat of [0, 1]) {
        state.currentPlayerIndex = seat; const player = state.currentPlayer, [first, second] = player.monsterZone;
        first.attacksMadeThisTurn = 1; first.hasAttackedThisTurn = true; first.oncePerTurnUsed = true; first.themedState = { charges: 2, statuses: { burn: 1 } };
        second.faceUp = false; second.faceDown = true;
        const before = [first, second].map(card => JSON.stringify(card)), events = [];
        engine.eventBus.on("onSummon", event => events.push(event)); engine.eventBus.on("onDestroy", event => events.push(event));
        assert.equal(shift(player).success, true); assert.deepEqual(player.monsterZone, [second, first]);
        assert.deepEqual([first, second].map(card => JSON.stringify(card)), before); assert.equal(events.length, 0); assert.equal(player.lp, 8000);
        assert.equal(shift(player).success, false); assert.deepEqual(player.monsterZone, [second, first]);
    }
    assert.equal(a.ruleZone.formationUses[0], state.turn); assert.equal(a.ruleZone.formationUses[1], state.turn); assert.equal(b.ruleZone, null);
});

test("非法阶段、非己方、失效代数、相同目标和待处理结算均不消耗机会", () => {
    for (const mode of ["battle", "opponent", "generation", "same", "pendingBattleReplay", "pendingAction", "pendingTribute", "pendingResponse", "trap"]) {
        const { state, engine, a, shift } = setup(), before = a.monsterZone.map(card => card.instanceId);
        if (mode === "battle") state.phase = "battle";
        if (mode === "opponent") state.currentPlayerIndex = 1;
        if (mode.startsWith("pending")) state[mode] = {};
        if (mode === "trap") engine.pendingBattleTrapConfirm = {};
        const result = mode === "generation" ? engine.shiftRuleFormation(a, a.ruleZone.card.instanceId, a.monsterZone[0].instanceId, 99, a.monsterZone[1].instanceId, 0)
            : mode === "same" ? shift(a, a.monsterZone[0], a.monsterZone[0]) : shift(a);
        assert.equal(result.success, false, mode); assert.deepEqual(a.monsterZone.map(card => card.instanceId), before); assert.equal(a.ruleZone.formationUses, undefined);
    }
});

test("换位改变对位攻击并保留已攻击实例的次数，不能复位已攻击角色", () => {
    const { state, engine, a, b, shift } = setup(), [ready, spent] = a.monsterZone; spent.canAttack = false; spent.hasAttackedThisTurn = true; spent.attacksMadeThisTurn = 1;
    b.monsterZone = [unit("wall", 5000)]; b.ruleZone = { card: { ruleKind: "lane_front" } };
    assert.equal(engine.canAttackPlayer(ready), false); assert.equal(shift().success, true); assert.equal(engine.canAttackPlayer(ready), true);
    state.phase = "battle"; assert.equal(engine.attack(ready, "player").damage, 1000); assert.equal(engine.attack(spent, b.monsterZone[0]).success, false);
    assert.equal(spent.attacksMadeThisTurn, 1);
});

test("同列连锁按换位后的实际同列破坏，不保留旧位置绑定", () => {
    const { engine, a, b, shift } = setup(), [first, second] = a.monsterZone, [oppositeFirst, oppositeSecond] = b.monsterZone;
    b.ruleZone = { card: { ruleKind: "column_chain" } }; assert.equal(shift().success, true);
    assert.equal(engine.destroyFieldMonster(a, first), true); assert.ok(b.monsterZone.includes(oppositeFirst)); assert.ok(b.graveyard.includes(oppositeSecond)); assert.ok(a.monsterZone.includes(second));
});

test("回合独立计数，到期只撤销权限而不撤销位置", () => {
    const { state, engine, a, shift } = setup(), [first, second] = a.monsterZone; assert.equal(shift().success, true);
    engine.endTurn(); assert.ok(a.ruleZone); state.phase = "main_1";
    engine.endTurn(); assert.equal(a.ruleZone, null); assert.deepEqual(a.monsterZone, [second, first]); assert.equal(shift().success, false);
});

test("AI换位选择纯只读，优先给尚可攻击者空对位且执行原引擎动作", () => {
    const { state, engine, a, b } = setup(); b.ruleZone = { card: { ruleKind: "lane_front" } }; b.monsterZone = [unit("wall", 5000)];
    a.monsterZone[1].canAttack = false; a.monsterZone[1].attacksMadeThisTurn = 1;
    const controller = new GameController(state, engine, { addLog() {}, render() {} }), before = JSON.stringify(state);
    const action = controller._chooseAiFormationAction(); assert.equal(action.kind, "formation"); assert.equal(JSON.stringify(state), before);
    const attacker = a.monsterZone[0]; assert.equal(controller._executeAiPlayAction(action, { visuals: false }).success, true); assert.equal(a.monsterZone[1], attacker);
    assert.equal(engine.canAttackPlayer(attacker), true); assert.equal(controller._chooseAiFormationAction(), null); controller.dispose();
});

test("规则详情提供玩家换位入口，非法重复不发网络动作，纯HTML正确转义", () => {
    const { state, engine, a } = setup(), controller = new GameController(state, engine, { addLog() {}, render() {} }), sent = [];
    controller.mode = "local"; controller._pvpSend = action => sent.push(action); controller.refresh = () => {};
    const [first, second] = a.monsterZone; first.name = '<img src=x onerror="bad">';
    const html = ruleFormationHtml(controller.getRuleFormationView(0), 0); assert.ok(html.includes("data-formation-shift")); assert.ok(html.includes("&lt;img")); assert.ok(!html.includes("<img src=x"));
    assert.equal(controller.shiftRuleFormation(0, first.instanceId, 0, second.instanceId, 0).success, true); assert.equal(sent.length, 1);
    assert.equal(controller.shiftRuleFormation(0, first.instanceId, 0, second.instanceId, 0).success, false); assert.equal(sent.length, 1); controller.dispose();
});

test("PvP换座映射双方预算，区域顺序和登场代数保留，恢复后不能重复换位", () => {
    const local = setup(), remote = setup(), rule = AI_POSTER_CARDS.find(card => card.ruleKind === "formation_shift");
    local.a.ruleZone = { card: createCardInstance(rule), activatedTurn: 2 };
    local.a.monsterZone = [createCardInstance(getCardById("water_007")), createCardInstance(getCardById("water_009"))];
    local.a.monsterZone[1].fieldGeneration = 3;
    const [first, second] = local.a.monsterZone; assert.equal(local.shift(local.a).success, true);
    const ui = { addLog() {}, render() {} }, controller = new GameController(local.state, local.engine, ui), peer = new GameController(remote.state, remote.engine, ui);
    peer._applyPvpSnapshot(JSON.parse(JSON.stringify(controller._serializePvpState())));
    const owner = remote.state.currentPlayer, zone = remote.state.players.find(player => player.ruleZone)?.ruleZone;
    assert.equal(owner.monsterZone[0].instanceId, second.instanceId); assert.equal(owner.monsterZone[0].fieldGeneration, 3);
    assert.equal(zone.formationUses[remote.state.currentPlayerIndex], remote.state.turn);
    assert.equal(remote.engine.shiftRuleFormation(owner, zone.card.instanceId, first.instanceId, 0, second.instanceId, 3).success, false);
    remote.state.currentPlayerIndex = 1 - remote.state.currentPlayerIndex;
    assert.equal(ruleFormationAvailability(remote.engine, remote.state.currentPlayer, zone).canShift, true);
    controller.dispose(); peer.dispose();
});

test("服务器真实执行双方换位、拒绝失效与重复动作和待处理选择，不改变角色数据", () => {
    const rule = AI_POSTER_CARDS.find(card => card.ruleKind === "formation_shift");
    const invoke = request => JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/backend-rule-resolver.mjs", import.meta.url))], { encoding: "utf8", input: JSON.stringify(request) }));
    for (const seat of [0, 1]) {
        const players = [{ ruleZone: { card: { id: rule.id, instanceId: "rule" } } }, {}];
        players[seat].monsterZone = [{ id: "water_007", instanceId: "first", currentAttack: 1700, attacksMadeThisTurn: 1, hasAttackedThisTurn: true, oncePerTurnUsed: true, themedState: { charges: 2 } },
            { id: "water_009", instanceId: "second", fieldGeneration: 3, faceUp: false, faceDown: true }];
        const request = { ruleId: rule.id, state: { turn: 2, phase: "main_1", currentPlayerIndex: seat, players },
            action: { type: "shiftRuleFormation", ruleId: "rule", firstId: "first", firstGeneration: 0, secondId: "second", secondGeneration: 3 } };
        const baseline = invoke({ ...request, action: { ...request.action, secondGeneration: 2 } }); assert.equal(baseline.result.success, false);
        assert.equal(baseline.state.players[0].ruleZone.formationUses[seat], undefined);
        const hit = invoke(request); assert.equal(hit.result.success, true, JSON.stringify(hit)); const owner = hit.state.players[seat];
        assert.deepEqual(owner.monsterZone.map(card => card.instanceId), ["second", "first"]); assert.equal(owner.monsterZone[1].attacksMadeThisTurn, 1);
        assert.equal(owner.monsterZone[1].currentAttack, 1700); assert.equal(owner.monsterZone[1].themedState.charges, 2); assert.equal(owner.monsterZone[0].fieldGeneration, 3); assert.equal(owner.lp, 8000);
        const repeated = invoke({ ...request, state: hit.state }); assert.equal(repeated.result.success, false); assert.deepEqual(repeated.state.players[seat].monsterZone, owner.monsterZone);
        for (const pending of ["pendingAction", "pendingTribute", "pendingResponse", "pendingBattleReplay"]) {
            const locked = structuredClone(request); locked.state[pending] = pending === "pendingBattleReplay" ? { attackerId: "first" } : {};
            const denied = invoke(locked); assert.equal(denied.result.success, false, pending); assert.deepEqual(denied.state.players[seat].monsterZone.map(card => card.instanceId), ["first", "second"]);
        }
    }
});
