import { activeRules, ruleAllowsEffect } from "./rule-cards.js";
import { GAME_CONFIG } from "./constants.js";

export function recordRuleRebirth(state, owner, card, generation) {
    if (card.isToken || card.type !== "monster" || !owner.graveyard.includes(card)
        || (card.fieldGeneration || 0) !== generation) return;
    for (const rule of activeRules(state).filter(rule => rule.card.ruleKind === "curtain_rebirth")) {
        const queue = rule.owner.ruleZone.rebirthQueue ||= [];
        const graveOwnerIndex = state.players.indexOf(owner);
        if (queue.some(entry => entry.instanceId === card.instanceId && entry.generation === generation)) continue;
        queue.push({ instanceId: card.instanceId, generation, graveOwnerIndex, destinationIndex: 1 - graveOwnerIndex });
    }
}

export function snapshotRuleRebirth(state) {
    return activeRules(state).filter(rule => rule.card.ruleKind === "curtain_rebirth")
        .map(rule => ({ zone: rule.owner.ruleZone, entries: [...(rule.owner.ruleZone.rebirthQueue || [])] }));
}

export function settleRuleRebirth(engine, due) {
    const state = engine.state;
    for (const { zone, entries } of due) {
        if (!activeRules(state).some(rule => rule.owner.ruleZone === zone)) continue;
        for (const entry of entries) {
            if (state.gameOver || state.players.some(player => player.lp <= 0 || player.deckOut)) return;
            const queueIndex = zone.rebirthQueue?.indexOf(entry) ?? -1;
            if (queueIndex < 0) continue;
            zone.rebirthQueue.splice(queueIndex, 1);
            const owner = state.players[entry.graveOwnerIndex], destination = state.players[entry.destinationIndex];
            if (!owner || !destination || destination.cannotSpecialSummonThisTurn
                || destination.monsterZone.length >= GAME_CONFIG.MAX_MONSTER_ZONE
                || !ruleAllowsEffect(state, { type: "specialSummonFromGraveyard" })) continue;
            const index = owner.graveyard.findIndex(card => card.instanceId === entry.instanceId
                && (card.fieldGeneration || 0) === entry.generation && card.type === "monster" && !card.isToken);
            if (index < 0) continue;
            const card = owner.graveyard.splice(index, 1)[0];
            engine.resetFieldCard(card);
            card.position = "defense"; card.faceUp = true; card.faceDown = false;
            card.canAttack = false; card.setTurn = state.turn;
            destination.monsterZone.push(card);
            engine._emitSpecialSummon(destination, card, "curtain_rebirth");
            engine.emit("onRuleRebirth", { player: destination, sourcePlayer: owner, summonedCard: card });
        }
    }
}
