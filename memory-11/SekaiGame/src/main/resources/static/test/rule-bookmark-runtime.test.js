import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { GameState, Player, createCardInstance } from "../js/model.js";
import { GameEngine } from "../js/engine.js";
import { GameController } from "../js/controller.js";
import { AI_POSTER_CARDS } from "../js/ai-poster-cards.js";
import { getCardById } from "../js/catalog.js";
import { ruleBookmarkPreference } from "../js/rule-bookmark-runtime.js";
import { ruleBookmarkHtml } from "../js/rule-bookmark-view.js";

const card = (id, type = "monster") => createCardInstance({ id, name: id, type, attack: 1000, defense: 100, level: 3, effects: [] });
function setup() {
    const state = new GameState(); state.players = [new Player("A", []), new Player("B", [])]; state.turn = 2; state.phase = "main_1"; state.firstTurn = false;
    const engine = new GameEngine(state), [a, b] = state.players;
    a.ruleZone = { card: createCardInstance({ id: "bookmark", type: "rule", ruleKind: "draw_bookmark" }), activatedTurn: 2 };
    return { state, engine, a, b, zone: a.ruleZone };
}

test("双方四种偏好只抽一张，未选页置实际来源牌库底，最先符合者优先", () => {
    for (const seat of [0, 1]) for (const type of ["monster", "spell", "trap", "rule"]) {
        const { state, engine, zone } = setup(); state.currentPlayerIndex = seat; const player = state.currentPlayer;
        const first = card("first", type === "monster" ? "spell" : "monster"), chosen = card("chosen", type), tail = card("tail"); player.deck.push(first, chosen, tail);
        if (type !== "monster") assert.equal(engine.declareRuleBookmark(player, zone.card.instanceId, type).success, true);
        const result = player.drawCard(); assert.equal(result.card, chosen); assert.deepEqual(player.deck, [tail, first]); assert.deepEqual(player.hand, [chosen]); assert.equal(player.lp, 8000);
    }
    const { a } = setup(), first = card("first"), second = card("second"), tail = card("tail", "spell"); a.deck.push(first, second, tail);
    assert.equal(a.drawCard().card, first); assert.deepEqual(a.deck, [tail, second]);
});

test("无匹配取原第一张，仅一张正常抽，零张按原规则败北，连续效果不增加抽牌次数", () => {
    const { engine, a } = setup(), first = card("spell", "spell"), second = card("trap", "trap"), tail = card("tail", "rule"); a.deck.push(first, second, tail);
    assert.equal(a.drawCard().card, first); assert.deepEqual(a.deck, [tail, second]);
    let responses = 0; engine._resolveReactiveTraps = () => { responses++; return null; };
    engine._executeEffect(a, card("source", "spell"), { type: "drawCards", value: 2 });
    assert.equal(a.hand.length, 3); assert.equal(a.deck.length, 0); assert.equal(responses, 2); assert.equal(a.deckOut, false);
    assert.equal(a.drawCard().deckOut, true);
});

test("声明只在自己主要阶段，每方独立；非法、不变、重复与待处理选择不消耗机会", () => {
    const { state, engine, a, b, zone } = setup(), id = zone.card.instanceId;
    assert.equal(engine.declareRuleBookmark(a, id, "monster").success, false); assert.equal(engine.declareRuleBookmark(a, id, "__proto__").success, false);
    assert.equal(engine.declareRuleBookmark(b, id, "trap").success, false); state.pendingAction = {};
    assert.equal(engine.declareRuleBookmark(a, id, "trap").success, false); state.pendingAction = null; assert.equal(zone.bookmarkUses, undefined);
    assert.equal(engine.declareRuleBookmark(a, id, "spell").success, true); assert.equal(engine.declareRuleBookmark(a, id, "trap").success, false);
    state.currentPlayerIndex = 1; state.phase = "battle"; assert.equal(engine.declareRuleBookmark(b, id, "trap").success, false);
    state.phase = "main_2"; assert.equal(engine.declareRuleBookmark(b, id, "trap").success, true);
    assert.equal(ruleBookmarkPreference(state, a), "spell"); assert.equal(ruleBookmarkPreference(state, b), "trap");
    a.ruleZone = null; assert.equal(engine.declareRuleBookmark(b, id, "rule").success, false);
});

