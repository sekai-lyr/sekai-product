import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { GameState, Player, createCardInstance } from "../js/model.js";
import { GameEngine } from "../js/engine.js";
import { GameController } from "../js/controller.js";
import { AI_POSTER_CARDS } from "../js/ai-poster-cards.js";

const definition = kind => AI_POSTER_CARDS.find(card => card.enabled && card.ruleKind === kind);
const unit = (id, attack = 100) => createCardInstance({ id, name: id, type: "monster", level: 3, attack, defense: 100, effects: [] });
function setup() {
    const state = new GameState(); state.players = [new Player("A", []), new Player("B", [])];
    state.turn = 2; state.currentPlayerIndex = 0; state.phase = "main_1"; state.firstTurn = false;
    const engine = new GameEngine(state), [a, b] = state.players;
    a.hand.push(createCardInstance(definition("grave_bastion"))); assert.equal(engine.activateRule(a, 0).success, true);
    state.phase = "battle";
    return { state, engine, a, b };
}

test("墓灯护幕预览不花材料；实战按墓地顺序除外角色、保留场上实例且仍承受伤害", () => {
    const { engine, a, b } = setup();
    const attacker = unit("attacker", 1000), defender = unit("defender"), first = unit("first"), next = unit("next");
    attacker.canAttack = true; defender.themedState = { charges: 2 };
    a.monsterZone.push(attacker); b.monsterZone.push(defender); b.graveyard.push(first, next);
    const preview = engine.predictBattle(attacker, defender); engine.predictBattle(attacker, defender);
    assert.equal(preview.targetDestroyed, false); assert.equal(b.graveyard.length, 2); assert.equal(b.banished.length, 0);
    const events = []; engine.eventBus.on("onDestroyed", () => events.push("destroyed"));
    assert.equal(engine.attack(attacker, defender).damage, 900);
    assert.equal(b.lp, 7100); assert.equal(b.monsterZone[0], defender); assert.equal(defender.themedState.charges, 2);
    assert.equal(b.banished[0], first); assert.equal(b.graveyard[0], next); assert.deepEqual(events, []);
});

test("同攻双方各用自己的墓地材料，攻击方将被破坏时也受规则保护", () => {
    const { engine, a, b } = setup();
    const one = unit("one", 1000), two = unit("two", 1000); one.canAttack = true;
    a.monsterZone.push(one); b.monsterZone.push(two); a.graveyard.push(unit("a-cost")); b.graveyard.push(unit("b-cost"));
    const preview = engine.predictBattle(one, two); assert.equal(preview.attackerDestroyed, false); assert.equal(preview.targetDestroyed, false);
    engine.attack(one, two); assert.equal(a.monsterZone[0], one); assert.equal(b.monsterZone[0], two);
    assert.equal(a.banished[0].id, "a-cost"); assert.equal(b.banished[0].id, "b-cost");
});

test("已有战斗抗性或庇护先适用时，不为墓灯重复支付材料", () => {
    for (const protection of ["immune", "shelter"]) {
        const { state, engine, a, b } = setup();
        const attacker = unit("attacker", 1000), defender = unit("defender"), material = unit("cost"); attacker.canAttack = true;
        if (protection === "immune") defender.cannotBeDestroyedByBattle = true;
        else defender.themedState = { shelterUntil: state.turn };
        a.monsterZone.push(attacker); b.monsterZone.push(defender); b.graveyard.push(material);
        engine.attack(attacker, defender); assert.equal(b.graveyard[0], material); assert.equal(b.banished.length, 0);
        assert.equal(b.monsterZone[0], defender);
    }
});

