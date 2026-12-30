import { activeRules } from "./rule-cards.js";

export function ruleCycleAvailability(engine, player, zone) {
    const state = engine.state, blocked = reason => ({ canCycle: false, reason });
    if (state.gameOver || !state.players.includes(player) || player.lp <= 0 || player.deckOut) return blocked("对局已结束或玩家无效");
    if (!activeRules(state).some(rule => rule.owner.ruleZone === zone && rule.card.ruleKind === "character_cycle")) return blocked("卸装换页未生效");
    if (player !== state.currentPlayer || !["main_1", "main_2"].includes(state.phase)) return blocked("仅自己主要阶段可以换页");
    if (state.pendingBattleReplay || state.pendingAction || state.pendingTribute || state.pendingResponse
        || engine.pendingBattleTrapConfirm || engine._pendingReactiveTrapConfirm) return blocked("请先完成当前选择或结算");
    if (zone.cycleUses?.[state.players.indexOf(player)] === state.turn) return blocked("本回合已经换页");
    if (!player.hand.some(card => card.type === "monster" && card.enabled !== false && !card.isToken)) return blocked("需要一张可弃置的手牌角色");
    return { canCycle: true, reason: "每回合一次，确认后弃置手牌角色并尝试抽一张；空库仍可发动并按原规则处理" };
}

export function cycleRuleCharacter(engine, player, ruleId, instanceId) {
    const state = engine.state, zone = state.players.find(owner => owner.ruleZone?.card.instanceId === ruleId)?.ruleZone;
    const check = ruleCycleAvailability(engine, player, zone);
    if (!check.canCycle) return { success: false, message: check.reason };
    const index = player.hand.findIndex(card => card.instanceId === instanceId);
    const card = player.hand[index];
    if (!card || card.type !== "monster" || card.enabled === false || card.isToken) return { success: false, message: "所选卡不再是可弃置的同一手牌角色" };
    // Consume the budget before native draw hooks: a recycled source cannot repeat this activation.
    (zone.cycleUses ||= {})[state.players.indexOf(player)] = state.turn;
    player.hand.splice(index, 1); player.graveyard.push(card);
    const draw = engine.drawCard(player, { effectDraw: true });
    return { success: true, card, draw, message: `卸装换页：${player.name}弃置${card.name}；${draw.message || "尝试抽一张卡"}` };
}
