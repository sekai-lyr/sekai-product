import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { GameState, Player, createCardInstance } from "../js/model.js";
import { GameEngine } from "../js/engine.js";
import { GameController } from "../js/controller.js";
import { AI_POSTER_CARDS } from "../js/ai-poster-cards.js";
import { getCardById } from "../js/catalog.js";
import { ruleHandBorrowHtml } from "../js/rule-hand-borrow-view.js";

const definition = kind => AI_POSTER_CARDS.find(card => card.enabled && card.ruleKind === kind);
const unit = id => createCardInstance({ id, name: id, type: "monster", level: 3, attack: 100, defense: 100, effects: [] });
const spell = (type = "healPlayer", cost = null) => createCardInstance({ id: "spell", name: "spell", type: "spell",
    effects: [{ trigger: "manual", type, value: 700, ...(cost ? { cost } : {}) }] });
function setup() {
    const state = new GameState(); state.players = [new Player("A", []), new Player("B", [])]; state.turn = 2; state.phase = "main_1"; state.firstTurn = false;
    const engine = new GameEngine(state), [a, b] = state.players;
    a.hand.push(createCardInstance(definition("hand_borrow"))); assert.equal(engine.activateRule(a, 0).success, true);
    return { state, engine, a, b, zone: a.ruleZone };
}

test("双方均能借演对方魔法，由本次发动者付费、获得效果和结算后原卡", () => {
    for (const seat of [0, 1]) {
        const { state, engine, zone } = setup(); state.currentPlayerIndex = seat;
        const actor = state.currentPlayer, original = state.opponentPlayer, card = spell("healPlayer", { type: "payLife", value: 500 });
        actor.lp = 5000; original.lp = 4000; original.hand.push(unit("before"), card, unit("after"));
        const before = JSON.stringify(state); assert.equal(engine.getRuleHandBorrowAvailability(actor, zone.card.instanceId, card.instanceId).canBorrow, true);
        assert.equal(JSON.stringify(state), before);
        const result = engine.borrowRuleHandSpell(actor, zone.card.instanceId, card.instanceId);
        assert.equal(result.success, true); assert.equal(actor.lp, 5200); assert.equal(original.lp, 4000);
        assert.deepEqual(original.hand.map(c => c.id), ["before", "after"]); assert.equal(actor.graveyard[0], card);
        assert.equal(zone.handBorrowUses[seat], 2); assert.equal(actor.normalSummonUsed, false);
        const response = spell("directDamage"); actor.hand.push(response); state.currentPlayerIndex = 1 - seat;
        assert.equal(engine.borrowRuleHandSpell(original, zone.card.instanceId, response.instanceId).success, true);
        assert.equal(zone.handBorrowUses[1 - seat], 2);
        assert.deepEqual(engine.checkStateIntegrity(), []);
    }
});

test("非法时机、无权限、角色/陷阱/规则卡和对方盖牌均不移牌或消费机会", () => {
    for (const mode of ["phase", "turn", "rule", "monster", "trap", "rule-card", "set", "finished"]) {
        const { state, engine, a, b, zone } = setup(); let card = spell();
        if (mode === "phase") state.phase = "battle";
        if (mode === "turn") state.currentPlayerIndex = 1;
        if (mode === "monster") card = unit("unit");
        if (mode === "trap") card.type = "trap";
        if (mode === "rule-card") card = createCardInstance(definition("silent"));
        if (mode === "set") { b.spellTrapZone.push(card); } else b.hand.push(card);
        if (mode === "finished") state.gameOver = true;
        const before = JSON.stringify(state);
        assert.equal(engine.borrowRuleHandSpell(a, mode === "rule" ? "missing" : zone.card.instanceId, card.instanceId).success, false);
        assert.equal(JSON.stringify(state), before);
    }
});

test("目标选择和取消保持源手牌原位置；失效登场代数不扣费也不扣次数", () => {
    const { engine, a, b, zone } = setup(), card = spell("destroyTarget", { type: "payLife", value: 500 }), target = unit("target");
    target.fieldGeneration = 2; b.monsterZone.push(target); b.hand.push(unit("before"), card, unit("after"));
    const before = JSON.stringify([a, b]);
    assert.equal(engine.borrowRuleHandSpell(a, zone.card.instanceId, card.instanceId).needsTarget, true);
    assert.equal(engine.borrowRuleHandSpell(a, zone.card.instanceId, card.instanceId, target.instanceId, 1).success, false);
    assert.equal(JSON.stringify([a, b]), before); assert.equal(zone.handBorrowUses, undefined);
    assert.equal(engine.borrowRuleHandSpell(a, zone.card.instanceId, card.instanceId, target.instanceId, 2).success, true);
    assert.equal(a.lp, 7500); assert.equal(b.monsterZone.length, 0);
});

