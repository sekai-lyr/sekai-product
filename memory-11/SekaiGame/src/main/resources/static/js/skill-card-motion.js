import { createMotionScope, getDuelMotion } from './duel-motion.js';
import { playCardTransfer } from './card-transfer.js';

// Animate the existing dialog cards without changing the dialog or battlefield layout.
export function animateSkillCards(elements, endpoint, entering = false) {
    const scope = createMotionScope(null);
    const reduced = getDuelMotion().reduced;
    try {
        elements.forEach((element, index) => {
            const rect = element.getBoundingClientRect();
            const target = endpoint(element, index)?.getBoundingClientRect();
            const dx = target ? target.left + target.width / 2 - rect.left - rect.width / 2 : 0;
            const dy = target ? target.top + target.height / 2 - rect.top - rect.height / 2 : 24;
            const opacity = Number(element.style.opacity || 1);
            const rest = { opacity, transform: 'translate(0,0) scale(1) rotateY(0)' };
            const pile = { opacity: 0, transform: reduced ? 'none' : `translate(${dx}px,${dy}px) scale(.18) rotateY(75deg)` };
            if (element.animate) scope.animations.push(element.animate(entering ? [pile, rest] : [rest, pile], {
                duration: reduced ? 120 : entering ? 580 : 520,
                delay: reduced ? 0 : index * 85,
                easing: 'cubic-bezier(.22,.7,.28,1)', fill: 'both',
            }));
        });
        return scope.play();
    } catch (error) { scope.finish('error'); return Promise.resolve({ reason: 'error' }); }
}

// Read actual zone changes: covers discard, mill and skill costs without guessing effect names.
// Field destruction and played spells already have their own controller cinematics.
export function graveyardTransfers(state, previous, html) {
    const next = state.players.map(player => ({
        player,
        hand: [...player.hand], deck: [...player.deck], graveyard: new Set(player.graveyard.map(card => card.instanceId)),
    }));
    if (!previous || typeof document === 'undefined') return next;
    next.forEach((zones, owner) => {
        const before = previous[owner];
        if (before?.player !== zones.player) return;
        const side = owner === 0 ? 'player' : 'opponent';
        for (const card of zones.player.graveyard) {
            if (before.graveyard.has(card.instanceId)) continue;
            const handIndex = before.hand.findIndex(item => item.instanceId === card.instanceId);
            const fromDeck = before.deck.some(item => item.instanceId === card.instanceId);
            if (handIndex < 0 && !fromDeck) continue;
            const source = fromDeck ? document.getElementById(`${side}-deck-pile`)
                : document.querySelectorAll(owner === 0 ? '.card.in-hand' : '.opponent-hand-card')[handIndex];
            // Opponent hands stay concealed, even when the card is discarded by a skill.
            const face = owner === 1 && handIndex >= 0 ? source?.innerHTML : html(card);
            if (source && face) playCardTransfer(card, face, source, document.getElementById(`${side}-graveyard-pile`), 'skill-graveyard').catch(console.error);
        }
    });
    return next;
}
