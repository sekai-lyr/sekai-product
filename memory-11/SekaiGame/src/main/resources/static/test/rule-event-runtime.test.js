import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { GameState, Player, createCardInstance } from "../js/model.js";
import { GameEngine } from "../js/engine.js";
import { GameController } from "../js/controller.js";
import { AI_POSTER_CARDS } from "../js/ai-poster-cards.js";

const card = kind => AI_POSTER_CARDS.find(row => row.ruleKind === kind && row.enabled);
const unit = (id, attack = 1200) => createCardInstance({ id, name: id, type: "monster", level: 3, attack, defense: 700, effects: [] });
const spell = id => createCardInstance({ id, name: id, type: "spell", effects: [{ type: "healPlayer", trigger: "manual", value: 100 }] });
function setup(kind) {
    const state = new GameState(); state.players = [new Player("A", []), new Player("B", [])];
    state.turn = 2; state.phase = "main_1"; state.firstTurn = false; state.currentPlayerIndex = 0;
    const engine = new GameEngine(state), [a, b] = state.players;
    a.hand.push(createCardInstance(card(kind)));
    assert.equal(engine.activateRule(a, 0).success, true);
    return { state, engine, a, b };
}

test("镜生剧场对双方通常召唤生效；衍生物空白、守备且不递归镜生", () => {
    const { state, engine, a, b } = setup("mirror_birth");
    for (const [seat, owner, other] of [[0, a, b], [1, b, a]]) {
        state.currentPlayerIndex = seat;
        const source = unit(`source-${seat}`); source.currentAttack = 3000;
        source.effects = [{ type: "healPlayer", trigger: "onSummon", value: 200 }];
        owner.hand.push(source);
        assert.equal(engine.normalSummon(owner, 0).success, true);
        const token = other.monsterZone.at(-1);
        assert.equal(token.isToken, true); assert.deepEqual(token.effects, []);
        assert.equal(token.attack, 1200); assert.equal(token.defense, 700);
        assert.equal(token.position, "defense"); assert.equal(token.canAttack, false);
    }
    assert.equal(a.monsterZone.length, 2); assert.equal(b.monsterZone.length, 2);
});

test("镜生不影响非法召唤、盖放或满场；衍生物破坏和弹回都消失", () => {
    const { engine, a, b } = setup("mirror_birth");
    a.hand.push(unit("source"));
    assert.equal(engine.normalSummon(a, 0, "defense").success, false);
    assert.equal(a.normalSummonUsed, false); assert.equal(b.monsterZone.length, 0);
    assert.equal(engine.normalSummon(a, 0, "defense", true).success, true);
    assert.equal(b.monsterZone.length, 0);
    a.normalSummonUsed = false; a.hand.push(unit("source2"));
    engine.normalSummon(a, 0); const token = b.monsterZone[0];
    engine._executeEffect(a, { effects: [] }, { type: "returnToHand", trigger: "manual" }, token);
    assert.equal(b.hand.length, 0); assert.equal(b.graveyard.length, 0); assert.equal(b.monsterZone.length, 0);
    a.normalSummonUsed = false; a.hand.push(unit("source3")); engine.normalSummon(a, 0);
    engine.destroyFieldMonster(b, b.monsterZone[0]); assert.equal(b.graveyard.length, 0);
    b.monsterZone = Array.from({ length: 5 }, (_, i) => unit(`full-${i}`));
    a.normalSummonUsed = false; a.hand.push(unit("source4")); engine.normalSummon(a, 0);
    assert.equal(b.monsterZone.length, 5);
});

test("纸上伤痕实际扣牌而非LP，预览不扣牌且不消耗终幕余灯", () => {
    const { state, engine, a, b } = setup("paper_wounds");
    b.ruleZone = { card: createCardInstance(card("last_stand")), activatedTurn: state.turn };
    const attacker = unit("attacker", 1201); attacker.canAttack = true; a.monsterZone.push(attacker);
    b.deck = [unit("d0"), unit("d1"), unit("d2"), unit("d3")]; b.lp = 1; state.phase = "battle";
    assert.equal(engine.predictBattle(attacker, "player").damage, 0); assert.equal(b.deck.length, 4);
    const sent = []; engine.eventBus.on("onSentToGraveyard", e => sent.push(e.sentCard.id));
    assert.equal(engine.attack(attacker, "player").damage, 0);
    assert.equal(b.lp, 1); assert.equal(b.deck.length, 1); assert.deepEqual(sent, ["d0", "d1", "d2"]);
    assert.equal(b.ruleZone.lastStandUsed, undefined);
    engine.dealBattleDamage(b, 5000); assert.equal(b.deck.length, 0); assert.equal(b.deckOut, false);
    assert.equal(engine.drawCard(b).deckOut, true);
});

