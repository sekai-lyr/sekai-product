import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { GameState, Player, createCardInstance } from "../js/model.js";
import { GameEngine } from "../js/engine.js";
import { GameController } from "../js/controller.js";
import { AI_POSTER_CARDS } from "../js/ai-poster-cards.js";
import { getCardById } from "../js/catalog.js";

const unit = id => { const card = createCardInstance({ id, name: id, type: "monster", level: 3, attack: 1000, defense: 1000, effects: [] }); card.canAttack = true; return card; };
const trap = (id, trigger, extra = {}) => createCardInstance({ id, name: id, type: "trap", effects: [{ type: "themedAction", action: trigger === "onAttacked" ? "intercept" : "poison", trigger, params: { damage: 100 }, ...extra }] });
function setup(seat = 0) {
    const state = new GameState(); state.players = [new Player("A", []), new Player("B", [])]; state.turn = 2; state.phase = "main_1"; state.firstTurn = false; state.currentPlayerIndex = seat;
    const engine = new GameEngine(state), [a, b] = state.players, actor = state.currentPlayer, opponent = state.opponentPlayer, source = unit("source"); actor.monsterZone.push(source);
    a.ruleZone = { card: createCardInstance({ id: "hand-trap-rule", type: "rule", ruleKind: "hand_traps" }), activatedTurn: 2 };
    return { state, engine, a, b, actor, opponent, source };
}

test("双方手牌陷阱响应真实召唤、抽牌、魔法、角色效果和破坏事件，不占后场", () => {
    for (const seat of [0, 1]) for (const trigger of ["onOpponentSummon", "onOpponentDraw", "onOpponentSpell", "onOpponentEffect", "onCardDestroyed"]) {
        const { state, engine, actor, opponent, source } = setup(seat), response = trap("response", trigger), activated = []; opponent.hand.push(response);
        engine.eventBus.on("onTrapActivated", event => activated.push(event));
        if (trigger === "onOpponentSummon") { actor.hand.push(unit("summoned")); assert.equal(engine.normalSummon(actor, 0).success, true); }
        if (trigger === "onOpponentDraw") { actor.deck.push(unit("drawn")); engine.drawCard(actor); }
        if (trigger === "onOpponentSpell") { actor.hand.push(createCardInstance({ id: "spell", type: "spell", effects: [{ type: "healPlayer", trigger: "manual", value: 100 }] })); engine.activateSpell(actor, 0); }
        if (trigger === "onOpponentEffect") { source.effects = [{ type: "themedAction", action: "charge", trigger: "manual" }]; engine.triggerAllEffects(actor, source, "manual", { effectIndex: 0 }); }
        if (trigger === "onCardDestroyed") { actor.monsterZone.push(unit("survivor")); engine.destroyFieldMonster(actor, source); }
        assert.equal(opponent.hand.length, 0, `${seat}/${trigger}`); assert.ok(opponent.graveyard.includes(response)); assert.equal(opponent.spellTrapZone.length, 0);
        assert.ok(actor.monsterZone.some(card => card.themedState?.poisonDamage === 100)); assert.equal(activated[0].fromHand, true); assert.equal(opponent.lp, 8000); assert.equal(state.gameOver, false);
    }
    const chained = setup(), revived = unit("revived"); chained.opponent.graveyard.push(revived);
    chained.opponent.hand.push(createCardInstance({ id: "revive-then-shield", type: "trap", effects: [
        { type: "themedAction", action: "revive", trigger: "onOpponentDraw", params: { limit: 4, heal: 0 } },
        { type: "themedAction", action: "shelter", trigger: "onOpponentDraw" },
    ] })); chained.actor.deck.push(unit("drawn")); chained.engine.drawCard(chained.actor);
    assert.ok(chained.opponent.monsterZone.includes(revived)); assert.ok(revived.themedState.shelterUntil >= chained.state.turn);
});

