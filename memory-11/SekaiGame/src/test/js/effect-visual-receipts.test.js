import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { JSDOM } from "jsdom";
import { createStatusVisualQueue } from "../../main/resources/static/js/status-visual-timing.js";
import { statusVisualHtml } from "../../main/resources/static/js/card-view.js";
import * as receipts from "../../main/resources/static/js/effect-visual-receipts.js";
import { effectVisualBoard } from "../../main/resources/static/test/fixtures/effect-visual-board.js";

const controllerSource = readFileSync(new URL("../../main/resources/static/js/controller.js", import.meta.url), "utf8");
const effectsSource = readFileSync(new URL("../../main/resources/static/js/effects.js", import.meta.url), "utf8");
function observe(fixture) {
    const document = new JSDOM(`<div id="battle-screen"></div>${[0, 1].map(side => `<div id="${side ? "opponent" : "player"}-area"><div class="hp-bar-wrap"></div></div><div id="${side ? "opponent-hand" : "hand-tray"}"></div>${["deck", "graveyard"].map(zone => `<div id="${side ? "opponent" : "player"}-${zone}-pile"></div>`).join("")}${["monster", "spell-trap"].map(zone => Array.from({length: 5}, (_, i) => { const card = fixture.state.players[side][zone === "monster" ? "monsterZone" : "spellTrapZone"][i]; return `<div data-owner="${side}" data-zone="${zone}" ${card ? `data-instance-id="${card.instanceId}"` : ""}></div>`; }).join("")).join("")}`).join("")}`).window.document;
    [...document.querySelectorAll("*")].forEach((el, i) => { el.getBoundingClientRect = () => ({ left: i * 13, top: i * 7, width: 90, height: 120 }); });
    const style = { motion: "rise", color: "red", accent: "blue", label: "TEST" };
    let now = 0;
    const delayed = [];
    const statusVisualQueue = createStatusVisualQueue((play, delay) => delayed.push({ play, due: now + delay }));
    const context = vm.createContext({ ...receipts, statusVisualHtml, statusVisualQueue, showDamageNumber() {}, document, isBrowser: true, window: { innerWidth: 1200, innerHeight: 800 },
        THEMED_ACTION_VISUALS: new Proxy({}, { get: () => style }), RULE_VISUALS: new Proxy({}, { get: () => style }), THEMED_ACTION_SOUNDS: {},
        getRect: el => el?.getBoundingClientRect?.() || {left:0,top:0,width:0,height:0}, createEffectElement: tag => document.createElement(tag),
        resolveRuleTargets: (effect, origin, owner, explicit) => [{target:explicit,key:"damage"}], getDuelMotion: () => ({ particleRatio: 0, quality: "low" }), playSound() {}, showStatusMark() {}, showSkillBanner() {}, playDomainCinematic() {}, removeAfter() {}, setTimeout() {} });
    const start = effectsSource.indexOf("export function playRuleDrivenEffect(");
    const end = effectsSource.indexOf("/**", start);
    vm.runInContext(effectsSource.slice(start, end).replace("export function", "function"), context);
    const numberStart = effectsSource.indexOf("export function showDamageNumber(");
    const numberEnd = effectsSource.indexOf("/**", numberStart);
    vm.runInContext(effectsSource.slice(numberStart, numberEnd).replace("export function", "function"), context);
    const queue = [], controller = { state: fixture.state, engine: fixture.engine, disposed: false, _frame: fn => queue.push(fn) };
    const deps = { ...receipts, document, playSound() {}, playCoinFlip() {}, showDamageNumber() {}, playRuleDrivenEffect: context.playRuleDrivenEffect };
    const hookStart = controllerSource.indexOf("        clearEffectVisualReceipts();");
    const hookEnd = controllerSource.indexOf('        this.engine?.eventBus?.on?.("onDeferredSpellResolved"', hookStart);
    new Function(...Object.keys(deps), controllerSource.slice(hookStart, hookEnd)).call(controller, ...Object.values(deps));
    return { document, controller, flush: () => { while (queue.length) queue.shift()(); }, play: context.playRuleDrivenEffect,
        advance(ms) {
            const end = now + ms;
            while (true) {
                delayed.sort((a, b) => a.due - b.due);
                if (!delayed.length || delayed[0].due > end) break;
                const next = delayed.shift(); now = next.due; next.play();
            }
            now = end;
        },
    };
}
for (const owner of [0, 1]) {
    test(`实际结算对象贯穿控制器到最终特效节点，座位 ${owner}`, () => {
        const effect = { type: "debuffEnemyAttack", trigger: "manual", value: 300 };
        const f = effectVisualBoard({ id:"test", name:"test", type:"monster", effects:[effect] }, effect, owner);
        const view = observe(f);
        f.engine.triggerAllEffects(f.player, f.card, "manual");
        view.flush();
        const nodes = [...view.document.querySelectorAll(".rule-fx")];
        assert.deepEqual(nodes.map(n => n.dataset.effectTarget), [`s${1-owner}m1`]);
        assert.equal(nodes[0].dataset.effectVisualKey, "weaken");
        view.play(f.card);
        assert.equal(view.document.querySelectorAll(".rule-fx").length, 1, "旧动画入口不能重复播放");
    });
    test(`战斗强化落在守方而非陷阱，座位 ${owner}`, () => {
        const effect = {type:"buffSelfDefense", trigger:"onAttacked", value:500};
        const f = effectVisualBoard({id:"trap",name:"trap",type:"trap"}, effect, owner);
        const view = observe(f);
        f.engine.triggerAllEffects(f.player,f.card,"onAttacked",f.context); view.flush();
        assert.deepEqual([...view.document.querySelectorAll(".rule-fx")].map(n=>n.dataset.effectTarget), [`s${owner}m0`]);
    });
    test(`复合效果同时覆盖选定怪兽和己方LP，座位 ${owner}`, () => {
        const effect = {type:"damageAndHeal",trigger:"manual",value:500};
        const f = effectVisualBoard({id:"spell",name:"spell",type:"spell"},effect,owner);
        const view=observe(f), target=f.opponent.monsterZone[1];
        f.engine.triggerAllEffects(f.player,f.card,"manual",{selectedTarget:target}); view.flush();
        assert.deepEqual(new Set([...view.document.querySelectorAll(".rule-fx")].map(n=>n.dataset.effectTarget)),new Set([`s${1-owner}m1`,`player:${owner}:lp`]));
    });
    test(`清场保存离场前的全部坐标，座位 ${owner}`, () => {
        const effect={type:"destroyAllEnemyMonsters",trigger:"manual"};
        const f=effectVisualBoard({id:"clear",name:"clear",type:"spell"},effect,owner), view=observe(f);
        f.engine.triggerAllEffects(f.player,f.card,"manual");
        const receipt=receipts.getEffectVisualReceipt(f.card,effect);
        const old=receipt.targets.filter(t=>t.recipient.zone==="monsterZone");
        assert.equal(old.length,2); const rects=old.map(t=>t.target.getBoundingClientRect().left);
        view.document.querySelectorAll('[data-zone="monster"]').forEach(el=>el.remove());
        view.flush(); assert.deepEqual(old.map(t=>t.target.getBoundingClientRect().left),rects);
        assert.equal(view.document.querySelectorAll(".rule-fx").length,2);
    });
    test(`无变化不命中，未触发的效果不播放，座位 ${owner}`, () => {
        const effect={type:"destroyTarget",trigger:"manual"};
        const f=effectVisualBoard({id:"empty",name:"empty",type:"spell"},effect,owner),view=observe(f);
        f.opponent.monsterZone=[];
        f.engine.triggerAllEffects(f.player,f.card,"manual");view.flush();
        assert.equal(view.document.querySelectorAll(".rule-fx").length,0);
        assert.equal(view.play({...f.card,effects:[{type:"healPlayer",trigger:"onDestroyed"}]}),false);
    });
}
test("循环来源引用不破坏保护效果记录；发动批次清除旧目标",()=>{
    const effect={type:"targetProtect",trigger:"manual",value:500};
    const f=effectVisualBoard({id:"protect",name:"protect",type:"monster"},effect),view=observe(f);
    f.engine.triggerAllEffects(f.player,f.card,"manual");view.flush();
    assert.ok(receipts.getEffectVisualReceipt(f.card,effect).targets.length);
    f.engine.triggerAllEffects(f.player,f.card,"onDestroyed");
    assert.equal(receipts.getEffectVisualReceipt(f.card,effect),undefined);
});
test("超电磁炮主演出选择实际敌方目标而非自身费用",()=>{
    const effect={type:"themedAction",action:"railgun",trigger:"manual"};
    const f=effectVisualBoard({id:"railgun",name:"railgun",type:"monster"},effect),view=observe(f);
    f.engine.triggerAllEffects(f.player,f.card,"manual");view.flush();
    assert.equal(receipts.effectPerformanceTarget(f.card)?.dataset.instanceId,"s1m1");
});