test("费用不足不消费对方卡，弃牌费用不能用借来的发动卡自身支付", () => {
    const { engine, a, b, zone } = setup(), life = spell("healPlayer", { type: "payLife", value: 500 }); a.lp = 500; b.hand.push(life);
    assert.equal(engine.borrowRuleHandSpell(a, zone.card.instanceId, life.instanceId).success, false); assert.equal(b.hand[0], life); assert.equal(a.lp, 500);
    const discard = spell("healPlayer", { type: "discard", value: 1 }); b.hand.push(discard);
    assert.equal(engine.borrowRuleHandSpell(a, zone.card.instanceId, discard.instanceId).success, false); assert.equal(zone.handBorrowUses, undefined);
    const paid = unit("paid"); a.hand.push(paid);
    assert.equal(engine.borrowRuleHandSpell(a, zone.card.instanceId, discard.instanceId).success, true);
    assert.ok(a.graveyard.includes(paid)); assert.equal(b.hand[0], life);
});

test("借演按手牌发动收额外费用，与原费用一起预检，不能支付至0LP", () => {
    const { engine, a, b, zone } = setup(); b.ruleZone = { card: createCardInstance(definition("spell_toll")), activatedTurn: 1 };
    const card = spell("directDamage", { type: "payLife", value: 200 }); b.hand.push(card); a.lp = 500;
    assert.equal(engine.borrowRuleHandSpell(a, zone.card.instanceId, card.instanceId).success, false); assert.equal(a.lp, 500); assert.equal(b.lp, 8000);
    a.lp = 501; assert.equal(engine.borrowRuleHandSpell(a, zone.card.instanceId, card.instanceId).success, true);
    assert.equal(a.lp, 1); assert.equal(b.lp, 7300);
});

test("禁止魔法、禁止原实际效果、纸鸢满场和原卡禁令均不能通过借演绕过", () => {
    for (const mode of ["no_spells", "closed_grave", "paper_council", "card-ban"]) {
        const { engine, a, b, zone } = setup(), dead = unit("dead"), card = spell(mode === "closed_grave" ? "reviveToHand" : "healPlayer");
        a.graveyard.push(dead); b.hand.push(card);
        if (mode === "card-ban") card.cannotActivateThisTurn = true;
        else b.ruleZone = { card: createCardInstance(definition(mode)), activatedTurn: 1 };
        if (mode === "paper_council") a.monsterZone.push(...Array.from({ length: 5 }, (_, i) => unit(`${i}`)));
        const before = JSON.stringify([a, b]); assert.equal(engine.borrowRuleHandSpell(a, zone.card.instanceId, card.instanceId, dead.instanceId).success, false);
        assert.equal(JSON.stringify([a, b]), before); assert.equal(zone.handBorrowUses, undefined);
    }
});

test("同名预算属于使用者，原持有者的预算不阻止使用者，使用后不能再发动同名", () => {
    const { state, engine, a, b, zone } = setup(); a.lp = 5000; a.graveyard.push(unit("dead"));
    const card = createCardInstance(getCardById("nc_sp_ss_004")), ownCopy = createCardInstance(getCardById("nc_sp_ss_004"));
    b.hand.push(card); (b.themedUses ||= {})[`${card.id}:0`] = state.turn; a.hand.push(ownCopy);
    assert.equal(engine.borrowRuleHandSpell(a, zone.card.instanceId, card.instanceId).success, true);
    assert.equal(a.lp, 5000); assert.equal(b.lp, 8000); assert.equal(a.monsterZone[0].id, "dead");
    a.graveyard.push(unit("another-dead"));
    assert.equal(engine.activateSpell(a, 0).success, false); assert.equal(engine.borrowRuleHandSpell(a, zone.card.instanceId, card.instanceId).success, false);
});

test("借演场地魔法使用发动者的场地槽，正常替换旧场地和执行原效果", () => {
    const { engine, a, b, zone } = setup(), field = spell(); field.isFieldSpell = true; field.effects[0].trigger = "field";
    const old = spell(); a.fieldZone = old; a.lp = 5000; b.hand.push(field);
    assert.equal(engine.borrowRuleHandSpell(a, zone.card.instanceId, field.instanceId).success, true);
    assert.equal(a.fieldZone, field); assert.equal(a.lp, 5700); assert.ok(a.graveyard.includes(old)); assert.equal(b.fieldZone, null);
});

