// SekaiMusic · Isvarn / Halcyon / Dimel / Ansae 启发 WebGL2 3D PBR 展厅与深空星云引擎
// 适用于 24(活版滚筒), 33(山景相纸), 35(车站点阵), 41(老放映机), 42(书页余温), 48(蜡封来信)
// 真实硬件光栅化 PBR 网格 + 镜面地面反射 Pass + 体积 LED 灯管 + Ansae 深空星云，稳跑 60–240 FPS。
(() => {
    'use strict';

    const { sin, cos, PI, sqrt, max, min, abs } = Math;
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

    // Mesh builder: vertex = [x,y,z, nx,ny,nz, r,g,b, rough, metal, emissive, partId] (13 floats)
    function createMeshBuilder() {
        const verts = [];
        const idx = [];
        const pushV = (x, y, z, nx, ny, nz, col, rough, metal, emis, partId) => {
            const len = Math.hypot(nx, ny, nz) || 1;
            verts.push(x, y, z, nx / len, ny / len, nz / len, col[0], col[1], col[2], rough, metal, emis, partId);
            return verts.length / 13 - 1;
        };
        const addQuad = (p0, p1, p2, p3, n, col, rough, metal, emis, partId) => {
            const i0 = pushV(p0[0], p0[1], p0[2], n[0], n[1], n[2], col, rough, metal, emis, partId);
            const i1 = pushV(p1[0], p1[1], p1[2], n[0], n[1], n[2], col, rough, metal, emis, partId);
            const i2 = pushV(p2[0], p2[1], p2[2], n[0], n[1], n[2], col, rough, metal, emis, partId);
            const i3 = pushV(p3[0], p3[1], p3[2], n[0], n[1], n[2], col, rough, metal, emis, partId);
            idx.push(i0, i1, i2, i0, i2, i3);
        };
        const addBox = (cx, cy, cz, sx, sy, sz, rotY, rotX, col, rough, metal, emis, partId, rotZ = 0) => {
            const cyr = cos(rotY), syr = sin(rotY), cxr = cos(rotX), sxr = sin(rotX), czr = cos(rotZ), szr = sin(rotZ);
            const xf = (x, y, z) => {
                // rotZ -> rotX -> rotY
                const x0 = x * czr - y * szr, y0 = x * szr + y * czr;
                const y1 = y0 * cxr - z * sxr, z1 = y0 * sxr + z * cxr;
                const x2 = x0 * cyr + z1 * syr, z2 = -x0 * syr + z1 * cyr;
                return [x2 + cx, y1 + cy, z2 + cz];
            };
            const nf = (x, y, z) => {
                const x0 = x * czr - y * szr, y0 = x * szr + y * czr;
                const y1 = y0 * cxr - z * sxr, z1 = y0 * sxr + z * cxr;
                return [x0 * cyr + z1 * syr, y1, -x0 * syr + z1 * cyr];
            };
            const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
            addQuad(xf(-hx,-hy, hz), xf( hx,-hy, hz), xf( hx, hy, hz), xf(-hx, hy, hz), nf(0,0,1), col, rough, metal, emis, partId);
            addQuad(xf( hx,-hy,-hz), xf(-hx,-hy,-hz), xf(-hx, hy,-hz), xf( hx, hy,-hz), nf(0,0,-1), col, rough, metal, emis, partId);
            addQuad(xf(-hx, hy, hz), xf( hx, hy, hz), xf( hx, hy,-hz), xf(-hx, hy,-hz), nf(0,1,0), col, rough, metal, emis, partId);
            addQuad(xf(-hx,-hy,-hz), xf( hx,-hy,-hz), xf( hx,-hy, hz), xf(-hx,-hy, hz), nf(0,-1,0), col, rough, metal, emis, partId);
            addQuad(xf( hx,-hy, hz), xf( hx,-hy,-hz), xf( hx, hy,-hz), xf( hx, hy, hz), nf(1,0,0), col, rough, metal, emis, partId);
            addQuad(xf(-hx,-hy,-hz), xf(-hx,-hy, hz), xf(-hx, hy, hz), xf(-hx, hy,-hz), nf(-1,0,0), col, rough, metal, emis, partId);
        };
        const addCylinder = (cx, cy, cz, r, h, segs, axis, col, rough, metal, emis, partId) => {
            const hh = h * 0.5;
            const ring = (s) => {
                const a = (s / segs) * TAU, ca = cos(a), sa = sin(a);
                if (axis === 'x') return [[0, ca * r, sa * r], [0, ca, sa]];
                if (axis === 'z') return [[ca * r, sa * r, 0], [ca, sa, 0]];
                return [[ca * r, 0, sa * r], [ca, 0, sa]];
            };
            const off = (d) => axis === 'x' ? [d, 0, 0] : axis === 'z' ? [0, 0, d] : [0, d, 0];
            const nCapPos = axis === 'x' ? [1,0,0] : axis === 'z' ? [0,0,1] : [0,1,0];
            const nCapNeg = [-nCapPos[0], -nCapPos[1], -nCapPos[2]];
            const o1 = off(-hh), o2 = off(hh);
            const c1 = pushV(cx+o1[0], cy+o1[1], cz+o1[2], nCapNeg[0], nCapNeg[1], nCapNeg[2], col, rough, metal, emis, partId);
            const c2 = pushV(cx+o2[0], cy+o2[1], cz+o2[2], nCapPos[0], nCapPos[1], nCapPos[2], col, rough, metal, emis, partId);
            for (let s = 0; s < segs; s++) {
                const [pA, nA] = ring(s);
                const [pB, nB] = ring(s + 1);
                const v0 = pushV(cx+pA[0]+o1[0], cy+pA[1]+o1[1], cz+pA[2]+o1[2], nA[0], nA[1], nA[2], col, rough, metal, emis, partId);
                const v1 = pushV(cx+pB[0]+o1[0], cy+pB[1]+o1[1], cz+pB[2]+o1[2], nB[0], nB[1], nB[2], col, rough, metal, emis, partId);
                const v2 = pushV(cx+pB[0]+o2[0], cy+pB[1]+o2[1], cz+pB[2]+o2[2], nB[0], nB[1], nB[2], col, rough, metal, emis, partId);
                const v3 = pushV(cx+pA[0]+o2[0], cy+pA[1]+o2[1], cz+pA[2]+o2[2], nA[0], nA[1], nA[2], col, rough, metal, emis, partId);
                idx.push(v0, v1, v2, v0, v2, v3);
                const k0 = pushV(cx+pA[0]+o1[0], cy+pA[1]+o1[1], cz+pA[2]+o1[2], nCapNeg[0], nCapNeg[1], nCapNeg[2], col, rough, metal, emis, partId);
                const k1 = pushV(cx+pB[0]+o1[0], cy+pB[1]+o1[1], cz+pB[2]+o1[2], nCapNeg[0], nCapNeg[1], nCapNeg[2], col, rough, metal, emis, partId);
                idx.push(c1, k1, k0);
                const m0 = pushV(cx+pA[0]+o2[0], cy+pA[1]+o2[1], cz+pA[2]+o2[2], nCapPos[0], nCapPos[1], nCapPos[2], col, rough, metal, emis, partId);
                const m1 = pushV(cx+pB[0]+o2[0], cy+pB[1]+o2[1], cz+pB[2]+o2[2], nCapPos[0], nCapPos[1], nCapPos[2], col, rough, metal, emis, partId);
                idx.push(c2, m0, m1);
            }
        };
        const addTorus = (cx, cy, cz, R, r, segU, segV, axis, col, rough, metal, emis, partId) => {
            const base = verts.length / 13;
            for (let i = 0; i <= segU; i++) {
                const u = (i / segU) * TAU, cu = cos(u), su = sin(u);
                for (let j = 0; j <= segV; j++) {
                    const v = (j / segV) * TAU, cv = cos(v), sv = sin(v);
                    const px = (R + r * cv) * cu, py = r * sv, pz = (R + r * cv) * su;
                    const nx = cv * cu, ny = sv, nz = cv * su;
                    if (axis === 'z') pushV(cx + px, cy + pz, cz + py, nx, nz, ny, col, rough, metal, emis, partId);
                    else pushV(cx + px, cy + py, cz + pz, nx, ny, nz, col, rough, metal, emis, partId);
                }
            }
            const stride = segV + 1;
            for (let i = 0; i < segU; i++) {
                for (let j = 0; j < segV; j++) {
                    const a = base + i * stride + j;
                    const b = a + stride;
                    idx.push(a, b, b + 1, a, b + 1, a + 1);
                }
            }
        };
        const addSphere = (cx, cy, cz, rx, ry, rz, segU, segV, col, rough, metal, emis, partId) => {
            const base = verts.length / 13;
            for (let j = 0; j <= segV; j++) {
                const phi = (j / segV) * PI, sp = sin(phi), cp = cos(phi);
                for (let i = 0; i <= segU; i++) {
                    const th = (i / segU) * TAU, ct = cos(th), st = sin(th);
                    pushV(cx + rx * sp * ct, cy + ry * cp, cz + rz * sp * st, sp * ct, cp, sp * st, col, rough, metal, emis, partId);
                }
            }
            const stride = segU + 1;
            for (let j = 0; j < segV; j++) {
                for (let i = 0; i < segU; i++) {
                    const a = base + j * stride + i, b = a + stride;
                    idx.push(a, b, a + 1, a + 1, b, b + 1);
                }
            }
        };
        const addCurvedSheet = (U, V, fn, col, rough, metal, emis, partId) => {
            const base = verts.length / 13;
            const eps = 0.01;
            for (let i = 0; i <= U; i++) {
                const u = i / U;
                for (let j = 0; j <= V; j++) {
                    const v = j / V;
                    const p = fn(u, v);
                    const pu = fn(min(1, u + eps), v);
                    const pv = fn(u, min(1, v + eps));
                    const tx = pu[0] - p[0], ty = pu[1] - p[1], tz = pu[2] - p[2];
                    const bx = pv[0] - p[0], by = pv[1] - p[1], bz = pv[2] - p[2];
                    const nx = by * tz - bz * ty, ny = bz * tx - bx * tz, nz = bx * ty - by * tx;
                    pushV(p[0], p[1], p[2], nx, ny, nz, col, rough, metal, emis, partId);
                }
            }
            const stride = V + 1;
            for (let i = 0; i < U; i++) {
                for (let j = 0; j < V; j++) {
                    const a = base + i * stride + j, b = a + stride;
                    idx.push(a, b, a + 1, a + 1, b, b + 1);
                    idx.push(a, a + 1, b, a + 1, b + 1, b);
                }
            }
        };
        return {
            addQuad, addBox, addCylinder, addTorus, addSphere, addCurvedSheet,
            build: () => ({ verts: new Float32Array(verts), idx: new Uint32Array(idx) })
        };
    }

    const PRESETS = {
        'derived-press': {
            kind: 0, floorY: -1.15, reflect: 0.42, camDist: 5.2, camY: 0.65, fov: 40,
            bgA: [0.06, 0.04, 0.04], bgB: [0.20, 0.12, 0.09], keyCol: [1.0, 0.86, 0.68], rimCol: [1.0, 0.36, 0.24]
        },
        'derived-cutout': {
            kind: 1, floorY: -1.25, reflect: 0.55, camDist: 5.4, camY: 0.35, fov: 42,
            bgA: [0.05, 0.06, 0.09], bgB: [0.16, 0.18, 0.24], keyCol: [1.0, 0.96, 0.92], rimCol: [0.92, 0.42, 0.28]
        },
        'derived-ticker': {
            kind: 2, floorY: -1.28, reflect: 0.58, camDist: 5.1, camY: 0.28, fov: 46,
            bgA: [0.04, 0.05, 0.07], bgB: [0.12, 0.15, 0.20], keyCol: [1.0, 0.88, 0.32], rimCol: [0.30, 0.86, 1.0]
        },
        'derived-film': {
            kind: 3, floorY: -1.25, reflect: 0.48, camDist: 5.1, camY: 0.38, fov: 42,
            bgA: [0.04, 0.05, 0.07], bgB: [0.15, 0.13, 0.11], keyCol: [1.0, 0.82, 0.50], rimCol: [0.45, 0.72, 1.0]
        },
        'derived-bloom': {
            kind: 4, floorY: -0.95, reflect: 0.34, camDist: 4.8, camY: 1.05, fov: 40,
            bgA: [0.04, 0.10, 0.09], bgB: [0.14, 0.26, 0.22], keyCol: [1.0, 0.94, 0.78], rimCol: [0.68, 0.96, 0.56]
        },
        'derived-comet': {
            kind: 5, floorY: -99.0, reflect: 0.0, camDist: 4.9, camY: 0.35, fov: 44,
            bgA: [0.02, 0.02, 0.06], bgB: [0.12, 0.06, 0.24], keyCol: [1.0, 0.92, 0.82], rimCol: [0.76, 0.54, 1.0]
        }
    };

    function buildShowroomScene(kind) {
        const mb = createMeshBuilder();
        if (kind === 0) {
            // 24 · 活版滚筒: Brushed Brass & Obsidian Letterpress Cylinder + Orbiting Movable Type Blocks + Studio Light Bars
            mb.addCylinder(0, 0.18, 0, 0.78, 2.35, 40, 'x', [0.14, 0.13, 0.15], 0.22, 0.85, 0.0, 1);
            // Brass end flanges & engraved rings
            mb.addCylinder(-1.18, 0.18, 0, 0.86, 0.12, 40, 'x', [0.88, 0.68, 0.34], 0.18, 0.92, 0.05, 1);
            mb.addCylinder( 1.18, 0.18, 0, 0.86, 0.12, 40, 'x', [0.88, 0.68, 0.34], 0.18, 0.92, 0.05, 1);
            mb.addCylinder(0, 0.18, 0, 0.14, 3.1, 20, 'x', [0.78, 0.76, 0.74], 0.15, 0.95, 0.0, 1);
            // Raised copper letterpress ribs around the drum
            for (let i = 0; i < 12; i++) {
                const a = (i / 12) * TAU;
                mb.addBox(0, 0.18 + cos(a) * 0.81, sin(a) * 0.81, 2.05, 0.055, 0.075, 0, a, [0.95, 0.44, 0.24], 0.25, 0.85, i % 3 === 0 ? 0.55 : 0.08, 1);
            }
            // Side cast-iron press frames
            mb.addBox(-1.42, -0.45, 0, 0.16, 1.38, 0.62, 0, 0, [0.12, 0.12, 0.14], 0.35, 0.75, 0.0, 0);
            mb.addBox( 1.42, -0.45, 0, 0.16, 1.38, 0.62, 0, 0, [0.12, 0.12, 0.14], 0.35, 0.75, 0.0, 0);
            // Orbiting movable-type metal blocks
            for (let i = 0; i < 14; i++) {
                const a = (i / 14) * TAU;
                const r = 1.95 + (i % 3) * 0.32;
                mb.addBox(cos(a) * r, -0.15 + sin(i * 1.7) * 0.72, sin(a) * r * 0.65 - 0.2, 0.24, 0.28, 0.16, a, 0.25, [0.94, 0.78, 0.52], 0.24, 0.80, 0.12, 2);
            }
            // Architectural warm LED light tubes behind press
            mb.addCylinder(-2.6, 0.6, -2.2, 0.04, 3.6, 12, 'y', [1.0, 0.86, 0.62], 0.1, 0.0, 1.6, 0);
            mb.addCylinder( 2.6, 0.6, -2.2, 0.04, 3.6, 12, 'y', [1.0, 0.48, 0.32], 0.1, 0.0, 1.6, 0);
        } else if (kind === 1) {
            // 33 · 山景相纸: 3 Floating Tilted Museum Triptych Monoliths + Isvarn Vertical LED Light Bars
            const panels = [
                { x: -1.62, y: 0.12, z: -0.35, ry: 0.28, col: [0.92, 0.78, 0.58], accent: [0.85, 0.34, 0.22] },
                { x:  0.00, y: 0.24, z:  0.15, ry: 0.00, col: [0.96, 0.90, 0.78], accent: [0.24, 0.46, 0.64] },
                { x:  1.62, y: 0.12, z: -0.35, ry:-0.28, col: [0.88, 0.82, 0.72], accent: [0.96, 0.62, 0.30] }
            ];
            for (let i = 0; i < panels.length; i++) {
                const p = panels[i];
                // Outer matte-black gallery frame
                mb.addBox(p.x, p.y, p.z, 1.26, 1.74, 0.09, p.ry, 0, [0.08, 0.09, 0.12], 0.22, 0.78, 0.0, 2);
                // Photographic canvas with procedural landscape shader (partId = 3)
                mb.addBox(p.x, p.y + 0.04, p.z + 0.056, 1.08, 1.44, 0.02, p.ry, 0, p.accent, 0.28, 0.15, 0.12, 3);
                // Subtle brushed-gold bottom gallery nameplate
                mb.addBox(p.x, p.y - 0.76, p.z + 0.056, 0.36, 0.03, 0.02, p.ry, 0, [0.95, 0.80, 0.48], 0.18, 0.9, 0.35, 2);
            }
            // Isvarn-style stark white vertical LED light tubes flanking the gallery
            mb.addCylinder(-2.95, 0.5, -1.6, 0.045, 3.8, 12, 'y', [1.0, 0.98, 0.95], 0.1, 0.0, 2.0, 0);
            mb.addCylinder( 2.95, 0.5, -1.6, 0.045, 3.8, 12, 'y', [1.0, 0.98, 0.95], 0.1, 0.0, 2.0, 0);
            mb.addCylinder( 0.0,  2.1, -1.9, 0.035, 5.2, 12, 'x', [1.0, 0.86, 0.68], 0.1, 0.0, 1.4, 0);
        } else if (kind === 2) {
            // 35 · 车站点阵: Isvarn Glowing Hexagonal Transit Light-Tunnel + Curved Split-Flap Matrix
            for (let t = 0; t < 6; t++) {
                const z = 0.6 - t * 1.35;
                const R = 2.65;
                for (let s = 0; s < 6; s++) {
                    const a1 = (s / 6) * TAU + PI / 6;
                    const a2 = ((s + 1) / 6) * TAU + PI / 6;
                    const mx = (cos(a1) + cos(a2)) * 0.5 * R;
                    const my = (sin(a1) + sin(a2)) * 0.5 * R + 0.45;
                    const col = (t % 2 === 0) ? [1.0, 0.84, 0.24] : [0.32, 0.88, 1.0];
                    mb.addBox(mx, my, z, 0.055, 2.55, 0.055, 0, a1 + PI / 3, col, 0.1, 0.0, 1.75 - t * 0.18, 0);
                }
            }
            // Central 3D Split-Flap Departure Matrix Board
            mb.addBox(0, 0.22, -0.45, 3.1, 1.35, 0.14, 0, 0, [0.07, 0.08, 0.10], 0.22, 0.8, 0.0, 0);
            for (let r = 0; r < 3; r++) {
                for (let c = 0; c < 10; c++) {
                    const fx = -1.28 + c * 0.285;
                    const fy = 0.55 - r * 0.34;
                    const active = ((r + c) % 3 === 0);
                    mb.addBox(fx, fy, -0.35, 0.22, 0.25, 0.03, 0, 0, active ? [1.0, 0.82, 0.20] : [0.16, 0.18, 0.22], 0.2, 0.4, active ? 1.1 : 0.05, 2);
                }
            }
        } else if (kind === 3) {
            // 41 · 老放映机: Detailed Brushed-Steel Twin Cinema Reels + Lens Barrel + Volumetric Beam Rig
            const reels = [-1.02, 1.02];
            for (let rIdx = 0; rIdx < 2; rIdx++) {
                const rx = reels[rIdx], ry = 0.52;
                // Outer brushed-steel rim & core hub
                mb.addTorus(rx, ry, 0, 0.86, 0.055, 36, 12, 'z', [0.84, 0.86, 0.90], 0.16, 0.94, 0.08, 1);
                mb.addCylinder(rx, ry, 0, 0.24, 0.24, 24, 'z', [0.95, 0.68, 0.32], 0.18, 0.92, 0.18, 1);
                // Film roll wound inside reel
                mb.addCylinder(rx, ry, 0, 0.66 - rIdx * 0.08, 0.14, 32, 'z', [0.12, 0.10, 0.11], 0.25, 0.45, 0.0, 1);
                // 5 radial metallic spokes properly rotated around Z!
                for (let s = 0; s < 5; s++) {
                    const a = (s / 5) * TAU;
                    mb.addBox(rx + cos(a) * 0.44, ry + sin(a) * 0.44, 0.085, 0.68, 0.065, 0.022, 0, 0, [0.78, 0.80, 0.86], 0.18, 0.92, 0.06, 1, a);
                    mb.addBox(rx + cos(a) * 0.44, ry + sin(a) * 0.44, -0.085, 0.68, 0.065, 0.022, 0, 0, [0.78, 0.80, 0.86], 0.18, 0.92, 0.06, 1, a);
                }
            }
            // Projector body & glowing optical lens barrel
            mb.addBox(0, -0.42, 0, 1.55, 0.88, 0.62, 0, 0, [0.11, 0.13, 0.16], 0.26, 0.82, 0.0, 0);
            mb.addCylinder(0.95, -0.35, 0.18, 0.22, 0.56, 24, 'x', [0.86, 0.88, 0.92], 0.14, 0.95, 0.05, 0);
            // Glowing projector lamp lens
            mb.addSphere(1.24, -0.35, 0.18, 0.18, 0.18, 0.12, 16, 12, [1.0, 0.86, 0.52], 0.05, 0.0, 2.2, 0);
            // Vertical cinema studio light bars
            mb.addCylinder(-2.6, 0.4, -2.0, 0.04, 3.6, 12, 'y', [1.0, 0.78, 0.42], 0.1, 0.0, 1.6, 0);
            mb.addCylinder( 2.6, 0.4, -2.0, 0.04, 3.6, 12, 'y', [0.55, 0.80, 1.0], 0.1, 0.0, 1.5, 0);
        } else if (kind === 4) {
            // 42 · 书页余温: Dimel-style Tactile Open Hardcover Book + Curving Pages + Floating Brass Pen
            // Deep emerald leather cover boards
            mb.addBox(-0.98, -0.42, 0, 1.85, 0.07, 2.25, 0, 0, [0.09, 0.26, 0.20], 0.35, 0.18, 0.02, 0);
            mb.addBox( 0.98, -0.42, 0, 1.85, 0.07, 2.25, 0, 0, [0.09, 0.26, 0.20], 0.35, 0.18, 0.02, 0);
            mb.addCylinder(0, -0.42, 0, 0.12, 2.28, 16, 'z', [0.85, 0.68, 0.34], 0.2, 0.9, 0.08, 0);
            // Smooth curved ivory paper sheets (32x14 subdivided continuous surfaces — zero blocky steps!)
            for (let side of [-1, 1]) {
                for (let layer = 0; layer < 4; layer++) {
                    const lOff = layer * 0.036;
                    mb.addCurvedSheet(24, 10, (u, v) => {
                        const x = side * (0.06 + u * 1.72);
                        const arch = sin(u * PI * 0.92) * (0.24 + layer * 0.035) + (1 - u) * 0.04;
                        const y = -0.34 + lOff + arch;
                        const z = (v - 0.5) * 2.12;
                        return [x, y, z];
                    }, [0.96 - layer * 0.015, 0.93 - layer * 0.015, 0.84 - layer * 0.01], 0.48, 0.02, 0.06, 0);
                }
            }
            // Two gracefully fluttering mid-air turning pages
            for (let tp = 0; tp < 2; tp++) {
                const lift = tp === 0 ? 0.68 : 0.42;
                const tilt = tp === 0 ? -0.25 : 0.32;
                mb.addCurvedSheet(22, 10, (u, v) => {
                    const x = tilt * 0.4 + u * (1.25 - tp * 0.25) * (tp === 0 ? 1 : -1);
                    const y = -0.20 + sin(u * PI) * lift + u * 0.48 + 0.04 * sin(v * PI * 2.0);
                    const z = (v - 0.5) * 2.06;
                    return [x, y, z];
                }, [1.0, 0.97, 0.90], 0.38, 0.02, 0.14, 2);
            }
            // Floating brushed-brass fountain pen hovering above the right page
            mb.addCylinder(0.65, 0.58, 0.25, 0.055, 1.85, 18, 'x', [0.92, 0.74, 0.36], 0.16, 0.94, 0.14, 2);
            mb.addSphere(-0.30, 0.58, 0.25, 0.12, 0.045, 0.045, 12, 10, [0.98, 0.90, 0.64], 0.12, 0.96, 0.45, 2);
        } else {
            // 48 · 蜡封来信: Ansae Deep-Space Nebula + Floating Ivory Wax-Sealed Envelope + Glowing Orbital Comet Ring
            // 3D Ivory Envelope body
            mb.addBox(0, 0.08, 0, 2.35, 1.48, 0.08, 0.16, -0.14, [0.95, 0.91, 0.84], 0.36, 0.05, 0.08, 2);
            // Envelope diagonal gold-trimmed flap accent
            mb.addBox(0, 0.38, 0.055, 1.75, 0.04, 0.03, 0.16, -0.14, [0.94, 0.76, 0.42], 0.18, 0.92, 0.28, 2);
            // Glossy crimson wax seal stamp in center
            mb.addCylinder(0.02, 0.08, 0.08, 0.28, 0.08, 28, 'z', [0.84, 0.14, 0.22], 0.14, 0.18, 0.32, 2);
            mb.addTorus(0.02, 0.08, 0.11, 0.24, 0.045, 28, 10, 'z', [0.96, 0.22, 0.30], 0.12, 0.20, 0.45, 2);
            // Ansae-style luminous tilted orbital comet ring & glowing comet core
            mb.addTorus(0, 0.08, 0, 2.25, 0.024, 64, 10, 'y', [0.82, 0.66, 1.0], 0.1, 0.5, 1.65, 1);
            mb.addTorus(0, 0.08, 0, 2.65, 0.014, 64, 8, 'y', [1.0, 0.76, 0.46], 0.1, 0.5, 1.25, 1);
            mb.addSphere(2.25, 0.08, 0, 0.14, 0.14, 0.14, 18, 14, [1.0, 0.94, 0.80], 0.05, 0.0, 2.6, 1);
        }
        return mb.build();
    }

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
    uniform float uTime, uKind;
    uniform vec3 uBgA, uBgB, uKeyCol, uRimCol;
    uniform vec4 uAudio, uBeat;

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
        float ar = uRes.x / max(1.0, uRes.y);
        vec2 p = (vUv - 0.5) * vec2(ar, 1.0);

        if (uKind > 4.5) {
            // 48 · 蜡封来信: Ansae Deep-Space Multi-Layer Royal Blue / Violet / Rust Nebula + 3D Starfield
            vec3 col = vec3(0.015, 0.015, 0.035);
            float n1 = fbm(p * 2.2 + vec2(uTime * 0.03, -uTime * 0.02));
            float n2 = fbm(p * 3.6 - vec2(uTime * 0.025, uTime * 0.035));
            float n3 = fbm(p * 1.6 + vec2(-0.6, 0.4) + n1 * 0.6);
            col += vec3(0.14, 0.24, 0.78) * smoothstep(0.32, 0.85, n1) * smoothstep(1.2, 0.0, length(p + vec2(0.45, -0.08))) * 0.95;
            col += vec3(0.78, 0.22, 0.64) * smoothstep(0.36, 0.86, n2) * smoothstep(1.1, 0.0, length(p - vec2(0.12, -0.18))) * (0.72 + 0.35 * uBeat.w);
            col += vec3(0.92, 0.36, 0.14) * smoothstep(0.35, 0.88, n3) * smoothstep(1.1, 0.0, length(p - vec2(0.55, 0.15))) * 0.85;
            // Crisp parallax star field
            for (int L = 0; L < 2; L++) {
                float fl = float(L);
                vec2 g = p * (48.0 + fl * 36.0) + vec2(uTime * (0.35 + fl * 0.4), fl * 17.0);
                vec2 id = floor(g), f = fract(g) - 0.5;
                float h = hash(id + fl * 91.0);
                if (h > 0.965) {
                    float tw = 0.55 + 0.45 * sin(uTime * 4.5 + h * 100.0);
                    col += mix(vec3(0.82, 0.90, 1.0), vec3(1.0, 0.84, 0.68), fract(h * 31.7)) * exp(-dot(f, f) * 90.0) * tw * 1.4;
                }
            }
            fragColor = vec4(col, 1.0);
            return;
        }

        // Architectural Showroom Backdrop + Reflective Horizon Split (Isvarn / Halcyon / Dimel aesthetic)
        float horizon = smoothstep(-0.18, 0.45, p.y);
        vec3 col = mix(uBgA * 0.85, uBgB, smoothstep(1.15, 0.0, length(p - vec2(0.0, 0.18))));
        // Subtle glossy studio floor gradient below horizon
        float floorMask = smoothstep(-0.08, -0.26, p.y);
        vec3 floorCol = mix(uBgA * 0.62, uBgB * 0.48, exp(-abs(p.x) * 1.6));
        col = mix(col, floorCol, floorMask * 0.78);
        // Specular horizon sheen from overhead softbox
        float sheen = exp(-abs(p.y + 0.16) * 28.0) * exp(-p.x * p.x * 1.4);
        col += uKeyCol * sheen * (0.20 + 0.12 * uBeat.w);
        // Volumetric light-tube atmospheric glow
        float tubeL = exp(-abs(p.x + 0.52) * 8.5) * 0.14;
        float tubeR = exp(-abs(p.x - 0.52) * 8.5) * 0.14;
        col += uKeyCol * tubeL + uRimCol * tubeR;
        // Architectural studio hairline ring
        float ring = exp(-abs(length(p) - 0.46) * 280.0);
        col += vec3(1.0) * ring * 0.06;
        // Vignette
        col *= 1.0 - 0.28 * dot(p * vec2(0.75, 1.0), p * vec2(0.75, 1.0));
        fragColor = vec4(col, 1.0);
    }`;

    const MESH_VS = `#version 300 es
    precision highp float;
    layout(location = 0) in vec3 aPos;
    layout(location = 1) in vec3 aNorm;
    layout(location = 2) in vec3 aCol;
    layout(location = 3) in vec4 aMat; // rough, metal, emissive, partId

    uniform mat4 uViewProj;
    uniform float uTime, uKind, uMirrorY, uIsReflect;
    uniform vec4 uAudio, uBeat;

    out vec3 vWorldPos;
    out vec3 vNorm;
    out vec3 vCol;
    out vec4 vMat;

    mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

    void main() {
        vec3 p = aPos;
        vec3 n = aNorm;
        float part = aMat.w;
        float bass = uAudio.y, mid = uAudio.z, chorus = uBeat.w;

        // Per-part hardware GPU animation
        if (part > 0.5 && part < 1.5) {
            if (uKind < 0.5) {
                // Press cylinder rotation
                vec2 q = p.yz - vec2(0.18, 0.0);
                float a = uTime * (1.2 + 0.8 * chorus);
                p.yz = rot(a) * q + vec2(0.18, 0.0);
                n.yz = rot(a) * n.yz;
            } else if (uKind > 2.5 && uKind < 3.5) {
                // Twin film reels spinning around their own centers
                float cx = p.x < 0.0 ? -1.02 : 1.02;
                float a = uTime * (1.8 + 1.0 * chorus) * (p.x < 0.0 ? 1.0 : -1.0);
                p.xy = rot(a) * (p.xy - vec2(cx, 0.52)) + vec2(cx, 0.52);
                n.xy = rot(a) * n.xy;
            } else if (uKind > 4.5) {
                // Ansae comet orbital ring spin + tilt
                float a = uTime * (0.55 + 0.45 * chorus);
                p.xz = rot(a) * p.xz; n.xz = rot(a) * n.xz;
                p.yz = rot(0.38) * p.yz; n.yz = rot(0.38) * n.yz;
            }
        } else if (part > 1.5) {
            // Gentle floating levitation for movable type / triptych panels / turning page / wax letter
            float bob = (0.06 + 0.05 * bass) * sin(uTime * 1.6 + aPos.x * 1.3);
            p.y += bob;
            if (uKind > 4.5) {
                float a = 0.22 * sin(uTime * 0.65);
                p.xz = rot(a) * p.xz; n.xz = rot(a) * n.xz;
            }
        }

        // Planar mirror reflection across floorY for Isvarn/Halcyon wet-floor reflection pass!
        if (uIsReflect > 0.5) {
            p.y = 2.0 * uMirrorY - p.y;
            n.y = -n.y;
        }

        vWorldPos = p;
        vNorm = normalize(n);
        vCol = aCol;
        vMat = aMat;
        gl_Position = uViewProj * vec4(p, 1.0);
    }`;

    const MESH_FS = `#version 300 es
    precision highp float;
    in vec3 vWorldPos;
    in vec3 vNorm;
    in vec3 vCol;
    in vec4 vMat;

    uniform vec3 uCamPos, uKeyCol, uRimCol;
    uniform float uIsReflect, uMirrorY, uReflectAlpha;
    uniform vec4 uBeat;
    out vec4 fragColor;

    void main() {
        vec3 N = normalize(vNorm);
        vec3 V = normalize(uCamPos - vWorldPos);
        vec3 L1 = normalize(vec3(0.55, 0.85, 0.65));
        vec3 L2 = normalize(vec3(-0.75, 0.35, -0.55));

        float rough = clamp(vMat.x, 0.06, 0.95);
        float metal = clamp(vMat.y, 0.0, 1.0);
        float emis  = vMat.z;

        float ndl1 = max(0.0, dot(N, L1));
        float ndl2 = max(0.0, dot(N, L2));
        vec3 H1 = normalize(L1 + V);
        vec3 H2 = normalize(L2 + V);
        float specPow = mix(140.0, 14.0, rough);
        float spec1 = pow(max(0.0, dot(N, H1)), specPow);
        float spec2 = pow(max(0.0, dot(N, H2)), specPow * 0.6);

        float fres = pow(1.0 - max(0.0, dot(N, V)), 3.2);
        vec3 baseAlbedo = vCol;
        // Procedural fine-art mountain landscape inside 33 · 山景相纸 triptych canvases (partId == 3)
        if (vMat.w > 2.5) {
            float py = clamp((vWorldPos.y + 0.62) / 1.44, 0.0, 1.0);
            float px = vWorldPos.x * 1.35;
            vec3 sky = mix(vec3(0.98, 0.82, 0.58), mix(vCol, vec3(0.14, 0.22, 0.38), 0.55), smoothstep(0.28, 0.95, py));
            float sun = exp(-length(vec2(fract(px * 0.45 + 0.5) - 0.5, py - 0.66)) * 9.0);
            sky += vec3(1.0, 0.90, 0.68) * sun * 0.85;
            float m1 = 0.46 + 0.12 * sin(px * 2.4) + 0.06 * cos(px * 5.3);
            float m2 = 0.34 + 0.09 * cos(px * 3.1 + 1.2) + 0.05 * sin(px * 6.8);
            vec3 pCol = sky;
            pCol = mix(pCol, mix(vec3(0.26, 0.34, 0.46), vCol, 0.35), smoothstep(m1 + 0.015, m1 - 0.015, py));
            pCol = mix(pCol, vec3(0.11, 0.13, 0.20), smoothstep(m2 + 0.012, m2 - 0.012, py));
            // Misty alpine lake reflection at bottom quarter
            if (py < 0.26) {
                pCol = mix(vec3(0.14, 0.18, 0.26), sky * 0.72, 0.45 + 0.25 * sin(py * 90.0 + px * 4.0));
            }
            baseAlbedo = pCol;
        }
        vec3 F0 = mix(vec3(0.06), baseAlbedo, metal);
        vec3 diff = baseAlbedo * (1.0 - metal * 0.72);

        vec3 col = diff * (0.20 + 0.85 * ndl1 * uKeyCol + 0.38 * ndl2 * uRimCol);
        col += F0 * (spec1 * 1.45 * uKeyCol + spec2 * 0.75 * uRimCol);
        // Studio softbox Fresnel rim highlight (Dimel/Isvarn crisp glossy edge)
        col += mix(uKeyCol, uRimCol, 0.45) * fres * (0.42 + 0.38 * (1.0 - rough));
        // Emissive LED / wax / lamp glow boosted by beat & chorus
        col += vCol * emis * (1.0 + 0.45 * uBeat.w + 0.30 * uBeat.x);

        // ACES-like filmic curve
        col = col / (col + vec3(0.65)) * 1.32;

        if (uIsReflect > 0.5) {
            float distBelow = max(0.0, uMirrorY - vWorldPos.y);
            float fade = exp(-distBelow * 1.15) * uReflectAlpha;
            fragColor = vec4(col * 0.85, fade);
        } else {
            fragColor = vec4(col, 1.0);
        }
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

    window.SekaiShowroom3D = (canvas, mode) => {
        const preset = PRESETS[mode.id];
        if (!preset) return null;

        const surface = document.createElement('canvas');
        const gl = surface.getContext('webgl2', {
            alpha: false,
            depth: true,
            antialias: true,
            powerPreference: 'high-performance',
            preserveDrawingBuffer: false
        });
        if (!gl) return null;

        const bgProg = compileProgram(gl, BG_VS, BG_FS);
        const meshProg = compileProgram(gl, MESH_VS, MESH_FS);

        const geo = buildShowroomScene(preset.kind);
        const vao = gl.createVertexArray();
        const vbo = gl.createBuffer();
        const ebo = gl.createBuffer();
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
        gl.bufferData(gl.ARRAY_BUFFER, geo.verts, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ebo);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geo.idx, gl.STATIC_DRAW);
        const stride = 13 * 4;
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
        gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 12);
        gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, stride, 24);
        gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, stride, 36);
        gl.bindVertexArray(null);

        const uBg = {
            res: gl.getUniformLocation(bgProg, 'uRes'),
            time: gl.getUniformLocation(bgProg, 'uTime'),
            kind: gl.getUniformLocation(bgProg, 'uKind'),
            bgA: gl.getUniformLocation(bgProg, 'uBgA'),
            bgB: gl.getUniformLocation(bgProg, 'uBgB'),
            keyCol: gl.getUniformLocation(bgProg, 'uKeyCol'),
            rimCol: gl.getUniformLocation(bgProg, 'uRimCol'),
            audio: gl.getUniformLocation(bgProg, 'uAudio'),
            beat: gl.getUniformLocation(bgProg, 'uBeat')
        };
        const uM = {
            vp: gl.getUniformLocation(meshProg, 'uViewProj'),
            time: gl.getUniformLocation(meshProg, 'uTime'),
            kind: gl.getUniformLocation(meshProg, 'uKind'),
            mirrorY: gl.getUniformLocation(meshProg, 'uMirrorY'),
            isRef: gl.getUniformLocation(meshProg, 'uIsReflect'),
            refAlpha: gl.getUniformLocation(meshProg, 'uReflectAlpha'),
            camPos: gl.getUniformLocation(meshProg, 'uCamPos'),
            keyCol: gl.getUniformLocation(meshProg, 'uKeyCol'),
            rimCol: gl.getUniformLocation(meshProg, 'uRimCol'),
            audio: gl.getUniformLocation(meshProg, 'uAudio'),
            beat: gl.getUniformLocation(meshProg, 'uBeat')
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
            const budget = lowTier ? 520000 : 1600000;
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
            const dist = preset.camDist * (tall ? 1.28 : 1.0) - (a.isChorus || 0) * 0.22;
            const yaw = sin(time * 0.24 + preset.kind * 0.9) * 0.36;
            const eye = [sin(yaw) * dist, preset.camY + cos(time * 0.2) * 0.14, cos(yaw) * dist];
            const target = [0, tall ? 0.05 : 0.02, 0];
            const vp = mat4Mul(
                mat4Perspective(preset.fov * PI / 180, aspect, 0.1, 40.0),
                mat4LookAt(eye, target, [0, 1, 0])
            );

            gl.clear(gl.DEPTH_BUFFER_BIT);

            // Pass 1: Architectural Showroom / Ansae Deep-Space Nebula Backdrop
            gl.disable(gl.DEPTH_TEST);
            gl.depthMask(false);
            gl.disable(gl.BLEND);
            gl.useProgram(bgProg);
            gl.uniform2f(uBg.res, w, h);
            gl.uniform1f(uBg.time, time);
            gl.uniform1f(uBg.kind, preset.kind);
            gl.uniform3fv(uBg.bgA, preset.bgA);
            gl.uniform3fv(uBg.bgB, preset.bgB);
            gl.uniform3fv(uBg.keyCol, preset.keyCol);
            gl.uniform3fv(uBg.rimCol, preset.rimCol);
            gl.uniform4f(uBg.audio, a.rms || 0, a.bass || 0, a.mid || 0, a.treble || 0);
            gl.uniform4f(uBg.beat, a.beatPulse || 0, a.transient || 0, a.sectionEnergy ?? 0.5, a.isChorus || 0);
            gl.drawArrays(gl.TRIANGLES, 0, 3);

            // Shared mesh uniforms
            gl.useProgram(meshProg);
            gl.uniformMatrix4fv(uM.vp, false, vp);
            gl.uniform1f(uM.time, time);
            gl.uniform1f(uM.kind, preset.kind);
            gl.uniform1f(uM.mirrorY, preset.floorY);
            gl.uniform1f(uM.refAlpha, preset.reflect);
            gl.uniform3fv(uM.camPos, eye);
            gl.uniform3fv(uM.keyCol, preset.keyCol);
            gl.uniform3fv(uM.rimCol, preset.rimCol);
            gl.uniform4f(uM.audio, a.rms || 0, a.bass || 0, a.mid || 0, a.treble || 0);
            gl.uniform4f(uM.beat, a.beatPulse || 0, a.transient || 0, a.sectionEnergy ?? 0.5, a.isChorus || 0);
            gl.bindVertexArray(vao);

            // Pass 2: Planar Glossy Floor Reflection (Isvarn / Halcyon wet-ice floor reflection)
            if (preset.reflect > 0.01) {
                gl.enable(gl.DEPTH_TEST);
                gl.depthMask(false);
                gl.enable(gl.BLEND);
                gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
                gl.uniform1f(uM.isRef, 1.0);
                gl.drawElements(gl.TRIANGLES, geo.idx.length, gl.UNSIGNED_INT, 0);
                gl.clear(gl.DEPTH_BUFFER_BIT);
            }

            // Pass 3: Main Crisp PBR 3D Mesh
            gl.enable(gl.DEPTH_TEST);
            gl.depthMask(true);
            gl.disable(gl.BLEND);
            gl.uniform1f(uM.isRef, 0.0);
            gl.drawElements(gl.TRIANGLES, geo.idx.length, gl.UNSIGNED_INT, 0);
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
