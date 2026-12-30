import test from "node:test";
import assert from "node:assert/strict";
import { GameState, Player, createCardInstance } from "../js/model.js";
import { GameEngine } from "../js/engine.js";
import { GameController } from "../js/controller.js";
import { AI_POSTER_CARDS } from "../js/ai-poster-cards.js";
import { GAME_CONFIG } from "../js/constants.js";
import { bindRuleRoyalAnchors } from "../js/rule-royal-runtime.js";
import { themedEffectHandlers } from "../js/themed-effects.js";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const definition=kind=>AI_POSTER_CARDS.find(card=>card.enabled&&card.ruleKind===kind);
const unit=(id,attack=1700)=>{const c=createCardInstance({id,name:id,type:"monster",level:3,attack,defense:1000,effects:[]});c.faceUp=true;c.canAttack=true;c.fieldGeneration=1;return c;};
function setup(seat=0,kind="battle_recall"){
    const state=new GameState();state.players=[new Player("A",[]),new Player("B",[])];state.turn=2;state.phase="main_1";state.firstTurn=false;state.currentPlayerIndex=seat;
    const engine=new GameEngine(state),a=state.currentPlayer,b=state.opponentPlayer;
    a.hand.push(createCardInstance(definition(kind)));assert.equal(engine.activateRule(a,0).success,true);state.phase="battle";
    const attacker=unit("attacker");a.monsterZone.push(attacker);return {state,engine,a,b,attacker};
}
function second(state,kind){const owner=state.players.find(p=>!p.ruleZone);return owner.ruleZone={card:createCardInstance(definition(kind)),activatedTurn:state.turn};}

test("双方直击后存活攻击者回手，保留伤害和报告归属，重复请求不再伤害或移动",()=>{
    for(const seat of [0,1]){
        const {engine,a,b,attacker}=setup(seat);const before=JSON.stringify(engine.state);assert.match(engine.predictBattle(attacker,"player").text,/战后归幕/);assert.equal(JSON.stringify(engine.state),before);
        const result=engine.attack(attacker,"player");assert.equal(result.success,true);assert.equal(result.damage,1700);assert.equal(b.lp,6300);assert.deepEqual(a.hand,[attacker]);assert.equal(a.monsterZone.length,0);assert.ok(result.report.lines.some(line=>line.includes("结算后：手牌")));
        assert.equal(engine.attack(attacker,"player").success,false);assert.equal(b.lp,6300);assert.deepEqual(a.hand,[attacker]);
    }
});

test("胜利、守备零伤害及抗性存活均回手；战斗破坏与衍生物排除",()=>{
    for(const mode of ["win","guard","immune","lose","token"]){
        const {engine,a,b,attacker}=setup();const target=unit("target",mode==="immune"||mode==="lose"?3000:500);
        if(mode==="guard"){target.position="defense";target.currentDefense=1700;}
        if(mode==="immune")attacker.cannotBeDestroyedByBattle=true;
        if(mode==="token")attacker.isToken=true;
        b.monsterZone.push(target);const result=engine.attack(attacker,target);assert.equal(result.success,true);if(mode==="guard")assert.equal(result.damage,0);
        if(mode==="lose"){assert.ok(a.graveyard.includes(attacker));assert.equal(a.hand.length,0);}
        else if(mode==="token"){assert.ok(a.monsterZone.includes(attacker));assert.equal(a.hand.length,0);}
        else assert.deepEqual(a.hand,[attacker]);
    }
});

