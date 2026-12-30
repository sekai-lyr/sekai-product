const escape = value => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

export function ruleCycleHtml(view, ownerIndex) {
    if (!view) return "";
    const options = (view.cards || []).map(card => `<option value="${escape(card.instanceId)}">${escape(card.name)}</option>`).join("");
    const controls = view.canCycle ? `<label>弃置角色<select data-cycle-card>${options}</select></label><button type="button" data-cycle-confirm="${ownerIndex}">确认弃置并抽牌</button>` : "";
    return `<div class="rule-cycle">${controls}<small>${escape(view.reason)}</small></div>`;
}
