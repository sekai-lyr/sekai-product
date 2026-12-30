import test from "node:test";
import assert from "node:assert/strict";
import { GameState, Player, createCardInstance } from "../js/model.js";
import { GameEngine } from "../js/engine.js";
import { GameController } from "../js/controller.js";
import { AI_POSTER_CARDS } from "../js/ai-poster-cards.js";
import { getCardById } from "../js/catalog.js";
import { bindRuleRoyalAnchors } from "../js/rule-royal-runtime.js";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const definition=kind=>AI_POSTER_CARDS.find(card=>card.enabled&&card.ruleKind===kind);
const unit=(id,name="同名角色")=>{const card=createCardInstance({id,name,type:"monster",level:3,attack:1000,defense:1000,effects:[]});card.faceUp=true;card.fieldGeneration=1;return card;};
function setup(seat=0,initial=[]) {
    const state=new GameState();state.players=[new Player("A",[]),new Player("B",[])];state.turn=2;state.phase="main_1";state.firstTurn=false;state.currentPlayerIndex=seat;
    for(const [owner,card] of initial) state.players[owner].monsterZone.push(card);
    const engine=new GameEngine(state),a=state.currentPlayer,b=state.opponentPlayer;
    a.hand.push(createCardInstance(definition("unique_names")));assert.equal(engine.activateRule(a,0).success,true);
    return {state,engine,a,b,zone:a.ruleZone};
}
function second(state,kind){const owner=state.players.find(p=>!p.ruleZone);return owner.ruleZone={card:createCardInstance(definition(kind)),activatedTurn:state.turn};}

test("双方新通常召唤让所有旧表侧同名非衍生物送入原控制者墓地，在原登场效果前结算",()=>{
    for(const seat of [0,1]){
        const {engine,a,b}=setup(seat),own=unit("own"),enemy=unit("enemy"),fresh=unit("fresh");a.monsterZone.push(own);b.monsterZone.push(enemy);a.hand.push(fresh);
        fresh.effects=[{type:"directDamage",trigger:"onSummon",value:999,condition:{opponentMinMonsterCount:1}}];
        let sent=0,destroyed=0;engine.eventBus.on("onSentToGraveyard",()=>sent++);engine.eventBus.on("onDestroyed",()=>destroyed++);
        const result=engine.normalSummon(a,0);assert.equal(result.success,true);assert.match(result.message,/同名让席/);
        assert.deepEqual(a.monsterZone,[fresh]);assert.equal(b.monsterZone.length,0);assert.deepEqual(a.graveyard,[own]);assert.deepEqual(b.graveyard,[enemy]);
        assert.equal(a.normalSummonUsed,true);assert.equal(sent,2);assert.equal(destroyed,0);assert.equal(b.lp,8000);
        assert.equal(engine.normalSummon(a,0).success,false);assert.equal(sent,2);
    }
});

test("初始化不追溯旧表侧实例；里侧、衍生物、异名与同一实例重复事件均排除",()=>{
    const first=unit("first"),second=unit("second");const {engine,a,b}=setup(0,[[0,first],[1,second]]);
    engine._emitSpecialSummon(a,first);assert.ok(b.monsterZone.includes(second));assert.equal(a.graveyard.length,0);
    const hidden=unit("hidden"),token=unit("token"),different=unit("different","不同名字");hidden.faceUp=false;hidden.faceDown=true;token.isToken=true;b.monsterZone.push(hidden,token,different);
    const fresh=unit("fresh");a.hand.push(fresh);engine.normalSummon(a,0);
    assert.deepEqual(b.monsterZone,[hidden,token,different]);assert.deepEqual(b.graveyard,[second]);
    const later=unit("later");b.monsterZone.push(later);engine._emitSpecialSummon(a,fresh);assert.ok(b.monsterZone.includes(later));
});

test("原生特殊召唤与翻转召唤均触发，盖放及本回合不能翻转不预先送墓",()=>{
    const {engine,a,b}=setup(),old=unit("old"),fresh=unit("fresh");b.monsterZone.push(old);a.monsterZone.push(fresh);
    assert.match(engine._emitSpecialSummon(a,fresh),/同名让席/);assert.deepEqual(b.graveyard,[old]);
    const flipped=setup(),enemy=unit("enemy"),source=unit("hidden");source.faceUp=false;source.faceDown=true;source.position="defense";source.setTurn=1;
    flipped.a.monsterZone.push(source);flipped.b.monsterZone.push(enemy);assert.equal(flipped.engine.flipSummon(flipped.a,source).success,true);assert.deepEqual(flipped.b.graveyard,[enemy]);
    const set=setup(),waiting=unit("waiting"),covered=unit("covered");set.b.monsterZone.push(waiting);set.a.hand.push(covered);
    assert.equal(set.engine.setCard(set.a,0).success,true);assert.ok(set.b.monsterZone.includes(waiting));assert.equal(set.engine.flipSummon(set.a,covered).success,false);assert.ok(set.b.monsterZone.includes(waiting));
});

