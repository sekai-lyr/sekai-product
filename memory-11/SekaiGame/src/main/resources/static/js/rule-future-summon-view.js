const escape = value => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

export function ruleFutureDebtHtml(players) {
    const debts = players.filter(player => player.ruleFutureDrawDebt > 0)
        .map(player => `${escape(player.name)}尚欠${player.ruleFutureDrawDebt}次抽牌`).join("；");
    return debts ? `<p class="rule-draw-debt" style="grid-column:1/-1" aria-live="polite">预支登台：${debts}</p>` : "";
}
