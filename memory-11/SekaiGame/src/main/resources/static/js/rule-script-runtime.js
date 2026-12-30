import { activeRules } from "./rule-cards.js";

function allCards(state) {
    return state.players.flatMap(player => [
        ...["hand", "deck", "monsterZone", "spellTrapZone", "graveyard", "banished", "extraDeck"]
            .flatMap(zone => player[zone] || []),
        ...(player.fieldZone ? [player.fieldZone] : []),
        ...(player._tempBanished || []).map(entry => entry.card),
        ...(player.ruleZone?.marketCards || []).map(entry => entry.card),
    ]);
}

function restore(card) {
    card.effects = structuredClone(card._ruleOriginalEffects || []);
    delete card._ruleOriginalEffects;
    delete card.ruleEffectSourceId;
    delete card.ruleEffectLeaseId;
}

export function settleRuleScriptRotation(state) {
    const rule = activeRules(state).find(rule => rule.card.ruleKind === "script_circuit");
    if (!rule || state.players.some(player => player.lp <= 0 || player.deckOut)) return;
    for (const player of state.players) {
        const actors = player.monsterZone.filter(card => card.faceUp && !card.isToken);
        if (actors.length < 2) continue;
        const scripts = actors.map(card => ({ effects: structuredClone(card.effects || []), sourceId: card.ruleEffectSourceId || card.id }));
        for (const [index, actor] of actors.entries()) {
            actor._ruleOriginalEffects ||= structuredClone(actor.effects || []);
            const script = scripts[(index + actors.length - 1) % actors.length];
            actor.effects = script.effects;
            actor.ruleEffectSourceId = script.sourceId;
            actor.ruleEffectLeaseId = rule.card.instanceId;
        }
    }
}

export function restoreRuleScripts(state, zone) {
    if (zone?.card.ruleKind !== "script_circuit") return;
    for (const card of allCards(state)) {
        if (card.ruleEffectLeaseId === zone.card.instanceId) restore(card);
    }
}

export function reconcileRuleScripts(state) {
    const leases = new Set(activeRules(state).filter(rule => rule.card.ruleKind === "script_circuit").map(rule => rule.card.instanceId));
    for (const card of allCards(state)) {
        if (card.ruleEffectSourceId && !leases.has(card.ruleEffectLeaseId)) restore(card);
    }
}
