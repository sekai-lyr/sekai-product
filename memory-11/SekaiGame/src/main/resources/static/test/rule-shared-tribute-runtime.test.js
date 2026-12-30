import test from "node:test";
import assert from "node:assert/strict";
import { GameState, Player, createCardInstance } from "../js/model.js";
import { GameEngine } from "../js/engine.js";
import { chooseRuleTributes } from "../js/rule-shared-tribute-runtime.js";
import { GameController } from "../js/controller.js";
import { GameUI } from "../js/ui.js";
import { getCardById } from "../js/catalog.js";
import { AI_POSTER_CARDS } from "../js/ai-poster-cards.js";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const unit = (id, level = 3) => {
    const card = createCardInstance({ id, name: id, type: "monster", level, attack: 1800, defense: 1200, effects: [] });
    card.faceUp = true; card.fieldGeneration = 1; return card;
};
function setup(seat = 0) {
    const state = new GameState(); state.players = [new Player("A", []), new Player("B", [])];
    state.turn = 2; state.phase = "main_1"; state.firstTurn = false; state.currentPlayerIndex = seat;
    const engine = new GameEngine(state), actor = state.currentPlayer, opponent = state.opponentPlayer;
    state.players[0].ruleZone = { card: { id: "shared", type: "rule", ruleKind: "shared_tribute" }, activatedTurn: 2 };
    return { state, engine, actor, opponent };
}

test("双方通常召唤和盖放可混用己方及对方表侧祭品，各自进入原控制方墓地且仍占原机会", () => {
    for (const seat of [0, 1]) for (const faceDown of [false, true]) {
        const { engine, actor, opponent } = setup(seat), high = unit("high", 7), own = unit("own"), enemy = unit("enemy");
        actor.hand.push(high); actor.monsterZone.push(own); opponent.monsterZone.push(enemy);
        assert.equal((faceDown ? engine.setCard(actor, 0) : engine.normalSummon(actor, 0)).needsTribute, true);
        assert.equal(engine.selectTribute(enemy).success, true); assert.equal(engine.selectTribute(own).success, true);
        assert.equal(engine.confirmTribute().success, true); assert.ok(actor.graveyard.includes(own)); assert.ok(opponent.graveyard.includes(enemy));
        assert.deepEqual(actor.monsterZone, [high]); assert.equal(opponent.monsterZone.length, 0); assert.equal(high.faceUp, !faceDown);
        assert.equal(high.position, faceDown ? "defense" : "attack"); assert.equal(actor.normalSummonUsed, true);
        assert.equal(engine.confirmTribute().success, false); assert.equal(actor.lp, 8000);
    }
});

test("里侧、诅咒及禁止素材不能作对方祭品；不可取对象与不可破坏不阻止献祭", () => {
    const { engine, actor, opponent } = setup(), hidden = unit("hidden"), cursed = unit("cursed"), blocked = unit("blocked"), valid = unit("valid");
    hidden.faceUp = false; cursed.themedState = { statuses: { curse: 1 } }; blocked.cannotUseAsMaterial = true;
    valid.cannotBeTargeted = true; valid.cannotBeDestroyedByEffect = true; valid.cannotBeDestroyedByBattle = true;
    opponent.monsterZone.push(hidden, cursed, blocked, valid); actor.hand.push(unit("high", 5));
    assert.deepEqual(engine.getTributeCandidates(actor), [valid]); assert.equal(engine.normalSummon(actor, 0).needsTribute, true);
    for (const card of [hidden, cursed, blocked]) assert.equal(engine.selectTribute(card).success, false);
    assert.equal(engine.selectTribute(valid).success, true); assert.equal(engine.confirmTribute().success, true); assert.ok(opponent.graveyard.includes(valid));
});

test("满场必须用己方祭品腾位，全部费用预检失败时任何祭品与召唤次数都不消费", () => {
    const { engine, actor, opponent } = setup(); actor.monsterZone.push(...Array.from({ length: 5 }, (_, i) => unit(`own${i}`)));
    const enemy = unit("enemy"); opponent.monsterZone.push(enemy); actor.hand.push(unit("high", 5));
    engine.normalSummon(actor, 0); engine.selectTribute(enemy);
    assert.equal(engine.confirmTribute().success, false); assert.ok(opponent.monsterZone.includes(enemy)); assert.equal(actor.graveyard.length, 0); assert.equal(actor.normalSummonUsed, false);
    engine.selectTribute(enemy); engine.selectTribute(actor.monsterZone[0]); assert.equal(engine.confirmTribute().success, true); assert.equal(actor.monsterZone.length, 5);
});

