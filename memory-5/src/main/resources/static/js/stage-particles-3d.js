// SekaiMusic · Ondel / Ansae 启发 WebGL2 3D 高密度生物发光粒子雕塑引擎
// 适用于 26(织梭经纬), 28(暮山电报), 29(双生花), 36(海窗听雨), 37(雨后虹光), 40(描金折扇), 46(红帆远渡), 50(丝绒谢幕)
// 24,000–28,000 硬件光栅化 3D 软光粒子 + 体积雾/影棚背景着色器，原生 60–240 FPS 丝滑运行。
(() => {
    'use strict';

    const { sin, cos, PI, sqrt, max, min, abs, pow, exp } = Math;
    const TAU = PI * 2;

    function mat4Perspective(fovy, aspect, near, far) {
        const f = 1 / Math.tan(fovy * 0.5), nf = 1 / (near - far);
        return new Float32Array([
            f / aspect, 0, 0, 0,
            0, f, 0, 0,
            0, 0, (far + near) * nf, -1,
            0, 0, 2 * far * near * nf, 0
        ]);
    }
    function mat4LookAt(eye, target, up) {
        let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
        let zl = 1 / (Math.hypot(zx, zy, zz) || 1); zx *= zl; zy *= zl; zz *= zl;
        let xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
        let xl = 1 / (Math.hypot(xx, xy, xz) || 1); xx *= xl; xy *= xl; xz *= xl;
        let yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
        return new Float32Array([
            xx, yx, zx, 0,
            xy, yy, zy, 0,
            xz, yz, zz, 0,
            -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
            -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
            -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
            1
        ]);
    }
    function mat4Mul(a, b) {
        const o = new Float32Array(16);
        for (let i = 0; i < 4; i++) {
            for (let j = 0; j < 4; j++) {
                o[j * 4 + i] = a[i] * b[j * 4] + a[4 + i] * b[j * 4 + 1] + a[8 + i] * b[j * 4 + 2] + a[12 + i] * b[j * 4 + 3];
            }
        }
        return o;
    }

    // Seeded deterministic PRNG for crisp reproducible sculptures
    function mulberry32(seed) {
        let a = seed >>> 0;
        return () => {
            a |= 0; a = (a + 0x6D2B79F5) | 0;
            let t = Math.imul(a ^ (a >>> 15), 1 | a);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    const PRESETS = {
        'derived-petal': {
            kind: 0, // Ondel-style Bioluminescent Crystal Lotus & Twin Blossom
            bgA: [0.06, 0.03, 0.08], bgB: [0.22, 0.10, 0.24], bgGlow: [0.95, 0.45, 0.68],
            colA: [0.98, 0.72, 0.86], colB: [0.76, 0.88, 1.0], colRim: [1.0, 0.96, 0.98],
            camDist: 4.9, camY: 0.95, fov: 42, count: 26000, additive: true
        },
        'derived-loom': {
            kind: 1, // 3D Silk Loom Warp/Weft Wave Sculpture
            bgA: [0.03, 0.09, 0.09], bgB: [0.09, 0.22, 0.20], bgGlow: [0.92, 0.68, 0.36],
            colA: [0.26, 0.86, 0.76], colB: [0.98, 0.72, 0.40], colRim: [1.0, 0.95, 0.82],
            camDist: 4.7, camY: 0.55, fov: 44, count: 25000, additive: true
        },
        'derived-telegram': {
            kind: 2, // 3D Topographic Alpine Ridge + Glowing Morse Telegraph Wires
            bgA: [0.03, 0.06, 0.09], bgB: [0.09, 0.18, 0.24], bgGlow: [0.32, 0.92, 0.74],
            colA: [0.22, 0.68, 0.82], colB: [0.38, 1.0, 0.76], colRim: [0.92, 1.0, 0.96],
            camDist: 5.1, camY: 0.85, fov: 44, count: 26000, additive: true
        },
        'derived-rain': {
            kind: 3, // 3D Sea-Window Rain Curtain, Luminous Glass Bokeh & Flowering Branch
            bgA: [0.02, 0.07, 0.12], bgB: [0.08, 0.20, 0.30], bgGlow: [0.55, 0.84, 1.0],
            colA: [0.45, 0.82, 1.0], colB: [1.0, 0.84, 0.90], colRim: [0.95, 0.98, 1.0],
            camDist: 4.8, camY: 0.15, fov: 44, count: 25000, additive: true
        },
        'derived-prism': {
            kind: 4, // 3D Optical Prism Spectrum, True Rainbow Arc & Wet-Mirror Lake
            bgA: [0.04, 0.05, 0.12], bgB: [0.14, 0.16, 0.32], bgGlow: [0.76, 0.62, 1.0],
            colA: [0.45, 0.92, 1.0], colB: [1.0, 0.56, 0.82], colRim: [1.0, 0.98, 0.90],
            camDist: 5.0, camY: 0.45, fov: 44, count: 26000, additive: true
        },
        'derived-fans': {
            kind: 5, // 3D Gilded Crimson Folding Fan Sculpture & Gold-Leaf Sparks
            bgA: [0.12, 0.04, 0.06], bgB: [0.28, 0.10, 0.13], bgGlow: [0.98, 0.72, 0.32],
            colA: [0.92, 0.28, 0.26], colB: [1.0, 0.78, 0.36], colRim: [1.0, 0.94, 0.78],
            camDist: 4.6, camY: 0.25, fov: 42, count: 25000, additive: true
        },
        'derived-brush': {
            kind: 6, // 3D Sumi-e Ink Sea Waves, Misty Mountains & Billowing Crimson Sail
            bgA: [0.09, 0.12, 0.14], bgB: [0.24, 0.30, 0.32], bgGlow: [0.92, 0.30, 0.20],
            colA: [0.58, 0.72, 0.76], colB: [0.96, 0.20, 0.14], colRim: [1.0, 0.56, 0.42],
            camDist: 5.0, camY: 0.50, fov: 43, count: 26000, additive: true
        },
        'derived-confetti': {
            kind: 7, // 3D Grand Theater Velvet Curtains + Champagne Gold Confetti Vortex
            bgA: [0.14, 0.03, 0.09], bgB: [0.34, 0.08, 0.20], bgGlow: [1.0, 0.78, 0.32],
            colA: [0.96, 0.26, 0.44], colB: [1.0, 0.82, 0.34], colRim: [1.0, 0.96, 0.82],
            camDist: 4.9, camY: 0.10, fov: 45, count: 26000, additive: true
        }
    };

    // Build 8 floats per particle: [x, y, z, colorMix(0..1), rimFactor(0..1), size(0.5..2.8), phase(0..TAU), group(0..2)]
    function buildParticleSculpture(kind, count) {
        const data = new Float32Array(count * 8);
        const rng = mulberry32(1337 + kind * 7919);
        let ptr = 0;
        const push = (x, y, z, cMix, rim, sz, ph, grp) => {
            if (ptr >= count * 8) return;
            data[ptr++] = x; data[ptr++] = y; data[ptr++] = z;
            data[ptr++] = cMix; data[ptr++] = rim; data[ptr++] = sz;
            data[ptr++] = ph; data[ptr++] = grp;
        };

        if (kind === 0) {
            // 29 · 双生花: Multi-tier 3D Crystal Lotus / Twin Blossom + drifting pollen tendrils (Ondel aesthetic)
            const tiers = [
                { n: 7,  rMax: 0.95, lift: 0.92, cup: 0.65, yOff: 0.10, count: Math.floor(count * 0.24) },
                { n: 10, rMax: 1.52, lift: 0.52, cup: 0.48, yOff: -0.02, count: Math.floor(count * 0.32) },
                { n: 14, rMax: 2.05, lift: 0.15, cup: 0.30, yOff: -0.18, count: Math.floor(count * 0.28) }
            ];
            for (let t = 0; t < tiers.length; t++) {
                const tr = tiers[t];
                for (let k = 0; k < tr.count; k++) {
                    const pIdx = Math.floor(rng() * tr.n);
                    const baseAng = (pIdx / tr.n) * TAU + t * 0.32;
                    const u = pow(rng(), 0.72); // radial along petal 0..1
                    const v = (rng() - 0.5) * 2.0; // across petal width -1..1
                    // Teardrop petal silhouette width
                    const widthProfile = sin(u * PI) * (0.28 + 0.12 * (1 - t * 0.18));
                    const edgeFactor = abs(v); // 1 near petal rim -> Ondel bright edge glow!
                    // Bias more particles near petal edges & veins for crisp translucent sculpture
                    const vv = (rng() < 0.35 ? (v >= 0 ? 1 : -1) * (0.82 + 0.18 * rng()) : v);
                    const ang = baseAng + vv * widthProfile;
                    const r = u * tr.rMax * (1.0 - 0.16 * edgeFactor * edgeFactor);
                    const curl = pow(u, 1.8) * tr.lift - pow(u, 3.2) * 0.28 + (1.0 - vv * vv) * tr.cup * 0.24 * sin(u * PI);
                    const y = tr.yOff + curl;
                    const x = cos(ang) * r;
                    const z = sin(ang) * r;
                    const rim = max(edgeFactor * 0.85, pow(u, 2.2));
                    const sz = 0.75 + rim * 1.15 + rng() * 0.45;
                    push(x, y, z, t * 0.35 + u * 0.3, rim, sz, baseAng + u * 2.5, 0);
                }
            }
            // Glowing golden stamen core + floating pollen trail
            while (ptr < count * 8) {
                if (rng() < 0.45) {
                    const a = rng() * TAU, rad = pow(rng(), 0.6) * 0.42;
                    const y = 0.12 + pow(1.0 - rad / 0.42, 0.7) * 0.48 + (rng() - 0.5) * 0.08;
                    push(cos(a) * rad, y, sin(a) * rad, 0.95, 0.95, 1.3 + rng() * 0.9, a * 2.0, 1);
                } else {
                    const a = rng() * TAU, rad = 0.8 + rng() * 2.6;
                    const y = -1.4 + rng() * 3.0;
                    push(cos(a) * rad, y, sin(a) * rad, rng(), 0.65, 0.7 + rng() * 1.2, a + y, 2);
                }
            }
        } else if (kind === 1) {
            // 26 · 织梭经纬: 3D Interwoven Silk Loom Surface + Golden Shuttle Streams
            const warpN = Math.floor(count * 0.44);
            const weftN = Math.floor(count * 0.44);
            for (let k = 0; k < warpN; k++) {
                const strand = Math.floor(rng() * 44);
                const u = rng() * 2 - 1; // -1..1
                const v = (strand / 43) * 2 - 1;
                const x = u * 2.85;
                const z = v * 2.1;
                const y = 0.42 * sin(u * 2.8 + v * 1.7) + 0.16 * cos(v * 4.5 - u * 1.2);
                const rim = abs(sin(strand * 0.7)) * 0.6 + 0.35;
                push(x, y, z, 0.15 + 0.25 * (v * 0.5 + 0.5), rim, 0.85 + rng() * 0.7, u * 3.0 + v * 2.0, 0);
            }
            for (let k = 0; k < weftN; k++) {
                const strand = Math.floor(rng() * 40);
                const u = (strand / 39) * 2 - 1;
                const v = rng() * 2 - 1;
                const x = u * 2.85;
                const z = v * 2.1;
                const y = 0.42 * sin(u * 2.8 + v * 1.7) + 0.16 * cos(v * 4.5 - u * 1.2) + 0.04 * sin(v * 22.0);
                const rim = 0.55 + 0.45 * abs(cos(u * 3.1));
                push(x, y, z, 0.78 + 0.22 * rng(), rim, 0.85 + rng() * 0.75, v * 3.4 - u * 1.8, 1);
            }
            while (ptr < count * 8) {
                const u = rng() * 2 - 1;
                push(u * 3.2, (rng() - 0.5) * 2.2, (rng() - 0.5) * 2.6, 0.9, 0.9, 1.2 + rng() * 1.1, u * 5.0, 2);
            }
        } else if (kind === 2) {
            // 28 · 暮山电报: 3D Topographic Mountain Ridges + Catenary Glowing Telegraph Wires
            const ridgeN = Math.floor(count * 0.72);
            for (let k = 0; k < ridgeN; k++) {
                const x = (rng() * 2 - 1) * 3.6;
                const z = (rng() * 2 - 1) * 2.6;
                // Multi-ridge alpine topography
                const h1 = exp(-pow(z + 0.55 + 0.35 * sin(x * 0.9), 2) * 1.6) * (1.25 + 0.38 * sin(x * 1.9 + 0.6));
                const h2 = exp(-pow(z - 0.85 - 0.25 * cos(x * 1.1), 2) * 1.9) * (0.95 + 0.32 * cos(x * 2.4));
                const ridgeLine = Math.abs(sin((h1 + h2) * 14.0)) > 0.86 ? 1.0 : 0.35;
                const y = -0.95 + h1 + h2 + 0.08 * sin(x * 5.0) * cos(z * 4.0);
                push(x, y, z, 0.15 + (h1 + h2) * 0.35, ridgeLine, 0.75 + ridgeLine * 0.7, x * 1.4 + z, 0);
            }
            // 5 sweeping catenary telegraph wires carrying Morse light pulses
            const wireN = Math.floor(count * 0.20);
            for (let k = 0; k < wireN; k++) {
                const w = Math.floor(rng() * 5);
                const u = rng() * 2 - 1;
                const x = u * 3.8;
                const sag = 0.55 * (1.0 - u * u) + 0.18 * sin(u * PI * 2.0);
                const y = 0.72 + (w - 2) * 0.16 - sag * 0.52;
                const z = 0.55 + (w - 2) * 0.22;
                push(x, y, z, 0.92, 0.95, 1.05 + rng() * 0.6, u * 6.0 + w, 1);
            }
            // Distant stars / signal sparks
            while (ptr < count * 8) {
                push((rng() * 2 - 1) * 4.2, 0.4 + rng() * 2.2, -1.5 - rng() * 2.0, 0.8, 0.85, 0.9 + rng() * 1.1, rng() * TAU, 2);
            }
        } else if (kind === 3) {
            // 36 · 海窗听雨: 3D Slanted Rain Curtains + Flowering Branch Silhouette + Glass Bokeh
            const rainN = Math.floor(count * 0.52);
            for (let k = 0; k < rainN; k++) {
                const x = (rng() * 2 - 1) * 3.6;
                const y = (rng() * 2 - 1) * 2.4;
                const z = (rng() * 2 - 1) * 2.4;
                push(x, y, z, 0.12 + rng() * 0.25, 0.75, 0.8 + rng() * 0.8, y * 2.5 + x * 0.9, 0);
            }
            // Sculpted 3D cherry/plum branch arching from top-right
            const branchN = Math.floor(count * 0.34);
            for (let k = 0; k < branchN; k++) {
                const t = rng();
                const isBlossom = rng() < 0.62;
                const bx = 2.6 - t * 3.4;
                const by = 1.15 - t * 1.05 + 0.32 * sin(t * 4.2);
                const bz = 0.35 + 0.3 * cos(t * 3.1);
                if (isBlossom) {
                    const a = rng() * TAU, rad = pow(rng(), 0.5) * 0.26;
                    const cl = Math.floor(t * 14) / 14;
                    const cx = 2.5 - cl * 3.3, cy = 1.12 - cl * 1.02 + 0.32 * sin(cl * 4.2), cz = 0.35 + 0.3 * cos(cl * 3.1);
                    push(cx + cos(a) * rad, cy + sin(a) * rad, cz + (rng() - 0.5) * 0.18, 0.88, 0.92, 1.0 + rng() * 0.9, cl * 9.0 + a, 1);
                } else {
                    const rad = (0.04 + (1 - t) * 0.06) * rng();
                    const a = rng() * TAU;
                    push(bx + cos(a) * rad, by + sin(a) * rad, bz + sin(a * 2) * rad, 0.45, 0.45, 0.9 + rng() * 0.4, t * 5.0, 1);
                }
            }
            // Soft wet-window bokeh orbs
            while (ptr < count * 8) {
                push((rng() * 2 - 1) * 3.2, (rng() * 2 - 1) * 2.0, 0.8 + rng() * 1.1, rng(), 0.95, 1.8 + rng() * 2.0, rng() * TAU, 2);
            }
        } else if (kind === 4) {
            // 37 · 雨后虹光: 3D True Spectral Rainbow Arc + Wet-Mirror Lake Reflection + Floating Prism
            const bowN = Math.floor(count * 0.48);
            for (let k = 0; k < bowN; k++) {
                const isSecondary = rng() < 0.22;
                const ang = 0.12 + rng() * (PI - 0.24);
                const band = rng(); // 0..1 spectral hue
                const R = (isSecondary ? 2.45 : 1.88) + (band - 0.5) * (isSecondary ? 0.32 : 0.44);
                const x = cos(ang) * R;
                const y = -0.35 + sin(ang) * R * 0.92;
                const z = -0.8 + (rng() - 0.5) * 0.28;
                push(x, y, z, band, isSecondary ? 0.55 : 0.95, 0.95 + rng() * 0.95, ang * 2.0 + band * 4.0, 0);
            }
            // Wet-mirror lake surface with shimmering rainbow reflections
            const lakeN = Math.floor(count * 0.36);
            for (let k = 0; k < lakeN; k++) {
                const x = (rng() * 2 - 1) * 3.6;
                const z = -1.6 + rng() * 3.4;
                const y = -0.82 + 0.03 * sin(x * 3.0 + z * 4.0);
                const band = max(0, min(1, (x + 2.2) / 4.4));
                push(x, y, z, band, 0.65, 0.85 + rng() * 0.7, x * 2.0 + z * 3.0, 1);
            }
            // Central 3D crystal prism tetrahedron / triangular prism refracting light
            while (ptr < count * 8) {
                const face = Math.floor(rng() * 3);
                const u = rng(), v = rng();
                const a1 = (face / 3) * TAU, a2 = ((face + 1) / 3) * TAU;
                const px = cos(a1) * (1 - u) + cos(a2) * u;
                const pz = sin(a1) * (1 - u) + sin(a2) * u;
                const py = (v - 0.5) * 1.45;
                const edge = (u < 0.08 || u > 0.92 || v < 0.08 || v > 0.92) ? 1.0 : 0.45;
                push(px * 0.55, py + 0.12, pz * 0.55 + 0.55, v, edge, 0.9 + edge * 0.9, face * 2.0 + v * 4.0, 2);
            }
        } else if (kind === 5) {
            // 40 · 描金折扇: 3D Pleated Crimson & Gold Folding Fan Sculpture + Floating Gold Foil
            const fanN = Math.floor(count * 0.78);
            const pleats = 18;
            for (let k = 0; k < fanN; k++) {
                const u = 0.28 + pow(rng(), 0.75) * 0.72; // radial 0.28..1.0
                const t = rng(); // 0..1 across fan arc
                const span = PI * 0.82;
                const ang = (PI - span) * 0.5 + t * span;
                const pleatPhase = t * pleats * PI;
                const pleatZ = 0.14 * abs(sin(pleatPhase)) * u;
                const r = u * 2.25;
                const x = cos(ang) * r;
                const y = -0.88 + sin(ang) * r;
                const z = pleatZ - 0.07;
                // Gold mountain painting pattern & gold rim along outer edge
                const isGoldRim = u > 0.91 || abs(sin(pleatPhase)) > 0.94;
                const isMountain = abs(u - (0.58 + 0.14 * sin(t * 7.5) + 0.07 * cos(t * 15.0))) < 0.055;
                const cMix = (isGoldRim || isMountain) ? 0.95 : 0.12 + 0.2 * u;
                const rim = isGoldRim ? 1.0 : isMountain ? 0.85 : 0.42;
                push(x, y, z, cMix, rim, 0.8 + rim * 0.85, t * TAU + u * 2.0, 0);
            }
            // Bamboo fan ribs radiating from pivot
            const ribN = Math.floor(count * 0.12);
            for (let k = 0; k < ribN; k++) {
                const rib = Math.floor(rng() * (pleats + 1));
                const t = rib / pleats;
                const span = PI * 0.82;
                const ang = (PI - span) * 0.5 + t * span;
                const r = rng() * 2.25;
                push(cos(ang) * r, -0.88 + sin(ang) * r, -0.05, 0.88, 0.85, 0.9 + rng() * 0.4, t * TAU, 1);
            }
            // Floating gold leaf sparks
            while (ptr < count * 8) {
                const a = rng() * TAU, rad = 0.8 + rng() * 2.5;
                push(cos(a) * rad, -0.5 + rng() * 2.5, (rng() - 0.5) * 2.0, 0.96, 0.95, 1.0 + rng() * 1.4, a * 2.0, 2);
            }
        } else if (kind === 6) {
            // 46 · 红帆远渡: 3D Sumi-e Sea Swells + Billowing Crimson Junk Sail + Distant Mist Peaks
            const sailN = Math.floor(count * 0.36);
            for (let k = 0; k < sailN; k++) {
                const u = rng(); // 0..1 width
                const v = rng(); // 0..1 height
                // Junk sail trapezoidal curve with bamboo battens
                const widthAtV = 1.25 - v * 0.38;
                const x = -0.35 + (u - 0.35) * widthAtV;
                const y = -0.35 + v * 1.85;
                const billow = 0.38 * sin(u * PI) * (0.65 + 0.35 * sin(v * PI));
                const isBatten = abs(sin(v * 6.0 * PI)) > 0.95;
                const z = billow + (rng() - 0.5) * 0.03;
                const rim = (u < 0.05 || u > 0.95 || v < 0.05 || v > 0.95 || isBatten) ? 0.95 : 0.62;
                push(x, y, z, isBatten ? 0.35 : 0.95, rim, 0.85 + rim * 0.75, u * 4.0 + v * 3.0, 0);
            }
            // Wooden hull silhouette below sail
            const hullN = Math.floor(count * 0.12);
            for (let k = 0; k < hullN; k++) {
                const u = rng() * 2 - 1;
                const v = rng();
                const x = u * 1.28;
                const y = -0.68 + v * 0.28 + 0.16 * u * u;
                const z = (rng() - 0.5) * 0.42 * (1.0 - 0.5 * u * u);
                push(x, y, z, 0.25, 0.65, 0.95 + rng() * 0.4, u * 3.0, 0);
            }
            // Ink-wash sea waves & distant misty mountain strata
            while (ptr < count * 8) {
                if (rng() < 0.72) {
                    const x = (rng() * 2 - 1) * 4.0;
                    const z = -1.8 + rng() * 3.6;
                    const y = -0.85 + 0.16 * sin(x * 1.6 + z * 1.4) + 0.07 * cos(x * 3.4 - z * 2.2);
                    const crest = max(0, sin(x * 1.6 + z * 1.4));
                    push(x, y, z, 0.10 + crest * 0.22, 0.45 + crest * 0.5, 0.8 + crest * 0.8, x + z * 1.5, 1);
                } else {
                    const x = (rng() * 2 - 1) * 4.5;
                    const z = -2.2 - rng() * 1.5;
                    const peak = 0.75 * exp(-pow((x + 1.4) * 0.7, 2)) + 1.05 * exp(-pow((x - 1.3) * 0.55, 2));
                    const y = -0.6 + rng() * peak;
                    push(x, y, z, 0.15, 0.45, 0.9 + rng() * 0.8, x, 2);
                }
            }
        } else {
            // 50 · 丝绒谢幕: 3D Grand Theater Pleated Velvet Curtains + Champagne Gold Confetti Vortex
            const curtN = Math.floor(count * 0.58);
            for (let k = 0; k < curtN; k++) {
                const side = rng() < 0.5 ? -1 : 1;
                const u = rng(); // 0..1 from outer edge inward
                const v = rng() * 2 - 1; // -1..1 height
                // Parted theater drape curve
                const drapePull = 0.45 + 0.42 * pow(1.0 - max(0, v), 1.4);
                const x = side * (3.2 - u * 1.85 * drapePull);
                const y = v * 2.15;
                const pleat = sin(u * 18.0 + side * 0.8) * 0.22;
                const z = -0.4 + pleat;
                const foldHighlight = 0.5 + 0.5 * cos(u * 18.0 + side * 0.8);
                push(x, y, z, 0.08 + foldHighlight * 0.25, 0.35 + foldHighlight * 0.65, 0.85 + foldHighlight * 0.75, u * 6.0 + v * 2.0, 0);
            }
            // Swirling champagne-gold confetti vortex in center spotlight
            while (ptr < count * 8) {
                const a = rng() * TAU;
                const rad = 0.25 + pow(rng(), 0.7) * 2.4;
                const y = (rng() * 2 - 1) * 2.1;
                push(cos(a) * rad, y, sin(a) * rad * 0.75, 0.85 + rng() * 0.15, 0.95, 1.05 + rng() * 1.35, a + y * 2.0, 1);
            }
        }

        return data;
    }

    // Fullscreen architectural/nebula backdrop shader
    const BG_VS = `#version 300 es
    out vec2 vUv;
    void main() {
        vec2 p = vec2((gl_VertexID == 1) ? 3.0 : -1.0, (gl_VertexID == 2) ? 3.0 : -1.0);
        vUv = p * 0.5 + 0.5;
        gl_Position = vec4(p, 0.0, 1.0);
    }`;

    const BG_FS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    out vec4 fragColor;
    uniform vec2 uRes;
    uniform float uTime;
    uniform vec3 uBgA, uBgB, uBgGlow;
    uniform vec4 uAudio, uBeat;
    uniform float uKind;

    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p){
        vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
    }
    float fbm(vec2 p){
        float v = 0.0, a = 0.5;
        for(int i = 0; i < 4; i++){ v += a * noise(p); p *= 2.04; a *= 0.5; }
        return v;
    }

    void main() {
        vec2 uv = vUv;
        float ar = uRes.x / max(1.0, uRes.y);
        vec2 p = (uv - 0.5) * vec2(ar, 1.0);

        // Smooth studio radial light + organic atmospheric nebula mist
        float radial = smoothstep(1.25, 0.05, length(p - vec2(0.08, 0.12)));
        vec3 col = mix(uBgA, uBgB, radial);

        float neb1 = fbm(p * 2.1 + vec2(uTime * 0.04, -uTime * 0.025));
        float neb2 = fbm(p * 3.8 - vec2(uTime * 0.03, uTime * 0.05));
        float mist = smoothstep(0.28, 0.85, neb1 * 0.65 + neb2 * 0.35);
        col += uBgGlow * mist * (0.14 + 0.10 * uAudio.x + 0.08 * uBeat.w) * smoothstep(1.15, 0.15, length(p));

        // Subtle volumetric spotlight shafts for theater/rain/prism modes
        if (uKind > 2.5 && uKind < 7.5) {
            float beam = exp(-abs(p.x - 0.15 * sin(uTime * 0.3) - p.y * 0.35) * 4.5) * smoothstep(-0.6, 0.6, p.y);
            col += uBgGlow * beam * (0.09 + 0.06 * uBeat.w);
        }

        // Architectural hairline studio rings (subtle MotionSites signature)
        float d = length(p);
        float r1 = exp(-abs(d - 0.44) * 320.0);
        float r2 = exp(-abs(d - 0.68) * 320.0);
        col += vec3(1.0) * (r1 * 0.07 + r2 * 0.04);

        // Gentle cinematic vignette
        col *= 1.0 - 0.26 * dot(p * vec2(0.75, 1.0), p * vec2(0.75, 1.0));
        fragColor = vec4(col, 1.0);
    }`;

    // 3D Particle Sculpture Vertex + Fragment Shader
    const PT_VS = `#version 300 es
    precision highp float;
    layout(location = 0) in vec3 aPos;
    layout(location = 1) in vec3 aAttr; // x: colorMix, y: rimFactor, z: size
    layout(location = 2) in vec2 aDyn;  // x: phase, y: group

    uniform mat4 uViewProj;
    uniform float uTime, uKind, uDpr;
    uniform vec4 uAudio, uBeat;

    out float vMix;
    out float vRim;
    out float vAlpha;
    out float vPulse;

    void main() {
        vec3 p = aPos;
        float ph = aDyn.x;
        float grp = aDyn.y;
        float bass = uAudio.y;
        float mid = uAudio.z;
        float treb = uAudio.w;
        float chorus = uBeat.w;
        float beat = uBeat.x;

        // Per-sculpture organic 3D GPU motion (zero CPU per-frame vertex upload!)
        if (uKind < 0.5) {
            // 29 · 双生花: Breathing lotus petals + rising luminous pollen
            float breath = 1.0 + 0.08 * sin(uTime * 1.4 - length(p.xz) * 1.6) + 0.07 * bass + 0.08 * chorus;
            if (grp < 1.5) {
                p.xz *= breath;
                p.y += 0.09 * sin(uTime * 1.6 + ph) + 0.06 * sin(length(p.xz) * 3.0 - uTime * 2.2);
            } else {
                p.y = mod(p.y + uTime * 0.28 + 1.5, 3.0) - 1.5;
                p.x += 0.14 * sin(uTime * 0.9 + ph);
                p.z += 0.14 * cos(uTime * 0.8 + ph);
            }
        } else if (uKind < 1.5) {
            // 26 · 织梭经纬: Traveling silk loom harmonic waves
            p.y += 0.18 * sin(p.x * 2.1 - uTime * 2.4 + p.z * 1.2) * (0.7 + 0.5 * mid + 0.3 * chorus);
            p.z += 0.06 * cos(uTime * 1.5 + ph);
        } else if (uKind < 2.5) {
            // 28 · 暮山电报: Subtle wind ripple + Morse pulse traveling along wires
            if (grp > 0.5 && grp < 1.5) {
                p.y += 0.05 * sin(p.x * 1.8 - uTime * 2.5) * (1.0 + bass);
            } else if (grp < 0.5) {
                p.y += 0.04 * sin(p.x * 1.2 + uTime * 0.8) * (0.5 + mid);
            }
        } else if (uKind < 3.5) {
            // 36 · 海窗听雨: Continuous slanted 3D rain streaks + swaying blossom branch
            if (grp < 0.5) {
                float fall = mod(p.y - uTime * (1.85 + 0.65 * bass) + 2.4, 4.8) - 2.4;
                p.x += (fall - p.y) * 0.14;
                p.y = fall;
            } else if (grp < 1.5) {
                float sway = (0.06 + 0.05 * mid) * sin(uTime * 1.7 + p.x * 1.4);
                p.y += sway; p.z += sway * 0.5;
            } else {
                p.y -= 0.06 * sin(uTime * 0.7 + ph);
            }
        } else if (uKind < 4.5) {
            // 37 · 雨后虹光: Rippling mirror lake + rotating prism + shimmering rainbow
            if (grp < 0.5) {
                p.y += 0.05 * sin(uTime * 1.8 + ph) * (1.0 + 0.6 * chorus);
            } else if (grp < 1.5) {
                p.y += 0.045 * sin(p.x * 2.6 + uTime * 2.4) * cos(p.z * 2.4 - uTime * 1.8);
            } else {
                float ca = cos(uTime * 0.65), sa = sin(uTime * 0.65);
                vec2 rz = mat2(ca, -sa, sa, ca) * (p.xz - vec2(0.0, 0.55));
                p.xz = rz + vec2(0.0, 0.55);
                p.y += 0.08 * sin(uTime * 1.3);
            }
        } else if (uKind < 5.5) {
            // 40 · 描金折扇: Graceful fan sway + gold-leaf spiral
            if (grp < 1.5) {
                float rot = 0.09 * sin(uTime * 1.15) + 0.05 * bass;
                float c = cos(rot), s = sin(rot);
                vec2 q = p.xy - vec2(0.0, -0.88);
                p.xy = mat2(c, -s, s, c) * q + vec2(0.0, -0.88);
                p.z += 0.04 * sin(uTime * 2.0 + ph);
            } else {
                p.y = mod(p.y + uTime * 0.32 + 1.0, 3.0) - 1.0;
                p.x += 0.16 * cos(uTime * 0.9 + ph);
            }
        } else if (uKind < 6.5) {
            // 46 · 红帆远渡: Billowing crimson sail + rolling ink sea waves
            if (grp < 0.5) {
                p.y += 0.08 * sin(uTime * 1.35);
                p.z += 0.08 * sin(uTime * 2.2 + ph) * (0.7 + 0.6 * mid);
            } else if (grp < 1.5) {
                p.y += 0.10 * sin(p.x * 1.8 - uTime * 1.9 + p.z * 1.3) * (0.8 + 0.4 * bass);
            }
        } else {
            // 50 · 丝绒谢幕: Curtain swell + swirling golden confetti vortex
            if (grp < 0.5) {
                p.x += sign(p.x) * (0.14 * chorus + 0.06 * sin(uTime * 1.4 + p.y * 1.5));
                p.z += 0.08 * sin(uTime * 1.8 + ph);
            } else {
                float a = uTime * (0.55 + 0.35 * chorus) + ph * 0.1;
                float c = cos(a * 0.25), s = sin(a * 0.25);
                p.xz = mat2(c, -s, s, c) * p.xz;
                p.y = mod(p.y - uTime * (0.45 + 0.35 * chorus) + 2.1, 4.2) - 2.1;
            }
        }

        // Traveling localized energy pulse across the sculpture
        float wave = 0.5 + 0.5 * sin(p.x * 1.8 - uTime * 2.6 + p.y * 1.2 + ph * 0.4);
        vPulse = pow(wave, 3.0) * (0.65 + 0.65 * chorus + 0.45 * beat);

        vec4 clip = uViewProj * vec4(p, 1.0);
        gl_Position = clip;

        float dist = max(1.2, clip.w);
        float ptSize = (aAttr.z * (4.8 + 2.4 * aAttr.y + 1.8 * vPulse) * uDpr) / dist;
        gl_PointSize = clamp(ptSize, 1.15, 16.0);

        vMix = aAttr.x;
        vRim = aAttr.y;
        vAlpha = smoothstep(10.5, 2.2, dist) * (0.36 + 0.56 * aAttr.y + 0.25 * vPulse);
    }`;

    const PT_FS = `#version 300 es
    precision highp float;
    in float vMix;
    in float vRim;
    in float vAlpha;
    in float vPulse;

    uniform vec3 uColA, uColB, uColRim;
    uniform float uKind;
    out vec4 fragColor;

    // Spectral rainbow palette for Prism mode
    vec3 spectral(float t) {
        return 0.52 + 0.48 * cos(6.28318 * (t * 0.85 + vec3(0.0, 0.33, 0.67)));
    }

    void main() {
        vec2 d = gl_PointCoord - 0.5;
        float r2 = dot(d, d);
        if (r2 > 0.25) discard;

        // Soft glowing core + ethereal halo (Ondel bioluminescent look)
        float core = exp(-r2 * 18.0);
        float halo = exp(-r2 * 5.2) * 0.45;
        float mask = core + halo;

        vec3 baseCol = (uKind > 3.5 && uKind < 4.5)
            ? spectral(vMix)
            : mix(uColA, uColB, vMix);
        vec3 col = mix(baseCol, uColRim, clamp(vRim * 0.55 + vPulse * 0.55, 0.0, 1.0));
        col *= (1.0 + 0.65 * core + 0.55 * vPulse);

        fragColor = vec4(col, mask * vAlpha * 0.68);
    }`;

    function compileProgram(gl, vsSrc, fsSrc) {
        const prog = gl.createProgram();
        const add = (type, src) => {
            const s = gl.createShader(type);
            gl.shaderSource(s, src);
            gl.compileShader(s);
            if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
                const log = gl.getShaderInfoLog(s);
                gl.deleteShader(s);
                throw new Error(log);
            }
            gl.attachShader(prog, s);
            gl.deleteShader(s);
        };
        add(gl.VERTEX_SHADER, vsSrc);
        add(gl.FRAGMENT_SHADER, fsSrc);
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
        return prog;
    }

    window.SekaiParticles3D = (canvas, mode) => {
        const preset = PRESETS[mode.id];
        if (!preset) return null;

        const surface = document.createElement('canvas');
        const gl = surface.getContext('webgl2', {
            alpha: false,
            depth: false,
            antialias: true,
            powerPreference: 'high-performance',
            preserveDrawingBuffer: false
        });
        if (!gl) return null;

        const bgProg = compileProgram(gl, BG_VS, BG_FS);
        const ptProg = compileProgram(gl, PT_VS, PT_FS);

        const raw = buildParticleSculpture(preset.kind, preset.count);
        const vao = gl.createVertexArray();
        const vbo = gl.createBuffer();
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
        gl.bufferData(gl.ARRAY_BUFFER, raw, gl.STATIC_DRAW);
        const stride = 8 * 4;
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
        gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 12);
        gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, stride, 24);
        gl.bindVertexArray(null);

        const uBg = {
            res: gl.getUniformLocation(bgProg, 'uRes'),
            time: gl.getUniformLocation(bgProg, 'uTime'),
            bgA: gl.getUniformLocation(bgProg, 'uBgA'),
            bgB: gl.getUniformLocation(bgProg, 'uBgB'),
            bgGlow: gl.getUniformLocation(bgProg, 'uBgGlow'),
            audio: gl.getUniformLocation(bgProg, 'uAudio'),
            beat: gl.getUniformLocation(bgProg, 'uBeat'),
            kind: gl.getUniformLocation(bgProg, 'uKind')
        };
        const uPt = {
            vp: gl.getUniformLocation(ptProg, 'uViewProj'),
            time: gl.getUniformLocation(ptProg, 'uTime'),
            kind: gl.getUniformLocation(ptProg, 'uKind'),
            dpr: gl.getUniformLocation(ptProg, 'uDpr'),
            audio: gl.getUniformLocation(ptProg, 'uAudio'),
            beat: gl.getUniformLocation(ptProg, 'uBeat'),
            colA: gl.getUniformLocation(ptProg, 'uColA'),
            colB: gl.getUniformLocation(ptProg, 'uColB'),
            colRim: gl.getUniformLocation(ptProg, 'uColRim')
        };

        let dynScale = 1.0, smoothDt = 16.0, prevTs = 0;

        return (ctx, time, audioOrBass, q = 0, extra = null) => {
            if (gl.isContextLost()) return false;
            const { width, height } = canvas;
            if (!width || !height) return false;

            const now = performance.now();
            if (prevTs > 0) {
                const dt = now - prevTs;
                if (dt > 2 && dt < 220) {
                    smoothDt = smoothDt * 0.88 + dt * 0.12;
                    if (smoothDt > 20.5 && dynScale > 0.45) dynScale = Math.max(0.45, dynScale - 0.045);
                    else if (smoothDt < 14.5 && dynScale < 1.0) dynScale = Math.min(1.0, dynScale + 0.015);
                }
            }
            prevTs = now;

            const lowTier = Math.min(width, height) < 620 || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
            const budget = lowTier ? 520000 : 1400000;
            const scale = Math.max(0.35, Math.min(1.0, Math.sqrt(budget / (width * height)) * dynScale));
            const w = Math.max(1, Math.round(width * scale));
            const h = Math.max(1, Math.round(height * scale));
            if (surface.width !== w || surface.height !== h) {
                surface.width = w; surface.height = h;
                gl.viewport(0, 0, w, h);
            }

            const a = (audioOrBass && typeof audioOrBass === 'object')
                ? audioOrBass
                : { rms: audioOrBass || 0, bass: audioOrBass || 0, mid: 0, treble: 0, beatPulse: audioOrBass || 0, transient: 0, sectionEnergy: 0.5, isChorus: 0 };

            const aspect = w / h;
            const tall = aspect < 0.85;
            const dist = preset.camDist * (tall ? 1.24 : 1.0) - (a.isChorus || 0) * 0.25;
            const yaw = sin(time * 0.22 + preset.kind * 0.7) * 0.48;
            const pitchY = preset.camY + cos(time * 0.18) * 0.22;
            const eye = [sin(yaw) * dist, pitchY, cos(yaw) * dist];
            const target = [0, tall ? 0.12 : 0.0, 0];
            const vp = mat4Mul(
                mat4Perspective(preset.fov * PI / 180, aspect, 0.1, 40.0),
                mat4LookAt(eye, target, [0, 1, 0])
            );

            // Pass 1: Atmospheric Studio / Nebula Backdrop
            gl.disable(gl.BLEND);
            gl.useProgram(bgProg);
            gl.uniform2f(uBg.res, w, h);
            gl.uniform1f(uBg.time, time);
            gl.uniform3fv(uBg.bgA, preset.bgA);
            gl.uniform3fv(uBg.bgB, preset.bgB);
            gl.uniform3fv(uBg.bgGlow, preset.bgGlow);
            gl.uniform4f(uBg.audio, a.rms || 0, a.bass || 0, a.mid || 0, a.treble || 0);
            gl.uniform4f(uBg.beat, a.beatPulse || 0, a.transient || 0, a.sectionEnergy ?? 0.5, a.isChorus || 0);
            gl.uniform1f(uBg.kind, preset.kind);
            gl.drawArrays(gl.TRIANGLES, 0, 3);

            // Pass 2: 25,000+ Bioluminescent 3D Sculpture Particles
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.SRC_ALPHA, preset.additive ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
            gl.useProgram(ptProg);
            gl.uniformMatrix4fv(uPt.vp, false, vp);
            gl.uniform1f(uPt.time, time);
            gl.uniform1f(uPt.kind, preset.kind);
            gl.uniform1f(uPt.dpr, Math.min(2.0, (w / 1000) * 1.15));
            gl.uniform4f(uPt.audio, a.rms || 0, a.bass || 0, a.mid || 0, a.treble || 0);
            gl.uniform4f(uPt.beat, a.beatPulse || 0, a.transient || 0, a.sectionEnergy ?? 0.5, a.isChorus || 0);
            gl.uniform3fv(uPt.colA, preset.colA);
            gl.uniform3fv(uPt.colB, preset.colB);
            gl.uniform3fv(uPt.colRim, preset.colRim);

            gl.bindVertexArray(vao);
            gl.drawArrays(gl.POINTS, 0, preset.count);
            gl.bindVertexArray(null);

            ctx.save();
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.globalAlpha = 1;
            ctx.imageSmoothingEnabled = true;
            ctx.drawImage(surface, 0, 0, width, height);
            ctx.restore();
            return true;
        };
    };
})();
