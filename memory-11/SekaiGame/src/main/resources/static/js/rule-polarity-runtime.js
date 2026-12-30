import { hasRule } from "./rule-cards.js";

export function ruleDrawSource(state, player) {
    return hasRule(state, "foreign_draw") ? state.players.find(owner => owner !== player) : player;
}

export function replaceRuleHealing(state, player, amount) {
    if (!hasRule(state, "bitter_medicine")) return false;
    player.takeDamage(amount);
    return true;
}

export function compareRuleBattlePower(state, attacker, defender) {
    const comparison = Math.sign(attacker - defender);
    return hasRule(state, "low_power_wins") ? -comparison : comparison;
}
