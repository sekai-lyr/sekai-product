import { activeRules } from "./rule-cards.js";

function context(state, player, ruleId, spellId) {
    const blocked = message => ({ error: message });
    if (state.gameOver || !state.players.includes(player)) return blocked("对局已结束或玩家无效");
    const rule = activeRules(state).find(rule => rule.card.ruleKind === "hand_borrow" && rule.card.instanceId === ruleId);
    if (!rule) return blocked("透页借演未生效");
    if (player !== state.currentPlayer || !["main_1", "main_2"].includes(state.phase)) return blocked("只能在自己的主要阶段借演");
    const zone = rule.owner.ruleZone, seat = state.players.indexOf(player);
    if (zone.handBorrowUses?.[seat] === state.turn) return blocked("本回合已经借演过");
    const opponent = state.players[1 - seat], index = opponent.hand.findIndex(card => card.instanceId === spellId);
    const card = opponent.hand[index];
    if (!card || card.type !== "spell") return blocked("所选卡不再是对手手牌中的魔法");
    if (card.cannotActivateThisTurn) return blocked("该魔法本回合不能发动");
    return { zone, seat, opponent, index, card };
}

export function ruleHandBorrowAvailability(engine, player, ruleId, spellId) {
    const ctx = context(engine.state, player, ruleId, spellId);
    if (ctx.error) return { canBorrow: false, reason: ctx.error };
    // Account for the new holder's hand conditions in a synchronous dry run.
    // No events or payments occur, and both arrays are restored before returning.
    ctx.opponent.hand.splice(ctx.index, 1); player.hand.push(ctx.card);
    try {
        const check = engine.canPlayEffect(player, ctx.card);
        if (!check.canPlay) return { canBorrow: false, reason: check.reason };
        const effect = engine.getActivationEffect(ctx.card), type = engine.getEffectTargetType(effect);
        const needsTarget = !["none", "enemy_player", "self_player", "both_players"].includes(type);
        return { canBorrow: true, reason: "使用自己的资源发动对方手牌中的魔法", needsTarget,
            validTargets: needsTarget ? engine.getValidTargets(player, effect) : [] };
    } finally {
        player.hand.splice(player.hand.indexOf(ctx.card), 1); ctx.opponent.hand.splice(ctx.index, 0, ctx.card);
    }
}

export function borrowRuleHandSpell(engine, player, ruleId, spellId, targetId = null, targetGeneration = 0) {
    const check = ruleHandBorrowAvailability(engine, player, ruleId, spellId);
    if (!check.canBorrow) return { success: false, message: check.reason };
    const target = check.needsTarget ? check.validTargets.find(card => card.instanceId === targetId
        && (card.fieldGeneration || 0) === targetGeneration) : null;
    if (check.needsTarget && !target) return { success: false, needsTarget: !targetId, message: "请选择仍合法的同一登场实例，借演未执行" };
    const ctx = context(engine.state, player, ruleId, spellId);
    ctx.opponent.hand.splice(ctx.index, 1); player.hand.push(ctx.card);
    const result = engine.activateSpell(player, player.hand.length - 1, target, ctx.card.instanceId);
    if (!result.success) {
        player.hand.splice(player.hand.indexOf(ctx.card), 1); ctx.opponent.hand.splice(ctx.index, 0, ctx.card);
        return result;
    }
    (ctx.zone.handBorrowUses ||= {})[ctx.seat] = engine.state.turn;
    return { ...result, ruleBorrowed: true, message: `透页借演：${player.name}使用${ctx.opponent.name}的魔法，${result.message}` };
}
