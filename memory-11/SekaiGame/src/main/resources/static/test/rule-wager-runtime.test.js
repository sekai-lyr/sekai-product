import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { GameState, Player, createCardInstance } from "../js/model.js";
import { GameEngine } from "../js/engine.js";
import { GameController } from "../js/controller.js";
import { AI_POSTER_CARDS } from "../js/ai-poster-cards.js";
import { getCardById } from "../js/catalog.js";
import { closeRuleWager } from "../js/rule-wager-runtime.js";

const unit = (id, attack = 1000) => { const card = createCardInstance({ id, name: id, type: "monster", level: 3, attack, defense: 100, effects: [] }); card.canAttack = true; return card; };
function setup(seat = 0) {
    const state = new GameState(); state.players = [new Player("A", []), new Player("B", [])]; state.turn = 2; state.phase = "battle"; state.firstTurn = false; state.currentPlayerIndex = seat;
    const engine = new GameEngine(state), [a, b] = state.players;
    a.ruleZone = { card: createCardInstance({ id: "wager", type: "rule", ruleKind: "battle_wager" }), activatedTurn: 2 };
    const actor = state.currentPlayer, opponent = state.opponentPlayer, attacker = unit("attacker"), stake = unit("stake");
    actor.monsterZone.push(attacker); actor.deck.push(stake);
    return { state, engine, a, b, actor, opponent, attacker, stake, zone: a.ruleZone };
}

test("双方仅按实际正数战斗LP伤害分配赌注，攻击者被破坏也会结清原实例", () => {
    for (const seat of [0, 1]) for (const mode of ["direct", "win", "lose", "defense", "equal"]) {
        const { engine, actor, opponent, attacker, stake, zone } = setup(seat);
        const target = mode === "direct" ? "player" : unit("defender", mode === "lose" ? 2000 : mode === "equal" ? 1000 : 100);
        if (target !== "player") opponent.monsterZone.push(target);
        if (mode === "defense") target.position = "defense";
        const result = engine.attack(attacker, target); assert.equal(result.success, true);
        assert.ok(["direct", "win"].includes(mode) ? actor.hand.includes(stake) : opponent.hand.includes(stake), mode);
        assert.equal(actor.deck.length, 0); assert.equal(actor.banished.length, 0); assert.equal(zone.battleWager, null);
        if (mode === "lose") assert.ok(actor.graveyard.includes(attacker));
    }
});

test("非法攻击和空牌库不下注或消耗次数，AI与预览不查看牌库顶内容", () => {
    const { state, engine, actor, opponent, attacker, stake } = setup();
    const before = JSON.stringify(state); assert.equal(engine.attack(attacker, unit("absent")).success, false); assert.equal(JSON.stringify(state), before);
    const first = engine.predictBattle(attacker, "player"); actor.deck = [unit("different", 9000)]; assert.deepEqual(engine.predictBattle(attacker, "player"), first);
    const controller = new GameController(state, engine, { addLog() {}, render() {} }); assert.equal(controller.chooseAiBattleAction().attacker, attacker);
    actor.deck = []; assert.equal(engine.predictBattle(attacker, "player").outcome, "blocked"); assert.equal(engine.attack(attacker, "player").success, false);
    assert.equal(attacker.attacksMadeThisTurn, 0); assert.equal(controller.chooseAiBattleAction(), null); assert.equal(opponent.lp, 8000);
    actor.deck.push(stake); controller.dispose();
});

test("真正的无效攻击陷阱使守方赢得赌注，转为磨牌或债务的伤害不算LP伤害", () => {
    for (const kind of ["trap", "paper_wounds", "damage_escrow"]) {
        const { engine, actor, opponent, attacker, stake, b } = setup();
        if (kind === "trap") {
            const trap = createCardInstance({ id: "cancel", name: "cancel", type: "trap", effects: [{ type: "themedAction", action: "intercept", trigger: "onAttacked" }] }); trap.faceDown = true; trap.canActivate = true; trap.setTurn = 0; opponent.spellTrapZone.push(trap);
        } else b.ruleZone = { card: { ruleKind: kind } };
        const result = engine.attack(attacker, "player"); assert.equal(result.success, true); assert.ok(opponent.hand.includes(stake), kind); assert.equal(actor.hand.length, 0); assert.equal(opponent.lp, 8000);
    }
});

