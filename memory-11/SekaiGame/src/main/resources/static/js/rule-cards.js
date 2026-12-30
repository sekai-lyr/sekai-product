import { DISTINCT_RULE_DEFINITIONS } from "./distinct-rule-definitions.js";
// 首版沿用已确认的暂行发动配置；以下五张原型只供机制测试。
export const RULE_TEST_POLICY = Object.freeze({ ownMainPhase: true, baseCost: 0, replace: false, removal: "expiry" });

export const RULE_SAMPLES = [
    { id: "rule_silent_gallery", image: "./assets/cards/ai-poster/poster_38d080e6688e.png", name: "静默展厅", ruleKind: "silent", ruleCategory: "行动限制", description: "此规则生效期间，双方不能发动场上角色的主动技能。登场、离场、回合开始及结束等自动触发效果不受影响。" },
    { id: "rule_solo_moment", image: "./assets/cards/ai-poster/poster_02deb6ce49a0.png", name: "独奏时刻", ruleKind: "solo", ruleCategory: "战斗秩序", description: "此规则生效期间，每位玩家每回合最多使用一名角色进行攻击宣言。该角色拥有额外攻击次数时仍可继续攻击；发动前的宣言不追溯。" },
    { id: "rule_after_curtain", image: "./assets/cards/ai-poster/poster_9fa7768efbe8.png", name: "闭幕之后", ruleKind: "closed_grave", ruleCategory: "资源流转", description: "此规则生效期间，双方不能将墓地中的卡牌加入手牌，也不能从墓地将角色召唤到场上。其他墓地操作不受影响。" },
    { id: "rule_equal_entry", image: "./assets/cards/ai-poster/poster_a785332bc8e1.png", name: "等价入场", ruleKind: "spell_toll", ruleCategory: "发动代价", description: "此规则生效期间，双方每次从手牌发动魔法卡必须额外支付300LP；不能支付至0LP。翻开盖放魔法不收取此代价。" },
    { id: "rule_plain_stage", image: "./assets/cards/ai-poster/poster_34519b6b9dcb.png", name: "素色舞台", ruleKind: "no_spells", ruleCategory: "行动限制", description: "此规则生效期间，双方不能发动魔法卡。允许盖放魔法；已生效的场地魔法不受影响。" },
].map(card => ({ ...card, type: "rule", series: "rule_sample", rarity: "PR", enabled: false, testOnly: true, lore: "规则卡机制样例；暂行测试配置，卡面与正式卡牌合并方式待确认。", effects: [], durationText: "至发动者的对手下一次回合结束阶段结算完成" }));

export function activeRules(state) {
    if (!state || state.gameOver || !Array.isArray(state.players)) return [];
    return state.players.flatMap(owner => owner?.ruleZone ? [{ owner, ...owner.ruleZone }] : []);
}

export function hasRule(state, kind) {
    return activeRules(state).some(rule => rule.card.ruleKind === kind);
}

export function ruleConflictReason(state, kind) {
    if ((kind === "foreign_draw" && hasRule(state, "second_volume"))
        || (kind === "second_volume" && hasRule(state, "foreign_draw"))) {
        return "暂行组合未开放：越界借阅与续篇装订的空牌库替代来源冲突";
    }
    return null;
}

export function ruleAvailability(state, player, card) {
    const blocked = reason => ({ canPlay: false, reason });
    if (state.gameOver || !state.players.includes(player)) return blocked("对局已结束或玩家无效");
    if (card?.enabled === false && !card.testOnly) return blocked("独立玩法尚未完成，此ID已保留待重做");
    if (card?.type !== "rule" || ![...RULE_SAMPLES, ...DISTINCT_RULE_DEFINITIONS].some(sample => sample.ruleKind === card.ruleKind)) return blocked("规则尚未实现");
    if (player !== state.currentPlayer || !["main_1", "main_2"].includes(state.phase)) return blocked("暂行规则：仅己方主要阶段发动规则");
    if (!player.hand.includes(card)) return blocked("规则卡不在手牌");
    if (player.ruleZone) return blocked("暂行规则：规则槽已占用，不能替换");
    // 重复与已知无法合成的组合必须在移牌前拦截；不代表最终全体系冲突规范。
    if (hasRule(state, card.ruleKind)) return blocked("相同规则已经生效");
    const conflict = ruleConflictReason(state, card.ruleKind);
    if (conflict) return blocked(conflict);
    return { canPlay: true, reason: "暂行规则：无基础费用，仅自然到期" };
}

// 仅判断整个效果是否只剩被规则禁止的操作；复合效果在结算入口保留合法部分。
export function ruleAllowsEffect(state, effect) {
    if (!hasRule(state, "closed_grave") || !effect) return true;
    if (["reviveToHand", "REVIVE_TO_HAND", "recoverMonster", "specialSummonFromGraveyard", "reviveRecentGraveyard", "reviveRecentGraveyardV2"].includes(effect.type)) return false;
    if (effect.type === "themedAction" && ["recover", "revive", "returnSelf"].includes(effect.action)) {
        return effect.action !== "returnSelf" && !!(effect.params?.draw || effect.params?.heal);
    }
    return true;
}

export function soloAttackAllowed(state, owner, card) {
    return activeRules(state).filter(rule => rule.card.ruleKind === "solo").every(rule => {
        const record = rule.attacks?.[state.players.indexOf(owner)];
        return !record || record.turn !== state.turn || record.identity === `${card.instanceId}:${card.fieldGeneration || 0}`;
    });
}

export function recordRuleAttack(state, owner, card) {
    for (const rule of activeRules(state).filter(rule => rule.card.ruleKind === "solo")) {
        // Store only plain values: survives JSON snapshots and reversed PvP seats.
        const entry = rule.owner.ruleZone;
        (entry.attacks ||= {})[state.players.indexOf(owner)] = { turn: state.turn, identity: `${card.instanceId}:${card.fieldGeneration || 0}` };
    }
}