test("非法、无效、等待陷阱响应和卷回中途不回手，卷回完成后只回手一次",()=>{
    for(const mode of ["illegal","cancel","pending","replay"]){
        const {engine,a,b,attacker}=setup();
        if(mode==="illegal")assert.equal(engine.attack(attacker,unit("absent")).success,false);
        else{
            const native=engine._resolveBattleTrap;engine._resolveBattleTrap=()=>{
                if(mode==="cancel")return {canceled:true,message:"无效"};
                if(mode==="pending")return {pendingConfirm:true};
                b.monsterZone.push(unit("added",500));return {canceled:false,reduction:0};
            };
            const result=engine.attack(attacker,"player");assert.ok(result.attackCanceled||result.pendingTrapConfirm||result.replay);
            engine._resolveBattleTrap=native;
            if(mode==="replay"){assert.ok(a.monsterZone.includes(attacker));assert.equal(engine.attack(attacker,b.monsterZone[0]).success,true);assert.deepEqual(a.hand,[attacker]);continue;}
        }
        assert.ok(a.monsterZone.includes(attacker));assert.equal(a.hand.length,0);
    }
});

test("先结算出血再清理回手状态，原数值、蓄力、攻击状态与代数按原回手路径重置",()=>{
    const {engine,a,attacker}=setup();attacker.themedState={statuses:{bleed:2},bleedDamage:450,charges:2};attacker.currentAttack=2100;attacker.permanentBuffs=[{type:"attack",value:400}];attacker.doubleAttackThisTurn=true;
    engine.attack(attacker,"player");assert.equal(a.lp,7100);assert.deepEqual(attacker.themedState,{});assert.equal(attacker.currentAttack,1700);assert.deepEqual(attacker.permanentBuffs,[]);assert.equal(attacker.doubleAttackThisTurn,false);assert.equal(attacker.canAttack,false);assert.equal(attacker.fieldGeneration,2);
});

test("战斗后事件使来源离场、转控制或换代时不追踪新实例",()=>{
    for(const mode of ["left","control","generation"]){
        const {engine,a,b,attacker}=setup();engine.eventBus.on("onBattleDamage",()=>{
            if(mode==="generation")attacker.fieldGeneration++;
            else{a.monsterZone.splice(0,1);if(mode==="control")b.monsterZone.push(attacker);else a.banished.push(attacker);}
        });engine.attack(attacker,"player");assert.equal(a.hand.length,0,mode);
        if(mode==="generation")assert.ok(a.monsterZone.includes(attacker));if(mode==="control")assert.ok(b.monsterZone.includes(attacker));
    }
});

test("非破坏不触发墓灯、破坏除外、花冠或谢幕；赌注先入手再按原手牌上限处理回手",()=>{
    for(const kind of ["grave_bastion","grave_exile","royal_anchor","curtain_rebirth"]){
        const {state,engine,a,attacker}=setup();second(state,kind);if(kind==="royal_anchor")bindRuleRoyalAnchors(state);let destroyed=0;engine.eventBus.on("onDestroyed",()=>destroyed++);
        engine.attack(attacker,"player");assert.deepEqual(a.hand,[attacker]);assert.equal(destroyed,0);assert.equal(engine.checkGameOver(),false);
    }
    const {state,engine,a,attacker}=setup();second(state,"battle_wager");const stake=unit("stake");a.deck.push(stake);a.hand=Array.from({length:GAME_CONFIG.MAX_HAND_SIZE-1},(_,i)=>unit(`hand${i}`));
    engine.attack(attacker,"player");assert.ok(a.hand.includes(stake));assert.ok(a.graveyard.includes(attacker));assert.equal(a.hand.length,GAME_CONFIG.MAX_HAND_SIZE);
});

test("领域来源归幕后立即移除留在其他角色上的领域修正",()=>{
    const {state,engine,a,b,attacker}=setup(),buddy=unit("buddy",1000);a.monsterZone.push(buddy);state.phase="main_1";
    themedEffectHandlers.themedAction({engine,player:a,opponent:b,card:attacker,effect:{action:"domain",params:{field:"ongaku",cost:600},skillName:"t"},gameState:state});
    assert.equal(buddy.currentAttack,1500);state.phase="battle";engine.attack(attacker,"player");assert.ok(a.hand.includes(attacker));assert.equal(buddy.currentAttack,1000);
});

