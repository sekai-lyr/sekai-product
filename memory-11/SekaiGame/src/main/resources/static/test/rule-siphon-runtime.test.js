import test from "node:test";
import assert from "node:assert/strict";
import { GameState, Player, createCardInstance } from "../js/model.js";
import { GameEngine } from "../js/engine.js";
import { GameController } from "../js/controller.js";
import { AI_POSTER_CARDS } from "../js/ai-poster-cards.js";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const definition = kind => AI_POSTER_CARDS.find(card => card.enabled && card.ruleKind === kind);
const unit = (id, attack = 1700) => {
    const card = createCardInstance({ id, name: id, type: "monster", level: 3, attack, defense: 1000, effects: [] });
    card.faceUp = true; card.canAttack = true; card.fieldGeneration = 1; return card;
};
function setup(seat = 0, kind = "battle_siphon") {
    const state = new GameState(); state.players = [new Player("A", []), new Player("B", [])];
    state.turn = 2; state.phase = "main_1"; state.firstTurn = false; state.currentPlayerIndex = seat;
    const engine = new GameEngine(state), a = state.currentPlayer, b = state.opponentPlayer;
    a.hand.push(createCardInstance(definition(kind))); assert.equal(engine.activateRule(a, 0).success, true);
    a.lp = 3000; b.lp = 5000; state.phase = "battle";
    return { state, engine, a, b };
}
function second(state, kind) {
    const owner = state.players.find(player => !player.ruleZone);
    owner.ruleZone = { card: createCardInstance(definition(kind)), activatedTurn: state.turn };
}

test("双方直接攻击按实际战斗扣除回复，重复及非法攻击无收益，费用与效果伤害不触发", () => {
    for (const seat of [0, 1]) {
        const { engine, a, b } = setup(seat), attacker = unit("attacker"); a.monsterZone.push(attacker);
        assert.equal(engine.attack(attacker, "player").success, true); assert.equal(a.lp, 4700); assert.equal(b.lp, 3300);
        assert.equal(engine.attack(attacker, "player").success, false); assert.equal(a.lp, 4700);
        b.takeDamage(100); assert.equal(a.lp, 4700); a.takeDamage(100); assert.equal(b.lp, 3200);
        a.lp = 0; engine.dealBattleDamage(b, 100); assert.equal(a.lp, 0);
    }
});

test("反击伤害受益于守方，守备平局无回复，贯穿实际扣除才回复", () => {
    for (const position of ["attack", "defense"]) {
        const { engine, a, b } = setup(), attacker = unit("attacker", 500), guard = unit("guard", 1000);
        guard.position = position; a.monsterZone.push(attacker); b.monsterZone.push(guard);
        engine.attack(attacker, guard); assert.equal(a.lp, 2500); assert.equal(b.lp, 5500);
    }
    const { engine, a, b } = setup(), attacker = unit("attacker", 1000), guard = unit("guard");
    guard.position = "defense"; a.monsterZone.push(attacker); b.monsterZone.push(guard);
    engine.attack(attacker, guard); assert.equal(a.lp, 3000); assert.equal(b.lp, 5000);
    attacker.attacksMadeThisTurn = 0; attacker.canAttack = true; attacker.currentAttack = 1700; attacker.piercingDamage = true;
    engine.attack(attacker, guard); assert.equal(a.lp, 3700); assert.equal(b.lp, 4300);
});

test("超额伤害只按真实LP损失回复，原LP上限与剧毒减半照常执行", () => {
    const { engine, a, b } = setup(); b.lp = 100; engine.dealBattleDamage(b, 1700); assert.equal(a.lp, 3100); assert.equal(b.lp, 0);
    b.lp = 5000; a.lp = a.maxLp - 50; engine.dealBattleDamage(b, 100); assert.equal(a.lp, a.maxLp);
    a.lp = 3000; const poisoned = unit("poisoned"); poisoned.themedState = { statuses: { venom: 1 } }; a.monsterZone.push(poisoned);
    engine.dealBattleDamage(b, 501); assert.equal(a.lp, 3250);
});

test("苦药将触发回复替代为效果伤害且不递归，双方可在完整结算后同败", () => {
    const { state, engine, a, b } = setup(); second(state, "bitter_medicine");
    engine.dealBattleDamage(b, 300); assert.equal(b.lp, 4700); assert.equal(a.lp, 2700);
    a.lp = 100; b.lp = 100; engine.dealBattleDamage(b, 300); assert.equal(a.lp, 0); assert.equal(b.lp, 0);
    assert.equal(engine.checkGameOver(), true);
});

test("磨牌与延期替代没有即时LP扣除不回复，延期到期偿付不回溯触发", () => {
    for (const kind of ["paper_wounds", "damage_escrow"]) {
        const { state, engine, a, b } = setup(); second(state, kind); b.deck.push(unit("page"));
        assert.equal(engine.dealBattleDamage(b, 600), 0); assert.equal(a.lp, 3000); assert.equal(b.lp, 5000);
        engine.endTurn(); assert.equal(a.lp, 3000);
        if (kind === "damage_escrow") { engine.endTurn(); assert.equal(b.lp, 4400); assert.equal(a.lp, 3000); }
    }
});

