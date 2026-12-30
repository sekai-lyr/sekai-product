const escape = value => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

export function ruleFormationHtml(view, ownerIndex) {
    if (!view) return "";
    const options = selected => (view.cards || []).map((card, index) => `<option value="${escape(card.instanceId)}" data-generation="${card.fieldGeneration || 0}"${index === selected ? " selected" : ""}>${index + 1} · ${escape(card.name)}</option>`).join("");
    const controls = view.canShift ? `<label>角色一<select data-formation-first>${options(0)}</select></label><label>角色二<select data-formation-second>${options(1)}</select></label><button type="button" data-formation-shift="${ownerIndex}">确认换位</button>` : "";
    return `<div class="rule-formation">${controls}<small>${escape(view.reason)}</small></div>`;
}
