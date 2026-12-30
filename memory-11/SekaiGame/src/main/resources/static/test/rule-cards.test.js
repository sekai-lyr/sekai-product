import test from "node:test";
import assert from "node:assert/strict";
import { GameState, Player, createCardInstance } from "../js/model.js";
import { GameEngine } from "../js/engine.js";
import { RULE_SAMPLES, hasRule } from "../js/rule-cards.js";
import { GameController } from "../js/controller.js";
import { ALL_CARDS } from "../js/catalog.js";
import { getStrategyDeck } from "../js/strategy-decks.js";
import { validateDeck } from "../js/deck.js";
import { validateCardData } from "../js/cards.js";
import { catalogCardHtml } from "../js/card-view.js";
import { GameUI } from "../js/ui.js";

function setup() {
    const s = new GameState();
    s.players = [new Player("A", []), new Player("B", [])];
    s.turn = 2; s.phase = "main_1"; s.currentPlayerIndex = 0;
    return { s, e: new GameEngine(s), a: s.players[0], b: s.players[1] };
}

test("规则卡仅PR稀有度，实例与卡面不补元素、种族、星级、攻防", () => {
    const { e, a } = setup();
    const card = createCardInstance({ ...RULE_SAMPLES[0], attribute: "dark", race: "spellcaster", level: 8, attack: 3000, defense: 2500 });
    e.resetFieldCard(card); a._recalcCardStats(card);
    assert.equal(card.rarity, "PR");
    for (const key of ["attribute", "element", "race", "member", "level", "attack", "defense", "health", "currentAttack", "currentDefense", "currentHealth", "cost"]) {
        assert.equal(Object.hasOwn(card, key), false, key);
    }
    const html = GameUI.prototype.cardHTML.call({ _esc: value => String(value) }, card);
    assert.match(html, /PR/);
    assert.doesNotMatch(html, /card-element-badge|card-cost|stat-atk|stat-def|elem-dark/);
    assert.doesNotMatch(catalogCardHtml(card), /data-attribute=|data-member=|ATK |DEF /);
});
function activate(e, p, kind) {
    p.hand.push(createCardInstance(RULE_SAMPLES.find(c => c.ruleKind === kind)));
    return e.activateRule(p, p.hand.length - 1);
}
function monster() {
    return createCardInstance({ id: "manual", type: "monster", attack: 1000, defense: 1000, effects: [
        { trigger: "manual", type: "drawCards", value: 1, cost: { type: "payLife", value: 500 }, oncePerTurn: true },
        { trigger: "onTurnEnd", type: "healPlayer", value: 100 },
    ] });
}

test("双规则独立到期，结束阶段自动效果仍受当时生效规则约束", () => {
    const { s, e, a, b } = setup();
    assert.equal(activate(e, a, "silent").success, true);
    e.endTurn(); s.phase = "main_1";
    assert.equal(hasRule(s, "silent"), true);
    assert.equal(activate(e, b, "no_spells").success, true);
    let observed;
    e.eventBus.on("onTurnEnd", () => { observed = [hasRule(s, "silent"), hasRule(s, "no_spells")]; });
    e.endTurn();
    assert.deepEqual(observed, [true, true]);
    assert.equal(a.ruleZone, null); assert.ok(b.ruleZone);
    assert.equal(a.graveyard[0].type, "rule");
    e.endTurn(); assert.equal(b.ruleZone, null);
});

test("双方主动技能直接调用、AI预检均拦截，不扣费用或次数；自动触发仍生效", () => {
    const { s, e, a, b } = setup();
    activate(e, a, "silent");
    for (const [index, p] of [a, b].entries()) {
        s.currentPlayerIndex = index; s.phase = "main_1";
        const c = monster(); p.monsterZone.push(c); p.lp = 4000;
        p.deck.push(createCardInstance({ id: "draw", type: "spell" }));
        assert.equal(e.getMonsterEffectAvailability(p, c, 0).canActivate, false);
        assert.equal(e.triggerAllEffects(p, c, "manual"), null);
        assert.equal(e.triggerEffect(p, c), null);
        assert.equal(p.lp, 4000); assert.equal(c.oncePerTurnUsed, false); assert.equal(p.hand.length, 0);
        e.triggerAllEffects(p, c, "onTurnEnd"); assert.equal(p.lp, 4100);
    }
});

