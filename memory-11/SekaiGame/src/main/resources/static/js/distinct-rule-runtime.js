import { activeRules, hasRule } from "./rule-cards.js";
import { ruleWagerAttackBlock } from "./rule-wager-runtime.js";
import { ruleFocusBlock } from "./rule-focus-runtime.js";

export function ruleAttackBlockReason(state, player, attacker, effectiveAttack) {
    const focusBlock = ruleFocusBlock(state, attacker, "attack");
    if (focusBlock) return focusBlock;
    if (hasRule(state, "hand_bridge") && effectiveAttack > player.hand.length * 500) {
        return "掌中桥梁：有效攻击力超过手牌数量允许的上限";
    }
    return ruleWagerAttackBlock(state, player, attacker);
}

export function settleRuleTurnDraw(engine, player) {
    if (!hasRule(engine.state, "hand_wheel")) return;
    const hand = player.hand.splice(0);
    player.deck.push(...hand);
    for (let index = 0; index < hand.length; index++) engine.drawCard(player, { effectDraw: true });
}

export function settleRuleEndPhase(state) {
    if (state.gameOver || state.players.some(player => player.lp <= 0 || player.deckOut)) return;
    // 固定结算次序，不依赖双方槽位或网络席位：先交织，再倒置。
    if (hasRule(state, "grave_weave")) {
        for (const player of state.players) {
            const deck = player.deck, grave = player.graveyard.splice(0), woven = [];
            for (let index = 0; index < Math.max(deck.length, grave.length); index++) {
                if (index < deck.length) woven.push(deck[index]);
                if (index < grave.length) woven.push(grave[index]);
            }
            player.deck = woven;
        }
    }
    if (hasRule(state, "deck_inversion")) {
        for (const player of state.players) player.deck.reverse();
    }
    if (hasRule(state, "shared_vitality")) {
        const total = state.players[0].lp + state.players[1].lp;
        for (const player of state.players) player.lp = Math.floor(total / 2);
        state.currentPlayer.lp += total % 2;
    }
    if (hasRule(state, "field_exchange")) {
        const [first, second] = state.players;
        [first.monsterZone, second.monsterZone] = [second.monsterZone, first.monsterZone];
    }
}

export function ruleBattleDamage(state, player, damage, { consume = true } = {}) {
    if (damage > 0 && hasRule(state, "paper_wounds")) return 0;
    if (damage > 0 && hasRule(state, "damage_escrow")) return 0;
    const seat = state.players.indexOf(player);
    for (const rule of activeRules(state).filter(entry => entry.card.ruleKind === "last_stand")) {
        if (damage > 0 && damage >= player.lp && player.lp > 0 && !rule.lastStandUsed?.[seat]) {
            if (consume) (rule.owner.ruleZone.lastStandUsed ||= {})[seat] = true;
            return player.lp - 1;
        }
    }
    return damage;
}
