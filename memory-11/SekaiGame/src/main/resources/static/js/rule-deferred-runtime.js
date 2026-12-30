import { activeRules, ruleAllowsEffect } from "./rule-cards.js";

export function recordRuleSpellActivation(engine, player, card) {
    const indices = [];
    for (const [index, effect] of (card.effects || []).entries()) {
        if ((effect.trigger || effect.event || "manual") !== "manual" || !ruleAllowsEffect(engine.state, effect)
            || !engine._checkEffectCondition(player, effect.condition)) continue;
        if (effect.limit?.phase && !effect.limit.phase.includes(engine.state.phase)) continue;
        if (effect.limit?.onlyDuringOwnTurn && player !== engine.state.currentPlayer) continue;
        if (effect.type === "themedAction") {
            if (!engine.canActivateThemedEffect(player, card, effect)) continue;
            (player.themedUses ||= {})[`${card.id}:${index}`] = engine.state.turn;
        } else if (effect.oncePerTurn || effect.limit?.oncePerTurn) {
            if (card.oncePerTurnUsed) continue;
            card.oncePerTurnUsed = true;
        }
        indices.push(index);
    }
    return indices;
}

export function deferRuleSpell(engine, player, card, selectedTarget) {
    const rule = activeRules(engine.state).find(rule => rule.card.ruleKind === "deferred_spell");
    if (!rule || card.isFieldSpell) return null;
    const indices = recordRuleSpellActivation(engine, player, card);
    (rule.owner.ruleZone.suspendedSpells ||= []).push({ card, ownerIndex: engine.state.players.indexOf(player), indices,
        targetId: selectedTarget?.instanceId || null, targetGeneration: selectedTarget?.fieldGeneration || 0 });
    return `未寄法笺：${card.name}的效果等待规则到期结算`;
}

export function resolveDeferredRuleSpell(engine, entry) {
    const player = engine.state.players[entry.ownerIndex], resolved = [], messages = [];
    if (!player || engine.state.gameOver || engine.state.players.some(owner => owner.lp <= 0 || owner.deckOut)) return { resolved, messages };
    for (const index of entry.indices) {
        const effect = entry.card.effects[index];
        if (!effect || (effect.trigger || effect.event || "manual") !== "manual" || !ruleAllowsEffect(engine.state, effect)
            || !engine._checkEffectCondition(player, effect.condition)) continue;
        const type = engine.getEffectTargetType(effect);
        const requiresTarget = !["none", "enemy_player", "self_player", "both_players"].includes(type);
        const target = requiresTarget ? engine.getValidTargets(player, effect).find(card => card.instanceId === entry.targetId
            && (card.fieldGeneration || 0) === entry.targetGeneration) : null;
        if (requiresTarget && !target) continue;
        const message = engine._executeEffect(player, entry.card, effect, target, { ruleDeferred: true });
        resolved.push(effect);
        if (message) messages.push(message);
        if (engine.state.players.some(owner => owner.lp <= 0 || owner.deckOut)) break;
    }
    return { resolved, messages };
}

export function abandonDeferredRuleSpells(state, zone) {
    if (zone?.card.ruleKind !== "deferred_spell") return;
    for (const entry of zone.suspendedSpells || []) state.players[entry.ownerIndex]?.graveyard.push(entry.card);
    zone.suspendedSpells = [];
}
