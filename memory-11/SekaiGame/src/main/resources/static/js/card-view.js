import { STATUS_SLOT_MS } from "./status-visual-timing.js";
import { DOMAIN_DEFS } from "./status-effects.js";

/** UI安全渲染辅助。 */
export function escapeHtml(value) {
    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

export const MEMBER_NAMES = {
    ena: "东云绘名",
    kanade: "宵崎奏",
    mafuyu: "朝比奈真冬",
    mizuki: "晓山瑞希",
    group: "Nightcord",
};

export const TYPE_NAMES = { monster: "角色", spell: "魔法", trap: "陷阱", rule: "规则" };

const EFFECT_TRIGGER_NAMES = {
    onSummon: "召唤成功时",
    onTurnEnd: "自己的结束阶段",
    onDestroyed: "被破坏时",
    onAttacked: "被攻击时",
    onAttack: "攻击时",
    onFlip: "翻开时",
    manual: "主要阶段主动发动",
    passive: "持续生效",
};

function cleanEffectDescription(effect) {
    return String(effect?.description || "")
        .replace(/^(?:通常召唤成功时|主要阶段|被破坏送入墓地时|自己的结束阶段|对方攻击宣言时)，同名此效果每回合1次：/u, "")
        .replace(/^【(?:登场技|连携技|终结技)·[^】]+】/u, "")
        .replace(/^(?:召唤成功时|被破坏时|被攻击时|攻击时|翻开时|主要阶段主动发动|发动时|持续生效)[：:]/u, "")
        .trim();
}

function stableCardSeed(value = "") {
    let seed = 2166136261;
    for (const character of String(value)) {
        seed ^= character.codePointAt(0);
        seed = Math.imul(seed, 16777619) >>> 0;
    }
    return seed;
}

export function cardEffectFieldsHtml(card) {
    const effects = Array.isArray(card?.effects) ? card.effects.filter(Boolean) : [];
    if (!effects.length) {
        const fallback = card?.description || (card?.type === "monster" ? "通常怪兽：没有额外卡牌效果。" : "暂无效果说明。");
        return `<div class="detail-effect-empty">${escapeHtml(fallback)}</div>`;
    }
    const stageLabels = ["登场技", "连携技", "终结技"];
    return `<div class="detail-effect-fields">${effects.map((effect, index) => {
        const isStagedMonster = card?.type === "monster" && effects.length === 3;
        const label = effect.skillLabel || (isStagedMonster ? stageLabels[index] : `效果 ${index + 1}`);
        const skillName = effect.skillName || "卡牌效果";
        const trigger = EFFECT_TRIGGER_NAMES[effect.trigger] || "效果结算时";
        const description = cleanEffectDescription(effect) || "执行该技能效果。";
        const limit = effect.oncePerTurn ? `<span class="detail-effect-limit">${effect.hardOncePerTurn ? "同名此效果每回合1次" : "每回合1次"}</span>` : "";
        return `<section class="detail-effect-field" data-skill-stage="${escapeHtml(effect.skillStage || "effect")}">
            <div class="detail-effect-heading"><span class="detail-effect-label">${escapeHtml(label)}</span><strong>${escapeHtml(skillName)}</strong>${limit}</div>
            <div class="detail-effect-trigger">触发：${escapeHtml(trigger)}</div>
            <div class="detail-effect-text">${escapeHtml(description)}</div>
        </section>`;
    }).join("")}${card.strategyDesign ? `<details class="detail-strategy"><summary>战术定位与反制</summary><p>${escapeHtml(card.strategyDesign.role)}</p><p>代价：${escapeHtml(card.strategyDesign.tradeoff)}</p><p>反制：${escapeHtml(card.strategyDesign.counter)}</p>${card.strategyDesign.adaptation ? `<p>${escapeHtml(card.strategyDesign.adaptation)}。来源状态：待核验。</p>` : ""}</details>` : ""}</div>`;
}

let fireVisualId = 0;
const statusVisualPrefix = Math.random().toString(36).slice(2);

/** 火舌共用同一形状，但高度、摆动和湍流相位各异。 */
export function burningFlamesHtml() {
    const id = `card-fire-${statusVisualPrefix}-${++fireVisualId}`;
    const flames = Array.from({ length: 9 }, (_, i) => {
        const height = [58, 83, 66, 106, 73, 97, 61, 89, 53][i];
        const x = [-4, 9, 26, 36, 54, 67, 86, 101, 115][i];
        const speed = [.83, 1.12, .69, 1.27, .94, .77, 1.06, .88, 1.19][i];
        return `<g class="burn-flame" style="--fire-delay:-${[.17,.63,.38,1.04,.82,.26,1.31,.57,.93][i]}s;--fire-speed:${speed}s" transform="translate(${x} ${132 + i % 3}) scale(${.7 + (i % 3) * .13} ${height / 100})"><path fill="url(#${id}-outer)" d="M0 0 C-19-23 5-38-3-62 C16-49 3-77 12-100 C11-65 37-53 24-32 C41-43 40-16 29 0Z"/><path fill="url(#${id}-inner)" d="M6 0 C-1-14 17-28 13-53 C29-27 16-19 24 0Z"/></g>`;
    }).join("");
    return `<svg class="burn-fire" viewBox="0 0 130 150" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${id}-outer" x2="0" y2="1"><stop stop-color="#b3210800"/><stop offset=".23" stop-color="#d8490b"/><stop offset=".65" stop-color="#f99325"/><stop offset="1" stop-color="#fff1a1"/></linearGradient><linearGradient id="${id}-inner" x2="0" y2="1"><stop stop-color="#ffe97000"/><stop offset=".5" stop-color="#ffe870"/><stop offset="1" stop-color="#fffbe1"/></linearGradient><filter id="${id}-distort" x="-35%" y="-30%" width="170%" height="160%"><feTurbulence type="fractalNoise" baseFrequency=".045 .075" numOctaves="2" seed="7"><animate attributeName="baseFrequency" values=".045 .075;.065 .11;.045 .075" dur="1.3s" repeatCount="indefinite"/></feTurbulence><feDisplacementMap in="SourceGraphic" scale="11" xChannelSelector="R" yChannelSelector="G"/></filter></defs><g filter="url(#${id}-distort)">${flames}</g></svg><span class="burn-smoke"></span>${Array.from({length:6}, (_, i) => `<i class="burn-ember" style="--ember-x:${12 + i * 15}%;--fire-delay:-${i * .37}s;--ember-drift:${i % 2 ? 14 : -12}px"></i>`).join("")}`;
}

/** 卡面存续与实际命中共用形状，避免同一状态出现两种不同表现。 */
export function statusVisualHtml(status) {
    if (status === "burn" || status === "ignite") return burningFlamesHtml();
    const id = `status-material-${statusVisualPrefix}-${++fireVisualId}`;
    let shapes = "";
    switch (status) {
        case "venom":
            shapes = `<path class="venom-pool" d="M0 134Q15 122 30 132T60 129T90 133T120 129V160H0Z" fill="url(#${id})"/>`
                + [13, 41, 57, 91, 109].map((x, i) => `<g class="venom-bubble" style="--delay:-${[.2,1.17,.71,1.93,.43][i]}s;--speed:${[2.37,2.81,1.96,3.13,2.59][i]}s"><circle cx="${x}" cy="140" r="${4 + i % 3 * 2}" fill="#538c3038" stroke="#a2bf6f" stroke-width=".8"/><path d="M${x-2} 138q0-3 3-3" fill="none" stroke="#c9d9a8" stroke-width="1.2"/></g>`).join("")
                + `<path class="venom-vapor" d="M16 151C-10 120 48 113 25 85S69 63 46 26M76 155C111 126 53 99 83 76S73 34 104 8" fill="none" stroke="#93b353" stroke-width="13" opacity=".18"/>`;
            break;
        case "paralyze":
            shapes = ["M5 4L24 35 13 42 42 72 28 81 52 117 40 155", "M113 0L93 29 108 37 80 65 99 77 74 110 89 123 71 160", "M0 96L30 88 42 100 65 79 82 86 120 60"].map((d, i) => `<g class="paralyze-arc arc-${i}"><path d="${d}" fill="none" stroke="#6b9ffa" stroke-width="5" opacity=".45"/><path d="${d}" fill="none" stroke="#fff4b5" stroke-width="1.7"/><path d="${d}" fill="none" stroke="#fff" stroke-width=".55"/></g>`).join("")
                + `<path class="paralyze-arc arc-1" d="M24 35L41 26 39 10M80 65L65 53 70 38M52 117L65 130 57 142" fill="none" stroke="#edfbff" stroke-width="1"/>`;
            break;
        case "freeze":
            shapes = `<path class="ice-frost" d="M1 1H119V159H1Z" fill="#c4f2ff0a" stroke="#c5f5ff" stroke-width="2"/>`
                + [0, 1, 2, 3, 4, 5].map((i) => { const x = [5, 23, 48, 65, 91, 113][i]; const h = [36, 23, 49, 28, 42, 26][i]; return `<g class="ice-crystal" style="--delay:-${i * .4}s"><path d="M${x-9} 160L${x-6} ${160-h+14} ${x+3} ${160-h} ${x+11} ${160-h+18} ${x+8} 160Z" fill="url(#${id})" stroke="#cefbff99" stroke-width=".45"/><path d="M${x+3} ${160-h}L${x} 160M${x-6} ${160-h+14}L${x+11} ${160-h+18}" fill="none" stroke="#f2ffff" stroke-width=".7"/></g>`; }).join("")
                + `<path class="ice-veins" d="M0 9L21 24 11 43 35 60M21 24L37 20 44 6M11 43L0 46M120 18L96 39 102 59 85 81M96 39L80 30 72 14M102 59L119 66M0 123L28 112 42 129 57 118M28 112L31 92M120 120L98 102 86 110 74 97" fill="none" stroke="#dbffffaa" stroke-width=".65"/>`;
            break;
        case "bleed":
            shapes = [17, 59, 101].map((x, i) => `<g class="blood-run" style="--delay:-${i * 1.1}s;--speed:${3.2 + i * .4}s"><path d="M${x} ${19+i*12}Q${x-4} 61 ${x+2} 104" fill="none" stroke="#5f0815" stroke-width="3.5"/><path d="M${x} ${19+i*12}Q${x-4} 61 ${x+2} 104" fill="none" stroke="#a62834" stroke-width="1"/><path d="M${x+2} 97C${x-8} 111 ${x-4} 119 ${x+2} 119C${x+10} 119 ${x+10} 108 ${x+2} 97Z" fill="url(#${id})"/><path d="M${x} 108q-3 6 0 7" fill="none" stroke="#ce777780" stroke-width=".55"/></g>`).join("")
                + `<path d="M8 19l10 4 9-6-3 10 9 6-13-2-7 8 1-12Z" fill="#831629" opacity=".7"/>`;
            break;
        case "curse":
            shapes = `<g class="curse-sigil"><circle cx="60" cy="81" r="43" fill="#130b1d55" stroke="#8f779e99" stroke-width=".7"/><circle cx="60" cy="81" r="36" fill="none" stroke="#cba7da" stroke-width=".6" stroke-dasharray="7 5 1 6"/><path d="M60 39L84 115 21 65H99L36 115Z" fill="none" stroke="#a78fb599" stroke-width=".8"/><path d="M54 30h12m-6-6v12M8 76v10m-5-5h10m94-5v10m-5-5h10M54 132h12m-6-6v12" stroke="#cfabe2" stroke-width="1"/></g><g class="curse-tendrils"><path d="M0 160Q35 132 9 107T19 52M120 160Q87 133 112 103T99 42M45 160Q20 127 47 105M78 160Q104 127 80 107" fill="none" stroke="#21102dcc" stroke-width="13"/><path d="M0 160Q35 132 9 107T19 52M120 160Q87 133 112 103T99 42" fill="none" stroke="#8d55ae66" stroke-width="2"/></g>`;
            break;
        case "detonate":
            shapes = `<g class="detonate-blast"><path d="M60 18L70 52 96 32 86 66 118 70 87 88 107 119 75 108 61 146 49 110 17 129 31 95 1 79 35 66 23 36 50 52Z" fill="#f36720"/><path d="M60 42L70 69 94 75 75 90 64 120 51 96 27 81 48 69Z" fill="#ffd96b"/><ellipse cx="61" cy="81" rx="15" ry="19" fill="#fff4ce"/></g><path d="M38 145a26 26 0 1 0 44-26l-6-5-19 4-5 10Z" fill="#241d1a" stroke="#a29175"/><path d="M68 117Q88 93 69 78T83 46" fill="none" stroke="#ad8b5a" stroke-width="2"/><g class="fuse-sparks"><path d="M83 46l-12-8m12 8 5-17m-5 17 17-4m-17 4 10 13" stroke="#ffc757" stroke-width="1.5"/><circle cx="83" cy="46" r="3" fill="#fff5bc"/></g>`;
            break;
        case "seal":
            shapes = `<g class="seal-chains">${[0,1].map(i => `<g transform="translate(60 80) rotate(${i ? -38 : 38})">${Array.from({length:9}, (_, n) => `<rect x="-5" y="${n*19-84}" width="10" height="25" rx="5" fill="#211d2d99" stroke="#c2abc9" stroke-width="1.5"/>`).join("")}</g>`).join("")}</g><rect x="44" y="73" width="32" height="29" rx="4" fill="#43334e" stroke="#ded0e5"/><path d="M50 73V64a10 10 0 0 1 20 0v9" fill="none" stroke="#ded0e5" stroke-width="3"/><path d="M60 84v9" stroke="#f4e8fc" stroke-width="3"/>`;
            break;
        case "shelter":
        case "ward":
            shapes = `<g class="ward-shell"><path d="M60 25L108 43 101 97Q91 124 60 141Q29 124 19 97L12 43Z" fill="url(#${id})" stroke="#b4f5ef" stroke-width="1.4"/><path d="M60 32V130M20 48L60 69 100 48M60 69L27 94M60 69L93 94" fill="none" stroke="#ccfffa88" stroke-width=".8"/><path class="ward-glint" d="M22 48L60 34 96 48" fill="none" stroke="#fff" stroke-width="2"/></g>`;
            break;
        case "pierce":
            shapes = `<g class="pierce-blade"><path d="M64 14L76 87 60 110 48 87Z" fill="url(#${id})" stroke="#ffedb6"/><path d="M64 14L60 110 58 36Z" fill="#fff8dc"/><path d="M39 108L79 113M58 111L55 139" stroke="#bb9258" stroke-width="5"/></g>`;
            break;
        default: return "";
    }
    const colors = status === "bleed" ? ["#b83340", "#4c0b17"] : status === "venom" ? ["#8aa352", "#284532"] : status === "pierce" ? ["#fff9d7", "#90855e"] : ["#edffff55", "#60a8cd22"];
    // 在原有轮廓上增加细微材质起伏；烟雾的形变幅度大于冰、血滴和金属。
    const smoke = status === "venom" || status === "curse";
    const texture = `<filter id="${id}-texture" x="-15%" y="-15%" width="130%" height="130%"><feTurbulence type="fractalNoise" baseFrequency="${smoke ? ".025 .055" : ".17 .21"}" numOctaves="2" seed="19" result="grain"/><feDisplacementMap in="SourceGraphic" in2="grain" scale="${smoke ? 7 : status === "paralyze" ? 1.8 : 1.2}" xChannelSelector="R" yChannelSelector="G" result="surface"/><feColorMatrix in="grain" type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 .22 .13 0 0 .6" result="roughness"/><feComposite in="surface" in2="roughness" operator="in"/></filter>`;
    return `<svg class="status-material material-${status}" viewBox="0 0 120 160" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${id}" x2=".8" y2="1"><stop stop-color="${colors[0]}"/><stop offset="1" stop-color="${colors[1]}"/></linearGradient>${texture}</defs><g filter="url(#${id}-texture)">${shapes}</g></svg>`;
}

export function cardRuleStatusHtml(card, turn = null) {
    const state = card.themedState || {};
    const labels = [];
    // 第二条参数是状态色 class 后缀（见 style.css 的 .card-rule-status .status-*）。
    const push = (text, statusClass = "") => labels.push(statusClass
        ? `<span class="status-${statusClass}">${escapeHtml(text)}</span>`
        : escapeHtml(text));
    if (state.charges) push(`蓄力 ${state.charges}/3`);
    const statuses = state.statuses || {};
    const ailmentNames = { burn: "灼烧", venom: "剧毒", bleed: "出血", curse: "诅咒" };
    for (const [id, name] of Object.entries(ailmentNames)) {
        const stacks = Number(statuses[id]) || 0;
        if (stacks > 0) push(`${name}×${stacks}`, id);
    }
    if (state.exile) push("异界归来", "exile");
    if (state.domain) {
        const domainName = DOMAIN_DEFS[state.domain.id]?.name;
        push(domainName ? `领域·${domainName}` : "领域", "domain");
    }
    if (state.paralyzedUntil != null && (turn == null || state.paralyzedUntil >= turn)) push("麻痹", "paralyze");
    if (state.infinityUntil != null && (turn == null || state.infinityUntil >= turn)) push("无下限");
    for (const [key, text] of [["poisonTurn", "毒印"], ["bombTurn", "延迟爆破"], ["sealedUntil", "效果无效"], ["frozenUntil", "冻结"], ["shelterUntil", "庇护1次"], ["wardUntil", "不可取对象"], ["piercingUntil", "贯穿"]]) {
        if (state[key] != null && (turn == null || !key.endsWith("Until") || state[key] >= turn)) push(text, { poisonTurn: "venom", bombTurn: "detonate", sealedUntil: "seal", frozenUntil: "freeze", shelterUntil: "shelter", wardUntil: "ward", piercingUntil: "pierce" }[key]);
    }
    const active = new Set(labels.flatMap(label => [...label.matchAll(/class="status-([a-z]+)"/g)].map(match => match[1])));
    const materials = [...active].map(id => ({ id, html: statusVisualHtml(id) })).filter(item => item.html);
    const cycle = Math.max(1, materials.length) * STATUS_SLOT_MS;
    const phase = Date.now() % cycle;
    const auras = materials.map(({ id, html }, index) => {
        const delay = -((phase - index * STATUS_SLOT_MS + cycle) % cycle);
        return `<span class="card-status-aura card-status-${id}" data-status-slot="${index}" style="--status-cycle:${cycle}ms;--status-delay:${delay}ms;animation-name:statusSlot${materials.length}" aria-hidden="true">${html}</span>`;
    }).join("");
    return labels.length ? `${auras}<div class="card-rule-status" aria-label="卡牌状态">${labels.join(" · ")}</div>` : "";
}

export function cardVisualEffectHtml(card) {
    if (card?.rarity === "R") return "";
    const attr = escapeHtml(card?.attribute || card?.element || "none");
    const rarity = String(card?.rarity || "N").toUpperCase();
    // SSR / UR 额外加一层漂浮光尘，做出"动态皮肤"的层次感
    const motes = rarity === "SSR" || rarity === "UR"
        ? `<span class="card-live-motes" aria-hidden="true"></span>`
        : "";
    return `<span class="card-breeze-overlay" aria-hidden="true"></span>`
        + `<span class="card-live-aura" data-elem="${attr}" aria-hidden="true"></span>`
        + motes;
}

/**
 * 统一卡背。全项目复用同一份：对手手牌、卡组堆、墓地堆、里侧盖牌、
 * 卡序列表背面、卡包翻面与名场面抽卡飞行卡背。
 *
 * 画面本身是一张真实立绘（金色镂空边框 + 蓝色晶核），由
 * `scripts/build-card-back.py` 把白底换成深空底、清掉边框外的线稿残渣，
 * 输出为 `assets/cardbacks/sekai-card-back.webp`，由 CSS 铺满整个卡面。
 * 这里只负责叠一层缓慢流动的虹彩与底部标签。
 *
 * @param {{tag?:string, label?:string}} options label 会叠加在卡背底部（如 SET / TRAP）
 */
export function sekaiCardBackHtml(options = {}) {
    const label = options.label ? `<span class="sekai-back-label">${escapeHtml(options.label)}</span>` : "";
    return `<span class="sekai-card-back" aria-hidden="true"><span class="sekai-card-back-sheen"></span>${label}</span>`;
}

export function cardVisualImageClass(card) {
    return card?.rarity === "R" ? "" : "card-breeze-image";
}

export function cardVisualMotionStyle(card) {
    if (card?.rarity === "R") return "";
    const seed = stableCardSeed(`${card?.id || ""}:${card?.name || ""}:${card?.image || card?.thumbnail || ""}`);
    return `--card-breeze-delay:-${((seed % 7000) / 1000).toFixed(3)}s;`;
}

export function cardArtHtml(card, className = "", preferFull = false) {
    // 默认用 320px 缩略图；需要大图时用 640px 版本；originalImage 作为加载失败的回退。
    const src = preferFull
        ? (card?.fullImage || card?.image || card?.thumbnail || "")
        : (card?.image || card?.thumbnail || "");
    const pos = escapeHtml(card?.objectPosition || "center");
    const fallback = escapeHtml(card?.originalImage || "");
    if (!src) {
        return `<div class="art-placeholder ${className}"><span>${escapeHtml(card?.name?.slice(0, 1) || "?")}</span>${cardVisualEffectHtml(card)}</div>`;
    }
    return `<div class="art-media ${className}${card?.type === "rule" ? " rule-poster-art" : ""}">
        <img class="${cardVisualImageClass(card)}" src="${escapeHtml(src)}" data-fallback-src="${fallback}" alt="${escapeHtml(card.name)}" loading="lazy" decoding="async" style="object-position:${pos};${cardVisualMotionStyle(card)}">
        <div class="art-placeholder art-fallback"><span>${escapeHtml(card?.name?.slice(0, 1) || "?")}</span></div>
        ${cardVisualEffectHtml(card)}
    </div>`;
}

export function catalogCardHtml(card, owned = 0, options = {}) {
    const compact = options.compact ? " compact" : "";
    const locked = owned <= 0 ? " locked" : "";
    const starter = card.series === "starter_ygo" ? " starter-ygo-card" : "";
    return `<article class="catalog-card bca-card-frame rarity-${escapeHtml(card.rarity)}${starter}${compact}${locked}" data-card-id="${escapeHtml(card.id)}" data-rarity="${escapeHtml(card.rarity)}" data-card-type="${escapeHtml(card.type)}" ${card.type === "rule" ? "" : `data-attribute="${escapeHtml(card.attribute || "none")}" data-member="${escapeHtml(card.member || "")}"`} data-series="${escapeHtml(card.series || "")}">
        ${cardArtHtml(card, "catalog-art")}
        <div class="catalog-gradient"></div>
        <div class="catalog-meta">
            <div class="catalog-kicker"><span>${escapeHtml(TYPE_NAMES[card.type] || card.type)}</span><span>${escapeHtml(card.rarity)}</span></div>
            <strong>${escapeHtml(card.name)}</strong>
            <div class="catalog-stats">${card.type === "monster" ? `ATK ${Number(card.attack || 0)} · DEF ${Number(card.defense || 0)}` : escapeHtml(card.description)}</div>
        </div>
        <span class="owned-count">×${owned}</span>
    </article>`;
}

export function rarityRank(rarity) {
    // UR 必须高于 SSR（与 rarity-rules.js 的 {N:0,R:1,SR:2,SSR:3,UR:4}、分解/制作
    // 价值表一致）。两者同为 3 时排序把它们视为同级，抽到 UR 的卡包演出会显示"SSR"。
    return { N: 0, R: 1, SR: 2, SSR: 3, PR: 3, UR: 4 }[rarity] ?? 0;
}
