import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { GameState, Player, createCardInstance } from "../js/model.js";
import { GameEngine } from "../js/engine.js";
import { GameController } from "../js/controller.js";
import { AI_POSTER_CARDS } from "../js/ai-poster-cards.js";

const definition = kind => AI_POSTER_CARDS.find(card => card.enabled && card.ruleKind === kind);
const unit = id => createCardInstance({ id, name: id, type: "monster", level: 3, attack: 1200, defense: 100, effects: [] });
const spell = (id, type = "spell") => createCardInstance({ id, name: id, type, effects: [{ type: "healPlayer", trigger: "manual", value: 100 }] });
function setup(kind) {
    const state = new GameState(); state.players = [new Player("A", []), new Player("B", [])];
    state.currentPlayerIndex = 0; state.turn = 2; state.phase = "main_1"; state.firstTurn = false;
    const engine = new GameEngine(state), [a, b] = state.players;
    a.hand.push(createCardInstance(definition(kind))); assert.equal(engine.activateRule(a, 0).success, true);
    return { state, engine, a, b };
}

test("悬置伤口分别记债，预览不记债，自己的结束阶段只偿还自己，规则到期不重复还款", () => {
    const { state, engine, a, b } = setup("damage_escrow");
    const attacker = unit("attacker"); attacker.canAttack = true; a.monsterZone.push(attacker); state.phase = "battle";
    assert.equal(engine.predictBattle(attacker, "player").damage, 0); assert.equal(a.ruleZone.damageDebts, undefined);
    assert.equal(engine.attack(attacker, "player").damage, 0); assert.equal(b.lp, 8000);
    engine.dealBattleDamage(a, 500); const ledger = a.ruleZone;
    assert.deepEqual(ledger.damageDebts, { 0: 500, 1: 1200 });
    engine.endTurn(); assert.equal(a.lp, 7500); assert.equal(b.lp, 8000);
    assert.deepEqual(ledger.damageDebts, { 0: 0, 1: 1200 });
    engine.endTurn(); assert.equal(b.lp, 6800); assert.equal(a.lp, 7500); assert.equal(a.ruleZone, null);
    engine.endTurn(); assert.equal(b.lp, 6800); assert.equal(a.lp, 7500);
});

test("对手回合结束时到期的债务必须结清，终幕余灯不能防偿付，费用与效果伤害立即扣除", () => {
    const { state, engine, a, b } = setup("damage_escrow");
    b.ruleZone = { card: createCardInstance(definition("last_stand")), activatedTurn: state.turn };
    a.lp = 500; state.currentPlayerIndex = 1;
    engine.dealBattleDamage(a, 1000); assert.equal(a.lp, 500);
    assert.equal(engine._checkCost(a, { type: "payLife", value: 200 }).ok, true); assert.equal(a.lp, 300);
    a.takeDamage(50); assert.equal(a.lp, 250);
    engine.endTurn(); assert.equal(a.lp, 0); assert.equal(a.ruleZone, null);
    assert.equal(state.gameOver, true); assert.equal(state.winner, 1);
    assert.equal(b.ruleZone.lastStandUsed, undefined);
});

test("纸上伤痕先改为牌库损耗，不再产生伤害债务或消耗保命次数", () => {
    const { state, engine, a, b } = setup("damage_escrow");
    b.ruleZone = { card: createCardInstance(definition("paper_wounds")), activatedTurn: state.turn };
    b.deck.push(unit("d0"), unit("d1"), unit("d2"));
    assert.equal(engine.dealBattleDamage(b, 1001), 0);
    assert.equal(b.lp, 8000); assert.equal(b.deck.length, 0); assert.equal(b.graveyard.length, 3);
    assert.equal(a.ruleZone.damageDebts, undefined); assert.equal(b.deckOut, false);
});

test("帷幕后勤对双方改道，后场满则进入手牌，场地魔法不自动进入场地槽", () => {
    const { engine, a, b } = setup("backstage_supply");
    a.spellTrapZone = Array.from({ length: 4 }, (_, i) => spell(`old-${i}`, "trap"));
    const next = spell("next"), overflow = spell("overflow", "trap"); a.deck.push(next, overflow);
    const result = engine.drawCard(a); assert.equal(result.destination, "spellTrapZone");
    assert.equal(a.spellTrapZone[4], next); assert.equal(next.faceDown, true); assert.equal(a.hand.length, 0);
    assert.equal(a.drawCard().card, overflow); assert.equal(a.hand[0], overflow); assert.equal(a.spellTrapZone.length, 5);
    const field = spell("field"); field.isFieldSpell = true; b.deck.push(field);
    assert.equal(b.drawCard().destination, "spellTrapZone"); assert.equal(b.fieldZone, null);
    assert.equal(b.spellTrapZone[0], field); assert.equal(b.hand.length, 0);
});

