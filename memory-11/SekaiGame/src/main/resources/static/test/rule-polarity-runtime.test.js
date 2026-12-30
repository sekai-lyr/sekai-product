import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { GameState, Player, createCardInstance } from "../js/model.js";
import { GameEngine } from "../js/engine.js";
import { GameController } from "../js/controller.js";
import { AI_POSTER_CARDS } from "../js/ai-poster-cards.js";
import { applyAilment } from "../js/status-effects.js";

const definition = kind => AI_POSTER_CARDS.find(card => card.enabled && card.ruleKind === kind);
const unit = (id, attack = 1000, defense = 500) => createCardInstance({ id, name: id, type: "monster", level: 3, attack, defense, effects: [] });
function setup(kind) {
    const state = new GameState(); state.players = [new Player("A", []), new Player("B", [])];
    state.turn = 2; state.phase = "main_1"; state.currentPlayerIndex = 0; state.firstTurn = false;
    const engine = new GameEngine(state), [a, b] = state.players;
    a.hand.push(createCardInstance(definition(kind))); assert.equal(engine.activateRule(a, 0).success, true);
    return { state, engine, a, b };
}

test("越界借阅对双方模型与引擎抽牌入口生效，只取对手牌库一次且不改变实例身份", () => {
    const { engine, a, b } = setup("foreign_draw");
    const own = unit("own"), other = unit("other"); a.deck.push(own); b.deck.push(other);
    assert.equal(a.drawCard().card, other); assert.equal(a.hand[0], other); assert.equal(a.deck[0], own);
    assert.equal(engine.drawCard(b).card, own); assert.equal(b.hand[0], own);
    assert.equal(a.deck.length, 0); assert.equal(b.deck.length, 0);
    a.deck.push(unit("unused-own-card")); assert.equal(engine.drawCard(a).deckOut, true);
    assert.equal(a.deck.length, 1); assert.equal(b.deckOut, false);
});

test("越界借阅与帷幕后勤依实际抽牌者盖放，不把卡送到牌库原持有者后场", () => {
    const { state, engine, a, b } = setup("foreign_draw");
    b.ruleZone = { card: createCardInstance(definition("backstage_supply")), activatedTurn: state.turn };
    const supply = createCardInstance({ id: "supply", name: "supply", type: "spell", effects: [] });
    b.deck.push(supply); a.deck.push(unit("own"));
    assert.equal(engine.drawCard(a).destination, "spellTrapZone");
    assert.equal(a.spellTrapZone[0], supply); assert.equal(a.hand.length, 0); assert.equal(b.spellTrapZone.length, 0);
    assert.equal(engine.drawCard(b).card.id, "own"); assert.equal(b.hand.length, 1);
});

test("越界借阅与轮转手札先抽再轮转，原手牌归自己牌库，新抽牌仍来自对手", () => {
    const { state, engine, a, b } = setup("foreign_draw");
    b.ruleZone = { card: createCardInstance(definition("hand_wheel")), activatedTurn: state.turn };
    a.hand.push(unit("h0"), unit("h1")); a.deck.push(unit("own"));
    b.deck.push(...Array.from({ length: 6 }, (_, i) => unit(`b${i}`)));
    engine.startTurn();
    assert.deepEqual(a.hand.map(card => card.id), ["b1", "b2", "b3"]);
    assert.deepEqual(a.deck.map(card => card.id), ["own", "h0", "h1", "b0"]);
    assert.deepEqual(b.deck.map(card => card.id), ["b4", "b5"]);
});

test("暂行冲突在两种发动顺序下都先拦截，卡牌、LP与槽位不消耗，到期后可发动", () => {
    for (const [first, second] of [["foreign_draw", "second_volume"], ["second_volume", "foreign_draw"]]) {
        const { state, engine, a, b } = setup(first); engine.endTurn(); state.phase = "main_1";
        const pending = createCardInstance(definition(second)); b.hand.push(pending); const lp = b.lp;
        assert.equal(engine.canPlayEffect(b, pending).canPlay, false);
        const rejected = engine.activateRule(b, 0);
        assert.equal(rejected.success, false); assert.match(rejected.message, /暂行组合未开放/);
        assert.equal(b.hand[0], pending); assert.equal(b.lp, lp); assert.equal(b.ruleZone, null); assert.ok(a.ruleZone);
        engine.endTurn(); engine.endTurn(); state.phase = "main_1";
        assert.equal(engine.activateRule(b, 0).success, true); assert.equal(b.lp, lp);
    }
});

