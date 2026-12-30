import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { GameState, Player, createCardInstance } from "../js/model.js";
import { GameEngine } from "../js/engine.js";
import { GameController } from "../js/controller.js";
import { AI_POSTER_CARDS } from "../js/ai-poster-cards.js";
import { getCardById } from "../js/catalog.js";
import { ruleMarketAvailability } from "../js/rule-market-runtime.js";
import { ruleMarketHtml } from "../js/rule-market-view.js";
import { restoreRuleScripts } from "../js/rule-script-runtime.js";

const definition = kind => AI_POSTER_CARDS.find(card => card.enabled && card.ruleKind === kind);
const unit = (id, attack = 100) => createCardInstance({ id, name: id, type: "monster", level: 3, attack, defense: 100, effects: [] });
function setup({ decks = true } = {}) {
    const state = new GameState(); state.players = [new Player("A", []), new Player("B", [])]; state.turn = 2; state.phase = "main_1"; state.firstTurn = false;
    const engine = new GameEngine(state), [a, b] = state.players;
    if (decks) { a.deck.push(unit("a0"), unit("a1"), unit("a2")); b.deck.push(unit("b0"), unit("b1"), unit("b2")); }
    const card = createCardInstance(definition("public_market")); a.hand.push(card);
    assert.equal(engine.activateRule(a, 0).success, true);
    return { state, engine, a, b, zone: a.ruleZone };
}

test("发动后取双方牌库顶两张进入独立展柜，短牌库不败北、不触发抽牌或除外", () => {
    const { engine, a, b, zone } = setup();
    assert.deepEqual(zone.marketCards.map(entry => entry.card.id), ["a0", "a1", "b0", "b1"]);
    assert.deepEqual(zone.marketCards.map(entry => entry.ownerIndex), [0, 0, 1, 1]);
    assert.deepEqual(a.deck.map(c => c.id), ["a2"]); assert.deepEqual(b.deck.map(c => c.id), ["b2"]);
    assert.equal(a.banished.length + b.banished.length + a.hand.length + b.hand.length, 0);
    assert.deepEqual(engine.checkStateIntegrity(), []);
    const empty = setup({ decks: false }); empty.a.hand.push(unit("offer"));
    assert.equal(empty.zone.marketCards.length, 0); assert.equal(empty.a.deckOut || empty.b.deckOut, false);
    assert.equal(ruleMarketAvailability(empty.state, empty.a, empty.zone).canTrade, false);
});

test("双方各在自己的主要阶段交换一次，拿到对方展品不算发动、抽牌或通常召唤", () => {
    const { state, engine, a, b, zone } = setup();
    const offerA = unit("offerA"), offerB = unit("offerB"); a.hand.push(offerA); b.hand.push(offerB);
    const wanted = zone.marketCards[2].card;
    assert.equal(engine.tradeRuleMarket(a, zone.card.instanceId, offerA.instanceId, wanted.instanceId).success, true);
    assert.equal(a.hand[0], wanted); assert.equal(zone.marketCards[2].card, offerA); assert.equal(zone.marketCards[2].ownerIndex, 0);
    assert.equal(a.lp, 8000); assert.equal(a.normalSummonUsed, false); assert.equal(a.themedUses && Object.keys(a.themedUses).length || 0, 0);
    assert.equal(engine.tradeRuleMarket(a, zone.card.instanceId, wanted.instanceId, offerA.instanceId).success, false);
    state.currentPlayerIndex = 1;
    assert.equal(engine.tradeRuleMarket(b, zone.card.instanceId, offerB.instanceId, offerA.instanceId).success, true);
    assert.equal(b.hand[0], offerA); assert.deepEqual(zone.marketUses, { 0: 2, 1: 2 });
    assert.deepEqual(engine.checkStateIntegrity(), []);
});

test("不合法时机、过期区域、失效手牌或目标、重复点击全部不移牌也不消费机会", () => {
    for (const mode of ["phase", "opponent", "stale-offer", "stale-target", "wrong-rule", "finished"]) {
        const { state, engine, a, zone } = setup(); const offer = unit("offer"); a.hand.push(offer);
        let ruleId = zone.card.instanceId, offerId = offer.instanceId, wantedId = zone.marketCards[0].card.instanceId;
        if (mode === "phase") state.phase = "battle";
        if (mode === "opponent") state.currentPlayerIndex = 1;
        if (mode === "stale-offer") offerId = "missing";
        if (mode === "stale-target") wantedId = "missing";
        if (mode === "wrong-rule") ruleId = "missing";
        if (mode === "finished") state.gameOver = true;
        const before = JSON.stringify({ hand: a.hand, pool: zone.marketCards, uses: zone.marketUses });
        assert.equal(engine.tradeRuleMarket(a, ruleId, offerId, wantedId).success, false);
        assert.equal(JSON.stringify({ hand: a.hand, pool: zone.marketCards, uses: zone.marketUses }), before);
        assert.equal(a.lp, 8000);
    }
});

