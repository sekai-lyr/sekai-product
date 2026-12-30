// Transient presentation receipts. Rule state and PvP snapshots never contain DOM nodes.
const zones = ["monsterZone", "spellTrapZone", "hand", "deck", "graveyard", "banished", "extraDeck", "fieldZone"];
const cardFields = ["currentAttack", "currentDefense", "position", "faceUp", "faceDown", "canAttack", "cannotAttack", "cannotBeAttacked", "cannotBeTargeted", "cannotBeDestroyedByBattle", "cannotBeDestroyedByEffect", "preventsBattleDamage", "attackLocked", "effectNegated", "doubleAttackThisTurn", "attackTwiceThisTurn", "priorityTarget", "effectDisruptor", "attackRedirector", "redirectValue", "fusionSubstituteSpell", "attackDisabledUntilEndPhase", "cannotUseAsMaterial", "destructionPreventedThisTurn", "themedState", "tempEffects", "permanentBuffs", "protectionEffects"];
const playerFields = ["additionalNormalSummon", "skipBattlePhase", "cannotSpecialSummonThisTurn", "noHandMonsterEffectThisTurn", "noDirectAttackThisTurn", "fieldSpellDiscardCost", "damageReduction", "battleDamageReduction", "preventBattleDamage"];
const signature = value => JSON.stringify(value, (key, item) => item?.instanceId && item?.type ? { instanceId: item.instanceId } : item);
const pick = (object, fields) => Object.fromEntries(fields.map(key => [key, signature(object[key])]));

export function snapshotEffectRecipients(state, context = {}) {
    const cards = new Map();
    const players = state.players.map((player, ownerIndex) => {
        for (const zone of zones) {
            const list = Array.isArray(player[zone]) ? player[zone] : player[zone] ? [player[zone]] : [];
            list.forEach((card, index) => cards.set(card.instanceId, { kind: "card", instanceId: card.instanceId, ownerIndex, zone, index, card, fields: pick(card, cardFields) }));
        }
        return { lp: player.lp, fields: pick(player, playerFields), deckOrder: player.deck.map(card => card.instanceId).join(",") };
    });
    return { cards, players, battle: context.battle ? { ...context.battle } : null };
}

// Targets describe changes that actually happened, including both halves of compound effects.
export function resolvedEffectRecipients(before, after, context, result = true) {
    const recipients = [];
    const seen = new Set();
    const add = (recipient, key) => {
        const id = `${recipient.ownerIndex}:${recipient.instanceId || recipient.zone || recipient.kind}:${key}`;
        if (!seen.has(id)) { seen.add(id); recipients.push({ ...recipient, key }); }
    };
    after.players.forEach((player, ownerIndex) => {
        const previous = before.players[ownerIndex];
        if (player.lp !== previous.lp) add({ kind: "player", ownerIndex }, player.lp > previous.lp ? "heal" : "damage");
        if (signature(player.fields) !== signature(previous.fields)) add({ kind: "player", ownerIndex }, "guard");
        if (player.deckOrder !== previous.deckOrder && player.deckOrder.split(",").length === previous.deckOrder.split(",").length) add({ kind: "zone", ownerIndex, zone: "deck" }, "search");
    });
    for (const id of new Set([...before.cards.keys(), ...after.cards.keys()])) {
        const previous = before.cards.get(id), next = after.cards.get(id);
        if (!previous || !next || previous.zone !== next.zone || previous.ownerIndex !== next.ownerIndex) {
            if (previous) {
                const key = !next || next.zone === "graveyard" ? "destroy" : next.zone === "banished" ? "banish" : "return";
                add(previous, key);
            }
            if (next) {
                const key = next.zone === "monsterZone" ? (previous?.zone === "graveyard" ? "revive" : "summon")
                    : next.zone === "hand" ? (previous?.zone === "deck" ? "draw" : "return")
                    : next.zone === "banished" ? "banish" : next.zone === "graveyard" ? "destroy" : "return";
                add(next, key);
            }
            continue;
        }
        if (signature(previous.fields) === signature(next.fields)) continue;
        const attackDelta = Number(next.fields.currentAttack) - Number(previous.fields.currentAttack);
        const defenseDelta = Number(next.fields.currentDefense) - Number(previous.fields.currentDefense);
        const themed = context.effect?.type === "themedAction" && ["ignite", "venom", "bleed", "curse", "paralyze", "infinity", "freeze", "poison", "bomb", "seal", "shelter", "ward", "pierce"].includes(context.effect.action);
        const key = themed && previous.fields.themedState !== next.fields.themedState ? ({ poison: "venom", bomb: "detonate" }[context.effect.action] || context.effect.action)
            : attackDelta < 0 ? "weaken" : defenseDelta < 0 ? "damage" : attackDelta > 0 ? "power" : defenseDelta > 0 ? "guard"
            : next.fields.cannotAttack === "true" || next.fields.effectNegated === "true" || next.fields.attackLocked === "true" ? "lock" : "guard";
        add(next, key);
    }
    if (context.battle && signature(before.battle) !== signature(after.battle)) {
        if (!before.battle?.canceled && after.battle?.canceled && context.attacker) {
            const attacker = before.cards.get(context.attacker.instanceId);
            if (attacker) add(attacker, "lock");
        }
        if (before.battle?.reduction !== after.battle?.reduction) add({ kind: "player", ownerIndex: context.gameState.players.indexOf(context.player) }, "guard");
    }
    // Reveal has no mutation; its actual subject is the revealed hand/deck.
    if (result && context.effect?.type === "themedAction" && ["recon", "mindgame"].includes(context.effect.action)
        && [...before.cards.values()].some(card => card.ownerIndex === context.gameState.players.indexOf(context.opponent) && card.zone === "hand")) add({ kind: "zone", ownerIndex: context.gameState.players.indexOf(context.opponent), zone: "hand" }, "search");
    if (result && context.effect?.type === "themedAction" && ["scout", "study", "scry"].includes(context.effect.action)
        && [...before.cards.values()].some(card => card.ownerIndex === context.gameState.players.indexOf(context.player) && card.zone === "deck")) add({ kind: "zone", ownerIndex: context.gameState.players.indexOf(context.player), zone: "deck" }, "search");
    if (result && context.event === "onAttacked" && context.effect?.type === "reduceDamage" && context.value > 0) {
        const defender = before.cards.get(context.defenderMonster?.instanceId);
        add(defender || { kind: "player", ownerIndex: context.gameState.players.indexOf(context.player) }, "guard");
    }
    return recipients;
}

