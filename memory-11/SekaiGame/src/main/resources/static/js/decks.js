/**
 * decks.js - 预设主题卡组、AI卡组和Nightcord新玩家卡组
 */

import { createDeck } from "./deck.js";

import { ALL_CARDS } from "./catalog.js?v=1.9.0-art-ratings";
import { getCardCopyLimit } from "./deck.js";

const ordered = [...ALL_CARDS].sort((a, b) => (a.level || 0) - (b.level || 0) || a.id.localeCompare(b.id));
const main = [];
for (const card of ordered.filter(card => card.type === "monster")) {
    for (let copy = 0; copy < getCardCopyLimit(card) && main.length < 24; copy++) main.push(card.id);
}
for (const card of [...ordered.filter(card => card.type === "trap"), ...ordered.filter(card => card.type === "spell")]) {
    for (let copy = 0; copy < getCardCopyLimit(card) && main.length < 40; copy++) main.push(card.id);
}
for (const card of ordered) {
    while (main.length < 40 && main.filter(id => id === card.id).length < getCardCopyLimit(card)) main.push(card.id);
}
export const AI_FALLBACK_DECK = {
    id: "ai_fallback", name: "竖版入门卡组", coverCardId: main[0],
    difficulty: "normal", strategy: "balanced", main, extra: [],
};

export const NIGHTCORD_STARTER_DECK = AI_FALLBACK_DECK;
export const PRESET_DECKS = [AI_FALLBACK_DECK];

export function getDefaultDecks() {
    return PRESET_DECKS.map(d => ({
        id: d.id, name: d.name, coverCardId: d.coverCardId,
        main: [...d.main], extra: [...(d.extra || [])], side: [],
        createdAt: Date.now(), updatedAt: Date.now(),
    }));
}

/**
 * 入门卡组：离线（无后端）新档必须至少有一副 40 张的合法卡组，
 * 否则无法进入决斗，也就无法赚币/开包，形成死循环。
 */
export function getStarterDeck() {
    return {
        id: "starter_deck",
        name: "入门卡组",
        coverCardId: AI_FALLBACK_DECK.coverCardId,
        main: [...AI_FALLBACK_DECK.main],
        extra: [], side: [],
        createdAt: Date.now(), updatedAt: Date.now(),
    };
}

export function getAIDeck(difficulty = "normal") {
    const filtered = PRESET_DECKS.filter(d => d.difficulty === difficulty);
    if (filtered.length === 0) return AI_FALLBACK_DECK;
    return filtered[Math.floor(Math.random() * filtered.length)];
}
