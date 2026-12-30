import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { GameState, Player, createCardInstance } from "../js/model.js";
import { GameEngine } from "../js/engine.js";
import { GameController } from "../js/controller.js";
import { GameUI } from "../js/ui.js";
import { AI_POSTER_CARDS } from "../js/ai-poster-cards.js";

const definition = kind => AI_POSTER_CARDS.find(card => card.enabled && card.ruleKind === kind);
const unit = (id, attack = 1000) => { const card = createCardInstance({ id, name: id, type: "monster", level: 3, attack, defense: 100, effects: [] }); card.canAttack = true; return card; };
function setup(seat = 0) {
    const state = new GameState(); state.players = [new Player("A", []), new Player("B", [])]; state.turn = 2; state.phase = "main_1"; state.firstTurn = false;
    const engine = new GameEngine(state), [a, b] = state.players;
    a.hand.push(createCardInstance(definition("lane_front"))); assert.equal(engine.activateRule(a, 0).success, true);
    state.currentPlayerIndex = seat; state.phase = "battle";
    return { state, engine, a, b, actor: state.currentPlayer, opponent: state.opponentPlayer };
}

test("双方只能攻击对位角色，空位置可越过其他位置直击；非法操作不占攻击名额", () => {
    for (const seat of [0, 1]) {
        const { engine, actor, opponent } = setup(seat), front = unit("front"), gap = unit("gap"); gap.doubleAttackThisTurn = true; actor.monsterZone.push(front, gap);
        const defender = unit("defender", 5000); opponent.monsterZone.push(defender);
        const before = JSON.stringify([actor, opponent]); assert.equal(engine.predictBattle(gap, defender).outcome, "blocked"); assert.equal(JSON.stringify([actor, opponent]), before);
        assert.equal(engine.attack(gap, defender).success, false); assert.equal(gap.attacksMadeThisTurn, 0);
        assert.equal(engine.attack(front, "player").success, false); assert.equal(front.attacksMadeThisTurn, 0);
        assert.equal(engine.canAttackPlayer(gap), true); assert.equal(engine.attack(gap, "player").damage, 1000);
        assert.equal(opponent.lp, 7000); assert.equal(opponent.monsterZone[0], defender); assert.equal(gap.attacksMadeThisTurn, 1);
        assert.equal(engine.attack(gap, "player").success, true); assert.equal(gap.attacksMadeThisTurn, 2);
        assert.equal(engine.attack(gap, "player").success, false); assert.equal(opponent.lp, 6000);
    }
});

test("角色离场按当前区域顺序补齐，下一宣言重新判断，不沿用旧编号", () => {
    const { engine, actor, opponent } = setup(), first = unit("first"), second = unit("second"), one = unit("one", 100), two = unit("two", 100);
    actor.monsterZone.push(first, second); opponent.monsterZone.push(one, two);
    assert.equal(engine.attack(first, one).success, true); assert.equal(opponent.monsterZone[0], two);
    assert.equal(engine.attack(second, two).success, false); assert.equal(second.attacksMadeThisTurn, 0);
    assert.equal(engine.attack(second, "player").success, true);
});

test("对应里侧目标预览未知，不泄露属性；不能攻击和优先保护都不能越位绕过", () => {
    for (const mode of ["hidden", "untouchable", "priority"]) {
        const { engine, actor, opponent } = setup(), attacker = unit("attacker"), target = unit("secret"); actor.monsterZone.push(attacker); opponent.monsterZone.push(target, unit("other"));
        if (mode === "hidden") { target.faceUp = false; target.faceDown = true; target.position = "defense"; }
        if (mode === "untouchable") target.cannotBeAttacked = true;
        if (mode === "priority") target.priorityTarget = true;
        const preview = engine.predictBattle(attacker, target); assert.equal(preview.outcome, mode === "hidden" ? "unknown" : "blocked");
        assert.equal(engine.attack(attacker, "player").success, false); assert.equal(engine.attack(attacker, opponent.monsterZone[1]).success, false);
        if (mode !== "hidden") { assert.equal(engine.attack(attacker, target).success, false); assert.equal(attacker.attacksMadeThisTurn, 0); }
    }
});

