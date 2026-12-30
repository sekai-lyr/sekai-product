import { hasRule } from "./rule-cards.js";

export function ruleBattleGuardMaterial(state, player) {
    if (!hasRule(state, "grave_bastion")) return null;
    return player.graveyard.find(card => card.type === "monster" && !card.isToken) || null;
}

export function replaceRuleBattleDestruction(engine, player, monster) {
    const material = ruleBattleGuardMaterial(engine.state, player);
    if (!material) return false;
    player.graveyard.splice(player.graveyard.indexOf(material), 1);
    player.banished.push(material);
    engine.emit("onRuleGuard", { player, sourceCard: material, protectedCard: monster, ruleKind: "grave_bastion" });
    return true;
}
