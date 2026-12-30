import { isSoundEnabled } from "./audio.js?v=1.0.0";

export const SUMMON_INTRO_MS = 7600;
const TAU = Math.PI * 2;
const clamp = x => Math.max(0, Math.min(1, x));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = x => { const t = clamp(x); return t * t * (3 - 2 * t); };
const random = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

function glow(ctx, x, y, radius, color, alpha = 1) {
    ctx.save();
    ctx.globalAlpha *= alpha;
    const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, color); g.addColorStop(.14, color); g.addColorStop(1, 'transparent');
    ctx.fillStyle = g; ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    ctx.restore();
}


const worlds = {
    fire: 'volcanic-forge', water: 'abyssal-temple', wind: 'spirit-forest',
    earth: 'desert-relic', light: 'aurora-palace', dark: 'gothic-castle',
};

export function createSummonAssets(makeCanvas, accent = '#65e8ff', high = false) {
    // Bake the fine engraving once. The dial and the projected floor share the card-back motif.
    const dial = makeCanvas(1200, 1200), c = dial.getContext('2d');
    c.translate(600, 600);
    c.strokeStyle = '#ffe0a0'; c.lineWidth = 1.5;
    for (const radius of [392, 399, 466, 520, 526, 552]) {
        c.beginPath(); c.arc(0, 0, radius, 0, TAU); c.stroke();
    }
    for (let i = 0; i < 144; i++) {
        c.rotate(TAU / 144);
        c.fillStyle = i % 6 ? '#cce6ff' : '#fff0bc';
        c.fillRect(-1, 528, 2, i % 6 ? 8 : 24);
        if (i % 12) continue;
        c.beginPath(); c.moveTo(0, 577); c.lineTo(32, 480); c.lineTo(0, 396);
        c.lineTo(-32, 480); c.closePath(); c.stroke();
        c.beginPath(); c.moveTo(-135, 504); c.lineTo(0, 440); c.lineTo(135, 504); c.stroke();
        c.save(); c.translate(0, 481); c.rotate(Math.PI / 4); c.fillRect(-9, -9, 18, 18); c.restore();
    }
    return { dial, accent, high, count: 10, cardBack: null, background: null, face: null };
}

function seal(ctx, assets, x, y, radius, angle, tilt, alpha) {
    ctx.save(); ctx.translate(x, y); ctx.scale(1, tilt); ctx.rotate(angle);
    ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha *= alpha;
    ctx.drawImage(assets.dial, -radius, -radius, radius * 2, radius * 2);
    ctx.restore();
}

function flare(ctx, x, y, size, color, strength) {
    if (strength <= 0) return;
    ctx.save(); ctx.translate(x, y); ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha *= strength;
    glow(ctx, 0, 0, size * .45, color, .8);
    ctx.scale(1, .036); glow(ctx, 0, 0, size, '#fff4ca');
    ctx.scale(.024, 8); glow(ctx, 0, 0, size, '#fff');
    ctx.restore();
}

function polygon(ctx, points, color) {
    ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
    ctx.closePath(); if (color) { ctx.fillStyle = color; ctx.fill(); }
}

