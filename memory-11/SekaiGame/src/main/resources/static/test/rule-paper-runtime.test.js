import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { GameState, Player, createCardInstance } from "../js/model.js";
import { GameEngine } from "../js/engine.js";
import { GameController } from "../js/controller.js";
import { AI_POSTER_CARDS } from "../js/ai-poster-cards.js";
import { getCardById } from "../js/catalog.js";
import { RULE_PAPER_TOKEN } from "../js/rule-paper-runtime.js";

const definition = kind => AI_POSTER_CARDS.find(card => card.enabled && card.ruleKind === kind);
const unit = id => createCardInstance({ id, name: id, type: "monster", level: 3, attack: 100, defense: 100, effects: [] });
const spell = (type = "healPlayer", cost = 0) => createCardInstance({ id: "spell", name: "spell", type: "spell",
    effects: [{ trigger: "manual", type, value: 700, ...(cost ? { cost: { type: "payLife", value: cost } } : {}) }] });
function setup(kind = "paper_council") {
    const state = new GameState(); state.players = [new Player("A", []), new Player("B", [])]; state.turn = 2; state.phase = "main_1"; state.firstTurn = false;
    const engine = new GameEngine(state), [a, b] = state.players;
    a.hand.push(createCardInstance(definition(kind))); assert.equal(engine.activateRule(a, 0).success, true);
    return { state, engine, a, b };
}

test("双方手牌与盖放魔法都转为纸鸢，不执行原效果，费用一次支付", () => {
    const { state, engine, a, b } = setup(); a.lp = 5000; b.lp = 5000;
    const first = spell("healPlayer", 500); a.hand.push(first);
    assert.equal(engine.activateSpell(a, 0).ruleTransmuted, true); assert.equal(a.lp, 4500);
    const token = a.monsterZone[0]; assert.equal(token.id, RULE_PAPER_TOKEN.id); assert.equal(token.currentAttack, 1000); assert.equal(token.currentDefense, 1000);
    assert.equal(token.position, "attack"); assert.equal(token.canAttack, true); assert.deepEqual(token.effects, []); assert.ok(a.graveyard.includes(first));
    state.currentPlayerIndex = 1; const second = spell("directDamage"); second.faceDown = true; b.spellTrapZone.push(second);
    assert.equal(engine.activateSetSpell(b, second).ruleTransmuted, true); assert.equal(a.lp, 4500); assert.equal(b.monsterZone[0].id, RULE_PAPER_TOKEN.id);
});

test("满场和特殊召唤禁令在即时发动前拦截，手牌、盖牌和LP均不变", () => {
    for (const mode of ["full", "blocked"]) {
        const { engine, a } = setup(); if (mode === "full") a.monsterZone.push(...Array.from({ length: 5 }, (_, i) => unit(`${i}`)));
        else a.cannotSpecialSummonThisTurn = true;
        const card = spell("healPlayer", 500), set = spell(); set.faceDown = true; a.hand.push(card); a.spellTrapZone.push(set);
        assert.equal(engine.canPlayEffect(a, card).canPlay, false); assert.equal(engine.activateSpell(a, 0).success, false);
        assert.equal(engine.activateSetSpell(a, set).success, false); assert.equal(a.lp, 8000); assert.equal(a.hand[0], card); assert.equal(a.spellTrapZone[0], set);
    }
});

test("原目标仍需合法，取消选择及失效点击不消费费用或纸鸢序号", () => {
    const { engine, a, b } = setup(), target = unit("target"), card = spell("destroyTarget", 500); b.monsterZone.push(target); a.hand.push(card);
    assert.equal(engine.activateSpell(a, 0).needsTarget, true); assert.equal(a.rulePaperTokenSequence, 0); assert.equal(a.lp, 8000);
    assert.equal(engine.activateSpell(a, 0, unit("missing")).success, false); assert.equal(a.lp, 8000);
    assert.equal(engine.activateSpell(a, 0, target, card.instanceId).ruleTransmuted, true); assert.equal(b.monsterZone[0], target); assert.equal(a.lp, 7500);
    assert.equal(engine.activateSpell(a, 0, target, card.instanceId).success, false); assert.equal(a.rulePaperTokenSequence, 1);
});

