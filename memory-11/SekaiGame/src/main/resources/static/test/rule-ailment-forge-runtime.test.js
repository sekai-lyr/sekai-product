import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { GameState, Player, createCardInstance } from "../js/model.js";
import { GameEngine } from "../js/engine.js";
import { GameController } from "../js/controller.js";
import { AI_POSTER_CARDS } from "../js/ai-poster-cards.js";
import { ALL_CARDS } from "../js/catalog.js";
import { applyAilment, ailmentStacks, ailmentValue } from "../js/status-effects.js";
import { snapshotRuleAilments, settleRuleAilmentForge } from "../js/rule-ailment-forge-runtime.js";
import { settleRuleTurnEnd } from "../js/rule-turn-runtime.js";

const unit = id => createCardInstance({ id, name: id, type: "monster", level: 3, attack: 1000, defense: 800, effects: [] });
function setup() {
    const state = new GameState(); state.players = [new Player("A", []), new Player("B", [])];
    state.turn = 2; state.phase = "main_1"; state.firstTurn = false;
    const engine = new GameEngine(state), [a, b] = state.players;
    a.ruleZone = { card: { type: "rule", ruleKind: "ailment_forge" } };
    const x = unit("x"), y = unit("y"); a.monsterZone.push(x); b.monsterZone.push(y);
    return { state, engine, a, b, x, y };
}
const apply = (engine, player, source, target, action, stacks = 1) => engine._executeEffect(player, source,
    { type: "themedAction", action, params: { stacks, damage: 100 } }, target);

test("双方六种不同异常组合均可转化为原生蓄力，不支付LP和技能次数", () => {
    const kinds = ["burn", "venom", "bleed", "curse"], actions = { burn: "ignite", venom: "venom", bleed: "bleed", curse: "curse" };
    for (const seat of [0, 1]) for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
        const { state, engine, x, y } = setup(), owner = state.players[seat], target = seat ? y : x, caster = state.players[1 - seat];
        applyAilment(target, kinds[i], 1, 100);
        apply(engine, caster, unit("source"), target, actions[kinds[j]]);
        assert.equal(target.themedState.charges, 1); assert.equal(target.currentAttack, 1200);
        assert.equal(ailmentStacks(target, kinds[i]), 0); assert.equal(ailmentStacks(target, kinds[j]), 0);
        assert.equal(ailmentValue(target, kinds[i]), 0); assert.equal(owner.lp, 8000); assert.equal(target.oncePerTurnUsed, false);
    }
});

test("固定顺序反复转换，原生三蓄力上限处保留剩余异常", () => {
    const { state, engine, x } = setup();
    for (const kind of ["burn", "venom", "bleed", "curse"]) applyAilment(x, kind, 3, 100);
    // Existing pairs alone do not react; create one actual net increase after the snapshot.
    x.themedState.statuses.burn = 2;
    const before = snapshotRuleAilments(state); applyAilment(x, "burn"); settleRuleAilmentForge(engine, before);
    assert.equal(x.themedState.charges, 3); assert.equal(x.currentAttack, 1600);
    assert.equal(ailmentStacks(x, "burn"), 0); assert.equal(ailmentStacks(x, "venom"), 0);
    assert.equal(ailmentStacks(x, "bleed"), 3); assert.equal(ailmentStacks(x, "curse"), 3);
    apply(engine, state.players[1], unit("source"), x, "bleed");
    assert.equal(ailmentStacks(x, "bleed"), 3); assert.equal(x.themedState.charges, 3);
});

test("无净增、无关效果、发动前旧异常、里侧和新登场实例不触发", () => {
    for (const mode of ["unrelated", "cap", "hidden", "new", "generation", "removed"]) {
        const { state, engine, a, b, x } = setup(); applyAilment(x, "burn", 3, 100); applyAilment(x, "venom", 1, 100);
        if (mode === "unrelated") { engine._executeEffect(a, x, { type: "healPlayer", value: 100 }); }
        else {
            if (mode === "hidden") x.faceUp = false;
            const before = snapshotRuleAilments(state);
            if (mode === "new") { a.monsterZone.splice(0, 1); const replacement = unit("new"); applyAilment(replacement, "burn"); applyAilment(replacement, "venom"); a.monsterZone.push(replacement); }
            else { applyAilment(x, "burn"); if (mode !== "cap") applyAilment(x, "venom"); }
            if (mode === "generation") x.fieldGeneration = (x.fieldGeneration || 0) + 1;
            if (mode === "removed") a.monsterZone.splice(0, 1);
            settleRuleAilmentForge(engine, before);
        }
        assert.equal(x.themedState.charges || 0, 0, mode); assert.equal(a.lp, mode === "unrelated" ? 8050 : 8000); assert.equal(b.lp, 8000);
    }
});

