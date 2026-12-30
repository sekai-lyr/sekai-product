import { ALL_CARDS } from "../src/main/resources/static/js/catalog.js";
import { effectVisualBoard } from "../src/main/resources/static/test/fixtures/effect-visual-board.js";
import { snapshotEffectRecipients, resolvedEffectRecipients } from "../src/main/resources/static/js/effect-visual-receipts.js";
import { writeFileSync, mkdirSync } from "node:fs";

const ignored = new Set(["currentHealth", "oncePerTurnUsed", "setTurn", "fieldGeneration", "positionChangedThisTurn", "wasFlipSummoned", "hasAttackedThisTurn", "attacksMadeThisTurn", "canActivate", "signatureProtocol", "limits"]);
const fieldZones = new Set(["monsterZone", "spellTrapZone", "fieldZone"]);
function raw(state) {
    return state.players.map(p => ({ lp: p.lp, cards: new Map([...[...p.monsterZone, ...p.spellTrapZone, ...p.hand, ...p.deck, ...p.graveyard, ...p.banished], ...(p.fieldZone ? [p.fieldZone] : [])].map(c => [c.instanceId, JSON.parse(JSON.stringify(c, (key, value) => key && value?.instanceId && value?.type ? { instanceId: value.instanceId } : value))])) }));
}
const rows = [], failures = [], signatures = new Set();
let checks = 0, observations = 0, noChange = 0;
const rolls = [0, 0.2, 0.4, 0.55, 0.75, 0.99];
for (const definition of ALL_CARDS) {
    for (const [effectIndex, effect] of (definition.effects || (definition.effect ? [definition.effect] : [])).entries()) {
        signatures.add(effect.type === "themedAction" ? `themed:${effect.action}` : effect.type);
        for (const ownerIndex of [0, 1]) for (const roll of rolls) {
            checks++;
            const fixture = effectVisualBoard(definition, effect, ownerIndex, roll);
            const { state, engine, player, opponent, card, context } = fixture;
            const records = [], pending = new WeakMap();
            engine.eventBus.on("onEffectResolving", ctx => pending.set(ctx, { before: snapshotEffectRecipients(state, ctx), raw: raw(state) }));
            engine.eventBus.on("onEffectResolved", ({ context: ctx, result }) => {
                const previous = pending.get(ctx), after = snapshotEffectRecipients(state, ctx);
                const targets = resolvedEffectRecipients(previous.before, after, ctx, result);
                const actual = raw(state);
                const affectedCards = new Set();
                for (const id of new Set([...previous.before.cards.keys(), ...after.cards.keys()])) {
                    const old = previous.before.cards.get(id), next = after.cards.get(id);
                    if (!old || !next || old.zone !== next.zone || old.ownerIndex !== next.ownerIndex) { affectedCards.add(id); continue; }
                    const a = previous.raw[old.ownerIndex].cards.get(id), b = actual[next.ownerIndex].cards.get(id);
                    if ([...new Set([...Object.keys(a), ...Object.keys(b)])].some(key => !ignored.has(key) && JSON.stringify(a[key]) !== JSON.stringify(b[key]))) affectedCards.add(id);
                }
                if (ctx.battle?.canceled && !previous.before.battle?.canceled) affectedCards.add(ctx.attacker?.instanceId);
                if (result && ctx.event === "onAttacked" && ctx.effect.type === "reduceDamage" && ctx.value > 0) affectedCards.add(ctx.defenderMonster?.instanceId);
                for (const target of targets) {
                    if (target.kind === "card" && !affectedCards.has(target.instanceId)) throw new Error(`extra card recipient ${target.instanceId}`);
                    if (target.kind === "player" && ["damage", "heal"].includes(target.key)) {
                        const delta = actual[target.ownerIndex].lp - previous.raw[target.ownerIndex].lp;
                        if (!delta || (target.key === "heal") !== (delta > 0)) throw new Error(`extra/wrong LP recipient ${target.ownerIndex}:${target.key}`);
                    }
                    const revealsDeck = result && ctx.effect.type === "themedAction" && ["scout", "study", "scry"].includes(ctx.effect.action) && target.ownerIndex === state.players.indexOf(ctx.player);
                    if (target.kind === "zone" && target.zone === "deck" && !revealsDeck && previous.before.players[target.ownerIndex].deckOrder === after.players[target.ownerIndex].deckOrder) throw new Error(`extra deck recipient ${target.ownerIndex}`);
                    if (target.kind === "player" && target.key === "guard" && JSON.stringify(previous.before.players[target.ownerIndex].fields) === JSON.stringify(after.players[target.ownerIndex].fields)
                        && previous.before.battle?.reduction === after.battle?.reduction && !(result && ctx.effect.type === "reduceDamage" && ctx.event === "onAttacked")) throw new Error(`extra player guard ${target.ownerIndex}`);
                }
                for (let side = 0; side < 2; side++) {
                    if (actual[side].lp !== previous.raw[side].lp && !targets.some(t => t.kind === "player" && t.ownerIndex === side && t.key === (actual[side].lp > previous.raw[side].lp ? "heal" : "damage"))) throw new Error(`missing LP recipient ${side}`);
                }
                for (const [id, old] of previous.before.cards) {
                    const next = after.cards.get(id);
                    if (!next || next.zone !== old.zone || next.ownerIndex !== old.ownerIndex) {
                        if (!targets.some(t => t.instanceId === id)) throw new Error(`missing moved card ${id}`);
                    } else if (fieldZones.has(old.zone)) {
                        const a = previous.raw[old.ownerIndex].cards.get(id), b = actual[next.ownerIndex].cards.get(id);
                        const changed = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(key => !ignored.has(key) && JSON.stringify(a[key]) !== JSON.stringify(b[key]));
                        if (changed.length && !targets.some(t => t.instanceId === id)) throw new Error(`missing changed card ${id}: ${changed.join(",")}`);
                    }
                }
                for (const [id] of after.cards) if (!previous.before.cards.has(id) && !targets.some(t => t.instanceId === id)) throw new Error(`missing new card ${id}`);
                records.push(targets.map(({ kind, ownerIndex, zone, instanceId, key }) => ({ kind, ownerIndex, zone, instanceId, key })));
            });
            try {
                const valid = engine.getValidTargets(player, effect);
                const selected = roll > 0.5 ? valid.at(-1) : null;
                // Resolve every definition through its real handler, with battle context and target filters intact.
                engine._executeEffect(player, card, effect, selected, context);
                if (!records.length) noChange++;
                else if (!records.some(r => r.length)) noChange++;
                observations += records.length;
                rows.push({ cardId: definition.id, effectIndex, effect: effect.type, action: effect.action, trigger: effect.trigger, ownerIndex, roll, targets: records.flat() });
            } catch (error) { failures.push({ cardId: definition.id, name: definition.name, effectIndex, effect: effect.type, action: effect.action, ownerIndex, roll, error: error.message }); }
        }
    }
}
const summary = { cards: ALL_CARDS.length, cardsWithEffects: new Set(rows.map(r => r.cardId)).size, effectKinds: signatures.size, effectDefinitions: checks / (2 * rolls.length), checks, observations, noChange, rejectsExtraRecipients: true, failures: failures.length };
mkdirSync(new URL("../reports/", import.meta.url), { recursive: true });
writeFileSync(new URL("../reports/effect-visual-target-audit.json", import.meta.url), JSON.stringify({ summary, scope: "Both seats; automatic and explicit targets; six deterministic RNG branches (all dice outcomes and both coin outcomes). Real handler execution and independent LP/card mutation oracle. No browser rendering or exhaustive game-state proof.", ruleCards: ALL_CARDS.filter(card => card.type === "rule").map(card => ({ id: card.id, name: card.name, ruleKind: card.ruleKind, status: "continuous-rule; no discrete targeted animation" })), failures, rows }, null, 2));
console.log(JSON.stringify({ summary, failures }, null, 2));
if (failures.length) process.exitCode = 1;
