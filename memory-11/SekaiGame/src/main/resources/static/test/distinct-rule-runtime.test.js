import test from "node:test";
import assert from "node:assert/strict";
import { GameState, Player, createCardInstance } from "../js/model.js";
import { GameEngine } from "../js/engine.js";
import { GameController } from "../js/controller.js";
import { AI_POSTER_CARDS } from "../js/ai-poster-cards.js";
import { attackReady } from "../js/ai-policy.js";

function unit(id, attack = 1000, defense = 100) {
    const card = createCardInstance({ id, name: id, type: "monster", level: 3, attack, defense, effects: [] });
    card.canAttack = true;
    return card;
}
function setup(kind) {
    const state = new GameState(); state.players = [new Player("A", []), new Player("B", [])];
    state.turn = 2; state.phase = "main_1"; state.currentPlayerIndex = 0; state.firstTurn = false;
    const engine = new GameEngine(state), [a, b] = state.players;
    a.hand.push(createCardInstance(AI_POSTER_CARDS.find(card => card.ruleKind === kind && card.enabled)));
    assert.equal(engine.activateRule(a, 0).success, true);
    return { state, engine, a, b };
}

test("轮转手札重新分配手牌和牌库，不是抽牌数量变体，不追溯发动前抽牌", () => {
    const { state, engine, a, b } = setup("hand_wheel");
    for (const [index, player] of [a, b].entries()) {
        state.currentPlayerIndex = index;
        player.hand = [unit("h0"), unit("h1")];
        player.deck = Array.from({ length: 6 }, (_, i) => unit(`d${i}`));
        assert.deepEqual(player.hand.map(c => c.id), ["h0", "h1"]);
        engine.startTurn();
        assert.deepEqual(player.hand.map(c => c.id), ["d1", "d2", "d3"]);
        assert.deepEqual(player.deck.map(c => c.id), ["d4", "d5", "h0", "h1", "d0"]);
    }
});

test("掌中桥梁根据手牌改变合法攻击集合，预检/AI/执行一致且非法宣言不记账", () => {
    const { state, engine, a } = setup("hand_bridge");
    const attacker = unit("attacker"); a.monsterZone.push(attacker); a.hand.push(unit("h0")); state.phase = "battle";
    assert.equal(attackReady(attacker, state), false);
    assert.equal(engine.predictBattle(attacker, "player").outcome, "blocked");
    assert.equal(engine.attack(attacker, "player").success, false);
    assert.equal(attacker.attacksMadeThisTurn, 0);
    a.hand.push(unit("h1"));
    assert.equal(attackReady(attacker, state), true);
    assert.equal(engine.attack(attacker, "player").success, true);
});

test("倒置天平改变战斗胜负，与预览一致但不修改角色原始数值", () => {
    const { state, engine, a, b } = setup("reverse_scale");
    const attacker = unit("weak-attack", 100, 2000), defender = unit("strong-attack", 1000, 100);
    a.monsterZone.push(attacker); b.monsterZone.push(defender); state.phase = "battle";
    assert.equal(engine.predictBattle(attacker, defender).targetDestroyed, true);
    const result = engine.attack(attacker, defender);
    assert.equal(result.damage, 1900); assert.equal(b.lp, 6100);
    assert.equal(attacker.currentAttack, 100); assert.equal(attacker.currentDefense, 2000);
    assert.equal(attacker.attack, 100); assert.equal(attacker.defense, 2000);
});

test("归途断章替换破坏目的地，破坏事件保留而送墓事件不触发", () => {
    const { engine, b } = setup("grave_exile"); const target = unit("target"); b.monsterZone.push(target);
    const seen = []; engine.eventBus.on("onDestroyed", () => seen.push("destroy")); engine.eventBus.on("onSentToGraveyard", () => seen.push("grave"));
    assert.equal(engine.destroyFieldMonster(b, target), true);
    assert.equal(b.graveyard.length, 0); assert.equal(b.banished[0], target); assert.deepEqual(seen, ["destroy"]);
});

test("同温心跳守恒分配LP并处理奇数，不回溯之前的伤害或收费", () => {
    const { engine, a, b } = setup("shared_vitality"); a.lp = 2001; b.lp = 6000;
    let before; engine.eventBus.on("onTurnEnd", () => { before = [a.lp, b.lp]; }); engine.endTurn();
    assert.deepEqual(before, [2001, 6000]); assert.deepEqual([a.lp, b.lp], [4001, 4000]); assert.ok(a.ruleZone);
    engine.endTurn(); assert.equal(a.ruleZone, null);
});

test("交错席位交换角色控制权并保留状态，不交换场地和规则槽", () => {
    const { engine, a, b } = setup("field_exchange"); const one = unit("one"), two = unit("two");
    one.position = "defense"; a.monsterZone.push(one); b.monsterZone.push(two); const field = { id: "field", effects: [] }; a.fieldZone = field;
    engine.endTurn();
    assert.equal(a.monsterZone[0], two); assert.equal(b.monsterZone[0], one); assert.equal(one.position, "defense");
    assert.equal(a.fieldZone, field); assert.ok(a.ruleZone); assert.equal(b.ruleZone, null);
    engine.endTurn(); assert.equal(a.monsterZone[0], one); assert.equal(b.monsterZone[0], two); assert.equal(a.ruleZone, null);
});