test("规则到期停止转化，已经获得的蓄力可由原有电磁炮技能正常消耗并移除提升", () => {
    const { engine, a, b, x, y } = setup(); applyAilment(x, "burn", 2, 100);
    apply(engine, b, y, x, "venom", 2); assert.equal(x.themedState.charges, 2); assert.equal(x.currentAttack, 1400);
    a.ruleZone = null;
    engine._executeEffect(a, x, { type: "themedAction", action: "railgun" }, y);
    assert.equal(x.themedState.charges, 0); assert.equal(x.currentAttack, 1000); assert.equal(a.lp, 7300); assert.ok(b.banished.includes(y));
    applyAilment(x, "burn"); apply(engine, b, unit("source"), x, "venom");
    assert.equal(x.themedState.charges, 0); assert.equal(ailmentStacks(x, "venom"), 1);
});

test("静默不阻止规则自动转化，单次敌方干扰不会因转化再丢手牌", () => {
    const { engine, a, b, x, y } = setup(); x.effectDisruptor = true; a.ruleZone.card.ruleKind = "silent";
    b.ruleZone = { card: { ruleKind: "ailment_forge" } }; b.hand.push(unit("discard1"), unit("keep"));
    applyAilment(x, "burn"); apply(engine, b, y, x, "venom");
    assert.equal(x.themedState.charges, 1); assert.equal(b.hand.length, 1); assert.equal(b.graveyard.length, 1);
});

test("涟漪传播的双异常在传播快照之后统一转化，不反向改变来源快照", () => {
    const { engine, a, b, x, y } = setup(); b.ruleZone = { card: { ruleKind: "ailment_ripple" } };
    const source = unit("source"); a.monsterZone.push(source); applyAilment(source, "burn", 1, 100); applyAilment(source, "venom", 1, 200);
    settleRuleTurnEnd(engine);
    assert.equal(x.themedState.charges, 1); assert.equal(x.currentAttack, 1200);
    assert.equal(source.themedState.charges || 0, 0); assert.equal(y.themedState?.charges || 0, 0);
    assert.equal(ailmentStacks(source, "burn"), 1); assert.equal(ailmentStacks(source, "venom"), 1);
});

test("从手牌和盖放发动的真实魔法使用相同转换检查，禁止发动不增加资源", () => {
    for (const set of [false, true]) {
        const { engine, a, b, y } = setup(); applyAilment(y, "burn", 1, 100);
        const spell = createCardInstance({ id: "test-venom", type: "spell", effects: [{ type: "themedAction", trigger: "manual", action: "venom", target: "enemy_monster" }] });
        if (set) { spell.faceDown = true; spell.canActivate = true; spell.setTurn = 0; a.spellTrapZone.push(spell); }
        else a.hand.push(spell);
        const result = set ? engine.activateSetSpell(a, spell, y) : engine.activateSpell(a, 0, y);
        assert.equal(result.success, true, JSON.stringify(result)); assert.equal(y.themedState.charges, 1); assert.equal(a.lp, 8000); assert.equal(b.lp, 8000);
    }
    const { engine, a, b, y } = setup(); b.ruleZone = { card: { ruleKind: "no_spells" } }; applyAilment(y, "burn");
    const spell = createCardInstance({ id: "denied", type: "spell", effects: [{ type: "themedAction", trigger: "manual", action: "venom", target: "enemy_monster" }] }); a.hand.push(spell);
    assert.equal(engine.activateSpell(a, 0, y).success, false); assert.equal(a.hand[0], spell); assert.equal(y.themedState.charges || 0, 0);
});

