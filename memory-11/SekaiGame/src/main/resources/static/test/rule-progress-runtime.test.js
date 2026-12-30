import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { GameState, Player, createCardInstance } from "../js/model.js";
import { GameEngine } from "../js/engine.js";
import { GameController } from "../js/controller.js";
import { AI_POSTER_CARDS } from "../js/ai-poster-cards.js";
import { ALL_CARDS } from "../js/catalog.js";

const definition = kind => AI_POSTER_CARDS.find(card => card.enabled && card.ruleKind === kind);
const unit = (id, attribute = "water", level = 3) => createCardInstance({ id, name: id, type: "monster", attribute, level, attack: 1000, defense: 1000, effects: [] });
function setup(kind) {
    const state = new GameState(); state.players = [new Player("A", []), new Player("B", [])];
    state.currentPlayerIndex = 0; state.turn = 2; state.phase = "main_1"; state.firstTurn = false;
    const engine = new GameEngine(state), [a, b] = state.players;
    a.hand.push(createCardInstance(definition(kind)));
    assert.equal(engine.activateRule(a, 0).success, true);
    return { state, engine, a, b };
}

test("六色终章仅记生效后的合法真实登场，重复属性、盖放、衍生物和伪事件不凑数", () => {
    const { engine, a } = setup("sixfold_finale");
    const notSummoned = unit("not-on-field"); engine._emitSpecialSummon(a, notSummoned);
    assert.equal(a.ruleZone.summonedAttributes, undefined);
    const token = unit("token", "fire"); token.isToken = true; a.monsterZone.push(token); engine._emitSpecialSummon(a, token);
    a.hand.push(unit("hidden", "wind")); engine.normalSummon(a, 0, "defense", true);
    assert.equal(a.ruleZone.summonedAttributes, undefined);
    for (const [i, attribute] of ["water", "water", "fire", "wind", "earth", "light", "dark"].entries()) {
        const source = unit(`source-${i}`, attribute);
        a.monsterZone = [source]; engine._emitSpecialSummon(a, source);
        if (i < 6) assert.equal(engine.checkSpecialVictory(a).success, false);
    }
    assert.equal(engine.checkGameOver(), true); assert.equal(engine.state.winner, 0);
    assert.match(engine.state.winReason, /六色终章/);
});

test("六色终章不回溯已有角色；双方单独记录，已败北者不能靠记录获胜", () => {
    const { state, engine, a, b } = setup("sixfold_finale");
    a.monsterZone.push(unit("prior", "fire")); assert.equal(engine.checkSpecialVictory(a).success, false);
    for (const attribute of ["fire", "water", "wind", "earth", "light", "dark"]) {
        const source = unit(attribute, attribute); b.monsterZone = [source]; engine._emitSpecialSummon(b, source);
    }
    assert.equal(engine.checkSpecialVictory(b).success, true); assert.equal(engine.checkSpecialVictory(a).success, false);
    b.lp = 0; assert.equal(engine.checkSpecialVictory(b).success, false);
    assert.equal(engine.checkGameOver(), true); assert.equal(state.winner, 0);
});

test("续篇装订对双方各一次，原顺序再装订后完成本次抽牌，不重复触发和不撤销败北", () => {
    const { engine, a, b } = setup("second_volume");
    for (const player of [a, b]) {
        const old = unit("old"), newer = unit("new"); player.graveyard.push(old, newer);
        assert.equal(player.drawCard().card, old); assert.equal(player.deck[0], newer);
        assert.equal(player.graveyard.length, 0); assert.equal(player.deckOut, false);
        assert.equal(engine.drawCard(player).card, newer);
        player.graveyard.push(unit("no-second-rebind"));
        assert.equal(engine.drawCard(player).deckOut, true);
        assert.equal(player.graveyard.length, 1);
    }
    const fresh = setup("second_volume"); fresh.a.deckOut = true; fresh.a.graveyard.push(unit("too-late"));
    assert.equal(fresh.engine.drawCard(fresh.a).deckOut, true); assert.equal(fresh.a.graveyard.length, 1);
});

test("续篇墓地为空时不消耗机会，直接角色效果抽牌也不能绕过；闭幕之后允许回牌库", () => {
    const { state, engine, a, b } = setup("second_volume");
    b.ruleZone = { card: createCardInstance(definition("closed_grave")), activatedTurn: state.turn };
    const source = unit("source", "fire"); a.monsterZone.push(source); a.graveyard.push(unit("rebound"));
    // gamble action uses the model draw entry directly, unlike the ordinary drawCards handler.
    engine.rng = () => 0;
    engine._executeEffect(a, source, { type: "themedAction", action: "gamble", trigger: "manual", params: { draw: 1, heal: 0 } });
    assert.equal(a.hand[0]?.id, "rebound"); assert.equal(a.deckOut, false);
    assert.equal(a.ruleZone.reboundUsed[0], true);
    engine.drawCard(b); assert.equal(a.ruleZone.reboundUsed[1], undefined);
});

