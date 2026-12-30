import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { GameState, Player, createCardInstance } from "../js/model.js";
import { GameEngine } from "../js/engine.js";
import { settleRuleEvolution } from "../js/rule-evolution-runtime.js";
import { AI_POSTER_CARDS } from "../js/ai-poster-cards.js";
import { GameController } from "../js/controller.js";
import { getCardById } from "../js/catalog.js";

const unit = (id, level = 3) => createCardInstance({ id, name: id, type: "monster", level, attack: 1000, defense: 100, effects: [] });
function setup() {
    const state = new GameState(); state.players = [new Player("A", []), new Player("B", [])]; state.turn = 2; state.firstTurn = false;
    const engine = new GameEngine(state), [a, b] = state.players;
    a.ruleZone = { card: createCardInstance(AI_POSTER_CARDS.find(r => r.enabled && r.ruleKind === "evolution_ladder")), activatedTurn: 2 };
    return { state, engine, a, b };
}

test("双方最低等级角色晋阶，保留区域位置、稳定卡牌实例及牌库余序，原角色重置后置底", () => {
    const { engine, a, b } = setup(); const pairs = [];
    for (const player of [a, b]) {
        const old = unit(`${player.name}-old`), high = unit("high", 7), next = unit(`${player.name}-next`, 4), filler = unit("filler", 6);
        old.currentAttack = 5000; old.themedState = { charges: 3 }; player.monsterZone.push(high, old);
        player.deck.push(filler, next, unit("later", 4)); pairs.push({ old, next, high, filler });
    }
    const events = []; engine.eventBus.on("onSpecialSummon", event => events.push(event)); settleRuleEvolution(engine);
    for (const [i, player] of [a, b].entries()) {
        const { old, next, high, filler } = pairs[i]; assert.deepEqual(player.monsterZone, [high, next]);
        assert.equal(next.position, "defense"); assert.equal(next.canAttack, false); assert.equal(player.deck.at(-1), old);
        assert.equal(player.deck[0], filler); assert.equal(old.currentAttack, 1000); assert.deepEqual(old.themedState, {});
        assert.equal(player.normalSummonUsed, false); assert.equal(player.graveyard.length + player.hand.length, 0);
    }
    assert.equal(events.length, 2);
});

test("同级按区域顺序、不回退尝试其他等级；盖放与衍生物不参与最低等级比较", () => {
    const { engine, a } = setup(), hidden = unit("hidden", 1), token = unit("token", 1), first = unit("first", 3), tie = unit("tie", 3);
    hidden.faceUp = false; token.isToken = true; a.monsterZone.push(hidden, token, first, tie); a.deck.push(unit("successor", 4));
    settleRuleEvolution(engine); assert.equal(a.monsterZone[2].id, "successor"); assert.equal(a.monsterZone[3], tie);
    const no = setup(), low = unit("low", 2), higher = unit("higher", 4); no.a.monsterZone.push(low, higher); no.a.deck.push(unit("five", 5));
    settleRuleEvolution(no.engine); assert.deepEqual(no.a.monsterZone, [low, higher]);
});

test("禁止特殊召唤或无继任者时无资源损耗；满场可原位替换不超容量", () => {
    const { engine, a, b } = setup(), old = unit("old"), next = unit("next", 4);
    a.monsterZone.push(old); a.deck.push(next); a.cannotSpecialSummonThisTurn = true;
    b.monsterZone.push(unit("alone")); settleRuleEvolution(engine); assert.equal(a.monsterZone[0], old); assert.equal(a.deck[0], next);
    a.cannotSpecialSummonThisTurn = false; a.monsterZone.push(...Array.from({ length: 4 }, (_, i) => unit(`high${i}`, 6)));
    settleRuleEvolution(engine); assert.equal(a.monsterZone.length, 5); assert.equal(a.monsterZone[0], next);
});

test("晋阶一方的登场效果移走对方原计划实例时，不误换后来补位者", () => {
    const { engine, a, b } = setup(); a.monsterZone.push(unit("A-old")); a.deck.push(unit("A-next", 4));
    const original = unit("B-old"), newcomer = unit("B-new"); b.monsterZone.push(original); b.deck.push(unit("B-next", 4));
    engine._emitSpecialSummon = owner => { if (owner === a) b.monsterZone = [newcomer]; };
    settleRuleEvolution(engine); assert.equal(b.monsterZone[0], newcomer); assert.equal(b.deck[0].id, "B-next");
});

