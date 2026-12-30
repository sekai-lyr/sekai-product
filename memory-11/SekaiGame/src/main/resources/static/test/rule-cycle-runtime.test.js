import test from "node:test";
import assert from "node:assert/strict";
import { GameState, Player, createCardInstance } from "../js/model.js";
import { GameEngine } from "../js/engine.js";
import { GameController } from "../js/controller.js";
import { ruleCycleAvailability } from "../js/rule-cycle-runtime.js";
import { ruleCycleHtml } from "../js/rule-cycle-view.js";
import { AI_POSTER_CARDS } from "../js/ai-poster-cards.js";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const definition = kind => AI_POSTER_CARDS.find(card => card.enabled && card.ruleKind === kind);
const unit = (id, level = 3) => createCardInstance({id,name:id,type:"monster",level,attack:1000,defense:1000,effects:[]});
function setup(seat = 0) {
    const state = new GameState(); state.players = [new Player("A",[]),new Player("B",[])];
    state.turn = 2; state.phase = "main_1"; state.firstTurn = false; state.currentPlayerIndex = seat;
    const engine = new GameEngine(state), a = state.currentPlayer, b = state.opponentPlayer;
    a.hand.push(createCardInstance(definition("character_cycle"))); assert.equal(engine.activateRule(a,0).success,true);
    const zone = a.ruleZone, source = unit("source",7), next = unit("next"); a.hand.push(source); a.deck.push(next);
    return {state,engine,a,b,zone,source,next,ruleId:zone.card.instanceId};
}
function second(state,kind) {
    const owner = state.players.find(player => !player.ruleZone);
    return owner.ruleZone = {card:createCardInstance(definition(kind)),activatedTurn:state.turn};
}

test("双方弃置同一手牌角色后原生抽一张，不召唤、不破坏、不发动原技能，保留通常召唤预算", () => {
    for(const seat of [0,1]) {
        const {engine,a,b,source,next,ruleId} = setup(seat); let summons=0, destroyed=0;
        source.effects = [{type:"directDamage",trigger:"onSummon",value:999},{type:"healPlayer",trigger:"manual",value:999}];
        engine.eventBus.on("onSummon",()=>summons++); engine.eventBus.on("onDestroyed",()=>destroyed++);
        const result=engine.cycleRuleCharacter(a,ruleId,source.instanceId); assert.equal(result.success,true);
        assert.deepEqual(a.graveyard,[source]); assert.deepEqual(a.hand,[next]); assert.equal(a.monsterZone.length,0);
        assert.equal(a.normalSummonUsed,false); assert.equal(a.lp,8000); assert.equal(b.lp,8000); assert.equal(summons,0); assert.equal(destroyed,0);
        const repeat=engine.cycleRuleCharacter(a,ruleId,next.instanceId); assert.equal(repeat.success,false); assert.deepEqual(a.hand,[next]);
    }
});

test("打开、取消及只读预检不付费，错误实例、类型、旧规则ID和过期均无消耗", () => {
    for(const mode of ["missing","type","rule","expiry","disabled","token","phase","enemy","quota"]) {
        const {state,engine,a,b,zone,source,next,ruleId}=setup();
        const before=JSON.stringify(state); assert.equal(ruleCycleAvailability(engine,a,zone).canCycle,true); assert.equal(JSON.stringify(state),before);
        let id=source.instanceId, rule=ruleId, actor=a;
        if(mode==="missing") id="missing";
        if(mode==="type") source.type="spell";
        if(mode==="rule") rule="old-rule";
        if(mode==="expiry") a.ruleZone=null;
        if(mode==="disabled") source.enabled=false;
        if(mode==="token") source.isToken=true;
        if(mode==="phase") state.phase="battle";
        if(mode==="enemy") actor=b;
        if(mode==="quota") zone.cycleUses={0:state.turn};
        assert.equal(engine.cycleRuleCharacter(actor,rule,id).success,false,mode);
        assert.ok(a.hand.includes(source)); assert.deepEqual(a.deck,[next]); assert.equal(a.graveyard.length,0);
    }
});

test("所有待选择/祭品/响应/卷回窗口在弃牌和记账前拒绝", () => {
    for(const key of ["pendingAction","pendingTribute","pendingResponse","pendingBattleReplay","pendingBattleTrapConfirm","_pendingReactiveTrapConfirm"]) {
        const {state,engine,a,zone,source,ruleId}=setup();
        if(key.includes("Confirm")) engine[key]={}; else state[key]={};
        assert.equal(engine.cycleRuleCharacter(a,ruleId,source.instanceId).success,false,key); assert.ok(a.hand.includes(source)); assert.equal(zone.cycleUses,undefined);
    }
});

