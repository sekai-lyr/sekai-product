import { activeRules, hasRule } from "./rule-cards.js";
import { recordRuleRoyalAnchor } from "./rule-royal-runtime.js";

const CONCERT_ATTRIBUTES = ["fire", "water", "wind", "earth", "light", "dark"];

export function recordRuleSummon(state, player, card) {
    if (card.isToken || !card.faceUp || card.type !== "monster" || !player.monsterZone.includes(card)) return;
    recordRuleRoyalAnchor(state, player, card);
    const attribute = card.attribute || card.element;
    if (!CONCERT_ATTRIBUTES.includes(attribute)) return;
    const seat = state.players.indexOf(player);
    for (const rule of activeRules(state).filter(rule => rule.card.ruleKind === "sixfold_finale")) {
        const records = rule.owner.ruleZone.summonedAttributes ||= {};
        const seen = records[seat] ||= [];
        if (!seen.includes(attribute)) seen.push(attribute);
    }
}

export function ruleSpecialVictory(state, player) {
    if (player.lp <= 0 || player.deckOut) return null;
    const seat = state.players.indexOf(player);
    for (const rule of activeRules(state).filter(rule => rule.card.ruleKind === "sixfold_finale")) {
        if (CONCERT_ATTRIBUTES.every(attribute => rule.summonedAttributes?.[seat]?.includes(attribute))) {
            return { success: true, setId: "sixfold_finale", required: 6, reason: "六色终章：记录全部六种属性的角色登场" };
        }
    }
    return null;
}

export function settleRuleEmptyDeck(state, player) {
    if (state.gameOver || player.deckOut || player.lp <= 0 || player.deck.length || !player.graveyard.length) return;
    const seat = state.players.indexOf(player);
    for (const rule of activeRules(state).filter(rule => rule.card.ruleKind === "second_volume")) {
        if (rule.reboundUsed?.[seat]) continue;
        (rule.owner.ruleZone.reboundUsed ||= {})[seat] = true;
        player.deck.push(...player.graveyard.splice(0));
        return;
    }
}

export function settleRuleInheritance(engine, player, destroyed) {
    if (!hasRule(engine.state, "legacy_score") || !player.graveyard.includes(destroyed) || destroyed.isToken) return;
    engine._executeEffect(player, destroyed, {
        type: "themedAction", action: "inherit", trigger: "onDestroyed", params: { limit: 4 },
    });
}