function textureTriangle(ctx, image, src, dst) {
    const [a, b, c] = src, [p, q, r] = dst;
    const det = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y);
    if (Math.abs(det) < .001) return;
    const xx = ((q.x - p.x) * (c.y - a.y) - (r.x - p.x) * (b.y - a.y)) / det;
    const xy = ((r.x - p.x) * (b.x - a.x) - (q.x - p.x) * (c.x - a.x)) / det;
    const yx = ((q.y - p.y) * (c.y - a.y) - (r.y - p.y) * (b.y - a.y)) / det;
    const yy = ((r.y - p.y) * (b.x - a.x) - (q.y - p.y) * (c.x - a.x)) / det;
    // Overlap adjacent anti-aliased clips by one device pixel, keeping UVs unchanged.
    const cx = (p.x + q.x + r.x) / 3, cy = (p.y + q.y + r.y) / 3;
    const { a: sx, b: sy } = ctx.getTransform();
    const area2 = Math.abs((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
    const longest = Math.max(Math.hypot(q.x - p.x, q.y - p.y), Math.hypot(r.x - p.x, r.y - p.y), Math.hypot(q.x - r.x, q.y - r.y));
    const pad = Math.min(.32, 3 * longest / (Math.hypot(sx, sy) * Math.max(.001, area2)));
    ctx.save();
    polygon(ctx, dst.map(({ x, y }) => ({
        x: x + (x - cx) * pad, y: y + (y - cy) * pad,
    })));
    ctx.clip();
    ctx.transform(xx, yx, xy, yy, p.x - xx * a.x - xy * a.y, p.y - yx * a.x - yy * a.y);
    ctx.drawImage(image, 0, 0); ctx.restore();
}

// A rotating plane with perspective-correct subdivisions, including the thin gilded edge.
function card(ctx, assets, x, y, height, yaw, roll, front = false) {
    const image = front ? assets.face : assets.cardBack;
    const ratio = front && image ? image.naturalWidth / image.naturalHeight : .5625;
    const width = height * ratio;
    ctx.save(); ctx.translate(x, y); ctx.rotate(roll);
    const point = (u, v) => {
        const k = 1 / (1 + (u - .5) * Math.sin(yaw) * .38);
        return { x: (u - .5) * width * Math.abs(Math.cos(yaw)) * k, y: (v - .5) * height * k };
    };
    const corners = [point(0, 0), point(1, 0), point(1, 1), point(0, 1)];
    ctx.shadowColor = assets.accent; ctx.shadowBlur = height > 1500 ? 0 : Math.min(36, height * .06);
    ctx.strokeStyle = '#ffe6af'; ctx.lineWidth = Math.max(2, height * .009);
    polygon(ctx, corners, '#0b1631'); ctx.stroke(); ctx.shadowBlur = 0;
    if (image && Math.abs(Math.cos(yaw)) > .014) {
        ctx.save(); polygon(ctx, corners); ctx.clip();
        if (Math.abs(yaw) < .001) ctx.drawImage(image, -width / 2, -height / 2, width, height);
        else {
            const n = height > 400 ? 8 : 3, rows = height > 400 ? 3 : 2;
            for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) {
                const uv = [[i,j],[i+1,j],[i+1,j+1],[i,j+1]];
                const src = uv.map(([u,v]) => ({ x: u / n * image.naturalWidth, y: v / rows * image.naturalHeight }));
                const dst = uv.map(([u,v]) => point(u / n, v / rows));
                for (const b of [1, 2]) textureTriangle(ctx, image, [src[0],src[b],src[b+1]], [dst[0],dst[b],dst[b+1]]);
            }
        }
        ctx.restore();
    }
    ctx.restore();
}

// The sky tracks the camera slowly. Below the horizon, the floor accelerates with depth.
function world(ctx, assets, w, t, push) {
    const img = assets.background;
    if (!img) return;
    const horizon = .4, pan = Math.sin(t * .98) * .026;
    const crop = Math.min(.92, w / 1080 * img.height / img.width) * (1 - push * .11);
    const sx = (.5 + pan - crop / 2) * img.width;
    ctx.drawImage(img, sx, 0, crop * img.width, horizon * img.height, 0, 0, w, 432);
    for (let i = 0; i < 54; i++) {
        const d = i / 54, span = crop / (1 + d * push * .24);
        const y = v => (horizon + .6 * v / (1 + v * push * .24)) * img.height;
        ctx.drawImage(img, (.5 + pan * (1 + d) - span / 2) * img.width, y(d), span * img.width,
            y(d + 1 / 54) - y(d), 0, 432 + i * 12, w, 12.5);
    }
}

function stars(ctx, assets, t, w, rush, burst) {
    ctx.save(); ctx.translate(w / 2, 520); ctx.globalCompositeOperation = 'screen';
    const extent = Math.hypot(w / 2, 560);
    for (let i = 0; i < 260; i++) {
        const a = random(i + 30) * TAU + t * .035;
        const z = (random(i + 400) + t * .068 + smooth((t - 3.1) / 1.65) * 1.7) % 1;
        const r = extent * (.045 + z * z + burst * (.28 + random(i) * .88));
        const length = (2 + rush * 245 + burst * 46) * z * z;
        const dx = Math.cos(a), dy = Math.sin(a);
        ctx.globalAlpha = Math.min(1, z * 4, (1 - z) * 9) * (.5 + .5 * random(i));
        ctx.strokeStyle = i % 3 ? assets.accent : '#fff2cb'; ctx.lineWidth = 1 + z * z * 2;
        ctx.beginPath(); ctx.moveTo(r * dx, r * dy); ctx.lineTo((r + length) * dx, (r + length) * dy); ctx.stroke();
    }
    ctx.restore();
}

