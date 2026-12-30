import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { GameState, Player, createCardInstance } from "../js/model.js";
import { GameEngine } from "../js/engine.js";
import { GameController } from "../js/controller.js";
import { AI_POSTER_CARDS } from "../js/ai-poster-cards.js";
import { getCardById } from "../js/catalog.js";
import { rotateRuleSpellTarget } from "../js/rule-prism-runtime.js";

const unit = id => createCardInstance({ id, name: id, type: "monster", attack: 1000, defense: 1000, effects: [] });
const spell = (type = "spell") => createCardInstance({ id: "source", type, effects: [{ type: "debuffEnemyAttack", value: 300, trigger: "manual" }] });
function setup() {
    const state = new GameState(); state.players = [new Player("A", []), new Player("B", [])]; state.phase = "main_1"; state.turn = 2; state.firstTurn = false;
    const engine = new GameEngine(state), [a, b] = state.players;
    a.ruleZone = { card: { ruleKind: "prism_target" } };
    for (const player of state.players) player.monsterZone.push(unit(`${player.name}-1`), unit(`${player.name}-2`), unit(`${player.name}-3`));
    return { state, engine, a, b };
}

test("双方手牌与盖放魔法实际结算到下一合法目标，末张绕回，原选择不受损", () => {
    for (const seat of [0, 1]) for (const set of [false, true]) for (const index of [0, 2]) {
        const { state, engine } = setup(); state.currentPlayerIndex = seat; const actor = state.currentPlayer, other = state.opponentPlayer, card = spell();
        if (set) { card.faceDown = true; card.canActivate = true; card.setTurn = 0; actor.spellTrapZone.push(card); } else actor.hand.push(card);
        const target = other.monsterZone[index], actual = other.monsterZone[(index + 1) % 3];
        const result = set ? engine.activateSetSpell(actor, card, target) : engine.activateSpell(actor, 0, target);
        assert.equal(result.success, true); assert.equal(target.currentAttack, 1000); assert.equal(actual.currentAttack, 700); assert.equal(actor.lp, 8000);
    }
});

test("跳过不可取对象、里侧异常目标；不以无效目标绕过发动检查", () => {
    const { engine, a, b } = setup(), card = createCardInstance({ id: "venom", type: "spell", effects: [{ type: "themedAction", action: "venom", params: { stacks: 1 }, trigger: "manual" }] });
    b.monsterZone[1].cannotBeTargeted = true; a.hand.push(card);
    assert.equal(engine.activateSpell(a, 0, b.monsterZone[1]).success, false); assert.equal(a.hand[0], card);
    assert.equal(engine.activateSpell(a, 0, b.monsterZone[0]).success, true);
    assert.equal(b.monsterZone[0].themedState?.statuses?.venom || 0, 0); assert.equal(b.monsterZone[2].themedState.statuses.venom, 1);
});

test("角色、陷阱、场地、玩家目标、墓地、范围及无效原目标不轮转", () => {
    for (const type of ["monster", "trap", "field"]) {
        const { engine, a, b } = setup(), source = spell(type === "field" ? "spell" : type); if (type === "field") source.isFieldSpell = true;
        engine._executeEffect(a, source, source.effects[0], b.monsterZone[0]);
        assert.equal(b.monsterZone[0].currentAttack, 700); assert.equal(b.monsterZone[1].currentAttack, 1000);
    }
    const { state, engine, a, b } = setup(), source = spell();
    for (const effect of [{ type: "directDamage", value: 100 }, { type: "damageAllEnemyMonsters", value: 100 }]) {
        const target = b.monsterZone[0], ctx = { gameState: state, engine, player: a, card: source, effect, target, targets: [target] };
        rotateRuleSpellTarget(ctx); assert.equal(ctx.target, target);
    }
    const target = b.monsterZone[0], ctx = { gameState: state, engine, player: a, card: source, effect: source.effects[0], target, targets: [target, b.monsterZone[1]] };
    rotateRuleSpellTarget(ctx); assert.equal(ctx.target, target);
    b.monsterZone.splice(0, 1); ctx.targets = [target]; rotateRuleSpellTarget(ctx); assert.equal(ctx.target, target);
});

test("唯一合法目标保持原目标，规则到期恢复原效果，不改现有场地魔法", () => {
    const { engine, a, b } = setup(), source = spell(); b.monsterZone[1].cannotBeTargeted = true; b.monsterZone[2].cannotBeTargeted = true;
    engine._executeEffect(a, source, source.effects[0], b.monsterZone[0]); assert.equal(b.monsterZone[0].currentAttack, 700);
    a.ruleZone = null; b.monsterZone[1].cannotBeTargeted = false;
    engine._executeEffect(a, source, source.effects[0], b.monsterZone[0]); assert.equal(b.monsterZone[0].currentAttack, 400); assert.equal(b.monsterZone[1].currentAttack, 1000);
});

