import { activeRules } from "./rule-cards.js";

const identity = card => `${card.instanceId}:${card.fieldGeneration || 0}`;
const eligible = card => card?.type === "monster" && card.faceUp && !card.isToken;

export function initializeRuleUniqueNames(state) {
    for (const rule of activeRules(state).filter(rule => rule.card.ruleKind === "unique_names")) {
        const zone = rule.owner.ruleZone;
        zone.uniqueSeen ||= state.players.flatMap(owner => owner.monsterZone.filter(eligible).map(identity));
    }
}

export function settleRuleUniqueNames(engine, owner, card) {
    const state = engine.state;
    if (!eligible(card) || !owner.monsterZone.includes(card) || !card.name) return null;
    const rule = activeRules(state).find(rule => rule.card.ruleKind === "unique_names");
    if (!rule) return null;
    const zone = rule.owner.ruleZone, sourceId = identity(card), name = card.name;
    const seen = zone.uniqueSeen ||= [];
    if (seen.includes(sourceId)) return null;
    seen.push(sourceId);
    const targets = state.players.flatMap(player => player.monsterZone.filter(other => other !== card
        && eligible(other) && other.name === name).map(other => ({ player, card: other, identity: identity(other) })));
    const retired = [];
    for (const entry of targets) {
        if (!activeRules(state).some(rule => rule.owner.ruleZone === zone) || !owner.monsterZone.includes(card)
            || !eligible(card) || identity(card) !== sourceId || card.name !== name) break;
        if (!entry.player.monsterZone.includes(entry.card) || !eligible(entry.card)
            || identity(entry.card) !== entry.identity || entry.card.name !== name) continue;
        if (engine.retireRuleDuplicate(entry.player, entry.card)) retired.push(`${entry.player.name}的${entry.card.name}`);
    }
    return retired.length ? `同名让席：${retired.join("、")}按规则送入各自墓地（非破坏）` : null;
}
