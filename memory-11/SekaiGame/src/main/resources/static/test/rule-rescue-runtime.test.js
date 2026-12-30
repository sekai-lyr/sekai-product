import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { GameState, Player, createCardInstance } from "../js/model.js";
import { GameEngine } from "../js/engine.js";
import { GameController } from "../js/controller.js";
import { attackReady } from "../js/ai-policy.js";
import { AI_POSTER_CARDS } from "../js/ai-poster-cards.js";

const unit = (id, defense = 100) => createCardInstance({ id, name: id, type: "monster", attack: 1000, defense, effects: [] });
function setup(seat = 0) {
    const state = new GameState(); state.players = [new Player("A", []), new Player("B", [])];
    state.turn = 2; state.phase = "battle"; state.firstTurn = false; state.currentPlayerIndex = seat;
    const engine = new GameEngine(state), a = state.currentPlayer, b = state.opponentPlayer;
    a.ruleZone = { card: createCardInstance(AI_POSTER_CARDS.find(r => r.enabled && r.ruleKind === "empty_stage_rescue")), activatedTurn: 2 };
    const attacker = unit("attacker"); attacker.canAttack = true; a.monsterZone.push(attacker);
    return { state, engine, a, b, attacker };
}

test("双方空场直接攻击各自从牌库调来首个角色，守备入场、不抽牌、不占通常召唤", () => {
    for (const seat of [0, 1]) {
        const { state, engine, a, b, attacker } = setup(seat);
        const skip = createCardInstance({ id: "skip", type: "spell", effects: [] }), first = unit("first"), second = unit("second");
        b.deck.push(skip, first, second); const events = []; engine.eventBus.on("onSpecialSummon", e => events.push(e));
        const result = engine.attack(attacker, "player");
        assert.equal(result.replay, true); assert.equal(b.lp, 8000); assert.equal(b.monsterZone[0], first);
        assert.deepEqual(b.deck, [skip, second]); assert.equal(b.hand.length, 0); assert.equal(b.normalSummonUsed, false);
        assert.equal(first.position, "defense"); assert.equal(first.faceUp, true); assert.equal(events.length, 1);
        assert.equal(attacker.attacksMadeThisTurn, 1); assert.equal(attackReady(attacker, state), true);
        assert.equal(engine.attack(attacker, first).success, true); assert.equal(attacker.attacksMadeThisTurn, 1);
        assert.equal(state.pendingBattleReplay, null); assert.equal(b.lp, 8000); assert.ok(b.graveyard.includes(first));
        assert.equal(attackReady(attacker, state), false); assert.equal(a.lp, 8000);
    }
});

test("无角色、禁止特殊召唤、已有守方角色、非法攻击都不消耗牌库", () => {
    for (const mode of ["no-monster", "blocked", "occupied", "illegal"]) {
        const { engine, b, attacker } = setup();
        b.deck.push(mode === "no-monster" ? createCardInstance({ id: "spell", type: "spell" }) : unit("reserve"));
        if (mode === "blocked") b.cannotSpecialSummonThisTurn = true;
        if (mode === "occupied") b.monsterZone.push(unit("existing"));
        if (mode === "illegal") attacker.canAttack = false;
        const before = [...b.deck], result = engine.attack(attacker, "player");
        assert.deepEqual(b.deck, before); assert.equal(result.replay, undefined);
        assert.equal(b.lp, ["no-monster", "blocked"].includes(mode) ? 7000 : 8000);
    }
});

test("预览与AI不读取牌库身份；重复预览不召唤，牌库仅魔法也给同样不确定预览", () => {
    const { engine, b, attacker } = setup(); b.deck = [unit("hidden")];
    const before = engine.predictBattle(attacker, "player");
    b.deck = [createCardInstance({ id: "hidden-spell", type: "spell" })];
    assert.deepEqual(engine.predictBattle(attacker, "player"), before); assert.equal(before.outcome, "unknown");
    assert.equal(b.monsterZone.length, 0); assert.equal(b.deck.length, 1);
});

test("攻击被陷阱无效或等待确认时不提前救场", () => {
    for (const pending of [false, true]) {
        const { engine, b, attacker } = setup(); b.deck.push(unit("reserve"));
        engine._resolveBattleTrap = () => pending ? { pendingConfirm: true } : { canceled: true, message: "cancel" };
        const result = engine.attack(attacker, "player");
        assert.equal(pending ? result.pendingTrapConfirm : result.attackCanceled, true);
        assert.equal(b.deck.length, 1); assert.equal(b.monsterZone.length, 0); assert.equal(b.lp, 8000);
    }
});

test("入场效果移走救场角色不会无限再次救场；卷回不重复响应陷阱或攻击次数", () => {
    const { engine, b, attacker } = setup(); b.deck.push(unit("first"), unit("second"));
    let windows = 0; engine._resolveBattleTrap = () => { windows++; return { canceled: false, reduction: 100, message: "" }; };
    engine._emitSpecialSummon = (owner, card) => { owner.monsterZone.splice(owner.monsterZone.indexOf(card), 1); owner.hand.push(card); return "返回手牌"; };
    assert.equal(engine.attack(attacker, "player").replay, true);
    assert.equal(engine.attack(attacker, "player").damage, 900);
    assert.equal(windows, 1); assert.equal(b.deck.length, 1); assert.equal(b.hand.length, 1); assert.equal(attacker.attacksMadeThisTurn, 1);
});

