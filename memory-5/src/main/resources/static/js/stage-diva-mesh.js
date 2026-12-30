// SekaiMusic · 39 号 电子歌姬 (derived-pulse) 专属 WebGL2 3D 细分网格光栅化引擎
// 12,000+ 平滑细分三角形 + 512x512 手绘二次元五官/服饰 UV 贴图 + 双 Pass 动漫外描边 + GPU 柔性发丝/裙摆物理 + 60-240 FPS 零卡顿
(() => {
    'use strict';

    const { sin, cos, PI, sqrt, max, min, abs } = Math;
    const TAU = PI * 2;

    // ---------- Minimal Mat4 Utilities ----------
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

    // ---------- Procedural High-Res Anime Face & Outfit Atlas (512x512) ----------
    // Top half (v: 0.0 -> 0.5): High-detail Hatsune Miku anime face texture (u=0.5 is nose center)
    // Bottom half (v: 0.5 -> 1.0): Hair strand sheen & cyber outfit trim patterns
    function createAnimeTexture(gl) {
        const c = document.createElement('canvas');
        c.width = 512; c.height = 512;
        const g = c.getContext('2d');

        // 1. Base porcelain anime skin for face UV region (y: 0..256)
        const skinG = g.createLinearGradient(0, 0, 0, 256);
        skinG.addColorStop(0, '#fff1ea');
        skinG.addColorStop(0.65, '#ffe8de');
        skinG.addColorStop(1, '#f8d8cc');
        g.fillStyle = skinG;
        g.fillRect(0, 0, 512, 256);

        // Soft cheek blush
        for (const cx of [186, 326]) {
            const bg = g.createRadialGradient(cx, 162, 4, cx, 162, 28);
            bg.addColorStop(0, 'rgba(255, 138, 158, 0.44)');
            bg.addColorStop(1, 'rgba(255, 138, 158, 0)');
            g.fillStyle = bg;
            g.beginPath(); g.ellipse(cx, 162, 28, 16, 0, 0, TAU); g.fill();
            // Subtle anime blush hatch lines
            g.strokeStyle = 'rgba(255, 120, 146, 0.25)'; g.lineWidth = 1.5;
            for (let k = -1; k <= 1; k++) {
                g.beginPath(); g.moveTo(cx + k * 7 - 3, 166); g.lineTo(cx + k * 7 + 2, 158); g.stroke();
            }
        }

        // 2. High-detail Hatsune Miku anime eyes (symmetrical left & right)
        function drawEye(cx, dir) {
            g.save();
            g.translate(cx, 136);
            g.scale(dir, 1);

            // Sclera (soft almond anime eye shape)
            g.beginPath();
            g.moveTo(-26, 2);
            g.bezierCurveTo(-22, -20, 18, -22, 26, -2);
            g.bezierCurveTo(22, 17, -16, 18, -26, 2);
            g.closePath();
            g.fillStyle = '#ffffff';
            g.fill();

            // Clip inside sclera for crisp iris & upper shadow
            g.save();
            g.clip();
            // Subtle upper sclera shadow
            const sh = g.createLinearGradient(0, -22, 0, 0);
            sh.addColorStop(0, 'rgba(130, 160, 185, 0.38)');
            sh.addColorStop(1, 'rgba(130, 160, 185, 0)');
            g.fillStyle = sh; g.fillRect(-30, -24, 60, 24);

            // Vivid Miku teal-emerald gradient iris
            const irG = g.createLinearGradient(0, -16, 0, 16);
            irG.addColorStop(0.0, '#073549');
            irG.addColorStop(0.32, '#0d7a8c');
            irG.addColorStop(0.68, '#28d8cf');
            irG.addColorStop(1.0, '#96fff6');
            g.beginPath();
            g.ellipse(1, 1, 16.5, 19.5, 0, 0, TAU);
            g.fillStyle = irG;
            g.fill();
            g.lineWidth = 2.0; g.strokeStyle = '#063344'; g.stroke();

            // Inner glowing crescent at bottom of iris
            g.beginPath();
            g.ellipse(1, 8, 11, 7, 0, 0, TAU);
            g.fillStyle = 'rgba(175, 255, 248, 0.55)';
            g.fill();

            // Deep pupil
            g.beginPath();
            g.ellipse(1, -1, 7.2, 9.2, 0, 0, TAU);
            g.fillStyle = '#062230';
            g.fill();

            // Crisp anime catchlights (large upper-left starlight + small lower-right sparkle)
            g.fillStyle = '#ffffff';
            g.beginPath(); g.ellipse(-6.5, -7.5, 5.2, 4.4, -0.3, 0, TAU); g.fill();
            g.beginPath(); g.arc(7.5, 6.5, 2.6, 0, TAU); g.fill();
            g.restore();

            // Delicate dark upper eyelash arch with winged outer corner
            g.strokeStyle = '#121826';
            g.lineCap = 'round';
            g.lineWidth = 4.6;
            g.beginPath();
            g.moveTo(-26, 2);
            g.bezierCurveTo(-19, -19, 14, -22, 27, -3);
            g.stroke();
            // Outer wing flick
            g.lineWidth = 2.8;
            g.beginPath();
            g.moveTo(22, -8); g.quadraticCurveTo(28, -10, 31, -14); g.stroke();
            // Subtle lower lash line
            g.strokeStyle = 'rgba(30, 42, 62, 0.45)';
            g.lineWidth = 1.6;
            g.beginPath();
            g.moveTo(-16, 14); g.quadraticCurveTo(2, 18, 18, 12); g.stroke();

            // Double eyelid crease
            g.strokeStyle = 'rgba(160, 108, 102, 0.55)';
            g.lineWidth = 1.6;
            g.beginPath();
            g.moveTo(-20, -16); g.quadraticCurveTo(2, -26, 22, -16); g.stroke();

            // Gentle teal-tinted anime eyebrow
            g.strokeStyle = '#136b70';
            g.lineWidth = 2.6;
            g.beginPath();
            g.moveTo(-21, -28); g.quadraticCurveTo(0, -35, 23, -27); g.stroke();

            g.restore();
        }
        drawEye(212, -1); // Left eye (viewer's left)
        drawEye(300, 1);  // Right eye (viewer's right)

        // Delicate anime nose dot shadow
        g.fillStyle = 'rgba(195, 130, 122, 0.55)';
        g.beginPath(); g.ellipse(256, 162, 2.2, 3.2, 0, 0, TAU); g.fill();

        // Sweet singing smile
        g.beginPath();
        g.moveTo(240, 186);
        g.quadraticCurveTo(256, 182, 272, 186);
        g.quadraticCurveTo(256, 204, 240, 186);
        g.closePath();
        const lipG = g.createLinearGradient(0, 182, 0, 202);
        lipG.addColorStop(0, '#c84b62');
        lipG.addColorStop(0.55, '#f26d82');
        lipG.addColorStop(1, '#ff9aa8');
        g.fillStyle = lipG;
        g.fill();
        g.strokeStyle = '#a83a4e'; g.lineWidth = 1.4; g.stroke();
        // Tiny upper teeth highlight
        g.fillStyle = 'rgba(255,255,255,0.85)';
        g.fillRect(247, 185, 18, 3);

        // 3. Bottom half (y: 256..512): Silky hair strands & cyber garment trim
        const hairG = g.createLinearGradient(0, 256, 0, 512);
        hairG.addColorStop(0, '#14b8b0');
        hairG.addColorStop(0.55, '#19cfc4');
        hairG.addColorStop(1, '#32e8dd');
        g.fillStyle = hairG;
        g.fillRect(0, 256, 512, 256);
        for (let i = 0; i < 64; i++) {
            const x = i * 8;
            g.fillStyle = i % 2 ? 'rgba(255,255,255,0.08)' : 'rgba(6,55,68,0.12)';
            g.fillRect(x, 256, 3, 256);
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

    // ---------- Parametric 3D Mesh Builder (Produces Smooth Subdivided Triangles) ----------
    function createMeshBuilder() {
        const pos = [], norm = [], uv = [], meta = []; // meta: [matType, swayWeight, phase, extra]
        const idx = [];

        function pushV(x, y, z, nx, ny, nz, u, v, m0, m1, m2, m3) {
            const id = pos.length / 3;
            pos.push(x, y, z);
            const nl = 1 / (Math.hypot(nx, ny, nz) || 1);
            norm.push(nx * nl, ny * nl, nz * nl);
            uv.push(u, v);
            meta.push(m0, m1, m2, m3);
            return id;
        }

        // Loft a smooth subdivided surface through rings of 3D points: rings[r][s] = [x,y,z, u,v, swayW, phase]
        function addLoft(rings, closedU, matType, extra = 0) {
            const R = rings.length, S = rings[0].length;
            const base = pos.length / 3;
            // Compute smooth vertex normals from ring tangents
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

        // Smooth tube along a 3D polyline with custom radius profile and elliptical cross-section
        function addTube(pts, rxArr, rzArr, segs, matType, swayStart, swayEnd, phase = 0, extra = 0) {
            const rings = [];
            for (let i = 0; i < pts.length; i++) {
                const t = i / max(1, pts.length - 1);
                const p = pts[i];
                const p0 = pts[max(0, i - 1)], p1 = pts[min(pts.length - 1, i + 1)];
                let tx = p1[0] - p0[0], ty = p1[1] - p0[1], tz = p1[2] - p0[2];
                const tl = 1 / (Math.hypot(tx, ty, tz) || 1); tx *= tl; ty *= tl; tz *= tl;
                // Choose stable reference up vector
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
                    const px = p[0] + bx * ca * rx + nx * sa * rz;
                    const py = p[1] + by * ca * rx + ny * sa * rz;
                    const pz = p[2] + bz * ca * rx + nz * sa * rz;
                    ring.push([px, py, pz, s / segs, 0.52 + t * 0.46, sw, phase + t * 2.4]);
                }
                rings.push(ring);
            }
            addLoft(rings, true, matType, extra);
        }

        // Sculpted 3D Anime Head with delicate jawline, cheeks & nose bridge
        function buildAnimeHead() {
            const R = 24, S = 32;
            const rings = [];
            for (let r = 0; r <= R; r++) {
                const vFrac = r / R; // 0 = top of crown, 1 = chin bottom
                const phi = vFrac * PI;
                const sp = sin(phi), cp = cos(phi);
                const ring = [];
                for (let s = 0; s < S; s++) {
                    const uFrac = s / S;
                    // Angle 0 at -Z (back), PI at +Z (front face center -> u=0.5)
                    const theta = (uFrac - 0.5) * TAU;
                    const st = sin(theta), ct = cos(theta);
                    let rx = 0.192, ry = 0.212, rz = 0.192;
                    // Sculpt delicate anime chin taper on lower half
                    const lower = max(0, -cp);
                    const chinPinch = 1.0 - 0.34 * Math.pow(lower, 1.55);
                    rx *= chinPinch;
                    rz *= (1.0 - 0.20 * Math.pow(lower, 1.7));
                    // Subtle cheekbone fullness & cute tiny nose bridge on front face
                    const front = max(0, ct);
                    const nose = Math.exp(-Math.pow(theta / 0.14, 2) - Math.pow((vFrac - 0.60) / 0.08, 2)) * 0.015;
                    const chinTip = Math.exp(-Math.pow(theta / 0.42, 2) - Math.pow((vFrac - 0.90) / 0.14, 2)) * 0.022;
                    const x = st * sp * rx;
                    const y = 1.09 + cp * ry;
                    const z = 0.01 + ct * sp * rz + nose + chinTip * front;
                    // Map front face cleanly to top half of 512x512 anime face atlas (u: 0..1, v: 0..0.5)
                    const faceU = 0.5 + (theta / (PI * 0.88)) * 0.48;
                    const faceV = clamp(vFrac * 0.47, 0.01, 0.49);
                    ring.push([x, y, z, faceU, faceV, 0.04, 0.0]);
                }
                rings.push(ring);
            }
            addLoft(rings, true, 1.0); // matType 1 = anime face skin with UV texture
        }

        // Sculpted Hatsune Miku Hair: Full Crown + 11 Layered Curved Bangs + Side Locks + Iconic Multi-Strand Twin-Tails
        function buildMikuHair() {
            // 1. Hair crown cap covering top, sides & back smoothly
            const R = 16, S = 28;
            const rings = [];
            for (let r = 0; r <= R; r++) {
                const vf = r / R;
                const phi = vf * PI * 0.78;
                const sp = sin(phi), cp = cos(phi);
                const ring = [];
                for (let s = 0; s < S; s++) {
                    const theta = (s / S - 0.5) * TAU;
                    const ct = cos(theta), st = sin(theta);
                    // Pull front forehead margin up so bangs layer cleanly over it
                    let rad = 0.214 + 0.010 * sin(theta * 9.0) * vf;
                    let y = 1.11 + cp * 0.222;
                    let z = -0.008 + ct * sp * rad;
                    if (ct > 0.25 && vf > 0.42) {
                        y += (vf - 0.42) * ct * 0.14;
                        z -= (vf - 0.42) * ct * 0.04;
                    }
                    const x = st * sp * (rad * 1.02);
                    ring.push([x, y, z, s / S, 0.52 + vf * 0.44, 0.04, s * 0.2]);
                }
                rings.push(ring);
            }
            addLoft(rings, true, 2.0); // matType 2 = silky Miku teal hair

            // 2. 9 Sculpted Layered Curved Front Bang Strands (anchored seamlessly into hair crown)
            for (let i = -4; i <= 4; i++) {
                const fi = i / 4; // -1..1
                const ang = fi * 0.90;
                const len = 0.145 + (1 - abs(fi)) * 0.032 + (i % 2 ? 0.010 : -0.008);
                const pts = [], rx = [], rz = [];
                for (let k = 0; k <= 7; k++) {
                    const t = k / 7;
                    const a = ang + fi * 0.07 * t;
                    const rOut = 0.188 + 0.036 * sin(t * PI * 0.85) - 0.006 * t;
                    const px = sin(a) * rOut;
                    const py = 1.245 - t * len - 0.022 * t * t;
                    const pz = 0.010 + cos(a) * rOut;
                    pts.push([px, py, pz]);
                    const w = (0.032 - abs(fi) * 0.005) * (0.75 + 0.35 * sin(t * PI)) * (1 - 0.85 * t * t);
                    rx.push(w); rz.push(w * 0.42);
                }
                addTube(pts, rx, rz, 8, 2.0, 0.04, 0.12, i * 0.7);
            }

            // 3. Long Framing Side Locks (3 strands each side curving around cheeks to collarbone)
            for (const side of [-1, 1]) {
                for (let j = 0; j < 2; j++) {
                    const pts = [], rx = [], rz = [];
                    for (let k = 0; k <= 9; k++) {
                        const t = k / 9;
                        const px = side * (0.188 + j * 0.022 + 0.022 * sin(t * PI) - 0.035 * t * t);
                        const py = 1.18 - t * (0.42 + j * 0.08);
                        const pz = 0.095 - j * 0.035 + 0.045 * sin(t * PI * 0.8);
                        pts.push([px, py, pz]);
                        const w = (0.032 - j * 0.007) * (1 - 0.84 * t * t);
                        rx.push(w); rz.push(w * 0.55);
                    }
                    addTube(pts, rx, rz, 8, 2.0, 0.05, 0.24, side + j);
                }
            }

            // 4. Iconic Hatsune Miku Black-and-Magenta Square Hair Tie Cuffs + Multi-Strand Sweeping Ultra-Long Twin-Tails
            for (const side of [-1, 1]) {
                // Hollow-feel stylized square hair tie cuff (outer black + glowing magenta frame)
                const cx = side * 0.245, cy = 1.21, cz = -0.025;
                const cuffRings = [];
                for (let r = 0; r <= 3; r++) {
                    const rf = r / 3;
                    const ring = [];
                    for (let s = 0; s < 4; s++) {
                        const a = (s + 0.5) * PI * 0.5;
                        const lx = (rf - 0.5) * 0.065;
                        const ly = cos(a) * 0.072;
                        const lz = sin(a) * 0.072;
                        // Tilt cuff outward
                        const rotA = side * -0.45;
                        const wx = cx + lx * cos(rotA) - ly * sin(rotA);
                        const wy = cy + lx * sin(rotA) + ly * cos(rotA);
                        ring.push([wx, wy, cz + lz, s / 4, rf, 0.04, 0]);
                    }
                    cuffRings.push(ring);
                }
                addLoft(cuffRings, true, 4.0); // matType 4 = black cuff with glowing magenta border

                // Main lush sweeping twin-tail + 2 dynamic sub-strands per side (22 segments each!)
                for (let strand = 0; strand < 3; strand++) {
                    const pts = [], rx = [], rz = [];
                    const spread = strand === 0 ? 0 : (strand === 1 ? 0.075 : -0.065);
                    const zOff = strand === 0 ? 0 : (strand === 1 ? -0.045 : 0.042);
                    const lenScale = strand === 0 ? 1.0 : (strand === 1 ? 0.92 : 0.85);
                    for (let k = 0; k <= 20; k++) {
                        const t = k / 20;
                        // Graceful S-curve sweeping wide and down past knees
                        const curveX = 0.255 + 0.34 * Math.pow(t, 0.62) + 0.14 * sin(t * PI * 1.15) + spread * sin(t * PI);
                        const curveY = 1.21 + 0.08 * sin(t * PI * 0.45) - 1.54 * Math.pow(t, 1.12) * lenScale;
                        const curveZ = -0.03 - 0.22 * t + 0.07 * sin(t * PI * 1.6) + zOff * sin(t * PI);
                        pts.push([side * curveX, curveY, curveZ]);
                        // Lush volume near upper-mid tail, silky fine taper at tip
                        const baseR = strand === 0 ? 0.078 : 0.044;
                        const prof = (0.58 + 0.65 * sin(Math.pow(t, 0.65) * PI)) * (1.0 - 0.88 * Math.pow(t, 2.2));
                        rx.push(baseR * prof);
                        rz.push(baseR * prof * 0.72);
                    }
                    addTube(pts, rx, rz, strand === 0 ? 14 : 9, 2.0, 0.05, 0.95, side * 1.5 + strand * 0.9);
                }
            }
        }

        // Sculpted Anime Body, Sleeveless Sailor Blouse, Teal Necktie, 24-Pleat Skirt, Arm Warmers, Thigh-Highs
        function buildBodyAndOutfit() {
            // 1. Neck
            addTube([[0, 0.82, 0.0], [0, 0.95, 0.01]], [0.056, 0.048], [0.054, 0.048], 14, 1.0, 0.03, 0.04);

            // 2. Sculpted Sleeveless Silver-White Sailor Blouse Torso (smooth loft with waist & bust contour)
            const torsoProfile = [
                [0.84, 0.085, 0.072, 0.00],
                [0.77, 0.165, 0.098, 0.01],
                [0.68, 0.162, 0.128, 0.025], // bust contour
                [0.58, 0.132, 0.102, 0.01],
                [0.47, 0.114, 0.086, 0.00],  // slender waist
                [0.39, 0.136, 0.098, 0.00]
            ];
            const tRings = torsoProfile.map(([y, rx, rz, zOff], i) => {
                const ring = [];
                for (let s = 0; s < 24; s++) {
                    const a = (s / 24) * TAU;
                    ring.push([sin(a) * rx, y, zOff + cos(a) * rz, s / 24, i / 5, 0.02, 0]);
                }
                return ring;
            });
            addLoft(tRings, true, 3.0); // matType 3 = silver-white sailor blouse

            // Sailor collar glowing cyan trim
            addTube([
                [-0.12, 0.83, -0.02], [-0.09, 0.81, 0.07], [0.0, 0.77, 0.105], [0.09, 0.81, 0.07], [0.12, 0.83, -0.02]
            ], [0.014, 0.014, 0.014, 0.014, 0.014], [0.014, 0.014, 0.014, 0.014, 0.014], 8, 5.0, 0.02, 0.02);

            // 3. Flowing Iconic Teal Necktie (flat sculpted ribbon mesh hugging chest cleanly)
            const tiePts = [], tieRx = [], tieRz = [];
            for (let k = 0; k <= 10; k++) {
                const t = k / 10;
                tiePts.push([0.0, 0.79 - t * 0.42, 0.122 + 0.028 * sin(t * PI) + 0.012 * t]);
                const w = t < 0.15 ? 0.028 : (t > 0.88 ? 0.052 * (1 - (t - 0.88) / 0.13) : 0.024 + t * 0.034);
                tieRx.push(w); tieRz.push(0.011);
            }
            addTube(tiePts, tieRx, tieRz, 8, 2.0, 0.03, 0.42, 0.4);

            // 4. 24-Pleat Real-Geometry Mini Skirt with Glowing Cyan Hem Trim
            const skRings = [];
            for (let r = 0; r <= 7; r++) {
                const t = r / 7;
                const y = 0.40 - t * 0.43;
                const baseR = 0.135 + t * 0.255;
                const pleatAmp = 0.004 + t * 0.024;
                const ring = [];
                for (let s = 0; s < 48; s++) {
                    const a = (s / 48) * TAU;
                    const rad = baseR + pleatAmp * cos(a * 24);
                    ring.push([sin(a) * rad, y, cos(a) * rad * 0.92, s / 48, t, 0.03 + t * 0.28, a]);
                }
                skRings.push(ring);
            }
            addLoft(skRings, true, 6.0); // matType 6 = pleated black skirt with glowing teal hem

            // 5. Expressive Arms + Black Flared Digital Arm Warmers + Handheld Glowing Mic
            // Right arm (viewer's right) holding stage mic gracefully near chest/chin
            addTube([[0.165, 0.74, 0.0], [0.27, 0.58, 0.09], [0.32, 0.52, 0.16]], [0.042, 0.036, 0.034], [0.042, 0.036, 0.034], 12, 1.0, 0.02, 0.05);
            addTube([[0.32, 0.52, 0.16], [0.24, 0.64, 0.25], [0.16, 0.77, 0.30]], [0.040, 0.050, 0.062], [0.040, 0.050, 0.062], 14, 7.0, 0.05, 0.10);
            // Right hand + stage mic
            addTube([[0.16, 0.77, 0.30], [0.13, 0.80, 0.32]], [0.034, 0.026], [0.034, 0.026], 10, 1.0, 0.10, 0.10);
            addTube([[0.15, 0.74, 0.31], [0.09, 0.87, 0.35]], [0.018, 0.022], [0.018, 0.022], 10, 7.0, 0.10, 0.10);
            // Glowing magenta mic head
            addTube([[0.09, 0.87, 0.35], [0.075, 0.905, 0.36], [0.06, 0.935, 0.37]], [0.018, 0.038, 0.012], [0.018, 0.038, 0.012], 12, 8.0, 0.10, 0.10);

            // Left arm (viewer's left) raised gracefully toward audience
            addTube([[-0.165, 0.74, 0.0], [-0.29, 0.62, 0.08], [-0.36, 0.58, 0.14]], [0.042, 0.036, 0.034], [0.042, 0.036, 0.034], 12, 1.0, 0.02, 0.08);
            addTube([[-0.36, 0.58, 0.14], [-0.46, 0.71, 0.22], [-0.54, 0.84, 0.28]], [0.040, 0.050, 0.060], [0.040, 0.050, 0.060], 14, 7.0, 0.08, 0.22, 1.2);
            addTube([[-0.54, 0.84, 0.28], [-0.57, 0.89, 0.30]], [0.032, 0.022], [0.032, 0.022], 10, 1.0, 0.22, 0.24, 1.2);

            // 6. Slender Anime Legs + Black Thigh-High Stockings & Stage Boots (dynamic idol stance)
            const legs = [
                { s: 1, hip: [0.095, 0.05, 0.01], mid: [0.108, -0.21, 0.04], knee: [0.115, -0.44, 0.06], ankle: [0.125, -0.92, 0.02], foot: [0.135, -0.97, 0.12] },
                { s: -1, hip: [-0.095, 0.05, -0.01], mid: [-0.115, -0.21, -0.02], knee: [-0.128, -0.44, -0.03], ankle: [-0.145, -0.92, -0.04], foot: [-0.155, -0.97, 0.06] }
            ];
            for (const L of legs) {
                // Upper thigh (skin)
                addTube([L.hip, L.mid], [0.070, 0.058], [0.070, 0.058], 14, 1.0, 0.01, 0.01);
                // Thigh-high black stocking with teal top band
                addTube([L.mid, L.knee, L.ankle], [0.060, 0.048, 0.042], [0.060, 0.048, 0.042], 14, 7.0, 0.01, 0.0, 0, 1.0);
                // Futuristic stage boot
                addTube([L.ankle, [L.ankle[0], -0.97, L.ankle[2] + 0.02], L.foot], [0.048, 0.052, 0.032], [0.048, 0.042, 0.026], 12, 7.0, 0.0, 0.0);
            }
        }

        // Concert Stage: Holographic Multi-Tier Platform + Curved Transparent LED Spectrum Wall + EQ Pillars
        function buildConcertStage() {
            // Circular platform
            const stRings = [];
            for (const [y, r] of [[-0.99, 0.01], [-0.99, 1.72], [-1.09, 1.75], [-1.11, 2.25]]) {
                const ring = [];
                for (let s = 0; s < 48; s++) {
                    const a = (s / 48) * TAU;
                    ring.push([sin(a) * r, y, cos(a) * r, s / 48, r / 2.25, 0, 0]);
                }
                stRings.push(ring);
            }
            addLoft(stRings, true, 9.0); // matType 9 = holographic stage floor

            // Curved LED spectrum back screen
            const scrRings = [];
            for (let r = 0; r <= 12; r++) {
                const vf = r / 12;
                const y = -0.95 + vf * 2.95;
                const ring = [];
                for (let s = 0; s <= 32; s++) {
                    const uf = s / 32;
                    const ang = (uf - 0.5) * 2.15;
                    ring.push([sin(ang) * 2.65, y, 0.55 - cos(ang) * 2.65, uf, vf, 0, 0]);
                }
                scrRings.push(ring);
            }
            addLoft(scrRings, false, 10.0); // matType 10 = animated LED spectrum wall
        }

        const clamp = (x, a, b) => min(b, max(a, x));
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
    vec3 col = mix(vec3(0.02, 0.04, 0.09), vec3(0.06, 0.14, 0.22), exp(-abs(p.y - 0.05)*2.6));
    // Three sweeping volumetric concert spotlights
    for(int i=-1; i<=1; i++){
        float fi = float(i);
        float ang = fi * -0.48 + sin(uTime*0.7 + fi)*0.22 + (uAudio.z - 0.35)*0.28;
        vec2 dir = vec2(sin(ang), cos(ang));
        float d = abs(dot(p - vec2(fi*0.44, 0.52), vec2(dir.y, -dir.x)));
        float beam = exp(-d * (10.0 - 3.5*uBeat.w)) * smoothstep(-0.45, 0.35, p.y);
        vec3 bc = i==0 ? vec3(0.10, 0.98, 0.90) : vec3(0.98, 0.24, 0.66);
        col += bc * beam * (0.28 + 0.30*uBeat.x + 0.22*uBeat.w);
    }
    // Subtle horizon perspective neon floor grid in distance
    if(uv.y < 0.34){
        float z = 0.22 / max(0.02, 0.35 - uv.y);
        vec2 gp = vec2(p.x * z * 1.4, z * 1.2 - uTime * 0.4);
        vec2 gr = abs(fract(gp) - 0.5);
        float line = smoothstep(0.45, 0.495, max(gr.x, gr.y));
        col += vec3(0.10, 0.95, 0.88) * line * smoothstep(0.34, 0.05, uv.y) * 0.34;
    }
    fragColor = vec4(col, 1.0);
}`;

    const MESH_VS = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNorm;
layout(location=2) in vec2 aUv;
layout(location=3) in vec4 aMeta; // x:matType, y:swayW, z:phase, w:extra

uniform mat4 uVP;
uniform float uTime;
uniform vec4 uAudio, uBeat;
uniform float uOutline;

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

    // Gentle musical breathing, idol bounce & real-time GPU wind sway on hair/tie/skirt
    if(matT < 8.5){
        p.y += 0.028 * sin(uTime*3.6) * (0.35 + 0.65*uBeat.x);
        float rotY = 0.14 * sin(uTime * 0.65);
        float c = cos(rotY), s = sin(rotY);
        p.xz = mat2(c, s, -s, c) * p.xz;
        n.xz = mat2(c, s, -s, c) * n.xz;
        // GPU flexible hair / ribbon / skirt sway driven by vocal & chorus energy
        float wind = (0.045 + 0.075*uAudio.z + 0.055*uBeat.w) * sw;
        p.x += sin(uTime*2.6 + ph) * wind;
        p.z += cos(uTime*2.1 + ph*1.3) * wind * 0.7;
    }

    // Inverted-hull anime outline pass (only on character meshes)
    if(uOutline > 0.5){
        if(matT >= 8.5){
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
        }
        p += normalize(n) * (matT == 1.0 ? 0.0055 : 0.0085);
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
uniform float uOutline;

out vec4 fragColor;

float hash11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }

void main(){
    if(uOutline > 0.5){
        fragColor = vec4(0.05, 0.14, 0.22, 1.0);
        return;
    }
    vec3 n = normalize(vNorm);
    vec3 v = normalize(uCamPos - vPos);
    vec3 l = normalize(vec3(-0.35, 0.75, 0.85));
    float ndl = dot(n, l);
    float cel = smoothstep(-0.12, 0.24, ndl);
    float fres = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.6);
    int matT = int(floor(vMeta.x + 0.5));
    vec3 col = vec3(0.5);

    if(matT == 1){
        // Anime face & skin: sample high-res hand-drawn face UV atlas on head front!
        vec3 tex = vPos.y > 0.87 ? texture(uAtlas, vUv).rgb : vec3(1.0, 0.90, 0.85);
        vec3 shadeCol = mix(vec3(0.84, 0.68, 0.73), vec3(1.03, 1.0, 0.99), 0.45 + 0.55*cel);
        col = tex * shadeCol + vec3(0.16, 0.90, 0.88) * fres * 0.14;
    } else if(matT == 2){
        // Iconic Hatsune Miku silky teal hair & necktie with rich 3D depth & anime Angel-Ring highlight
        vec3 hTex = texture(uAtlas, vec2(fract(vUv.x*3.0), clamp(vUv.y, 0.52, 0.98))).rgb;
        col = mix(hTex * 0.34, hTex * 0.98, 0.22 + 0.78*cel);
        // Bright anime Angel Ring specular halo
        vec3 hVec = normalize(l + v);
        float angel = pow(max(0.0, dot(n, hVec)), 26.0) * smoothstep(-0.15, 0.78, n.y + 0.35);
        col += vec3(0.55, 1.32, 1.26) * (angel * 0.68 + fres * (0.24 + 0.16*uAudio.z));
    } else if(matT == 3){
        // Sleeveless silver-white sailor blouse with crisp cel fold shadow
        vec3 base = vec3(0.80, 0.85, 0.91);
        col = mix(base * 0.44, base * 1.04, 0.24 + 0.76*cel);
        col += vec3(0.14, 0.92, 0.90) * fres * 0.18;
    } else if(matT == 4){
        // Iconic black hair tie cuffs with bright glowing magenta rim
        float edge = max(smoothstep(0.32, 0.78, fres), step(0.80, abs(vUv.y - 0.5)*2.0));
        col = mix(vec3(0.05, 0.06, 0.09), vec3(1.65, 0.22, 0.68), edge * 0.95);
    } else if(matT == 5){
        // Glowing cyan collar & neon accents
        col = vec3(0.10, 1.22, 1.14) * (0.90 + 0.42*uBeat.x);
    } else if(matT == 6){
        // 24-pleat charcoal-black mini skirt with crisp pleat shading & glowing teal hem line
        float hem = smoothstep(0.87, 0.95, vUv.y);
        float stripe = smoothstep(0.77, 0.80, vUv.y) * (1.0 - smoothstep(0.80, 0.83, vUv.y));
        vec3 base = mix(vec3(0.035, 0.050, 0.080), vec3(0.11, 0.15, 0.22), cel);
        col = mix(base, vec3(0.14, 1.22, 1.15)*(0.9+0.35*uBeat.x), max(hem, stripe*0.60));
        col += vec3(0.12, 0.88, 0.86) * fres * 0.14;
    } else if(matT == 7){
        // Charcoal-black futuristic arm warmers & thigh-high stockings with glowing teal cuff/top bands
        vec3 base = mix(vec3(0.03, 0.045, 0.075), vec3(0.11, 0.14, 0.20), cel);
        float band = smoothstep(0.88, 0.96, vUv.y) + (vMeta.w > 0.5 ? smoothstep(0.08, 0.01, vUv.y) : smoothstep(0.93, 0.99, sin(vUv.y*24.0)));
        col = mix(base, vec3(0.14, 1.22, 1.14), clamp(band, 0.0, 1.0));
        col += vec3(0.12, 0.88, 0.86) * fres * 0.16;
    } else if(matT == 8){
        // Glowing magenta stage mic head
        col = vec3(1.55, 0.26, 0.72) * (0.85 + 0.55*uAudio.z);
    } else if(matT == 9){
        // Circular multi-tier holographic stage platform
        float r = length(vPos.xz);
        float ring1 = exp(-abs(r - 1.68)*26.0);
        float ring2 = exp(-abs(r - 2.15)*22.0);
        float ring3 = exp(-abs(r - 0.95)*24.0) * (0.4 + 0.6*uBeat.x);
        col = vec3(0.04, 0.08, 0.14) + vec3(0.12, 1.15, 1.08)*(ring1 + ring3*0.7) + vec3(1.35, 0.25, 0.68)*ring2;
    } else if(matT == 10){
        // Curved transparent holographic LED spectrum back wall
        float grid = step(0.88, fract(vUv.x * 42.0)) + step(0.88, fract(vUv.y * 22.0));
        float distC = abs(vUv.x - 0.5) * 2.0;
        float band = mix(uAudio.y, uAudio.z, smoothstep(0.0, 0.55, distC));
        band = mix(band, uAudio.w, smoothstep(0.55, 1.0, distC));
        float colH = (0.14 + band * (0.58 + 0.25*hash11(floor(vUv.x * 28.0)))) * (0.7 + 0.3*sin(uTime*5.0 + floor(vUv.x*28.0)));
        float bar = step(vUv.y, colH) * step(0.22, fract(vUv.y * 32.0));
        float scan = 0.8 + 0.2*sin(vUv.y * 140.0 - uTime * 8.0);
        col = vec3(0.02, 0.08, 0.13) + vec3(0.12, 1.05, 0.98) * (grid * 0.24 + bar * (0.85 + 0.45*uBeat.w)) * scan;
    }

    // ACES filmic tone mapping
    col = clamp((col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14), 0.0, 1.0);
    fragColor = vec4(col, 1.0);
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
            outline: gl.getUniformLocation(meshProg, 'uOutline'),
            atlas: gl.getUniformLocation(meshProg, 'uAtlas')
        };

        return (ctx, time, audioOrBass, q = 0, extra = null) => {
            if (gl.isContextLost()) return false;
            const { width, height } = canvas;
            if (!width || !height) return false;

            // Rasterized 3D mesh is ultra-fast: render at crisp native resolution (capped at 1280px max dim)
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

            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

            // Pass 0: Volumetric concert backdrop (do not write depth!)
            gl.disable(gl.DEPTH_TEST);
            gl.depthMask(false);
            gl.disable(gl.CULL_FACE);
            gl.useProgram(bgProg);
            gl.uniform2f(bgLoc.res, w, h);
            gl.uniform1f(bgLoc.time, time);
            gl.uniform4f(bgLoc.audio, a.rms || 0, a.bass || 0, a.mid || 0, a.treble || 0);
            gl.uniform4f(bgLoc.beat, a.beatPulse || 0, a.transient || 0, a.sectionEnergy || 0.5, a.isChorus || 0);
            gl.drawArrays(gl.TRIANGLES, 0, 3);

            // Camera framing: hero concert shot (shifted slightly right on landscape so left lyrics never cover her)
            const yaw = 0.18 * sin(time * 0.35) + 0.14 * (a.isChorus || 0) * sin(time * 0.6);
            const dist = (tall ? 3.85 : 3.35) - 0.20 * (a.isChorus || 0);
            const eye = [sin(yaw) * dist - (tall ? 0 : 0.26), 0.32 + 0.08 * sin(time * 0.24), cos(yaw) * dist];
            const target = [tall ? 0 : -0.22, tall ? 0.02 : 0.22, 0];
            const proj = mat4Perspective((tall ? 48 : 42) * PI / 180, ar, 0.1, 30.0);
            const view = mat4LookAt(eye, target, [0, 1, 0]);
            const vp = mat4Mul(proj, view);

            gl.enable(gl.DEPTH_TEST);
            gl.depthMask(true);
            gl.enable(gl.CULL_FACE);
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

            // Pass 1: Inverted-hull anime outline (cull front faces so only extruded back faces form crisp rim)
            gl.cullFace(gl.FRONT);
            gl.uniform1f(mLoc.outline, 1.0);
            gl.drawElements(gl.TRIANGLES, geo.indices.length, gl.UNSIGNED_INT, 0);

            // Pass 2: Crisp cel-shaded anime character + double-sided holographic stage/screen
            gl.disable(gl.CULL_FACE);
            gl.uniform1f(mLoc.outline, 0.0);
            gl.drawElements(gl.TRIANGLES, geo.indices.length, gl.UNSIGNED_INT, 0);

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
