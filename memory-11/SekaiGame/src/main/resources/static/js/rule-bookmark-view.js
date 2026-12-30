import { BOOKMARK_TYPES } from "./rule-bookmark-runtime.js";

export function ruleBookmarkHtml(view, ownerIndex) {
    if (!view) return "";
    const preferences = view.preferences.map(type => BOOKMARK_TYPES[type] || BOOKMARK_TYPES.monster);
    const options = Object.entries(BOOKMARK_TYPES).map(([type, label]) => `<option value="${type}"${view.preference === type ? " selected" : ""}>${label}</option>`).join("");
    const controls = view.canDeclare ? `<label>抽牌偏好<select data-bookmark-type>${options}</select></label><button type="button" data-bookmark-declare="${ownerIndex}">确认偏好</button>` : "";
    return `<div class="rule-bookmark"><p>双方抽牌偏好：${preferences.join(" / ")}</p>${controls}</div>`;
}