test("PvP恢复同一份异常、蓄力和原生增益，恢复后继续转化而不重新收取费用", () => {
    const local = setup(), remote = setup();
    const rule = AI_POSTER_CARDS.find(card => card.ruleKind === "ailment_forge");
    local.y = createCardInstance(ALL_CARDS.find(card => card.id === "water_009")); local.b.monsterZone = [local.y];
    const baseAttack = local.y.currentAttack;
    local.a.ruleZone = { card: createCardInstance(rule), expiresAtTurn: 3 }; applyAilment(local.y, "burn", 2, 100);
    apply(local.engine, local.a, local.x, local.y, "venom");
    const ui = { addLog() {}, render() {} }, controller = new GameController(local.state, local.engine, ui), peer = new GameController(remote.state, remote.engine, ui);
    peer._applyPvpSnapshot(JSON.parse(JSON.stringify(controller._serializePvpState())));
    const holder = remote.state.players.find(player => player.monsterZone.some(card => card.instanceId === local.y.instanceId));
    const target = holder.monsterZone.find(card => card.instanceId === local.y.instanceId), caster = remote.state.players.find(player => player !== holder);
    assert.equal(target.themedState.charges, 1); assert.equal(target.currentAttack, baseAttack + 200); assert.equal(ailmentStacks(target, "burn"), 1);
    apply(remote.engine, caster, caster.monsterZone[0], target, "venom"); assert.equal(target.themedState.charges, 2); assert.equal(target.currentAttack, baseAttack + 400);
    controller.dispose(); peer.dispose();
});

test("服务器真实卡池魔法双方对称施加异常并转换，盖放路径一致，原生增益保留", () => {
    const rule = AI_POSTER_CARDS.find(card => card.ruleKind === "ailment_forge");
    const invoke = request => JSON.parse(execFileSync(process.execPath, [fileURLToPath(new URL("../scripts/backend-rule-resolver.mjs", import.meta.url))], { encoding: "utf8", input: JSON.stringify(request) }));
    for (const seat of [0, 1]) for (const set of [false, true]) {
        const players = [{ ruleZone: { card: { id: rule.id } } }, {}];
        players[seat][set ? "spellTrapZone" : "hand"] = [{ id: "nc_sp_ss_001", instanceId: "spell", canActivate: true, faceDown: set, setTurn: 0 }];
        players[1 - seat].monsterZone = [{ id: "water_009", instanceId: "target", themedState: { statuses: { burn: 1 }, burnDamage: 100 } }];
        const result = invoke({ ruleId: rule.id, state: { turn: 2, phase: "main_1", currentPlayerIndex: seat, players }, action: { type: set ? "activateSetSpell" : "activateSpell", instanceId: "spell", targetId: "target" } });
        assert.equal(result.result.success, true, JSON.stringify(result)); const target = result.state.players[1 - seat].monsterZone[0];
        assert.equal(target.themedState.charges, 1); assert.equal(ailmentStacks(target, "burn"), 0); assert.equal(ailmentStacks(target, "venom"), 0);
        assert.equal(target.permanentBuffs.filter(buff => buff.source === "themedCharge").length, 1);
        assert.equal(result.state.players[seat].lp, 8000); assert.equal(result.authoritativeSession, false);
    }
});

test("AI实际选择目标并发动魔法，执行与玩家相同的异常转换规则", () => {
    const { state, engine, a, b, x } = setup(); state.currentPlayerIndex = 1; applyAilment(x, "burn", 2, 100);
    const spell = createCardInstance(ALL_CARDS.find(card => card.id === "nc_sp_ss_001")); b.hand.push(spell);
    const controller = new GameController(state, engine, { addLog() {}, render() {} });
    const result = controller._executeAiPlayAction({ kind: "spell", instanceId: spell.instanceId }, { visuals: false });
    assert.equal(result.success, true, JSON.stringify(result)); assert.equal(x.themedState.charges, 1);
    assert.equal(ailmentStacks(x, "burn"), 1); assert.equal(x.currentAttack, 1200); assert.equal(a.lp, 8000); assert.equal(b.lp, 8000); controller.dispose();
});