test("原费用与手牌额外300LP预检，素色舞台优先禁止；场地魔法保持即时效果", () => {
    const { engine, a, b } = setup(); b.ruleZone = { card: createCardInstance(definition("spell_toll")), activatedTurn: 1 };
    const card = spell("healPlayer", 200); a.lp = 500; a.hand.push(card); assert.equal(engine.activateSpell(a, 0).success, false); assert.equal(a.lp, 500);
    a.lp = 501; assert.equal(engine.activateSpell(a, 0).success, true); assert.equal(a.lp, 1);
    const banned = setup(); banned.b.ruleZone = { card: createCardInstance(definition("no_spells")), activatedTurn: 1 }; banned.a.hand.push(spell("healPlayer", 500));
    assert.equal(banned.engine.activateSpell(banned.a, 0).success, false); assert.equal(banned.a.lp, 8000); assert.equal(banned.a.monsterZone.length, 0);
    const field = setup(); field.a.lp = 5000; const land = spell(); land.isFieldSpell = true; land.effects[0].trigger = "field"; field.a.hand.push(land);
    assert.equal(field.engine.activateSpell(field.a, 0).isFieldSpell, true); assert.equal(field.a.lp, 5700); assert.equal(field.a.monsterZone.length, 0);
    const closed = setup(); closed.b.ruleZone = { card: createCardInstance(definition("closed_grave")), activatedTurn: 1 };
    const dead = unit("dead"); closed.a.graveyard.push(dead); closed.a.hand.push(spell("reviveToHand", 500));
    assert.equal(closed.engine.activateSpell(closed.a, 0, dead).success, false); assert.equal(closed.a.lp, 8000); assert.equal(closed.a.monsterZone.length, 0);
});

test("衍生物不触发镜生通常召唤、六色记录或誓席登记", () => {
    for (const kind of ["mirror_birth", "sixfold_finale", "royal_anchor"]) {
        const { engine, a, b } = setup(); b.ruleZone = { card: createCardInstance(definition(kind)), activatedTurn: 1 };
        a.hand.push(spell()); engine.activateSpell(a, 0); assert.equal(a.monsterZone.length, 1); assert.equal(b.monsterZone.length, 0);
        assert.equal(b.ruleZone.summonedAttributes, undefined); assert.equal(b.ruleZone.royalAnchors, undefined);
    }
});

test("合声不复制被替代的魔法；封缄仍处理原魔法的结算去向", () => {
    for (const kind of ["spell_choir", "bottled_spell"]) {
        const { engine, a, b } = setup(); b.ruleZone = { card: createCardInstance(definition(kind)), activatedTurn: 1 }; a.lp = 5000; b.lp = 5000;
        const card = spell(); a.hand.push(card); engine.activateSpell(a, 0); assert.equal(a.lp + b.lp, 10000); assert.equal(b.monsterZone.length, 0);
        if (kind === "bottled_spell") { assert.equal(a.banished[0], card); engine.endTurn(); assert.equal(a.hand[0], card); }
        else assert.equal(a.graveyard[0], card);
    }
});

test("与未寄法笺按实际结算规则处理：先暂存后转纸鸢，纸鸢已到期则执行原魔法", () => {
    const one = setup("deferred_spell"); one.a.lp = 5000; one.a.hand.push(spell()); one.engine.activateSpell(one.a, 0); one.engine.endTurn(); one.state.phase = "main_1";
    one.b.hand.push(createCardInstance(definition("paper_council"))); one.engine.activateRule(one.b, 0); one.engine.endTurn();
    assert.equal(one.a.lp, 5000); assert.equal(one.a.monsterZone[0].id, RULE_PAPER_TOKEN.id);
    const two = setup(); two.engine.endTurn(); two.state.phase = "main_1"; two.b.hand.push(createCardInstance(definition("deferred_spell"))); two.engine.activateRule(two.b, 0);
    two.b.lp = 5000; two.b.hand.push(spell()); assert.equal(two.engine.activateSpell(two.b, 0).ruleDeferred, true);
    two.engine.endTurn(); assert.equal(two.a.ruleZone, null); two.engine.endTurn(); assert.equal(two.b.lp, 5700); assert.equal(two.b.monsterZone.length, 0);
});

