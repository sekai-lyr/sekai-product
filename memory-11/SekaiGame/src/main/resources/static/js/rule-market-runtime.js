import { activeRules } from "./rule-cards.js";

export function openRuleMarket(state, zone) {
    if (zone.card.ruleKind !== "public_market") return;
    zone.marketCards = state.players.flatMap((player, ownerIndex) => player.deck.splice(0, 2).map(card => ({ card, ownerIndex })));
    zone.marketUses = {};
}

export function ruleMarketAvailability(state, player, zone) {
    const blocked = reason => ({ canTrade: false, reason });
    if (state.gameOver || !state.players.includes(player)) return blocked("对局已结束或玩家无效");
    if (!activeRules(state).some(rule => rule.owner.ruleZone === zone && rule.card.ruleKind === "public_market")) return blocked("公共展柜未生效");
    if (player !== state.currentPlayer || !["main_1", "main_2"].includes(state.phase)) return blocked("仅自己主要阶段可以交换");
    if (zone.marketUses?.[state.players.indexOf(player)] === state.turn) return blocked("本回合已交换过");
    if (!player.hand.length) return blocked("没有可用于交换的手牌");
    if (!zone.marketCards?.length) return blocked("展柜为空");
    return { canTrade: true, reason: "用一张手牌交换一张公开展品，每回合一次" };
}

export function tradeRuleMarket(state, player, ruleInstanceId, offeredInstanceId, wantedInstanceId) {
    const zone = state.players.find(owner => owner.ruleZone?.card.instanceId === ruleInstanceId)?.ruleZone;
    const check = ruleMarketAvailability(state, player, zone);
    if (!check.canTrade) return { success: false, message: check.reason };
    const handIndex = player.hand.findIndex(card => card.instanceId === offeredInstanceId);
    const marketIndex = zone.marketCards.findIndex(entry => entry.card.instanceId === wantedInstanceId);
    if (handIndex < 0 || marketIndex < 0) return { success: false, message: "手牌或展品已离开原区域，交换未执行" };
    const offered = player.hand[handIndex], wanted = zone.marketCards[marketIndex].card;
    player.hand.splice(handIndex, 1, wanted);
    zone.marketCards.splice(marketIndex, 1, { card: offered, ownerIndex: state.players.indexOf(player) });
    (zone.marketUses ||= {})[state.players.indexOf(player)] = state.turn;
    return { success: true, message: `公共展柜：${player.name}用${offered.name}交换${wanted.name}`, offered, card: wanted };
}

export function closeRuleMarket(state, zone) {
    if (zone?.card.ruleKind !== "public_market") return;
    for (const entry of zone.marketCards || []) state.players[entry.ownerIndex]?.deck.push(entry.card);
    zone.marketCards = [];
}