test("每个结束阶段每方只晋阶一次，到期结束阶段仍结算，之后不再晋阶", () => {
    const { engine, a } = setup(); a.monsterZone.push(unit("three")); a.deck.push(unit("four", 4), unit("five", 5), unit("six", 6));
    engine.endTurn(); assert.equal(a.monsterZone[0].id, "four"); assert.ok(a.ruleZone);
    engine.endTurn(); assert.equal(a.monsterZone[0].id, "five"); assert.equal(a.ruleZone, null);
    engine.endTurn(); assert.equal(a.monsterZone[0].id, "five");
});

test("从牌库晋阶不受闭墓限制、不触发破坏和通常镜生；真实登场记录六色属性", () => {
    for (const kind of ["closed_grave", "column_chain", "mirror_birth", "sixfold_finale"]) {
        const { state, engine, a, b } = setup(), old = unit("old"), next = unit("next", 4), rival = unit("rival"); next.attribute = "fire";
        a.monsterZone.push(old); a.deck.push(next); b.monsterZone.push(rival);
        b.ruleZone = { card: createCardInstance(AI_POSTER_CARDS.find(c => c.enabled && c.ruleKind === kind)), activatedTurn: 2 };
        let destroyed = 0, sent = 0; engine.eventBus.on("onDestroyed", () => destroyed++); engine.eventBus.on("onSentToGraveyard", () => sent++);
        settleRuleEvolution(engine); assert.equal(a.monsterZone[0], next); assert.equal(b.monsterZone[0], rival); assert.equal(b.monsterZone.length, 1);
        assert.equal(destroyed + sent, 0); assert.equal(a.deck.at(-1), old);
        if (kind === "sixfold_finale") assert.deepEqual(b.ruleZone.summonedAttributes[0], ["fire"]);
        assert.equal(state.turn, 2);
    }
});

test("服务器结束阶段按目录等级晋阶，不接受伪造等级；特殊召唤禁令保留", () => {
    const rule = AI_POSTER_CARDS.find(card => card.enabled && card.ruleKind === "evolution_ladder");
    const invoke = request => JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/backend-rule-resolver.mjs", import.meta.url))], { encoding: "utf8", input: JSON.stringify(request) }));
    const request = { ruleId: rule.id, state: { turn: 2, phase: "main_1", players: [
        { ruleZone: { card: { id: rule.id } }, monsterZone: [{ id: "picture_ssr7_017", instanceId: "old" }], deck: [{ id: "source_monster_011", instanceId: "next" }] },
        {},
    ] }, action: { type: "endTurn" } };
    const result = invoke(request); assert.equal(result.success, true, JSON.stringify(result)); assert.equal(result.result.success, true);
    assert.equal(result.state.players[0].monsterZone[0].instanceId, "next"); assert.equal(result.state.players[0].deck[0].instanceId, "old");
    assert.equal(result.state.players[0].monsterZone[0].position, "defense"); assert.equal(result.state.players[0].graveyard.length, 0);
    const blocked = structuredClone(request); blocked.state.players[0].cannotSpecialSummonThisTurn = true;
    assert.equal(invoke(blocked).state.players[0].monsterZone[0].instanceId, "old");
    const forged = structuredClone(request); forged.state.players[0].deck[0].id = "water_007"; forged.state.players[0].deck[0].level = 8;
    assert.equal(invoke(forged).state.players[0].monsterZone[0].instanceId, "old");
});

test("PvP换座后晋阶按当前控制权执行，角色实例在牌库/场上唯一、不占正常召唤", () => {
    const one = setup(), two = setup();
    one.a.monsterZone.push(createCardInstance(getCardById("picture_ssr7_017")));
    one.a.deck.push(createCardInstance(getCardById("source_monster_011")));
    const oldId = one.a.monsterZone[0].instanceId, nextId = one.a.deck[0].instanceId;
    const ui = { addLog() {}, render() {} }, local = new GameController(one.state, one.engine, ui), peer = new GameController(two.state, two.engine, ui);
    peer._applyPvpSnapshot(JSON.parse(JSON.stringify(local._serializePvpState()))); settleRuleEvolution(two.engine);
    const owner = two.state.players[1]; assert.equal(owner.monsterZone[0].instanceId, nextId); assert.equal(owner.deck.at(-1).instanceId, oldId);
    assert.equal(owner.normalSummonUsed, false); assert.equal(owner.monsterZone.length + owner.deck.length, 2);
    local.dispose(); peer.dispose();
});
