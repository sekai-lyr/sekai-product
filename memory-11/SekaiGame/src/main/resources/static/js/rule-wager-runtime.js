import { activeRules } from "./rule-cards.js";

const sameAttacker = (wager, state, player, attacker) => wager.ownerIndex === state.players.indexOf(player)
    && wager.attackerId === attacker.instanceId && wager.generation === (attacker.fieldGeneration || 0);

export function ruleWagerAttackBlock(state, player, attacker) {
    const rule = activeRules(state).find(rule => rule.card.ruleKind === "battle_wager");
    if (!rule) return null;
    const wager = rule.owner.ruleZone.battleWager;
    if (wager) return sameAttacker(wager, state, player, attacker) ? null : "赌页战约：请先完成原攻击的赌注结算";
    if (state.pendingBattleReplay?.attackerId === attacker.instanceId) return null;
    return player.deck.length ? null : "赌页战约：牌库没有可下注的卡牌，不能宣言攻击";
}

export function openRuleWager(state, player, attacker) {
    const rule = activeRules(state).find(rule => rule.card.ruleKind === "battle_wager");
    if (!rule || rule.owner.ruleZone.battleWager) return;
    const card = player.deck.shift();
    if (!card) return;
    player.banished.push(card);
    rule.owner.ruleZone.battleWager = { ownerIndex: state.players.indexOf(player), attackerId: attacker.instanceId,
        generation: attacker.fieldGeneration || 0, instanceId: card.instanceId };
}

export function closeRuleWager(state, zone, { won = false, refund = false } = {}) {
    const wager = zone?.card.ruleKind === "battle_wager" ? zone.battleWager : null;
    if (!wager) return null;
    zone.battleWager = null;
    const original = state.players[wager.ownerIndex], recipient = state.players[refund || won ? wager.ownerIndex : 1 - wager.ownerIndex];
    const index = original.banished.findIndex(card => card.instanceId === wager.instanceId);
    if (index < 0) return null; // A card moved by another effect is never duplicated.
    const card = original.banished.splice(index, 1)[0]; recipient.hand.push(card);
    return { recipient, card };
}

export function finishRuleWager(state, player, attacker, result) {
    if (!result.success || result.replay || result.pendingTrapConfirm) return;
    for (const owner of state.players) {
        const zone = owner.ruleZone;
        if (!zone?.battleWager || !sameAttacker(zone.battleWager, state, player, attacker)) continue;
        const transfer = closeRuleWager(state, zone, { won: result.damageTo === "defender" && result.damage > 0 });
        if (transfer) result.message += `；赌页战约：${transfer.recipient.name}取得赌注${transfer.card.name}`;
    }
}

export function abandonRuleWagers(state, player) {
    for (const owner of state.players) if (owner.ruleZone?.battleWager?.ownerIndex === state.players.indexOf(player)) closeRuleWager(state, owner.ruleZone);
}
