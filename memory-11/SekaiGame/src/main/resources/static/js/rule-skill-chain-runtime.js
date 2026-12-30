import { hasRule } from "./rule-cards.js";

export function settleRuleSkillChain(engine, player, card, attemptedIndices, generation, sourceEffects, eventContext) {
    const state = engine.state;
    if (eventContext.ruleSkillChain || !attemptedIndices.length || !hasRule(state, "skill_chain") || card.type !== "monster") return null;
    const messages = [];
    for (let index = 0; index < sourceEffects.length; index++) {
        if (!hasRule(state, "skill_chain") || state.gameOver || state.players.some(owner => owner.lp <= 0 || owner.deckOut)
            || !player.monsterZone.includes(card) || !card.faceUp || (card.fieldGeneration || 0) !== generation || card.effects !== sourceEffects) break;
        if (attemptedIndices.includes(index) || (sourceEffects[index].trigger || sourceEffects[index].event || "manual") !== "manual") continue;
        const effect = sourceEffects[index], resolvingSelection = !!eventContext.selectedTarget;
        if (!engine.getMonsterEffectAvailability(player, card, index, { resolvingSelection }).canActivate) continue;
        const type = engine.getEffectTargetType(effect), needsTarget = !["none", "enemy_player", "self_player", "both_players"].includes(type);
        const target = needsTarget ? engine.getValidTargets(player, effect)[0] : null;
        if (needsTarget && !target) continue;
        const result = engine.triggerAllEffects(player, card, "manual", { effectIndex: index, selectedTarget: target, ruleSkillChain: true, resolvingSelection });
        if (result) messages.push(result);
    }
    return messages.length ? `连奏许可：${messages.join("，")}` : null;
}
