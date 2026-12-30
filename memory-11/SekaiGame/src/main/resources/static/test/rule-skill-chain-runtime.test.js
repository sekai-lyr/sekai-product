import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { GameState, Player, createCardInstance } from "../js/model.js";
import { GameEngine } from "../js/engine.js";
import { GameController } from "../js/controller.js";
import { AI_POSTER_CARDS } from "../js/ai-poster-cards.js";
import { getCardById } from "../js/catalog.js";

const unit = id => createCardInstance({ id, name: id, type: "monster", attack: 1000, defense: 1000, effects: [] });
function setup(seat = 0, id = "picture_ssr7_034") {
    const state = new GameState(); state.players = [new Player("A", []), new Player("B", [])]; state.turn = 2; state.phase = "main_1"; state.firstTurn = false; state.currentPlayerIndex = seat;
    const engine = new GameEngine(state), [a, b] = state.players;
    a.ruleZone = { card: createCardInstance({ id: "chain", type: "rule", ruleKind: "skill_chain" }), activatedTurn: 2 };
    const actor = state.currentPlayer, opponent = state.opponentPlayer, source = createCardInstance(getCardById(id)); actor.monsterZone.push(source);
    return { state, engine, a, b, actor, opponent, source };
}

test("双方实际双技能角色发动任一技能后合法连奏另一项，次数不递归或重复", () => {
    for (const seat of [0, 1]) for (const index of [0, 1]) {
        const { state, engine, actor, source } = setup(seat), defense = source.currentDefense;
        const result = engine.triggerAllEffects(actor, source, "manual", { effectIndex: index }); assert.ok(result.includes("连奏许可"));
        assert.equal(source.themedState.piercingUntil, state.turn); assert.equal(source.cannotBeTargeted, true); assert.equal(source.currentDefense, defense + 300);
        assert.equal(actor.themedUses[`${source.id}:0`], state.turn); assert.equal(actor.themedUses[`${source.id}:1`], state.turn);
        assert.equal(engine.getMonsterEffectAvailability(actor, source, 0).canActivate, false); assert.equal(engine.getMonsterEffectAvailability(actor, source, 1).canActivate, false);
        const before = source.currentDefense; assert.equal(engine.triggerAllEffects(actor, source, "manual", { effectIndex: index }), null); assert.equal(source.currentDefense, before); assert.equal(actor.lp, 8000);
    }
});

test("主动分类遵循实际触发字段与默认值，自动字段即使名为技能也不连奏", () => {
    const { state, engine, actor } = setup(); actor.monsterZone = [];
    const source = createCardInstance({ id: "legacy-active", type: "monster", attack: 1000, defense: 1000, effects: [
        { type: "themedAction", action: "pierce", event: "manual" },
        { type: "themedAction", action: "ward", params: { amount: 300 } },
        { type: "themedAction", action: "charge", event: "onSummon", skillName: "主动技能" },
    ] }); actor.monsterZone.push(source);
    assert.equal(engine.getMonsterEffectAvailability(actor, source, 0).canActivate, true);
    engine.triggerAllEffects(actor, source, "manual", { effectIndex: 0 });
    assert.equal(source.themedState.piercingUntil, state.turn); assert.equal(source.cannotBeTargeted, true); assert.equal(source.themedState.charges || 0, 0);
});

test("额外技能逐项费用预检，付不起、无目标或封锁的项目不扣费也不占次数", () => {
    for (const lp of [2000, 1000, 500]) {
        const { state, engine, actor, opponent } = setup(); actor.monsterZone = [];
        const source = createCardInstance({ id: "paid", type: "monster", attack: 1000, defense: 1000, rulesVersion: "test", effects: [
            { type: "themedAction", action: "charge", trigger: "manual", cost: { type: "payLife", value: 500 }, hardOncePerTurn: true },
            { type: "themedAction", action: "ignite", trigger: "manual", cost: { type: "payLife", value: 700 }, hardOncePerTurn: true },
            { type: "themedAction", action: "ward", trigger: "manual", cost: { type: "payLife", value: 200 }, params: { amount: 300 }, hardOncePerTurn: true },
        ] }); actor.monsterZone.push(source); opponent.monsterZone.push(unit("target")); actor.lp = lp;
        engine.triggerAllEffects(actor, source, "manual", { effectIndex: 0 });
        assert.equal(actor.lp, lp === 2000 ? 600 : lp === 1000 ? 300 : 500);
        assert.equal(source.themedState?.charges || 0, lp > 500 ? 1 : 0);
        assert.equal(opponent.monsterZone[0].themedState?.statuses?.burn || 0, lp === 2000 ? 2 : 0);
        assert.equal(actor.themedUses?.[`${source.id}:1`] === state.turn, lp === 2000);
    }
});