test("到期仅归还剩余展品，交换取得的牌保留在手；提交者和顺序明确，另一个规则独立到期", () => {
    const { state, engine, a, b, zone } = setup(); const offer = unit("offer"); a.hand.push(offer);
    const acquired = zone.marketCards[2].card; engine.tradeRuleMarket(a, zone.card.instanceId, offer.instanceId, acquired.instanceId);
    engine.endTurn(); assert.ok(a.ruleZone); state.phase = "main_1";
    b.hand.push(createCardInstance(definition("silent"))); assert.equal(engine.activateRule(b, b.hand.length - 1).success, true);
    engine.endTurn(); assert.equal(a.ruleZone, null); assert.ok(b.ruleZone);
    assert.equal(a.hand[0], acquired); assert.deepEqual(a.deck.map(c => c.id), ["a2", "a0", "a1", "offer"]);
    assert.deepEqual(b.deck.map(c => c.id), ["b2", "b1"]); assert.equal(zone.marketCards.length, 0);
    engine.endTurn(); assert.equal(b.ruleZone, null);
});

test("交换不是技能、魔法或墓地回收，三个禁止规则不误拦；借用剧本在展柜中仍可还原", () => {
    for (const kind of ["silent", "no_spells", "closed_grave"]) {
        const { state, engine, a, b, zone } = setup(); a.hand.push(unit("offer"));
        b.ruleZone = { card: createCardInstance(definition(kind)), activatedTurn: 2 };
        assert.equal(engine.tradeRuleMarket(a, zone.card.instanceId, a.hand[0].instanceId, zone.marketCards[0].card.instanceId).success, true);
    }
    const { state, b, zone } = setup(); const leased = zone.marketCards[0].card, lease = createCardInstance(definition("script_circuit"));
    b.ruleZone = { card: lease }; leased._ruleOriginalEffects = [{ type: "original" }]; leased.effects = [{ type: "borrowed" }]; leased.ruleEffectSourceId = "some-source"; leased.ruleEffectLeaseId = lease.instanceId;
    restoreRuleScripts(state, b.ruleZone); assert.deepEqual(leased.effects, [{ type: "original" }]); assert.equal(leased.ruleEffectSourceId, undefined);
});

test("UI公开展品并转义内容；AI回合不泄露其手牌，玩家确认交换走引擎且重复点击无效", () => {
    const { state, engine, a, b, zone } = setup(); const offer = unit('<script>alert("offer")</script>'); a.hand.push(offer);
    const ui = { addLog() {}, render() {} }, controller = new GameController(state, engine, ui); controller.mode = "ai";
    const view = controller.getRuleMarketView(0), html = ruleMarketHtml(view, 0);
    assert.equal(view.canTrade, true); assert.match(html, /data-market-trade="0"/); assert.ok(!html.includes("<script>")); assert.match(html, /&lt;script&gt;/);
    controller.refresh = () => {}; const wanted = zone.marketCards[0].card;
    assert.equal(controller.tradeRuleMarket(0, offer.instanceId, wanted.instanceId).success, true);
    assert.equal(controller.tradeRuleMarket(0, offer.instanceId, wanted.instanceId).success, false);
    state.currentPlayerIndex = 1; b.hand.push(unit("secret-ai-hand"));
    const hidden = controller.getRuleMarketView(0); assert.deepEqual(hidden.hand, []); assert.equal(hidden.canTrade, false);
    assert.ok(!ruleMarketHtml(hidden, 0).includes("secret-ai-hand")); controller.dispose();
});