test("实际攻击可被手牌陷阱无效；确认时可选后场候选之外的手牌，未选后场不消耗", () => {
    const { state, engine, actor, opponent, source } = setup(1), hand = trap("hand", "onAttacked"); opponent.hand.push(hand);
    for (let index = 0; index < 2; index++) { const field = trap(`field-${index}`, "onAttacked"); field.faceDown = true; field.canActivate = true; field.setTurn = 0; opponent.spellTrapZone.push(field); }
    let offered = []; engine.trapConfirmHandler = ({ traps }) => { offered = traps; }; state.phase = "battle";
    const waiting = engine.attack(source, "player"); assert.equal(waiting.pendingTrapConfirm, true); assert.ok(offered.includes(hand)); assert.equal(opponent.hand.length, 1);
    engine.takePendingBattleTrapConfirm(); engine.armTrapDecisions([hand.instanceId]); const result = engine.attack(source, "player"); engine.clearTrapDecisions();
    assert.equal(result.attackCanceled, true); assert.equal(result.trapFromHand, true); assert.equal(opponent.spellTrapZone.length, 2); assert.ok(opponent.graveyard.includes(hand)); assert.equal(opponent.lp, 8000); assert.equal(source.attacksMadeThisTurn, 1);
});

test("手牌不能支付自己的弃牌费用，多个LP费用须全部足够，不会先消费后发现不足", () => {
    for (const lp of [1000, 1100, 1200]) {
        const { engine, actor, opponent } = setup(); opponent.lp = lp;
        const response = createCardInstance({ id: "compound", type: "trap", effects: [
            { type: "themedAction", action: "poison", trigger: "onOpponentDraw", params: { damage: 100 }, cost: { type: "payLife", value: 600 } },
            { type: "themedAction", action: "poison", trigger: "onOpponentDraw", params: { damage: 200 }, cost: { type: "payLife", value: 500 } },
        ] }); opponent.hand.push(response); actor.deck.push(unit("drawn")); engine.drawCard(actor);
        assert.equal(opponent.lp, lp === 1200 ? 100 : lp); assert.equal(opponent.hand.includes(response), lp !== 1200); assert.equal(opponent.graveyard.includes(response), lp === 1200);
    }
    for (const lp of [1000, 1100, 1200]) {
        const battle = setup(); battle.state.phase = "battle"; battle.source.currentAttack = 0; battle.opponent.lp = lp;
        const response = createCardInstance({ id: "compound-battle", type: "trap", effects: [600, 500].map(value => ({ type: "themedAction", action: "intercept", trigger: "onAttacked", cost: { type: "payLife", value } })) });
        battle.opponent.hand.push(response); battle.engine.attack(battle.source, "player");
        assert.equal(battle.opponent.lp, lp === 1200 ? 100 : lp); assert.equal(battle.opponent.graveyard.includes(response), lp === 1200);
    }
    const { engine, actor, opponent } = setup(), response = trap("discard-cost", "onOpponentDraw", { cost: { type: "discard", value: 1 } }); opponent.hand.push(response); actor.deck.push(unit("one"), unit("two"));
    engine.drawCard(actor); assert.ok(opponent.hand.includes(response)); assert.equal(opponent.graveyard.length, 0);
    const payment = unit("payment"); opponent.hand.push(payment); engine.drawCard(actor); assert.equal(opponent.hand.length, 0); assert.ok(opponent.graveyard.includes(payment)); assert.ok(opponent.graveyard.includes(response));
    const stale = setup(1), chosen = trap("stale", "onOpponentSummon", { cost: { type: "payLife", value: 500 } }); stale.opponent.hand.push(chosen); stale.engine.trapConfirmHandler = () => {};
    stale.actor.hand.push(unit("summoned")); stale.engine.normalSummon(stale.actor, 0);
    for (const body of [...stale.actor.monsterZone]) stale.engine.destroyFieldMonster(stale.actor, body);
    stale.engine.resolveReactiveTrapConfirm([chosen.instanceId]); assert.ok(stale.opponent.hand.includes(chosen)); assert.equal(stale.opponent.lp, 8000);
});

test("无对应窗口、手牌非陷阱、硬禁令与已被规则禁止的全部效果都不消费", () => {
    for (const mode of ["wrong-trigger", "manual", "spell", "ban", "grave-ban"]) {
        const { engine, actor, opponent, b } = setup(), response = trap("response", mode === "wrong-trigger" ? "onOpponentSummon" : mode === "manual" ? "manual" : "onOpponentDraw");
        if (mode === "spell") response.type = "spell";
        if (mode === "ban") response.cannotActivateThisTurn = true;
        if (mode === "grave-ban") { b.ruleZone = { card: { ruleKind: "closed_grave" } }; response.effects = [{ type: "reviveToHand", trigger: "onOpponentDraw", cost: { type: "payLife", value: 500 } }]; }
        opponent.hand.push(response); actor.deck.push(unit("drawn")); engine.drawCard(actor);
        assert.ok(opponent.hand.includes(response), mode); assert.equal(opponent.graveyard.length, 0); assert.equal(opponent.lp, 8000);
    }
});

