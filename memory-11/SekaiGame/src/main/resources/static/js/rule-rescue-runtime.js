import { hasRule } from "./rule-cards.js";

export function ruleRescuePossible(state, player) {
    // Do not inspect hidden card identities in previews or AI scoring.
    return hasRule(state, "empty_stage_rescue") && !player.monsterZone.length
        && !player.cannotSpecialSummonThisTurn && player.deck.length > 0;
}

export function settleRuleRescue(engine, player) {
    if (!ruleRescuePossible(engine.state, player)) return null;
    const index = player.deck.findIndex(card => card.type === "monster" && !card.isToken);
    if (index < 0) return null;
    const card = player.deck.splice(index, 1)[0];
    engine.resetFieldCard(card);
    card.position = "defense"; card.faceUp = true; card.faceDown = false;
    card.canAttack = false; card.setTurn = engine.state.turn;
    card.fieldGeneration = (card.fieldGeneration || 0) + 1;
    player.monsterZone.push(card);
    const effect = engine._emitSpecialSummon(player, card, "empty_stage_rescue");
    return `空台救场：${player.name}从牌库守备特殊召唤${card.name}${effect ? `，${effect}` : ""}`;
}
