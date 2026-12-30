import { activeRules } from "./rule-cards.js";

const identity = card => `${card.instanceId}:${card.fieldGeneration || 0}`;
export function recordRuleRoyalAnchor(state, owner, card) {
    if (!card?.faceUp || card.isToken || card.type !== "monster" || !owner.monsterZone.includes(card)) return;
    const seat = state.players.indexOf(owner);
    for (const rule of activeRules(state).filter(rule => rule.card.ruleKind === "royal_anchor")) {
        const anchors = rule.owner.ruleZone.royalAnchors ||= {};
        anchors[seat] ||= { identity: identity(card), name: card.name };
    }
}

export function bindRuleRoyalAnchors(state) {
    for (const owner of state.players) {
        const card = owner.monsterZone.find(card => card.faceUp && !card.isToken);
        if (card) recordRuleRoyalAnchor(state, owner, card);
    }
}

export function ruleRoyalDefeatedSeats(state, cards) {
    const destroyed = new Set(cards.filter(Boolean).map(identity)), defeated = new Set();
    for (const rule of activeRules(state).filter(rule => rule.card.ruleKind === "royal_anchor")) {
        for (const seat of [0, 1]) if (destroyed.has(rule.royalAnchors?.[seat]?.identity)) defeated.add(seat);
    }
    return [...defeated];
}

export function recordRuleRoyalDestruction(state, card) {
    for (const seat of ruleRoyalDefeatedSeats(state, [card])) state.players[seat].ruleDefeatReason = "royal_anchor";
}

export function resolveRuleRoyalDefeat(state) {
    if (!state.players.some(player => player.ruleDefeatReason === "royal_anchor")) return false;
    const dead = state.players.map(player => player.ruleDefeatReason === "royal_anchor" || player.lp <= 0 || player.deckOut);
    state.isDraw = dead[0] && dead[1];
    state.winner = state.isDraw ? null : dead[0] ? 1 : 0;
    state.winReason = state.isDraw ? "双方同时满足败北条件" : `花冠之誓：${state.players[dead[0] ? 0 : 1].name}的誓席被破坏`;
    state.gameOver = true;
    return true;
}