test("取消确认或确认前失效不扣费；到期撤回手牌权限，原盖放陷阱仍照常工作", () => {
    const { engine, actor, opponent, a } = setup(1), response = trap("response", "onOpponentSummon", { cost: { type: "payLife", value: 500 } }); opponent.hand.push(response); engine.trapConfirmHandler = () => {};
    actor.hand.push(unit("first"), unit("second")); engine.normalSummon(actor, 0); engine.resolveReactiveTrapConfirm([]); assert.ok(opponent.hand.includes(response)); assert.equal(opponent.lp, 8000);
    actor.additionalNormalSummon = 1; engine.normalSummon(actor, 0); opponent.lp = 500; engine.resolveReactiveTrapConfirm([response.instanceId]); assert.ok(opponent.hand.includes(response)); assert.equal(opponent.lp, 500);
    engine.endTurn(); assert.equal(a.ruleZone, null); const handCount = opponent.hand.length;
    engine._resolveReactiveTraps(opponent, "onOpponentSummon", {}); assert.equal(opponent.hand.length, handCount);
    engine.trapConfirmHandler = null; const field = trap("ordinary-field", "onOpponentSummon"); field.faceDown = true; field.canActivate = true; field.setTurn = 0; opponent.spellTrapZone.push(field);
    engine._resolveReactiveTraps(opponent, "onOpponentSummon", {}); assert.ok(opponent.graveyard.includes(field)); assert.ok(opponent.hand.includes(response));
});

test("后场已满仍可手牌响应，预览与AI不读取对手手牌身份，不把手牌魔法误判为陷阱", () => {
    const { state, engine, actor, opponent, source } = setup();
    for (let index = 0; index < 5; index++) opponent.spellTrapZone.push(createCardInstance({ id: `set-spell-${index}`, type: "spell", effects: [] }));
    const response = trap("response", "onOpponentSummon"), spell = createCardInstance({ id: "not-trap", type: "spell", effects: response.effects });
    opponent.hand = [response]; state.phase = "battle"; const first = engine.predictBattle(source, "player"); opponent.hand = [spell]; assert.deepEqual(engine.predictBattle(source, "player"), first);
    const before = opponent.hand; opponent.hand = new Proxy(before, { get(target, key) { if (key === "0") throw new Error("private hand read"); return Reflect.get(target, key); } });
    const controller = new GameController(state, engine, { addLog() {}, render() {} }); assert.ok(controller.chooseAiBattleAction()); opponent.hand = [response]; engine.trapConfirmHandler = null; state.phase = "main_1";
    actor.hand.push(unit("new")); engine.normalSummon(actor, 0); assert.ok(opponent.graveyard.includes(response)); assert.equal(opponent.spellTrapZone.length, 5); controller.dispose();
});

test("素色舞台及魔法额外费用不影响手牌陷阱，原同名次数不会被换来源重置", () => {
    for (const kind of ["no_spells", "spell_toll"]) {
        const { engine, actor, opponent, b } = setup(); b.ruleZone = { card: { ruleKind: kind } };
        const first = createCardInstance(getCardById("source_trap_050")), second = createCardInstance(getCardById("source_trap_050")); opponent.hand.push(first, second); actor.hand.push(unit("one"), unit("two"));
        engine.normalSummon(actor, 0); assert.ok(opponent.graveyard.includes(first)); actor.additionalNormalSummon = 1; engine.normalSummon(actor, 0);
        assert.ok(opponent.hand.includes(second)); assert.equal(opponent.lp, 8000);
    }
});

