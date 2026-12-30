// Only the room's saved position and the server-shuffled opening decks enter this worker.
import { GameController } from "../js/controller.js";
import { GameState, Player } from "../js/model.js";
import { GameEngine } from "../js/engine.js";
import { getCardById } from "../js/catalog.js";
import { GAME_CONFIG, PHASE } from "../js/constants.js";

function play({ state: previous, decks, names, seat, turn, action: a }) {
    const state = new GameState();
    state.players = [0, 1].map(i => {
        const p = new Player(names[i], previous ? [] : decks[i].map(getCardById), null, true);
        p.deck.forEach((card, index) => { card.instanceId = "pvp-" + (i ^ seat) + "-" + index; });
        return p;
    });
    const engine = new GameEngine(state);
    const codec = Object.create(GameController.prototype);
    Object.assign(codec, { state, engine });
    if (previous) {
        codec._applyPvpSnapshot(previous, a.type === "turnStart");
    } else {
        if (turn !== 1 || a.type !== "turnStart") throw Error("等待开局");
        for (let i = 0; i < GAME_CONFIG.START_HAND_SIZE; i++) for (const p of state.players) engine.drawCard(p);
        state.currentPlayerIndex = 0;
    }
    if (state.gameOver || state.currentPlayerIndex !== 0) throw Error("不在行动回合");
    const p = state.currentPlayer, other = state.opponentPlayer;
    const card = p.hand[a.cardIndex], monster = p.monsterZone[a.monsterIndex];
    const set = p.spellTrapZone.find(c => c.instanceId === a.cardData?.instanceId);
    const target = a.targetId ? codec._resolvePvpTarget(a.targetId) || state.players.flatMap(owner => owner.spellTrapZone).find(c => c.instanceId === a.targetId) : null;
    if (a.targetId && !target) throw Error("目标已经离场");
    if (a.type === "turnStart") {
        if (state.turn !== turn - 1 || previous && state.phase !== PHASE.END) throw Error("回合已开始");
        state.firstTurn = turn === 1;
        engine.startTurn({ skipDraw: state.firstTurn });
        if (!engine.checkGameOver()) {
            state.phase = PHASE.STANDBY;
            engine.emit("onPhaseStart", { player: p, phase: PHASE.STANDBY });
            state.phase = PHASE.MAIN_1;
        }
    } else {
        if (state.turn !== turn || state.phase === PHASE.END) throw Error("回合不同步");
        if (a.type === "attack") {
            if (turn === 1 || p.skipBattlePhase || state.phase === PHASE.MAIN_2) throw Error("当前不能攻击");
            if (state.phase === PHASE.MAIN_1) state.phase = PHASE.BATTLE;
        } else if (a.type !== "endTurn") {
            if (state.pendingBattleReplay) throw Error("请先完成战斗卷回");
            if (state.phase === PHASE.BATTLE) state.phase = PHASE.MAIN_2;
            if (![PHASE.MAIN_1, PHASE.MAIN_2].includes(state.phase)) throw Error("不在主要阶段");
        }
        if (a.cardData && !a.fromSet && a.type !== "activateSetTrap" && card?.instanceId !== a.cardData.instanceId)
            throw Error("手牌已变化");
        let result;
        switch (a.type) {
            case "attack": {
                const attacker = p.monsterZone[a.attackerIndex];
                const defender = a.targetType === "player" ? "player" : other.monsterZone[a.targetIndex];
                if (!attacker || !defender) throw Error("攻击对象无效");
                result = engine.attack(attacker, defender);
                break;
            }
            case "summon":
                if (!card || !["attack", "defense"].includes(a.position)) throw Error("召唤无效");
                if (a.futureSummon) result = engine.futureRuleSummon(p, card.instanceId);
                else {
                    result = engine.normalSummon(p, a.cardIndex, a.position, !!a.faceDown);
                    if (result.needsTribute) {
                        for (const id of a.materialIds || []) {
                            const material = [...p.monsterZone, ...other.monsterZone].find(c => c.instanceId === id);
                            if (!material || !engine.selectTribute(material).success) throw Error("祭品无效");
                        }
                        result = engine.confirmTribute();
                    }
                }
                break;
            case "set": result = engine.setCard(p, a.cardIndex); break;
            case "flipSummon": result = engine.flipSummon(p, monster); break;
            case "changePosition": result = engine.changePosition(p, monster); break;
            case "activateRule": result = engine.activateRule(p, a.cardIndex); break;
            case "activateSetTrap": result = engine.activateSetTrap(p, set); break;
            case "activateSpell": result = a.fromSet ? engine.activateSetSpell(p, set, target)
                : engine.activateSpell(p, a.cardIndex, target, card?.instanceId); break;
            case "activateMonsterEffect": {
                if (!monster || !engine.getMonsterEffectAvailability(p, monster, a.effectIndex).canActivate) throw Error("技能不可用");
                const effect = monster.effects[a.effectIndex];
                const type = engine.getEffectTargetType(effect);
                if (!["none", "enemy_player", "self_player", "both_players"].includes(type)
                    && !engine.getValidTargets(p, effect).includes(target)) throw Error("技能目标无效");
                engine.triggerAllEffects(p, monster, "manual", { effectIndex: a.effectIndex, selectedTarget: target });
                result = { success: true };
                break;
            }
            case "declareRuleBookmark": result = engine.declareRuleBookmark(p, a.ruleId, a.preference); break;
            case "cycleRuleCharacter": result = engine.cycleRuleCharacter(p, a.ruleId, a.instanceId); break;
            case "shiftRuleFormation": result = engine.shiftRuleFormation(p, a.ruleId, a.firstId, a.firstGeneration, a.secondId, a.secondGeneration); break;
            case "borrowHandSpell": result = engine.borrowRuleHandSpell(p, a.ruleInstanceId, a.instanceId, a.targetId, a.targetGeneration); break;
            case "tradeRuleMarket": result = engine.tradeRuleMarket(p, a.ruleInstanceId, a.offeredInstanceId, a.wantedInstanceId); break;
            case "endTurn":
                engine.discardToEndLimit(p);
                state.phase = PHASE.END;
                engine.endTurn();
                result = { success: true };
                break;
            default: throw Error("未知对局动作");
        }
        if ((!result?.success && !result?.replay && !result?.attackCanceled) || result?.needsTribute)
            throw Error(result?.message || "操作不合法");
    }
    engine.checkGameOver();
    return codec._serializePvpState();
}

let input = "";
for await (const chunk of process.stdin) input += chunk;
try {
    process.stdout.write(JSON.stringify({ success: true, state: play(JSON.parse(input)) }));
} catch (error) {
    process.stdout.write(JSON.stringify({ success: false, error: error.message }));
}
