import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { GameState, Player, createCardInstance } from "../js/model.js";
import { GameEngine } from "../js/engine.js";
import { GameController } from "../js/controller.js";
import { AI_POSTER_CARDS } from "../js/ai-poster-cards.js";
import { getCardById } from "../js/catalog.js";
import { ruleFocusMode } from "../js/rule-focus-runtime.js";
import { ruleFocusHtml } from "../js/rule-focus-view.js";

const unit = id => { const card = createCardInstance({ id, name: id, type: "monster", attack: 1000, defense: 1000, effects: [] }); card.canAttack = true; return card; };
function setup(seat = 0) {
    const state = new GameState(); state.players = [new Player("A", []), new Player("B", [])]; state.turn = 2; state.phase = "main_1"; state.firstTurn = false; state.currentPlayerIndex = seat;
    const engine = new GameEngine(state), [a, b] = state.players;
    a.ruleZone = { card: createCardInstance({ id: "focus", type: "rule", ruleKind: "action_focus" }), activatedTurn: 2 };
    const actor = state.currentPlayer, opponent = state.opponentPlayer, source = createCardInstance(getCardById("picture_ssr7_034")); source.canAttack = true; actor.monsterZone.push(source);
    return { state, engine, a, b, actor, opponent, source, zone: a.ruleZone };
}

test("双方技能模式禁止攻击，仍可发动另一主动；攻击模式禁止技能且不扣费用或次数", () => {
    for (const seat of [0, 1]) for (const mode of ["skill", "attack"]) {
        const { state, engine, actor, source } = setup(seat);
        if (mode === "skill") {
            engine.triggerAllEffects(actor, source, "manual", { effectIndex: 0 }); assert.equal(ruleFocusMode(state, source), "skill");
            state.phase = "battle"; const before = JSON.stringify([actor, state.opponentPlayer]); assert.equal(engine.predictBattle(source, "player").outcome, "blocked"); assert.equal(engine.attack(source, "player").success, false); assert.equal(JSON.stringify([actor, state.opponentPlayer]), before);
            state.phase = "main_2"; assert.ok(engine.triggerAllEffects(actor, source, "manual", { effectIndex: 1 })); assert.equal(source.cannotBeTargeted, true);
        } else {
            state.phase = "battle"; assert.equal(engine.attack(source, "player").success, true); assert.equal(ruleFocusMode(state, source), "attack"); state.phase = "main_2";
            const lp = actor.lp, defense = source.currentDefense; assert.equal(engine.getMonsterEffectAvailability(actor, source, 1).canActivate, false);
            assert.equal(engine.triggerAllEffects(actor, source, "manual", { effectIndex: 1 }), null); assert.equal(source.currentDefense, defense); assert.equal(actor.lp, lp); assert.equal(actor.themedUses?.[`${source.id}:1`], undefined);
        }
    }
});

test("合法攻击被实际陷阱无效仍选择攻击；非法目标不选模式，额外攻击不受新次数限制", () => {
    const { state, engine, actor, opponent, source } = setup(); state.phase = "battle"; source.doubleAttackThisTurn = true;
    assert.equal(engine.attack(source, unit("absent")).success, false); assert.equal(ruleFocusMode(state, source), null);
    const trap = createCardInstance({ id: "cancel", name: "cancel", type: "trap", effects: [{ type: "themedAction", action: "intercept", trigger: "onAttacked" }] }); trap.canActivate = true; trap.faceDown = true; trap.setTurn = 0; opponent.spellTrapZone.push(trap);
    assert.equal(engine.attack(source, "player").attackCanceled, true); assert.equal(ruleFocusMode(state, source), "attack");
    assert.equal(engine.attack(source, "player").success, true); assert.equal(source.attacksMadeThisTurn, 2); state.phase = "main_2";
    assert.equal(engine.getMonsterEffectAvailability(actor, source, 0).canActivate, false);
});

