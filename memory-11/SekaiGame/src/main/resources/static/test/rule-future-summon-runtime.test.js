import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { GameState, Player, createCardInstance } from "../js/model.js";
import { GameEngine } from "../js/engine.js";
import { GameController } from "../js/controller.js";
import { GameUI } from "../js/ui.js";
import { AI_POSTER_CARDS } from "../js/ai-poster-cards.js";
import { getCardById } from "../js/catalog.js";
import { ruleFutureSummonAvailability } from "../js/rule-future-summon-runtime.js";
import { ruleFutureDebtHtml } from "../js/rule-future-summon-view.js";

const unit = (id, level = 3) => createCardInstance({ id, name: id, type: "monster", level, attack: 2000, defense: 1000, effects: [] });
function setup(seat = 0) {
    const state = new GameState(); state.players = [new Player("A", []), new Player("B", [])]; state.turn = 2; state.phase = "main_1"; state.firstTurn = false; state.currentPlayerIndex = seat;
    const engine = new GameEngine(state), [a, b] = state.players;
    a.ruleZone = { card: createCardInstance({ id: "future", type: "rule", ruleKind: "future_summon" }), activatedTurn: 2 };
    return { state, engine, a, b, actor: state.currentPlayer, opponent: state.opponentPlayer };
}

test("双方预支高星通常召唤和盖放仍占原机会，打开取消不记债，成功重复不再收费", () => {
    for (const seat of [0, 1]) for (const level of [5, 7]) for (const faceDown of [false, true]) {
        const { state, engine, actor } = setup(seat), source = unit("high", level); actor.hand.push(source);
        const begin = faceDown ? engine.setCard(actor, 0) : engine.normalSummon(actor, 0); assert.equal(begin.needsTribute, true); assert.equal(actor.ruleFutureDrawDebt, 0);
        engine.cancelTribute(); assert.equal(actor.ruleFutureDrawDebt, 0); assert.equal(state.phase, "main_1");
        assert.equal((faceDown ? engine.setCard(actor, 0) : engine.normalSummon(actor, 0)).needsTribute, true);
        const result = engine.futureRuleSummon(actor, source.instanceId); assert.equal(result.success, true); assert.equal(actor.normalSummonUsed, true);
        assert.equal(actor.ruleFutureDrawDebt, level === 5 ? 1 : 2); assert.equal(source.faceUp, !faceDown); assert.equal(source.position, faceDown ? "defense" : "attack"); assert.equal(state.pendingTribute, null);
        assert.equal(engine.futureRuleSummon(actor, source.instanceId).success, false); assert.equal(actor.ruleFutureDrawDebt, level === 5 ? 1 : 2); assert.equal(actor.lp, 8000);
    }
});

test("原祭品仍可正常支付，不记抽牌债；角色区满、机会耗尽、失效目标和无规则不收费", () => {
    const normal = setup(), first = unit("tribute"), high = unit("high", 5); normal.actor.monsterZone.push(first); normal.actor.hand.push(high);
    assert.equal(normal.engine.normalSummon(normal.actor, 0).needsTribute, true); normal.engine.selectTribute(first); assert.equal(normal.engine.confirmTribute().success, true);
    assert.equal(normal.actor.ruleFutureDrawDebt, 0); assert.ok(normal.actor.graveyard.includes(first));
    const alternative = setup(), retained = unit("retained"), chosen = unit("chosen", 5); alternative.actor.monsterZone.push(retained); alternative.actor.hand.push(chosen);
    alternative.engine.normalSummon(alternative.actor, 0); alternative.engine.selectTribute(retained); alternative.engine.futureRuleSummon(alternative.actor, chosen.instanceId);
    assert.ok(alternative.actor.monsterZone.includes(retained)); assert.equal(alternative.actor.graveyard.length, 0); assert.equal(alternative.actor.ruleFutureDrawDebt, 1);
    for (const mode of ["full", "used", "low", "missing", "expired", "battle", "pending"]) {
        const { state, engine, a, actor } = setup(), source = unit("source", mode === "low" ? 3 : 7); actor.hand.push(source);
        if (mode === "full") for (let i = 0; i < 5; i++) actor.monsterZone.push(unit(`body${i}`));
        if (mode === "used") actor.normalSummonUsed = true;
        if (mode === "missing") actor.hand = [];
        if (mode === "expired") a.ruleZone = null;
        if (mode === "battle") state.phase = "battle";
        if (mode === "pending") state.pendingAction = {};
        assert.equal(engine.futureRuleSummon(actor, source.instanceId).success, false, mode); assert.equal(actor.ruleFutureDrawDebt, 0); assert.equal(actor.lp, 8000);
    }
});