test("素色舞台禁止手牌及盖放魔法，允许盖放，保留已有场地", () => {
    const { s, e, a, b } = setup();
    activate(e, a, "no_spells");
    for (const [index, p] of [a, b].entries()) {
        s.currentPlayerIndex = index; s.phase = "main_1";
        const c = createCardInstance({ id: "spell", type: "spell", effects: [{ trigger: "manual", type: "drawCards", value: 1, cost: { type: "payLife", value: 500 } }] });
        p.hand.push(c); const lp = p.lp;
        const field = { id: "existing-field" }; p.fieldZone = field;
        assert.equal(e.canPlayEffect(p, c).canPlay, false);
        assert.equal(e.activateSpell(p, 0).success, false);
        assert.equal(p.hand[0], c); assert.equal(p.lp, lp); assert.equal(p.graveyard.length, 0);
        assert.equal(e.setCard(p, 0).success, true);
        assert.equal(e.activateSetSpell(p, c).success, false);
        assert.equal(c.faceDown, true); assert.equal(p.fieldZone, field);
    }
});

test("重复、占槽和错误时机在消耗前拦截；终局与新对局不遗留限制", () => {
    const { s, e, a, b } = setup();
    activate(e, a, "silent");
    const lp = a.lp;
    assert.equal(activate(e, a, "no_spells").success, false);
    s.currentPlayerIndex = 1;
    assert.equal(activate(e, b, "silent").success, false);
    s.phase = "battle";
    assert.equal(activate(e, b, "no_spells").success, false);
    assert.equal(a.lp, lp); assert.equal(b.hand.length, 2);
    s.gameOver = true; assert.equal(hasRule(s, "silent"), false);
    assert.equal(hasRule(setup().s, "silent"), false);
});

test("独奏只记录生效后的不同角色，非法攻击不记账，额外攻击仍可用", () => {
    const { s, e, a } = setup(); s.firstTurn = false;
    const one = monster(), two = monster();
    one.canAttack = two.canAttack = true; one.doubleAttackThisTurn = true;
    a.monsterZone.push(one, two);
    s.phase = "battle"; assert.equal(e.attack(two, "player").success, true);
    s.phase = "main_1"; activate(e, a, "solo"); s.phase = "battle";
    assert.equal(e.attack(one, {}).success, false);
    assert.equal(e.attack(one, "player").success, true);
    assert.equal(e.attack(one, "player").success, true);
    two.canAttack = true; two.attacksMadeThisTurn = 0;
    assert.equal(e.attack(two, "player").success, false);
    e.resetFieldCard(one); one.canAttack = true; one.doubleAttackThisTurn = true;
    assert.equal(e.attack(one, "player").success, false);
    s.turn++; one.canAttack = true;
    assert.equal(e.attack(one, "player").success, true);
});

test("合法攻击被陷阱无效仍占独奏名额", () => {
    const { s, e, a, b } = setup(); s.firstTurn = false;
    activate(e, a, "solo"); s.phase = "battle";
    const one = monster(), two = monster(); one.canAttack = two.canAttack = true;
    a.monsterZone.push(one, two);
    const trap = createCardInstance({ id: "cancel", type: "trap", effects: [{ trigger: "onAttacked", type: "cannotAttack" }] });
    trap.faceDown = trap.canActivate = true; b.spellTrapZone.push(trap);
    assert.equal(e.attack(one, "player").attackCanceled, true);
    assert.equal(e.attack(two, "player").success, false);
});

function spell(effects = [{ trigger: "manual", type: "healPlayer", value: 100 }]) {
    return createCardInstance({ id: "test-spell", type: "spell", effects });
}