test("越界先定来源，空库续篇先补再筛，帷幕后勤只接收实际选中的一张", () => {
    for (const kind of ["foreign_draw", "second_volume", "backstage_supply"]) {
        const { state, engine, a, b, zone } = setup(); b.ruleZone = { card: { ruleKind: kind } };
        const first = card("first", "spell"), chosen = card("chosen"), tail = card("tail", "trap");
        const source = kind === "foreign_draw" ? b.deck : kind === "second_volume" ? a.graveyard : a.deck; source.push(first, chosen, tail);
        if (kind === "backstage_supply") assert.equal(engine.declareRuleBookmark(a, zone.card.instanceId, "spell").success, true);
        const result = engine.drawCard(a);
        if (kind === "backstage_supply") { assert.equal(result.card, first); assert.deepEqual(a.hand, []); assert.equal(a.spellTrapZone[0], first); assert.deepEqual(a.deck, [tail, chosen]); }
        else { assert.equal(result.card, chosen); assert.deepEqual((kind === "foreign_draw" ? b : a).deck, [tail, first]); assert.deepEqual(a.hand, [chosen]); }
        assert.equal(state.gameOver, false);
    }
});

test("检索与攻击下注不走抽牌筛选，不暗中置底其他卡", () => {
    const { state, engine, a, b } = setup(), first = card("first", "spell"), searched = createCardInstance(getCardById("water_009")), tail = card("tail", "trap");
    a.deck.push(first, searched, tail); engine._executeEffect(a, card("search", "spell"), { type: "searchWaterMonster", value: 4 });
    assert.deepEqual(a.deck, [first, tail]); assert.ok(a.hand.includes(searched));
    b.ruleZone = { card: { ruleKind: "battle_wager" } }; const attacker = card("attacker"); attacker.canAttack = true; a.monsterZone.push(attacker); state.phase = "battle";
    assert.equal(engine.attack(attacker, "player").success, true); assert.ok(a.hand.includes(first)); assert.deepEqual(a.deck, [tail]);
});

test("自然到期恢复原顶部抽取，保留已发生的置底，dispose清理新抽牌回调", () => {
    const { state, engine, a } = setup(), first = card("first", "spell"), second = card("second"), tail = card("tail", "trap"); a.deck.push(first, second, tail);
    assert.equal(a.drawCard().card, second); engine.endTurn(); engine.endTurn(); assert.equal(a.ruleZone, null);
    assert.equal(a.drawCard().card, tail); assert.equal(a.drawCard().card, first);
    const controller = new GameController(state, engine, { addLog() {}, render() {} }); controller.dispose(); assert.equal(a._onRuleDrawPick, undefined);
});

test("AI选择与玩家详情只读公开偏好及己方手场，不读取牌库，实际声明使用同一入口", () => {
    const { state, engine, a, zone } = setup(); a.monsterZone.push(card("one"), card("two"));
    const originalDeck = [card("private-first"), card("private-second")]; a.deck = new Proxy(originalDeck, { get(target, key) { if (key === "0" || key === "1") throw new Error("private deck read"); return Reflect.get(target, key); } });
    const controller = new GameController(state, engine, { addLog() {}, render() {} }), action = controller._chooseAiBookmarkAction(); assert.equal(action.preference, "spell"); assert.equal(zone.bookmarkPreferences, undefined);
    const html = ruleBookmarkHtml(controller.getRuleBookmarkView(0), 0); assert.ok(html.includes("data-bookmark-declare")); assert.ok(!html.includes("private-first"));
    assert.equal(controller._executeAiPlayAction(action, { visuals: false }).success, true); assert.equal(controller._chooseAiBookmarkAction(), null);
    a.deck = originalDeck; controller.dispose();
});