test("原响应先结算，离场、换控制、重新登场、封印或换剧本会停止连奏", () => {
    for (const mode of ["left", "control", "generation", "sealed", "script"]) {
        const { state, engine, actor, opponent, source } = setup();
        engine._resolveReactiveTraps = () => {
            if (mode === "left" || mode === "control") { actor.monsterZone.splice(0, 1); (mode === "control" ? opponent.monsterZone : actor.graveyard).push(source); }
            if (mode === "generation") source.fieldGeneration = (source.fieldGeneration || 0) + 1;
            if (mode === "sealed") source.themedState.sealedUntil = state.turn;
            if (mode === "script") source.effects = [...source.effects];
            return "响应";
        };
        engine.triggerAllEffects(actor, source, "manual", { effectIndex: 0 }); assert.equal(source.themedState.piercingUntil, state.turn); assert.equal(source.cannotBeTargeted, false, mode);
    }
});

test("需要目标的原技能在确认阶段也会连奏无目标辅助技，保持原选择阶段不乱切", () => {
    const { state, engine, actor, opponent, source } = setup(0, "source_monster_013"), target = unit("target"), attack = source.currentAttack; opponent.monsterZone.push(target);
    state.phase = "target_select";
    assert.equal(engine.getMonsterEffectAvailability(actor, source, 1).canActivate, false);
    engine.triggerAllEffects(actor, source, "manual", { effectIndex: 0, selectedTarget: target });
    assert.equal(opponent.lp, 8000 - 3 * 500); assert.equal(source.themedState.charges, 1); assert.equal(source.currentAttack, attack + 150); assert.equal(state.phase, "target_select");
});

test("静默与已使用的同名辅助技能照常拦截，自动登场效果不连奏", () => {
    const silent = setup(); silent.b.ruleZone = { card: { ruleKind: "silent" } };
    assert.equal(silent.engine.triggerAllEffects(silent.actor, silent.source, "manual", { effectIndex: 0 }), null); assert.equal(silent.source.cannotBeTargeted, false);
    const used = setup(); used.actor.themedUses = { [`${used.source.id}:1`]: used.state.turn }; used.engine.triggerAllEffects(used.actor, used.source, "manual", { effectIndex: 0 }); assert.equal(used.source.cannotBeTargeted, false);
    const automatic = setup(0, "picture_ssr7_045"); automatic.engine.triggerAllEffects(automatic.actor, automatic.source, "onSummon");
    assert.equal(automatic.actor.themedUses[`${automatic.source.id}:1`], undefined); assert.ok(automatic.source.cannotBeTargeted);
});

test("连奏目标只取当前合法首项，失去所有目标的技能不消耗费用与次数", () => {
    for (const targets of [false, true]) {
        const { state, engine, actor, opponent, source } = setup(0, "source_monster_013");
        if (targets) { const protectedTarget = unit("protected"); protectedTarget.cannotBeTargeted = true; opponent.monsterZone.push(protectedTarget, unit("legal")); }
        engine.triggerAllEffects(actor, source, "manual", { effectIndex: 1 });
        assert.equal(actor.themedUses[`${source.id}:0`] === state.turn, targets); assert.equal(opponent.lp, targets ? 8000 - 3 * 500 : 8000); assert.equal(source.themedState.charges, 1);
        if (targets) assert.equal(opponent.monsterZone[0].themedState?.statuses?.burn || 0, 0);
    }
});

