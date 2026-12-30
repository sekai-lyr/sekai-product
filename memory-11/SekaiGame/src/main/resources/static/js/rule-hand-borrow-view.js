const esc = value => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
export function handBorrowTargetOptions(choice) {
    return choice?.needsTarget ? choice.targets.map(target => `<option value="${esc(target.id)}" data-generation="${esc(target.generation)}">${esc(target.label)}</option>`).join("")
        : '<option value="" data-generation="0">无需目标</option>';
}
export function ruleHandBorrowHtml(view, ownerIndex) {
    if (!view) return "";
    const hands = view.hands.map(hand => `<details><summary>${esc(hand.name)}的公开手牌 · ${hand.cards.length}张</summary><ul>${hand.cards.map(card => `<li><details><summary>${esc(card.name)}</summary><p>${esc(card.description)}</p></details></li>`).join("")}</ul></details>`).join("");
    const choices = view.choices || [];
    const controls = choices.length ? `<label>借演的魔法<select data-hand-borrow-spell>${choices.map(choice => `<option value="${esc(choice.card.instanceId)}">${esc(choice.card.name)}</option>`).join("")}</select></label><label>目标<select data-hand-borrow-target>${handBorrowTargetOptions(choices[0])}</select></label><button type="button" data-hand-borrow="${ownerIndex}">确认借演</button>` : "";
    return `<div class="rule-hand-borrow">${hands}${controls}<small>${esc(view.reason)}</small></div>`;
}
