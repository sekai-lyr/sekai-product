import { activeRules } from "./rule-cards.js";

export const BOOKMARK_TYPES = { monster: "角色", spell: "魔法", trap: "陷阱", rule: "规则" };
const bookmarkZone = state => activeRules(state).find(rule => rule.card.ruleKind === "draw_bookmark")?.owner.ruleZone;

export function ruleBookmarkPreference(state, player, zone = bookmarkZone(state)) {
    const preference = zone?.bookmarkPreferences?.[state.players.indexOf(player)];
    return Object.hasOwn(BOOKMARK_TYPES, preference) ? preference : "monster";
}

export function pickRuleBookmarkDraw(state, player, source) {
    const zone = bookmarkZone(state);
    if (!zone || !source.deck.length) return null;
    const pages = source.deck.splice(0, 2), preference = ruleBookmarkPreference(state, player, zone);
    const matching = pages.findIndex(card => card.type === preference);
    const card = pages.splice(matching < 0 ? 0 : matching, 1)[0];
    source.deck.push(...pages);
    return card;
}

export function ruleBookmarkAvailability(engine, player, zone) {
    const state = engine.state, blocked = reason => ({ canDeclare: false, reason });
    if (state.gameOver || !state.players.includes(player) || !zone || zone !== bookmarkZone(state)) return blocked("择页书签未生效");
    if (player !== state.currentPlayer || !["main_1", "main_2"].includes(state.phase)) return blocked("仅自己主要阶段可以声明偏好");
    if (state.pendingBattleReplay || state.pendingAction || state.pendingTribute || state.pendingResponse
        || engine.pendingBattleTrapConfirm || engine._pendingReactiveTrapConfirm) return blocked("请先完成当前选择或结算");
    if (zone.bookmarkUses?.[state.players.indexOf(player)] === state.turn) return blocked("本回合已修改偏好");
    return { canDeclare: true, reason: "每回合一次修改抽牌偏好；不查看牌库内容" };
}

export function declareRuleBookmark(engine, player, ruleId, type) {
    const state = engine.state, zone = state.players.find(owner => owner.ruleZone?.card.instanceId === ruleId)?.ruleZone;
    const check = ruleBookmarkAvailability(engine, player, zone);
    if (!check.canDeclare) return { success: false, message: check.reason };
    if (!Object.hasOwn(BOOKMARK_TYPES, type)) return { success: false, message: "请选择角色、魔法、陷阱或规则" };
    if (ruleBookmarkPreference(state, player, zone) === type) return { success: false, message: "偏好没有改变，不消耗修改机会" };
    const seat = state.players.indexOf(player);
    (zone.bookmarkPreferences ||= {})[seat] = type;
    (zone.bookmarkUses ||= {})[seat] = state.turn;
    return { success: true, message: `择页书签：${player.name}将抽牌偏好设为${BOOKMARK_TYPES[type]}` };
}