test("等价入场与原LP费用联合预检，选择目标与重复提交不重复扣费", () => {
    const { s, e, a, b } = setup(); activate(e, a, "spell_toll");
    a.lp = 800;
    const c = spell([{ trigger: "manual", type: "damageTarget", value: 100, cost: { type: "payLife", value: 500 } }]);
    a.hand.push(c); const target = monster(); b.monsterZone.push(target);
    assert.equal(e.activateSpell(a, 0, target).success, false); assert.equal(a.lp, 800);
    a.lp = 801;
    assert.equal(e.activateSpell(a, 0).needsTarget, true); assert.equal(a.lp, 801);
    assert.equal(e.activateSpell(a, 0, {}).success, false); assert.equal(a.lp, 801);
    s.phase = "target_select";
    assert.equal(e.activateSpell(a, 0, target).success, true); assert.equal(a.lp, 1);
    assert.equal(e.activateSpell(a, 0, target).success, false); assert.equal(a.lp, 1);
});

test("等价入场对双方生效，翻开盖放不收费，素色优先且不扣费", () => {
    const { s, e, a, b } = setup(); activate(e, a, "spell_toll");
    for (const [index, p] of [a, b].entries()) {
        s.currentPlayerIndex = index; s.phase = "main_1"; p.lp = 1000;
        const c = spell(); p.hand.push(c);
        assert.equal(e.activateSpell(p, 0).success, true); assert.equal(p.lp, 800);
        const set = spell(); set.faceDown = true; set.setTurn = 0; p.spellTrapZone.push(set);
        assert.equal(e.activateSetSpell(p, set).success, true); assert.equal(p.lp, 900);
    }
    activate(e, b, "no_spells"); a.hand.push(spell());
    s.currentPlayerIndex = 0; const lp = a.lp;
    assert.equal(e.activateSpell(a, 0).success, false); assert.equal(a.lp, lp);
});

test("闭幕覆盖主动、自动与魔法，复合效果保留合法部分，墓地回卡组仍可用", () => {
    const { s, e, a, b } = setup(); activate(e, a, "closed_grave");
    for (const [index, p] of [a, b].entries()) {
        s.currentPlayerIndex = index; s.phase = "main_1";
        const dead = monster(); p.graveyard.push(dead);
        const c = spell([{ trigger: "manual", type: "reviveToHand", cost: { type: "payLife", value: 500 } }]);
        p.hand.push(c); const lp = p.lp;
        assert.equal(e.activateSpell(p, 0, dead).success, false); assert.equal(p.lp, lp);
        c.effects.push({ trigger: "manual", type: "healPlayer", value: 100 });
        e.triggerAllEffects(p, c, "manual"); assert.equal(p.lp, Math.min(lp + 100, p.maxLp));
        const auto = monster(); auto.effects = [{ trigger: "onTurnEnd", type: "specialSummonFromGraveyard" }];
        e.triggerAllEffects(p, auto, "onTurnEnd", { selectedTarget: dead });
        assert.equal(p.graveyard.includes(dead), true); assert.equal(p.monsterZone.includes(dead), false);
        const recycle = spell([{ trigger: "manual", type: "themedAction", action: "recycle", params: { count: 1, draw: 0 } }]);
        e.triggerAllEffects(p, recycle, "manual"); assert.equal(p.graveyard.includes(dead), false);
    }
});