// Project two winding keyboards from a shared vanishing point. Keys advance one step per note.
function overture(ctx, assets, w, t, rush) {
    const beat = (t - .28) / .218;
    const turn = -.65 + t * .28 + rush * 1.27;
    const focus = w / 2;
    const color = assets.high ? '#ffe2a1' : assets.accent;
    ctx.save(); ctx.translate(focus, 520);
    ctx.globalAlpha = smooth((t - .44) / .87) * (1 - smooth((t - 4.09) / .37));
    const alpha = ctx.globalAlpha;
    if (!alpha) { ctx.restore(); return; }
    const speed = beat + rush * 24;
    for (const side of [-1, 1]) {
        const point = (z, v) => {
            const angle = turn + .046 * z + .48 * Math.sin(z * .105 + t);
            const k = 1 / (1 + z * .095);
            const r = k * (1220 + v * 366);
            return { x: side * Math.cos(angle) * r * Math.min(1.22, w / 1370),
                y: side * Math.sin(angle) * r + k * (370 - v * 136) };
        };
        for (let i = 72; i >= 0; i--) {
            const z = i - (speed % 1);
            const key = i + Math.floor(speed);
            const lit = Math.exp(-Math.abs(z - 10 - 3 * Math.cos(beat * TAU)) * .55);
            ctx.globalAlpha = alpha * (1 - smooth((z - 24) / 48));
            const quad = (a,b,c,d) => [point(a,c), point(a,d), point(b,d), point(b,c)];
            const p = quad(z, z + .94, -.5, .5);
            const g = ctx.createLinearGradient(p[0].x,p[0].y,p[1].x,p[1].y);
            g.addColorStop(0, '#fffadf'); g.addColorStop(.075, '#c3cfe8');
            g.addColorStop(.65, '#526194'); g.addColorStop(.96, '#131932'); g.addColorStop(1, color);
            polygon(ctx, p, g);
            if (key % 7 !== 2 && key % 7 !== 6) polygon(ctx, quad(z - .25, z + .24, -.06, .5), '#080c23');
            polygon(ctx, quad(z, z + 1.02, -.54, -.51), color);
            if (lit > .05) {
                ctx.globalAlpha *= lit;
                ctx.globalCompositeOperation = 'screen';
                polygon(ctx, p, color);
                glow(ctx, p[0].x, p[0].y, 124, assets.accent, .76);
                ctx.globalCompositeOperation = 'source-over';
            }
        }
    }
    ctx.restore();
}

// Prismatic splinters scatter from the seal; fragments pick up the actual artwork after the turn.
function splinters(ctx, assets, w, t, start, life) {
    const u = (t - start) / life;
    if (u <= 0 || u >= 1) return;
    const reach = 1 - (1 - u) ** 3;
    const count = assets.high ? 66 : 32;
    ctx.save(); ctx.translate(w / 2, 520);
    for (let i = 0; i < count; i++) {
        const a = random(i + 12) * TAU + u * .18;
        const r = (190 + random(i + 20) * 1150) * reach;
        const s = (9 + random(i + 41) ** 4 * 110) * (.7 + u);
        ctx.save(); ctx.translate(Math.cos(a) * r, Math.sin(a) * r + 145 * u * u);
        ctx.rotate(a + u * (random(i + 62) - .5) * 6);
        ctx.scale(1, Math.cos(i + u * 6));
        ctx.globalAlpha *= (1 - smooth((u - .38) / .62)) * .88;
        const color = assets.high && i % 3 ? ['#9aefff','#fff3aa','#ffa5da','#bebaff'][i % 4] : assets.accent;
        const g = ctx.createLinearGradient(-s,0,s,0);
        g.addColorStop(0, '#ffffff'); g.addColorStop(.1, color); g.addColorStop(.64, '#212658'); g.addColorStop(1, '#ffffff');
        ctx.beginPath(); ctx.moveTo(-s,0); ctx.lineTo(.48*s,-.33*s); ctx.lineTo(s,.18*s); ctx.lineTo(.12*s,.38*s); ctx.closePath();
        ctx.fillStyle = g; ctx.fill();
        if (start > 6 && assets.face?.complete && assets.face.naturalWidth && s > 48) {
            ctx.save(); ctx.clip(); ctx.globalAlpha *= .68;
            ctx.drawImage(assets.face,-s,-s,2*s,3.55*s); ctx.restore();
        }
        ctx.strokeStyle = '#fff7de'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.restore();
    }
    ctx.restore();
}