test("未寄法笺按实际结算时阵列轮转，原目标离场不会由规则救回", () => {
    for (const gone of [false, true]) {
        const { state, engine, a, b } = setup(); a.ruleZone = null; a.hand.push(createCardInstance(AI_POSTER_CARDS.find(card => card.ruleKind === "deferred_spell")));
        assert.equal(engine.activateRule(a, 0).success, true); const card = spell(); a.hand.push(card); const original = b.monsterZone[0], next = b.monsterZone[1];
        assert.equal(engine.activateSpell(a, 0, original).success, true); assert.equal(next.currentAttack, 1000);
        engine.endTurn(); state.phase = "main_1"; b.hand.push(createCardInstance(AI_POSTER_CARDS.find(card => card.ruleKind === "prism_target"))); assert.equal(engine.activateRule(b, 0).success, true);
        if (gone) b.graveyard.push(b.monsterZone.shift()); engine.endTurn();
        assert.equal(next.currentAttack, gone ? 1000 : 700); assert.equal(a.ruleZone, null); assert.ok(b.ruleZone);
    }
});

test("AI实际魔法、PvP恢复和后端目标同样轮转，不在玩家界面单独改效果", () => {
    const local = setup(), remote = setup(); local.state.currentPlayerIndex = 1;
    const rule = AI_POSTER_CARDS.find(card => card.ruleKind === "prism_target"); local.a.ruleZone = { card: createCardInstance(rule), activatedTurn: 2 };
    local.a.monsterZone = [createCardInstance(getCardById("water_007")), createCardInstance(getCardById("water_009"))];
    const card = createCardInstance(getCardById("nc_sp_ss_001")); local.b.hand.push(card);
    const ui = { addLog() {}, render() {} }, controller = new GameController(local.state, local.engine, ui), peer = new GameController(remote.state, remote.engine, ui);
    peer._applyPvpSnapshot(JSON.parse(JSON.stringify(controller._serializePvpState())));
    const expectedOriginal = controller._chooseAiEffectTarget(local.b, card), expectedNext = local.a.monsterZone[(local.a.monsterZone.indexOf(expectedOriginal) + 1) % 2];
    const originalPeer = remote.state.opponentPlayer.monsterZone.find(target => target.instanceId === expectedOriginal.instanceId);
    const remoteCard = remote.state.currentPlayer.hand.find(target => target.instanceId === card.instanceId);
    assert.equal(remote.engine.activateSpell(remote.state.currentPlayer, remote.state.currentPlayer.hand.indexOf(remoteCard), originalPeer).success, true);
    assert.equal(controller._executeAiPlayAction({ kind: "spell", instanceId: card.instanceId }, { visuals: false }).success, true);
    assert.equal(expectedOriginal.themedState?.statuses?.venom || 0, 0); assert.equal(expectedNext.themedState.statuses.venom, 1);
    const peerNext = remote.state.opponentPlayer.monsterZone.find(target => target.instanceId === expectedNext.instanceId); assert.equal(peerNext.themedState.statuses.venom, 1);
    controller.dispose(); peer.dispose();
});

test("服务器双方手牌与盖放魔法遵守目标轮转，额外费用仅一次，非法及重复动作不消费", () => {
    const rule = AI_POSTER_CARDS.find(card => card.ruleKind === "prism_target"), toll = AI_POSTER_CARDS.find(card => card.ruleKind === "spell_toll");
    const invoke = request => JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/backend-rule-resolver.mjs", import.meta.url))], { encoding: "utf8", input: JSON.stringify(request) }));
    for (const seat of [0, 1]) for (const set of [false, true]) {
        const players = [{ ruleZone: { card: { id: rule.id } } }, { ruleZone: { card: { id: toll.id } } }];
        players[seat][set ? "spellTrapZone" : "hand"] = [{ id: "nc_sp_ss_001", instanceId: "spell", canActivate: true, faceDown: set, setTurn: 0 }];
        players[1 - seat].monsterZone = [{ id: "water_007", instanceId: "first" }, { id: "water_009", instanceId: "second" }];
        const request = { ruleId: rule.id, state: { turn: 2, phase: "main_1", currentPlayerIndex: seat, players }, action: { type: set ? "activateSetSpell" : "activateSpell", instanceId: "spell", targetId: "first" } };
        const blocked = structuredClone(request); blocked.state.players[1 - seat].monsterZone[0].cannotBeTargeted = true;
        const denied = invoke(blocked); assert.equal(denied.result.success, false); assert.equal(denied.state.players[seat].lp, 8000);
        const hit = invoke(request); assert.equal(hit.result.success, true, JSON.stringify(hit));
        assert.equal(hit.state.players[1 - seat].monsterZone[0].themedState?.statuses?.venom || 0, 0); assert.equal(hit.state.players[1 - seat].monsterZone[1].themedState.statuses.venom, 1);
        assert.equal(hit.state.players[seat].lp, set ? 8000 : 7700);
        const replay = invoke({ ...request, state: hit.state }); assert.equal(replay.result.success, false); assert.equal(replay.state.players[seat].lp, hit.state.players[seat].lp);
    }
});
