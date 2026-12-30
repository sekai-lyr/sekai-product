// Server process entry point. Only data and an allowlisted engine action cross stdin.
import { GameState, Player, createCardInstance } from "../js/model.js";
import { GameEngine } from "../js/engine.js";
import { getCardById } from "../js/catalog.js";
import { ruleConflictReason } from "../js/rule-cards.js";
import { RULE_PAPER_TOKEN } from "../js/rule-paper-runtime.js";
import { GAME_CONFIG } from "../js/constants.js";

let input = "";
for await (const chunk of process.stdin) {
    input += chunk;
    if (input.length > 1_000_000) throw new Error("对局输入过大");
}
try {
    const request = JSON.parse(input);
    const definition = getCardById(request.ruleId);
    if (definition?.type !== "rule" || (definition.enabled === false && !definition.testOnly)) throw new Error("规则不存在或尚未实现");
    const raw = request.state;
    if (!Array.isArray(raw?.players) || raw.players.length !== 2) throw new Error("必须提供双方对局状态");
    let sequence = 0;
    const runtimeKeys = ["instanceId", "fieldGeneration", "currentAttack", "currentDefense", "position", "faceUp", "faceDown", "canAttack", "cannotAttack", "attacksMadeThisTurn", "hasAttackedThisTurn", "doubleAttackThisTurn", "setTurn", "canActivate", "cannotActivateThisTurn", "oncePerTurnUsed", "themedState", "tempEffects", "permanentBuffs", "cannotBeTargeted", "cannotBeAttacked", "priorityTarget", "attackRedirector", "_redirectUsedThisTurn", "redirectValue", "cannotBeDestroyedByBattle", "cannotBeDestroyedByEffect", "destructionPreventedThisTurn", "effectNegated"];
    runtimeKeys.push("cannotUseAsMaterial");
    const hydrate = data => {
        const id = typeof data === "string" ? data : data?.id;
        let base = getCardById(id);
        if (id === RULE_PAPER_TOKEN.id) base = RULE_PAPER_TOKEN;
        if (id === "rule_mirror_token") {
            const source = getCardById(data?.ruleMirrorSourceId);
            if (source?.type !== "monster") throw new Error("镜生衍生物来源无效");
            base = { id, name: "镜生衍生物", type: "monster", isToken: true,
                ruleMirrorSourceId: source.id, attack: source.attack, defense: source.defense,
                level: source.level, effects: [] };
        }
        if (!base) throw new Error(`对局引用未知卡牌：${id}`);
        const card = createCardInstance(base);
        card.instanceId = `${id}:server:${sequence++}`;
        if (typeof data === "object") for (const key of runtimeKeys) if (data[key] !== undefined) card[key] = data[key];
        if (data?.ruleEffectSourceId) {
            const source = getCardById(data.ruleEffectSourceId);
            if (card.type !== "monster" || card.isToken || source?.type !== "monster") throw new Error("借用剧本来源无效");
            card._ruleOriginalEffects = structuredClone(card.effects);
            card.effects = structuredClone(createCardInstance(source).effects);
            card.ruleEffectSourceId = source.id;
            card.ruleEffectLeaseId = data.ruleEffectLeaseId;
        }
        return card;
    };
    const state = new GameState();
    state.players = raw.players.map((data, index) => {
        const player = new Player(data.name || `P${index}`, []);
        player.lp = data.lp ?? player.lp;
        if (!Number.isFinite(player.lp) || player.lp < 0 || player.lp > player.maxLp) throw new Error("LP无效");
        for (const zone of ["deck", "hand", "monsterZone", "spellTrapZone", "graveyard", "banished", "extraDeck"]) {
            if (!Array.isArray(data[zone] || []) || (data[zone] || []).length > 200) throw new Error("卡牌区域无效");
            player[zone] = (data[zone] || []).map(hydrate);
        }
        player.fieldZone = data.fieldZone ? hydrate(data.fieldZone) : null;
        if (data.ruleZone) {
            const card = hydrate(data.ruleZone.card);
            if (card.type !== "rule" || card.enabled === false) throw new Error("规则槽卡牌无效");
            const marketCards = data.ruleZone.marketCards;
            if (marketCards !== undefined && (!Array.isArray(marketCards) || marketCards.length > 4
                || card.ruleKind !== "public_market" || marketCards.some(entry => ![0, 1].includes(entry.ownerIndex)))) throw new Error("公共展柜状态无效");
            player.ruleZone = { card, activatedTurn: data.ruleZone.activatedTurn ?? 1,
                suspendedSpells: data.ruleZone.suspendedSpells === undefined ? undefined : (() => {
                    const entries = data.ruleZone.suspendedSpells;
                    if (card.ruleKind !== "deferred_spell" || !Array.isArray(entries) || entries.length > 200) throw new Error("暂存魔法状态无效");
                    return entries.map(entry => {
                        const spell = hydrate(entry.card);
                        if (spell.type !== "spell" || spell.isFieldSpell || ![0, 1].includes(entry.ownerIndex)
                            || !Array.isArray(entry.indices) || entry.indices.some(index => !Number.isInteger(index) || index < 0 || index >= spell.effects.length)) throw new Error("暂存魔法条目无效");
                        return { card: spell, ownerIndex: entry.ownerIndex, indices: [...new Set(entry.indices)],
                            targetId: typeof entry.targetId === "string" ? entry.targetId : null,
                            targetGeneration: Number.isInteger(entry.targetGeneration) && entry.targetGeneration >= 0 ? entry.targetGeneration : 0 };
                    });
                })(),
                attacks: data.ruleZone.attacks, lastStandUsed: data.ruleZone.lastStandUsed,
                archivedSpells: data.ruleZone.archivedSpells, summonedAttributes: data.ruleZone.summonedAttributes,
                reboundUsed: data.ruleZone.reboundUsed, damageDebts: data.ruleZone.damageDebts,
                royalAnchors: data.ruleZone.royalAnchors,
                uniqueSeen: Array.isArray(data.ruleZone.uniqueSeen) ? data.ruleZone.uniqueSeen.filter(value => typeof value === "string" && /:\d+$/.test(value)) : undefined,
                handBorrowUses: Object.fromEntries(Object.entries(data.ruleZone.handBorrowUses || {}).filter(([seat, turn]) => ["0", "1"].includes(seat) && Number.isInteger(turn))),
                cycleUses: Object.fromEntries(Object.entries(data.ruleZone.cycleUses || {}).filter(([seat, turn]) => ["0", "1"].includes(seat) && Number.isInteger(turn))),
                formationUses: Object.fromEntries(Object.entries(data.ruleZone.formationUses || {}).filter(([seat, turn]) => ["0", "1"].includes(seat) && Number.isInteger(turn))),
                bookmarkPreferences: Object.fromEntries(Object.entries(data.ruleZone.bookmarkPreferences || {}).filter(([seat, type]) => ["0", "1"].includes(seat) && ["monster", "spell", "trap", "rule"].includes(type))),
                bookmarkUses: Object.fromEntries(Object.entries(data.ruleZone.bookmarkUses || {}).filter(([seat, turn]) => ["0", "1"].includes(seat) && Number.isInteger(turn))),
                focusActions: data.ruleZone.focusActions && Number.isInteger(data.ruleZone.focusActions.turn)
                    ? { turn: data.ruleZone.focusActions.turn, actors: Object.fromEntries(Object.entries(data.ruleZone.focusActions.actors || {}).slice(0, 400)
                        .filter(([identity, mode]) => /:\d+$/.test(identity) && ["skill", "attack"].includes(mode))) } : undefined,
                battleWager: data.ruleZone.battleWager && [0, 1].includes(data.ruleZone.battleWager.ownerIndex)
                    && typeof data.ruleZone.battleWager.attackerId === "string" && typeof data.ruleZone.battleWager.instanceId === "string"
                    && Number.isInteger(data.ruleZone.battleWager.generation) && data.ruleZone.battleWager.generation >= 0
                    ? { ownerIndex: data.ruleZone.battleWager.ownerIndex, attackerId: data.ruleZone.battleWager.attackerId,
                        instanceId: data.ruleZone.battleWager.instanceId, generation: data.ruleZone.battleWager.generation } : null,
                marketCards: marketCards?.map(entry => ({ card: hydrate(entry.card), ownerIndex: entry.ownerIndex })),
                rebirthQueue: Array.isArray(data.ruleZone.rebirthQueue) ? data.ruleZone.rebirthQueue.filter(entry => typeof entry.instanceId === "string"
                    && Number.isInteger(entry.generation) && entry.generation >= 0 && [0, 1].includes(entry.graveOwnerIndex)
                    && entry.destinationIndex === 1 - entry.graveOwnerIndex).slice(0, 200) : undefined,
                marketUses: Object.fromEntries(Object.entries(data.ruleZone.marketUses || {}).filter(([seat, turn]) => ["0", "1"].includes(seat) && Number.isInteger(turn))) };
        }
        player.normalSummonUsed = !!data.normalSummonUsed;
        player.additionalNormalSummon = Math.max(0, Math.min(200, Number(data.additionalNormalSummon) || 0));
        player.pendingRuleSummonCredit = data.pendingRuleSummonCredit ? 1 : 0;
        player.ruleFutureDrawDebt = Number.isSafeInteger(data.ruleFutureDrawDebt) && data.ruleFutureDrawDebt >= 0 ? data.ruleFutureDrawDebt : 0;
        player.deckOut = !!data.deckOut;
        player.ruleDefeatReason = data.ruleDefeatReason === "royal_anchor" ? "royal_anchor" : null;
        player.rulePaperTokenSequence = Number.isSafeInteger(data.rulePaperTokenSequence) && data.rulePaperTokenSequence >= 0 ? data.rulePaperTokenSequence : 0;
        player.cannotSpecialSummonThisTurn = !!data.cannotSpecialSummonThisTurn;
        player.noDirectAttackThisTurn = !!data.noDirectAttackThisTurn;
        player.skipBattlePhase = !!data.skipBattlePhase;
        player.attackNegationsThisTurn = Number.isSafeInteger(data.attackNegationsThisTurn) && data.attackNegationsThisTurn >= 0 ? data.attackNegationsThisTurn : 0;
        player.themedUses = Object.fromEntries(Object.entries(data.themedUses || {}).filter(([, turn]) => Number.isInteger(turn)));
        return player;
    });
    state.turn = raw.turn ?? 1;
    state.phase = raw.phase || "main_1";
    if (!Number.isSafeInteger(state.turn) || state.turn < 0) throw new Error("回合编号无效");
    state.firstTurn = state.turn <= 1 || raw.firstTurn === true;
    state.gameOver = !!raw.gameOver;
    state.winner = [0, 1].includes(raw.winner) ? raw.winner : null;
    state.isDraw = !!raw.isDraw;
    state.winReason = typeof raw.winReason === "string" ? raw.winReason : "";
    state.currentPlayerIndex = raw.currentPlayerIndex ?? 0;
    if (![0, 1].includes(state.currentPlayerIndex)) throw new Error("回合玩家无效");
    if (raw.pendingBattleReplay && state.currentPlayer.monsterZone.some(card => card.instanceId === raw.pendingBattleReplay.attackerId)) {
        state.pendingBattleReplay = { attackerId: raw.pendingBattleReplay.attackerId,
            reduction: Math.max(0, Number(raw.pendingBattleReplay.reduction) || 0) };
    }
    const contextZones = ["hand", "deck", "graveyard", "banished", "extraDeck"];
    if (!state.players.some(p => p.ruleZone?.card.id === definition.id
        || contextZones.some(zone => p[zone].some(c => c.id === definition.id)))) throw new Error("所选规则不在本次对局中");
    const engine = new GameEngine(state);
    if (state.players.some(owner => owner.ruleZone?.marketCards?.length || owner.ruleZone?.suspendedSpells?.length)) {
        const ids = state.players.flatMap(owner => [
            ...["deck", "hand", "monsterZone", "spellTrapZone", "graveyard", "banished", "extraDeck"].flatMap(zone => owner[zone]),
            ...(owner.fieldZone ? [owner.fieldZone] : []), ...(owner.ruleZone ? [owner.ruleZone.card] : []),
            ...(owner.ruleZone?.marketCards || []).map(entry => entry.card),
            ...(owner.ruleZone?.suspendedSpells || []).map(entry => entry.card),
        ]).map(card => card.instanceId);
        if (new Set(ids).size !== ids.length) throw new Error("规则暂存区域与其他区域存在重复实例");
    }
    for (const owner of state.players) {
        const conflict = owner.ruleZone && ruleConflictReason(state, owner.ruleZone.card.ruleKind);
        if (conflict) throw new Error(conflict);
    }
    const player = state.currentPlayer, action = request.action || {};
    const find = (owner, id) => owner.monsterZone.find(c => c.instanceId === id);
    let result;
    if (state.gameOver) result = { success: false, message: "游戏已结束" };
    else switch (action.type) {
        case "activateRule": result = engine.activateRule(player, player.hand.findIndex(c => c.id === action.cardId)); break;
        case "tradeRuleMarket": result = engine.tradeRuleMarket(player, action.ruleInstanceId, action.offeredInstanceId, action.wantedInstanceId); break;
        case "cycleRuleCharacter":
            if (raw.pendingAction || raw.pendingResponse || raw.pendingTribute) { result = { success: false, message: "请先完成当前选择或结算" }; break; }
            result = engine.cycleRuleCharacter(player, action.ruleId, action.instanceId); break;
        case "shiftRuleFormation":
            result = ["pendingAction", "pendingTribute", "pendingResponse", "pendingBattleTrapConfirm", "pendingReactiveTrapConfirm"].some(key => raw[key])
                ? { success: false, message: "请先完成当前选择或结算" }
                : engine.shiftRuleFormation(player, action.ruleId, action.firstId, action.firstGeneration, action.secondId, action.secondGeneration);
            break;
        case "declareRuleBookmark":
            result = ["pendingAction", "pendingTribute", "pendingResponse", "pendingBattleTrapConfirm", "pendingReactiveTrapConfirm"].some(key => raw[key])
                ? { success: false, message: "请先完成当前选择或结算" }
                : engine.declareRuleBookmark(player, action.ruleId, action.preference);
            break;
        case "borrowHandSpell": result = engine.borrowRuleHandSpell(player, action.ruleInstanceId, action.instanceId, action.targetId, action.targetGeneration ?? 0); break;
        case "activateSpell": result = engine.activateSpell(player, player.hand.findIndex(c => c.instanceId === action.instanceId), find(state.opponentPlayer, action.targetId) || null, action.instanceId); break;
        case "activateSetSpell": result = engine.activateSetSpell(player, player.spellTrapZone.find(c => c.instanceId === action.instanceId), find(state.opponentPlayer, action.targetId) || null); break;
        case "activateMonsterEffect": {
            const source = find(player, action.instanceId);
            const index = action.effectIndex ?? 0;
            const check = engine.getMonsterEffectAvailability(player, source, index);
            if (!check.canActivate) { result = { success: false, message: check.reason }; break; }
            const effect = source.effects[index];
            const type = engine.getEffectTargetType(effect);
            const needsTarget = !["none", "enemy_player", "self_player", "both_players"].includes(type);
            const target = state.players.flatMap(owner => [...owner.monsterZone, ...owner.graveyard, ...owner.spellTrapZone])
                .find(card => card.instanceId === action.targetId);
            if (needsTarget && !engine.getValidTargets(player, effect).includes(target)) {
                result = { success: false, needsTarget: !action.targetId, message: "请选择合法目标" }; break;
            }
            const message = engine.triggerAllEffects(player, source, "manual", { effectIndex: index, selectedTarget: target });
            result = { success: true, message }; break;
        }
        case "futureSummon": {
            if (raw.pendingAction || raw.pendingResponse) { result = { success: false, message: "请先完成当前选择或结算" }; break; }
            if (raw.pendingTribute) {
                const pending = raw.pendingTribute, card = player.hand.find(card => card.instanceId === action.instanceId && card.instanceId === pending.card?.instanceId);
                if (state.phase !== "tribute_select" || !card || !["main_1", "main_2"].includes(pending.previousPhase) || engine.getTributeNeeded(card.level) <= 0) {
                    result = { success: false, message: "原召唤选择已失效" }; break;
                }
                state.pendingTribute = { player, card, cardIndex: player.hand.indexOf(card), needed: engine.getTributeNeeded(card.level), selected: [],
                    previousPhase: pending.previousPhase, setFaceDown: !!pending.setFaceDown };
            }
            result = engine.futureRuleSummon(player, action.instanceId, !!action.faceDown); break;
        }
        case "tributeSummon": {
            if (raw.pendingAction || raw.pendingResponse || raw.pendingBattleReplay || !["main_1", "main_2"].includes(state.phase)) {
                result = { success: false, message: "请先完成当前选择或结算" }; break;
            }
            const source = player.hand.find(card => card.instanceId === action.instanceId);
            const needed = source?.type === "monster" ? engine.getTributeNeeded(source.level) : 0;
            const refs = action.materials;
            const candidates = engine.getTributeCandidates(player);
            const materials = Array.isArray(refs) ? refs.map(ref => candidates.find(card => card.instanceId === ref.instanceId && (card.fieldGeneration || 0) === ref.generation)) : [];
            if (!needed || materials.length !== needed || materials.some(card => !card) || new Set(materials).size !== needed
                || player.monsterZone.length - materials.filter(card => player.monsterZone.includes(card)).length >= GAME_CONFIG.MAX_MONSTER_ZONE) {
                result = { success: false, message: "祭品选择已失效或无法腾出位置" }; break;
            }
            result = engine.normalSummon(player, player.hand.indexOf(source), "attack", !!action.faceDown);
            if (!result.needsTribute) break;
            for (const card of materials) engine.selectTribute(card);
            result = engine.confirmTribute(); break;
        }
        case "flipSummon": result = engine.flipSummon(player, player.monsterZone.find(card => card.instanceId === action.instanceId)); break;
        case "summon": result = engine.normalSummon(player, player.hand.findIndex(c => c.instanceId === action.instanceId), action.position || "attack", !!action.faceDown); break;
        case "attack": result = engine.attack(find(player, action.attackerId), action.targetId === "player" ? "player" : find(state.opponentPlayer, action.targetId)); break;
        case "startTurn": result = engine.startTurn({ skipDraw: !!action.skipDraw }); break;
        case "endTurn": engine.endTurn(); result = { success: true }; break;
        case "draw": result = engine.drawCard(player); break;
        default: throw new Error("不支持的结算动作");
    }
    engine.checkGameOver();
    state.eventLog = [];
    process.stdout.write(JSON.stringify({ success: true, ruleId: definition.id, ruleKind: definition.ruleKind,
        result, state, execution: "server-shared-engine", authoritativeSession: false }));
} catch (error) {
    process.stdout.write(JSON.stringify({ success: false, error: error.message }));
}