test("原额外攻击不能在离场后继续，重新召唤仍受原机会限制；到期不撤销既有回手",()=>{
    const {state,engine,a,b,attacker}=setup();attacker.doubleAttackThisTurn=true;engine.attack(attacker,"player");assert.equal(engine.attack(attacker,"player").success,false);
    state.phase="main_1";assert.equal(engine.normalSummon(a,0).success,true);state.phase="battle";engine.attack(attacker,"player");assert.equal(b.lp,4600);
    state.phase="main_1";assert.equal(engine.normalSummon(a,0).success,false);engine.endTurn();engine.endTurn();assert.equal(a.ruleZone,null);assert.ok(a.hand.includes(attacker));
});

test("生效前已完成的战斗不追溯；规则到期后正常攻击不再归幕",()=>{
    const {engine,state,a,attacker}=setup(0,"silent");engine.attack(attacker,"player");a.ruleZone.card=createCardInstance(definition("battle_recall"));assert.ok(a.monsterZone.includes(attacker));
    engine.endTurn();engine.endTurn();assert.equal(a.ruleZone,null);engine.startTurn({skipDraw:true});state.phase="battle";assert.equal(engine.attack(attacker,"player").success,true);assert.ok(a.monsterZone.includes(attacker));
});

test("AI实战与PvP恢复均遵循共享回手结果，不把回手误报为战斗破坏",()=>{
    const local=setup(1),remote=setup(),ui={addLog(){},render(){}};
    const sender=new GameController(local.state,local.engine,ui),peer=new GameController(remote.state,remote.engine,ui);
    const action=sender.chooseAiBattleAction();assert.ok(action);const result=local.engine.attack(action.attacker,action.target);assert.equal(result.destroyed,undefined);assert.ok(local.a.hand.includes(local.attacker));
    peer._applyPvpSnapshot(JSON.parse(JSON.stringify(sender._serializePvpState())));
    const actor=remote.state.currentPlayer;assert.equal(actor.monsterZone.length,0);assert.equal(actor.hand.length,1);assert.equal(remote.engine.attack(actor.hand[0],"player").success,false);sender.dispose();peer.dispose();
});

test("后端真实双方攻击、原生回手状态与重放拒绝，规则过期后保留正常攻击者",()=>{
    const rule=definition("battle_recall"),invoke=input=>JSON.parse(execFileSync(process.execPath,[fileURLToPath(new URL("../scripts/backend-rule-resolver.mjs",import.meta.url))],{encoding:"utf8",input:JSON.stringify(input)}));
    for(const seat of [0,1]){
        const players=[{ruleZone:{card:{id:rule.id},activatedTurn:2}},{}];players[seat].monsterZone=[{id:"water_009",instanceId:"attacker",fieldGeneration:1,faceUp:true,canAttack:true}];
        const request={ruleId:rule.id,state:{turn:2,phase:"battle",firstTurn:false,currentPlayerIndex:seat,players},action:{type:"attack",attackerId:"attacker",targetId:"player"}};
        const result=invoke(request);assert.equal(result.result.success,true);assert.equal(result.state.players[seat].monsterZone.length,0);assert.equal(result.state.players[seat].hand[0].instanceId,"attacker");assert.equal(result.state.players[seat].hand[0].fieldGeneration,2);assert.equal(result.state.players[1-seat].lp,6300);
        const duplicate=invoke({...request,state:result.state});assert.equal(duplicate.result.success,false);assert.equal(duplicate.state.players[1-seat].lp,6300);
        const expired=structuredClone(request);expired.state.players[0].ruleZone=null;expired.state.players[0].graveyard=[{id:rule.id}];const ordinary=invoke(expired);assert.equal(ordinary.result.success,true);assert.equal(ordinary.state.players[seat].monsterZone[0].instanceId,"attacker");
    }
});