test("借演的暂存、封缄与纸鸢均归本次发动者，权限到期不撤销成功发动", () => {
    for (const kind of ["deferred_spell", "bottled_spell", "paper_council"]) {
        const { engine, a, b, zone } = setup(); b.ruleZone = { card: createCardInstance(definition(kind)), activatedTurn: 1 };
        const card = spell(); a.lp = 5000; b.hand.push(card);
        assert.equal(engine.borrowRuleHandSpell(a, zone.card.instanceId, card.instanceId).success, true); assert.equal(b.hand.length, 0);
        if (kind === "deferred_spell") { assert.equal(a.lp, 5000); assert.equal(b.ruleZone.suspendedSpells[0].ownerIndex, 0); engine.endTurn(); assert.equal(a.lp, 5700); }
        if (kind === "bottled_spell") { assert.equal(a.banished[0], card); engine.endTurn(); assert.equal(a.hand[0], card); }
        if (kind === "paper_council") { assert.equal(a.lp, 5000); assert.equal(a.monsterZone[0].id, "rule_paper_token"); }
    }
});

test("公开手牌面板提供合法魔法与目标，转义内容且不泄露盖放场上目标名字", () => {
    const { state, engine, a, b } = setup(), card = spell("destroyTarget"), hidden = unit("HIDDEN-FIELD-NAME");
    card.name = '<script>spell</script>'; hidden.faceDown = true; hidden.faceUp = false; b.monsterZone.push(hidden); b.hand.push(card, unit("PUBLIC-HAND-NAME"));
    const ui = { addLog() {}, render() {} }, controller = new GameController(state, engine, ui); controller.mode = "ai";
    const before = JSON.stringify(state), view = controller.getRuleHandBorrowView(0), html = ruleHandBorrowHtml(view, 0);
    assert.equal(JSON.stringify(state), before); assert.equal(view.choices.length, 1); assert.match(html, /PUBLIC-HAND-NAME/);
    assert.ok(!html.includes("<script>")); assert.match(html, /&lt;script&gt;/); assert.ok(!html.includes("HIDDEN-FIELD-NAME")); assert.match(html, /对方盖放卡/);
    state.currentPlayerIndex = 1; assert.equal(controller.getRuleHandBorrowView(0).choices.length, 0);
    engine.endTurn(); engine.endTurn(); assert.equal(controller.getRuleHandBorrowView(0), null); controller.dispose();
});

test("AI只在权限生效时借演公开魔法，选择只读并经过相同引擎入口", () => {
    const { state, engine, a, b } = setup(); state.currentPlayerIndex = 1; b.lp = 5000; b.graveyard.push(unit("dead"));
    const card = createCardInstance(getCardById("nc_sp_ss_004")); a.hand.push(card);
    const ui = { addLog() {}, render() {} }, controller = new GameController(state, engine, ui), before = JSON.stringify(state);
    const action = controller._chooseAiHandBorrowAction(); assert.equal(action.kind, "handBorrow"); assert.equal(JSON.stringify(state), before);
    assert.equal(controller._executeAiPlayAction(action, { visuals: false }).success, true); assert.equal(b.lp, 5000); assert.equal(a.hand.length, 0);
    assert.equal(controller._chooseAiHandBorrowAction(), null); controller.dispose(); assert.equal(controller._chooseAiHandBorrowAction(), null);
});

test("玩家确认借演只在成功时发送动作，失效目标和重复点击不发出新动作", () => {
    const { state, engine, a, b } = setup(), target = unit("target"), card = spell("destroyTarget", { type: "payLife", value: 500 });
    target.fieldGeneration = 2; b.monsterZone.push(target); b.hand.push(card);
    const ui = { addLog() {}, render() {} }, controller = new GameController(state, engine, ui), sent = [];
    controller.mode = "local"; controller._pvpSend = action => sent.push(action); controller.refresh = () => {};
    assert.equal(controller.borrowRuleHandSpell(0, card.instanceId, target.instanceId, 1).success, false); assert.equal(sent.length, 0); assert.equal(a.lp, 8000);
    assert.equal(controller.borrowRuleHandSpell(0, card.instanceId, target.instanceId, 2).success, true); assert.equal(sent.length, 1);
    assert.equal(sent[0].instanceId, card.instanceId); assert.equal(sent[0].targetGeneration, 2);
    assert.equal(controller.borrowRuleHandSpell(0, card.instanceId, target.instanceId, 2).success, false); assert.equal(sent.length, 1); controller.dispose();
});

