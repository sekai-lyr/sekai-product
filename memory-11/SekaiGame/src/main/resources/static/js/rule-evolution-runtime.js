import { hasRule } from "./rule-cards.js";

export function settleRuleEvolution(engine) {
    const state = engine.state;
    if (!hasRule(state, "evolution_ladder") || state.players.some(player => player.lp <= 0 || player.deckOut)) return;
    // Snapshot both proposals before native summon effects can change the other formation.
    const proposals = state.players.map(player => {
        const actors = player.monsterZone.filter(card => card.faceUp && !card.isToken);
        const source = actors.reduce((lowest, card) => !lowest || card.level < lowest.level ? card : lowest, null);
        const next = source && player.deck.find(card => card.type === "monster" && !card.isToken && card.level === source.level + 1);
        return { player, source, next, generation: source?.fieldGeneration || 0 };
    });
    for (const { player, source, next, generation } of proposals) {
        if (!source || !next || player.cannotSpecialSummonThisTurn || state.gameOver
            || state.players.some(owner => owner.lp <= 0 || owner.deckOut)) continue;
        const slot = player.monsterZone.indexOf(source), deckIndex = player.deck.indexOf(next);
        if (slot < 0 || deckIndex < 0 || !source.faceUp || next.level !== source.level + 1
            || (source.fieldGeneration || 0) !== generation) continue;
        player.deck.splice(deckIndex, 1);
        player.monsterZone.splice(slot, 1);
        engine.resetFieldCard(source);
        player.deck.push(source);
        engine.resetFieldCard(next);
        next.faceUp = true; next.faceDown = false; next.position = "defense";
        next.canAttack = false; next.setTurn = state.turn;
        player.monsterZone.splice(slot, 0, next);
        engine._emitSpecialSummon(player, next, "evolution_ladder");
        engine.emit("onRuleEvolution", { player, sourceCard: source, summonedCard: next });
    }
}
