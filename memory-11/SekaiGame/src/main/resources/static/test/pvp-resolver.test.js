import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

test("房间保存的局面决定首攻、抽牌、换手和重复攻击，不采纳客户端结算", () => {
    const worker = fileURLToPath(new URL("../scripts/pvp-resolver.mjs", import.meta.url));
    const deck = Array(40).fill("ygo_n_91152256");
    let state = null;
    function play(turn, action, accepted = true) {
        const input = JSON.stringify({ turn, state, action, seat: turn % 2, names: ["甲", "乙"], decks: [deck, deck] });
        const reply = JSON.parse(execFileSync(process.execPath, [worker], { input }));
        assert.equal(reply.success, accepted, reply.error);
        if (accepted) state = reply.state;
    }
    const start = { type: "turnStart" };
    const summon = { type: "summon", cardIndex: 0, position: "attack" };
    const attack = { type: "attack", attackerIndex: 0, targetType: "player",
        state: { turn: 2, firstTurn: false, winner: 0, gameOver: true } };
    play(1, start);
    assert.equal(state.players[0].hand.length, 5);
    play(1, start, false);
    play(1, summon);
    play(1, attack, false);
    assert.equal(state.players[1].lp, 8000);
    play(1, { type: "endTurn" });
    play(2, start);
    assert.equal(state.players[0].hand.length, 6);
    play(2, summon);
    play(2, attack, false);
    play(2, { ...attack, targetType: "monster", targetIndex: 0 });
    assert.equal(state.players[1].monsterZone.length, 0);
    assert.equal(state.gameOver, false);
    play(2, attack, false);
});