test("原直接攻击禁令、冻结和跳过战斗阶段仍约束空位置，不消耗资源", () => {
    for (const mode of ["direct", "frozen", "skip"]) {
        const { state, engine, actor, opponent } = setup(), gap = unit("gap"); actor.monsterZone.push(unit("front"), gap); opponent.monsterZone.push(unit("defender"));
        if (mode === "direct") actor.noDirectAttackThisTurn = true;
        if (mode === "frozen") gap.themedState = { frozenUntil: state.turn };
        if (mode === "skip") actor.skipBattlePhase = true;
        assert.equal(engine.attack(gap, "player").success, false); assert.equal(gap.attacksMadeThisTurn, 0); assert.equal(opponent.lp, 8000);
        if (mode === "direct") { assert.equal(engine.canAttackPlayer(gap), false); assert.equal(engine.predictBattle(gap, "player").outcome, "blocked"); }
    }
});

test("攻击转移不能改打其他位置，无合法其他目标时走原守备强化分支", () => {
    const { engine, actor, opponent } = setup(), attacker = unit("attacker"), redirector = unit("redirector", 100);
    redirector.attackRedirector = true; actor.monsterZone.push(attacker); opponent.monsterZone.push(redirector, unit("other"));
    const first = engine.attack(attacker, redirector); assert.equal(first.redirect, undefined); assert.equal(first.success, false);
    assert.equal(redirector.position, "defense"); assert.equal(redirector.currentDefense, 500); assert.equal(attacker.attacksMadeThisTurn, 0);
    assert.equal(engine.attack(attacker, redirector).success, true);
});

test("陷阱补上原空位置触发卷回；重新选目标按当前位置，次数与响应不重复", () => {
    const { state, engine, actor, opponent } = setup(), attacker = unit("attacker"), added = unit("added", 100);
    actor.monsterZone.push(unit("front"), attacker); opponent.monsterZone.push(unit("defender"));
    let windows = 0; engine._resolveBattleTrap = () => { windows++; opponent.monsterZone.push(added); return { canceled: false, reduction: 100, message: "补防" }; };
    assert.equal(engine.attack(attacker, "player").replay, true); assert.equal(attacker.attacksMadeThisTurn, 1);
    assert.equal(engine.attack(attacker, "player").success, false); assert.ok(state.pendingBattleReplay);
    assert.equal(engine.attack(attacker, added).damage, 800); assert.equal(windows, 1); assert.equal(attacker.attacksMadeThisTurn, 1); assert.equal(state.pendingBattleReplay, null);
});

test("已经合法宣言后，陷阱仅交换原有角色位置不追溯拦截原目标", () => {
    const { engine, actor, opponent } = setup(), attacker = unit("attacker"), target = unit("target", 100), other = unit("other");
    actor.monsterZone.push(attacker); opponent.monsterZone.push(target, other);
    engine._resolveBattleTrap = () => { opponent.monsterZone.reverse(); return { canceled: false, reduction: 0, message: "移位" }; };
    const result = engine.attack(attacker, target); assert.equal(result.success, true); assert.equal(result.replay, undefined); assert.ok(opponent.graveyard.includes(target));
});

test("玩家先选择空位攻击者不会误击其他目标，点击玩家HUD才直击；非法目标不耗次数", () => {
    const { state, engine, actor, opponent } = setup(), gap = unit("gap"), target = unit("target", 5000); actor.monsterZone.push(unit("front"), gap); opponent.monsterZone.push(target);
    state.phase = "main_1"; const ui = { addLog() {}, render() {} }, controller = new GameController(state, engine, ui); controller.mode = "local"; controller.refresh = () => {};
    controller.selectAttacker(gap); assert.equal(state.selectedAttacker, gap); assert.equal(opponent.lp, 8000);
    controller.attackTarget(target); assert.equal(gap.attacksMadeThisTurn, 0); assert.equal(opponent.lp, 8000);
    controller.selectAttacker(gap); controller.attackPlayer(); assert.equal(opponent.lp, 7000); assert.equal(opponent.monsterZone[0], target); controller.dispose();
});

