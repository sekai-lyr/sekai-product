import test from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { CardGameApp } from "../js/app.js";
import { ALL_CARDS } from "../js/catalog.js";

function detailDocument() {
    const dom = new JSDOM('<div id="detail-overlay"><h2 id="detail-name"></h2><p id="detail-type"></p><div id="detail-desc"></div><div id="detail-card-display"></div></div>');
    const previous = globalThis.document;
    globalThis.document = dom.window.document;
    return { app: Object.create(CardGameApp.prototype), close() { globalThis.document = previous; dom.window.close(); } };
}

test("大厅详情逐张展示885张规则为规则卡PR，不伪造角色字段或归入陷阱", () => {
    const { app, close } = detailDocument();
    try {
        const rules = ALL_CARDS.filter(card => card.series === "ai_poster");
        assert.equal(rules.length, 885);
        for (const card of rules) {
            const before = JSON.stringify(card);
            assert.equal(card.type, "rule"); assert.equal(card.rarity, "PR");
            app.showCardDetail(card);
            assert.equal(document.getElementById("detail-type").textContent, "规则卡 · PR", card.id);
            assert.equal(document.getElementById("detail-name").textContent, card.name);
            assert.equal(JSON.stringify(card), before, "显示详情不能改写卡牌字段");
        }
    } finally { close(); }
});

test("大厅详情从角色和陷阱切回规则时清除角色字段，原角色攻防与其他类型名称保留", () => {
    const { app, close } = detailDocument();
    try {
        const monster = ALL_CARDS.find(card => card.id === "water_009");
        const trap = ALL_CARDS.find(card => card.type === "trap");
        const spell = ALL_CARDS.find(card => card.type === "spell");
        const rule = ALL_CARDS.find(card => card.type === "rule" && card.enabled);
        app.showCardDetail(monster);
        assert.equal(document.getElementById("detail-type").textContent, "怪兽卡 · 水属性 · 魔法师族 · Lv.4 · 稀有 · ATK 1700 · DEF 1400");
        for (const [card, type] of [[trap,"陷阱卡"],[spell,"魔法卡"]]) {
            app.showCardDetail(card); assert.ok(document.getElementById("detail-type").textContent.startsWith(type));
        }
        app.showCardDetail(rule);
        assert.equal(document.getElementById("detail-type").textContent, "规则卡 · PR");
        assert.equal(document.getElementById("detail-overlay").classList.contains("active"), true);
    } finally { close(); }
});
