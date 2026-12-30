import { createMotionScope, getDuelMotion } from './duel-motion.js';

// Capture both endpoints before rendering can replace the actual card slots.
export function playCardTransfer(card, html, source, destination, kind = 'play', options = {}) {
    if (typeof document === 'undefined' || !source || !destination) return Promise.resolve();
    const from = source.getBoundingClientRect?.() || source;
    const to = destination.getBoundingClientRect?.() || destination;
    if (![from.left, from.top, from.width, from.height, to.left, to.top, to.width, to.height].every(Number.isFinite)
        || from.width <= 0 || to.width <= 0) return Promise.resolve();
    const motion = getDuelMotion();
    const layer = document.createElement('div');
    layer.dataset.duelMotion = kind;
    layer.setAttribute('aria-hidden', 'true');
    layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:350;contain:strict';
    const compact = window.matchMedia?.('(max-width: 720px)').matches;
    const width = compact && kind !== 'destroy' ? 96 : 142;
    const height = width * 1.42;
    const start = { x: from.left + from.width / 2, y: from.top + from.height / 2 };
    const end = { x: to.left + to.width / 2, y: to.top + to.height / 2 };
    layer.dataset.motionRoute = `${start.x},${start.y}->${end.x},${end.y}`;
    const ghost = document.createElement('div');
    ghost.className = 'duel-transfer-card';
    ghost.style.cssText = `position:absolute;left:${start.x-width/2}px;top:${start.y-height/2}px;width:${width}px;height:${height}px;transform-origin:center;`;
    ghost.innerHTML = html;
    layer.appendChild(ghost); document.body.appendChild(layer);
    const scope = createMotionScope(layer);
    try {
        const dx = end.x - start.x, dy = end.y - start.y;
        const endScale = Math.min(1, to.width / width);
        const center = { x: innerWidth / 2, y: innerHeight * (kind === 'draw' ? .35 : .4) };
        const cx = center.x - start.x, cy = center.y - start.y;
        if (!motion.reduced && kind === 'destroy') {
            // Use the retained glass-fracture artwork instead of sending an intact card to the graveyard.
            const scale = Math.min(1.8, innerHeight * .65 / height, innerWidth * .7 / width);
            const pose = `translate(${cx}px,${cy}px) scale(${scale})`;
            scope.animations.push(ghost.animate([
                { transform: 'scale(1)', opacity: 1 },
                { transform: pose, opacity: 1, offset: .45 },
                { transform: `${pose} rotate(-2deg)`, offset: .58 },
                { transform: `${pose} rotate(2deg)`, offset: .72 },
                { transform: pose, opacity: 1, offset: .99 },
                { transform: pose, opacity: 0 },
            ], { duration: 700, fill: 'both', easing: 'ease-out' }));
            const cracks = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            cracks.setAttribute('class', 'destroy-fracture-map');
            cracks.setAttribute('viewBox', '0 0 100 100');
            const points = [[0, 0], [48, 0], [100, 0], [100, 42], [100, 100], [55, 100], [0, 100], [0, 52]];
            for (let i = 0; i < points.length; i++) {
                const [x, y] = points[i];
                const [nx, ny] = points[(i + 1) % points.length];
                const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
                path.setAttribute('d', `M48 46 L${x} ${y}`);
                path.style.animation = 'none';
                cracks.appendChild(path);
                scope.animations.push(path.animate([{ strokeDashoffset: 240 }, { strokeDashoffset: 0 }], { duration: 240, delay: 350, fill: 'both' }));
                const shard = document.createElement('div');
                shard.className = 'destroy-glass-shard';
                shard.style.cssText = `${ghost.style.cssText}clip-path:polygon(48% 46%,${x}% ${y}%,${nx}% ${ny}%);`;
                shard.innerHTML = html;
                layer.appendChild(shard);
                const angle = (i / points.length) * Math.PI * 2 - Math.PI * .75;
                const distance = 140 + Math.random() * 120;
                scope.animations.push(shard.animate([
                    { transform: pose, opacity: 1 },
                    { opacity: .9, offset: .65 },
                    { transform: `translate(${cx + Math.cos(angle) * distance}px,${cy + Math.sin(angle) * distance}px) rotate(${(Math.random() - .5) * 240}deg) scale(.42)`, opacity: 0 },
                ], { duration: 800, delay: 700, fill: 'forwards', easing: 'ease-out' }));
                shard.style.opacity = '0';
            }
            ghost.appendChild(cracks);
            return scope.play();
        }
        if (!motion.reduced && (kind === 'draw' || kind === 'play' || kind === 'graveyard')) {
            // Restored from c30d7c81 (2026-07-22), effects.js draw / play-to-zone.
            // Keep the original poses, filters and easing inside the cancellable motion scope.
            const draw = kind !== 'play';
            const duration = draw ? 3700 : 1100;
            const lift = draw ? 400 : 200;
            const reveal = draw ? 1000 : 500;
            const retreat = draw ? 2000 : 500;
            const land = draw ? 3200 : 800;
            const fade = draw ? 3550 : 1050;
            const rotation = options.targetRotation ?? (options.isCardBack ? 360 : 12);
            const finalScale = options.endScale ?? (draw ? 1 : endScale);
            const closeScale = Math.min(draw ? 3.2 : 2.8, innerHeight * .8 / height, innerWidth * .85 / width);
            const cameraY = innerHeight * (kind === 'draw' ? .35 : kind === 'play' ? .38 : .4) - start.y;
            const pose = (x, y, scale, tilt = 0) =>
                `translate3d(${x}px,${y}px,0) rotate(${tilt}deg) scale(${scale})`;
            const frames = [
                { transform: pose(0, 0, draw ? 1 : Math.min(1, from.width / width)), opacity: 0, filter: 'brightness(1) blur(0px)', offset: 0, easing: 'cubic-bezier(.4,0,.2,1)' },
                { transform: pose(0, draw ? -40 : -30, draw ? .7 : 1.1, draw ? -8 : rotation * .05), opacity: 1, filter: draw ? 'brightness(1.5) blur(2px)' : 'brightness(2) blur(1px)', offset: lift / duration, easing: 'cubic-bezier(.1,.9,.2,1)' },
                { transform: pose(cx, cameraY, closeScale, draw ? 3 : rotation * .4), opacity: 1, filter: draw ? 'brightness(1.6) blur(0px)' : 'brightness(2.5) blur(0px)', offset: reveal / duration, easing: 'cubic-bezier(.25,.8,.25,1)' },
                ...(draw ? [{ transform: pose(cx, cameraY, closeScale, 3), opacity: 1, filter: 'brightness(1.6) blur(0px)', offset: retreat / duration, easing: 'cubic-bezier(.25,.8,.25,1)' }] : []),
                { transform: pose(dx, dy, draw ? 1 : finalScale + .1, draw ? -2 : rotation * .85), opacity: 1, filter: draw ? 'brightness(1.1) blur(0px)' : 'brightness(1.3) blur(0px)', offset: land / duration, easing: 'cubic-bezier(.4,0,.2,1)' },
                { transform: pose(dx, dy + (draw ? 30 : 0), draw ? .95 : finalScale, draw ? 0 : rotation), opacity: 0, filter: 'brightness(1) blur(0px)', offset: fade / duration },
                { transform: pose(dx, dy + (draw ? 30 : 0), draw ? .95 : finalScale, draw ? 0 : rotation), opacity: 0, offset: 1 },
            ];
            ghost.style.filter = 'drop-shadow(0 18px 24px rgba(0,0,0,.55))';
            scope.animations.push(ghost.animate(frames, { duration, fill: 'both', easing: 'linear' }));
            const accent = card?.type === 'trap' ? '#ed83bd' : card?.type === 'spell' ? '#68dfc6' : '#55d8e5';
            if (motion.quality !== 'low') {
                const trail = document.createElement('div');
                trail.className = 'draw-light-trail';
                trail.style.cssText = `position:absolute;left:${start.x-width/2}px;top:${start.y-height/2}px;width:${width}px;height:${height}px;border-radius:10px;box-shadow:0 0 30px ${accent},0 0 60px ${accent}66;pointer-events:none;`;
                layer.insertBefore(trail, ghost);
                scope.animations.push(trail.animate([
                    { transform: pose(0, 0, 1), opacity: 0, offset: 0 },
                    { transform: pose(0, 0, 1), opacity: 0, offset: lift / duration, easing: 'cubic-bezier(.1,.9,.2,1)' },
                    { transform: pose(cx, cameraY, draw ? 3 : 2.5), opacity: draw ? .6 : .7, filter: 'blur(4px)', offset: reveal / duration },
                    ...(draw ? [{ transform: pose(cx, cameraY, 3), opacity: .6, filter: 'blur(4px)', offset: retreat / duration, easing: 'cubic-bezier(.25,.8,.25,1)' }] : []),
                    { transform: pose(dx, dy, draw ? 1 : finalScale + .1), opacity: draw ? .3 : .2, filter: 'blur(2px)', offset: land / duration },
                    { transform: pose(dx, dy, finalScale), opacity: 0, offset: fade / duration },
                    { opacity: 0, offset: 1 },
                ], { duration, fill: 'both' }));
                // Shake the presentation layer; never replace the battlefield's layout transform.
                scope.animations.push(layer.animate([
                    { transform: 'translateY(0)' }, { transform: `translateY(${draw ? 2 : -2}px)` },
                    { transform: `translateY(${draw ? -1 : 1}px)` }, { transform: 'translateY(0)' },
                ], { duration: 350, delay: lift, fill: 'none' }));
                const flash = document.createElement('div');
                flash.style.cssText = `position:absolute;inset:0;background:${accent};opacity:0;`;
                layer.insertBefore(flash, ghost);
                scope.animations.push(flash.animate([{ opacity: .08 }, { opacity: 0 }], { duration: 400, delay: land, fill: 'none' }));
            }
            const landing = document.createElement('div');
            landing.style.cssText = `position:absolute;left:${end.x-to.width/2}px;top:${end.y-Math.min(to.height,height)/2}px;width:${to.width}px;height:${Math.min(to.height,height)}px;border:2px solid ${accent};border-radius:8px;box-sizing:border-box;box-shadow:0 0 16px ${accent}66;`;
            layer.insertBefore(landing, ghost);
            scope.animations.push(landing.animate([
                { transform: 'scale(.85)', opacity: 0 }, { transform: 'scale(1)', opacity: .8, offset: .2 },
                { transform: 'scale(1.45)', opacity: 0 },
            ], { duration: 300, delay: land, fill: 'both', easing: 'ease-out' }));
            return scope.play();
        }
        const frames = motion.reduced
            ? [{ transform: `translate(${dx}px,${dy}px) scale(${endScale})`, opacity: .8 }, { transform: `translate(${dx}px,${dy}px) scale(${endScale})`, opacity: 0 }]
            : [{ transform: 'translate(0,0) scale(.95)', opacity: 0 },
                { transform: `translate(${cx}px,${cy}px) scale(1)`, opacity: 1, offset: compact ? .28 : .22 },
                { transform: `translate(${cx}px,${cy}px) scale(1.04)`, opacity: 1, offset: compact ? .46 : .58 },
                { transform: `translate(${dx}px,${dy}px) scale(${endScale})`, opacity: 1, offset: .9 },
                { transform: `translate(${dx}px,${dy}px) scale(${endScale})`, opacity: 0 }];
        const duration = motion.reduced ? 180 : kind === 'draw' ? (compact ? 700 : 1050) : (compact ? 760 : 1250);
        scope.animations.push(ghost.animate(frames, { duration, fill: 'both', easing: 'cubic-bezier(.2,.65,.3,1)' }));
        return scope.play();
    } catch (error) { scope.finish('error'); return Promise.reject(error); }
}