test("联机按发送端真实对象翻转座位，不重新猜选目标",()=>{
    const effect={type:"themedAction",action:"railgun",trigger:"manual"};
    const f=effectVisualBoard({id:"remote",name:"remote",type:"monster"},effect,1),view=observe(f);
    const methodStart=controllerSource.indexOf("    _captureRemoteEffectVisuals(action) {");
    const methodEnd=controllerSource.indexOf("    _captureRemoteVisual(action) {",methodStart);
    const method=controllerSource.slice(methodStart,methodEnd).replace("_captureRemoteEffectVisuals(action)","function capture(action)");
    const scope=vm.createContext({...receipts,document:view.document});
    vm.runInContext(method,scope);
    const record={card:f.card,effect,ownerIndex:0,recipients:[{kind:"card",ownerIndex:1,instanceId:"s0m1",zone:"monsterZone",index:1,key:"banish"},{kind:"player",ownerIndex:0,key:"damage"}]};
    const result=scope.capture({effectVisuals:[record]});
    assert.equal(result[0].receipt.ownerIndex,1);
    assert.equal(result[0].receipt.targets[0].recipient.ownerIndex,0);
    assert.equal(result[0].receipt.targets[0].target.dataset.instanceId,"s0m1");
    assert.equal(result[0].receipt.targets[1].recipient.ownerIndex,1);
    view.play(f.card,null,1,null,result[0].receipt);
    assert.deepEqual(new Set([...view.document.querySelectorAll(".rule-fx")].map(n=>n.dataset.effectTarget)),new Set(["s0m1","player:1:lp"]));
    assert.equal(scope.capture({state:{effectVisuals:[record]}}).length,1,"结束阶段快照也转发目标记录");
});
test("周期伤害落在状态持有者LP，销毁控制器后不再播放",()=>{
    const effect={type:"healPlayer",trigger:"manual",value:100};
    const f=effectVisualBoard({id:"periodic",name:"periodic",type:"monster"},effect,1),view=observe(f);
    f.engine.emit("onStatusTick",{owner:f.player,card:f.card,status:"bleed",damage:500});
    view.flush();
    assert.equal(view.document.querySelectorAll(".rule-fx").length,2);
    const target=[...view.document.querySelectorAll(".rule-fx")].at(-1);
    assert.equal(target.dataset.effectVisualKey,"damage");
    view.controller.disposed=true;
    f.engine.emit("onStatusTick",{owner:f.player,card:f.card,status:"venom",damage:500});view.flush();
    assert.equal(view.document.querySelectorAll(".rule-fx").length,2);
});