test("遗赠在原有破坏效果后从牌库找同属性后继，不是墓地回手；没有合格卡不消耗其他资源", () => {
    const { state, engine, a, b } = setup("legacy_score");
    b.ruleZone = { card: createCardInstance(definition("closed_grave")), activatedTurn: state.turn };
    const lost = unit("lost", "water"); a.monsterZone.push(lost);
    const wrong = unit("wrong", "fire"), high = unit("high", "water", 7), heir = unit("heir", "water");
    a.deck.push(wrong, high, heir); const before = a.lp;
    assert.equal(engine.destroyFieldMonster(a, lost), true);
    assert.equal(a.hand[0], heir); assert.equal(a.graveyard[0], lost);
    assert.deepEqual(a.deck, [wrong, high]); assert.equal(a.lp, before);
    const none = unit("none", "dark"); b.monsterZone.push(none);
    engine.destroyFieldMonster(b, none); assert.equal(b.hand.length, 0); assert.equal(b.lp, 8000);
});

test("归途断章与遗赠并存时因未入墓地不检索，原破坏效果把卡移走也不重复遗赠", () => {
    const { state, engine, a, b } = setup("legacy_score");
    b.ruleZone = { card: createCardInstance(definition("grave_exile")), activatedTurn: state.turn };
    const lost = unit("lost"); a.monsterZone.push(lost); a.deck.push(unit("heir"));
    engine.destroyFieldMonster(a, lost); assert.equal(a.banished[0], lost); assert.equal(a.hand.length, 0);
    b.ruleZone = null; const other = unit("other"); a.monsterZone.push(other);
    engine.eventBus.on("onDestroyed", () => { a.deck.push(...a.graveyard.splice(0)); });
    engine.destroyFieldMonster(a, other); assert.equal(a.hand.length, 0);
});

test("装订次数与六色记录跨PvP换座保持归属，JSON不包含引擎回调闭包", () => {
    const local = setup("second_volume"); local.a.graveyard.push(unit("returned")); local.a.drawCard();
    local.b.ruleZone = { card: createCardInstance(definition("sixfold_finale")), activatedTurn: local.state.turn };
    const source = unit("source", "dark"); local.b.monsterZone.push(source); local.engine._emitSpecialSummon(local.b, source);
    const ui = { render() {}, addLog() {} }, controller = new GameController(local.state, local.engine, ui);
    const json = JSON.stringify(controller._serializePvpState()); assert.doesNotMatch(json, /_onRuleEmptyDeck/);
    const remote = setup("second_volume"), peer = new GameController(remote.state, remote.engine, ui);
    peer._applyPvpSnapshot(JSON.parse(json));
    assert.equal(remote.b.ruleZone.reboundUsed[1], true);
    assert.deepEqual(remote.a.ruleZone.summonedAttributes[0], ["dark"]);
    remote.b.deck = []; remote.b.graveyard.push(unit("still-used"));
    assert.equal(remote.b.drawCard().deckOut, true); assert.equal(remote.b.graveyard.length, 1);
    controller.dispose(); peer.dispose();
});

test("服务器实际执行再装订与六属性胜利，不仅返回规则文案", () => {
    const invoke = payload => JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/backend-rule-resolver.mjs", import.meta.url))], { input: JSON.stringify(payload), encoding: "utf8" }));
    const book = definition("second_volume");
    const rebound = invoke({ ruleId: book.id, state: { players: [{ ruleZone: { card: { id: book.id } }, graveyard: ["water_007"] }, {}] }, action: { type: "draw" } });
    assert.equal(rebound.success, true, JSON.stringify(rebound)); assert.equal(rebound.state.players[0].hand[0].id, "water_007");
    assert.equal(rebound.state.players[0].ruleZone.reboundUsed[0], true);
    const finale = definition("sixfold_finale");
    const sixth = ALL_CARDS.find(card => card.type === "monster" && card.level <= 4 && card.enabled !== false);
    assert.ok(sixth);
    const priorAttributes = ["fire", "water", "wind", "earth", "light", "dark"].filter(attribute => attribute !== sixth.attribute);
    const victory = invoke({ ruleId: finale.id, state: { phase: "main_1", players: [{ ruleZone: { card: { id: finale.id }, summonedAttributes: { 0: priorAttributes } }, hand: [{ id: sixth.id, instanceId: "sixth" }] }, {}] }, action: { type: "summon", instanceId: "sixth" } });
    assert.equal(victory.success, true, JSON.stringify(victory)); assert.equal(victory.result.success, true);
    assert.equal(victory.state.gameOver, true); assert.equal(victory.state.winner, 0);
    assert.match(victory.state.winReason, /六色终章/);
    const legacy = definition("legacy_score");
    const inherited = invoke({ ruleId: legacy.id, state: { turn: 2, phase: "battle", players: [
        { monsterZone: [{ id: "water_007", instanceId: "sword", canAttack: true, currentAttack: 3000 }] },
        { ruleZone: { card: { id: legacy.id } }, monsterZone: [{ id: "water_007", instanceId: "victim", currentAttack: 100 }], deck: ["water_009"] },
    ] }, action: { type: "attack", attackerId: "sword", targetId: "victim" } });
    assert.equal(inherited.success, true, JSON.stringify(inherited));
    assert.equal(inherited.state.players[1].hand[0].id, "water_009");
    assert.equal(inherited.state.players[1].graveyard[0].instanceId, "victim");
});