test("封缄对双方手牌与盖放魔法生效，到期按原主返回同一实例，不复制已离开的卡", () => {
    const { state, engine, a, b } = setup("bottled_spell");
    const one = spell("one"), two = spell("two"); a.hand.push(one);
    assert.equal(engine.activateSpell(a, 0).success, true);
    assert.equal(a.graveyard.length, 0); assert.equal(a.banished[0], one);
    engine.endTurn(); state.phase = "main_1";
    two.faceDown = true; two.setTurn = 0; b.spellTrapZone.push(two);
    assert.equal(engine.activateSetSpell(b, two).success, true);
    assert.equal(b.banished[0], two);
    // Another legitimate effect moved the first instance before expiry.
    a.deck.push(a.banished.pop()); engine.endTurn();
    assert.equal(a.ruleZone, null); assert.equal(a.hand.length, 0);
    assert.equal(a.deck[0], one); assert.equal(b.hand[0], two); assert.equal(b.banished.length, 0);
});

test("封缄不改变场地槽、不封存禁止或取消的魔法、不提前支付费用", () => {
    const { state, engine, a, b } = setup("bottled_spell");
    const field = spell("field"); field.isFieldSpell = true;
    field.effects = [{ type: "healPlayer", trigger: "field", value: 100 }]; a.hand.push(field);
    assert.equal(engine.activateSpell(a, 0).success, true); assert.equal(a.fieldZone, field);
    assert.equal(a.banished.length, 0);
    const targetSpell = spell("target"); targetSpell.effects = [{ type: "debuffEnemyAttack", trigger: "manual", target: "enemy_monster", value: 100, cost: { type: "payLife", value: 300 } }];
    a.hand.push(targetSpell); const originalLp = a.lp;
    assert.equal(engine.activateSpell(a, 0).success, false);
    assert.equal(a.lp, originalLp); assert.equal(a.banished.length, 0); assert.equal(a.hand[0], targetSpell);
    b.ruleZone = { card: createCardInstance(card("no_spells")), activatedTurn: state.turn };
    assert.equal(engine.activateSpell(a, 0).success, false); assert.equal(a.lp, originalLp);
});

test("镜生和封缄的实例及到期归属在PvP换座恢复后保持一致", () => {
    const { state, engine, a, b } = setup("mirror_birth");
    b.ruleZone = { card: createCardInstance(card("bottled_spell")), activatedTurn: state.turn };
    a.hand.push(unit("source")); engine.normalSummon(a, 0);
    a.hand.push(spell("one")); engine.activateSpell(a, 0);
    const ui = { render() {}, addLog() {} }, local = new GameController(state, engine, ui);
    const remote = setup("mirror_birth"), peer = new GameController(remote.state, remote.engine, ui);
    peer._applyPvpSnapshot(JSON.parse(JSON.stringify(local._serializePvpState())));
    assert.equal(remote.a.monsterZone[0].ruleMirrorSourceId, "source");
    assert.equal(remote.a.monsterZone[0].isToken, true);
    assert.equal(remote.a.ruleZone.archivedSpells[0].ownerIndex, 1);
    remote.engine.endTurn();
    assert.equal(remote.b.hand[0].id, "one"); assert.equal(remote.a.hand.length, 0);
    local.dispose(); peer.dispose();
});

test("服务端镜生实例跨请求恢复不会依赖客户端伪造的效果", () => {
    const rule = card("mirror_birth");
    const invoke = payload => JSON.parse(execFileSync(process.execPath, [new URL("../scripts/backend-rule-resolver.mjs", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")], { input: JSON.stringify(payload), encoding: "utf8" }));
    const initial = { ruleId: rule.id, state: { turn: 3, phase: "main_1", players: [
        { ruleZone: { card: { id: rule.id } }, hand: [{ id: "water_007", instanceId: "source" }] }, {},
    ] }, action: { type: "summon", instanceId: "source" } };
    const first = invoke(initial); assert.equal(first.success, true, JSON.stringify(first));
    assert.equal(first.result.success, true, JSON.stringify(first.result));
    const token = first.state.players[1].monsterZone[0];
    token.effects = [{ type: "directDamage", value: 99999 }];
    const second = invoke({ ruleId: rule.id, state: first.state, action: { type: "endTurn" } });
    assert.equal(second.success, true, JSON.stringify(second));
    assert.equal(second.state.players[1].monsterZone[0].isToken, true);
    assert.deepEqual(second.state.players[1].monsterZone[0].effects, []);
});
