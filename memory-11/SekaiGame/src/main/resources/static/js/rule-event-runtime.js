import { activeRules, hasRule } from "./rule-cards.js";
import { createCardInstance } from "./model.js";
import { GAME_CONFIG } from "./constants.js";
import { settleRuleDamageDebts } from "./rule-routing-runtime.js";
import { restoreRuleScripts } from "./rule-script-runtime.js";
import { closeRuleMarket } from "./rule-market-runtime.js";
import { closeRuleWager } from "./rule-wager-runtime.js";
import { resolveDeferredRuleSpell } from "./rule-deferred-runtime.js";
import { settleRuleSpellEcho } from "./rule-turn-runtime.js";
import { transmuteRuleSpell } from "./rule-paper-runtime.js";

// These are resolution hooks, shared by the interactive duel and the server worker.
export function settleRuleSummon(engine, owner, card, { faceDown = false, isFlipSummon = false } = {}) {
    if (!hasRule(engine.state, "mirror_birth") || faceDown || isFlipSummon || card.isToken) return;
    const opponent = engine.state.players.find(player => player !== owner);
    if (opponent.monsterZone.length >= GAME_CONFIG.MAX_MONSTER_ZONE) return;
    const rule = activeRules(engine.state).find(entry => entry.card.ruleKind === "mirror_birth");
    const token = createCardInstance({ id: "rule_mirror_token", name: "镜生衍生物", type: "monster",
        attack: Number(card.attack) || 0, defense: Number(card.defense) || 0,
        level: Number(card.level) || 1, effects: [], isToken: true });
    token.instanceId = `${rule.card.instanceId}:mirror:${card.instanceId}:${card.fieldGeneration || 0}`;
    token.ruleMirrorSourceId = card.id;
    token.position = "defense";
    token.canAttack = false;
    token.setTurn = engine.state.turn;
    opponent.monsterZone.push(token);
    engine._emitSpecialSummon(opponent, token, "mirror_birth");
}

export function settleRuleSpellDestination(state, player, card) {
    const rule = activeRules(state).find(entry => entry.card.ruleKind === "bottled_spell");
    if (!rule || card.isFieldSpell) {
        player.graveyard.push(card);
        return;
    }
    player.banished.push(card);
    (rule.owner.ruleZone.archivedSpells ||= []).push({
        instanceId: card.instanceId, ownerIndex: state.players.indexOf(player),
    });
}

export function settleRuleExpiry(state, zone, engine) {
    closeRuleWager(state, zone);
    if (zone.card.ruleKind === "deferred_spell") {
        for (const entry of (zone.suspendedSpells || []).splice(0)) {
            const player = state.players[entry.ownerIndex];
            const transmuted = state.gameOver || state.players.some(owner => owner.lp <= 0 || owner.deckOut) ? null
                : transmuteRuleSpell(engine, player, entry.card, { deferred: true });
            const { resolved, messages } = transmuted ? { resolved: [], messages: [transmuted] } : resolveDeferredRuleSpell(engine, entry);
            if (resolved.length) settleRuleSpellEcho(engine, player, { ...entry.card, effects: resolved });
            settleRuleSpellDestination(state, player, entry.card);
            engine.emit("onDeferredSpellResolved", { player, card: entry.card, message: messages.join("，") || "目标或效果条件失效" });
        }
    }
    closeRuleMarket(state, zone);
    restoreRuleScripts(state, zone);
    settleRuleDamageDebts(state, { expiringZone: zone });
    if (zone.card.ruleKind !== "bottled_spell") return;
    for (const entry of zone.archivedSpells || []) {
        const player = state.players[entry.ownerIndex];
        if (!player) continue;
        const index = player.banished.findIndex(card => card.instanceId === entry.instanceId);
        // Only the exact instance still in exile returns; a previously moved card is not duplicated.
        if (index >= 0) player.hand.push(player.banished.splice(index, 1)[0]);
    }
    zone.archivedSpells = [];
}

export function settleRuleBattleMill(engine, player, amount) {
    if (!hasRule(engine.state, "paper_wounds") || amount <= 0) return false;
    const milled = player.deck.splice(0, Math.ceil(amount / 500));
    player.graveyard.push(...milled);
    for (const card of milled) {
        const event = { sourceCard: card, sourcePlayer: player, sentCard: card, cause: "rule_mill" };
        engine.emit("onSentToGraveyard", event);
        engine.triggerEvent("onSentToGraveyard", event);
    }
    // Milling an empty deck does not itself set deckOut; an unsuccessful draw still does.
    return true;
}

export function settleRuleTokenDepartures(state) {
    for (const player of state.players) {
        for (const zone of ["hand", "deck", "graveyard", "banished", "extraDeck"]) {
            player[zone] = player[zone].filter(card => !["rule_mirror_token", "rule_paper_token"].includes(card.id));
        }
    }
}
