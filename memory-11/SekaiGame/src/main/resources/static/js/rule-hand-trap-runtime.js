import { hasRule, ruleAllowsEffect } from "./rule-cards.js";
import { themedActionParams } from "./themed-effects.js";

export const ruleHandTrapsActive = state => hasRule(state, "hand_traps");

export function ruleTrapCandidates(state, owner) {
    return [...owner.spellTrapZone, ...(ruleHandTrapsActive(state) ? owner.hand.filter(card => card.type === "trap") : [])];
}

export function ruleTrapReady(state, owner, card) {
    if (card.type !== "trap") return false;
    if (owner.hand.includes(card)) return ruleHandTrapsActive(state) && !card.cannotActivateThisTurn && !card.effectNegated
        && !(card.themedState?.sealedUntil >= state.turn) && !(card.themedState?.statuses?.curse > 0);
    return owner.spellTrapZone.includes(card) && card.faceDown && card.canActivate && card.setTurn < state.turn;
}

// A response is committed only after all costs for its rule-legal parts fit.
// The activating hand card cannot also be discarded to pay for itself.
export function ruleTrapResponsePlan(engine, owner, card, triggerType, eventContext = {}, extraLifeCost = 0) {
    if (card.effectNegated || card.themedState?.sealedUntil >= engine.state.turn || card.themedState?.statuses?.curse > 0) return null;
    const effects = card.effects?.length ? card.effects : card.effect ? [card.effect] : [];
    const entries = effects.map((effect, index) => ({ effect, index })).filter(({ effect }) =>
        (effect.trigger || effect.event || "manual") === triggerType && ruleAllowsEffect(engine.state, effect)
        && (!effect.limit?.phase || effect.limit.phase.includes(engine.state.phase))
        && (!effect.limit?.onlyDuringOwnTurn || owner === engine.state.currentPlayer)
        && (effect.type === "themedAction" ? owner.themedUses?.[`${card.id}:${card.effects.indexOf(effect)}`] !== engine.state.turn
            : !((effect.oncePerTurn || effect.limit?.oncePerTurn) && card.oncePerTurnUsed)));
    if (!entries.some(({ effect }) => engine._checkEffectCondition(owner, effect.condition)
        && (effect.type !== "themedAction" || engine.canActivateThemedEffect(owner, card, effect, eventContext)))) return null;
    let life = extraLifeCost, discards = 0;
    for (const { effect } of entries) {
        if (effect.cost?.type === "payLife") life += Number(effect.cost.value) || 0;
        else if (effect.cost?.type === "discard") discards += Number(effect.cost.value) || 0;
        else if (effect.cost && !engine._checkCost(owner, effect.cost, { dryRun: true, exclude: card }).ok) return null;
        if (effect.type === "themedAction") life += Number(themedActionParams(effect).cost) || 0;
    }
    if ((life > 0 && owner.lp <= life) || owner.hand.filter(item => item !== card).length < discards) return null;
    return { effects: entries.map(entry => entry.effect), indices: entries.map(entry => entry.index) };
}