test("苦药逆律覆盖双方直接治疗及自动效果，剧毒先减半，不经战斗记债或保命", () => {
    const { state, engine, a, b } = setup("bitter_medicine");
    const poisoned = unit("poisoned"); applyAilment(poisoned, "venom", 1, 0); a.monsterZone.push(poisoned);
    a.lp = 1000; a.heal(501); assert.equal(a.lp, 750);
    b.lp = 2000; b.maxLp = 2000; b.heal(100); assert.equal(b.lp, 1900);
    const healer = unit("healer"); healer.effects = [{ type: "healPlayer", trigger: "onTurnEnd", value: 100 }]; a.monsterZone.push(healer);
    engine.endTurn(); assert.equal(a.lp, 700);
    b.ruleZone = { card: createCardInstance(definition("last_stand")), activatedTurn: state.turn };
    b.lp = 500; b.heal(500); assert.equal(b.lp, 0); assert.equal(b.ruleZone.lastStandUsed, undefined);
});

test("苦药不转化LP支付或总量重新分配，悬置伤口不延期治疗伤害", () => {
    const { state, engine, a, b } = setup("bitter_medicine");
    b.ruleZone = { card: createCardInstance(definition("damage_escrow")), activatedTurn: state.turn };
    assert.equal(engine._checkCost(a, { type: "payLife", value: 300 }).ok, true); assert.equal(a.lp, 7700);
    a.heal(100); assert.equal(a.lp, 7600); assert.equal(b.ruleZone.damageDebts, undefined);
    b.ruleZone.card = createCardInstance(definition("shared_vitality")); a.lp = 1000; b.lp = 3000;
    engine.endTurn(); assert.equal(a.lp, 2000); assert.equal(b.lp, 2000);
});

const battles = [
    { attack: 100, opposing: 2000, position: "attack", damage: 1900, to: "defender", target: true, self: false },
    { attack: 2000, opposing: 100, position: "attack", damage: 1900, to: "attacker", target: false, self: true },
    { attack: 100, opposing: 2000, position: "defense", damage: 0, to: null, target: true, self: false },
    { attack: 100, opposing: 2000, position: "defense", piercing: true, damage: 1900, to: "defender", target: true, self: false },
    { attack: 2000, opposing: 100, position: "defense", damage: 1900, to: "attacker", target: false, self: false },
    { attack: 1000, opposing: 1000, position: "attack", damage: 0, to: null, target: true, self: true },
    { attack: 0, opposing: 0, position: "attack", damage: 0, to: null, target: false, self: false },
    { attack: 1000, opposing: 1000, position: "defense", damage: 0, to: null, target: false, self: false },
];
for (const row of battles) {
    test(`低声制胜预览等于结算：${row.attack} 对 ${row.position} ${row.opposing} 贯穿=${!!row.piercing}`, () => {
        const { state, engine, a, b } = setup("low_power_wins");
        const attacker = unit("attacker", row.attack), target = unit("target", row.opposing, row.opposing);
        attacker.canAttack = true; attacker.piercingDamage = !!row.piercing; target.position = row.position;
        a.monsterZone.push(attacker); b.monsterZone.push(target); state.phase = "battle";
        const preview = engine.predictBattle(attacker, target), result = engine.attack(attacker, target);
        assert.equal(result.success, true); assert.equal(result.damage, row.damage); assert.equal(preview.damage, result.damage);
        assert.equal(preview.targetDestroyed, row.target); assert.equal(preview.attackerDestroyed, row.self);
        assert.equal(b.graveyard.includes(target), row.target); assert.equal(a.graveyard.includes(attacker), row.self);
        assert.equal(result.damageTo, row.to);
        assert.equal(attacker.attack, row.attack); assert.equal(target.defense, row.opposing);
    });
}

test("低声制胜与倒置天平可叠加；抗性保留，直接攻击仍按有效攻击力造成伤害", () => {
    const { state, engine, a, b } = setup("low_power_wins");
    b.ruleZone = { card: createCardInstance(definition("reverse_scale")), activatedTurn: state.turn };
    const attacker = unit("attacker", 500, 50), target = unit("target", 100, 2000);
    attacker.canAttack = true; target.cannotBeDestroyedByBattle = true;
    a.monsterZone.push(attacker); b.monsterZone.push(target); state.phase = "battle";
    assert.equal(engine.predictBattle(attacker, target).damage, 1950);
    assert.equal(engine.attack(attacker, target).damage, 1950); assert.equal(b.monsterZone[0], target);
    b.monsterZone = []; attacker.canAttack = true; attacker.attacksMadeThisTurn = 0;
    assert.equal(engine.attack(attacker, "player").damage, 50);
});

