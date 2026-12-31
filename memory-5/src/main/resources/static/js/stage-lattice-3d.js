// SekaiMusic · Cognitra 启发 WebGL2 3D 有机晶格 / 局部能量脉冲 / 景深散景渲染引擎
// 适用于 25(日冕掠影), 30(镭射织带), 31(交错双环), 32(土星薄暮), 43(琴阶跃动), 49(镜头光圈)
// 原生硬件光栅化 (LINES + POINTS + Additive Emissive Facets)，稳跑 60–240 FPS 零卡顿。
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

    // Per-mode distinct architectural studio palette, topology type & energy colors
    const PRESETS = {
        'derived-eclipse': {
            kind: 0, // Cognitra signature dual-ring organic toroidal wireframe lattice (Monochrome Studio + Warm Amber Gold)
            bgDark: [0.16, 0.17, 0.18], bgLight: [0.56, 0.57, 0.59],
            wire: [0.06, 0.065, 0.075], glowA: [1.0, 0.68, 0.22], glowB: [1.0, 0.90, 0.56],
            ringAlpha: 0.24, camDist: 5.25, fov: 44
        },
        'derived-ribbon': {
            kind: 1, // 3 flowing 3D organic noise-displaced wireframe ribbons (Deep Indigo Studio + Cyan/Magenta Pulse)
            bgDark: [0.05, 0.08, 0.18], bgLight: [0.16, 0.26, 0.42],
            wire: [0.04, 0.10, 0.18], glowA: [0.22, 0.92, 1.0], glowB: [0.96, 0.36, 0.84],
            ringAlpha: 0.18, camDist: 4.4, fov: 46
        },
        'derived-split': {
            kind: 2, // Dual interlocking orthogonal organic wireframe rings (Architectural Slate + Coral Red & Ice Blue)
            bgDark: [0.10, 0.10, 0.14], bgLight: [0.34, 0.34, 0.40],
            wire: [0.05, 0.05, 0.07], glowA: [1.0, 0.32, 0.28], glowB: [0.24, 0.72, 1.0],
            ringAlpha: 0.22, camDist: 4.5, fov: 44
        },
        'derived-orbit': {
            kind: 3, // Planet wireframe sphere + wide Cassini-gap organic ring lattice (Deep Twilight + Warm Saturn Gold)
            bgDark: [0.04, 0.07, 0.15], bgLight: [0.18, 0.24, 0.36],
            wire: [0.06, 0.09, 0.16], glowA: [0.98, 0.74, 0.36], glowB: [0.78, 0.88, 1.0],
            ringAlpha: 0.20, camDist: 4.7, fov: 44
        },
        'derived-stairs': {
            kind: 4, // Ascending helical 3D lattice tower & harmonic steps (Dusk Violet Studio + Gilded Peach)
            bgDark: [0.09, 0.07, 0.18], bgLight: [0.28, 0.22, 0.40],
            wire: [0.07, 0.05, 0.13], glowA: [1.0, 0.64, 0.32], glowB: [1.0, 0.88, 0.54],
            ringAlpha: 0.18, camDist: 4.6, fov: 45
        },
        'derived-iris': {
            kind: 5, // 9-blade kinetic optical aperture lattice (Cool Graphite Studio + Emerald/Amber Optical Coating)
            bgDark: [0.10, 0.12, 0.14], bgLight: [0.38, 0.42, 0.45],
            wire: [0.05, 0.06, 0.07], glowA: [0.32, 0.96, 0.88], glowB: [1.0, 0.78, 0.34],
            ringAlpha: 0.28, camDist: 5.05, fov: 42
        }
    };

    // Build organic triangulated wireframe lattice + glowing nodes + bokeh sprites
    function buildLatticeGeometry(kind) {
        const verts = [];   // [x, y, z, layerId, anglePhase, seed] (6 floats per vertex)
        const lineIdx = []; // pairs for gl.LINES
        const triIdx = [];  // triples for gl.TRIANGLES (additive glowing facets when energy wave passes)

        const hash = n => { const s = sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
        const addGrid = (U, V, closedU, closedV, fn) => {
            const base = verts.length / 6;
            for (let i = 0; i < U; i++) {
                for (let j = 0; j < V; j++) {
                    const [x, y, z, layer, phase] = fn(i / (closedU ? U : U - 1), j / (closedV ? V : V - 1), i, j);
                    verts.push(x, y, z, layer, phase, hash(base + i * V + j));
                }
            }
            const uMax = closedU ? U : U - 1;
            const vMax = closedV ? V : V - 1;
            for (let i = 0; i < uMax; i++) {
                const inx = (i + 1) % U;
                for (let j = 0; j < vMax; j++) {
                    const jnx = (j + 1) % V;
                    const a = base + i * V + j;
                    const b = base + inx * V + j;
                    const c = base + inx * V + jnx;
                    const d = base + i * V + jnx;
                    // Triangulated wireframe edges (organic web look!)
                    lineIdx.push(a, b, b, c, a, c, a, d);
                    // Every 2nd quad also gets a subtle glowing facet candidate
                    if ((i + j) % 2 === 0) triIdx.push(a, b, c);
                    else triIdx.push(a, c, d);
                }
            }
        };

        if (kind === 0) {
            // Cognitra signature: Dense inner core torus + jagged noise-displaced outer toroidal web
            addGrid(52, 14, true, true, (u, v) => {
                const a = u * TAU, b = v * TAU;
                const jitter = 0.24 * sin(a * 5 + b * 2) + 0.14 * cos(a * 9 - b * 3);
                const R = 1.48 + jitter, r = 0.36 + 0.12 * sin(a * 7 + b * 2);
                return [(R + r * cos(b)) * cos(a), (R + r * cos(b)) * sin(a), r * sin(b) * 1.15, 0, a];
            });
            addGrid(38, 10, true, true, (u, v) => {
                const a = u * TAU, b = v * TAU;
                const R = 0.78 + 0.14 * cos(a * 4 - b * 2), r = 0.24 + 0.08 * sin(a * 6 + b);
                return [(R + r * cos(b)) * cos(a), (R + r * cos(b)) * sin(a), r * sin(b) * 1.3, 1, a + 1.5];
            });
        } else if (kind === 1) {
            // 3 flowing organic wireframe ribbons sweeping across 3D space
            for (let k = 0; k < 3; k++) {
                addGrid(54, 10, false, false, (u, v) => {
                    const x = (u - 0.5) * 4.6;
                    const w = (v - 0.5) * 0.92;
                    const twist = x * 0.9 + k * 2.1;
                    const y = sin(x * 1.2 + k * 1.8) * 0.65 + w * cos(twist);
                    const z = cos(x * 0.85 - k * 1.3) * 0.55 + w * sin(twist);
                    return [x, y, z, k % 2, u * TAU + k * 2.0];
                });
            }
        } else if (kind === 2) {
            // Two interlocking orthogonal organic rings (Coral Red vs Ice Blue)
            for (let k = 0; k < 2; k++) {
                const s = k === 0 ? -1 : 1;
                addGrid(48, 12, true, true, (u, v) => {
                    const a = u * TAU, b = v * TAU;
                    const R = 1.25 + 0.18 * sin(a * 6 + b * 2), r = 0.30 + 0.09 * cos(a * 8 - b);
                    let x = (R + r * cos(b)) * cos(a), y = (R + r * cos(b)) * sin(a), z = r * sin(b);
                    // Tilt orthogonally
                    const tilt = s * 0.68;
                    const y2 = y * cos(tilt) - z * sin(tilt), z2 = y * sin(tilt) + z * cos(tilt);
                    return [x + s * 0.42, y2, z2, k, a + k * PI];
                });
            }
        } else if (kind === 3) {
            // Saturn wireframe sphere + wide tilted Cassini ring lattice
            addGrid(26, 16, true, false, (u, v) => {
                const a = u * TAU, p = (v - 0.5) * PI;
                const r = 0.78 + 0.03 * sin(a * 6) * cos(p * 4);
                return [r * cos(p) * cos(a), r * sin(p), r * cos(p) * sin(a), 1, a];
            });
            addGrid(60, 12, true, false, (u, v) => {
                const a = u * TAU;
                const rad = 1.15 + v * 1.05 + (v > 0.52 ? 0.14 : 0.0); // Cassini division gap
                let x = rad * cos(a), y = 0.08 * sin(a * 7 + v * 8), z = rad * sin(a);
                const tX = 0.52, tZ = -0.28;
                const y1 = y * cos(tX) - z * sin(tX), z1 = y * sin(tX) + z * cos(tX);
                const x2 = x * cos(tZ) - y1 * sin(tZ), y2 = x * sin(tZ) + y1 * cos(tZ);
                return [x2, y2, z1, 0, a];
            });
        } else if (kind === 4) {
            // Ascending helical lattice staircase & resonance rings
            addGrid(64, 10, false, false, (u, v) => {
                const a = u * TAU * 1.85;
                const r = 0.65 + v * 1.15 + 0.12 * sin(a * 4 + v * 6);
                const y = (u - 0.5) * 2.75 + 0.08 * cos(v * 6);
                return [r * cos(a), y, r * sin(a), u > 0.5 ? 1 : 0, a];
            });
        } else {
            // 9-blade kinetic optical aperture lattice
            for (let b = 0; b < 9; b++) {
                const baseA = (b / 9) * TAU;
                addGrid(14, 7, false, false, (u, v) => {
                    const a = baseA + u * 0.72 + v * 0.18;
                    const r = 0.58 + v * 1.25 + 0.08 * sin(u * PI * 3);
                    const z = (b % 2 ? 0.12 : -0.12) + 0.16 * sin(u * PI) * (v - 0.5);
                    return [r * cos(a), r * sin(a), z, b % 2, baseA + u * 1.2];
                });
            }
        }

        // Add floating depth-of-field bokeh orbs around the lattice (64 foreground/background soft orbs)
        const bokeh = []; // [x, y, z, size, phase, colorMix]
        for (let i = 0; i < 64; i++) {
            const a = hash(i * 3.1) * TAU;
            const r = 0.8 + hash(i * 7.7) * 1.85;
            const z = (hash(i * 11.3) - 0.45) * 2.8;
            const sz = 8.0 + hash(i * 17.9) * 32.0;
            bokeh.push(cos(a) * r, sin(a) * r * 0.85, z, sz, hash(i * 23.1) * TAU, hash(i * 29.3));
        }

        return {
            verts: new Float32Array(verts),
            lineIdx: new Uint32Array(lineIdx),
            triIdx: new Uint32Array(triIdx),
            bokeh: new Float32Array(bokeh),
            vertCount: verts.length / 6,
            bokehCount: bokeh.length / 6
        };
    }

    const BG_VS = `#version 300 es
void main(){ gl_Position = vec4(gl_VertexID==1?3.:-1., gl_VertexID==2?3.:-1., 0.999, 1.0); }`;

    const BG_FS = `#version 300 es
precision highp float;
out vec4 fragColor;
uniform vec2 uRes;
uniform float uTime, uRingAlpha;
uniform vec3 uBgDark, uBgLight, uGlowA;
uniform vec4 uAudio, uBeat;

void main(){
    vec2 uv = gl_FragCoord.xy / uRes;
    float ar = uRes.x / max(1.0, uRes.y);
    vec2 p = (uv - 0.5) * vec2(ar, 1.0);

    // Architectural studio radial lighting gradient (Cognitra aesthetic: subtle asymmetric studio falloff)
    float lit = smoothstep(1.25, 0.05, length(p - vec2(0.28, 0.14)));
    vec3 col = mix(uBgDark, uBgLight, lit * 0.88 + 0.12);

    // Delicate concentric hairline framing rings
    float r = length(p);
    float ring1 = smoothstep(0.0024, 0.0005, abs(r - 0.34));
    float ring2 = smoothstep(0.0020, 0.0004, abs(r - 0.48));
    float ring3 = smoothstep(0.0018, 0.0004, abs(r - 0.64));
    float rings = (ring1 + ring2 * 0.8 + ring3 * 0.55) * uRingAlpha;
    col = mix(col, vec3(0.08, 0.09, 0.11), rings);

    // Subtle warm energy core aura pulsing behind the 3D lattice with bass & chorus
    float aura = exp(-r * (2.8 - 0.6*uBeat.w)) * (0.14 + 0.16*uAudio.y + 0.12*uBeat.x);
    col += uGlowA * aura;

    // Gentle edge vignette
    col *= 1.0 - 0.24 * dot(uv - 0.5, uv - 0.5);
    fragColor = vec4(col, 1.0);
}`;

    const LAT_VS = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aInfo; // x:layerId, y:phase, z:seed

uniform mat4 uVP;
uniform float uTime, uMode; // uMode: 0=lines, 1=facets, 2=micro-points
uniform vec4 uAudio, uBeat;

out float vEnergy;
out float vLayer;
out float vDepth;
out float vSeed;

void main(){
    vec3 p = aPos;
    float layer = aInfo.x;
    float ph = aInfo.y;
    float seed = aInfo.z;

    // Organic 3D wave displacement driven by real music energy (never static!)
    float n1 = sin(p.x * 2.6 + uTime * 0.85 + seed * 6.28);
    float n2 = cos(p.y * 2.8 - uTime * 0.72 + p.z * 2.2);
    float disp = (0.08 + 0.10 * uAudio.z + 0.08 * uBeat.w) * (n1 * n2);
    p += normalize(p + vec3(0.001)) * disp;

    // Slow sculptural orbit rotation
    float rotA = uTime * (layer > 0.5 ? -0.22 : 0.16) + 0.12 * sin(uTime * 0.4);
    float c = cos(rotA), s = sin(rotA);
    p.xz = mat2(c, s, -s, c) * p.xz;
    float tilt = 0.22 * sin(uTime * 0.28);
    float ct = cos(tilt), st = sin(tilt);
    p.yz = mat2(ct, st, -st, ct) * p.yz;

    // Two traveling localized energy waves sweeping around the 3D lattice (Cognitra signature!)
    float w1 = pow(0.5 + 0.5 * cos(ph - uTime * 1.15 - p.z * 1.2), 7.0);
    float w2 = pow(0.5 + 0.5 * cos(ph + uTime * 0.85 + 2.4 + p.y * 1.4), 9.0);
    float energy = clamp((w1 * (0.85 + 0.65 * uBeat.x) + w2 * (0.70 + 0.60 * uAudio.w + 0.45 * uBeat.w)), 0.0, 1.4);

    vec4 clip = uVP * vec4(p, 1.0);
    gl_Position = clip;
    vEnergy = energy;
    vLayer = layer;
    vDepth = clamp((clip.z / max(0.1, clip.w)) * 0.5 + 0.5, 0.0, 1.0);
    vSeed = seed;

    if(uMode > 1.5){
        gl_PointSize = (2.2 + 4.8 * energy + 2.2 * uBeat.x) * (1.35 - 0.5 * vDepth);
    }
}`;

    const LAT_FS = `#version 300 es
precision highp float;
in float vEnergy;
in float vLayer;
in float vDepth;
in float vSeed;

uniform float uMode;
uniform vec3 uWire, uGlowA, uGlowB;
uniform vec4 uBeat;

out vec4 fragColor;

void main(){
    vec3 glowCol = mix(uGlowA, uGlowB, clamp(vLayer * 0.6 + vEnergy * 0.45, 0.0, 1.0));
    if(uMode < 0.5){
        // Wireframe struts: crisp dark architectural matte lines that ignite into glowing energy along wave hotspots
        float hot = smoothstep(0.28, 0.92, vEnergy);
        vec3 col = mix(uWire, glowCol * 1.55, hot);
        float alpha = mix(0.42, 0.96, hot) * (1.15 - 0.45 * vDepth);
        fragColor = vec4(col, alpha);
    } else if(uMode < 1.5){
        // Additive glowing triangular facets ONLY where the energy wave peaks!
        float hot = smoothstep(0.42, 1.05, vEnergy);
        if(hot < 0.01) discard;
        fragColor = vec4(glowCol * (0.65 + 0.55 * uBeat.x), hot * 0.36);
    } else {
        // Shimmering micro-particles clustered on lattice vertices
        float d = length(gl_PointCoord - 0.5) * 2.0;
        if(d > 1.0) discard;
        float core = exp(-d * d * 4.5);
        float hot = smoothstep(0.18, 0.85, vEnergy);
        vec3 col = mix(vec3(0.95), glowCol * 1.7, 0.65);
        fragColor = vec4(col, core * (0.20 + 0.85 * hot));
    }
}`;

    const BOKEH_VS = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aInfo; // x:size, y:phase, z:colorMix

uniform mat4 uVP;
uniform float uTime;
uniform vec4 uAudio, uBeat;

out float vColorMix;
out float vAlpha;

void main(){
    vec3 p = aPos;
    float ph = aInfo.y;
    p.y += sin(uTime * 0.45 + ph) * 0.28;
    p.x += cos(uTime * 0.35 + ph * 1.3) * 0.22;
    vec4 clip = uVP * vec4(p, 1.0);
    gl_Position = clip;
    float zNorm = clamp(clip.z / max(0.1, clip.w), 0.0, 1.0);
    // Larger soft out-of-focus bokeh orbs when closer to foreground or far background
    float dof = 0.65 + 1.35 * abs(zNorm - 0.65);
    gl_PointSize = aInfo.x * dof * (0.85 + 0.35 * uAudio.x + 0.25 * uBeat.w);
    vColorMix = aInfo.z;
    vAlpha = 0.16 + 0.22 * (0.5 + 0.5 * sin(uTime * 1.6 + ph)) * (0.7 + 0.4 * uBeat.w);
}`;

    const BOKEH_FS = `#version 300 es
precision highp float;
in float vColorMix;
in float vAlpha;
uniform vec3 uGlowA, uGlowB;
out vec4 fragColor;
void main(){
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if(d > 1.0) discard;
    // Soft optical bokeh disc with gentle edge ring
    float disc = smoothstep(1.0, 0.25, d) * (0.75 + 0.25 * smoothstep(0.55, 0.85, d));
    vec3 col = mix(uGlowA, uGlowB, vColorMix);
    fragColor = vec4(col, disc * vAlpha);
}`;

    window.SekaiLattice3D = function (canvas, mode) {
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
        const latProg = makeProg(LAT_VS, LAT_FS);
        const bokProg = makeProg(BOKEH_VS, BOKEH_FS);
        const geo = buildLatticeGeometry(preset.kind);

        // Lattice VAO
        const latVao = gl.createVertexArray();
        gl.bindVertexArray(latVao);
        const vbo = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
        gl.bufferData(gl.ARRAY_BUFFER, geo.verts, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
        gl.enableVertexAttribArray(1);
        gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
        const lineIbo = gl.createBuffer();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, lineIbo);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geo.lineIdx, gl.STATIC_DRAW);
        const triIbo = gl.createBuffer();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triIbo);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geo.triIdx, gl.STATIC_DRAW);

        // Bokeh VAO
        const bokVao = gl.createVertexArray();
        gl.bindVertexArray(bokVao);
        const bbo = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, bbo);
        gl.bufferData(gl.ARRAY_BUFFER, geo.bokeh, gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
        gl.enableVertexAttribArray(1);
        gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
        gl.bindVertexArray(null);

        const bgU = {
            res: gl.getUniformLocation(bgProg, 'uRes'),
            time: gl.getUniformLocation(bgProg, 'uTime'),
            ringA: gl.getUniformLocation(bgProg, 'uRingAlpha'),
            bgD: gl.getUniformLocation(bgProg, 'uBgDark'),
            bgL: gl.getUniformLocation(bgProg, 'uBgLight'),
            gA: gl.getUniformLocation(bgProg, 'uGlowA'),
            audio: gl.getUniformLocation(bgProg, 'uAudio'),
            beat: gl.getUniformLocation(bgProg, 'uBeat')
        };
        const latU = {
            vp: gl.getUniformLocation(latProg, 'uVP'),
            time: gl.getUniformLocation(latProg, 'uTime'),
            mode: gl.getUniformLocation(latProg, 'uMode'),
            audio: gl.getUniformLocation(latProg, 'uAudio'),
            beat: gl.getUniformLocation(latProg, 'uBeat'),
            wire: gl.getUniformLocation(latProg, 'uWire'),
            gA: gl.getUniformLocation(latProg, 'uGlowA'),
            gB: gl.getUniformLocation(latProg, 'uGlowB')
        };
        const bokU = {
            vp: gl.getUniformLocation(bokProg, 'uVP'),
            time: gl.getUniformLocation(bokProg, 'uTime'),
            audio: gl.getUniformLocation(bokProg, 'uAudio'),
            beat: gl.getUniformLocation(bokProg, 'uBeat'),
            gA: gl.getUniformLocation(bokProg, 'uGlowA'),
            gB: gl.getUniformLocation(bokProg, 'uGlowB')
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

            // Pass 0: Architectural Studio Backdrop + Hairline Concentric Rings
            gl.disable(gl.DEPTH_TEST);
            gl.depthMask(false);
            gl.disable(gl.BLEND);
            gl.useProgram(bgProg);
            gl.uniform2f(bgU.res, w, h);
            gl.uniform1f(bgU.time, time);
            gl.uniform1f(bgU.ringA, preset.ringAlpha);
            gl.uniform3fv(bgU.bgD, preset.bgDark);
            gl.uniform3fv(bgU.bgL, preset.bgLight);
            gl.uniform3fv(bgU.gA, preset.glowA);
            gl.uniform4f(bgU.audio, a.rms || 0, a.bass || 0, a.mid || 0, a.treble || 0);
            gl.uniform4f(bgU.beat, a.beatPulse || 0, a.transient || 0, a.sectionEnergy || 0.5, a.isChorus || 0);
            gl.drawArrays(gl.TRIANGLES, 0, 3);

            // Camera with smooth chorus push-in & gentle orbital sway
            const yaw = 0.26 * sin(time * 0.22);
            const dist = (tall ? preset.camDist * 1.18 : preset.camDist) - 0.35 * (a.isChorus || 0) - 0.08 * (a.beatPulse || 0);
            const eye = [sin(yaw) * dist, 0.28 * cos(time * 0.19), cos(yaw) * dist];
            const target = [0, tall ? -0.25 : 0.0, 0];
            const vp = mat4Mul(mat4Perspective(preset.fov * PI / 180, ar, 0.1, 30.0), mat4LookAt(eye, target, [0, 1, 0]));

            gl.enable(gl.BLEND);
            gl.useProgram(latProg);
            gl.uniformMatrix4fv(latU.vp, false, vp);
            gl.uniform1f(latU.time, time);
            gl.uniform4f(latU.audio, a.rms || 0, a.bass || 0, a.mid || 0, a.treble || 0);
            gl.uniform4f(latU.beat, a.beatPulse || 0, a.transient || 0, a.sectionEnergy || 0.5, a.isChorus || 0);
            gl.uniform3fv(latU.wire, preset.wire);
            gl.uniform3fv(latU.gA, preset.glowA);
            gl.uniform3fv(latU.gB, preset.glowB);
            gl.bindVertexArray(latVao);

            // Pass 1: Crisp architectural wireframe web (standard alpha blend)
            gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
            gl.uniform1f(latU.mode, 0.0);
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, lineIbo);
            gl.drawElements(gl.LINES, geo.lineIdx.length, gl.UNSIGNED_INT, 0);

            // Pass 2: Additive glowing facets along localized energy waves
            gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
            gl.uniform1f(latU.mode, 1.0);
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, triIbo);
            gl.drawElements(gl.TRIANGLES, geo.triIdx.length, gl.UNSIGNED_INT, 0);

            // Pass 3: Additive shimmering vertex micro-particles
            gl.uniform1f(latU.mode, 2.0);
            gl.drawArrays(gl.POINTS, 0, geo.vertCount);

            // Pass 4: Out-of-focus Depth-of-Field Bokeh Orbs
            gl.useProgram(bokProg);
            gl.uniformMatrix4fv(bokU.vp, false, vp);
            gl.uniform1f(bokU.time, time);
            gl.uniform4f(bokU.audio, a.rms || 0, a.bass || 0, a.mid || 0, a.treble || 0);
            gl.uniform4f(bokU.beat, a.beatPulse || 0, a.transient || 0, a.sectionEnergy || 0.5, a.isChorus || 0);
            gl.uniform3fv(bokU.gA, preset.glowA);
            gl.uniform3fv(bokU.gB, preset.glowB);
            gl.bindVertexArray(bokVao);
            gl.drawArrays(gl.POINTS, 0, geo.bokehCount);

            gl.bindVertexArray(null);
            gl.disable(gl.BLEND);

            ctx.save();
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.globalAlpha = 1;
            ctx.drawImage(surface, 0, 0, width, height);
            ctx.restore();
            return true;
        };
    };
})();