export function effectRecipientElement(recipient, document) {
    const { ownerIndex: owner, instanceId, zone, index } = recipient;
    const side = owner === 0 ? "player" : "opponent";
    if (recipient.kind === "player") return document.querySelector(`#${side}-area .hp-bar-wrap`);
    if (instanceId && ["monsterZone", "spellTrapZone", "fieldZone"].includes(zone)) {
        const exact = [...document.querySelectorAll(`[data-owner="${owner}"][data-instance-id]`)].find(el => el.dataset.instanceId === instanceId);
        if (exact) return exact;
        if (!Number.isInteger(index)) return null;
        const selector = zone === "fieldZone" ? `.field-zone-slot[data-owner="${owner}"]` : `[data-owner="${owner}"][data-zone="${zone === "monsterZone" ? "monster" : "spell-trap"}"]`;
        return document.querySelectorAll(selector)[index || 0] || null;
    }
    if (zone === "hand") {
        // In local play either seat can be the visible hand.
        if (instanceId) {
            const visible = [...document.querySelectorAll("#hand [data-instance-id]")].find(el => el.dataset.instanceId === instanceId);
            if (visible) return visible;
            if (owner === 1 && Number.isInteger(index)) {
                const back = document.querySelectorAll("#opponent-hand .opponent-hand-card")[index];
                if (back) return back;
            }
        }
        return document.getElementById(owner === 0 ? "hand-tray" : "opponent-hand");
    }
    const pile = { deck: "deck", graveyard: "graveyard", banished: "banished", extraDeck: "extra" }[zone];
    return pile ? document.getElementById(`${side}-${pile}-pile`) || document.getElementById(`${side}-area`) : null;
}

export function effectVisualAnchor(element) {
    const rect = element?.getBoundingClientRect?.();
    if (!rect?.width || !rect?.height) return null;
    return { getBoundingClientRect: () => rect, dataset: { ...element.dataset }, classList: { add() {}, remove() {} } };
}

const receipts = new Map();
const effectKey = effect => signature(effect);
export function clearEffectVisualReceipts() { receipts.clear(); }
export function clearCardEffectVisualReceipts(card) { receipts.delete(card.instanceId); }
export function rememberEffectVisualReceipt(card, effect, targets, origin, ownerIndex) {
    const receipt = { effect, targets, origin, ownerIndex, played: false };
    restoreEffectVisualReceipt(card, receipt);
    return receipt;
}
export function restoreEffectVisualReceipt(card, receipt) {
    let entry = receipts.get(card.instanceId);
    if (!entry) { entry = new Map(); receipts.set(card.instanceId, entry); }
    entry.set(effectKey(receipt.effect), receipt);
}
export function getEffectVisualReceipt(card, effect) { return receipts.get(card?.instanceId)?.get(effectKey(effect)); }

export function effectPerformanceTarget(card) {
    const entries = (card?.effects || (card?.effect ? [card.effect] : [])).map(effect => getEffectVisualReceipt(card, effect)).filter(Boolean);
    const targets = entries.flatMap(entry => entry.targets);
    // Paying LP/using source counters is secondary to the affected card or destination.
    return (targets.find(item => item.recipient?.kind === "card" && item.recipient.instanceId !== card.instanceId && ["monsterZone", "spellTrapZone"].includes(item.recipient.zone))
        || targets.find(item => item.key !== "damage" || item.recipient?.ownerIndex !== entries[0]?.ownerIndex)
        || targets[0])?.target || null;
}
