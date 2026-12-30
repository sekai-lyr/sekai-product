function escape(value) {
    return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

export function ruleMarketHtml(view, ownerIndex) {
    if (!view) return "";
    const entries = view.entries || [], offers = view.hand || [];
    const cards = entries.map(entry => `<li><details><summary>${escape(entry.card.name)}</summary><p>${escape(entry.card.description)}</p></details></li>`).join("");
    const options = cards => cards.map(card => `<option value="${escape(card.instanceId)}">${escape(card.name)}</option>`).join("");
    const controls = view.canTrade ? `<label>交出手牌<select data-market-offer>${options(offers)}</select></label><label>取得展品<select data-market-wanted>${options(entries.map(entry => entry.card))}</select></label><button type="button" data-market-trade="${ownerIndex}">确认交换</button>` : "";
    return `<div class="rule-market"><strong>公共展柜 · ${entries.length}张</strong><ul>${cards}</ul>${controls}<small>${escape(view.reason)}</small></div>`;
}