test("新抽牌和治疗钩子不进入JSON，换座后对正确玩家生效，到期与退出后恢复", () => {
    const local = setup("foreign_draw"); local.b.ruleZone = { card: createCardInstance(definition("bitter_medicine")), activatedTurn: local.state.turn };
    local.a.deck.push(unit("own")); local.b.deck.push(unit("other"));
    const ui = { render() {}, addLog() {} }, controller = new GameController(local.state, local.engine, ui);
    const json = JSON.stringify(controller._serializePvpState()); assert.doesNotMatch(json, /_onRuleDrawSource|_onRuleHealing/);
    const remote = setup("foreign_draw"), peer = new GameController(remote.state, remote.engine, ui);
    peer._applyPvpSnapshot(JSON.parse(json));
    assert.equal(remote.b.drawCard().card.id, "other"); remote.a.heal(100); assert.equal(remote.a.lp, 7900);
    controller.dispose(); peer.dispose(); assert.equal(remote.a._onRuleHealing, undefined);
    remote.a.heal(100); assert.equal(remote.a.lp, 8000);
});

const invoke = payload => JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/backend-rule-resolver.mjs", import.meta.url))], { input: JSON.stringify(payload), encoding: "utf8" }));

test("服务器执行跨玩家抽牌、治疗反转及低数值胜利，拒绝原始状态中的冲突组合", () => {

    const foreign = definition("foreign_draw");
    const drawn = invoke({ ruleId: foreign.id, state: { players: [{ ruleZone: { card: { id: foreign.id } }, deck: ["water_007"] }, { deck: ["water_009"] }] }, action: { type: "draw" } });
    assert.equal(drawn.success, true, JSON.stringify(drawn)); assert.equal(drawn.state.players[0].hand[0].id, "water_009");
    assert.equal(drawn.state.players[0].deck[0].id, "water_007"); assert.equal(drawn.state.players[1].deck.length, 0);
    const bitter = definition("bitter_medicine");
    const healed = invoke({ ruleId: bitter.id, state: { phase: "main_1", players: [{ ruleZone: { card: { id: bitter.id } }, hand: [{ id: "nc_sp_ss_005", instanceId: "chorus" }], deck: ["water_007"], monsterZone: ["water_007", "ygo_n_89631139", "ygo_n_46986414", "ygo_n_91152256"] }, {}] }, action: { type: "activateSpell", instanceId: "chorus" } });
    assert.equal(healed.success, true, JSON.stringify(healed)); assert.equal(healed.result.success, true);
    assert.equal(healed.state.players[0].lp, 7350);
    const low = definition("low_power_wins");
    const battle = invoke({ ruleId: low.id, state: { turn: 2, phase: "battle", players: [{ ruleZone: { card: { id: low.id } }, monsterZone: [{ id: "water_007", instanceId: "a", currentAttack: 50, canAttack: true }] }, { monsterZone: [{ id: "water_009", instanceId: "b", currentAttack: 2000 }] }] }, action: { type: "attack", attackerId: "a", targetId: "b" } });
    assert.equal(battle.success, true, JSON.stringify(battle)); assert.equal(battle.result.damage, 1950);
    assert.equal(battle.state.players[1].monsterZone.length, 0); assert.equal(battle.state.players[1].lp, 6050);
    const rejected = invoke({ ruleId: foreign.id, state: { players: [{ ruleZone: { card: { id: foreign.id } } }, { ruleZone: { card: { id: definition("second_volume").id } } }] }, action: { type: "draw" } });
    assert.equal(rejected.success, false); assert.match(rejected.error, /暂行组合未开放/);
});

test("服务端按全局回合拒绝首攻，缺失或矛盾的首回合标志不能放行", () => {
    const ruleId = definition("bitter_medicine").id;
    for (const [turn, firstTurn] of [[1,true], [1,false], [1,undefined], [2,false]]) {
        const response = invoke({ ruleId, state: { turn, firstTurn, phase: "battle", players: [
            { hand: [ruleId], monsterZone: [{ id: "ygo_n_91152256", instanceId: "m", position: "attack", faceUp: true, canAttack: true }] }, {}
        ] }, action: { type: "attack", attackerId: "m", targetId: "player" } });
        assert.equal(response.result.success, turn === 2);
        assert.equal(response.state.players[1].lp, turn === 2 ? 6600 : 8000);
    }
});