for (const [action, key] of [["ignite", "ignite"], ["venom", "venom"], ["paralyze", "paralyze"], ["bleed", "bleed"], ["curse", "curse"], ["freeze", "freeze"], ["poison", "venom"], ["bomb", "detonate"], ["seal", "seal"], ["shelter", "shelter"], ["ward", "ward"], ["pierce", "pierce"]]) {
    test(`真实 ${action} 结算在实际目标上播放具象材质`, () => {
        const effect = { type: "themedAction", action, trigger: "manual", params: { stacks: 1 } };
        const f = effectVisualBoard({ id: `material_${action}`, name: "材质", type: "monster", effects: [effect] }, effect);
        const view = observe(f);
        f.engine.triggerAllEffects(f.player, f.card, "manual");
        view.flush();
        const impacts = [...view.document.querySelectorAll(".status-material-impact")];
        assert.ok(impacts.length > 0, "实际生效必须出现材质，不能仅播放通用光圈");
        assert.ok(impacts.some(node => node.dataset.statusVisual === key));
        const receipt = receipts.getEffectVisualReceipt(f.card, effect);
        const target = receipt.targets.find(item => item.key === key);
        assert.ok(target);
        assert.equal(impacts.find(node => node.dataset.statusVisual === key).style.left, `${target.target.getBoundingClientRect().left}px`);
    });
}