test("救场的入场效果若摧毁攻击者，终止攻击且无悬空卷回", () => {
    const { state, engine, a, b, attacker } = setup(); b.deck.push(unit("reserve"));
    engine._emitSpecialSummon = () => { a.monsterZone = []; };
    assert.equal(engine.attack(attacker, "player").attackCanceled, true); assert.equal(state.pendingBattleReplay, null);
    assert.equal(b.lp, 8000); assert.equal(b.monsterZone.length, 1);
});

test("PvP快照换座保留卷回攻击者和减伤，不能换另一角色逃避原攻击", () => {
    const local = setup(), remote = setup(); local.b.deck.push(unit("reserve"));
    local.engine.attack(local.attacker, "player");
    const ui = { addLog() {}, render() {} }, controller = new GameController(local.state, local.engine, ui), peer = new GameController(remote.state, remote.engine, ui);
    peer._applyPvpSnapshot(JSON.parse(JSON.stringify(controller._serializePvpState())));
    assert.equal(remote.state.pendingBattleReplay.attackerId, local.attacker.instanceId);
    const actor = remote.state.currentPlayer.monsterZone[0], defender = remote.state.opponentPlayer.monsterZone[0];
    const another = unit("another"); another.canAttack = true; remote.state.currentPlayer.monsterZone.push(another);
    assert.equal(attackReady(another, remote.state), false); assert.equal(remote.engine.attack(another, defender).success, false);
    assert.equal(remote.engine.attack(actor, defender).success, true); assert.equal(actor.attacksMadeThisTurn, 1);
    controller.dispose(); peer.dispose();
});

test("服务器连续请求可恢复救场卷回，不重复扣次数；禁止特殊召唤标记不能丢失", () => {
    const rule = AI_POSTER_CARDS.find(card => card.enabled && card.ruleKind === "empty_stage_rescue");
    const invoke = request => JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/backend-rule-resolver.mjs", import.meta.url))], { encoding: "utf8", input: JSON.stringify(request) }));
    const request = { ruleId: rule.id, state: { turn: 2, phase: "battle", players: [
        { ruleZone: { card: { id: rule.id } }, monsterZone: [{ id: "water_007", instanceId: "attacker", currentAttack: 1000, canAttack: true }] },
        { deck: [{ id: "water_009", instanceId: "reserve" }] },
    ] }, action: { type: "attack", attackerId: "attacker", targetId: "player" } };
    const first = invoke(request); assert.equal(first.success, true, JSON.stringify(first)); assert.equal(first.result.replay, true);
    assert.equal(first.state.players[1].monsterZone[0].instanceId, "reserve"); assert.equal(first.state.players[1].lp, 8000);
    const second = invoke({ ruleId: rule.id, state: first.state, action: { type: "attack", attackerId: "attacker", targetId: "reserve" } });
    assert.equal(second.result.success, true, JSON.stringify(second)); assert.equal(second.state.pendingBattleReplay, null);
    assert.equal(second.state.players[0].monsterZone[0].attacksMadeThisTurn, 1);
    const repeated = invoke({ ruleId: rule.id, state: second.state, action: { type: "attack", attackerId: "attacker", targetId: "player" } });
    assert.equal(repeated.result.success, false); assert.equal(repeated.state.players[0].monsterZone[0].attacksMadeThisTurn, 1);
    const blocked = structuredClone(request); blocked.state.players[1].cannotSpecialSummonThisTurn = true;
    const noRescue = invoke(blocked); assert.equal(noRescue.result.replay, undefined);
    assert.equal(noRescue.state.players[1].deck.length, 1); assert.equal(noRescue.state.players[1].lp, 7000);
});

test("AI自动对战完成救场卷回；正常特殊召唤事件仍触发六色记录且不触发镜生通常召唤", () => {
    const { state, engine, a, b, attacker } = setup(); b.deck.push(unit("reserve"));
    const ui = { addLog() {}, render() {} }, controller = new GameController(state, engine, ui);
    controller.refresh = () => {}; controller._playBattleSounds = () => {}; controller._aiAttack();
    assert.equal(state.pendingBattleReplay, null); assert.equal(attacker.attacksMadeThisTurn, 1); assert.equal(b.deck.length, 0);
    assert.equal(b.graveyard.length, 1); controller.dispose();
    const other = setup(); const reserve = unit("water"); reserve.attribute = "water"; other.b.deck.push(reserve);
    const finale = AI_POSTER_CARDS.find(card => card.enabled && card.ruleKind === "sixfold_finale");
    other.b.ruleZone = { card: createCardInstance(finale), activatedTurn: 2 };
    other.engine.attack(other.attacker, "player");
    assert.deepEqual(other.b.ruleZone.summonedAttributes[1], ["water"]); assert.equal(other.a.monsterZone.length, 1);
});
