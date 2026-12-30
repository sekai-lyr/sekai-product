import { hasRule } from "./rule-cards.js";
import { GAME_CONFIG } from "./constants.js";

export function ruleFutureSummonAvailability(engine, player, card) {
    const state = engine.state, blocked = reason => ({ canBorrow: false, reason });
    if (state.gameOver || !hasRule(state, "future_summon")) return blocked("预支登台未生效");
    if (player !== state.currentPlayer || !card || !player.hand.includes(card) || card.type !== "monster") return blocked("需要自己手牌中的角色");
    const pending = state.pendingTribute;
    if (!["main_1", "main_2"].includes(state.phase)
        && !(state.phase === "tribute_select" && pending?.player === player && pending.card === card)) return blocked("仅自己主要阶段的召唤选择可预支");
    if (pending && (pending.player !== player || pending.card !== card)) return blocked("请先完成原祭品选择");
    if (state.pendingAction || state.pendingResponse || state.pendingBattleReplay || engine.pendingBattleTrapConfirm || engine._pendingReactiveTrapConfirm) return blocked("请先完成当前选择或结算");
    if (player.normalSummonUsed && player.additionalNormalSummon <= 0) return blocked("没有剩余的通常召唤机会");
    if (player.monsterZone.length >= GAME_CONFIG.MAX_MONSTER_ZONE) return blocked("角色区已满，预支不能腾出位置");
    const draws = engine.getTributeNeeded(card.level);
    if (!draws) return blocked("此角色不需要祭品，正常召唤即可");
    return { canBorrow: true, draws, reason: `欠${draws}次未来抽牌，替代全部祭品` };
}

export function futureRuleSummon(engine, player, instanceId, faceDown = false) {
    const state = engine.state, card = player.hand.find(card => card.instanceId === instanceId);
    const check = ruleFutureSummonAvailability(engine, player, card);
    if (!check.canBorrow) return { success: false, message: check.reason };
    const pending = state.pendingTribute;
    if (pending) {
        faceDown = !!pending.setFaceDown;
        state.phase = pending.previousPhase || "main_1";
        state.pendingTribute = null;
        state.tributeNeeded = 0; state.tributeSelected = [];
    }
    player.ruleFutureDrawDebt += check.draws;
    const result = engine._executeSummon(player, player.hand.indexOf(card), faceDown ? "defense" : "attack", faceDown);
    if (result.success) result.message = `预支登台：欠下${check.draws}次未来抽牌；${result.message}；当前尚欠${player.ruleFutureDrawDebt}次抽牌`;
    return result;
}