test("侦察没有合法手牌且结算未发生，不生成额外手牌特效",()=>{
    const effect={type:"themedAction",action:"recon",trigger:"manual"};
    const f=effectVisualBoard({id:"recon",name:"recon",type:"monster"},effect),view=observe(f);
    f.opponent.hand=[];
    f.engine._executeEffect(f.player,f.card,effect,null,f.context);view.flush();
    assert.equal(view.document.querySelectorAll(".rule-fx").length,0);
});
test("无法定位的已离场卡不能回退命中第一只场上怪兽",()=>{
    const effect={type:"healPlayer",trigger:"manual",value:100};
    const f=effectVisualBoard({id:"source",name:"source",type:"monster"},effect),view=observe(f);
    assert.equal(receipts.effectRecipientElement({kind:"card",ownerIndex:0,instanceId:"removed",zone:"monsterZone"},view.document),null);
    const arrival=receipts.effectRecipientElement({kind:"card",ownerIndex:0,instanceId:"new",zone:"monsterZone",index:3},view.document);
    assert.equal(arrival,view.document.querySelectorAll('[data-owner="0"][data-zone="monster"]')[3]);
});

test("心理博弈展示的对方手牌与LP结果分别有落点",()=>{
    const effect={type:"themedAction",action:"mindgame",trigger:"manual",params:{declaredType:"spell",missHeal:400}};
    const f=effectVisualBoard({id:"mindgame",name:"mindgame",type:"monster"},effect),view=observe(f);
    f.engine.triggerAllEffects(f.player,f.card,"manual");view.flush();
    const nodes=[...view.document.querySelectorAll(".rule-fx")];
    assert.ok(nodes.some(n=>n.dataset.effectTarget==="zone:1:hand"));
    assert.ok(nodes.some(n=>n.dataset.effectTarget==="player:1:lp"));
});
test("观星已排序时仍展示卡组，保持同一批次只有真实展示对象",()=>{
    const effect={type:"themedAction",action:"scry",trigger:"manual",params:{count:1}};
    const f=effectVisualBoard({id:"scry",name:"scry",type:"monster"},effect),view=observe(f);
    const before=f.player.deck.map(c=>c.instanceId);
    f.engine.triggerAllEffects(f.player,f.card,"manual");view.flush();
    assert.deepEqual(f.player.deck.map(c=>c.instanceId),before);
    assert.deepEqual([...view.document.querySelectorAll(".rule-fx")].map(n=>n.dataset.effectTarget),["zone:0:deck"]);
});

test("同卡多个结算的材质与伤害数字按队列播放，不同卡独立播放", () => {
    const effect = { type: "healPlayer", trigger: "manual", value: 100 };
    const f = effectVisualBoard({ id: "multi-status", name: "多状态", type: "monster" }, effect);
    const view = observe(f);
    for (const status of ["burn", "venom", "bleed"]) f.engine.emit("onStatusTick", { owner: f.player, card: f.card, status, damage: 100 });
    view.flush();
    const keys = () => [...view.document.querySelectorAll(".rule-fx")].map(node => node.dataset.effectVisualKey);
    assert.deepEqual(keys(), ["ignite", "damage"]);
    assert.equal(view.document.querySelectorAll(".damage-number").length, 1);
    view.advance(1799);
    assert.deepEqual(keys(), ["ignite", "damage"]);
    view.advance(1);
    assert.deepEqual(keys(), ["ignite", "damage", "venom", "damage"]);
    assert.equal(view.document.querySelectorAll(".damage-number").length, 2);
    view.advance(1800);
    assert.deepEqual(keys(), ["ignite", "damage", "venom", "damage", "bleed", "damage"]);
});

test("单张手牌定位到实例或对应牌背，整手展示保留区域锚点", () => {
    const { document } = new JSDOM(`<div id="hand-tray"><div id="hand"><article data-instance-id="a"></article><article data-instance-id="b"></article></div></div>
        <div id="opponent-hand"><div class="opponent-hand-card"></div><div class="opponent-hand-card"></div></div>`).window;
    const locate = (ownerIndex, instanceId, index) => receipts.effectRecipientElement({ zone: "hand", ownerIndex, instanceId, index }, document);
    assert.equal(locate(0, "b", 0), document.querySelector("#hand article:last-child"));
    assert.equal(locate(1, "hidden", 1), document.querySelector("#opponent-hand div:last-child"));
    assert.equal(locate(0, "new", 1), document.querySelector("#hand-tray"));
    assert.equal(locate(1), document.querySelector("#opponent-hand"));
});
