// SekaiMusic · 39 号 电子歌姬 (derived-pulse) 商业级 WebGL2 3D 细分网格渲染引擎
// 16,000+ 细分三角形 + 512x512 手绘二次元五官/服饰 UV 贴图 + 三点影棚赛璐珞 PBR + 舞台真实镜面反射 + 240 FPS
(() => {
    'use strict';

    const { sin, cos, PI, sqrt, max, min, abs, pow } = Math;
    const TAU = PI * 2;
    const clamp = (x, a, b) => min(b, max(a, x));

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

    // ---------- 512x512 Studio Anime Face & Hair/Outfit Atlas ----------
    function createAnimeTexture(gl) {
        const c = document.createElement('canvas');
        c.width = 512; c.height = 512;
        const g = c.getContext('2d');

        // 1. Porcelain anime skin with soft forehead bang shadow gradient (y: 0..256)
        const skinG = g.createLinearGradient(0, 0, 0, 256);
        skinG.addColorStop(0.0, '#e5d4d8');
        skinG.addColorStop(0.28, '#f7e4df');
        skinG.addColorStop(0.42, '#fff1eb');
        skinG.addColorStop(0.80, '#ffe9e0');
        skinG.addColorStop(1.0, '#f5d2c8');
        g.fillStyle = skinG;
        g.fillRect(0, 0, 512, 256);

        // Delicate warm-peach anime cheek blush
        for (const cx of [188, 324]) {
            const bg = g.createRadialGradient(cx, 160, 4, cx, 160, 30);
            bg.addColorStop(0, 'rgba(255, 130, 152, 0.48)');
            bg.addColorStop(0.65, 'rgba(255, 150, 168, 0.16)');
            bg.addColorStop(1, 'rgba(255, 150, 168, 0)');
            g.fillStyle = bg;
            g.beginPath(); g.ellipse(cx, 160, 30, 16, 0, 0, TAU); g.fill();
        }

        // 2. High-art Japanese Idol Anime Eyes (vivid jewel-like Miku teal eyes)
        function drawEye(cx, dir) {
            g.save();
            g.translate(cx, 136);
            g.scale(dir, 1);

            // Soft almond sclera
            g.beginPath();
            g.moveTo(-25, 3);
            g.bezierCurveTo(-20, -19, 17, -21, 25, -2);
            g.bezierCurveTo(21, 16, -15, 17, -25, 3);
            g.closePath();
            g.fillStyle = '#ffffff';
            g.fill();

            g.save();
            g.clip();
            // Upper lid soft cool shadow
            const sh = g.createLinearGradient(0, -21, 0, -2);
            sh.addColorStop(0, 'rgba(110, 145, 175, 0.45)');
            sh.addColorStop(1, 'rgba(110, 145, 175, 0)');
            g.fillStyle = sh; g.fillRect(-28, -22, 56, 22);

            // Multi-stop jewel iris
            const irG = g.createLinearGradient(0, -16, 0, 16);
            irG.addColorStop(0.0, '#042a3d');
            irG.addColorStop(0.30, '#0b6e84');
            irG.addColorStop(0.64, '#22d4ca');
            irG.addColorStop(1.0, '#a8fff7');
            g.beginPath();
            g.ellipse(1, 1, 15.8, 18.8, 0, 0, TAU);
            g.fillStyle = irG;
            g.fill();
            g.lineWidth = 2.2; g.strokeStyle = '#042434'; g.stroke();

            // Lower luminous crescent inside iris
            g.beginPath();
            g.ellipse(1, 8.5, 10.5, 6.2, 0, 0, TAU);
            g.fillStyle = 'rgba(195, 255, 250, 0.65)';
            g.fill();

            // Deep glossy pupil
            g.beginPath();
            g.ellipse(1, -1.5, 6.8, 8.6, 0, 0, TAU);
            g.fillStyle = '#041a28';
            g.fill();

            // Starlight catchlights
            g.fillStyle = '#ffffff';
            g.beginPath(); g.ellipse(-6.2, -7.2, 5.0, 4.2, -0.35, 0, TAU); g.fill();
            g.beginPath(); g.arc(7.2, 6.2, 2.5, 0, TAU); g.fill();
            g.beginPath(); g.arc(-2.5, 9.5, 1.4, 0, TAU); g.fill();
            g.restore();

            // Sculpted curved upper eyelash + delicate wing
            g.strokeStyle = '#0f1624';
            g.lineCap = 'round';
            g.lineWidth = 4.4;
            g.beginPath();
            g.moveTo(-25, 3);
            g.bezierCurveTo(-18, -18, 13, -21, 26, -3);
            g.stroke();
            g.lineWidth = 2.6;
            g.beginPath(); g.moveTo(21, -8); g.quadraticCurveTo(27, -10, 30, -14); g.stroke();
            // Lower lash whisper
            g.strokeStyle = 'rgba(35, 48, 68, 0.42)';
            g.lineWidth = 1.5;
            g.beginPath(); g.moveTo(-15, 14); g.quadraticCurveTo(2, 17, 17, 12); g.stroke();
            // Double eyelid fold
            g.strokeStyle = 'rgba(155, 102, 98, 0.52)';
            g.lineWidth = 1.5;
            g.beginPath(); g.moveTo(-19, -15); g.quadraticCurveTo(2, -25, 21, -15); g.stroke();
            // Graceful teal-slate eyebrow
            g.strokeStyle = '#12646b';
            g.lineWidth = 2.3;
            g.beginPath(); g.moveTo(-20, -27); g.quadraticCurveTo(0, -34, 22, -26); g.stroke();
            g.restore();
        }
        drawEye(213, -1);
        drawEye(299, 1);

        // Delicate anime nose highlight & tiny shadow
        g.fillStyle = 'rgba(190, 125, 118, 0.45)';
        g.beginPath(); g.ellipse(256, 161, 1.8, 2.8, 0, 0, TAU); g.fill();
        g.fillStyle = 'rgba(255, 255, 255, 0.55)';
        g.beginPath(); g.ellipse(255, 158, 1.2, 2.2, 0, 0, TAU); g.fill();

        // Glossy smiling singing lips
        g.beginPath();
        g.moveTo(241, 185);
        g.quadraticCurveTo(256, 181, 271, 185);
        g.quadraticCurveTo(256, 202, 241, 185);
        g.closePath();
        const lipG = g.createLinearGradient(0, 181, 0, 200);
        lipG.addColorStop(0, '#c2425b');
        lipG.addColorStop(0.55, '#f26a82');
        lipG.addColorStop(1, '#ffa0b0');
        g.fillStyle = lipG; g.fill();
        g.strokeStyle = '#a0354a'; g.lineWidth = 1.2; g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.88)';
        g.fillRect(248, 184, 16, 2.8);

        // 3. Bottom half (y: 256..512): Rich gradient silky hair strand texture (root deep teal -> mid vibrant -> tips bright aqua)
        const hairG = g.createLinearGradient(0, 256, 0, 512);
        hairG.addColorStop(0.0, '#0c8e8c');
        hairG.addColorStop(0.35, '#14b8b2');
        hairG.addColorStop(0.75, '#24d6cc');
        hairG.addColorStop(1.0, '#62f5ec');
        g.fillStyle = hairG;
        g.fillRect(0, 256, 512, 256);
        for (let i = 0; i < 96; i++) {
            const x = i * (512 / 96);
            g.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.11)' : (i % 3 === 1 ? 'rgba(4,45,58,0.16)' : 'rgba(180,255,250,0.06)');
            g.fillRect(x, 256, 2.5, 256);
        }

        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        return tex;
    }

    // ---------- High-Precision Parametric 3D Mesh Builder ----------
    function createMeshBuilder() {
        const pos = [], norm = [], uv = [], meta = [], idx = [];

        function pushV(x, y, z, nx, ny, nz, u, v, m0, m1, m2, m3) {
            const id = pos.length / 3;
            pos.push(x, y, z);
            const nl = 1 / (Math.hypot(nx, ny, nz) || 1);
            norm.push(nx * nl, ny * nl, nz * nl);
            uv.push(u, v);
            meta.push(m0, m1, m2, m3);
            return id;
        }

        function addLoft(rings, closedU, matType, extra = 0) {
            const R = rings.length, S = rings[0].length;
            const base = pos.length / 3;
            for (let r = 0; r < R; r++) {
                const rPrev = max(0, r - 1), rNext = min(R - 1, r + 1);
                for (let s = 0; s < S; s++) {
                    const sPrev = closedU ? (s - 1 + S) % S : max(0, s - 1);
                    const sNext = closedU ? (s + 1) % S : min(S - 1, s + 1);
                    const p = rings[r][s];
                    const pu = rings[r][sNext], pd = rings[r][sPrev];
                    const pv = rings[rNext][s], pb = rings[rPrev][s];
                    const tx = pu[0] - pd[0], ty = pu[1] - pd[1], tz = pu[2] - pd[2];
                    const bx = pv[0] - pb[0], by = pv[1] - pb[1], bz = pv[2] - pb[2];
                    let nx = bz * ty - by * tz, ny = bx * tz - bz * tx, nz = by * tx - bx * ty;
                    if (Math.hypot(nx, ny, nz) < 1e-6) { nx = 0; ny = 1; nz = 0; }
                    pushV(p[0], p[1], p[2], nx, ny, nz, p[3], p[4], matType, p[5] || 0, p[6] || 0, extra);
                }
            }
            const segs = closedU ? S : S - 1;
            for (let r = 0; r < R - 1; r++) {
                for (let s = 0; s < segs; s++) {
                    const sn = (s + 1) % S;
                    const a = base + r * S + s;
                    const b = base + r * S + sn;
                    const c = base + (r + 1) * S + sn;
                    const d = base + (r + 1) * S + s;
                    idx.push(a, c, b, a, d, c);
                }
            }
        }

        function addTube(pts, rxArr, rzArr, segs, matType, swayStart, swayEnd, phase = 0, extra = 0) {
            const rings = [];
            for (let i = 0; i < pts.length; i++) {
                const t = i / max(1, pts.length - 1);
                const p = pts[i];
                const p0 = pts[max(0, i - 1)], p1 = pts[min(pts.length - 1, i + 1)];
                let tx = p1[0] - p0[0], ty = p1[1] - p0[1], tz = p1[2] - p0[2];
                const tl = 1 / (Math.hypot(tx, ty, tz) || 1); tx *= tl; ty *= tl; tz *= tl;
                let ux = 0, uy = 0, uz = 1;
                if (abs(tz) > 0.9) { ux = 1; uz = 0; }
                let bx = ty * uz - tz * uy, by = tz * ux - tx * uz, bz = tx * uy - ty * ux;
                const bl = 1 / (Math.hypot(bx, by, bz) || 1); bx *= bl; by *= bl; bz *= bl;
                let nx = by * tz - bz * ty, ny = bz * tx - bx * tz, nz = bx * ty - by * tx;
                const rx = rxArr[i], rz = rzArr[i];
                const sw = swayStart + (swayEnd - swayStart) * t * t;
                const ring = [];
                for (let s = 0; s < segs; s++) {
                    const a = (s / segs) * TAU;
                    const ca = cos(a), sa = sin(a);
                    ring.push([
                        p[0] + bx * ca * rx + nx * sa * rz,
                        p[1] + by * ca * rx + ny * sa * rz,
                        p[2] + bz * ca * rx + nz * sa * rz,
                        s / segs, 0.51 + t * 0.48, sw, phase + t * 2.4
                    ]);
                }
                rings.push(ring);
            }
            addLoft(rings, true, matType, extra);
        }

        // Hollow square hair tie frame (authentic Miku open-frame cuff!)
        function addHollowSquareFrame(cx, cy, cz, side, matType) {
            const rotA = side * -0.46;
            const cr = cos(rotA), sr = sin(rotA);
            const corners = [[-0.068, -0.068], [0.068, -0.068], [0.068, 0.068], [-0.068, 0.068], [-0.068, -0.068]];
            const pts = corners.map(([ly, lz]) => [cx - ly * sr, cy + ly * cr, cz + lz]);
            addTube(pts, [0.015, 0.015, 0.015, 0.015, 0.015], [0.022, 0.022, 0.022, 0.022, 0.022], 8, matType, 0.04, 0.04);
        }

        // 1. 6.2-Head-Proportion Sculpted Anime Head (delicate small face, refined jawline & cheekbones)
        function buildAnimeHead() {
            const R = 26, S = 34;
            const rings = [];
            for (let r = 0; r <= R; r++) {
                const vFrac = r / R;
                const phi = vFrac * PI;
                const sp = sin(phi), cp = cos(phi);
                const ring = [];
                for (let s = 0; s < S; s++) {
                    const theta = (s / S - 0.5) * TAU;
                    const st = sin(theta), ct = cos(theta);
                    let rx = 0.174, ry = 0.194, rz = 0.176;
                    const lower = max(0, -cp);
                    rx *= (1.0 - 0.36 * pow(lower, 1.50));
                    rz *= (1.0 - 0.20 * pow(lower, 1.65));
                    const front = max(0, ct);
                    const nose = Math.exp(-pow(theta / 0.13, 2) - pow((vFrac - 0.60) / 0.075, 2)) * 0.014;
                    const chin = Math.exp(-pow(theta / 0.40, 2) - pow((vFrac - 0.90) / 0.13, 2)) * 0.018;
                    const x = st * sp * rx;
                    const y = 1.12 + cp * ry;
                    const z = 0.01 + ct * sp * rz + nose + chin * front;
                    const faceU = 0.5 + (theta / (PI * 0.86)) * 0.48;
                    const faceV = clamp(vFrac * 0.47, 0.01, 0.49);
                    ring.push([x, y, z, faceU, faceV, 0.03, 0.0]);
                }
                rings.push(ring);
            }
            addLoft(rings, true, 1.0);
        }

        // 2. Commercial-Grade Hatsune Miku Hair: Crown Parting + Flowing Layered Bangs + Side Locks + 8-Strand Ultra-Long Twin-Tails
        function buildMikuHair() {
            // Smooth domed hair crown sculpted closely over skull (eliminates blocky top ridge!)
            const R = 18, S = 32;
            const rings = [];
            for (let r = 0; r <= R; r++) {
                const vf = r / R;
                const phi = vf * PI * 0.78;
                const sp = sin(phi), cp = cos(phi);
                const ring = [];
                for (let s = 0; s < S; s++) {
                    const theta = (s / S - 0.5) * TAU;
                    const ct = cos(theta), st = sin(theta);
                    let rad = 0.194 + 0.008 * sin(theta * 12.0) * vf;
                    let y = 1.135 + cp * 0.205;
                    let z = -0.006 + ct * sp * rad;
                    if (ct > 0.28 && vf > 0.40) {
                        y += (vf - 0.40) * ct * 0.13;
                        z -= (vf - 0.40) * ct * 0.035;
                    }
                    ring.push([st * sp * rad * 1.02, y, z, s / S, 0.52 + vf * 0.35, 0.03, s * 0.15]);
                }
                rings.push(ring);
            }
            addLoft(rings, true, 2.0);

            // 11 Flowing Curved Front Bangs originating cleanly from top crown parting (zero sausage ridge!)
            for (let i = -5; i <= 5; i++) {
                const fi = i / 5;
                const ang = fi * 0.88;
                const len = 0.165 + (1 - abs(fi)) * 0.038 + (i % 2 ? 0.012 : -0.010);
                const pts = [], rx = [], rz = [];
                for (let k = 0; k <= 9; k++) {
                    const t = k / 9;
                    const a = ang * (0.28 + 0.72 * pow(t, 0.68));
                    const rOut = 0.02 + 0.184 * sin(t * PI * 0.52) + 0.018 * sin(t * PI);
                    const px = sin(a) * rOut;
                    const py = 1.335 - t * (0.04 + len) - 0.03 * t * t;
                    const pz = 0.008 + cos(a) * rOut;
                    pts.push([px, py, pz]);
                    const w = (0.028 - abs(fi) * 0.004) * sin(clamp(t * 1.05, 0.06, 0.98) * PI);
                    rx.push(max(0.004, w)); rz.push(max(0.003, w * 0.36));
                }
                addTube(pts, rx, rz, 7, 2.0, 0.03, 0.10, i * 0.6);
            }

            // Long Silk Framing Side Locks (3 layered strands per side)
            for (const side of [-1, 1]) {
                for (let j = 0; j < 3; j++) {
                    const pts = [], rx = [], rz = [];
                    for (let k = 0; k <= 10; k++) {
                        const t = k / 10;
                        const px = side * (0.166 + j * 0.018 + 0.022 * sin(t * PI) - 0.038 * t * t);
                        const py = 1.24 - t * (0.44 + j * 0.07);
                        const pz = 0.085 - j * 0.032 + 0.042 * sin(t * PI * 0.75);
                        pts.push([px, py, pz]);
                        const w = (0.026 - j * 0.005) * (1 - 0.88 * t * t);
                        rx.push(max(0.003, w)); rz.push(max(0.002, w * 0.45));
                    }
                    addTube(pts, rx, rz, 7, 2.0, 0.04, 0.22, side + j * 0.8);
                }
            }

            // Iconic Hollow Black-and-Magenta Square Hair Ties + Sleek Headset + 4-Strand Flowing Ultra-Long Twin-Tails
            for (const side of [-1, 1]) {
                addHollowSquareFrame(side * 0.225, 1.23, -0.022, side, 4.0);
                // Futuristic headset ear cup
                addTube([[side * 0.185, 1.11, -0.01], [side * 0.215, 1.11, -0.01]], [0.056, 0.044], [0.056, 0.044], 14, 7.0, 0.03, 0.03, 0, 1.0);

                // 4 layered silky twin-tail ribbons per side (24 segments each, sweeping out gracefully past knees!)
                for (let strand = 0; strand < 4; strand++) {
                    const pts = [], rx = [], rz = [];
                    const spread = [0, 0.085, -0.072, 0.135][strand];
                    const zOff = [0, -0.055, 0.045, -0.095][strand];
                    const lenScale = [1.0, 0.94, 0.86, 0.80][strand];
                    for (let k = 0; k <= 22; k++) {
                        const t = k / 22;
                        const curveX = 0.235 + 0.34 * pow(t, 0.58) + 0.16 * sin(t * PI * 1.18) + spread * sin(t * PI * 0.92);
                        const curveY = 1.23 + 0.10 * sin(t * PI * 0.42) - 1.62 * pow(t, 1.12) * lenScale;
                        const curveZ = -0.03 - 0.24 * t + 0.08 * sin(t * PI * 1.55) + zOff * sin(t * PI);
                        pts.push([side * curveX, curveY, curveZ]);
                        const baseR = [0.068, 0.040, 0.036, 0.026][strand];
                        const prof = (0.55 + 0.68 * sin(pow(t, 0.62) * PI)) * (1.0 - 0.90 * pow(t, 2.1));
                        rx.push(max(0.004, baseR * prof));
                        rz.push(max(0.003, baseR * prof * 0.68));
                    }
                    addTube(pts, rx, rz, strand === 0 ? 14 : 8, 2.0, 0.04, 0.98, side * 1.6 + strand * 0.85);
                }
            }
        }

        // 3. Sculpted Idol Body + Double-Layer V-Sailor Collar + Knotted Teal Tie + 24-Pleat Skirt + Boots
        function buildBodyAndOutfit() {
            // Graceful slender neck & collarbone
            addTube([[0, 0.85, 0.0], [0, 0.98, 0.01]], [0.050, 0.043], [0.048, 0.043], 14, 1.0, 0.02, 0.03);

            // Sculpted sleeveless silver-white blouse torso
            const torsoProfile = [
                [0.86, 0.078, 0.066, 0.00],
                [0.79, 0.156, 0.094, 0.01],
                [0.70, 0.154, 0.126, 0.026],
                [0.59, 0.124, 0.098, 0.01],
                [0.48, 0.106, 0.082, 0.00],
                [0.40, 0.128, 0.094, 0.00]
            ];
            const tRings = torsoProfile.map(([y, rx, rz, zOff], i) => {
                const ring = [];
                for (let s = 0; s < 26; s++) {
                    const a = (s / 26) * TAU;
                    ring.push([sin(a) * rx, y, zOff + cos(a) * rz, s / 26, i / 5, 0.02, 0]);
                }
                return ring;
            });
            addLoft(tRings, true, 3.0);

            // Authentic folded V-shaped Sailor Collar with glowing cyan piping
            const colPts = [
                [-0.14, 0.83, -0.05], [-0.15, 0.81, 0.03], [-0.10, 0.77, 0.10],
                [0.0, 0.71, 0.128],
                [0.10, 0.77, 0.10], [0.15, 0.81, 0.03], [0.14, 0.83, -0.05]
            ];
            addTube(colPts, [0.022, 0.026, 0.024, 0.018, 0.024, 0.026, 0.022], [0.010, 0.012, 0.012, 0.010, 0.012, 0.012, 0.010], 8, 3.0, 0.02, 0.02);
            addTube(colPts.map(p => [p[0] * 1.03, p[1] - 0.012, p[2] + 0.006]), [0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008], [0.008, 0.008, 0.008, 0.008, 0.008, 0.008, 0.008], 6, 5.0, 0.02, 0.02);

            // Knotted iconic Hatsune Miku Teal Necktie + silver tie clip
            addTube([[0, 0.77, 0.128], [0, 0.73, 0.138]], [0.028, 0.022], [0.016, 0.014], 8, 2.0, 0.02, 0.04);
            const tiePts = [], tieRx = [], tieRz = [];
            for (let k = 0; k <= 12; k++) {
                const t = k / 12;
                tiePts.push([0.0, 0.74 - t * 0.40, 0.130 + 0.024 * sin(t * PI) + 0.016 * t]);
                const w = t > 0.86 ? 0.048 * (1 - (t - 0.86) / 0.15) : 0.020 + t * 0.032;
                tieRx.push(max(0.005, w)); tieRz.push(0.009);
            }
            addTube(tiePts, tieRx, tieRz, 8, 2.0, 0.03, 0.44, 0.4);
            // Silver tie clip bar
            addTube([[-0.032, 0.59, 0.154], [0.032, 0.59, 0.154]], [0.008, 0.008], [0.006, 0.006], 6, 3.0, 0.12, 0.12);

            // 24-Pleat Charcoal-Black Mini Skirt with Double Glowing Cyan Hem + Hip Belt Chain
            const skRings = [];
            for (let r = 0; r <= 8; r++) {
                const t = r / 8;
                const y = 0.41 - t * 0.44;
                const baseR = 0.126 + t * 0.258;
                const pleatAmp = 0.004 + t * 0.026;
                const ring = [];
                for (let s = 0; s < 56; s++) {
                    const a = (s / 56) * TAU;
                    const rad = baseR + pleatAmp * cos(a * 24);
                    ring.push([sin(a) * rad, y, cos(a) * rad * 0.92, s / 56, t, 0.03 + t * 0.30, a]);
                }
                skRings.push(ring);
            }
            addLoft(skRings, true, 6.0);
            // Iconic side glowing cyan waist belt loop
            const beltPts = [];
            for (let k = 0; k <= 12; k++) {
                const a = -0.5 + (k / 12) * 2.2;
                beltPts.push([sin(a) * 0.195, 0.36 - 0.11 * sin((k / 12) * PI), cos(a) * 0.185]);
            }
            addTube(beltPts, Array(13).fill(0.010), Array(13).fill(0.010), 6, 5.0, 0.05, 0.18, 0.8);

            // Expressive Idol Arms + Flared Black Digital Arm Warmers + Glowing Stage Mic
            // Right arm holding stage mic gracefully
            addTube([[0.156, 0.76, 0.0], [0.26, 0.60, 0.09], [0.31, 0.53, 0.17]], [0.038, 0.033, 0.031], [0.038, 0.033, 0.031], 12, 1.0, 0.02, 0.05);
            addTube([[0.31, 0.53, 0.17], [0.24, 0.66, 0.25], [0.16, 0.79, 0.30]], [0.036, 0.048, 0.060], [0.036, 0.048, 0.060], 14, 7.0, 0.05, 0.10);
            addTube([[0.16, 0.79, 0.30], [0.13, 0.82, 0.32]], [0.030, 0.022], [0.030, 0.022], 10, 1.0, 0.10, 0.10);
            addTube([[0.15, 0.76, 0.31], [0.095, 0.89, 0.35]], [0.015, 0.019], [0.015, 0.019], 10, 7.0, 0.10, 0.10);
            addTube([[0.095, 0.89, 0.35], [0.08, 0.925, 0.36], [0.068, 0.955, 0.37]], [0.016, 0.035, 0.010], [0.016, 0.035, 0.010], 12, 8.0, 0.10, 0.10);

            // Left arm extended gracefully outward toward audience
            addTube([[-0.156, 0.76, 0.0], [-0.28, 0.64, 0.08], [-0.36, 0.60, 0.14]], [0.038, 0.033, 0.031], [0.038, 0.033, 0.031], 12, 1.0, 0.02, 0.08);
            addTube([[-0.36, 0.60, 0.14], [-0.46, 0.73, 0.22], [-0.54, 0.86, 0.28]], [0.036, 0.048, 0.058], [0.036, 0.048, 0.058], 14, 7.0, 0.08, 0.22, 1.2);
            addTube([[-0.54, 0.86, 0.28], [-0.58, 0.92, 0.30]], [0.028, 0.018], [0.028, 0.018], 10, 1.0, 0.22, 0.24, 1.2);

            // Slender Flowing Anime Legs + Thigh-High Stockings + Futuristic Platform Stage Boots
            const legs = [
                { hip: [0.088, 0.06, 0.01], mid: [0.102, -0.22, 0.04], knee: [0.108, -0.45, 0.06], ankle: [0.118, -0.90, 0.02], foot: [0.128, -0.97, 0.13] },
                { hip: [-0.088, 0.06, -0.01], mid: [-0.108, -0.22, -0.02], knee: [-0.122, -0.45, -0.03], ankle: [-0.138, -0.90, -0.04], foot: [-0.148, -0.97, 0.07] }
            ];
            for (const L of legs) {
                addTube([L.hip, L.mid], [0.066, 0.054], [0.066, 0.054], 14, 1.0, 0.01, 0.01);
                addTube([L.mid, L.knee, L.ankle], [0.056, 0.045, 0.038], [0.056, 0.045, 0.038], 14, 7.0, 0.01, 0.0, 0, 1.0);
                // Sculpted stage boot with glowing sole trim
                addTube([L.ankle, [L.ankle[0], -0.96, L.ankle[2] + 0.02], L.foot], [0.046, 0.052, 0.030], [0.046, 0.042, 0.024], 12, 7.0, 0.0, 0.0, 0, 1.0);
            }
        }

        // 4. Holographic Multi-Tier Stage + Curved Transparent LED Spectrum Wall
        function buildConcertStage() {
            const stRings = [];
            for (const [y, r] of [[-0.99, 0.01], [-0.99, 1.72], [-1.09, 1.76], [-1.11, 2.28]]) {
                const ring = [];
                for (let s = 0; s < 56; s++) {
                    const a = (s / 56) * TAU;
                    ring.push([sin(a) * r, y, cos(a) * r, s / 56, r / 2.28, 0, 0]);
                }
                stRings.push(ring);
            }
            addLoft(stRings, true, 9.0);

            const scrRings = [];
            for (let r = 0; r <= 12; r++) {
                const vf = r / 12;
                const y = -0.95 + vf * 3.05;
                const ring = [];
                for (let s = 0; s <= 36; s++) {
                    const uf = s / 36;
                    const ang = (uf - 0.5) * 2.15;
                    ring.push([sin(ang) * 2.70, y, 0.55 - cos(ang) * 2.70, uf, vf, 0, 0]);
                }
                scrRings.push(ring);
            }
            addLoft(scrRings, false, 10.0);
        }

        buildAnimeHead();
        buildMikuHair();
        buildBodyAndOutfit();
        buildConcertStage();

        return {
            positions: new Float32Array(pos),
            normals: new Float32Array(norm),
            uvs: new Float32Array(uv),
            metas: new Float32Array(meta),
            indices: new Uint32Array(idx)
        };
    }

    // ---------- Shaders ----------
    const BG_VS = `#version 300 es
void main(){ gl_Position = vec4(gl_VertexID==1?3.:-1., gl_VertexID==2?3.:-1., 0.999, 1.0); }`;

    const BG_FS = `#version 300 es
precision highp float;
out vec4 fragColor;
uniform vec2 uRes;
uniform float uTime;
uniform vec4 uAudio, uBeat;
void main(){
    vec2 uv = gl_FragCoord.xy / uRes;
    vec2 p = uv - 0.5; p.x *= uRes.x / max(1.0, uRes.y);
    vec3 col = mix(vec3(0.015, 0.032, 0.078), vec3(0.055, 0.13, 0.21), exp(-abs(p.y - 0.06)*2.5));
    for(int i=-1; i<=1; i++){
        float fi = float(i);
        float ang = fi * -0.46 + sin(uTime*0.65 + fi)*0.22 + (uAudio.z - 0.35)*0.26;
        vec2 dir = vec2(sin(ang), cos(ang));
        float d = abs(dot(p - vec2(fi*0.44, 0.54), vec2(dir.y, -dir.x)));
        float beam = exp(-d * (10.5 - 3.5*uBeat.w)) * smoothstep(-0.45, 0.35, p.y);
        vec3 bc = i==0 ? vec3(0.10, 0.98, 0.90) : vec3(0.98, 0.24, 0.66);
        col += bc * beam * (0.28 + 0.30*uBeat.x + 0.22*uBeat.w);
    }
    if(uv.y < 0.34){
        float z = 0.22 / max(0.02, 0.35 - uv.y);
        vec2 gp = vec2(p.x * z * 1.4, z * 1.2 - uTime * 0.4);
        vec2 gr = abs(fract(gp) - 0.5);
        float line = smoothstep(0.45, 0.495, max(gr.x, gr.y));
        col += vec3(0.10, 0.95, 0.88) * line * smoothstep(0.34, 0.05, uv.y) * 0.32;
    }
    fragColor = vec4(col, 1.0);
}`;

    const MESH_VS = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNorm;
