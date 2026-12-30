import { hasRule } from "./rule-cards.js";

export function ruleLaneTargets(state, owner, attacker) {
    if (!hasRule(state, "lane_front")) return null;
    const index = owner.monsterZone.indexOf(attacker);
    if (index < 0) return [];
    const opponent = state.players.find(player => player !== owner);
    return [opponent.monsterZone[index] || "player"];
}

export function ruleLaneAttackBlock(state, owner, attacker, target) {
    const targets = ruleLaneTargets(state, owner, attacker);
    if (!targets) return null;
    if (!targets.includes(target)) return "对位交锋：只能攻击对应位置的角色；该位置空置时只能直接攻击";
    if (target === "player") return owner.noDirectAttackThisTurn ? "原有限制：本回合不能直接攻击" : null;
    if (target.cannotBeAttacked) return "对位交锋：该位置的角色不能被攻击，不能越位攻击";
    const opponent = state.players.find(player => player !== owner);
    if (target.priorityTarget && opponent.monsterZone.some(card => card !== target && card.faceUp)) return "对位交锋：对应角色受优先攻击保护，不能越位攻击";
    return null;
}