test("陷阱确认保留同一公开赌注，不能改用其他攻击者，确认后不重复抽取", () => {
    const { engine, actor, opponent, attacker, stake, zone } = setup(), next = unit("next"), other = unit("other"); actor.deck.push(next); actor.monsterZone.push(other);
    const normalTraps = engine._resolveBattleTrap; engine._resolveBattleTrap = () => ({ pendingConfirm: true });
    assert.equal(engine.attack(attacker, "player").pendingTrapConfirm, true); assert.equal(actor.deck[0], next); assert.ok(actor.banished.includes(stake)); assert.equal(zone.battleWager.instanceId, stake.instanceId);
    assert.equal(engine.attack(other, "player").success, false); assert.equal(actor.deck.length, 1);
    engine._resolveBattleTrap = normalTraps;
    assert.equal(engine.attack(attacker, "player").damage, 1000); assert.ok(actor.hand.includes(stake)); assert.equal(actor.deck[0], next); assert.equal(opponent.lp, 7000);
});

test("真实救场卷回只下注一次，按最终无伤害战斗给守方，放弃卷回也结清", () => {
    for (const abandoned of [false, true]) {
        const { engine, actor, opponent, attacker, stake, b, zone } = setup(); actor.deck.push(unit("next")); opponent.deck.push(unit("reserve"));
        b.ruleZone = { card: { ruleKind: "empty_stage_rescue" } };
        assert.equal(engine.attack(attacker, "player").replay, true); assert.equal(actor.deck.length, 1); assert.ok(actor.banished.includes(stake));
        if (abandoned) engine.endTurn(); else assert.equal(engine.attack(attacker, opponent.monsterZone[0]).success, true);
        assert.equal(actor.deck.length, 1); assert.ok(opponent.hand.includes(stake)); assert.equal(zone.battleWager, null);
    }
});

test("额外攻击逐次下注，发动前已有卷回不追溯；赌注已被其他效果移动不复制", () => {
    const { state, engine, actor, opponent, attacker, stake, zone } = setup(); attacker.doubleAttackThisTurn = true; actor.deck.push(unit("second"));
    assert.equal(engine.attack(attacker, "player").success, true); assert.equal(engine.attack(attacker, "player").success, true); assert.equal(actor.hand.length, 2); assert.equal(actor.deck.length, 0);
    const previous = setup(); previous.actor.deck = []; previous.state.pendingBattleReplay = { attackerId: previous.attacker.instanceId, reduction: 0 }; previous.attacker.canAttack = false;
    assert.equal(previous.engine.attack(previous.attacker, "player").damage, 1000); assert.equal(previous.actor.hand.length, 0);
    actor.hand.splice(actor.hand.indexOf(stake), 1); actor.banished.push(stake); zone.battleWager = { ownerIndex: 0, attackerId: attacker.instanceId, generation: 0, instanceId: stake.instanceId };
    opponent.hand.push(actor.banished.pop()); closeRuleWager(state, zone); assert.equal(opponent.hand.filter(card => card === stake).length, 1); assert.equal(zone.battleWager, null);
});

test("未结赌注自然到期交守方，退出仅清理并归还下注方，不遗留无主卡", () => {
    for (const dispose of [false, true]) {
        const { state, engine, actor, opponent, attacker, stake, zone } = setup(); engine._resolveBattleTrap = () => ({ pendingConfirm: true }); engine.attack(attacker, "player");
        if (dispose) { const controller = new GameController(state, engine, { addLog() {}, render() {} }); controller.dispose(); controller.dispose(); assert.ok(actor.hand.includes(stake)); }
        else { engine.endTurn(); engine.endTurn(); assert.ok(opponent.hand.includes(stake)); }
        assert.equal(actor.banished.length, 0); assert.equal(zone.battleWager, null); assert.equal(actor.hand.filter(card => card === stake).length + opponent.hand.filter(card => card === stake).length, 1);
    }
});