test("PvP换座保留各自偏好及使用次数，恢复后实际筛选正确；玩家重复确认不发送动作", () => {
    const local = setup(), remote = setup(), rule = AI_POSTER_CARDS.find(card => card.ruleKind === "draw_bookmark");
    local.a.ruleZone = { card: createCardInstance(rule), activatedTurn: 2 };
    const ui = { addLog() {}, render() {} }, controller = new GameController(local.state, local.engine, ui), peer = new GameController(remote.state, remote.engine, ui), sent = [];
    controller.mode = "local"; controller.refresh = () => {}; controller._pvpSend = action => sent.push(action);
    assert.equal(controller.declareRuleBookmark(0, "spell").success, true); assert.equal(controller.declareRuleBookmark(0, "trap").success, false); assert.equal(sent.length, 1);
    local.state.currentPlayerIndex = 1; assert.equal(local.engine.declareRuleBookmark(local.b, local.a.ruleZone.card.instanceId, "trap").success, true);
    local.b.deck = [createCardInstance(getCardById("water_009")), createCardInstance(getCardById("source_trap_050")), createCardInstance(getCardById("nc_sp_ss_001"))];
    peer._applyPvpSnapshot(JSON.parse(JSON.stringify(controller._serializePvpState())));
    const actor = remote.state.currentPlayer, zone = remote.state.players.find(player => player.ruleZone)?.ruleZone;
    assert.equal(ruleBookmarkPreference(remote.state, actor), "trap"); assert.equal(ruleBookmarkPreference(remote.state, remote.state.opponentPlayer), "spell");
    assert.equal(remote.engine.declareRuleBookmark(actor, zone.card.instanceId, "rule").success, false);
    assert.equal(actor.drawCard().card.id, "source_trap_050"); assert.deepEqual(actor.deck.map(card => card.id), ["nc_sp_ss_001", "water_009"]);
    controller.dispose(); peer.dispose();
});

test("服务器双方声明、实际抽取与置底一致，非法重复不改偏好，越界按实际牌库筛选", () => {
    const bookmark = AI_POSTER_CARDS.find(card => card.ruleKind === "draw_bookmark"), foreign = AI_POSTER_CARDS.find(card => card.ruleKind === "foreign_draw");
    const invoke = request => JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/backend-rule-resolver.mjs", import.meta.url))], { encoding: "utf8", input: JSON.stringify(request) }));
    for (const seat of [0, 1]) for (const borrowed of [false, true]) {
        const players = [{ ruleZone: { card: { id: bookmark.id, instanceId: "bookmark" } } }, {}];
        if (borrowed) players[1].ruleZone = { card: { id: foreign.id } };
        players[borrowed ? 1 - seat : seat].deck = [{ id: "water_009", instanceId: "first" }, { id: "source_trap_050", instanceId: "chosen" }, { id: "nc_sp_ss_001", instanceId: "tail" }];
        const request = { ruleId: bookmark.id, state: { turn: 2, phase: "main_1", currentPlayerIndex: seat, players }, action: { type: "declareRuleBookmark", ruleId: "bookmark", preference: "trap" } };
        const invalid = invoke({ ...request, action: { ...request.action, preference: "__proto__" } }); assert.equal(invalid.result.success, false);
        assert.equal(invalid.state.players[0].ruleZone.bookmarkUses[seat], undefined);
        const declared = invoke(request); assert.equal(declared.result.success, true, JSON.stringify(declared));
        const repeated = invoke({ ...request, state: declared.state, action: { ...request.action, preference: "rule" } }); assert.equal(repeated.result.success, false);
        assert.equal(repeated.state.players[0].ruleZone.bookmarkPreferences[seat], "trap");
        const drawn = invoke({ ...request, state: repeated.state, action: { type: "draw" } }); assert.equal(drawn.result.success, true);
        assert.equal(drawn.state.players[seat].hand[0].instanceId, "chosen"); assert.deepEqual(drawn.state.players[borrowed ? 1 - seat : seat].deck.map(card => card.instanceId), ["tail", "first"]);
        assert.equal(drawn.state.players[seat].lp, 8000); assert.equal(drawn.authoritativeSession, false);
    }
});