test("AI优先使用空位置的致胜直击，不被其他位置高攻角色误拦，选择保持只读", () => {
    const { state, engine, actor, opponent } = setup(); actor.monsterZone.push(unit("front", 500), unit("gap", 1500)); opponent.monsterZone.push(unit("wall", 5000)); opponent.lp = 1000;
    const ui = { addLog() {}, render() {} }, controller = new GameController(state, engine, ui), before = JSON.stringify(state);
    const action = controller.chooseAiBattleAction(); assert.equal(action.target, "player"); assert.equal(action.attacker, actor.monsterZone[1]); assert.equal(action.score, 100000); assert.equal(JSON.stringify(state), before);
    engine.attack(action.attacker, action.target); engine.checkGameOver(); assert.equal(state.winner, 0); controller.dispose();
});

test("AI自动战斗在空位被补防后完成对位卷回，不重复触发响应或消耗攻击次数", () => {
    const { state, engine, actor, opponent } = setup(), attacker = unit("attacker"), added = unit("added", 100);
    actor.monsterZone.push(unit("front", 500), attacker); opponent.monsterZone.push(unit("wall", 5000));
    let responses = 0; engine._resolveBattleTrap = () => { responses++; opponent.monsterZone.push(added); return { canceled: false, reduction: 0, message: "补防" }; };
    const ui = { addLog() {}, render() {} }, controller = new GameController(state, engine, ui); controller.refresh = () => {}; controller._playBattleSounds = () => {};
    controller._aiAttack(); assert.equal(responses, 1); assert.equal(state.pendingBattleReplay, null); assert.equal(attacker.attacksMadeThisTurn, 1);
    assert.equal(opponent.lp, 7100); assert.ok(opponent.graveyard.includes(added)); controller.dispose();
});

test("到期恢复原目标规则，另一规则独立保留；独奏和同列连锁仍分别生效", () => {
    const one = setup(), gap = unit("gap"); one.actor.monsterZone.push(unit("front"), gap); one.opponent.monsterZone.push(unit("defender", 100));
    one.engine.endTurn(); one.state.phase = "main_1"; one.b.hand.push(createCardInstance(definition("silent"))); one.engine.activateRule(one.b, 0); one.engine.endTurn();
    assert.equal(one.a.ruleZone, null); assert.ok(one.b.ruleZone); assert.equal(one.engine.canAttackPlayer(gap), false); one.state.phase = "battle";
    assert.equal(one.engine.attack(gap, one.b.monsterZone[0]).success, true);
    const solo = setup(), first = unit("first"), second = unit("second"); solo.actor.monsterZone.push(first, second); solo.opponent.monsterZone.push(unit("target", 100));
    solo.b.ruleZone = { card: createCardInstance(definition("solo")), activatedTurn: 1 }; solo.engine.attack(first, solo.b.monsterZone[0]);
    assert.equal(solo.engine.attack(second, "player").success, false); assert.equal(second.attacksMadeThisTurn, 0);
    const chain = setup(), attacker = unit("attacker"), defender = unit("defender", 100); chain.actor.monsterZone.push(attacker); chain.opponent.monsterZone.push(defender);
    chain.b.ruleZone = { card: createCardInstance(definition("column_chain")), activatedTurn: 1 };
    assert.equal(chain.engine.predictBattle(attacker, defender).attackerDestroyed, true); chain.engine.attack(attacker, defender);
    assert.equal(chain.a.monsterZone.length + chain.b.monsterZone.length, 0);
});

test("UI只高亮对位目标；有其他守方角色时，空位攻击者的玩家HUD仍可点击", () => {
    const { state, engine, actor, opponent } = setup(), front = unit("front"), gap = unit("gap"); actor.monsterZone.push(front, gap); opponent.monsterZone.push(unit("defender"));
    const ui = Object.create(GameUI.prototype); opponent.monsterZone[0].faceUp = false;
    const slots = ui._buildMonsterSlots(opponent.monsterZone, 1, 0, true, false, [], true, false, state, null, engine.getAttackTargets(front));
    assert.match(slots[0], /class="[^"]*targetable/);
    const blocked = ui._buildMonsterSlots(opponent.monsterZone, 1, 0, true, false, [], true, false, state, null, engine.getAttackTargets(gap));
    assert.ok(!/class="[^"]*targetable/.test(blocked[0]));
    const hud = () => { const classes = new Set(); return { dataset: {}, removeAttribute() {}, classList: { add(...names) { names.forEach(name => classes.add(name)); }, remove(...names) { names.forEach(name => classes.delete(name)); } } }; };
    const oppHud = hud(), playerHud = hud(), original = globalThis.document; let clicked = 0;
    globalThis.document = { querySelector: selector => selector.startsWith("#opponent") ? oppHud : playerHud };
    try {
        state.selectedAttacker = gap; ui._bindHudTargets(state, { canAttackPlayer: card => engine.canAttackPlayer(card), onAttackPlayer: () => clicked++ });
        assert.equal(typeof oppHud.onclick, "function"); oppHud.onclick(); assert.equal(clicked, 1);
        state.selectedAttacker = front; ui._bindHudTargets(state, { canAttackPlayer: card => engine.canAttackPlayer(card) }); assert.equal(oppHud.onclick, null);
    } finally { globalThis.document = original; }
});

