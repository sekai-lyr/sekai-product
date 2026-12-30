import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { JSDOM } from "jsdom";

const source = readFileSync(new URL("../../main/resources/static/js/effects.js", import.meta.url), "utf8");
function fixture(owner = 0) {
    const document = new JSDOM(`<div id="battlefield"></div>${[0, 1].map(side => `
        <div id="${side ? "opponent" : "player"}-area"><div class="hp-bar-wrap" id="hp${side}"></div></div>
        ${[0, 1, 2].map(i => `<div id="m${side}${i}" data-owner="${side}" data-zone="monster" data-instance-id="${side}${i}" data-atk="${1000 + i * 500}"></div>`).join("")}`).join("")}`).window.document;
    const code = source.slice(source.indexOf("function ruleVisualKey("), source.indexOf("// 状态类动作"))
        .replace("export function", "function") + source.slice(source.indexOf("function resolveRuleTargets("), source.indexOf("export function playRuleDrivenEffect("));
    const context = vm.createContext({ document, THEMED_ACTION_VISUALS: Object.fromEntries(["ignite", "railgun", "combust", "ensemble", "tempoStrike"].map(x => [x, {}])) });
    vm.runInContext(code, context);
    const origin = document.getElementById(`m${owner}0`);
    return { document, origin, resolve: (effect, explicit = null) => context.resolveRuleTargets(effect, origin, owner, explicit) };
}
for (const owner of [0, 1]) {
    test(`群体动画覆盖全部实际一方，控制者 ${owner}`, () => {
        const { resolve } = fixture(owner);
        for (const type of ["damageAllEnemyMonsters", "destroyAllEnemyMonsters", "debuffAllEnemyAttack", "freezeAll", "buffAllAlliesAttack", "groupBuff", "protectAllies"]) {
            const side = ["buffAllAlliesAttack", "groupBuff", "protectAllies"].includes(type) ? owner : 1 - owner;
            assert.deepEqual(Array.from(resolve({ type }), x => x.target.id), [0, 1, 2].map(i => `m${side}${i}`), type);
        }
    });
    test(`主题动作遵循自身和合法敌方目标，控制者 ${owner}`, () => {
        const { resolve, document, origin } = fixture(owner);
        const enemy = 1 - owner;
        document.getElementById(`m${enemy}2`).classList.add("face-down-set");
        document.getElementById(`m${enemy}1`).dataset.cannotBeTargeted = "true";
        assert.equal(resolve({ type: "themedAction", action: "railgun" })[0].target.id, `m${enemy}0`);
        for (const action of ["ensemble", "tempoStrike"]) assert.equal(resolve({ type: "themedAction", action })[0].target, origin);
        assert.equal(resolve({ type: "themedAction", action: "combust" })[0].target.id, `hp${enemy}`);
    });
    test(`指定目标保留且吸血仍播放己方治疗，控制者 ${owner}`, () => {
        const { resolve, document } = fixture(owner);
        const explicit = document.getElementById(`m${1 - owner}1`);
        assert.equal(resolve({ type: "destroyTarget" }, explicit)[0].target, explicit);
        const targets = resolve({ type: "damageAndHeal" }, explicit);
        assert.equal(targets[0].target, explicit);
        assert.equal(targets[0].key, "damage");
        assert.equal(targets[1].target.id, `hp${owner}`);
        assert.equal(targets[1].key, "heal");
    });
}