test("保命减免后只回复实扣量，已败北受益者不能被救回", () => {
    const { state, engine, a, b } = setup(); second(state, "last_stand"); b.lp = 101;
    assert.equal(engine.dealBattleDamage(b, 1700), 100); assert.equal(a.lp, 3100); assert.equal(b.lp, 1);
    a.deckOut = true; engine.dealBattleDamage(b, 1); assert.equal(a.lp, 3100);
});

test("规则前伤害不追溯，独立到期停止新触发且既有LP保留", () => {
    const { state, engine, a, b } = setup(0, "silent"); engine.dealBattleDamage(b, 100); assert.equal(a.lp, 3000);
    a.ruleZone.card = createCardInstance(definition("battle_siphon")); engine.dealBattleDamage(b, 100); assert.equal(a.lp, 3100);
    engine.endTurn(); second(state, "silent"); engine.endTurn(); assert.equal(a.ruleZone, null); assert.ok(b.ruleZone);
    engine.dealBattleDamage(b, 100); assert.equal(a.lp, 3100); assert.equal(b.lp, 4700);
});

test("PvP换座恢复仍由伤害接受方确定另一方，不复制治疗或新增账本", () => {
    const { state, a, b } = setup();
    const sender = new GameController(); sender.state = state; sender.engine = new GameEngine(state);
    const snapshot = sender._serializePvpState();
    const receiver = new GameController(); receiver.state = new GameState(); receiver.state.players = [new Player("C", []), new Player("D", [])]; receiver.engine = new GameEngine(receiver.state);
    receiver._applyPvpSnapshot(JSON.parse(JSON.stringify(snapshot)));
    const damaged = receiver.state.players.find(player => !player.ruleZone), healed = receiver.state.players.find(player => player.ruleZone);
    receiver.engine.dealBattleDamage(damaged, 300); assert.equal(healed.lp, 3300); assert.equal(damaged.lp, 4700);
    sender.dispose(); receiver.dispose();
});

test("后端真实卡池双方直击和重复请求执行同一入口，不信任自报卡牌攻击数值", () => {
    const rule = definition("battle_siphon");
    const invoke = input => JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/backend-rule-resolver.mjs", import.meta.url))], { encoding: "utf8", input: JSON.stringify(input) }));
    for (const seat of [0, 1]) {
        const players = [{ lp: 3000, ruleZone: { card: { id: rule.id } } }, { lp: 3000 }];
        players[seat].monsterZone = [{ id: "water_009", instanceId: "attacker", fieldGeneration: 1, faceUp: true, canAttack: true, attack: 99999 }];
        const action = { type: "attack", attackerId: "attacker", targetId: "player" };
        const request = { ruleId: rule.id, state: { turn: 2, phase: "battle", firstTurn: false, currentPlayerIndex: seat, players }, action };
        const result = invoke(request); assert.equal(result.result.success, true, JSON.stringify(result));
        assert.equal(result.state.players[seat].lp, 4700); assert.equal(result.state.players[1-seat].lp, 1300);
        const repeat = invoke({ ...request, state: result.state }); assert.equal(repeat.result.success, false); assert.equal(repeat.state.players[seat].lp, 4700);
    }
});


test("AI战斗决策只读，实际攻击通过共享入口回复；预览不治疗也不花次数", () => {
    const { state, engine, a, b } = setup(1), attacker = unit("attacker"); a.monsterZone.push(attacker);
    const ui = { addLog() {}, render() {} }, controller = new GameController(state, engine, ui);
    const preview = engine.predictBattle(attacker, "player"); assert.match(preview.text, /战痕汲泉/);
    const decision = controller.chooseAiBattleAction(); assert.ok(decision); assert.equal(a.lp, 3000); assert.equal(b.lp, 5000);
    assert.equal(engine.attack(decision.attacker, decision.target).success, true); assert.equal(a.lp, 4700); assert.equal(b.lp, 3300);
    controller.dispose();
});

test("无效攻击与非法目标不回复，零伤害没有触发", () => {
    const { engine, a, b } = setup(), attacker = unit("attacker"); a.monsterZone.push(attacker);
    assert.equal(engine.attack(attacker, unit("absent")).success, false); assert.equal(attacker.attacksMadeThisTurn, 0);
    engine._resolveBattleTrap = () => ({ canceled: true, message: "无效攻击" });
    assert.equal(engine.attack(attacker, "player").attackCanceled, true); assert.equal(a.lp, 3000); assert.equal(b.lp, 5000);
    engine.dealBattleDamage(b, 0); assert.equal(a.lp, 3000);
});
