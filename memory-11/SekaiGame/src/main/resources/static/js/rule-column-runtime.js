import { hasRule } from "./rule-cards.js";

export function ruleColumnPartner(state, owner, card) {
    if (!hasRule(state, "column_chain")) return null;
    const index = owner.monsterZone.indexOf(card);
    const opponent = state.players.find(player => player !== owner);
    const partner = index >= 0 ? opponent.monsterZone[index] : null;
    return partner ? { owner: opponent, card: partner, generation: partner.fieldGeneration || 0 } : null;
}

export function ruleColumnEchoDestroys(state, owner, source, target) {
    const partner = ruleColumnPartner(state, owner, source);
    return partner?.card === target && !target.cannotBeDestroyedByEffect
        && !(target.themedState?.shelterUntil >= state.turn);
}

export function settleRuleColumnEcho(engine, partner) {
    if (!partner || engine._resolvingRuleColumnEcho || !hasRule(engine.state, "column_chain")) return;
    if (!partner.owner.monsterZone.includes(partner.card)
        || (partner.card.fieldGeneration || 0) !== partner.generation) return;
    // Echo destruction gets normal effects and immunity, but never starts another echo.
    engine._resolvingRuleColumnEcho = true;
    try {
        engine.destroyFieldMonster(partner.owner, partner.card);
    } finally {
        engine._resolvingRuleColumnEcho = false;
    }
}