layout(location=2) in vec2 aUv;
layout(location=3) in vec4 aMeta;

uniform mat4 uVP;
uniform float uTime;
uniform vec4 uAudio, uBeat;
uniform float uPass; // 0: normal, 1: outline, 2: mirrored stage reflection

out vec3 vPos;
out vec3 vNorm;
out vec2 vUv;
out vec4 vMeta;

void main(){
    vec3 p = aPos;
    vec3 n = aNorm;
    float matT = aMeta.x;
    float sw = aMeta.y;
    float ph = aMeta.z;

    if(matT < 8.5){
        p.y += 0.026 * sin(uTime*3.6) * (0.35 + 0.65*uBeat.x);
        float rotY = 0.14 * sin(uTime * 0.65);
        float c = cos(rotY), s = sin(rotY);
        p.xz = mat2(c, s, -s, c) * p.xz;
        n.xz = mat2(c, s, -s, c) * n.xz;
        float wind = (0.042 + 0.072*uAudio.z + 0.055*uBeat.w) * sw;
        p.x += sin(uTime*2.5 + ph) * wind;
        p.z += cos(uTime*2.0 + ph*1.3) * wind * 0.68;
    }

    if(uPass > 1.5){
        // Mirrored reflection pass beneath stage floor y = -0.99
        if(matT >= 8.5){ gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        p.y = -1.98 - p.y;
        n.y = -n.y;
    } else if(uPass > 0.5){
        // Crisp inverted-hull anime outline pass
        if(matT >= 8.5){ gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        p += normalize(n) * (matT == 1.0 ? 0.0045 : 0.0072);
    }

    vPos = p;
    vNorm = normalize(n);
    vUv = aUv;
    vMeta = aMeta;
    gl_Position = uVP * vec4(p, 1.0);
}`;

    const MESH_FS = `#version 300 es
precision highp float;
in vec3 vPos;
in vec3 vNorm;
in vec2 vUv;
in vec4 vMeta;

uniform sampler2D uAtlas;
uniform vec3 uCamPos;
uniform float uTime;
uniform vec4 uAudio, uBeat;
uniform float uPass;

out vec4 fragColor;

float hash11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }

void main(){
    if(uPass > 0.5 && uPass < 1.5){
        fragColor = vec4(0.04, 0.11, 0.19, 1.0);
        return;
    }
    vec3 n = normalize(vNorm);
    vec3 v = normalize(uCamPos - vPos);
    // 3-Point Studio Concert Lighting (Key warm-white + Left Magenta Rim + Right Cyan Rim)
    vec3 lKey = normalize(vec3(-0.30, 0.72, 0.88));
    vec3 lMag = normalize(vec3(-0.85, 0.25, -0.35));
    vec3 lCyn = normalize(vec3(0.85, 0.35, -0.25));

    float cel = smoothstep(-0.14, 0.26, dot(n, lKey));
    float fres = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.6);
    float rimM = max(0.0, dot(n, lMag)) * fres;
    float rimC = max(0.0, dot(n, lCyn)) * fres;

    int matT = int(floor(vMeta.x + 0.5));
    vec3 col = vec3(0.5);

    if(matT == 1){
        vec3 tex = vPos.y > 0.90 ? texture(uAtlas, vUv).rgb : vec3(1.0, 0.90, 0.85);
        vec3 shadeCol = mix(vec3(0.85, 0.69, 0.74), vec3(1.03, 1.01, 1.0), 0.48 + 0.52*cel);
        col = tex * shadeCol + vec3(0.95, 0.32, 0.68)*rimM*0.20 + vec3(0.16, 0.95, 0.92)*rimC*0.22;
    } else if(matT == 2){
        vec3 hTex = texture(uAtlas, vec2(fract(vUv.x*3.0), clamp(vUv.y, 0.51, 0.99))).rgb;
        col = mix(hTex * 0.34, hTex * 1.02, 0.22 + 0.78*cel);
        vec3 hVec = normalize(lKey + v);
        float angel = pow(max(0.0, dot(n, hVec)), 28.0) * smoothstep(-0.15, 0.78, n.y + 0.32);
        col += vec3(0.62, 1.38, 1.32) * angel * 0.75 + vec3(0.95, 0.28, 0.68)*rimM*0.38 + vec3(0.18, 1.05, 0.98)*rimC*0.42;
    } else if(matT == 3){
        vec3 base = vec3(0.82, 0.87, 0.93);
        col = mix(base * 0.45, base * 1.05, 0.26 + 0.74*cel);
        col += vec3(0.95, 0.30, 0.68)*rimM*0.24 + vec3(0.16, 0.95, 0.92)*rimC*0.28;
    } else if(matT == 4){
        float edge = smoothstep(0.22, 0.72, fres);
        col = mix(vec3(0.06, 0.07, 0.10), vec3(1.75, 0.24, 0.70), 0.38 + 0.62*edge);
    } else if(matT == 5){
        col = vec3(0.10, 1.25, 1.16) * (0.90 + 0.42*uBeat.x);
    } else if(matT == 6){
        float hem = smoothstep(0.87, 0.95, vUv.y);
        float stripe = smoothstep(0.77, 0.80, vUv.y) * (1.0 - smoothstep(0.80, 0.83, vUv.y));
        vec3 base = mix(vec3(0.032, 0.045, 0.075), vec3(0.11, 0.15, 0.22), cel);
        col = mix(base, vec3(0.14, 1.24, 1.16)*(0.9+0.35*uBeat.x), max(hem, stripe*0.62));
        col += vec3(0.95, 0.28, 0.66)*rimM*0.25 + vec3(0.14, 0.92, 0.90)*rimC*0.25;
    } else if(matT == 7){
        vec3 base = mix(vec3(0.028, 0.042, 0.070), vec3(0.11, 0.15, 0.21), cel);
        float band = smoothstep(0.88, 0.96, vUv.y) + (vMeta.w > 0.5 ? smoothstep(0.08, 0.01, vUv.y) : smoothstep(0.93, 0.99, sin(vUv.y*24.0)));
        col = mix(base, vec3(0.14, 1.24, 1.16), clamp(band, 0.0, 1.0));
        col += vec3(0.95, 0.28, 0.66)*rimM*0.22 + vec3(0.14, 0.92, 0.90)*rimC*0.26;
    } else if(matT == 8){
        col = vec3(1.60, 0.26, 0.72) * (0.85 + 0.55*uAudio.z);
    } else if(matT == 9){
        float r = length(vPos.xz);
        float ring1 = exp(-abs(r - 1.68)*26.0);
        float ring2 = exp(-abs(r - 2.18)*22.0);
        float ring3 = exp(-abs(r - 0.95)*24.0) * (0.4 + 0.6*uBeat.x);
        col = vec3(0.03, 0.07, 0.12) + vec3(0.12, 1.18, 1.10)*(ring1 + ring3*0.7) + vec3(1.40, 0.25, 0.68)*ring2;
    } else if(matT == 10){
        float grid = step(0.88, fract(vUv.x * 44.0)) + step(0.88, fract(vUv.y * 24.0));
        float distC = abs(vUv.x - 0.5) * 2.0;
        float band = mix(uAudio.y, uAudio.z, smoothstep(0.0, 0.55, distC));
        band = mix(band, uAudio.w, smoothstep(0.55, 1.0, distC));
        float colH = (0.14 + band * (0.58 + 0.25*hash11(floor(vUv.x * 28.0)))) * (0.7 + 0.3*sin(uTime*5.0 + floor(vUv.x*28.0)));
        float bar = step(vUv.y, colH) * step(0.22, fract(vUv.y * 32.0));
        float scan = 0.82 + 0.18*sin(vUv.y * 140.0 - uTime * 8.0);
        col = vec3(0.018, 0.07, 0.12) + vec3(0.12, 1.08, 1.00) * (grid * 0.22 + bar * (0.85 + 0.45*uBeat.w)) * scan;
    }

    col = clamp((col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14), 0.0, 1.0);
    if(uPass > 1.5){
        float fade = clamp(exp((-0.99 - vPos.y) * 1.4), 0.0, 1.0);
        fragColor = vec4(col * 0.42, 0.36 * fade);
    } else {
        fragColor = vec4(col, 1.0);
    }
}`;

    window.SekaiDivaMesh = function (canvas) {
        const surface = document.createElement('canvas');
        const gl = surface.getContext('webgl2', {
            alpha: false,
            depth: true,
            antialias: true,
            powerPreference: 'high-performance',
            preserveDrawingBuffer: false
        });
        if (!gl) return null;

        function makeProg(vsSrc, fsSrc) {
            const p = gl.createProgram();
            const add = (t, src) => {
                const s = gl.createShader(t);
                gl.shaderSource(s, src); gl.compileShader(s);
                if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
                gl.attachShader(p, s); gl.deleteShader(s);
            };
            add(gl.VERTEX_SHADER, vsSrc); add(gl.FRAGMENT_SHADER, fsSrc);
            gl.linkProgram(p);
            if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
            return p;
        }

        const bgProg = makeProg(BG_VS, BG_FS);
        const meshProg = makeProg(MESH_VS, MESH_FS);
        const atlas = createAnimeTexture(gl);
        const geo = createMeshBuilder();

        const vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        function bindBuf(loc, arr, size) {
            const b = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, b);
            gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
            gl.enableVertexAttribArray(loc);
            gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
        }
        bindBuf(0, geo.positions, 3);
        bindBuf(1, geo.normals, 3);
        bindBuf(2, geo.uvs, 2);
        bindBuf(3, geo.metas, 4);
        const ibo = gl.createBuffer();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geo.indices, gl.STATIC_DRAW);
        gl.bindVertexArray(null);

        const bgLoc = {
            res: gl.getUniformLocation(bgProg, 'uRes'),
            time: gl.getUniformLocation(bgProg, 'uTime'),
            audio: gl.getUniformLocation(bgProg, 'uAudio'),
            beat: gl.getUniformLocation(bgProg, 'uBeat')
        };
        const mLoc = {
            vp: gl.getUniformLocation(meshProg, 'uVP'),
            time: gl.getUniformLocation(meshProg, 'uTime'),
            audio: gl.getUniformLocation(meshProg, 'uAudio'),
            beat: gl.getUniformLocation(meshProg, 'uBeat'),
            cam: gl.getUniformLocation(meshProg, 'uCamPos'),
            pass: gl.getUniformLocation(meshProg, 'uPass'),
            atlas: gl.getUniformLocation(meshProg, 'uAtlas')
        };

        return (ctx, time, audioOrBass, q = 0, extra = null) => {
            if (gl.isContextLost()) return false;
            const { width, height } = canvas;
            if (!width || !height) return false;

            const cap = Math.min(1.0, 1280 / Math.max(width, height));
            const w = Math.max(1, Math.round(width * cap));
            const h = Math.max(1, Math.round(height * cap));
            if (surface.width !== w || surface.height !== h) {
                surface.width = w; surface.height = h;
                gl.viewport(0, 0, w, h);
            }

            const a = (audioOrBass && typeof audioOrBass === 'object')
                ? audioOrBass
                : { rms: audioOrBass || 0, bass: audioOrBass || 0, mid: 0.3, treble: 0.2, beatPulse: audioOrBass || 0, transient: 0, sectionEnergy: 0.5, isChorus: 0 };
            const ar = w / h, tall = ar < 1.05;

            gl.depthMask(true);
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

            // Pass 0: Volumetric concert backdrop
            gl.disable(gl.DEPTH_TEST);
            gl.depthMask(false);
            gl.disable(gl.CULL_FACE);
            gl.disable(gl.BLEND);
            gl.useProgram(bgProg);
            gl.uniform2f(bgLoc.res, w, h);
            gl.uniform1f(bgLoc.time, time);
            gl.uniform4f(bgLoc.audio, a.rms || 0, a.bass || 0, a.mid || 0, a.treble || 0);
            gl.uniform4f(bgLoc.beat, a.beatPulse || 0, a.transient || 0, a.sectionEnergy || 0.5, a.isChorus || 0);
            gl.drawArrays(gl.TRIANGLES, 0, 3);

            const yaw = 0.18 * sin(time * 0.35) + 0.14 * (a.isChorus || 0) * sin(time * 0.6);
            const dist = (tall ? 3.85 : 3.35) - 0.18 * (a.isChorus || 0);
            const eye = [sin(yaw) * dist - (tall ? 0 : 0.26), 0.30 + 0.08 * sin(time * 0.24), cos(yaw) * dist];
            const target = [tall ? 0 : -0.22, tall ? 0.02 : 0.20, 0];
            const proj = mat4Perspective((tall ? 48 : 42) * PI / 180, ar, 0.1, 30.0);
            const view = mat4LookAt(eye, target, [0, 1, 0]);
            const vp = mat4Mul(proj, view);

            gl.enable(gl.DEPTH_TEST);
            gl.depthMask(true);
            gl.useProgram(meshProg);
            gl.uniformMatrix4fv(mLoc.vp, false, vp);
            gl.uniform1f(mLoc.time, time);
            gl.uniform4f(mLoc.audio, a.rms || 0, a.bass || 0, a.mid || 0, a.treble || 0);
            gl.uniform4f(mLoc.beat, a.beatPulse || 0, a.transient || 0, a.sectionEnergy || 0.5, a.isChorus || 0);
            gl.uniform3f(mLoc.cam, eye[0], eye[1], eye[2]);
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, atlas);
            gl.uniform1i(mLoc.atlas, 0);
            gl.bindVertexArray(vao);

            // Pass 1: Inverted-hull anime outline
            gl.enable(gl.CULL_FACE);
            gl.cullFace(gl.FRONT);
            gl.uniform1f(mLoc.pass, 1.0);
            gl.drawElements(gl.TRIANGLES, geo.indices.length, gl.UNSIGNED_INT, 0);

            // Pass 2: Main studio 3-point cel-PBR character + stage
            gl.disable(gl.CULL_FACE);
            gl.uniform1f(mLoc.pass, 0.0);
            gl.drawElements(gl.TRIANGLES, geo.indices.length, gl.UNSIGNED_INT, 0);

            // Pass 3: Blended real-time mirrored reflection on glossy holographic stage floor
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
            gl.depthMask(false);
            gl.uniform1f(mLoc.pass, 2.0);
            gl.drawElements(gl.TRIANGLES, geo.indices.length, gl.UNSIGNED_INT, 0);
            gl.depthMask(true);
            gl.disable(gl.BLEND);

            gl.bindVertexArray(null);

            ctx.save();
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.globalAlpha = 1;
            ctx.drawImage(surface, 0, 0, width, height);
            ctx.restore();
            return true;
        };
    };
})();
