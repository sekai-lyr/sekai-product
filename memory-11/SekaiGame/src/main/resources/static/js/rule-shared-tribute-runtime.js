import { hasRule } from "./rule-cards.js";
import { GAME_CONFIG } from "./constants.js";

export function ruleTributeCandidates(state, player) {
    const usable = card => !card.cannotUseAsMaterial && !(card.themedState?.statuses?.curse > 0);
    return [...player.monsterZone.filter(usable), ...(hasRule(state, "shared_tribute")
        ? state.players.filter(owner => owner !== player).flatMap(owner => owner.monsterZone.filter(card => card.faceUp && usable(card))) : [])];
}

export function ruleTributeSelectionFits(state, player, selected) {
    return player.monsterZone.length - selected.filter(card => player.monsterZone.includes(card)).length < GAME_CONFIG.MAX_MONSTER_ZONE;
}

// Public opposing cards have a negative material loss. Keep one own sacrifice
// when the summoning player's full field needs a vacancy.
export function chooseRuleTributes(state, player, needed, value) {
    const candidates = ruleTributeCandidates(state, player).sort((a, b) =>
        (player.monsterZone.includes(a) ? value(a) : -value(a)) - (player.monsterZone.includes(b) ? value(b) : -value(b)));
    if (candidates.length < needed) return [];
    const selected = candidates.slice(0, needed);
    if (!ruleTributeSelectionFits(state, player, selected)) {
        const own = candidates.find(card => player.monsterZone.includes(card));
        if (!own) return [];
        selected[selected.length - 1] = own;
    }
    return selected;
}