test("自动效果、魔法及无效技能不选择角色模式，直接引擎调用也遵守互斥", () => {
    const { state, engine, actor, source } = setup();
    engine._executeEffect(actor, source, { type: "themedAction", action: "charge", trigger: "onSummon" }); assert.equal(ruleFocusMode(state, source), null);
    engine._executeEffect(actor, source, { type: "unknown", trigger: "manual" }); assert.equal(ruleFocusMode(state, source), null);
    const spell = createCardInstance({ id: "spell", type: "spell", effects: [{ type: "healPlayer", value: 100, trigger: "manual" }] }); actor.hand.push(spell); assert.equal(engine.activateSpell(actor, 0).success, true); assert.equal(ruleFocusMode(state, source), null);
    state.phase = "battle"; assert.equal(engine.attack(source, "player").success, true); state.phase = "main_2";
    const charges = source.themedState.charges; assert.equal(engine._executeEffect(actor, source, { type: "themedAction", action: "charge", trigger: "manual" }), null); assert.equal(source.themedState.charges, charges);
    source.effect = { type: "healPlayer", value: 100, trigger: "manual" }; const lp = actor.lp;
    assert.equal(engine._triggerLegacyEffect(actor, source, "manual"), null); assert.equal(actor.lp, lp);
});

test("不追溯生效前的行动，控制与位置变化不重置，同一角色重新登场和新回合独立", () => {
    const { state, engine, a, actor, opponent, source, zone } = setup(); a.ruleZone = null; state.phase = "battle"; source.doubleAttackThisTurn = true;
    assert.equal(engine.attack(source, "player").success, true); a.ruleZone = zone; state.phase = "main_2";
    engine.triggerAllEffects(actor, source, "manual", { effectIndex: 1 }); assert.equal(ruleFocusMode(state, source), "skill");
    actor.monsterZone.splice(0, 1); opponent.monsterZone.push(source); assert.equal(ruleFocusMode(state, source), "skill"); opponent.monsterZone.splice(0, 1); actor.monsterZone.push(source);
    source.position = "defense"; source.position = "attack"; assert.equal(ruleFocusMode(state, source), "skill");
    engine.resetFieldCard(source); assert.equal(ruleFocusMode(state, source), null);
    source.canAttack = true; state.phase = "battle"; assert.equal(engine.attack(source, "player").success, true); assert.equal(ruleFocusMode(state, source), "attack");
    state.turn++; assert.equal(ruleFocusMode(state, source), null);
    const oldSkill = setup(); oldSkill.a.ruleZone = null; oldSkill.engine.triggerAllEffects(oldSkill.actor, oldSkill.source, "manual", { effectIndex: 0 });
    oldSkill.a.ruleZone = oldSkill.zone; oldSkill.state.phase = "battle"; assert.equal(oldSkill.engine.attack(oldSkill.source, "player").success, true);
});

test("连奏仍属技能模式，其他角色独立；原规则到期不重置角色已有攻击限制", () => {
    const { state, engine, b, actor, source } = setup(); b.ruleZone = { card: { ruleKind: "skill_chain" } };
    engine.triggerAllEffects(actor, source, "manual", { effectIndex: 0 }); assert.equal(source.cannotBeTargeted, true); assert.equal(ruleFocusMode(state, source), "skill");
    const second = unit("second"); actor.monsterZone.push(second); state.phase = "battle";
    assert.equal(engine.attack(second, "player").success, true); assert.equal(engine.attack(source, "player").success, false);
    engine.endTurn(); engine.endTurn(); assert.equal(state.players[0].ruleZone, null); assert.equal(ruleFocusMode(state, source), null);
    source.cannotAttack = true; state.phase = "battle"; assert.equal(engine.attack(source, "player").success, false);
});

test("显示各实例模式并隐藏里侧身份，AI选择与原引擎共享攻击/技能合法性", () => {
    const { state, engine, actor, source, zone } = setup(), controller = new GameController(state, engine, { addLog() {}, render() {} });
    assert.ok(controller.chooseAiBattleAction()); controller._executeAiPlayAction({ kind: "monsterEffect", instanceId: source.instanceId, effectIndex: 0 }, { visuals: false });
    assert.equal(controller.chooseAiBattleAction(), null); const html = ruleFocusHtml(state, zone); assert.ok(html.includes("技能"));
    source.faceUp = false; source.faceDown = true; source.name = "PRIVATE-HIDDEN-NAME"; assert.ok(!ruleFocusHtml(state, zone).includes(source.name));
    source.faceUp = true; source.faceDown = false; source.name = "<img src=x>"; assert.ok(ruleFocusHtml(state, zone).includes("&lt;img")); controller.dispose();
});