test("真实原生复生魔法的特殊召唤触发让席，保持原魔法费用与回复而不改场地魔法",()=>{
    const {engine,a,b}=setup(),old=createCardInstance(getCardById("water_009")),revived=createCardInstance(getCardById("water_009"));
    old.faceUp=true;b.monsterZone.push(old);a.graveyard.push(revived);const spell=createCardInstance(getCardById("nc_sp_ss_004"));a.hand.push(spell);a.lp=5000;
    assert.equal(engine.activateSpell(a,0).success,true);assert.ok(a.monsterZone.includes(revived));assert.ok(b.graveyard.includes(old));assert.equal(a.lp,5000);
});

test("不可取对象、破坏抗性、庇护、诅咒、禁止素材都不阻止规则送墓，不触发破坏除外或墓灯",()=>{
    for(const kind of ["grave_exile","grave_bastion","closed_grave"]){
        const {state,engine,a,b}=setup();second(state,kind);const old=unit("old"),fresh=unit("fresh"),material=unit("material","材料");
        old.cannotBeTargeted=true;old.cannotBeDestroyedByEffect=true;old.cannotBeDestroyedByBattle=true;old.cannotUseAsMaterial=true;old.themedState={statuses:{curse:1},curseDamage:999,shelterUntil:state.turn};
        b.monsterZone.push(old);b.graveyard.push(material);a.hand.push(fresh);engine.normalSummon(a,0);
        assert.ok(b.graveyard.includes(old),kind);assert.ok(b.graveyard.includes(material));assert.equal(b.banished.length,0);assert.equal(b.lp,8000);
    }
});

test("让席不触发花冠败北、遗赠、谢幕复活或同列破坏，但原生送墓事件保留",()=>{
    for(const kind of ["royal_anchor","legacy_score","curtain_rebirth","column_chain"]){
        const {state,engine,a,b}=setup(),old=unit("old"),fresh=unit("fresh");b.monsterZone.push(old);const zone=second(state,kind);if(kind==="royal_anchor")bindRuleRoyalAnchors(state);
        let sent=0;engine.eventBus.on("onSentToGraveyard",()=>sent++);a.hand.push(fresh);engine.normalSummon(a,0);
        assert.equal(sent,1);assert.equal(engine.checkGameOver(),false);assert.ok(a.monsterZone.includes(fresh));assert.ok(b.graveyard.includes(old));assert.equal(zone.rebirthQueue,undefined);assert.equal(b.ruleDefeatReason,null);
    }
});

test("原满场、召唤次数及祭品条件仍先检查，不能用未来让席预腾位置",()=>{
    for(const mode of ["full","quota","tribute"]){
        const {engine,a,b}=setup(),old=unit("old"),fresh=unit("fresh");b.monsterZone.push(old);a.hand.push(fresh);
        if(mode==="full")a.monsterZone.push(...Array.from({length:5},(_,i)=>unit(`own${i}`)));
        if(mode==="quota")a.normalSummonUsed=true;
        if(mode==="tribute")fresh.level=7;
        assert.equal(engine.normalSummon(a,0).success,false,mode);assert.ok(b.monsterZone.includes(old));assert.ok(a.hand.includes(fresh));assert.equal(b.graveyard.length,0);
    }
});

test("送墓触发间目标换代不追杀，新来源离场或转控制后停止旧快照",()=>{
    for(const mode of ["generation","left","control"]){
        const {engine,a,b}=setup(),first=unit("first"),last=unit("last"),fresh=unit("fresh");a.monsterZone.push(first);b.monsterZone.push(last);a.hand.push(fresh);
        engine.eventBus.on("onSentToGraveyard",event=>{if(event.sentCard!==first)return;if(mode==="generation")last.fieldGeneration++;else{a.monsterZone.splice(a.monsterZone.indexOf(fresh),1);if(mode==="control")b.monsterZone.push(fresh);else a.hand.push(fresh);}});
        engine.normalSummon(a,0);assert.ok(a.graveyard.includes(first));assert.ok(b.monsterZone.includes(last),mode);assert.equal(b.graveyard.length,0);
    }
});

