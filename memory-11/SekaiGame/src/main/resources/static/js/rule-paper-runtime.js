import { activeRules, hasRule } from "./rule-cards.js";
import { GAME_CONFIG } from "./constants.js";
import { createCardInstance } from "./model.js";
import { recordRuleSpellActivation } from "./rule-deferred-runtime.js";

export const RULE_PAPER_TOKEN = Object.freeze({ id: "rule_paper_token", name: "纸鸢衍生物", type: "monster", isToken: true,
    attribute: "wind", race: "winged_beast", level: 1, attack: 1000, defense: 1000, effects: [] });

export function rulePaperBlockReason(state, player, card) {
    if (card?.type !== "spell" || card.isFieldSpell || !hasRule(state, "paper_council") || hasRule(state, "deferred_spell")) return null;
    if (player.cannotSpecialSummonThisTurn || player.monsterZone.length >= GAME_CONFIG.MAX_MONSTER_ZONE) return "纸鸢议会：无法特殊召唤纸鸢，不能发动非场地魔法";
    return null;
}

export function transmuteRuleSpell(engine, player, card, { deferred = false } = {}) {
    const rule = activeRules(engine.state).find(rule => rule.card.ruleKind === "paper_council");
    if (!rule || card.isFieldSpell) return null;
    if (!deferred) recordRuleSpellActivation(engine, player, card);
    if (player.cannotSpecialSummonThisTurn || player.monsterZone.length >= GAME_CONFIG.MAX_MONSTER_ZONE) return "纸鸢议会：原魔法效果被替代，结算时无法生成纸鸢";
    const token = createCardInstance(RULE_PAPER_TOKEN);
    token.instanceId = `${rule.card.instanceId}:paper:${engine.state.players.indexOf(player)}:${++player.rulePaperTokenSequence}`;
    token.setTurn = engine.state.turn; token.fieldGeneration = 1;
    token.canAttack = !engine.state.firstTurn && !player.skipBattlePhase;
    player.monsterZone.push(token);
    engine._emitSpecialSummon(player, token, "paper_council");
    return `纸鸢议会：${card.name}不执行原效果，${player.name}特殊召唤纸鸢衍生物`;
}