test("延迟后满场时不恢复原魔法、不重付费用；该变化不追溯发动前检查", () => {
    const { state, engine, a, b } = setup("deferred_spell"); a.lp = 5000; a.hand.push(spell("healPlayer", 500)); engine.activateSpell(a, 0); assert.equal(a.lp, 4500);
    engine.endTurn(); state.phase = "main_1"; b.hand.push(createCardInstance(definition("paper_council"))); engine.activateRule(b, 0);
    a.monsterZone.push(...Array.from({ length: 5 }, (_, i) => unit(`${i}`))); engine.endTurn(); assert.equal(a.lp, 4500); assert.equal(a.monsterZone.length, 5);
});

test("同名发动次数被记录，纸鸢不会复制原魔法效果或绕过同名预算", () => {
    const { engine, a } = setup(); a.graveyard.push(unit("dead")); a.lp = 5000;
    a.hand.push(createCardInstance(getCardById("nc_sp_ss_004")), createCardInstance(getCardById("nc_sp_ss_004")));
    assert.equal(engine.activateSpell(a, 0).ruleTransmuted, true); assert.equal(a.lp, 5000); assert.equal(a.graveyard[0].id, "dead");
    assert.equal(engine.activateSpell(a, 0).success, false); assert.equal(a.monsterZone.length, 1);
});

test("纸鸢到期后保留，可攻击和作祭品；离场消失，新纸鸢身份不复用", () => {
    const { state, engine, a } = setup(); a.hand.push(spell()); engine.activateSpell(a, 0); const first = a.monsterZone[0];
    state.phase = "battle"; assert.equal(engine.attack(first, "player").damage, 1000);
    engine.endTurn(); engine.endTurn(); assert.equal(a.monsterZone[0], first);
    state.phase = "main_1"; const rule = a.graveyard.find(card => card.type === "rule"); a.graveyard.splice(a.graveyard.indexOf(rule), 1); a.hand.push(rule); engine.activateRule(a, 0);
    const high = unit("high"); high.level = 5; a.hand.push(high); engine.normalSummon(a, 0); engine.selectTribute(first); engine.confirmTribute();
    assert.ok(!a.graveyard.includes(first)); a.hand.push(spell()); engine.activateSpell(a, 0);
    const next = a.monsterZone.find(card => card.id === RULE_PAPER_TOKEN.id); assert.notEqual(next.instanceId, first.instanceId);
    engine.destroyFieldMonster(a, next); assert.ok(!a.graveyard.includes(next));
});

test("AI共用执行入口，PvP换座恢复纸鸢和持久序号，后续生成不重复", () => {
    const local = setup(), remote = setup(), card = createCardInstance(getCardById("nc_sp_ss_004")); local.a.graveyard.push(unit("dead")); local.a.hand.push(card);
    const ui = { addLog() {}, render() {} }, controller = new GameController(local.state, local.engine, ui), peer = new GameController(remote.state, remote.engine, ui);
    assert.equal(controller._executeAiPlayAction({ kind: "spell", instanceId: card.instanceId }, { visuals: false }).ruleTransmuted, true);
    peer._applyPvpSnapshot(JSON.parse(JSON.stringify(controller._serializePvpState())));
    assert.equal(remote.b.monsterZone[0].id, RULE_PAPER_TOKEN.id); assert.equal(remote.b.monsterZone[0].attack, 1000); assert.equal(remote.b.rulePaperTokenSequence, 1);
    remote.state.phase = "main_1"; remote.b.hand.push(spell()); assert.equal(remote.engine.activateSpell(remote.b, 0).ruleTransmuted, true);
    assert.equal(remote.b.rulePaperTokenSequence, 2); assert.notEqual(remote.b.monsterZone[0].instanceId, remote.b.monsterZone[1].instanceId);
    assert.deepEqual(remote.engine.checkStateIntegrity(), []); controller.dispose(); peer.dispose();
});

