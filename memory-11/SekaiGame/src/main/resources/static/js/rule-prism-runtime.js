import { hasRule } from "./rule-cards.js";

// Target permission is still validated by the original spell before any payment.
// Only the actual single-target resolution moves, using the current legal field list.
export function rotateRuleSpellTarget(ctx) {
    if (!hasRule(ctx.gameState, "prism_target") || ctx.card.type !== "spell" || ctx.card.isFieldSpell
        || ctx.targets.length !== 1 || !ctx.target || ctx.target.isPlayer) return;
    const type = ctx.engine.getEffectTargetType(ctx.effect);
    if (!["enemy_monster", "self_monster", "enemy_spell_trap", "enemy_monster_or_player"].includes(type)) return;
    const onField = card => ctx.gameState.players.some(player => player.monsterZone.includes(card) || player.spellTrapZone.includes(card));
    const legal = ctx.engine.getValidTargets(ctx.player, ctx.effect).filter(onField);
    const index = legal.indexOf(ctx.target);
    if (index < 0 || legal.length < 2) return;
    ctx.target = legal[(index + 1) % legal.length];
    ctx.targets = [ctx.target];
}