test("原生送墓事件引出更新同名特殊召唤时，新登场者胜出，外层不追杀或重复结算",()=>{
    const {engine,a,b}=setup(),first=unit("first"),last=unit("last"),fresh=unit("fresh"),newer=unit("newer");a.monsterZone.push(first);b.monsterZone.push(last);a.hand.push(fresh);
    engine.eventBus.on("onSentToGraveyard",event=>{if(event.sentCard!==first)return;b.monsterZone.push(newer);engine._emitSpecialSummon(b,newer);});
    engine.normalSummon(a,0);assert.deepEqual(a.monsterZone,[]);assert.deepEqual(b.monsterZone,[newer]);assert.ok(a.graveyard.includes(fresh));assert.ok(b.graveyard.includes(last));
});

test("同一运行实例新登场代数可再次触发，自身先前翻开不重触发；到期保留已送墓卡",()=>{
    const {engine,a,b}=setup(),fresh=unit("fresh"),old=unit("old");a.monsterZone.push(fresh);b.monsterZone.push(old);engine._emitSpecialSummon(a,fresh);
    const again=unit("again");b.monsterZone.push(again);fresh.faceUp=false;fresh.position="defense";fresh.setTurn=1;engine.flipSummon(a,fresh);assert.ok(b.monsterZone.includes(again));
    fresh.fieldGeneration++;engine._emitSpecialSummon(a,fresh);assert.ok(b.graveyard.includes(again));
    engine.endTurn();engine.endTurn();assert.equal(a.ruleZone,null);const after=unit("after");b.monsterZone.push(after);fresh.fieldGeneration++;engine._emitSpecialSummon(a,fresh);assert.ok(b.monsterZone.includes(after));assert.ok(b.graveyard.includes(old));
});

test("AI通常召唤与PvP换座共用新规则，实例账本不因换座重置",()=>{
    const local=setup(1),remote=setup(),ui={addLog(){},render(){}};const fresh=unit("fresh"),old=unit("old");local.a.hand.push(fresh);local.b.monsterZone.push(old);
    const sender=new GameController(local.state,local.engine,ui),peer=new GameController(remote.state,remote.engine,ui);
    const before=JSON.stringify(local.state),action=sender._chooseAiPlayAction();assert.equal(action.kind,"monster");assert.equal(JSON.stringify(local.state),before);
    assert.equal(sender._executeAiPlayAction(action,{visuals:false}).success,true);assert.ok(local.b.graveyard.includes(old));
    peer._applyPvpSnapshot(JSON.parse(JSON.stringify(sender._serializePvpState())));
    const actor=remote.state.currentPlayer,opponent=remote.state.opponentPlayer,later=unit("later");opponent.monsterZone.push(later);remote.engine._emitSpecialSummon(actor,actor.monsterZone[0]);assert.ok(opponent.monsterZone.includes(later));
    sender.dispose();peer.dispose();
});

test("后端真实卡池双方普通召唤、原生复生与翻转召唤均让席，重复与满场无额外送墓",()=>{
    const rule=definition("unique_names");const invoke=input=>JSON.parse(execFileSync(process.execPath,[fileURLToPath(new URL("../scripts/backend-rule-resolver.mjs",import.meta.url))],{encoding:"utf8",input:JSON.stringify(input)}));
    for(const seat of [0,1])for(const mode of ["normal","revive","flip"]){
        const players=[{ruleZone:{card:{id:rule.id,instanceId:"rule"},activatedTurn:2}},{}];players[1-seat].monsterZone=[{id:"water_009",instanceId:"old",fieldGeneration:1,faceUp:true}];
        let action={type:"summon",instanceId:"fresh"};
        if(mode==="normal")players[seat].hand=[{id:"water_009",instanceId:"fresh"}];
        if(mode==="revive"){players[seat].hand=[{id:"nc_sp_ss_004",instanceId:"spell"}];players[seat].graveyard=[{id:"water_009",instanceId:"fresh"}];action={type:"activateSpell",instanceId:"spell"};}
        if(mode==="flip"){players[seat].monsterZone=[{id:"water_009",instanceId:"fresh",fieldGeneration:1,faceUp:false,position:"defense",setTurn:1}];action={type:"flipSummon",instanceId:"fresh"};}
        const request={ruleId:rule.id,state:{turn:2,phase:"main_1",currentPlayerIndex:seat,players},action};
        const result=invoke(request);assert.equal(result.result.success,true,JSON.stringify(result));assert.ok(result.state.players[1-seat].graveyard.some(card=>card.instanceId==="old"));
        assert.ok(result.state.players[0].ruleZone.uniqueSeen.some(id=>id.startsWith("fresh:")));
        const repeat=invoke({...request,state:result.state});assert.equal(repeat.result.success,false);assert.equal(repeat.state.players[1-seat].graveyard.filter(card=>card.instanceId==="old").length,1);
    }
});