test("未来抽牌尝试逐次偿还，不触碰牌库或触发抽牌响应；债清后才会正常空库败北", () => {
    const { engine, actor, opponent } = setup(), high = unit("high", 7); actor.hand.push(high); assert.equal(engine.futureRuleSummon(actor, high.instanceId).success, true);
    let responses = 0, skipped = 0; engine._resolveReactiveTraps = () => { responses++; return null; }; engine.eventBus.on("onRuleDrawSkipped", () => skipped++);
    assert.equal(engine.drawCard(actor).skipped, true); assert.equal(actor.deckOut, false); assert.equal(actor.ruleFutureDrawDebt, 1);
    actor.deck.push(unit("next")); engine._executeEffect(actor, high, { type: "drawCards", value: 2 });
    assert.equal(actor.ruleFutureDrawDebt, 0); assert.equal(actor.hand.length, 1); assert.equal(actor.deck.length, 0); assert.equal(skipped, 2); assert.equal(responses, 1); assert.equal(opponent.ruleFutureDrawDebt, 0);
    assert.equal(actor.drawCard().deckOut, true);
});

test("偿还先于越界来源、续篇补库、书签筛选和后勤盖放，检索不还债", () => {
    for (const kind of ["foreign_draw", "second_volume", "draw_bookmark", "backstage_supply"]) {
        const { state, engine, actor, opponent, b } = setup(); b.ruleZone = { card: { ruleKind: kind } }; actor.ruleFutureDrawDebt = 1;
        const first = createCardInstance(getCardById("nc_sp_ss_001")), second = unit("second"), source = kind === "foreign_draw" ? opponent.deck : kind === "second_volume" ? actor.graveyard : actor.deck;
        source.push(first, second); const before = [...source]; const result = actor.drawCard(); assert.equal(result.skipped, true); assert.deepEqual(source, before); assert.equal(actor.deckOut, false); assert.equal(actor.spellTrapZone.length, 0);
        assert.equal(actor.ruleFutureDrawDebt, 0); assert.equal(state.gameOver, false);
    }
    const { engine, actor } = setup(), searched = createCardInstance(getCardById("water_009")); actor.ruleFutureDrawDebt = 2; actor.deck.push(searched);
    engine._executeEffect(actor, unit("search"), { type: "searchWaterMonster", value: 4 }); assert.ok(actor.hand.includes(searched)); assert.equal(actor.ruleFutureDrawDebt, 2);
    const wheel = setup(), held = unit("held"), top = unit("top"); wheel.b.ruleZone = { card: { ruleKind: "hand_wheel" } }; wheel.actor.hand.push(held); wheel.actor.deck.push(top); wheel.actor.ruleFutureDrawDebt = 1;
    assert.equal(wheel.engine.startTurn().skipped, true); assert.deepEqual(wheel.actor.hand, [held]); assert.deepEqual(wheel.actor.deck, [top]);
});

