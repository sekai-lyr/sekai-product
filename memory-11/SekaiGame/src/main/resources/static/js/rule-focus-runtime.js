import { activeRules } from "./rule-cards.js";

export function snapshotRuleFocus(state, card) {
    const rule = activeRules(state).find(rule => rule.card.ruleKind === "action_focus");
    return rule ? { zone: rule.owner.ruleZone, identity: `${card.instanceId}:${card.fieldGeneration || 0}` } : null;
}

export function ruleFocusMode(state, card) {
    const snapshot = snapshotRuleFocus(state, card), ledger = snapshot?.zone.focusActions;
    return ledger?.turn === state.turn ? ledger.actors[snapshot.identity] || null : null;
}

export function ruleFocusBlock(state, card, mode) {
    if (!card) return null;
    const current = ruleFocusMode(state, card);
    return current && current !== mode ? `专注抉择：此登场实例本回合已选择${current === "skill" ? "主动技能，不能宣言攻击" : "攻击，不能发动主动技能"}` : null;
}

export function recordRuleFocus(state, mode, snapshot) {
    if (!snapshot || !activeRules(state).some(rule => rule.owner.ruleZone === snapshot.zone)) return;
    if (snapshot.zone.focusActions?.turn !== state.turn) snapshot.zone.focusActions = { turn: state.turn, actors: {} };
    snapshot.zone.focusActions.actors[snapshot.identity] = mode;
}
