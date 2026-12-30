import { activeRules, hasRule } from "./rule-cards.js";
import { GAME_CONFIG } from "./constants.js";

export function deferRuleBattleDamage(state, player, amount) {
    const rule = activeRules(state).find(rule => rule.card.ruleKind === "damage_escrow");
    if (!rule || amount <= 0) return false;
    const seat = state.players.indexOf(player);
    const debts = rule.owner.ruleZone.damageDebts ||= {};
    debts[seat] = (debts[seat] || 0) + Math.floor(amount);
    return true;
}

export function settleRuleDamageDebts(state, { expiringZone = null } = {}) {
    const zones = expiringZone ? [expiringZone]
        : activeRules(state).filter(rule => rule.card.ruleKind === "damage_escrow").map(rule => rule.owner.ruleZone);
    for (const zone of zones) {
        if (zone.card.ruleKind !== "damage_escrow") continue;
        for (const [seat, player] of state.players.entries()) {
            if (!expiringZone && player !== state.currentPlayer) continue;
            const debt = zone.damageDebts?.[seat] || 0;
            if (zone.damageDebts) zone.damageDebts[seat] = 0;
            if (debt) player.takeDamage(debt);
        }
    }
}

export function routeRuleDraw(engine, player, card) {
    if (!hasRule(engine.state, "backstage_supply") || !["spell", "trap"].includes(card.type)
        || player.spellTrapZone.length >= GAME_CONFIG.MAX_SPELL_TRAP_ZONE) return null;
    engine.resetFieldCard(card);
    card.faceDown = true; card.faceUp = false;
    card.canActivate = false; card.setTurn = engine.state.turn;
    player.spellTrapZone.push(card);
    return { destination: "spellTrapZone", message: `${player.name}抽到${card.name}，帷幕后勤将其盖放到后场` };
}