test("AI只比较自己手牌与公开展品，经相同入口交换，选择不改变任何资源", () => {
    const { state, engine, a, b, zone } = setup(); a.hand.push(unit("weak", 0)); zone.marketCards[2].card.attack = 3000;
    const ui = { addLog() {}, render() {} }, controller = new GameController(state, engine, ui);
    const before = JSON.stringify(state), action = controller._chooseAiRuleMarketAction();
    assert.equal(action.kind, "ruleMarket"); assert.equal(action.wantedInstanceId, zone.marketCards[2].card.instanceId); assert.equal(JSON.stringify(state), before);
    assert.equal(controller._executeAiPlayAction(action, { visuals: false }).success, true);
    assert.equal(controller._chooseAiRuleMarketAction(), null); assert.equal(a.hand[0].attack, 3000);
    assert.equal(b.hand.length, 0); controller.dispose();
});

test("PvP换座保留展品完整卡牌、提交者和使用次数；到期/退出都归还而不复制", () => {
    const local = setup(), remote = setup(); const offer = createCardInstance(getCardById("water_007")); local.a.hand.push(offer);
    local.engine.tradeRuleMarket(local.a, local.zone.card.instanceId, offer.instanceId, local.zone.marketCards[2].card.instanceId);
    const ui = { addLog() {}, render() {} }, controller = new GameController(local.state, local.engine, ui), peer = new GameController(remote.state, remote.engine, ui);
    peer._applyPvpSnapshot(JSON.parse(JSON.stringify(controller._serializePvpState())));
    const zone = remote.b.ruleZone; assert.equal(zone.marketCards.length, 4); assert.equal(zone.marketCards[2].ownerIndex, 1);
    assert.equal(zone.marketCards[2].card.instanceId, offer.instanceId); assert.equal(zone.marketUses[1], 2);
    assert.deepEqual(remote.engine.checkStateIntegrity(), []);
    peer.dispose(); assert.equal(remote.b.ruleZone, null); assert.equal(remote.b.deck.filter(c => c.instanceId === offer.instanceId).length, 1);
    controller.dispose();
});

test("后端实际开柜、连续交换和到期归还；重放不再交换、伪造效果不进入卡牌", () => {
    const rule = definition("public_market");
    const invoke = request => JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/backend-rule-resolver.mjs", import.meta.url))], { encoding: "utf8", input: JSON.stringify(request) }));
    const opened = invoke({ ruleId: rule.id, state: { turn: 2, phase: "main_1", players: [
        { hand: [{ id: rule.id, instanceId: "rule" }, { id: "water_007", instanceId: "offer" }], deck: [{ id: "water_009", instanceId: "a-top" }] },
        { deck: [{ id: "source_monster_011", instanceId: "b-top" }] },
    ] }, action: { type: "activateRule", cardId: rule.id } });
    assert.equal(opened.result.success, true, JSON.stringify(opened)); assert.equal(opened.state.players[0].ruleZone.marketCards.length, 2);
    const action = { type: "tradeRuleMarket", ruleInstanceId: "rule", offeredInstanceId: "offer", wantedInstanceId: "b-top" };
    const traded = invoke({ ruleId: rule.id, state: opened.state, action }); assert.equal(traded.result.success, true, JSON.stringify(traded));
    assert.equal(traded.state.players[0].hand[0].instanceId, "b-top"); assert.equal(traded.state.players[0].lp, 8000);
    const replayed = invoke({ ruleId: rule.id, state: traded.state, action }); assert.equal(replayed.result.success, false);
    const endA = invoke({ ruleId: rule.id, state: traded.state, action: { type: "endTurn" } });
    const endB = invoke({ ruleId: rule.id, state: endA.state, action: { type: "endTurn" } });
    assert.equal(endB.state.players[0].ruleZone, null); assert.deepEqual(endB.state.players[0].deck.map(c => c.instanceId), ["a-top", "offer"]);
    assert.equal(endB.state.players[0].hand[0].instanceId, "b-top");
    const forged = structuredClone(opened.state); forged.players[0].ruleZone.marketCards[0].card.effects = [{ type: "hack" }];
    const safe = invoke({ ruleId: rule.id, state: forged, action: { type: "endTurn" } });
    assert.ok(!safe.state.players[0].ruleZone.marketCards[0].card.effects.some(e => e.type === "hack"));
    const invalid = structuredClone(opened.state); invalid.players[0].ruleZone.marketCards[0].ownerIndex = 9;
    assert.equal(invoke({ ruleId: rule.id, state: invalid, action }).success, false);
    const duplicate = structuredClone(opened.state); duplicate.players[0].hand.push(duplicate.players[0].ruleZone.marketCards[0].card);
    assert.equal(invoke({ ruleId: rule.id, state: duplicate, action }).success, false);
});