test("终幕余灯只替换一次致命战斗伤害，效果伤害和LP费用不受影响", () => {
    const { state, engine, a, b } = setup("last_stand"); const first = unit("first", 2000), second = unit("second", 2000);
    a.monsterZone.push(first, second); b.lp = 500; state.phase = "battle";
    assert.equal(engine.predictBattle(first, "player").damage, 499);
    assert.equal(a.ruleZone.lastStandUsed, undefined);
    assert.equal(engine.attack(first, "player").damage, 499); assert.equal(b.lp, 1);
    engine.attack(second, "player"); assert.equal(b.lp, 0);
    const fresh = setup("last_stand"); fresh.b.lp = 500;
    assert.equal(fresh.engine._checkCost(fresh.b, { type: "payLife", value: 500 }).ok, false);
    fresh.b.takeDamage(700); assert.equal(fresh.b.lp, 0);
});

const independentCards = AI_POSTER_CARDS.filter(card => card.enabled);
test("逆流书页双方剩余牌序倒置，保留身份且不触发抽牌，独立到期后不再反转", () => {
    const { engine, a, b } = setup("deck_inversion");
    const originals = [a, b].map(p => {
        p.deck = [unit("top"), unit("middle"), unit("bottom")];
        return [...p.deck];
    });
    engine.endTurn();
    for (const [i, p] of [a, b].entries()) {
        assert.deepEqual(p.deck.map(c => c.id), ["bottom", "middle", "top"]);
        assert.equal(p.deck[0], originals[i][2]);
        assert.equal(p.hand.length, 0);
    }
    engine.endTurn(); assert.equal(a.ruleZone, null);
    assert.deepEqual(a.deck.map(c => c.id), ["top", "middle", "bottom"]);
    engine.endTurn(); assert.deepEqual(a.deck.map(c => c.id), ["top", "middle", "bottom"]);
});

test("记忆经纬交织不同长度序列；闭幕之后不禁止墓地回牌库，不产生抽牌事件", () => {
    const { state, engine, a, b } = setup("grave_weave");
    b.ruleZone = { card: createCardInstance(AI_POSTER_CARDS.find(c => c.ruleKind === "closed_grave")), activatedTurn: state.turn };
    a.deck = [unit("d0"), unit("d1")]; a.graveyard = [unit("g0"), unit("g1"), unit("g2")];
    b.deck = []; b.graveyard = [unit("bg")];
    engine.endTurn();
    assert.deepEqual(a.deck.map(c => c.id), ["d0", "g0", "d1", "g1", "g2"]);
    assert.deepEqual(b.deck.map(c => c.id), ["bg"]);
    assert.equal(a.graveyard.length + b.graveyard.length, 1); // 到期的闭幕之后正常进入墓地。
    assert.equal(a.hand.length + b.hand.length, 0);
});

test("交织与倒置并存采用固定次序，玩家席位不改变结算结果", () => {
    for (const seat of [0, 1]) {
        const { state, engine, a, b } = setup("grave_weave");
        b.ruleZone = { card: createCardInstance(AI_POSTER_CARDS.find(c => c.ruleKind === "deck_inversion")), activatedTurn: state.turn };
        state.currentPlayerIndex = seat;
        a.deck = [unit("d0"), unit("d1")]; a.graveyard = [unit("g0")];
        engine.endTurn(); assert.deepEqual(a.deck.map(c => c.id), ["d1", "g0", "d0"]);
    }
});

for (let i = 0; i < independentCards.length; i++) {
    for (let j = i + 1; j < independentCards.length; j++) {
        test(`${independentCards[i].ruleKind} + ${independentCards[j].ruleKind}：组合合法性与独立到期`, () => {
            const { state, engine, a, b } = setup(independentCards[i].ruleKind);
            engine.endTurn(); state.phase = "main_1";
            b.hand.push(createCardInstance(independentCards[j]));
            const pair = [independentCards[i].ruleKind, independentCards[j].ruleKind].sort().join("|");
            if (pair === "foreign_draw|second_volume") {
                const before = b.hand[0], life = b.lp;
                const rejected = engine.activateRule(b, 0);
                assert.equal(rejected.success, false); assert.match(rejected.message, /暂行组合未开放/);
                assert.equal(b.hand[0], before); assert.equal(b.lp, life); assert.equal(b.ruleZone, null);
                engine.endTurn(); assert.equal(a.ruleZone, null);
                return;
            }
            assert.equal(engine.activateRule(b, 0).success, true);
            assert.ok(a.ruleZone); assert.ok(b.ruleZone);
            engine.endTurn(); assert.equal(a.ruleZone, null); assert.ok(b.ruleZone);
            engine.endTurn(); assert.equal(b.ruleZone, null);
        });
    }
}

test("终幕余灯的已用席位在PvP交换座位时保持一致", () => {
    const { state, engine, a, b } = setup("last_stand"); a.monsterZone.push(unit("attacker", 2000)); b.lp = 500; state.phase = "battle";
    engine.attack(a.monsterZone[0], "player");
    const ui = { addLog() {}, render() {} }, controller = new GameController(state, engine, ui), other = setup("last_stand");
    const peer = new GameController(other.state, other.engine, ui);
    peer._applyPvpSnapshot(JSON.parse(JSON.stringify(controller._serializePvpState())));
    assert.equal(other.b.ruleZone.lastStandUsed[0], true);
    controller.dispose(); peer.dispose();
});

test("885独立ID保留，未完成效果隔离，已实现的核心操作不可重复", () => {
    assert.equal(AI_POSTER_CARDS.length, 885);
    const ready = AI_POSTER_CARDS.filter(c => c.enabled);
    assert.equal(ready.length, 55); assert.equal(new Set(ready.map(c => c.ruleCore)).size, ready.length);
    for (const card of AI_POSTER_CARDS.filter(c => !c.enabled)) {
        assert.equal(card.ruleDesignStatus, "redesign-required"); assert.equal(card.ruleKind, undefined);
    }
});
