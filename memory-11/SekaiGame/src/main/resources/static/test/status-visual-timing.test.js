import test from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { createStatusVisualQueue, STATUS_SLOT_MS, STATUS_VISIBLE_MS } from "../js/status-visual-timing.js";
import { cardRuleStatusHtml } from "../js/card-view.js";

test("三种状态窗口互斥，重绘不会重置轮播相位", () => {
    const card = { themedState: { statuses: { burn: 1, venom: 1 }, paralyzedUntil: 4 } };
    const original = Date.now;
    try {
        for (const now of [0, 1800, 2200, 4000, 4400, 6599, 6600, 12400]) {
            Date.now = () => now;
            const nodes = [...new JSDOM(cardRuleStatusHtml(card, 3)).window.document.querySelectorAll("[data-status-slot]")];
            assert.equal(nodes.length, 3);
            const visible = nodes.filter(node => {
                const elapsed = -Number.parseFloat(node.style.getPropertyValue("--status-delay"));
                assert.equal(node.style.getPropertyValue("--status-cycle"), `${3 * STATUS_SLOT_MS}ms`);
                return elapsed < STATUS_VISIBLE_MS;
            });
            assert.ok(visible.length <= 1, "任何时刻最多显示一个状态");
            if (now % STATUS_SLOT_MS < STATUS_VISIBLE_MS) assert.equal(Number(visible[0].dataset.statusSlot), Math.floor(now / STATUS_SLOT_MS) % 3);
            else assert.equal(visible.length, 0, "间隔期必须完全留空");
        }
    } finally { Date.now = original; }
});

test("同卡串行、跨卡并行、取消后旧回调不能启动待播效果", () => {
    const timers = [], played = [], masks = [];
    const queue = createStatusVisualQueue((play, delay) => timers.push({ play, delay }), keys => masks.push(keys));
    queue.enqueue(["a"], () => played.push("a火"));
    queue.enqueue(["a"], () => played.push("a毒"));
    queue.enqueue(["b"], () => played.push("b冰"));
    assert.deepEqual(played, ["a火", "b冰"]);
    assert.equal(timers[0].delay, STATUS_VISIBLE_MS);
    timers.shift().play();
    assert.deepEqual(played, ["a火", "b冰", "a毒"]);
    queue.enqueue(["a"], () => played.push("a电"));
    queue.clear();
    for (const timer of timers) timer.play();
    assert.deepEqual(played, ["a火", "b冰", "a毒"]);
    assert.deepEqual(masks.at(-1), []);
    queue.enqueue(["a"], () => played.push("新对局"));
    assert.equal(played.at(-1), "新对局");
});

test("多目标演出占用全部目标，排队中的交叉目标不能被后来的效果抢先", () => {
    const timers = [], played = [];
    const queue = createStatusVisualQueue(play => timers.push(play));
    queue.enqueue(["a"], () => played.push("a"));
    queue.enqueue(["a", "b"], () => played.push("ab"));
    queue.enqueue(["b"], () => played.push("b"));
    assert.deepEqual(played, ["a"]);
    timers.shift()(); assert.deepEqual(played, ["a", "ab"]);
    timers.shift()(); assert.deepEqual(played, ["a", "ab", "b"]);
});