test("PvP换座保存已用席位、源卡禁令和结算归属，不重复消费对方资源", () => {
    const local = setup(), remote = setup(), card = spell(); local.a.lp = 5000; local.b.hand.push(card);
    local.engine.borrowRuleHandSpell(local.a, local.zone.card.instanceId, card.instanceId);
    const forbidden = spell(); forbidden.cannotActivateThisTurn = true; local.b.hand.push(forbidden);
    const ui = { addLog() {}, render() {} }, controller = new GameController(local.state, local.engine, ui), peer = new GameController(remote.state, remote.engine, ui);
    peer._applyPvpSnapshot(JSON.parse(JSON.stringify(controller._serializePvpState())));
    assert.equal(remote.b.ruleZone.handBorrowUses[1], 2); assert.equal(remote.b.graveyard[0].instanceId, card.instanceId);
    assert.equal(remote.a.hand[0].cannotActivateThisTurn, true);
    assert.equal(remote.engine.borrowRuleHandSpell(remote.b, remote.b.ruleZone.card.instanceId, forbidden.instanceId).success, false);
    assert.deepEqual(remote.engine.checkStateIntegrity(), []); controller.dispose(); peer.dispose();
});

test("后端真实使用对方魔法，支付自己手牌附加费、恢复效果且重复请求不消费", () => {
    const rule = definition("hand_borrow"), toll = definition("spell_toll");
    const invoke = request => JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/backend-rule-resolver.mjs", import.meta.url))], { encoding: "utf8", input: JSON.stringify(request) }));
    const request = { ruleId: rule.id, state: { turn: 2, phase: "main_1", players: [
        { lp: 5000, ruleZone: { card: { id: rule.id, instanceId: "rule" } }, graveyard: [{ id: "water_009", instanceId: "dead" }] },
        { ruleZone: { card: { id: toll.id } }, hand: [{ id: "nc_sp_ss_004", instanceId: "foreign", effects: [{ type: "forgedDamage" }] }] },
    ] }, action: { type: "borrowHandSpell", ruleInstanceId: "rule", instanceId: "foreign" } };
    const cast = invoke(request); assert.equal(cast.result.success, true, JSON.stringify(cast)); assert.equal(cast.state.players[0].lp, 4700);
    assert.equal(cast.state.players[1].lp, 8000); assert.equal(cast.state.players[1].hand.length, 0); assert.equal(cast.state.players[0].monsterZone[0].instanceId, "dead");
    assert.equal(cast.state.players[0].graveyard[0].instanceId, "foreign");
    const repeated = invoke({ ...request, state: cast.state }); assert.equal(repeated.result.success, false); assert.equal(repeated.state.players[0].lp, 4700);
    const blocked = structuredClone(request); blocked.state.players[1].hand[0].cannotActivateThisTurn = true;
    const refused = invoke(blocked); assert.equal(refused.result.success, false); assert.equal(refused.state.players[1].hand[0].instanceId, "foreign"); assert.equal(refused.state.players[0].lp, 5000);
});

test("后端借演目标锁定登场代数，旧目标请求不支付不取走卡牌", () => {
    const rule = definition("hand_borrow");
    const invoke = request => JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/backend-rule-resolver.mjs", import.meta.url))], { encoding: "utf8", input: JSON.stringify(request) }));
    const request = { ruleId: rule.id, state: { turn: 2, phase: "main_1", players: [
        { ruleZone: { card: { id: rule.id, instanceId: "rule" } } },
        { hand: [{ id: "nc_sp_ss_001", instanceId: "foreign" }], monsterZone: [{ id: "water_007", instanceId: "target", fieldGeneration: 3 }] },
    ] }, action: { type: "borrowHandSpell", ruleInstanceId: "rule", instanceId: "foreign", targetId: "target", targetGeneration: 2 } };
    const stale = invoke(request); assert.equal(stale.result.success, false); assert.equal(stale.state.players[1].hand.length, 1);
    request.action.targetGeneration = 3; const cast = invoke(request); assert.equal(cast.result.success, true, JSON.stringify(cast));
    assert.equal(cast.state.players[1].monsterZone[0].themedState.statuses.venom, 1);
});