function orbit(ctx, assets, w, t) {
    const x = w / 2, open = smooth((t - .45) / 1.02), fan = smooth((t - 1.12) / 1.08);
    const rush = smooth((t - 3.02) / 1.56), radius = Math.min(w * .41, 755);
    const size = Math.min(w * .95, 610);
    seal(ctx, assets, x, 520, 680 - open * 225 + rush * 820, -t * .29, 1, .75);
    overture(ctx, assets, w, t, rush);
    // The five strands wrap around the same orbit as the drawn cards.
    ctx.save(); ctx.translate(x, 520); ctx.transform(1, 92 / radius, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'screen';
    for (let i = -2; i <= 2; i++) {
        ctx.strokeStyle = i ? assets.accent : '#ffe4a3'; ctx.lineWidth = i ? 2 : 4;
        ctx.globalAlpha = fan * (1 - rush) * (i ? .58 : .95);
        ctx.beginPath(); ctx.ellipse(0, 0, radius + i * 14, 294 + i * 14, 0, 0, TAU); ctx.stroke();
    }
    ctx.restore();
    const rotation = 1.8 * fan + (t - 2) * .66 + rush * 1.2;
    const planes = [];
    for (let i = 1; i < assets.count; i++) {
        const a = rotation + (i - 1) * TAU / (assets.count - 1);
        const spread = smooth((t - 1.05 - i * .046) / .78);
        const depth = Math.sin(a), k = 1 / (1 - depth * .21);
        const scale = spread * k * (1 + 4 * rush);
        planes.push({ z: depth, x: x + radius * Math.cos(a) * scale,
            y: 520 + (294 * depth + Math.cos(a) * 92) * scale,
            height: Math.min(282, w * .24) * k * (1 + rush * 3.5) * spread,
            yaw: Math.cos(a) * .75, roll: .25 * Math.cos(a) });
    }
    const sway = Math.sin((t - 1.8) * 2.3) * fan * (1 - rush);
    planes.push({ z: 0, x: x + radius * .19 * sway, y: 520 - 55 * sway - 635 * rush ** 3,
        height: mix(2560, size, open) * (1 - .22 * fan + .72 * rush),
        yaw: -.58 * (1 - open) + sway * .8 + rush * .9, roll: -.43 * (1 - open) + sway * .16 - .34 * rush });
    for (const p of planes.sort((a, b) => a.z - b.z)) {
        if (p.height > 2 && Math.abs(p.x - x) < x + p.height && Math.abs(p.y - 540) < 540 + p.height)
            card(ctx, assets, p.x, p.y, p.height, p.yaw, p.roll);
    }
    splinters(ctx, assets, w, t, 1.16, 1.22);
    flare(ctx, x, 520, 1130, assets.accent, Math.sin(Math.PI * smooth((t - .35) / .82)));
}
// The outer seal pulls inward, then separates into hinged facets on the downbeat.
function unseal(ctx, assets, w, t) {
    const pull = smooth((t - 5.6) / .92), release = smooth((t - 6.55) / .45);
    if (!assets.high || !pull || release === 1) return;
    ctx.save(); ctx.translate(w / 2, 520);
    ctx.rotate(.23 + pull * .58);
    const r = 1120 - pull * 746 + release * 770;
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = pull * (1 - release);
    const g = ctx.createLinearGradient(0, -r, 0, r);
    g.addColorStop(0,'#9ffaff'); g.addColorStop(.43,'#fff8cf'); g.addColorStop(1,'#ffa0c8');
    for (let i = 0; i < 12; i++) {
        ctx.rotate(TAU / 12);
        ctx.save(); ctx.translate(r, 0); ctx.rotate(release * 1.7);
        ctx.strokeStyle = g; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-34,0); ctx.lineTo(110,-118);
        ctx.lineTo(67,0); ctx.lineTo(110,118); ctx.closePath(); ctx.stroke();
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-28,0); ctx.lineTo(90,-90);
        ctx.lineTo(16,0); ctx.lineTo(90,90); ctx.fill();
        glow(ctx, 0, 0, 92, '#ffb74b', .54);
        ctx.restore();
    }
    ctx.restore();
}