test("PvP换座保留赌注原归属与同一卷回，不重复下注；恢复后按最终战斗分配", () => {
    const local = setup(), remote = setup(), wager = AI_POSTER_CARDS.find(card => card.ruleKind === "battle_wager"), rescue = AI_POSTER_CARDS.find(card => card.ruleKind === "empty_stage_rescue");
    local.a.ruleZone = { card: createCardInstance(wager), activatedTurn: 2 }; local.b.ruleZone = { card: createCardInstance(rescue), activatedTurn: 2 };
    local.actor.monsterZone = [createCardInstance(getCardById("water_007"))]; const attacker = local.actor.monsterZone[0]; attacker.canAttack = true; attacker.currentAttack = 3000;
    local.actor.deck = [createCardInstance(getCardById("nc_sp_ss_001")), createCardInstance(getCardById("water_009"))];
    local.opponent.deck = [createCardInstance(getCardById("water_009"))];
    assert.equal(local.engine.attack(attacker, "player").replay, true); const originalStakeId = local.a.ruleZone.battleWager.instanceId;
    const ui = { addLog() {}, render() {} }, controller = new GameController(local.state, local.engine, ui), peer = new GameController(remote.state, remote.engine, ui);
    peer._applyPvpSnapshot(JSON.parse(JSON.stringify(controller._serializePvpState())));
    const actor = remote.state.currentPlayer, opponent = remote.state.opponentPlayer, zone = remote.state.players.find(player => player.ruleZone?.card.ruleKind === "battle_wager").ruleZone;
    assert.equal(zone.battleWager.ownerIndex, remote.state.currentPlayerIndex); assert.equal(zone.battleWager.instanceId, originalStakeId);
    assert.equal(remote.engine.attack(actor.monsterZone[0], opponent.monsterZone[0]).success, true);
    assert.equal(actor.deck.length, 1); assert.equal(zone.battleWager, null); assert.ok(opponent.hand.some(card => card.instanceId === originalStakeId));
    controller.dispose(); peer.dispose();
});

test("服务器真实攻击分别赢得或输掉赌注，空牌库无消耗，卷回跨请求只付一次", () => {
    const wager = AI_POSTER_CARDS.find(card => card.ruleKind === "battle_wager"), rescue = AI_POSTER_CARDS.find(card => card.ruleKind === "empty_stage_rescue");
    const invoke = request => JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/backend-rule-resolver.mjs", import.meta.url))], { encoding: "utf8", input: JSON.stringify(request) }));
    for (const seat of [0, 1]) for (const mode of ["win", "lose", "empty", "replay"]) {
        const players = [{ ruleZone: { card: { id: wager.id, instanceId: "wager" } } }, {}];
        players[seat].monsterZone = [{ id: "water_007", instanceId: "attacker", canAttack: true, currentAttack: mode === "lose" ? 100 : 3000 }];
        players[seat].deck = mode === "empty" ? [] : [{ id: "nc_sp_ss_001", instanceId: "stake" }, { id: "water_009", instanceId: "next" }];
        if (mode === "lose") players[1 - seat].monsterZone = [{ id: "water_009", instanceId: "defender", currentAttack: 5000 }];
        if (mode === "replay") {
            players[1].ruleZone = { card: { id: rescue.id } };
            players[1 - seat].deck = [{ id: "water_009", instanceId: "reserve" }];
        }
        const request = { ruleId: wager.id, state: { turn: 2, phase: "battle", currentPlayerIndex: seat, players }, action: { type: "attack", attackerId: "attacker", targetId: mode === "lose" ? "defender" : "player" } };
        const hit = invoke(request);
        if (mode === "empty") { assert.equal(hit.result.success, false); assert.equal(hit.state.players[seat].monsterZone[0].attacksMadeThisTurn, 0); continue; }
        assert.equal(hit.result.success, true, JSON.stringify(hit));
        if (mode === "replay") {
            assert.equal(hit.result.replay, true); assert.equal(hit.state.players[seat].deck.length, 1);
            assert.equal(hit.state.players[0].ruleZone.battleWager.instanceId, "stake");
            const finished = invoke({ ...request, state: hit.state, action: { ...request.action, targetId: "reserve" } }); assert.equal(finished.result.success, true, JSON.stringify(finished));
            assert.equal(finished.state.players[seat].deck.length, 1); assert.ok(finished.state.players[1 - seat].hand.some(card => card.instanceId === "stake"));
        } else assert.ok(hit.state.players[mode === "win" ? seat : 1 - seat].hand.some(card => card.instanceId === "stake"));
        assert.equal(hit.authoritativeSession, false);
    }
});
