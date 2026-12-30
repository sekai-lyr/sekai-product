import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { GameState, Player, createCardInstance } from "../js/model.js";
import { GameEngine } from "../js/engine.js";
import { AI_POSTER_CARDS } from "../js/ai-poster-cards.js";
import { GameController } from "../js/controller.js";

const unit = (id, attack = 100) => createCardInstance({ id, name: id, type: "monster", attack, defense: 100, effects: [] });
function setup() {
    const state = new GameState(); state.players = [new Player("A", []), new Player("B", [])];
    state.phase = "battle"; state.turn = 2; state.firstTurn = false;
    const engine = new GameEngine(state), [a, b] = state.players;
    a.ruleZone = { card: createCardInstance(AI_POSTER_CARDS.find(r => r.enabled && r.ruleKind === "column_chain")), activatedTurn: 2 };
    return { state, engine, a, b };
}

test("双方任意真正效果破坏连带原同列对象，阵列移位后不会继续连锁", () => {
    for (const seat of [0, 1]) {
        const { state, engine, a, b } = setup(), owner = state.players[seat], opposite = state.players[1 - seat];
        const source = unit("source"), partner = unit("partner"), nextA = unit("nextA"), nextB = unit("nextB");
        owner.monsterZone.push(source, nextA); opposite.monsterZone.push(partner, nextB);
        assert.equal(engine.destroyFieldMonster(owner, source), true);
        assert.deepEqual(owner.monsterZone, [nextA]); assert.deepEqual(opposite.monsterZone, [nextB]);
        assert.ok(owner.graveyard.includes(source)); assert.ok(opposite.graveyard.includes(partner));
        assert.equal(engine._resolvingRuleColumnEcho, false); assert.equal(a.lp + b.lp, 16000);
    }
});

test("战斗预览只读且与同列胜方连带破坏一致；不同列胜方不受连带", () => {
    for (const same of [true, false]) {
        const { engine, a, b } = setup(), attacker = unit("attacker", 1000), victim = unit("victim"); attacker.canAttack = true;
        a.monsterZone.push(attacker); b.monsterZone.push(unit("other"), victim);
        if (same) a.monsterZone.unshift(unit("otherA"));
        const preview = engine.predictBattle(attacker, victim); assert.equal(preview.attackerDestroyed, same); assert.equal(preview.targetDestroyed, true);
        assert.equal(a.graveyard.length + b.graveyard.length, 0);
        engine.attack(attacker, victim); assert.equal(a.monsterZone.includes(attacker), !same); assert.equal(b.lp, 7100);
    }
});

test("原破坏被保护时不触发；连带视为效果破坏，尊重效果抗性与庇护", () => {
    for (const protection of ["source", "effect", "battle", "shelter"]) {
        const { state, engine, a, b } = setup(), source = unit("source"), partner = unit("partner");
        a.monsterZone.push(source); b.monsterZone.push(partner);
        if (protection === "source") source.cannotBeDestroyedByEffect = true;
        if (protection === "effect") partner.cannotBeDestroyedByEffect = true;
        if (protection === "battle") partner.cannotBeDestroyedByBattle = true;
        if (protection === "shelter") partner.themedState = { shelterUntil: state.turn };
        engine.destroyFieldMonster(a, source);
        assert.equal(b.monsterZone.includes(partner), protection !== "battle");
    }
});

test("离场效果移走再登场的旧卡或替补角色不被原连带误杀", () => {
    for (const sameCard of [true, false]) {
        const { engine, a, b } = setup(), source = unit("source"), partner = unit("partner"), newcomer = unit("newcomer");
        a.monsterZone.push(source); b.monsterZone.push(partner);
        engine.eventBus.on("onDestroyed", event => {
            if (event.destroyedCard !== source) return;
            b.monsterZone = [];
            if (sameCard) { partner.fieldGeneration = (partner.fieldGeneration || 0) + 1; b.monsterZone.push(partner); }
            else b.monsterZone.push(newcomer);
        });
        engine.destroyFieldMonster(a, source);
        assert.equal(b.monsterZone[0], sameCard ? partner : newcomer); assert.equal(b.graveyard.length, 0);
    }
});

