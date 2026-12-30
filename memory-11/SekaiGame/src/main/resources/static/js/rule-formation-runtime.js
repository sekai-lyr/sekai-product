import { activeRules } from "./rule-cards.js";

export function ruleFormationAvailability(engine, player, zone) {
    const state = engine.state, blocked = reason => ({ canShift: false, reason });
    if (state.gameOver || !state.players.includes(player)) return blocked("对局已结束或玩家无效");
    if (!activeRules(state).some(rule => rule.owner.ruleZone === zone && rule.card.ruleKind === "formation_shift")) return blocked("列阵步法未生效");
    if (player !== state.currentPlayer || !["main_1", "main_2"].includes(state.phase)) return blocked("仅自己主要阶段可以换位");
    if (state.pendingBattleReplay || state.pendingAction || state.pendingTribute || state.pendingResponse
        || engine.pendingBattleTrapConfirm || engine._pendingReactiveTrapConfirm) return blocked("请先完成当前选择或结算");
    if (zone.formationUses?.[state.players.indexOf(player)] === state.turn) return blocked("本回合已换位");
    if (player.monsterZone.length < 2) return blocked("需要两张场上角色");
    return { canShift: true, reason: "交换己方两张角色的位置，每回合一次，不重置次数" };
}

export function shiftRuleFormation(engine, player, ruleId, firstId, firstGeneration, secondId, secondGeneration) {
    const state = engine.state, zone = state.players.find(owner => owner.ruleZone?.card.instanceId === ruleId)?.ruleZone;
    const check = ruleFormationAvailability(engine, player, zone);
    if (!check.canShift) return { success: false, message: check.reason };
    const first = player.monsterZone.findIndex(card => card.instanceId === firstId && (card.fieldGeneration || 0) === firstGeneration);
    const second = player.monsterZone.findIndex(card => card.instanceId === secondId && (card.fieldGeneration || 0) === secondGeneration);
    if (first < 0 || second < 0 || first === second) return { success: false, message: "请选择仍在场的两个不同登场实例" };
    [player.monsterZone[first], player.monsterZone[second]] = [player.monsterZone[second], player.monsterZone[first]];
    (zone.formationUses ||= {})[state.players.indexOf(player)] = state.turn;
    return { success: true, message: `列阵步法：${player.name}交换了第${first + 1}与第${second + 1}位置` };
}
