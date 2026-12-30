import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { JSDOM } from "jsdom";
import { VFX_CARD_PROFILES, drawAuthoredScene } from "../../main/resources/static/js/authored-card-scenes.js";
import { CARD_PERFORMANCES, getCardPerformance } from "../../main/resources/static/js/card-performance.js";

const from = { x: 160, y: 680 }, to = { x: 840, y: 170 };
test("所有已登记图集：攻击/魔法/陷阱命中目标，登场/破坏保留来源坐标", t => {
    const dom = new JSDOM("<body></body>");
    const prior = Object.fromEntries(["document", "window", "innerWidth", "innerHeight", "requestAnimationFrame"].map(key => [key, globalThis[key]]));
    Object.assign(globalThis, { document: dom.window.document, window: dom.window, innerWidth: 1200, innerHeight: 900, requestAnimationFrame() {} });
    const beats = new Map();
    dom.window.Element.prototype.animate = function(frames) {
        if (this.style.backgroundSize === "400% 400%") beats.set(this, frames);
        return { finished: Promise.resolve(), cancel() {} };
    };
    const samples = new Map();
    let checks = 0;
    try {
        for (const id of Object.keys(VFX_CARD_PROFILES)) for (const phase of ["attack", "spell", "trap", "summon", "destroy"]) for (const reduced of [false, true]) {
            const layer = document.createElement("div"); document.body.appendChild(layer);
            const profile = getCardPerformance({ id });
            drawAuthoredScene({ title: id, duration: 1000, draw() {} }, layer, [], from, to, reduced, { profile, phase, quality: "low" });
            const sprite = [...layer.querySelectorAll("div")].find(node => node.style.backgroundSize === "400% 400%");
            assert.ok(sprite, `${id}:${phase}: sprite exists`);
            const frames = beats.get(sprite);
            assert.ok(frames.every(frame => reduced ? !frame.transform : frame.transform.startsWith("translate(-50%,-50%)")));
            if (!reduced && (phase === profile.type || phase === "attack" && profile.type === "monster")) samples.set(profile.name, frames);
            const expected = ["attack", "spell", "trap"].includes(phase) ? to : from;
            assert.equal(Number.parseFloat(sprite.style.left), expected.x, `${id}:${phase}:x`);
            assert.equal(Number.parseFloat(sprite.style.top), expected.y, `${id}:${phase}:y`);
            layer.remove(); checks++;
        }
        assert.equal(checks, Object.keys(VFX_CARD_PROFILES).length * 10);
        for (const [left,right] of [["城壁","落穴"],["死者苏生","黑洞"],["蝴蝶忍·蝶舞清影","宵崎奏·雪原白夜"]]) {
            assert.ok(samples.has(left) && samples.has(right));
            assert.notDeepEqual(samples.get(left), samples.get(right));
        }
        t.diagnostic(`${Object.keys(VFX_CARD_PROFILES).length} atlases, ${checks} coordinate checks`);
    } finally {
        for (const [key, value] of Object.entries(prior)) { if (value === undefined) delete globalThis[key]; else globalThis[key] = value; }
        dom.window.close();
    }
});

const source = readFileSync(new URL("../../main/resources/static/js/card-performance-fx.js", import.meta.url), "utf8");
function performanceHarness(reduced = false, preload = async () => {}) {
    const dom = new JSDOM("<body></body>");
    const frames = [];
    dom.window.Element.prototype.animate = function(keyframes) { frames.push({ node: this, keyframes }); return {}; };
    const context = vm.createContext({ document: dom.window.document, window: { innerWidth: 1200 }, NS: "http://www.w3.org/2000/svg", SHAPES: {star:"M0 0L1 1"}, active: new Set(),
        getCardPerformance: () => ({id:"test",colors:["red","blue"],motif:"star",accent:"star",rarity:"N",choreography:{lanes:2,sweep:20,reverse:false,stagger:10,bend:10}}),
        prepareAtlas: preload, center: element => { const r=element.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2}; },
        getDuelMotion: () => ({reduced,particleRatio:1,maxLayers:100}), getAuthoredScene: () => null,
        createMotionScope: () => ({animations:[],done:Promise.resolve(),play(){}}) });
    vm.runInContext(source.slice(source.indexOf("export async function playCardPerformance(")).replace("export async function", "async function"),context);
    const anchor = p => ({getBoundingClientRect:()=>({left:p.x-20,top:p.y-30,width:40,height:60})});
    return { play: context.playCardPerformance, frames, anchor, dom };
}
for (const phase of ["spell", "trap"]) for (const reduced of [false, true]) {
    test(`无图集演出最后一帧抵达目标：${phase} reduced=${reduced}`,async()=>{
        const h=performanceHarness(reduced);
        await h.play({id:"test"},phase,h.anchor(from),h.anchor(to));
        const glyphs=h.frames.filter(entry=>entry.node.tagName.toLowerCase()==="svg");
        assert.ok(glyphs.length>0);
        for(const {keyframes} of glyphs) assert.match(keyframes.at(-1).transform,new RegExp(`translate\\(${to.x-22}px,${to.y-22}px\\)`));
        h.dom.window.close();
    });
}
test("等待图集解码时目标被刷新，保留此次发动的原始坐标",async()=>{
    let release; const ready=new Promise(resolve=>{release=resolve;});
    const h=performanceHarness(false,()=>ready),position={...to};
    const playback=h.play({id:"test"},"spell",h.anchor(from),h.anchor(position));
    position.x=300;position.y=400;release();await playback;
    const glyph=h.frames.find(entry=>entry.node.tagName.toLowerCase()==="svg");
    assert.match(glyph.keyframes.at(-1).transform,/translate\(818px,148px\)/);
    h.dom.window.close();
});

test("魔法和陷阱按实际技能选择主题，角色保留专属主题", () => {
    for (const [name, motif] of Object.entries({
        "死者苏生":"petal", "强欲之壶":"leaf", "火刑":"flame", "黑洞":"orbit",
        "城壁":"shield", "落穴":"claw", "神圣防护罩－反射镜力－":"crystal",
        "蝴蝶忍·蝶舞清影":"butterfly", "宵崎奏·雪原白夜":"note",
    })) assert.equal(CARD_PERFORMANCES.find(card => card.name === name).motif, motif, name);
});