test("到期停止新连奏，保留已获得效果与原次数；AI实际执行同一主动入口", () => {
    const { state, engine, actor, source } = setup(), controller = new GameController(state, engine, { addLog() {}, render() {} });
    assert.equal(controller._executeAiPlayAction({ kind: "monsterEffect", instanceId: source.instanceId, effectIndex: 0 }, { visuals: false }).success, true); assert.equal(source.cannotBeTargeted, true);
    engine.endTurn(); engine.endTurn(); assert.equal(state.players[0].ruleZone, null); engine.startTurn({ skipDraw: true }); state.phase = "main_1";
    const defense = source.currentDefense; engine.triggerAllEffects(actor, source, "manual", { effectIndex: 0 });
    assert.equal(source.currentDefense, defense); assert.equal(actor.themedUses[`${source.id}:1`] === state.turn, false); controller.dispose();
});

test("PvP恢复已连奏的原生效果与两项次数，网络重复动作不会再结算", () => {
    const local = setup(), remote = setup(), rule = AI_POSTER_CARDS.find(card => card.ruleKind === "skill_chain");
    local.a.ruleZone = { card: createCardInstance(rule), activatedTurn: 2 }; local.engine.triggerAllEffects(local.actor, local.source, "manual", { effectIndex: 0 });
    const ui = { addLog() {}, render() {} }, controller = new GameController(local.state, local.engine, ui), peer = new GameController(remote.state, remote.engine, ui);
    peer._applyPvpSnapshot(JSON.parse(JSON.stringify(controller._serializePvpState())));
    const actor = remote.state.currentPlayer, source = actor.monsterZone.find(card => card.instanceId === local.source.instanceId), before = source.currentDefense;
    assert.equal(source.cannotBeTargeted, true); assert.equal(source.themedState.piercingUntil, remote.state.turn);
    for (const index of [0, 1]) assert.equal(remote.engine.getMonsterEffectAvailability(actor, source, index).canActivate, false);
    assert.equal(remote.engine.triggerAllEffects(actor, source, "manual", { effectIndex: 0 }), null); assert.equal(source.currentDefense, before); controller.dispose(); peer.dispose();
});

test("服务器双方真实多技能角色均连奏，同名次数拒绝重复，静默拦截且到期不再连奏", () => {
    const chain = AI_POSTER_CARDS.find(card => card.ruleKind === "skill_chain"), silent = AI_POSTER_CARDS.find(card => card.ruleKind === "silent");
    const invoke = request => JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/backend-rule-resolver.mjs", import.meta.url))], { encoding: "utf8", input: JSON.stringify(request) }));
    for (const seat of [0, 1]) {
        const players = [{ ruleZone: { card: { id: chain.id } } }, {}]; players[seat].monsterZone = [{ id: "picture_ssr7_034", instanceId: "source" }];
        const request = { ruleId: chain.id, state: { turn: 2, phase: "main_1", currentPlayerIndex: seat, players }, action: { type: "activateMonsterEffect", instanceId: "source", effectIndex: 0 } };
        const hit = invoke(request); assert.equal(hit.result.success, true, JSON.stringify(hit)); const source = hit.state.players[seat].monsterZone[0];
        assert.equal(source.themedState.piercingUntil, 2); assert.equal(source.cannotBeTargeted, true); assert.equal(hit.state.players[seat].themedUses["picture_ssr7_034:1"], 2); assert.equal(hit.state.players[seat].lp, 8000);
        const repeated = invoke({ ...request, state: hit.state }); assert.equal(repeated.result.success, false); assert.equal(repeated.state.players[seat].monsterZone[0].currentDefense, source.currentDefense);
        const blocked = structuredClone(request); blocked.state.players[1].ruleZone = { card: { id: silent.id } };
        const denied = invoke(blocked); assert.equal(denied.result.success, false); assert.equal(denied.state.players[seat].monsterZone[0].cannotBeTargeted, false); assert.equal(denied.state.players[seat].lp, 8000);
        const endFirst = invoke({ ...request, state: hit.state, action: { type: "endTurn" } }); const endSecond = invoke({ ...request, state: endFirst.state, action: { type: "endTurn" } });
        assert.equal(endSecond.state.players[0].ruleZone, null); assert.equal(hit.authoritativeSession, false);
    }
});