test("非破坏离场不触发；空的对应位置不会改找别列", () => {
    const { engine, a, b } = setup(), source = unit("source"), partner = unit("partner");
    a.monsterZone.push(unit("other"), source); b.monsterZone.push(partner);
    engine.destroyFieldMonster(a, source); assert.equal(b.monsterZone[0], partner);
    const ritual = setup(); ritual.state.phase = "main_1";
    const tribute = unit("tribute"), high = unit("high"), enemy = unit("enemy"); high.level = 5;
    ritual.a.monsterZone.push(tribute); ritual.a.hand.push(high); ritual.b.monsterZone.push(enemy);
    assert.equal(ritual.engine.normalSummon(ritual.a, 0).needsTribute, true);
    ritual.engine.selectTribute(tribute); ritual.engine.confirmTribute(); assert.equal(ritual.b.monsterZone[0], enemy);
});

test("归途断章替换双方破坏去向；墓灯仅替代原战斗破坏、不替代连带效果破坏", () => {
    for (const kind of ["grave_exile", "grave_bastion"]) {
        const { engine, a, b } = setup(), attacker = unit("attacker", 1000), victim = unit("victim"); attacker.canAttack = true;
        a.monsterZone.push(attacker); b.monsterZone.push(victim); a.graveyard.push(unit("material"));
        b.ruleZone = { card: createCardInstance(AI_POSTER_CARDS.find(card => card.enabled && card.ruleKind === kind)), activatedTurn: 2 };
        engine.attack(attacker, victim);
        assert.equal(a.monsterZone.length + b.monsterZone.length, 0);
        if (kind === "grave_exile") { assert.equal(a.banished[0], attacker); assert.equal(b.banished[0], victim); }
        else { assert.equal(a.graveyard[0].id, "material"); assert.equal(a.banished.length, 0); }
    }
    const saved = setup(), attacker = unit("attacker", 1000), victim = unit("victim"); attacker.canAttack = true;
    saved.a.monsterZone.push(attacker); saved.b.monsterZone.push(victim); saved.b.graveyard.push(unit("material"));
    saved.b.ruleZone = { card: createCardInstance(AI_POSTER_CARDS.find(card => card.ruleKind === "grave_bastion")), activatedTurn: 2 };
    saved.engine.attack(attacker, victim); assert.equal(saved.a.monsterZone[0], attacker); assert.equal(saved.b.monsterZone[0], victim);
});

test("服务器和PvP换座后执行同列连带，保留效果抗性，费用与战斗差值不受影响", () => {
    const rule = AI_POSTER_CARDS.find(card => card.enabled && card.ruleKind === "column_chain");
    const invoke = request => JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/backend-rule-resolver.mjs", import.meta.url))], { encoding: "utf8", input: JSON.stringify(request) }));
    for (const immune of [false, true]) {
        const request = { ruleId: rule.id, state: { phase: "battle", turn: 2, players: [
            { ruleZone: { card: { id: rule.id } }, monsterZone: [{ id: "water_007", instanceId: "attacker", currentAttack: 1000, canAttack: true, cannotBeDestroyedByEffect: immune }] },
            { monsterZone: [{ id: "water_007", instanceId: "victim", currentAttack: 100 }] },
        ] }, action: { type: "attack", attackerId: "attacker", targetId: "victim" } };
        const result = invoke(request); assert.equal(result.result.success, true, JSON.stringify(result));
        assert.equal(result.state.players[0].monsterZone.length, immune ? 1 : 0); assert.equal(result.state.players[1].monsterZone.length, 0);
        assert.equal(result.state.players[1].lp, 7100); assert.equal(result.state.players[0].lp, 8000);
    }
    const one = setup(), two = setup(), attacker = unit("attacker", 1000), target = unit("target"); attacker.canAttack = true; attacker.cannotBeDestroyedByEffect = true;
    one.a.monsterZone.push(attacker); one.b.monsterZone.push(target);
    const ui = { addLog() {}, render() {} }, local = new GameController(one.state, one.engine, ui), peer = new GameController(two.state, two.engine, ui);
    peer._applyPvpSnapshot(JSON.parse(JSON.stringify(local._serializePvpState())));
    const source = two.state.currentPlayer.monsterZone[0], victim = two.state.opponentPlayer.monsterZone[0];
    two.engine.attack(source, victim); assert.equal(two.state.currentPlayer.monsterZone[0], source); assert.equal(two.state.opponentPlayer.monsterZone.length, 0);
    local.dispose(); peer.dispose();
});
