import { AI_FALLBACK_DECK } from "./decks.js?v=1.7.1";

export const STRATEGY_DECKS = [{
    ...AI_FALLBACK_DECK, id: "portrait_starter", name: "竖版入门演练",
    main: [...AI_FALLBACK_DECK.main.slice(0, -2), "water_007", "water_009"],
    plan: "以低星角色建立场面，积累祭品后召唤高星角色。",
    opening: "优先保留4星角色，配合魔法与陷阱保护场面。",
    counter: "在对方积累祭品前处理低星角色。",
    core: ["water_007", "water_009"],
}, {
    ...AI_FALLBACK_DECK, id: "rule_trial", name: "规则卡样例测试",
    main: ["rule_silent_gallery", AI_FALLBACK_DECK.main[0], "rule_plain_stage", ...AI_FALLBACK_DECK.main.slice(1, 3), "rule_solo_moment", "rule_after_curtain", "rule_equal_entry", ...AI_FALLBACK_DECK.main.slice(3, 35)],
    plan: "测试双方独立规则槽与结束阶段到期；这些样例尚未进入正式卡组与抽取。",
    opening: "己方主要阶段、无基础费用；槽位占用时不可替换，仅自然到期。",
    counter: "两条规则同时约束双方，保留自动效果；魔法仍可盖放。",
    core: ["rule_silent_gallery", "rule_plain_stage", "rule_solo_moment", "rule_after_curtain", "rule_equal_entry"],
}];
export function getStrategyDeck(id) { return STRATEGY_DECKS.find(deck => deck.id === id) || null; }