test("取消、失效、换代、封禁以及到期均不会先献祭；规则前后权限即时重查", () => {
    for (const mode of ["cancel", "left", "generation", "curse", "material", "hidden", "expiry", "quota"]) {
        const { state, engine, actor, opponent } = setup(), enemy = unit("enemy"); opponent.monsterZone.push(enemy); actor.hand.push(unit("high", 5));
        engine.normalSummon(actor, 0); engine.selectTribute(enemy);
        if (mode === "cancel") engine.cancelTribute();
        if (mode === "left") opponent.monsterZone.length = 0;
        if (mode === "generation") enemy.fieldGeneration++;
        if (mode === "curse") enemy.themedState = { statuses: { curse: 1 } };
        if (mode === "material") enemy.cannotUseAsMaterial = true;
        if (mode === "hidden") enemy.faceUp = false;
        if (mode === "expiry") state.players[0].ruleZone = null;
        if (mode === "quota") actor.normalSummonUsed = true;
        assert.equal(engine.confirmTribute().success, false, mode); assert.equal(actor.hand.length, 1); assert.equal(opponent.graveyard.length, 0); assert.equal(actor.lp, 8000);
    }
});

test("AI只选择公开敌方祭品，满场保留己方腾位材料，不读取敌方里侧身份", () => {
    const { state, actor, opponent } = setup(), own = unit("own"), enemy = unit("enemy"), hidden = { faceUp: false };
    Object.defineProperty(hidden, "currentAttack", { get() { throw new Error("hidden identity read"); } });
    actor.monsterZone.push(own); opponent.monsterZone.push(enemy, hidden);
    const value = card => card.currentAttack;
    assert.deepEqual(chooseRuleTributes(state, actor, 1, value), [enemy]);
    actor.monsterZone.push(...Array.from({ length: 4 }, (_, i) => unit(`extra${i}`)));
    assert.equal(chooseRuleTributes(state, actor, 1, value)[0], own);
    state.players[0].ruleZone = null; assert.ok(chooseRuleTributes(state, actor, 1, value).every(card => actor.monsterZone.includes(card)));
});

test("献祭仍发原生送墓事件，不触发破坏、遗赠、花冠败北或破坏除外，衍生物离场消失", () => {
    for (const kind of ["closed_grave", "grave_exile", "royal_anchor", "curtain_rebirth", "legacy_score"]) {
        const { state, engine, actor, opponent } = setup(), enemy = unit("enemy");
        state.players[1].ruleZone = { card: { ruleKind: kind }, royalAnchors: { 1: { identity: `${enemy.instanceId}:1`, name: enemy.name } } };
        actor.hand.push(unit("high", 5)); opponent.monsterZone.push(enemy); let sent = 0, destroyed = 0;
        engine.eventBus.on("onSentToGraveyard", event => { if (event.sentCard === enemy) { sent++; assert.equal(event.sourcePlayer, opponent); } });
        engine.eventBus.on("onDestroyed", () => destroyed++);
        engine.normalSummon(actor, 0); engine.selectTribute(enemy); assert.equal(engine.confirmTribute().success, true, kind);
        assert.ok(opponent.graveyard.includes(enemy), kind); assert.equal(opponent.banished.length, 0); assert.equal(sent, 1); assert.equal(destroyed, 0); assert.equal(state.gameOver, false); assert.notEqual(opponent.ruleDefeatReason, "royal_anchor");
    }
    const { engine, actor, opponent } = setup(), token = unit("token"); token.isToken = true; opponent.monsterZone.push(token); actor.hand.push(unit("high", 5));
    engine.normalSummon(actor, 0); engine.selectTribute(token); assert.equal(engine.confirmTribute().success, true); assert.equal(opponent.graveyard.length, 0); assert.equal(opponent.monsterZone.length, 0);
});

test("玩家祭品面板提供对方表侧卡并调用同一选择与确认，PvP恢复双方墓地归属", () => {
    const local = setup(), enemy = unit("enemy"); local.opponent.monsterZone.push(enemy); local.actor.hand.push(unit("high", 5)); local.engine.normalSummon(local.actor, 0);
    const nodes = Object.fromEntries(["tribute-title", "tribute-grid", "tribute-confirm", "tribute-cancel", "tribute-future"].map(id => [id, { style: {}, children: [], appendChild(el) { this.children.push(el); } }]));
    const prior = globalThis.document; globalThis.document = { getElementById: id => nodes[id], createElement: () => ({ style: {}, children: [], listeners: {}, appendChild(el) { this.children.push(el); }, addEventListener(type, fn) { this.listeners[type] = fn; } }) };
    try {
        const ui = Object.create(GameUI.prototype); ui.cardHTML = () => "card"; ui.tributeOverlay = { classList: { add() {} } };
        ui._showTributeSelect(local.state, { getTributeCandidates: () => local.engine.getTributeCandidates(local.actor), onSelectTribute: card => local.engine.selectTribute(card), onConfirmTribute: () => local.engine.confirmTribute() });
        const choice = nodes["tribute-grid"].children[0]; assert.ok(choice.children[0].textContent.includes("对方")); choice.listeners.click(); nodes["tribute-confirm"].onclick(); assert.ok(local.opponent.graveyard.includes(enemy));
    } finally { globalThis.document = prior; }
    local.actor.monsterZone[0].cannotUseAsMaterial = true;
    const remote = setup(), ui = { addLog() {}, render() {} }, sender = new GameController(local.state, local.engine, ui), peer = new GameController(remote.state, remote.engine, ui);
    peer._applyPvpSnapshot(JSON.parse(JSON.stringify(sender._serializePvpState())));
    assert.equal(remote.state.players[0].graveyard[0].instanceId, enemy.instanceId); assert.equal(remote.state.players[0].monsterZone.length, 0); assert.equal(remote.state.players[1].monsterZone.length, 1);
    assert.equal(remote.engine.getTributeCandidates(remote.state.players[0]).length, 0);
    sender.dispose(); peer.dispose();
});