// A diagonal aperture exposes a detail of the reward before pulling back to the full portrait.
function cutIn(ctx, assets, w, t) {
    const img = assets.face;
    if (!img?.complete || !img.naturalWidth || t < 6.82 || t >= 7.6) return;
    const progress = clamp((t - 6.82) / .78);
    const open = smooth(progress / .21), exit = smooth((progress - .46) / .54);
    const band = (open - exit) * 690;
    const scale = Math.max(w / img.naturalWidth, 1080 / img.naturalHeight) * (1.16 - progress * .16);
    const iw = img.naturalWidth * scale, ih = img.naturalHeight * scale;
    const left = (w - iw) * (.3 + .5 * progress), top = (1080 - ih) * .136;
    ctx.save(); ctx.globalAlpha = 1 - exit;
    ctx.beginPath(); ctx.moveTo(0, 660 - band); ctx.lineTo(w, 420 - band);
    ctx.lineTo(w, 420 + band); ctx.lineTo(0, 660 + band); ctx.closePath();
    ctx.strokeStyle = '#fff1c5'; ctx.lineWidth = 9; ctx.stroke(); ctx.clip();
    ctx.drawImage(img, left, top, iw, ih);
    const shade = ctx.createLinearGradient(0,0,w,0);
    shade.addColorStop(0, '#060b26af'); shade.addColorStop(.48, 'transparent'); shade.addColorStop(1,'#05092088');
    ctx.fillStyle = shade; ctx.fillRect(0,0,w,1080);
    splinters(ctx, assets, w, t, 6.82, .78);
    ctx.restore();
}

function arrival(ctx, assets, w, t, mobile) {
    const age = t - 5.26, fall = clamp((t - 4.36) / .9);
    const hit = Math.max(age, 0), kick = Math.sin(hit * 36) * Math.exp(-hit * 9);
    const charge = smooth((t - 5.55) / 1.06), flip = smooth((t - 6.35) / .94);
    const align = smooth((t - 6.62) / .98);
    const x = mix(w / 2, w * (mobile ? .5 : .635), align);
    const h = Math.min(623, w * 1.05) + charge * 105;
    const foot = 854 + kick * 21;
    const y = mix(foot - h / 2 - 937 * (1 - fall * fall), mobile ? 405 : 540, align);
    const ready = assets.face?.complete && assets.face.naturalWidth > 0 && assets.face.naturalHeight > 0;
    const front = ready && flip >= .5;
    const ratio = ready ? assets.face.naturalWidth / assets.face.naturalHeight : .5625;
    const target = Math.min(mobile ? 702 : 972, w * (mobile ? .92 : .55) / ratio);
    const height = mix(h, target, align);
    const gold = assets.high ? '#ffda85' : assets.accent;
    ctx.save(); ctx.globalAlpha *= 1 - align;
    ctx.save(); ctx.translate(x, foot); ctx.scale(1, .22);
    glow(ctx, 0, 0, 530, assets.accent, .24 + .5 * fall);
    glow(ctx, 0, 0, 300, '#050515', fall * .88); ctx.restore();
    seal(ctx, assets, x, foot, 484 + 100 * charge, t * .5, .26, .87);
    if (age >= 0) {
        const wave = 1 - (1 - clamp(age / .96)) ** 3;
        seal(ctx, assets, x, foot, 230 + wave * 1180, -t, .26, 1 - clamp(age / .96));
        flare(ctx, x, foot, 1470, gold, Math.exp(-hit * 5));
        for (let i = 0; i < 86; i++) {
            const dx = (random(i + 30) - .5) * 2280;
            const dy = hit * (260 + random(i + 34) * 1060 - 1120 * hit);
            if (dy < 0) continue;
            ctx.fillStyle = i % 2 ? gold : '#fff1c1';
            ctx.fillRect(x + dx * hit, foot - dy, 3, 4 + random(i) * 11);
        }
    }
    ctx.restore();
    seal(ctx, assets, x, y, height * .9, -t * .32 - flip, 1, charge * .85);
    if (assets.high) seal(ctx, assets, x, y, height * 1.18, t * .37 + flip, 1, charge * .54);
    if (age < 0) {
        ctx.save(); ctx.translate(x, y);
        const trail = ctx.createLinearGradient(0, -820, 0, 0);
        trail.addColorStop(0, 'transparent'); trail.addColorStop(1, assets.accent);
        ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = trail;
        for (let i = -7; i <= 7; i++) {
            ctx.globalAlpha = .8 * smooth(-age / .19) * smooth((t - 4.36) / .22);
            ctx.fillRect(i * h * .032, -820, i % 3 ? 2 : 9, 820);
        }
        ctx.restore();
    }
    const yaw = (1 - fall) * 1.28 + (front ? flip - 1 : ready ? flip : 0) * Math.PI;
    unseal(ctx, assets, w, t);
    card(ctx, assets, x, y, height, yaw, (1 - fall) * -.7 + kick * .025, front);
    cutIn(ctx, assets, w, t);
    flare(ctx, x, y, 1600, gold, Math.sin(flip * Math.PI) ** 8);
}

