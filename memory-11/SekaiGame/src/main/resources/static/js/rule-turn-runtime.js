import { hasRule, ruleAllowsEffect } from "./rule-cards.js";
import { AILMENTS, ailmentStacks, ailmentValue, applyAilment } from "./status-effects.js";
import { createCardInstance } from "./model.js";
import { GAME_CONFIG } from "./constants.js";
import { settleRuleEvolution } from "./rule-evolution-runtime.js";
import { snapshotRuleRebirth, settleRuleRebirth } from "./rule-rebirth-runtime.js";
import { snapshotRuleAilments, settleRuleAilmentForge } from "./rule-ailment-forge-runtime.js";

export function settleRuleTurnStart(player) {
    player.additionalNormalSummon += player.pendingRuleSummonCredit ? 1 : 0;
    player.pendingRuleSummonCredit = 0;
}

export function settleRuleTurnEnd(engine, rebirthDue = snapshotRuleRebirth(engine.state)) {
    const state = engine.state;
    if (state.gameOver || state.players.some(player => player.lp <= 0 || player.deckOut)) return;
    settleRuleEvolution(engine);
    settleRuleRebirth(engine, rebirthDue);
    if (state.gameOver || state.players.some(player => player.lp <= 0 || player.deckOut)) return;
    if (hasRule(state, "summon_bank")) {
        if (!state.currentPlayer.normalSummonUsed) state.currentPlayer.pendingRuleSummonCredit = 1;
    }
    if (hasRule(state, "ailment_ripple")) {
        // All recipients and sources are snapshotted; a newly infected unit never becomes a source here.
        const spread = state.players.flatMap(player => Object.keys(AILMENTS).flatMap(kind => {
            const source = player.monsterZone.find(card => card.faceUp && ailmentStacks(card, kind) > 0);
            if (!source) return [];
            return player.monsterZone.filter(card => card.faceUp && !ailmentStacks(card, kind))
                .map(card => ({ card, kind, value: ailmentValue(source, kind) }));
        }));
        const before = snapshotRuleAilments(state);
        for (const entry of spread) applyAilment(entry.card, entry.kind, 1, entry.value);
        settleRuleAilmentForge(engine, before);
    }
    if (hasRule(state, "trap_reprise")) {
        for (const player of state.players) {
            if (player.spellTrapZone.length >= GAME_CONFIG.MAX_SPELL_TRAP_ZONE) continue;
            const index = player.graveyard.findLastIndex(card => card.type === "trap");
            if (index < 0) continue;
            const trap = player.graveyard.splice(index, 1)[0];
            engine.resetFieldCard(trap);
            trap.oncePerTurnUsed = false;
            trap.cannotActivateThisTurn = false;
            trap.faceDown = true; trap.faceUp = false; trap.canActivate = false; trap.setTurn = state.turn;
            player.spellTrapZone.push(trap);
        }
    }
}

const SHARED_EFFECTS = new Set(["drawCards", "healPlayer", "directDamage", "damageBothPlayers",
    "debuffEnemyAttack", "debuffEnemyDefense", "debuffAllEnemyAttack", "healAndDraw"]);
const SHARED_ACTIONS = new Set(["scout", "study", "chorus", "ignite", "venom", "bleed", "curse", "poison"]);

export function settleRuleSpellEcho(engine, player, card) {
    if (!hasRule(engine.state, "spell_choir") || card.isFieldSpell || engine.state.gameOver
        || engine.state.players.some(owner => owner.lp <= 0 || owner.deckOut)) return null;
    const opponent = engine.state.players.find(owner => owner !== player);
    if (opponent.lp <= 0 || opponent.deckOut) return null;
    const copy = createCardInstance(card);
    copy.instanceId = `${card.instanceId}:rule-copy`;
    copy.themedState = {};
    const messages = [];
    for (const effect of card.effects || []) {
        if ((effect.trigger || effect.event || "manual") !== "manual" || effect.cost || !ruleAllowsEffect(engine.state, effect)) continue;
        if (!SHARED_EFFECTS.has(effect.type) && !(effect.type === "themedAction" && SHARED_ACTIONS.has(effect.action))) continue;
        if (effect.params?.cost || !engine._checkEffectCondition(opponent, effect.condition)) continue;
        const type = engine.getEffectTargetType(effect);
        const needsTarget = !["none", "enemy_player", "self_player", "both_players"].includes(type);
        const target = needsTarget ? engine.getValidTargets(opponent, effect)[0] : null;
        if (needsTarget && !target) continue;
        const message = engine._executeEffect(opponent, copy, effect, target, { ruleCopy: true });
        if (message) messages.push(message);
        if (engine.state.players.some(owner => owner.lp <= 0 || owner.deckOut)) break;
    }
    return messages.length ? `合声复写：${messages.join("，")}` : null;
}