test("角色、规则和检索不改道；后勤盖放仍受素色舞台约束，翻开发动不支付手牌额外费", () => {
    const { state, engine, a, b } = setup("backstage_supply");
    const monster = unit("monster"), rule = createCardInstance(definition("silent")); a.deck.push(monster, rule);
    engine.drawCard(a); engine.drawCard(a); assert.deepEqual(a.hand, [monster, rule]); assert.equal(a.spellTrapZone.length, 0);
    b.ruleZone = { card: createCardInstance(definition("no_spells")), activatedTurn: state.turn };
    const source = spell("source"); a.deck.push(source); engine.drawCard(a);
    assert.equal(engine.activateSetSpell(a, source).success, false); assert.equal(a.lp, 8000);
    b.ruleZone.card = createCardInstance(definition("spell_toll"));
    assert.equal(engine.activateSetSpell(a, source).success, true); assert.equal(a.lp, 8100);
    assert.equal(a.graveyard[0], source);
});

test("后勤不允许盖放当回合发动陷阱，下一回合原有就绪逻辑恢复", () => {
    const { state, engine, a } = setup("backstage_supply");
    const trap = spell("trap", "trap"); a.deck.push(trap); engine.drawCard(a);
    assert.equal(trap.canActivate, false); assert.equal(trap.setTurn, state.turn);
    assert.equal(engine.activateSetTrap(a, trap).success, false);
    engine.startTurn({ skipDraw: true }); assert.equal(trap.canActivate, true);
    state.phase = "main_1";
    assert.equal(engine.activateSetTrap(a, trap).success, true);
});

test("记债和改道状态可序列化，PvP换座后债务仍由原受伤者偿还，重放快照不重复记账", () => {
    const local = setup("damage_escrow"); local.engine.dealBattleDamage(local.a, 300);
    const ui = { render() {}, addLog() {} }, controller = new GameController(local.state, local.engine, ui);
    const json = JSON.stringify(controller._serializePvpState()); assert.doesNotMatch(json, /_onRuleDrawn/);
    const remote = setup("damage_escrow"), peer = new GameController(remote.state, remote.engine, ui);
    peer._applyPvpSnapshot(JSON.parse(json)); peer._applyPvpSnapshot(JSON.parse(json));
    assert.equal(remote.b.ruleZone.damageDebts[1], 300);
    remote.engine.endTurn(); assert.equal(remote.b.lp, 7700); assert.equal(remote.a.lp, 8000);
    controller.dispose(); peer.dispose(); assert.equal(remote.b._onRuleDrawn, undefined);
});

test("服务器跨请求执行战斗记债和到期偿付，抽牌真实进入后场而非仅修改显示", () => {
    const invoke = payload => JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/backend-rule-resolver.mjs", import.meta.url))], { input: JSON.stringify(payload), encoding: "utf8" }));
    const debt = definition("damage_escrow");
    const first = invoke({ ruleId: debt.id, state: { turn: 2, phase: "battle", players: [
        { ruleZone: { card: { id: debt.id } }, monsterZone: [{ id: "water_007", instanceId: "attacker", currentAttack: 1200, canAttack: true }] }, {},
    ] }, action: { type: "attack", attackerId: "attacker", targetId: "player" } });
    assert.equal(first.success, true, JSON.stringify(first)); assert.equal(first.result.success, true);
    assert.equal(first.state.players[1].lp, 8000); assert.equal(first.state.players[0].ruleZone.damageDebts[1], 1200);
    const second = invoke({ ruleId: debt.id, state: first.state, action: { type: "endTurn" } });
    const third = invoke({ ruleId: debt.id, state: second.state, action: { type: "endTurn" } });
    assert.equal(third.state.players[1].lp, 6800); assert.equal(third.state.players[0].ruleZone, null);
    const supply = definition("backstage_supply");
    const routed = invoke({ ruleId: supply.id, state: { players: [{ ruleZone: { card: { id: supply.id } }, deck: ["nc_sp_ss_005"] }, {}] }, action: { type: "draw" } });
    assert.equal(routed.success, true, JSON.stringify(routed)); assert.equal(routed.result.destination, "spellTrapZone");
    assert.equal(routed.state.players[0].hand.length, 0); assert.equal(routed.state.players[0].spellTrapZone[0].id, "nc_sp_ss_005");
    assert.equal(routed.state.players[0].spellTrapZone[0].faceDown, true);
});