test("PvP JSON快照交换座位后保留规则身份、期限与独奏记录，重放快照不重复收费", () => {
    const { s, e, a, b } = setup(); s.firstTurn = false;
    activate(e, a, "solo"); s.phase = "battle";
    const attacker = monster(); attacker.canAttack = true; a.monsterZone.push(attacker); e.attack(attacker, "player");
    s.phase = "main_1"; s.currentPlayerIndex = 1; activate(e, b, "spell_toll");
    const ui = { addLog() {}, render() {} };
    const c = new GameController(s, e, ui);
    const other = setup(), peer = new GameController(other.s, other.e, ui);
    const snapshot = JSON.parse(JSON.stringify(c._serializePvpState()));
    peer._applyPvpSnapshot(snapshot); peer._applyPvpSnapshot(snapshot);
    assert.equal(other.b.ruleZone.card.ruleKind, "solo");
    assert.equal(other.a.ruleZone.card.ruleKind, "spell_toll");
    assert.equal(other.b.ruleZone.attacks[1].identity, `${attacker.instanceId}:0`);
    assert.equal(other.a.lp, b.lp);
    other.e.endTurn(); assert.equal(other.b.ruleZone, null); assert.ok(other.a.ruleZone);
    c.dispose(); peer.dispose();
});

test("AI和玩家使用相同规则检查，AI可发动规则且不选择被独奏禁止的攻击者", () => {
    const { s, e, a } = setup(); s.firstTurn = false;
    const ui = { addLog() {}, render() {} }, c = new GameController(s, e, ui);
    a.hand.push(createCardInstance(RULE_SAMPLES.find(c => c.ruleKind === "solo")));
    assert.equal(c.chooseAiMainAction()?.kind, "spell");
    assert.equal(c._executeAiPlayAction(c.chooseAiMainAction(), { visuals: false }).success, true);
    const one = monster(), two = monster(); one.canAttack = two.canAttack = true; a.monsterZone.push(one, two);
    s.phase = "battle"; e.attack(one, "player");
    assert.equal(c.chooseAiBattleAction(), null);
    c.dispose();
});

test("五张样例全部两两组合可并存，重复机制在消耗前拦截", () => {
    for (let i = 0; i < RULE_SAMPLES.length; i++) {
        for (let j = i + 1; j < RULE_SAMPLES.length; j++) {
            const { s, e, a, b } = setup();
            assert.equal(activate(e, a, RULE_SAMPLES[i].ruleKind).success, true);
            s.currentPlayerIndex = 1;
            assert.equal(activate(e, b, RULE_SAMPLES[j].ruleKind).success, true);
            assert.ok(a.ruleZone && b.ruleZone);
        }
    }
});

test("规则原型仅借用试炼可用，未完成独立玩法的ID保持隔离且不增加属性", () => {
    const deck = getStrategyDeck("rule_trial");
    assert.equal(deck.main.length, 40);
    assert.equal(validateDeck(deck, ALL_CARDS).valid, false);
    assert.equal(validateDeck(deck, ALL_CARDS.map(card => card.testOnly ? { ...card, enabled: true } : card)).valid, true);
    for (const card of ALL_CARDS.filter(card => card.type === "rule")) {
        assert.deepEqual(validateCardData(card, 0), []);
        assert.equal(card.effects.length, 0);
        assert.equal(card.enabled, !card.testOnly && card.ruleDesignStatus === "verified-independent");
    }
    assert.equal(ALL_CARDS.filter(card => card.series === "ai_poster").length, 885);
});

test("复合魔法第一段回收被禁止时仍能正式发动合法后段，不支付被禁部分费用", () => {
    const { e, a } = setup(); activate(e, a, "closed_grave"); a.lp = 4000;
    const c = spell([{ trigger: "manual", type: "reviveToHand", cost: { type: "payLife", value: 500 } }, { trigger: "manual", type: "healPlayer", value: 100 }]);
    a.hand.push(c);
    assert.equal(e.activateSpell(a, 0).success, true);
    assert.equal(a.lp, 4100);
});

test("旧卡面双击令手牌下标移位时不会误发动下一张卡或再次扣费", () => {
    const { e, a } = setup(); activate(e, a, "spell_toll"); a.lp = 1000;
    const one = spell(), two = spell(); a.hand.push(one, two);
    assert.equal(e.activateSpell(a, 0, null, one.instanceId).success, true);
    const lp = a.lp;
    assert.equal(e.activateSpell(a, 0, null, one.instanceId).success, false);
    assert.equal(a.hand[0], two); assert.equal(a.lp, lp);
});
