import { hasRule } from "./rule-cards.js";
import { GAME_CONFIG } from "./constants.js";

export function settleRuleBattleRecall(engine, owner, attacker, generation, result) {
    if (!hasRule(engine.state, "battle_recall") || !result.success || result.replay || result.attackCanceled
        || typeof result.damage !== "number" || attacker?.type !== "monster" || attacker.isToken
        || !owner.monsterZone.includes(attacker) || (attacker.fieldGeneration || 0) !== generation) return null;
    owner.monsterZone.splice(owner.monsterZone.indexOf(attacker), 1);
    engine.resetFieldCard(attacker);
    const destination = owner.hand.length < GAME_CONFIG.MAX_HAND_SIZE ? "hand" : "graveyard";
    owner[destination].push(attacker);
    engine.emit("onRuleBattleRecall", { sourceCard: attacker, sourcePlayer: owner, destination });
    return `战后归幕：${attacker.name}${destination === "hand" ? "返回原控制者手牌" : "因原手牌上限送入墓地"}（非破坏）`;
}