test("抽牌债跳过抽牌仍支付弃牌与次数，偿还不触碰牌库；轮转手札不把效果抽牌误当通常抽牌", () => {
    const {state,engine,a,source,next,zone,ruleId}=setup(); second(state,"hand_wheel"); a.ruleFutureDrawDebt=1;
    assert.equal(engine.cycleRuleCharacter(a,ruleId,source.instanceId).success,true); assert.equal(a.ruleFutureDrawDebt,0);
    assert.deepEqual(a.deck,[next]); assert.equal(a.hand.length,0); assert.deepEqual(a.graveyard,[source]); assert.equal(zone.cycleUses[0],state.turn);
});

test("空库正常败北，续篇可把已付弃牌抽回，但同回合重放仍被次数拒绝", () => {
    for(const rebind of [false,true]) {
        const {state,engine,a,source,ruleId}=setup(); a.deck=[]; if(rebind) second(state,"second_volume");
        const result=engine.cycleRuleCharacter(a,ruleId,source.instanceId); assert.equal(result.success,true);
        assert.equal(a.deckOut,!rebind);
        if(rebind) {
            assert.deepEqual(a.hand,[source]); assert.equal(a.graveyard.length,0);
            assert.equal(engine.cycleRuleCharacter(a,ruleId,source.instanceId).success,false); assert.deepEqual(a.hand,[source]);
        } else {assert.deepEqual(a.graveyard,[source]); assert.equal(engine.checkGameOver(),true);}
    }
});

test("越界按抽牌者从对手牌库取卡，不回收成本；择页先筛选后抽取", () => {
    const foreign=setup(); second(foreign.state,"foreign_draw"); const remote=unit("remote"); foreign.b.deck.push(remote);
    foreign.engine.cycleRuleCharacter(foreign.a,foreign.ruleId,foreign.source.instanceId);
    assert.deepEqual(foreign.a.hand,[remote]); assert.deepEqual(foreign.a.deck,[foreign.next]); assert.deepEqual(foreign.a.graveyard,[foreign.source]);
    const bookmark=setup(); const zone=second(bookmark.state,"draw_bookmark"); zone.bookmarkPreferences={0:"spell"};
    const spell=createCardInstance({id:"chosen",name:"chosen",type:"spell",effects:[]}); bookmark.a.deck.push(spell);
    bookmark.engine.cycleRuleCharacter(bookmark.a,bookmark.ruleId,bookmark.source.instanceId);
    assert.deepEqual(bookmark.a.hand,[spell]); assert.deepEqual(bookmark.a.deck,[bookmark.next]);
});

test("后勤改道是真实抽牌，能盖放抽中的魔法；静默、素色、闭幕不禁止弃置动作", () => {
    const supplies=setup(); second(supplies.state,"backstage_supply"); const spell=createCardInstance({id:"supply",name:"supply",type:"spell",effects:[]}); supplies.a.deck=[spell];
    assert.equal(supplies.engine.cycleRuleCharacter(supplies.a,supplies.ruleId,supplies.source.instanceId).success,true);
    assert.deepEqual(supplies.a.spellTrapZone,[spell]); assert.equal(supplies.a.hand.length,0);
    for(const kind of ["silent","no_spells","closed_grave"]) {
        const {state,engine,a,source,ruleId}=setup(); second(state,kind);
        assert.equal(engine.cycleRuleCharacter(a,ruleId,source.instanceId).success,true,kind); assert.deepEqual(a.graveyard,[source]);
    }
});

test("原生抽牌响应仅触发一次，复制或重复操作不产生额外响应", () => {
    const {engine,a,source,ruleId}=setup(); let draws=0;
    engine._resolveReactiveTraps=(opponent,event)=>{if(event==="onOpponentDraw") draws++; return null;};
    engine.cycleRuleCharacter(a,ruleId,source.instanceId); assert.equal(draws,1);
    engine.cycleRuleCharacter(a,ruleId,source.instanceId); assert.equal(draws,1);
});

test("双方机会独立，下一回合刷新且两槽独立到期保留已改变区域", () => {
    const {state,engine,a,b,zone,source,next,ruleId}=setup();
    engine.cycleRuleCharacter(a,ruleId,source.instanceId); engine.endTurn(); state.phase="main_1";
    const own=unit("opponent-hand"), page=unit("opponent-page"); b.hand.push(own); b.deck.push(page);
    assert.equal(engine.cycleRuleCharacter(b,ruleId,own.instanceId).success,true); assert.equal(zone.cycleUses[1],state.turn);
    second(state,"silent"); engine.endTurn(); assert.equal(a.ruleZone,null); assert.ok(b.ruleZone); assert.deepEqual(a.graveyard,[source,zone.card]); assert.ok(a.hand.includes(next));
    state.phase="main_1"; assert.equal(engine.cycleRuleCharacter(a,ruleId,next.instanceId).success,false); assert.ok(a.hand.includes(next));
});

