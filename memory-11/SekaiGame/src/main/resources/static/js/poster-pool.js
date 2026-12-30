export const POSTER_RULE_CATEGORIES = [
    ["action", "行动限制"], ["battle", "战斗秩序"],
    ["resource", "资源流转"], ["cost", "发动代价"],
];

export function posterPoolCards(cards, key) {
    if (!/^poster(?::(?:rule|action|battle|resource|cost))?$/.test(key || "")) return null;
    const category = POSTER_RULE_CATEGORIES.find(([id]) => id === key.split(":")[1])?.[1];
    return cards.filter(card => card.enabled !== false && !card.testOnly
        && card.series === "ai_poster" && card.type === "rule" && card.rarity === "PR"
        && (!category || card.ruleCategory === category));
}