test("玩家确认界面标明手牌来源与窗口上限，PvP恢复手牌陷阱及已使用次数一致", () => {
    const local = setup(1), remote = setup(), rule = AI_POSTER_CARDS.find(card => card.ruleKind === "hand_traps"); local.a.ruleZone = { card: createCardInstance(rule), activatedTurn: 2 };
    local.actor.monsterZone = []; local.actor.hand.push(createCardInstance(getCardById("water_009")));
    const response = createCardInstance(getCardById("source_trap_050")); local.opponent.hand.push(response);
    let offered, confirm, limit;
    const ui = { addLog() {}, render() {}, showTrapConfirm(cards, callback, options) { offered = cards; confirm = callback; limit = options.responseLimit; } };
    const controller = new GameController(local.state, local.engine, ui), peer = new GameController(remote.state, remote.engine, { addLog() {}, render() {} }); controller.refresh = () => {};
    local.engine.normalSummon(local.actor, 0); assert.equal(local.opponent.hand[0], response); assert.equal(offered[0].responseOrigin, "hand"); assert.ok(limit > 0);
    confirm([response.instanceId]); assert.ok(local.opponent.graveyard.includes(response));
    peer._applyPvpSnapshot(JSON.parse(JSON.stringify(controller._serializePvpState())));
    assert.equal(remote.state.opponentPlayer.hand.length, 0); assert.ok(remote.state.opponentPlayer.graveyard.some(card => card.instanceId === response.instanceId));
    assert.equal(remote.state.currentPlayer.monsterZone[0].themedState.poisonDamage, 1000); assert.equal(remote.state.opponentPlayer.themedUses["source_trap_050:0"], remote.state.turn);
    controller.dispose(); peer.dispose();
});

test("服务器双方真实手牌陷阱响应召唤，后场满仍可用；重复同名与到期不再发动", () => {
    const rule = AI_POSTER_CARDS.find(card => card.ruleKind === "hand_traps");
    const invoke = request => JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/backend-rule-resolver.mjs", import.meta.url))], { encoding: "utf8", input: JSON.stringify(request) }));
    for (const seat of [0, 1]) {
        const players = [{ ruleZone: { card: { id: rule.id } } }, {}]; players[seat].hand = [{ id: "water_009", instanceId: "summon" }, { id: "water_009", instanceId: "second" }];
        players[1 - seat].hand = [{ id: "source_trap_050", instanceId: "response" }, { id: "source_trap_050", instanceId: "duplicate" }];
        players[1 - seat].spellTrapZone = Array.from({ length: 5 }, (_, index) => ({ id: "nc_sp_ss_001", instanceId: `set-${index}`, faceDown: true }));
        players[1 - seat].attackNegationsThisTurn = 1;
        const request = { ruleId: rule.id, state: { turn: 2, phase: "main_1", currentPlayerIndex: seat, players }, action: { type: "summon", instanceId: "summon" } };
        const hit = invoke(request); assert.equal(hit.result.success, true, JSON.stringify(hit)); assert.equal(hit.state.players[seat].monsterZone[0].themedState.poisonDamage, 1000);
        assert.ok(hit.state.players[1 - seat].graveyard.some(card => card.instanceId === "response")); assert.equal(hit.state.players[1 - seat].spellTrapZone.length, 5);
        assert.equal(hit.state.players[1 - seat].attackNegationsThisTurn, 1); assert.equal(hit.state.players[1 - seat].lp, 8000);
        hit.state.players[seat].additionalNormalSummon = 1;
        const repeated = invoke({ ...request, state: hit.state, action: { type: "summon", instanceId: "second" } }); assert.equal(repeated.result.success, true);
        assert.ok(repeated.state.players[1 - seat].hand.some(card => card.instanceId === "duplicate")); assert.equal(repeated.state.players[1 - seat].graveyard.length, 1);
        const endA = invoke({ ...request, state: repeated.state, action: { type: "endTurn" } }), endB = invoke({ ...request, state: endA.state, action: { type: "endTurn" } }); assert.equal(endB.state.players[0].ruleZone, null);
        const started = invoke({ ...request, state: endB.state, action: { type: "startTurn", skipDraw: true } }); started.state.phase = "main_1"; started.state.players[seat].hand.push({ id: "water_009", instanceId: "third" });
        const after = invoke({ ...request, state: started.state, action: { type: "summon", instanceId: "third" } }); assert.equal(after.result.success, true); assert.ok(after.state.players[1 - seat].hand.some(card => card.instanceId === "duplicate"));
        assert.equal(after.state.players[1 - seat].graveyard.filter(card => card.id === "source_trap_050").length, 1); assert.equal(after.authoritativeSession, false);
    }
});