export function drawSummonFrame(ctx, width, height, milliseconds, assets, mobile = width < height) {
    const t = clamp(milliseconds / SUMMON_INTRO_MS) * SUMMON_INTRO_MS / 1000;
    const w = width * 1080 / height, opening = smooth((t - .1) / 1.1);
    const dive = smooth((t - 3.18) / 1.38), cut = smooth((t - 4.12) / .47);
    const rush = Math.sin(dive * Math.PI), charge = smooth((t - 5.55) / 1.3);
    ctx.save(); ctx.scale(height / 1080, height / 1080);
    ctx.fillStyle = '#040815'; ctx.fillRect(0, 0, w, 1080);
    if (assets.sky && cut < 1) {
        const sky = assets.sky;
        const d = sky.height * (.36 - .095 * dive);
        const span = Math.min(sky.width, d * w / 1080);
        ctx.globalAlpha = .82 * opening * (1 - cut);
        ctx.drawImage(sky, (sky.width - span) * (.44 + .12 * Math.sin(t * .65)), 0, span, d, 0, 0, w, 1080);
    }
    ctx.globalAlpha = .94 * cut;
    world(ctx, assets, w, t, .25 * opening + .4 * dive + .35 * charge);
    ctx.globalAlpha = 1;
    glow(ctx, w / 2, 520, 830, assets.accent, .23 + rush * .53);
    const shade = ctx.createRadialGradient(w / 2, 510, 190, w / 2, 510, Math.max(w * .61, 750));
    shade.addColorStop(0, 'transparent'); shade.addColorStop(1, '#020313ec');
    ctx.fillStyle = shade; ctx.fillRect(0, 0, w, 1080);
    stars(ctx, assets, t, w, rush, Math.sin(Math.PI * smooth((t - 6.7) / .9)));
    if (t < 4.59) {
        ctx.globalAlpha = 1 - cut; orbit(ctx, assets, w, t); ctx.globalAlpha = 1;
    }
    if (t >= 4.36) {
        ctx.globalAlpha = smooth((t - 4.36) / .22);
        arrival(ctx, assets, w, t, mobile);
        ctx.globalAlpha = 1;
    }
    flare(ctx, w / 2, 520, 1760, assets.accent, Math.sin(Math.PI * cut));
    ctx.fillStyle = '#020512'; ctx.globalAlpha = 1 - smooth((t - .08) / .83) * (.15 + .85 * opening);
    ctx.fillRect(0, 0, w, 1080);
    ctx.restore();
}

export function createSummonScene(canvas, accent, high, attribute, count, face) {
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return null;
    const assets = createSummonAssets((w, h) => {
        const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
    }, accent, high);
    assets.count = count;
    assets.face = face;
    const image = new Image(), background = new Image(), sky = new Image();
    const music = isSoundEnabled() && typeof Audio === 'function'
        ? new Audio(new URL('../assets/audio/world-echo.mp3', import.meta.url).href) : null;
    if (music) {
        music.volume = .58;
        music.play().catch(() => {});
    }
    let time = 0, disposed = false;
    const render = milliseconds => {
        if (disposed) return;
        time = milliseconds;
        if (music && !music.paused && !music.seeking && Math.abs(music.currentTime - time / 1000) > .18) {
            music.currentTime = time / 1000;
        }
        const rect = canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const ratio = Math.min(window.devicePixelRatio || 1, 1536 / Math.max(rect.width, rect.height));
        const width = Math.round(rect.width * ratio), height = Math.round(rect.height * ratio);
        if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
        drawSummonFrame(ctx, width, height, time, assets, window.innerWidth < 760 && window.innerHeight > 510);
    };
    sky.onload = () => { assets.sky = sky; render(time); };
    sky.src = new URL('../assets/duel-scenes/celestial-ruins.webp', import.meta.url).href;
    image.onload = () => { assets.cardBack = image; render(time); };
    image.src = new URL('../assets/cardbacks/sekai-card-back.webp', import.meta.url).href;
    background.onload = () => { assets.background = background; render(time); };
    const worldName = worlds[attribute] || 'celestial-ruins';
    background.src = new URL('../assets/duel-scenes/' + worldName + '.webp', import.meta.url).href;
    render(0);
    return { render, dispose() { disposed = true; music?.pause(); sky.onload = image.onload = background.onload = null; } };
}
