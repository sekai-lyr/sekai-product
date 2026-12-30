const escape = value => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

export function ruleFocusHtml(state, zone) {
    if (zone?.card.ruleKind !== "action_focus") return "";
    const ledger = zone.focusActions?.turn === state.turn ? zone.focusActions.actors : {};
    const lines = state.players.map(player => `${escape(player.name)}：${player.monsterZone.map(card => {
        const mode = ledger[`${card.instanceId}:${card.fieldGeneration || 0}`];
        return `${escape(card.faceDown || card.faceUp === false ? "盖放角色" : card.name)}（${mode === "skill" ? "技能" : mode === "attack" ? "攻击" : "未选择"}）`;
    }).join("、") || "无角色"}`).join("<br>");
    return `<p>本回合行动模式<br>${lines}</p>`;
}