test("独奏名额绑定旧纸鸢实例，新生成纸鸢不能继承该攻击名额", () => {
    const { state, engine, a, b } = setup(); b.ruleZone = { card: createCardInstance(definition("solo")), activatedTurn: 1 };
    a.hand.push(spell()); engine.activateSpell(a, 0); const first = a.monsterZone[0]; state.phase = "battle";
    assert.equal(engine.attack(first, "player").success, true); engine.destroyFieldMonster(a, first);
    state.phase = "main_2"; a.hand.push(spell()); engine.activateSpell(a, 0); const next = a.monsterZone[0]; state.phase = "battle";
    assert.notEqual(first.instanceId, next.instanceId); assert.equal(engine.attack(next, "player").success, false); assert.equal(next.attacksMadeThisTurn, 0);
});

test("玩家手牌/选目标与远端回放均不演出已被替代或暂存的原魔法效果", async () => {
    const { state, engine, a, b } = setup(), ui = { addLog() {}, render() {} }, controller = new GameController(state, engine, ui);
    controller.mode = "local"; controller.refresh = () => {}; a.hand.push(spell());
    controller.activateSpell(0, a.hand[0].instanceId); assert.equal(a.monsterZone.length, 1);
    const target = unit("target"), aimed = spell("destroyTarget"); b.monsterZone.push(target); a.hand.push(aimed);
    controller.pendingEffectCard = aimed; controller.selectedCardIndex = 0; controller.phaseBeforeSelection = "main_1";
    controller._selectionContext = { turn: state.turn, owner: 0 }; state.phase = "target_select";
    controller.confirmTarget(target); assert.equal(a.monsterZone.length, 2); assert.equal(b.monsterZone[0], target);
    controller.mode = "pvp"; controller._playRemoteSpellSequence = () => { throw new Error("Original spell animation must not run"); };
    await controller._applyRemoteActionQueued({ type: "activateSpell", ruleResolutionChanged: true });
    assert.equal(controller.effectBusy, false); controller.dispose();
});

test("后端跨请求实际转化，恢复可信衍生物，重复魔法不再次转化", () => {
    const rule = definition("paper_council");
    const invoke = request => JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/backend-rule-resolver.mjs", import.meta.url))], { encoding: "utf8", input: JSON.stringify(request) }));
    const cast = invoke({ ruleId: rule.id, state: { turn: 2, phase: "main_1", players: [
        { lp: 5000, ruleZone: { card: { id: rule.id } }, hand: [{ id: "nc_sp_ss_004", instanceId: "spell" }], graveyard: ["water_009"] }, {},
    ] }, action: { type: "activateSpell", instanceId: "spell" } });
    assert.equal(cast.result.ruleTransmuted, true, JSON.stringify(cast)); assert.equal(cast.state.players[0].lp, 5000);
    assert.equal(cast.state.players[0].monsterZone[0].id, RULE_PAPER_TOKEN.id); assert.equal(cast.state.players[0].rulePaperTokenSequence, 1);
    const duplicate = invoke({ ruleId: rule.id, state: cast.state, action: { type: "activateSpell", instanceId: "spell" } });
    assert.equal(duplicate.result.success, false); assert.equal(duplicate.state.players[0].monsterZone.length, 1);
    cast.state.players[0].monsterZone[0].effects = [{ type: "forgedDamage" }]; cast.state.players[0].monsterZone[0].attack = 99999;
    const restored = invoke({ ruleId: rule.id, state: cast.state, action: { type: "endTurn" } });
    assert.deepEqual(restored.state.players[0].monsterZone[0].effects, []); assert.equal(restored.state.players[0].monsterZone[0].attack, 1000);
});