test("效果破坏不保护；墓地只有规则或衍生物时不替代，不能用本次被破坏者自保", () => {
    const { engine, b } = setup(); const victim = unit("victim"), cost = unit("cost");
    b.monsterZone.push(victim); b.graveyard.push(cost);
    assert.equal(engine.destroyFieldMonster(b, victim), true); assert.equal(b.graveyard[0], cost); assert.equal(b.banished.length, 0);
    const fresh = setup(), attacker = unit("attacker", 1000), target = unit("target"), token = unit("token"); token.isToken = true; attacker.canAttack = true;
    fresh.a.monsterZone.push(attacker); fresh.b.monsterZone.push(target);
    fresh.b.graveyard.push(createCardInstance(definition("silent")), token);
    assert.equal(fresh.engine.predictBattle(attacker, target).targetDestroyed, true);
    fresh.engine.attack(attacker, target); assert.ok(fresh.b.graveyard.includes(target)); assert.equal(fresh.b.banished.length, 0);
});

test("闭幕之后不禁止作为护幕材料的墓地除外；归途断章只作用于未能替代的破坏", () => {
    for (const kind of ["closed_grave", "grave_exile"]) {
        const { state, engine, a, b } = setup(); b.ruleZone = { card: createCardInstance(definition(kind)), activatedTurn: state.turn };
        const first = unit("first", 1000), second = unit("second", 1000), target = unit("target"), cost = unit("cost");
        first.canAttack = true; second.canAttack = true; a.monsterZone.push(first, second); b.monsterZone.push(target); b.graveyard.push(cost);
        engine.attack(first, target); assert.equal(b.monsterZone[0], target); assert.equal(b.banished[0], cost);
        engine.attack(second, target); assert.equal(b.monsterZone.length, 0);
        assert.equal((kind === "grave_exile" ? b.banished : b.graveyard).includes(target), true);
    }
});

test("服务器实际将墓地材料移入除外区，并保留受保护的场上角色", () => {
    const rule = definition("grave_bastion");
    const invoke = request => JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/backend-rule-resolver.mjs", import.meta.url))], { encoding: "utf8", input: JSON.stringify(request) }));
    const request = {
        ruleId: rule.id, state: { turn: 2, phase: "battle", players: [
            { ruleZone: { card: { id: rule.id } }, monsterZone: [{ id: "water_007", instanceId: "attacker", currentAttack: 1000, canAttack: true }] },
            { monsterZone: [{ id: "water_007", instanceId: "defender", currentAttack: 100 }], graveyard: ["water_009"] },
        ] }, action: { type: "attack", attackerId: "attacker", targetId: "defender" },
    };
    const result = invoke(request);
    assert.equal(result.success, true, JSON.stringify(result)); assert.equal(result.result.success, true);
    assert.equal(result.state.players[1].monsterZone[0].instanceId, "defender");
    assert.equal(result.state.players[1].banished[0].id, "water_009"); assert.equal(result.state.players[1].graveyard.length, 0);
    assert.equal(result.state.players[1].lp, 7100);
    for (const flag of ["cannotBeDestroyedByBattle", "destructionPreventedThisTurn"]) {
        const protectedRequest = structuredClone(request); protectedRequest.state.players[1].monsterZone[0][flag] = true;
        const protectedResult = invoke(protectedRequest);
        assert.equal(protectedResult.success, true, JSON.stringify(protectedResult));
        assert.equal(protectedResult.state.players[1].graveyard[0].id, "water_009");
        assert.equal(protectedResult.state.players[1].banished.length, 0);
    }
});

test("PvP快照保留已有破坏保护和效果无效状态，避免换座后错付护幕材料", () => {
    const local = setup(), source = unit("source");
    source.destructionPreventedThisTurn = true; source.effectNegated = true; local.b.monsterZone.push(source);
    const ui = { render() {}, addLog() {} }, controller = new GameController(local.state, local.engine, ui);
    const remote = setup(), peer = new GameController(remote.state, remote.engine, ui);
    peer._applyPvpSnapshot(JSON.parse(JSON.stringify(controller._serializePvpState())));
    assert.equal(remote.a.monsterZone[0].destructionPreventedThisTurn, true);
    assert.equal(remote.a.monsterZone[0].effectNegated, true);
    controller.dispose(); peer.dispose();
});