test("通常登场效果可以立即偿还，额外通常机会仍需支付债务，规则到期后已欠费用保留", () => {
    const { state, engine, actor } = setup();
    const source = createCardInstance({ id: "draw-on-entry", type: "monster", level: 7, attack: 2000, defense: 1000, effects: [{ type: "drawCards", trigger: "onSummon", value: 1 }] }); actor.hand.push(source); actor.deck.push(unit("untouched"));
    assert.equal(engine.futureRuleSummon(actor, source.instanceId).success, true); assert.equal(actor.ruleFutureDrawDebt, 1); assert.equal(actor.deck.length, 1);
    actor.additionalNormalSummon = 1; const next = unit("next", 5); actor.hand.push(next); assert.equal(engine.futureRuleSummon(actor, next.instanceId).success, true);
    assert.equal(actor.additionalNormalSummon, 0); assert.equal(actor.ruleFutureDrawDebt, 2);
    engine.endTurn(); engine.endTurn(); assert.equal(state.players[0].ruleZone, null); assert.equal(actor.ruleFutureDrawDebt, 2);
    assert.equal(engine.startTurn().skipped, true); assert.equal(actor.ruleFutureDrawDebt, 1); assert.equal(actor.drawCard().skipped, true); assert.equal(actor.drawCard().card.name, "untouched");
    const automatic = setup(), real = createCardInstance(getCardById("picture_ssr7_044")); automatic.actor.hand.push(real);
    assert.equal(automatic.engine.futureRuleSummon(automatic.actor, real.instanceId).success, true);
    assert.equal(automatic.actor.ruleFutureDrawDebt, automatic.engine.getTributeNeeded(real.level) - real.effects[0].params.draw);
    assert.equal(automatic.actor.deckOut, false); assert.equal(automatic.actor.deck.length, 0);
});

test("AI无祭品时通过同一入口预支，详情持续显示债务并在销毁对局时清理", () => {
    const { state, engine, actor } = setup(), high = createCardInstance(getCardById("picture_ssr7_034")); actor.hand.push(high);
    const controller = new GameController(state, engine, { addLog() {}, render() {} }), before = JSON.stringify(state), action = controller._chooseAiPlayAction();
    assert.equal(action.future, true); assert.equal(JSON.stringify(state), before); assert.equal(controller._executeAiPlayAction(action, { visuals: false }).success, true);
    assert.equal(actor.ruleFutureDrawDebt, engine.getTributeNeeded(high.level)); actor.name = "<img src=x>"; assert.ok(ruleFutureDebtHtml(state.players).includes("&lt;img"));
    controller.dispose(); assert.equal(actor.ruleFutureDrawDebt, 0); assert.equal(actor._onRuleDrawSkipped, undefined);
});

test("祭品界面的预支按钮走真实引擎，不消费已选祭品，取消与重复按钮不会额外记债", () => {
    const { state, engine, actor } = setup(), high = unit("high", 5); actor.hand.push(high); engine.normalSummon(actor, 0);
    const nodes = Object.fromEntries(["tribute-title", "tribute-grid", "tribute-confirm", "tribute-cancel", "tribute-future"].map(id => [id, { style: {}, appendChild() {} }]));
    const original = globalThis.document; globalThis.document = { getElementById: id => nodes[id] };
    try {
        const ui = Object.create(GameUI.prototype); ui.tributeOverlay = { classList: { add() {} } };
        ui._showTributeSelect(state, { getFutureSummonAvailability: () => ruleFutureSummonAvailability(engine, actor, high), onFutureSummon: () => engine.futureRuleSummon(actor, high.instanceId) });
        assert.equal(nodes["tribute-future"].hidden, false); assert.ok(nodes["tribute-future"].textContent.includes("1次抽牌"));
        nodes["tribute-future"].onclick(); assert.equal(actor.ruleFutureDrawDebt, 1); nodes["tribute-future"].onclick(); assert.equal(actor.ruleFutureDrawDebt, 1);
    } finally { globalThis.document = original; }
});