test("玩家面板只展示自己的候选，选择不消费，确认使用稳定实例并发送同一动作", () => {
    const {state,engine,a,source,ruleId}=setup(); const ui={addLog(){},render(){}};
    const controller=new GameController(state,engine,ui); controller.mode="local"; controller.refresh=()=>{};
    const sent=[]; controller._pvpSend=action=>sent.push(action);
    const view=controller.getRuleCycleView(state.currentPlayerIndex); assert.equal(view.canCycle,true); assert.deepEqual(view.cards,[source]);
    const html=ruleCycleHtml({...view,cards:[{instanceId:'"<id>',name:'<script>'}]},0); assert.ok(!html.includes('<script>')); assert.ok(html.includes('&lt;script&gt;'));
    assert.ok(a.hand.includes(source)); assert.equal(controller.cycleRuleCharacter(0,source.instanceId).success,true);
    assert.deepEqual(sent,[{type:"cycleRuleCharacter",ruleId,instanceId:source.instanceId}]); controller.dispose();
});

test("AI不读取牌库内容或对手手牌，优先循环不能支付祭品的高星角色，执行走共享入口", () => {
    const {state,engine,a,b,source,ruleId}=setup(1); const ui={addLog(){},render(){}},controller=new GameController(state,engine,ui);
    const hiddenDeck=a.deck; a.deck=new Proxy(hiddenDeck,{get(target,key){if(key!=="length") throw Error("hidden deck read"); return target.length;}});
    Object.defineProperty(b,"hand",{get(){throw Error("enemy hand read");},configurable:true});
    const action=controller._chooseAiCycleAction(); assert.deepEqual(action,{kind:"characterCycle",ruleId,instanceId:source.instanceId});
    a.deck=hiddenDeck; Object.defineProperty(b,"hand",{value:[],writable:true});
    assert.equal(controller._executeAiPlayAction(action,{visuals:false}).success,true); assert.ok(a.graveyard.includes(source)); controller.dispose();
});

test("PvP换座保留双方本回合循环次数，已用机会不可因网络恢复重放", () => {
    const local=setup(), remote=setup(),ui={addLog(){},render(){}};
    local.engine.cycleRuleCharacter(local.a,local.ruleId,local.source.instanceId);
    const sender=new GameController(local.state,local.engine,ui),peer=new GameController(remote.state,remote.engine,ui);
    peer._applyPvpSnapshot(JSON.parse(JSON.stringify(sender._serializePvpState())));
    const actor=remote.state.currentPlayer,zone=remote.state.players.find(p=>p.ruleZone?.card.ruleKind==="character_cycle").ruleZone;
    assert.equal(zone.cycleUses[remote.state.currentPlayerIndex],remote.state.turn);
    assert.equal(remote.engine.cycleRuleCharacter(actor,zone.card.instanceId,actor.hand[0].instanceId).success,false);
    sender.dispose(); peer.dispose();
});

test("后端真实卡池循环与次数恢复；旧实例、待处理请求与到期不消费", () => {
    const rule=definition("character_cycle");
    const invoke=input=>JSON.parse(execFileSync(process.execPath,[fileURLToPath(new URL("../scripts/backend-rule-resolver.mjs",import.meta.url))],{encoding:"utf8",input:JSON.stringify(input)}));
    for(const seat of [0,1]) {
        const players=[{ruleZone:{card:{id:rule.id,instanceId:"rule"},activatedTurn:2}},{}]; players[seat].hand=[{id:"water_009",instanceId:"source"}]; players[seat].deck=[{id:"water_009",instanceId:"next"}];
        const request={ruleId:rule.id,state:{turn:2,phase:"main_1",currentPlayerIndex:seat,players},action:{type:"cycleRuleCharacter",ruleId:"rule",instanceId:"source"}};
        const result=invoke(request); assert.equal(result.result.success,true,JSON.stringify(result)); assert.equal(result.state.players[seat].graveyard[0].instanceId,"source"); assert.equal(result.state.players[seat].hand[0].instanceId,"next");
        const duplicate=invoke({...request,state:result.state,action:{...request.action,instanceId:"next"}}); assert.equal(duplicate.result.success,false); assert.equal(duplicate.state.players[seat].hand[0].instanceId,"next");
        for(const mode of ["instance","pending","expiry"]) {
            const bad=structuredClone(request); if(mode==="instance") bad.action.instanceId="old";
            if(mode==="pending") bad.state.pendingAction={};
            if(mode==="expiry") {bad.state.players[0].ruleZone=null;bad.state.players[0].graveyard=[{id:rule.id}];}
            const denied=invoke(bad); assert.equal(denied.result.success,false,mode); assert.equal(denied.state.players[seat].hand[0].instanceId,"source"); assert.equal(denied.state.players[seat].deck[0].instanceId,"next");
        }
    }
});
