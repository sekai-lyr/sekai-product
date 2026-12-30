import { GameState, Player, createCardInstance } from "../../js/model.js";
import { GameEngine } from "../../js/engine.js";
import { applyAilment } from "../../js/status-effects.js";

export function effectVisualBoard(definition, effect, ownerIndex = 0, roll = 0.2) {
    const state = new GameState();
    state.players = [new Player("甲", []), new Player("乙", [])];
    state.currentPlayerIndex = ownerIndex; state.turn = 8; state.firstTurn = false; state.phase = "main_1";
    const player = state.players[ownerIndex], opponent = state.players[1 - ownerIndex];
    const monster = (id, attack, attribute = "water") => {
        const card = createCardInstance({ id, name: id, type: "monster", level: 1, attack, defense: 2000, attribute, effects: [] });
        card.instanceId = id; card.canAttack = true; return card;
    };
    for (const [side, p] of state.players.entries()) {
        p.lp = 3000;
        p.deck = Array.from({ length: 12 }, (_, i) => i % 3 === 1
            ? createCardInstance({ id: `s${side}spell${i}`, name: "魔法", type: "spell", effects: [] })
            : monster(`s${side}deck${i}`, 1000, ["fire", "water", "wind", "earth"][i % 4]));
        p.hand = [monster(`s${side}hand0`, 1000), monster(`s${side}hand1`, 1200), monster(`s${side}hand2`, 1300)];
        p.monsterZone = [monster(`s${side}m0`, 1000, "fire"), monster(`s${side}m1`, 2400, "water")];
        p.graveyard = Array.from({ length: 5 }, (_, i) => monster(`s${side}grave${i}`, 1000, ["fire", "water", "wind", "earth"][i % 4]));
        p.graveyard.push(createCardInstance({ id: `s${side}trap`, name: "墓地陷阱", type: "trap", effects: [] }));
        p.banished = [monster(`s${side}banished0`, 1000), monster(`s${side}banished1`, 1000)];
        p.spellTrapZone = [0, 1].map(i => { const c = createCardInstance({ id: `s${side}set${i}`, name: "盖牌", type: "trap", effects: [] }); c.instanceId = c.id; c.faceDown = true; return c; });
    }
    const card = createCardInstance({ ...definition, effects: [effect], effect: undefined });
    card.instanceId = `source_${ownerIndex}`;
    card.themedState = { charges: 2 };
    player.deck.push(monster(`s${ownerIndex}matching`, 1000, card.attribute));
    player.deck.push(monster(`s${ownerIndex}light`, 1000, "light"));
    player.banished.push(...[2, 3, 4].map(i => monster(`s${ownerIndex}banished${i}`, 1000)));
    if (["chorus", "ensemble"].includes(effect.action)) player.monsterZone.push(monster(`s${ownerIndex}wind`, 1000, "wind"), monster(`s${ownerIndex}earth`, 1000, "earth"));
    if (card.type === "monster") {
        if (effect.trigger === "onDestroyed") player.graveyard.push(card);
        else player.monsterZone.push(card);
    } else player.hand.push(card);
    if (effect.action === "chorus" && effect.params?.count >= 5) {
        const attributes = ["fire", "water", "wind", "earth", "light", "dark"].filter(attribute => attribute !== card.attribute);
        player.monsterZone.filter(monster => monster !== card).forEach((monster, index) => { monster.attribute = attributes[index]; });
    }
    applyAilment(opponent.monsterZone[0], "burn", 3, 500);
    applyAilment(opponent.monsterZone[1], "venom", 2, 450);
    applyAilment(player.monsterZone[0], "burn", 1, 500);
    const engine = new GameEngine(state, () => roll);
    const battle = { canceled: false, reduction: 0 };
    const context = { attacker: opponent.monsterZone[1], attackerOwner: opponent, defenderOwner: player, defenderMonster: player.monsterZone[0], battle };
    return { state, player, opponent, card, engine, context };
}