test("玩家实际预支确认发送普通召唤状态而非献祭演出，PvP和到期后债务仍独立偿还", () => {
    const local = setup(), remote = setup(), rule = AI_POSTER_CARDS.find(card => card.ruleKind === "future_summon"); local.a.ruleZone = { card: createCardInstance(rule), activatedTurn: 2 };
    const high = createCardInstance(getCardById("picture_ssr7_034")), next = createCardInstance(getCardById("water_009")); local.actor.hand.push(high); local.actor.deck.push(next);
    const ui = { addLog() {}, render() {} }, controller = new GameController(local.state, local.engine, ui), peer = new GameController(remote.state, remote.engine, ui), sent = [];
    controller.mode = "local"; controller.refresh = () => {}; controller._pvpSendWithCard = (...args) => sent.push(args); controller._frame = () => {};
    assert.equal(local.engine.setCard(local.actor, 0).needsTribute, true); controller.confirmTribute({ future: true });
    assert.equal(local.actor.ruleFutureDrawDebt, 2); assert.equal(sent.length, 1); assert.equal(sent[0][3].tributeSummon, false); assert.equal(sent[0][3].futureSummon, true);
    controller.confirmTribute({ future: true }); assert.equal(sent.length, 1);
    local.engine.endTurn(); local.engine.endTurn(); assert.equal(local.a.ruleZone, null);
    peer._applyPvpSnapshot(JSON.parse(JSON.stringify(controller._serializePvpState())));
    const actor = remote.state.currentPlayer; assert.equal(actor.ruleFutureDrawDebt, 2); assert.equal(actor.monsterZone[0].faceUp, false);
    assert.equal(actor.drawCard().skipped, true); assert.equal(actor.drawCard().skipped, true); assert.equal(actor.drawCard().card.instanceId, next.instanceId); assert.equal(actor.deckOut, false);
    controller.dispose(); peer.dispose();
});

test("服务器可跨祭品选择请求确认预支，重复无新增费用，到期仍偿还；原生登场抽牌可即时还债", () => {
    const rule = AI_POSTER_CARDS.find(card => card.ruleKind === "future_summon");
    const invoke = request => JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/backend-rule-resolver.mjs", import.meta.url))], { encoding: "utf8", input: JSON.stringify(request) }));
    for (const seat of [0, 1]) for (const faceDown of [false, true]) {
        const players = [{ ruleZone: { card: { id: rule.id } } }, {}]; players[seat].hand = [{ id: "picture_ssr7_034", instanceId: "high" }]; players[seat].deck = [{ id: "water_009", instanceId: "next" }];
        const request = { ruleId: rule.id, state: { turn: 2, phase: "main_1", currentPlayerIndex: seat, players }, action: { type: "summon", instanceId: "high", faceDown } };
        const selected = invoke(request); assert.equal(selected.result.needsTribute, true); assert.equal(selected.state.players[seat].ruleFutureDrawDebt, 0);
        const action = { type: "futureSummon", instanceId: "high" }, paid = invoke({ ...request, state: selected.state, action }); assert.equal(paid.result.success, true, JSON.stringify(paid));
        assert.equal(paid.state.players[seat].ruleFutureDrawDebt, 2); assert.equal(paid.state.players[seat].normalSummonUsed, true); assert.equal(paid.state.players[seat].monsterZone[0].faceUp, !faceDown);
        const repeated = invoke({ ...request, state: paid.state, action }); assert.equal(repeated.result.success, false); assert.equal(repeated.state.players[seat].ruleFutureDrawDebt, 2);
        const endA = invoke({ ...request, state: paid.state, action: { type: "endTurn" } }), endB = invoke({ ...request, state: endA.state, action: { type: "endTurn" } }); assert.equal(endB.state.players[0].ruleZone, null); assert.equal(endB.state.players[seat].ruleFutureDrawDebt, 2);
        const first = invoke({ ...request, state: endB.state, action: { type: "draw" } }); assert.equal(first.result.skipped, true);
        const second = invoke({ ...request, state: first.state, action: { type: "draw" } }); assert.equal(second.result.skipped, true);
        const third = invoke({ ...request, state: second.state, action: { type: "draw" } }); assert.equal(third.result.card.instanceId, "next"); assert.equal(third.state.players[seat].deckOut, false);
    }
    const automatic = invoke({ ruleId: rule.id, state: { phase: "main_1", players: [{ ruleZone: { card: { id: rule.id } }, hand: [{ id: "picture_ssr7_044", instanceId: "emotional" }] }, {}] }, action: { type: "futureSummon", instanceId: "emotional" } });
    assert.equal(automatic.result.success, true); assert.equal(automatic.state.players[0].ruleFutureDrawDebt, 0); assert.equal(automatic.state.players[0].deckOut, false);
});