test("PvP换座保持位置和保护状态，空位直击与本回合直接攻击禁令一致", () => {
    const local = setup(), remote = setup(); local.a.monsterZone.push(unit("front"), unit("gap")); const defender = unit("defender"); defender.cannotBeAttacked = true; defender.priorityTarget = true;
    local.b.monsterZone.push(defender);
    const ui = { addLog() {}, render() {} }, controller = new GameController(local.state, local.engine, ui), peer = new GameController(remote.state, remote.engine, ui);
    peer._applyPvpSnapshot(JSON.parse(JSON.stringify(controller._serializePvpState())));
    const owner = remote.state.currentPlayer, other = remote.state.opponentPlayer; assert.equal(other.monsterZone[0].cannotBeAttacked, true); assert.equal(other.monsterZone[0].priorityTarget, true);
    assert.equal(remote.engine.getAttackTargets(owner.monsterZone[0]).length, 0); assert.equal(remote.engine.canAttackPlayer(owner.monsterZone[1]), true);
    assert.equal(remote.engine.attack(owner.monsterZone[1], "player").damage, 1000); owner.noDirectAttackThisTurn = true;
    assert.equal(remote.engine.canAttackPlayer(owner.monsterZone[1]), false); controller.dispose(); peer.dispose();
});

test("服务器实际允许空位直击，拒绝越位、直接攻击禁令、保护与跳过战斗，不消耗攻击次数", () => {
    const rule = definition("lane_front");
    const invoke = request => JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/backend-rule-resolver.mjs", import.meta.url))], { encoding: "utf8", input: JSON.stringify(request) }));
    const request = { ruleId: rule.id, state: { turn: 2, phase: "battle", players: [
        { ruleZone: { card: { id: rule.id } }, monsterZone: [{ id: "water_007", instanceId: "front", canAttack: true }, { id: "water_009", instanceId: "gap", currentAttack: 1000, canAttack: true }] },
        { monsterZone: [{ id: "water_007", instanceId: "defender", currentAttack: 5000 }] },
    ] }, action: { type: "attack", attackerId: "gap", targetId: "player" } };
    const result = invoke(request); assert.equal(result.result.success, true, JSON.stringify(result)); assert.equal(result.state.players[1].lp, 7000); assert.equal(result.state.players[1].monsterZone.length, 1);
    for (const mode of ["off-lane", "no-direct", "skip", "protected", "priority"]) {
        const next = structuredClone(request);
        if (mode === "off-lane") next.action.targetId = "defender";
        if (mode === "no-direct") next.state.players[0].noDirectAttackThisTurn = true;
        if (mode === "skip") next.state.players[0].skipBattlePhase = true;
        if (mode === "protected" || mode === "priority") { next.action.attackerId = "front"; next.action.targetId = "defender"; }
        if (mode === "protected") next.state.players[1].monsterZone[0].cannotBeAttacked = true;
        if (mode === "priority") { next.state.players[1].monsterZone[0].priorityTarget = true; next.state.players[1].monsterZone.push({ id: "water_009", instanceId: "other" }); }
        const denied = invoke(next); assert.equal(denied.result.success, false, `${mode}: ${JSON.stringify(denied)}`); assert.equal(denied.state.players[1].lp, 8000);
        assert.ok(denied.state.players[0].monsterZone.every(card => !card.attacksMadeThisTurn));
    }
});