test("AI实际召唤使用同一祭品引擎，不另收LP或记预支债，原规则到期不撤销结果", () => {
    const { state, engine, actor, opponent } = setup(), high = createCardInstance(getCardById("picture_ssr7_034")), enemy = unit("enemy"), other = unit("other");
    actor.hand.push(high); opponent.monsterZone.push(enemy, other);
    const controller = new GameController(state, engine, { addLog() {}, render() {} }), before = JSON.stringify(state), action = controller._chooseAiPlayAction();
    assert.equal(action.kind, "monster"); assert.equal(action.future, undefined); assert.equal(JSON.stringify(state), before);
    assert.equal(controller._executeAiPlayAction(action, { visuals: false }).success, true); assert.equal(opponent.graveyard.length, 2); assert.equal(actor.ruleFutureDrawDebt, 0); assert.equal(actor.lp, 8000);
    engine.endTurn(); assert.ok(state.players[0].ruleZone); state.players[1].ruleZone = { card: { ruleKind: "future_summon" }, activatedTurn: state.turn };
    engine.endTurn(); assert.equal(state.players[0].ruleZone, null); assert.ok(state.players[1].ruleZone); assert.ok(actor.monsterZone.includes(high)); assert.equal(opponent.graveyard.length, 2);
    const waiting = unit("waiting"), next = unit("next", 5); opponent.monsterZone.push(waiting); actor.hand.push(next); engine.startTurn({ skipDraw: true });
    engine.normalSummon(actor, actor.hand.indexOf(next)); assert.equal(engine.selectTribute(waiting).success, false); engine.cancelTribute();
    engine.endTurn(); assert.equal(state.players[1].ruleZone, null); assert.ok(opponent.monsterZone.includes(waiting)); controller.dispose();
});

test("后端真实卡牌双方面对跨区祭品共用预检，实例失效与不可作素材不消费", () => {
    const rule = AI_POSTER_CARDS.find(card => card.ruleKind === "shared_tribute");
    const invoke = request => JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/backend-rule-resolver.mjs", import.meta.url))], { encoding: "utf8", input: JSON.stringify(request) }));
    for (const seat of [0, 1]) for (const faceDown of [false, true]) {
        const players = [{ ruleZone: { card: { id: rule.id } } }, {}]; players[seat].hand = [{ id: "picture_ssr7_034", instanceId: "high" }];
        players[1 - seat].monsterZone = [1, 2].map(i => ({ id: "water_009", instanceId: `enemy${i}`, fieldGeneration: i, faceUp: true }));
        const request = { ruleId: rule.id, state: { turn: 2, phase: "main_1", currentPlayerIndex: seat, players }, action: { type: "tributeSummon", instanceId: "high", faceDown, materials: [1, 2].map(i => ({ instanceId: `enemy${i}`, generation: i })) } };
        const paid = invoke(request); assert.equal(paid.result.success, true, JSON.stringify(paid)); assert.equal(paid.state.players[1 - seat].graveyard.length, 2); assert.equal(paid.state.players[seat].monsterZone[0].faceUp, !faceDown);
        const repeat = invoke({ ...request, state: paid.state }); assert.equal(repeat.result.success, false); assert.equal(repeat.state.players[1 - seat].graveyard.length, 2);
        for (const mode of ["generation", "material", "curse", "hidden", "expiry", "duplicate"]) {
            const bad = structuredClone(request);
            if (mode === "generation") bad.action.materials[1].generation++;
            if (mode === "material") bad.state.players[1 - seat].monsterZone[1].cannotUseAsMaterial = true;
            if (mode === "curse") bad.state.players[1 - seat].monsterZone[1].themedState = { statuses: { curse: 1 } };
            if (mode === "hidden") bad.state.players[1 - seat].monsterZone[1].faceUp = false;
            if (mode === "expiry") { bad.state.players[0].ruleZone = null; bad.state.players[0].graveyard = [{ id: rule.id }]; }
            if (mode === "duplicate") bad.action.materials[1] = bad.action.materials[0];
            const denied = invoke(bad); assert.equal(denied.result.success, false, mode); assert.equal(denied.state.players[1 - seat].monsterZone.length, 2); assert.equal(denied.state.players[seat].hand.length, 1); assert.equal(denied.state.players[seat].normalSummonUsed, false);
        }
    }
});
