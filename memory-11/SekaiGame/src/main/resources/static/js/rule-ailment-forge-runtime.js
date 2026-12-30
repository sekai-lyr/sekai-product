import { hasRule } from "./rule-cards.js";
import { AILMENTS, ailmentStacks, removeAilment } from "./status-effects.js";
import { themedEffectHandlers } from "./themed-effects.js";

const kinds = Object.keys(AILMENTS);

export function snapshotRuleAilments(state) {
    if (!hasRule(state, "ailment_forge")) return null;
    return new Map(state.players.flatMap(player => player.monsterZone.filter(card => card.faceUp)
        .map(card => [card, { generation: card.fieldGeneration || 0, stacks: kinds.map(kind => ailmentStacks(card, kind)) }])));
}

export function settleRuleAilmentForge(engine, before) {
    const state = engine.state;
    if (!before || !hasRule(state, "ailment_forge")) return;
    for (const player of state.players) for (const card of [...player.monsterZone]) {
        const old = before.get(card);
        if (!card.faceUp || !old || old.generation !== (card.fieldGeneration || 0)
            || !kinds.some((kind, index) => ailmentStacks(card, kind) > old.stacks[index])) continue;
        while ((card.themedState?.charges || 0) < 3) {
            const pair = kinds.filter(kind => ailmentStacks(card, kind) > 0).slice(0, 2);
            if (pair.length < 2) break;
            for (const kind of pair) {
                const remaining = ailmentStacks(card, kind) - 1;
                if (remaining) card.themedState.statuses[kind] = remaining;
                else removeAilment(card, kind);
            }
            // This is a rule reaction, not another manual effect activation or disruption opportunity.
            themedEffectHandlers.themedAction({ player, opponent: state.players.find(owner => owner !== player),
                card, gameState: state, engine, effect: { type: "themedAction", action: "charge" } });
        }
    }
}