test("攻击后拒绝现有领域技能的原LP费用，直接调用也不偷付费或计次", () => {
    const { state, engine, actor } = setup(); actor.monsterZone = []; const paid = createCardInstance(getCardById("source_monster_015")); paid.canAttack = true; paid.currentAttack = 1000; actor.monsterZone.push(paid);
    assert.ok(paid.effects[0].params.cost > 0);
    state.phase = "battle"; assert.equal(engine.attack(paid, "player").success, true); state.phase = "main_2";
    assert.equal(engine.getMonsterEffectAvailability(actor, paid, 0).canActivate, false); assert.equal(engine.triggerAllEffects(actor, paid, "manual", { effectIndex: 0 }), null);
    assert.equal(engine._executeEffect(actor, paid, paid.effects[0]), null); assert.equal(actor.lp, 8000); assert.equal(actor.themedUses?.[`${paid.id}:0`], undefined);
});

test("PvP换座保留全局实例模式，恢复后同一实例不能换另一种行动", () => {
    const local = setup(), remote = setup(), focus = AI_POSTER_CARDS.find(card => card.ruleKind === "action_focus");
    local.a.ruleZone = { card: createCardInstance(focus), activatedTurn: 2 }; local.engine.triggerAllEffects(local.actor, local.source, "manual", { effectIndex: 0 }); local.state.phase = "battle";
    const ui = { addLog() {}, render() {} }, controller = new GameController(local.state, local.engine, ui), peer = new GameController(remote.state, remote.engine, ui);
    peer._applyPvpSnapshot(JSON.parse(JSON.stringify(controller._serializePvpState())));
    const actor = remote.state.currentPlayer, source = actor.monsterZone[0]; assert.equal(ruleFocusMode(remote.state, source), "skill"); assert.equal(remote.engine.attack(source, "player").success, false);
    remote.state.phase = "main_2"; assert.equal(remote.engine.getMonsterEffectAvailability(actor, source, 1).canActivate, true); controller.dispose(); peer.dispose();
});

test("服务器双方的技能/攻击互斥且费用及次数不误耗；原先未记录行动不追溯", () => {
    const focus = AI_POSTER_CARDS.find(card => card.ruleKind === "action_focus");
    const invoke = request => JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/backend-rule-resolver.mjs", import.meta.url))], { encoding: "utf8", input: JSON.stringify(request) }));
    for (const seat of [0, 1]) for (const mode of ["skill", "attack"]) {
        const players = [{ ruleZone: { card: { id: focus.id } } }, {}];
        players[seat].monsterZone = [{ id: mode === "skill" ? "picture_ssr7_034" : "source_monster_015", instanceId: "source", currentAttack: 1000, canAttack: true }];
        const request = { ruleId: focus.id, state: { turn: 2, phase: mode === "skill" ? "main_1" : "battle", currentPlayerIndex: seat, players },
            action: mode === "skill" ? { type: "activateMonsterEffect", instanceId: "source", effectIndex: 0 } : { type: "attack", attackerId: "source", targetId: "player" } };
        const first = invoke(request); assert.equal(first.result.success, true, JSON.stringify(first)); assert.equal(first.state.players[0].ruleZone.focusActions.actors["source:0"], mode);
        const nextState = structuredClone(first.state); nextState.phase = mode === "skill" ? "battle" : "main_2";
        const denied = invoke({ ...request, state: nextState, action: mode === "skill" ? { type: "attack", attackerId: "source", targetId: "player" } : { type: "activateMonsterEffect", instanceId: "source", effectIndex: 0 } });
        assert.equal(denied.result.success, false); assert.equal(denied.state.players[seat].lp, 8000);
        assert.equal(denied.state.players[seat].monsterZone[0].attacksMadeThisTurn, mode === "skill" ? 0 : 1);
        if (mode === "attack") assert.equal(denied.state.players[seat].themedUses["source_monster_015:0"], undefined);
        const unrecorded = structuredClone(request); unrecorded.state.players[seat].monsterZone[0].attacksMadeThisTurn = 1; unrecorded.state.phase = "main_2";
        unrecorded.action = { type: "activateMonsterEffect", instanceId: "source", effectIndex: 0 };
        const oldAction = invoke(unrecorded); assert.equal(oldAction.result.success, true); // Old counters alone do not create a new rule record.
    }
});
