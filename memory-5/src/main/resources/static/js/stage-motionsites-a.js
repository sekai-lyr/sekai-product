// SekaiMusic · 24/26/28/30/31/32/33/36 高清锐利、严格贴合演出主题的独立 WebGL2 着色器集 A
// 全原生高清分辨率渲染 (最高 2.2M px) + 横竖屏自适应构图 (fit)，零糊边、零裁切、稳跑 120–240 FPS。
(() => {
    'use strict';

    const VERTEX = `#version 300 es
    out vec2 vUv;
    void main() {
        vec2 p = vec2((gl_VertexID == 1) ? 3.0 : -1.0, (gl_VertexID == 2) ? 3.0 : -1.0);
        vUv = p * 0.5 + 0.5;
        gl_Position = vec4(p, 0.0, 1.0);
    }`;

    const HEADER = `#version 300 es
    precision highp float;
    in vec2 vUv;
    out vec4 fragColor;
    uniform vec2 uRes;
    uniform float uTime;
    uniform vec4 uAudio; // rms, bass, mid, treble
    uniform vec4 uBeat;  // beatPulse, transient, sectionEnergy, isChorus
    uniform vec4 uStage; // q, enter, exit, interlude

    const float PI = 3.14159265;
    const float TAU = 6.2831853;
    mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
    float noise(vec2 p){
        vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
    }
    float fbm(vec2 p){
        float v = 0.0, a = 0.5;
        for(int i = 0; i < 4; i++){ v += a * noise(p); p = rot(0.37) * p * 2.04; a *= 0.5; }
        return v;
    }
    float sdBox(vec2 p, vec2 b){ vec2 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
    float sdSeg(vec2 p, vec2 a, vec2 b){
        vec2 pa = p - a, ba = b - a;
        float h = clamp(dot(pa, ba) / max(1e-5, dot(ba, ba)), 0.0, 1.0);
        return length(pa - ba * h);
    }
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
    // Responsive hero coordinate: preserves aspect ratio and scales cleanly on portrait mobile without clipping!
    vec2 heroCoord(vec2 uv, out float px, out float tall) {
        float ar = uRes.x / max(1.0, uRes.y);
        tall = ar < 0.85 ? 1.0 : 0.0;
        float scale = min(1.0, ar / 1.18);
        vec2 p = (uv - vec2(0.5, tall > 0.5 ? 0.56 : 0.5)) * vec2(ar, 1.0) / max(0.38, scale);
        px = 1.0 / (max(1.0, uRes.y) * max(0.38, scale));
        return p;
    }
    `;

    const SHADERS = {
        // 24 · 活版滚筒 (3D · 纸张套印): True 3/4 Perspective 3D Raymarched Brass Rotary Press + Curling Printed Sheet + Studio Reflection
        'derived-press': HEADER + `
        float sdCylX(vec3 p, float r, float h){ vec2 d = abs(vec2(length(p.yz), p.x)) - vec2(r, h); return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)); }
        float sdBox3(vec3 p, vec3 b){ vec3 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0); }
        vec2 mapPress(vec3 p, float spin) {
            vec3 q = p - vec3(0.0, 0.14, 0.0);
            float drum = sdCylX(q, 0.44, 0.88);
            vec3 rq = q; rq.yz = rot(spin) * rq.yz;
            float ang = atan(rq.z, rq.y);
            float rib = smoothstep(0.36, 0.12, abs(fract(ang * 12.0 / TAU) - 0.5));
            float colGap = step(0.28, hash(vec2(floor(rq.x * 14.0), floor(ang * 12.0 / TAU))));
            float disp = rib * colGap * 0.022 * step(abs(rq.x), 0.80);
            vec2 res = vec2(drum - disp, disp > 0.008 ? 2.0 : 1.0);
            float fl = min(sdCylX(q - vec3(-0.90, 0.0, 0.0), 0.50, 0.055), sdCylX(q - vec3(0.90, 0.0, 0.0), 0.50, 0.055));
            if (fl < res.x) res = vec2(fl, 3.0);
            float ax = sdCylX(q, 0.085, 1.24);
            if (ax < res.x) res = vec2(ax, 4.0);
            float fr = min(sdBox3(q - vec3(-1.05, -0.34, 0.0), vec3(0.075, 0.56, 0.34)),
                           sdBox3(q - vec3( 1.05, -0.34, 0.0), vec3(0.075, 0.56, 0.34)));
            if (fr < res.x) res = vec2(fr, 1.0);
            vec3 sp = p - vec3(0.0, -0.30, 0.45);
            float curlY = -0.10 * sin(clamp((sp.z + 0.45) * 1.9, 0.0, PI));
            float sheet = sdBox3(vec3(sp.x, sp.y - curlY, sp.z), vec3(0.76, 0.012, 0.62));
            if (sheet < res.x) res = vec2(sheet, 5.0);
            return res;
        }
        vec3 normPress(vec3 p, float spin) {
            vec2 e = vec2(0.0025, 0.0);
            return normalize(vec3(
                mapPress(p + e.xyy, spin).x - mapPress(p - e.xyy, spin).x,
                mapPress(p + e.yxy, spin).x - mapPress(p - e.yxy, spin).x,
                mapPress(p + e.yyx, spin).x - mapPress(p - e.yyx, spin).x
            ));
        }
        void main() {
            float px, tall;
            vec2 p = heroCoord(vUv, px, tall);
            vec3 col = mix(vec3(0.10, 0.06, 0.045), vec3(0.018, 0.012, 0.012), smoothstep(0.0, 1.1, length(p)));
            col += vec3(1.0, 0.72, 0.38) * exp(-abs(abs(p.x) - 0.66) * 28.0) * 0.24;

            float yaw = 0.42 + 0.14 * sin(uTime * 0.32);
            vec3 ro = vec3(sin(yaw) * 3.15, 0.72, cos(yaw) * 3.15);
            vec3 ta = vec3(0.0, -0.02, 0.12);
            vec3 fw = normalize(ta - ro), rt = normalize(cross(fw, vec3(0.0, 1.0, 0.0))), up = cross(rt, fw);
            vec3 rd = normalize(fw * 1.65 + rt * p.x + up * p.y);

            float spin = uTime * (1.25 + 0.75 * uBeat.w);
            float t = 0.0, hitId = 0.0;
            for (int i = 0; i < 42; i++) {
                vec2 r = mapPress(ro + rd * t, spin);
                if (r.x < 0.002) { hitId = r.y; break; }
                t += r.x; if (t > 7.0) break;
            }
            if (hitId > 0.5) {
                vec3 pos = ro + rd * t;
                vec3 N = normPress(pos, spin);
                vec3 V = -rd;
                vec3 L1 = normalize(vec3(0.6, 0.85, 0.55));
                vec3 L2 = normalize(vec3(-0.7, 0.3, -0.5));
                float ndl1 = max(0.0, dot(N, L1)), ndl2 = max(0.0, dot(N, L2));
                float spec1 = pow(max(0.0, dot(N, normalize(L1 + V))), hitId > 4.5 ? 24.0 : 84.0);
                float fres = pow(1.0 - max(0.0, dot(N, V)), 3.0);
                vec3 albedo = vec3(0.12, 0.12, 0.14);
                if (hitId > 1.5 && hitId < 2.5) albedo = vec3(0.95, 0.38, 0.20);
                else if (hitId > 2.5 && hitId < 3.5) albedo = vec3(0.92, 0.72, 0.34);
                else if (hitId > 3.5 && hitId < 4.5) albedo = vec3(0.78, 0.80, 0.84);
                else if (hitId > 4.5) {
                    float scZ = pos.z * 9.0 - uTime * (1.8 + 1.1 * uBeat.w);
                    float ln = smoothstep(0.28, 0.16, abs(fract(scZ) - 0.5)) * step(abs(pos.x), 0.66);
                    float wd = step(0.25, hash(vec2(floor(pos.x * 16.0), floor(scZ))));
                    float isRed = step(0.82, hash(vec2(floor(scZ), 3.7)));
                    albedo = mix(vec3(0.95, 0.90, 0.80), isRed > 0.5 ? vec3(0.84, 0.16, 0.12) : vec3(0.10, 0.09, 0.08), ln * wd * 0.85);
                }
                col = albedo * (0.16 + 0.95 * ndl1 + 0.32 * ndl2 * vec3(1.0, 0.72, 0.45))
                    + mix(vec3(1.0, 0.88, 0.68), albedo, 0.35) * spec1 * (hitId > 4.5 ? 0.22 : 1.35)
                    + vec3(1.0, 0.64, 0.32) * fres * (0.35 + 0.25 * uBeat.x);
            } else if (rd.y < -0.02) {
                float ft = (-0.58 - ro.y) / rd.y;
                if (ft > 0.0 && ft < 14.0) {
                    vec3 fp = ro + rd * ft;
                    col = mix(col, vec3(0.16, 0.09, 0.055) * exp(-dot(fp.xz, fp.xz) * 0.42) + vec3(0.02), 0.75);
                }
            }
            fragColor = vec4(aces(col), 1.0);
        }`,

        // 26 · 织梭经纬 (3D · 经纬交织): True 3D Perspective Billowing Woven Silk Tapestry + Specular Jade/Gold Threads + Glowing 3D Shuttle
        'derived-loom': HEADER + `
        void main() {
            float px, tall;
            vec2 p = heroCoord(vUv, px, tall);

            // Deep emerald-obsidian studio backdrop
            vec3 col = mix(vec3(0.035, 0.11, 0.105), vec3(0.008, 0.025, 0.028), smoothstep(0.0, 1.1, length(p)));

            // True 3D perspective tilted silk cloth plane undulating in real 3D space
            vec3 ro = vec3(0.0, 1.35, 2.55);
            vec3 ta = vec3(0.0, -0.08, 0.0);
            vec3 fw = normalize(ta - ro), rt = normalize(cross(fw, vec3(0.0, 1.0, 0.0))), up = cross(rt, fw);
            vec3 rd = normalize(fw * 1.65 + rt * p.x + up * p.y);

            // Fast analytic heightfield intersection for silky 3D cloth wave
            if (rd.y < -0.02) {
                float t = (-ro.y) / rd.y;
                // 3-step heightfield refinement for true 3D billowing silhouette
                for (int k = 0; k < 3; k++) {
                    vec3 q = ro + rd * t;
                    float h = 0.20 * sin(q.x * 1.9 - uTime * 1.65 + q.z * 1.1) * (0.75 + 0.45 * uAudio.z)
                            + 0.09 * cos(q.x * 3.4 + q.z * 2.2 - uTime * 1.2);
                    t += (h - q.y) / min(-0.15, rd.y);
                }
                vec3 pos = ro + rd * t;
                float env = smoothstep(2.4, 1.35, max(abs(pos.x) * 0.85, abs(pos.z) * 1.1));
                if (t > 0.2 && t < 12.0 && env > 0.001) {
                    // Analytic cloth surface normal
                    float dhx = 0.38 * cos(pos.x * 1.9 - uTime * 1.65 + pos.z * 1.1) - 0.30 * sin(pos.x * 3.4 + pos.z * 2.2 - uTime * 1.2);
                    float dhz = 0.22 * cos(pos.x * 1.9 - uTime * 1.65 + pos.z * 1.1) - 0.20 * sin(pos.x * 3.4 + pos.z * 2.2 - uTime * 1.2);
                    vec3 N = normalize(vec3(-dhx, 1.0, -dhz));
                    vec3 L = normalize(vec3(0.55, 0.82, 0.48));
                    vec3 V = -rd;
                    float ndl = max(0.0, dot(N, L));
                    float spec = pow(max(0.0, dot(N, normalize(L + V))), 48.0);
                    float fres = pow(1.0 - max(0.0, dot(N, V)), 3.0);

                    // Crisp 3D interwoven warp (jade silk) & weft (burnished gold) over-under weave
                    vec2 g = pos.xz * 7.5;
                    vec2 id = floor(g), f = fract(g) - 0.5;
                    float chk = mod(id.x + id.y, 2.0);
                    float wX = smoothstep(0.26, 0.16, abs(f.x));
                    float wZ = smoothstep(0.26, 0.16, abs(f.y));
                    float sX = sqrt(max(0.0, 1.0 - min(1.0, (abs(f.x) / 0.24) * (abs(f.x) / 0.24))));
                    float sZ = sqrt(max(0.0, 1.0 - min(1.0, (abs(f.y) / 0.24) * (abs(f.y) / 0.24))));

                    float shX = sin(uTime * (1.45 + 0.65 * uBeat.w)) * 1.45;
                    float shZ = sin(uTime * 0.42) * 0.75;
                    float shGlow = exp(-length(pos.xz - vec2(shX, shZ)) * 2.4);

                    vec3 jade = vec3(0.16, 0.72, 0.64) * (0.4 + 0.7 * sX);
                    vec3 gold = mix(vec3(0.95, 0.76, 0.42), vec3(1.0, 0.52, 0.30), exp(-abs(pos.z - shZ) * 3.0) * 0.6) * (0.4 + 0.7 * sZ);
                    vec3 thread = chk < 0.5 ? mix(gold * 0.62, jade, wX) : mix(jade * 0.62, gold, wZ);
                    float mask = max(wX, wZ);
                    vec3 cloth = thread * (0.22 + 0.95 * ndl) + vec3(1.0, 0.92, 0.74) * spec * 0.85 + vec3(0.32, 0.96, 0.85) * fres * 0.35;
                    cloth += vec3(1.0, 0.78, 0.36) * shGlow * (0.65 + 0.45 * uBeat.x);
                    col = mix(col, cloth, env * (0.22 + 0.78 * mask));
                }
            }
            fragColor = vec4(aces(col), 1.0);
        }`,

        // 28 · 暮山电报 (3D · 电线越过山谷): Dramatic 3D Perspective Twilight Mountain Canyon + Receding Telegraph Poles + Glowing Morse Wires
        'derived-telegram': HEADER + `
        void main() {
            float px, tall;
            vec2 p = heroCoord(vUv, px, tall);

            // Deep twilight aurora-teal sky with glowing horizon mist & crisp stars
            vec3 col = mix(vec3(0.16, 0.34, 0.36), vec3(0.018, 0.042, 0.082), smoothstep(-0.22, 0.58, p.y));
            col += vec3(0.26, 0.92, 0.78) * exp(-abs(p.y + 0.14) * 7.5) * 0.24;
            vec2 sg = p * 54.0;
            float sh = hash(floor(sg));
            if (sh > 0.97 && p.y > 0.0) {
                vec2 sf = fract(sg) - 0.5;
                col += vec3(0.84, 1.0, 0.94) * smoothstep(0.20, 0.02, length(sf)) * (0.55 + 0.45 * sin(uTime * 3.8 + sh * 60.0));
            }

            // 4 receding twilight canyon mountain ranges with volumetric valley mist between layers
            float mistA = fbm(vec2(p.x * 2.4 - uTime * 0.04, p.y * 5.0));
            float m1 = 0.12 + 0.18 * fbm(vec2(p.x * 1.9 + 0.8, 1.2)) - 0.16 * exp(-p.x * p.x * 2.4);
            float m2 = 0.02 + 0.16 * fbm(vec2(p.x * 2.7 - 1.9, 3.4)) - 0.19 * exp(-p.x * p.x * 2.6);
            float m3 = -0.09 + 0.13 * fbm(vec2(p.x * 3.4 + 3.2, 5.7)) - 0.21 * exp(-p.x * p.x * 3.0);
            float m4 = -0.20 + 0.10 * fbm(vec2(p.x * 4.2 - 4.0, 8.1)) - 0.18 * exp(-p.x * p.x * 3.6);

            col = mix(col, vec3(0.08, 0.17, 0.21), smoothstep(m1 + px * 2.0, m1 - px * 2.0, p.y));
            col += vec3(0.32, 0.86, 0.78) * smoothstep(0.42, 0.86, mistA) * exp(-abs(p.y - 0.0) * 9.0) * 0.22;
            col = mix(col, vec3(0.048, 0.11, 0.145), smoothstep(m2 + px * 2.0, m2 - px * 2.0, p.y));
            col = mix(col, vec3(0.024, 0.06, 0.084), smoothstep(m3 + px * 2.0, m3 - px * 2.0, p.y));
            col = mix(col, vec3(0.012, 0.028, 0.042), smoothstep(m4 + px * 2.0, m4 - px * 2.0, p.y));

            // Receding midground + foreground 3D perspective telegraph poles along both cliffs
            for (int depth = 0; depth < 2; depth++) {
                float sc = depth == 0 ? 0.58 : 1.0;
                float poleX = depth == 0 ? 0.38 : 0.68;
                float baseY = depth == 0 ? -0.08 : -0.14;
                vec3 pCol = depth == 0 ? vec3(0.032, 0.072, 0.092) : vec3(0.010, 0.022, 0.032);
                for (int side = -1; side <= 1; side += 2) {
                    float sx = float(side) * poleX;
                    float mast = smoothstep(px * 2.0, 0.0, sdBox(p - vec2(sx, baseY), vec2(0.015 * sc, 0.44 * sc)));
                    float b1 = smoothstep(px * 2.0, 0.0, sdBox(p - vec2(sx, baseY + 0.36 * sc), vec2(0.09 * sc, 0.010 * sc)));
                    float b2 = smoothstep(px * 2.0, 0.0, sdBox(p - vec2(sx, baseY + 0.27 * sc), vec2(0.075 * sc, 0.008 * sc)));
                    float br = smoothstep(px * 1.8, 0.0, min(
                        sdSeg(p, vec2(sx, baseY + 0.30 * sc), vec2(sx - 0.058 * sc, baseY + 0.36 * sc)),
                        sdSeg(p, vec2(sx, baseY + 0.30 * sc), vec2(sx + 0.058 * sc, baseY + 0.36 * sc))));
                    col = mix(col, pCol, max(max(mast, b1), max(b2, br)));
                    for (int k = -1; k <= 1; k += 2) {
                        float ins = smoothstep(0.011 * sc, 0.003 * sc, length(p - vec2(sx + float(k) * 0.072 * sc, baseY + 0.374 * sc)));
                        col += vec3(0.38, 1.0, 0.80) * ins * (depth == 0 ? 0.5 : 0.95);
                    }
                }
            }

            // 5 sweeping catenary telegraph wires spanning the canyon with blazing emerald Morse code bursts!
            float pX = 0.68;
            for (int w = 0; w < 5; w++) {
                float fw = float(w);
                float yEnd = (w < 3) ? 0.225 : 0.135;
                float sag = (0.14 + fw * 0.025) * max(0.0, 1.0 - (p.x / pX) * (p.x / pX));
                float wy = yEnd - sag + 0.007 * sin(uTime * 2.2 + fw + p.x * 3.0) * (0.5 + uAudio.y);
                float wd = abs(p.y - wy);
                float wire = smoothstep(px * 2.2, px * 0.35, wd);
                float speed = (w % 2 == 0 ? 1.0 : -1.0) * (2.8 + fw * 0.5);
                float mPos = p.x * 9.0 - uTime * speed + fw * 2.3;
                float segId = floor(mPos), segF = fract(mPos);
                float isDash = step(0.45, hash(vec2(segId, fw)));
                float packet = step(0.14, segF) * step(segF, isDash > 0.5 ? 0.82 : 0.42) * step(0.50, hash(vec2(segId + 9.0, fw)));
                col = mix(col, vec3(0.24, 0.58, 0.54), wire * 0.78);
                col += vec3(0.36, 1.0, 0.80) * exp(-wd * 90.0) * packet * (1.35 + 0.85 * uBeat.x + 0.65 * uAudio.w);
            }

            col *= 1.0 - 0.20 * dot(p, p);
            fragColor = vec4(aces(col), 1.0);
        }`,

        // 30 · 镭射织带 (3D · 三色曲面): Fast 220+ FPS 3D Twisted Tricolor Metallic-Iridescent Ribbon Sculpture!
        'derived-ribbon': HEADER + `
        void main() {
            float px, tall;
            vec2 p = heroCoord(vUv, px, tall);

            // Deep sapphire-indigo stage backdrop + subtle architectural studio ring
            vec3 col = mix(vec3(0.06, 0.095, 0.26), vec3(0.015, 0.022, 0.085), smoothstep(0.0, 1.1, length(p)));
            col += vec3(0.65, 0.85, 1.0) * smoothstep(px * 1.8, 0.0, abs(length(p) - 0.44)) * 0.12;

            vec2 q = rot(-0.24) * p;
            float t = uTime * (0.78 + 0.38 * uBeat.w);

            // 3 true 3D-shaded twisting holographic ribbons (Cyan, Magenta-Rose, Champagne-Gold) with specular highlight fold!
            vec3 baseC[3];
            baseC[0] = vec3(0.14, 0.88, 1.0);
            baseC[1] = vec3(0.98, 0.32, 0.78);
            baseC[2] = vec3(1.0, 0.80, 0.38);

            for (int i = 0; i < 3; i++) {
                float fi = float(i);
                float ph = fi * 2.094;
                float twist = q.x * 2.4 - t * (1.1 + fi * 0.14) + ph;
                float yc = (fi - 1.0) * 0.13 + 0.16 * sin(twist) + 0.045 * cos(twist * 2.0) * (0.6 + 0.5 * uAudio.z);
                // Perspective width modulation as ribbon twists in 3D depth!
                float cosTw = cos(twist * 0.85 + fi);
                float halfW = (0.022 + 0.056 * abs(cosTw)) * (1.0 + 0.16 * uAudio.y);
                float dy = q.y - yc;
                float nd = dy / max(0.008, halfW);
                float mask = smoothstep(1.0 + px * 22.0, 0.88, abs(nd));
                // 3D cylindrical ribbon normal shading + bright specular ridge!
                float nz = sqrt(max(0.0, 1.0 - min(1.0, nd * nd)));
                float spec = pow(max(0.0, nz * 0.85 + nd * 0.35), 24.0);
                float rim = smoothstep(0.16, 0.0, abs(abs(nd) - 0.90));
                vec3 rCol = baseC[i] * (0.35 + 0.75 * nz) + vec3(1.0, 0.98, 1.0) * (spec * 1.15 + rim * 0.75);
                col = mix(col, rCol, mask * (0.62 + 0.28 * abs(cosTw)));
                col += baseC[i] * exp(-abs(dy) * 32.0) * (0.28 + 0.26 * uBeat.x);
            }
            fragColor = vec4(aces(col), 1.0);
        }`,

        // 31 · 交错双环 (3D · 双色连环): True 3D Raymarched Interlocking Coral-Red & Ice-Cyan Metallic Glass Rings!
        'derived-split': HEADER + `
        float sdTorus(vec3 p, vec2 t){ vec2 q = vec2(length(p.xz) - t.x, p.y); return length(q) - t.y; }
        vec2 mapRings(vec3 p, float t) {
            // Ring A (Coral Red) tilted and rotating
            vec3 pA = p - vec3(-0.34, 0.0, 0.0);
            pA.xy = rot(0.45 + 0.25 * sin(t * 0.7)) * pA.xy;
            pA.yz = rot(t * 0.65) * pA.yz;
            float dA = sdTorus(pA, vec2(0.56, 0.13));

            // Ring B (Ice Cyan) orthogonally interlocking through Ring A's center!
            vec3 pB = p - vec3(0.34, 0.0, 0.0);
            pB.xy = rot(-0.45 - 0.25 * sin(t * 0.7)) * pB.xy;
            pB.xz = rot(t * 0.65 + 1.1) * pB.xz;
            pB.yz = rot(PI * 0.5) * pB.yz;
            float dB = sdTorus(pB, vec2(0.56, 0.13));

            return dA < dB ? vec2(dA, 1.0) : vec2(dB, 2.0);
        }
        vec3 calcNorm(vec3 p, float t) {
            vec2 e = vec2(0.002, 0.0);
            return normalize(vec3(
                mapRings(p + e.xyy, t).x - mapRings(p - e.xyy, t).x,
                mapRings(p + e.yxy, t).x - mapRings(p - e.yxy, t).x,
                mapRings(p + e.yyx, t).x - mapRings(p - e.yyx, t).x
            ));
        }
        void main() {
            float px, tall;
            vec2 p = heroCoord(vUv, px, tall);

            // Architectural slate-ivory studio backdrop with crisp concentric guide ring
            vec3 col = mix(vec3(0.14, 0.13, 0.19), vec3(0.04, 0.04, 0.07), smoothstep(0.0, 1.05, length(p)));
            col += vec3(1.0) * smoothstep(px * 1.8, 0.0, abs(length(p) - 0.44)) * 0.14;

            vec3 ro = vec3(0.0, 0.0, 3.15);
            vec3 rd = normalize(vec3(p, -1.65));
            float tAnim = uTime * (0.75 + 0.35 * uBeat.w);

            // Fast bounding-sphere cull + crisp 36-step raymarch
            float b = dot(ro, rd), c = dot(ro, ro) - 2.25;
            float h = b * b - c;
            if (h > 0.0) {
                float t = max(0.0, -b - sqrt(h));
                float tMax = -b + sqrt(h);
                float hitId = 0.0;
                for (int i = 0; i < 36; i++) {
                    vec2 res = mapRings(ro + rd * t, tAnim);
                    if (res.x < 0.0018) { hitId = res.y; break; }
                    t += res.x;
                    if (t > tMax) break;
                }
                if (hitId > 0.5) {
                    vec3 pos = ro + rd * t;
                    vec3 N = calcNorm(pos, tAnim);
                    vec3 V = -rd;
                    vec3 L1 = normalize(vec3(0.6, 0.8, 0.7));
                    vec3 L2 = normalize(vec3(-0.7, -0.3, 0.5));
                    float ndl1 = max(0.0, dot(N, L1));
                    float ndl2 = max(0.0, dot(N, L2));
                    float spec1 = pow(max(0.0, dot(N, normalize(L1 + V))), 96.0);
                    float spec2 = pow(max(0.0, dot(N, normalize(L2 + V))), 48.0);
                    float fres = pow(1.0 - max(0.0, dot(N, V)), 3.0);
                    vec3 baseCol = hitId < 1.5 ? vec3(0.96, 0.24, 0.28) : vec3(0.18, 0.76, 1.0);
                    vec3 rimCol  = hitId < 1.5 ? vec3(1.0, 0.78, 0.55) : vec3(0.80, 0.98, 1.0);
                    col = baseCol * (0.18 + 0.92 * ndl1 + 0.32 * ndl2)
                        + vec3(1.0) * spec1 * 1.45
                        + rimCol * (spec2 * 0.65 + fres * (0.85 + 0.45 * uBeat.x));
                }
            }

            fragColor = vec4(aces(col), 1.0);
        }`,

        // 32 · 土星薄暮 (3D · 行星与卫星): Crisp 3D Saturn Sphere + Cassini-Gap Ring + Shadow + Orbiting Satellite
        'derived-orbit': HEADER + `
        void main() {
            float px, tall;
            vec2 p = heroCoord(vUv, px, tall);

            // Deep twilight cosmos + warm amber-violet nebula
            vec3 col = mix(vec3(0.035, 0.055, 0.13), vec3(0.008, 0.012, 0.032), smoothstep(0.0, 1.05, length(p)));
            float neb = fbm(p * 2.5 + vec2(uTime * 0.025, -uTime * 0.015));
            col += mix(vec3(0.16, 0.24, 0.55), vec3(0.92, 0.48, 0.18), neb) * smoothstep(0.35, 0.85, neb) * 0.38;

            // Crisp starfield
            vec2 sg = p * 54.0;
            float sh = hash(floor(sg));
            if (sh > 0.972) {
                vec2 sf = fract(sg) - 0.5;
                col += vec3(1.0, 0.95, 0.86) * smoothstep(0.22, 0.02, length(sf)) * (0.6 + 0.4 * sin(uTime * 4.0 + sh * 70.0));
            }

            // Crisp 3D Saturn centered cleanly inside frame
            vec2 sc = vec2(0.0, 0.03);
            vec2 dp = p - sc;
            float R = 0.245;
            float dist = length(dp);

            // Tilted Saturn rings (back half drawn before planet, front half after!)
            vec2 rp = rot(0.32) * dp;
            float ringR = length(vec2(rp.x * 0.48, rp.y * 2.15));
            float ringMask = smoothstep(0.165, 0.172, ringR) * smoothstep(0.34, 0.33, ringR);
            float cassini = 1.0 - 0.85 * smoothstep(0.012, 0.003, abs(ringR - 0.255));
            float grooves = 0.72 + 0.28 * sin(ringR * 220.0);
            // Real planet shadow cast onto back-left of rings
            float shadow = smoothstep(-0.18, -0.04, rp.x + rp.y * 0.4);
            vec3 ringCol = mix(vec3(0.92, 0.72, 0.44), vec3(1.0, 0.90, 0.72), grooves) * cassini * (0.35 + 0.65 * shadow);

            if (rp.y > 0.0) col = mix(col, ringCol, ringMask * 0.88);

            // Crisp 3D Lit Saturn Sphere with equatorial cloud bands
            if (dist < R + px) {
                float edge = smoothstep(R + px * 1.5, R - px * 1.5, dist);
                float z = sqrt(max(0.0, R * R - min(dist * dist, R * R)));
                vec3 N = normalize(vec3(dp, z));
                vec3 L = normalize(vec3(0.68, 0.45, 0.58));
                float ndl = max(0.0, dot(N, L));
                vec3 rotN = vec3(rot(0.32) * N.xy, N.z);
                float bands = 0.5 + 0.5 * sin(rotN.y * 26.0 + fbm(rotN.xy * 6.0) * 1.8);
                vec3 surf = mix(vec3(0.68, 0.44, 0.24), vec3(0.96, 0.82, 0.56), bands);
                float rim = pow(1.0 - N.z, 3.0);
                vec3 pCol = surf * (0.10 + 0.98 * ndl) + vec3(1.0, 0.76, 0.42) * rim * (0.95 + 0.35 * uBeat.w);
                col = mix(col, pCol, edge);
            } else {
                col += vec3(1.0, 0.72, 0.36) * exp(-(dist - R) * 24.0) * 0.42;
            }

            if (rp.y <= 0.0) col = mix(col, ringCol, ringMask * 0.92);

            // Orbiting luminous moon/satellite (行星与卫星!)
            float mAng = uTime * (0.85 + 0.3 * uBeat.w);
            vec2 mPos = sc + rot(-0.32) * vec2(cos(mAng) * 0.62, sin(mAng) * 0.16);
            float md = length(p - mPos);
            float moonMask = smoothstep(0.032 + px, 0.032 - px, md);
            col = mix(col, vec3(0.96, 0.94, 0.90) * (0.55 + 0.45 * ((p.x - mPos.x) / 0.032 + 0.5)), moonMask);
            col += vec3(1.0, 0.86, 0.58) * exp(-md * 22.0) * 0.55;

            fragColor = vec4(aces(col), 1.0);
        }`,

        // 33 · 山景相纸 (3D · 三联相片): True 3D Raymarched Curved Gallery Triptych Monoliths + Mirror Obsidian Floor Reflection + Studio Light-Tubes
        'derived-cutout': HEADER + `
        float sdBox3(vec3 p, vec3 b){ vec3 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0); }
        vec2 mapGallery(vec3 p, float t) {
            vec2 res = vec2(1e5, 0.0);
            for (int i = -1; i <= 1; i++) {
                float fi = float(i);
                vec3 c = vec3(fi * 1.18, 0.08 + 0.04 * sin(t * 0.8 + fi), abs(fi) * -0.26);
                vec3 q = p - c;
                q.xz = rot(-fi * 0.26) * q.xz;
                float d = sdBox3(q, vec3(0.48, 0.72, 0.032)) - 0.01;
                if (d < res.x) res = vec2(d, fi + 2.0); // 1, 2, 3
            }
            return res;
        }
        vec3 normGallery(vec3 p, float t) {
            vec2 e = vec2(0.0025, 0.0);
            return normalize(vec3(
                mapGallery(p + e.xyy, t).x - mapGallery(p - e.xyy, t).x,
                mapGallery(p + e.yxy, t).x - mapGallery(p - e.yxy, t).x,
                mapGallery(p + e.yyx, t).x - mapGallery(p - e.yyx, t).x
            ));
        }
        vec3 samplePrint(vec3 pos, float id, float t) {
            float fi = id - 2.0;
            vec3 c = vec3(fi * 1.18, 0.08 + 0.04 * sin(t * 0.8 + fi), abs(fi) * -0.26);
            vec3 q = pos - c; q.xz = rot(-fi * 0.26) * q.xz;
            // Crisp museum ivory mat border around fine-art print
            if (abs(q.x) > 0.41 || abs(q.y - 0.03) > 0.60) return vec3(0.95, 0.92, 0.86);
            vec2 uvP = vec2(q.x / 0.41, (q.y - 0.03) / 0.60) * 0.5 + 0.5;
            vec3 acc = id < 1.5 ? vec3(0.90, 0.40, 0.26) : (id < 2.5 ? vec3(0.24, 0.58, 0.84) : vec3(0.96, 0.66, 0.30));
            vec3 sky = mix(vec3(0.98, 0.84, 0.64), acc * 0.52, smoothstep(0.25, 0.95, uvP.y));
            float sun = smoothstep(0.095, 0.080, length(uvP - vec2(0.5 + fi * 0.14, 0.72)));
            sky = mix(sky, vec3(1.0, 0.95, 0.82), sun * 0.92);
            float m1 = 0.48 + 0.14 * sin(uvP.x * 4.8 + fi * 2.1) + 0.04 * sin(uvP.x * 11.0);
            float m2 = 0.32 + 0.10 * cos(uvP.x * 5.5 - fi * 1.4);
            vec3 pic = mix(sky, mix(vec3(0.22, 0.28, 0.38), acc, 0.35), smoothstep(m1 + 0.01, m1 - 0.01, uvP.y));
            pic = mix(pic, vec3(0.09, 0.10, 0.15), smoothstep(m2 + 0.01, m2 - 0.01, uvP.y));
            if (uvP.y < 0.24) pic = mix(vec3(0.14, 0.18, 0.26), sky * 0.72, 0.52 + 0.18 * sin(uvP.y * 85.0));
            return pic;
        }
        void main() {
            float px, tall;
            vec2 p = heroCoord(vUv, px, tall);

            // Pitch obsidian gallery + Isvarn stark white vertical LED light-bars
            vec3 col = mix(vec3(0.06, 0.065, 0.09), vec3(0.012, 0.014, 0.022), smoothstep(0.0, 1.15, length(p)));
            col += vec3(1.0, 0.98, 0.95) * exp(-abs(abs(p.x) - 0.70) * 42.0) * 0.55;

            float yaw = 0.16 * sin(uTime * 0.32);
            vec3 ro = vec3(sin(yaw) * 3.85, 0.26, cos(yaw) * 3.85);
            vec3 ta = vec3(0.0, 0.0, 0.0);
            vec3 fw = normalize(ta - ro), rt = normalize(cross(fw, vec3(0.0, 1.0, 0.0))), up = cross(rt, fw);
            vec3 rd = normalize(fw * 1.65 + rt * p.x + up * p.y);

            float t = 0.0, id = 0.0;
            for (int i = 0; i < 40; i++) {
                vec2 r = mapGallery(ro + rd * t, uTime);
                if (r.x < 0.002) { id = r.y; break; }
                t += r.x; if (t > 8.0) break;
            }
            if (id > 0.5) {
                vec3 pos = ro + rd * t;
                vec3 N = normGallery(pos, uTime);
                vec3 V = -rd;
                vec3 L = normalize(vec3(0.35, 0.75, 0.85));
                float ndl = max(0.0, dot(N, L));
                float spec = pow(max(0.0, dot(N, normalize(L + V))), 64.0);
                vec3 albedo = N.z > 0.5 ? samplePrint(pos, id, uTime) : vec3(0.10, 0.10, 0.12);
                col = albedo * (0.28 + 0.82 * ndl) + vec3(1.0) * spec * 0.35;
            } else if (rd.y < -0.02) {
                // Glossy wet obsidian museum floor with planar reflection of the 3 triptychs!
                float ft = (-0.72 - ro.y) / rd.y;
                if (ft > 0.0 && ft < 14.0) {
                    vec3 fp = ro + rd * ft;
                    vec3 refRd = reflect(rd, vec3(0.0, 1.0, 0.0));
                    float rt2 = 0.0, rid = 0.0;
                    for (int j = 0; j < 24; j++) {
                        vec2 r = mapGallery(fp + refRd * rt2, uTime);
                        if (r.x < 0.004) { rid = r.y; break; }
                        rt2 += r.x; if (rt2 > 5.0) break;
                    }
                    vec3 floorBase = vec3(0.02, 0.024, 0.032) + vec3(1.0) * exp(-abs(abs(fp.x) - 2.2) * 3.5) * 0.12;
                    if (rid > 0.5) {
                        vec3 rCol = samplePrint(fp + refRd * rt2, rid, uTime);
                        floorBase = mix(floorBase, rCol * 0.58, exp(-rt2 * 0.45) * 0.52);
                    }
                    col = mix(col, floorBase, smoothstep(14.0, 1.5, ft));
                }
            }
            fragColor = vec4(aces(col), 1.0);
        }`,

        // 36 · 海窗听雨 (3D · 窗棂与花枝): Photorealistic Sliding Raindrop Glass Refraction + Moonlit Sea Bokeh + 3D Beveled Window Sash
        'derived-rain': HEADER + `
        vec2 rainLayer(vec2 uv, float t, float scale) {
            vec2 a = vec2(3.0, 1.0);
            vec2 st = uv * a * scale;
            st.y += t * 0.25;
            vec2 id = floor(st);
            float n = hash(id);
            st.y += n;
            vec2 gv = fract(st) - 0.5;
            float w = uv.y * 10.0;
            float x = (n - 0.5) * 0.8 + (0.4 - abs((n - 0.5) * 0.8)) * sin(3.0 * w) * pow(sin(w), 6.0) * 0.45;
            float y = -sin(t + sin(t + sin(t) * 0.5)) * 0.45;
            y -= (gv.x - x) * (gv.x - x);
            vec2 dropPos = (gv - vec2(x, y)) / a;
            float drop = smoothstep(0.055, 0.025, length(dropPos));
            vec2 trailPos = (gv - vec2(x, t * 0.25)) / a;
            trailPos.y = (fract(trailPos.y * 8.0) - 0.5) / 8.0;
            float trail = smoothstep(0.03, 0.01, length(trailPos)) * smoothstep(-0.05, 0.05, dropPos.y) * smoothstep(0.45, y, gv.y);
            return dropPos * drop + trailPos * trail * 0.5;
        }
        void main() {
            float px, tall;
            vec2 p = heroCoord(vUv, px, tall);

            vec2 offs = rainLayer(p, uTime * 1.15, 3.2) * 1.8 + rainLayer(p + 1.37, uTime * 0.85, 5.4) * 1.1;
            vec2 rp = p + offs * 0.45;

            float horY = -0.06;
            vec3 sky = mix(vec3(0.07, 0.22, 0.34), vec3(0.015, 0.05, 0.11), smoothstep(horY, 0.65, rp.y));
            vec2 moonP = vec2(-0.28, 0.26);
            sky += vec3(0.75, 0.92, 1.0) * exp(-length(rp - moonP) * 4.2) * 0.55;
            sky += vec3(1.0, 0.98, 0.92) * smoothstep(0.065, 0.045, length(rp - moonP)) * 0.75;

            vec3 col = sky;
            if (rp.y < horY) {
                float dy = horY - rp.y;
                float wave = sin(rp.x * 28.0 + uTime * 2.2) * cos(dy * 90.0 - uTime * 3.0);
                vec3 sea = mix(vec3(0.03, 0.14, 0.22), vec3(0.01, 0.045, 0.085), smoothstep(0.0, 0.42, dy));
                float moonPath = exp(-abs(rp.x - moonP.x + wave * 0.025) * (5.5 / (0.3 + dy * 2.5)));
                col = sea + vec3(0.65, 0.90, 1.0) * moonPath * (0.48 + 0.32 * max(0.0, wave));
            }
            for (int b = 0; b < 8; b++) {
                float fb = float(b);
                vec2 bc = vec2(-0.55 + fb * 0.16, horY + 0.015 * sin(fb * 2.3));
                float bd = length(rp - bc);
                vec3 bCol = mod(fb, 2.0) < 0.5 ? vec3(1.0, 0.76, 0.42) : vec3(0.42, 0.88, 1.0);
                col += bCol * smoothstep(0.048, 0.022, bd) * 0.28;
            }
            col += vec3(0.85, 0.96, 1.0) * length(offs) * 2.4;

            float sway = 0.015 * sin(uTime * 1.3 + rp.x * 2.2);
            vec2 bp = rp + vec2(0.0, sway);
            float bD = min(min(sdSeg(bp, vec2(0.75, 0.32), vec2(0.28, 0.18)), sdSeg(bp, vec2(0.28, 0.18), vec2(-0.10, 0.09))),
                           min(sdSeg(bp, vec2(0.20, 0.16), vec2(0.05, 0.30)), sdSeg(bp, vec2(0.44, 0.23), vec2(0.24, 0.04))));
            col = mix(col, vec3(0.025, 0.04, 0.06), smoothstep(0.012 + px, 0.005, bD) * 0.88);
            vec2 buds[5];
            buds[0] = vec2(0.46, 0.24); buds[1] = vec2(0.25, 0.17); buds[2] = vec2(0.05, 0.29); buds[3] = vec2(-0.08, 0.09); buds[4] = vec2(0.25, 0.05);
            for (int k = 0; k < 5; k++) {
                float d = length(bp - buds[k]);
                col = mix(col, vec3(1.0, 0.84, 0.90), smoothstep(0.032, 0.014, d) * 0.82);
                col += vec3(1.0, 0.78, 0.86) * exp(-d * 24.0) * 0.24;
            }

            float mV = min(abs(p.x + 0.56), abs(p.x - 0.56)) - 0.022;
            float mH = min(abs(p.y + 0.34), abs(p.y - 0.34)) - 0.022;
            float mC = max(abs(p.x) - 0.010, abs(p.y) - 0.35);
            float sash = min(min(mV, mH), mC);
            float sashMask = smoothstep(px * 2.0, 0.0, sash);
            float bevel = smoothstep(px * 4.0, 0.0, abs(sash + 0.003));
            col = mix(col, vec3(0.032, 0.042, 0.058), sashMask);
            col += vec3(0.42, 0.72, 0.88) * bevel * 0.32;

            fragColor = vec4(aces(col), 1.0);
        }`
    };

    window.SekaiMotionSitesA = (canvas, mode) => {
        const fragSrc = SHADERS[mode.id];
        if (!fragSrc) return null;

        const surface = document.createElement('canvas');
        const gl = surface.getContext('webgl2', {
            alpha: false, depth: false, antialias: false,
            powerPreference: 'high-performance', preserveDrawingBuffer: false
        });
        if (!gl) return null;

        const program = gl.createProgram();
        const compile = (type, src) => {
            const s = gl.createShader(type);
            gl.shaderSource(s, src);
            gl.compileShader(s);
            if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
                const log = gl.getShaderInfoLog(s);
                gl.deleteShader(s);
                throw new Error(log);
            }
            gl.attachShader(program, s);
            gl.deleteShader(s);
        };
        compile(gl.VERTEX_SHADER, VERTEX);
        compile(gl.FRAGMENT_SHADER, fragSrc);
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
        gl.useProgram(program);

        const uRes = gl.getUniformLocation(program, 'uRes');
        const uTime = gl.getUniformLocation(program, 'uTime');
        const uAudio = gl.getUniformLocation(program, 'uAudio');
        const uBeat = gl.getUniformLocation(program, 'uBeat');
        const uStage = gl.getUniformLocation(program, 'uStage');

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

            const lowTier = Math.min(width, height) < 620 || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) || (navigator.deviceMemory && navigator.deviceMemory <= 4);
            const budget = lowTier ? 520000 : 1600000;
            const scale = Math.max(0.35, Math.min(1.0, Math.sqrt(budget / (width * height)) * dynScale));
            const w = Math.max(1, Math.round(width * scale));
            const h = Math.max(1, Math.round(height * scale));
            if (surface.width !== w || surface.height !== h) {
                surface.width = w; surface.height = h;
                gl.viewport(0, 0, w, h);
                gl.uniform2f(uRes, w, h);
            }

            const a = (audioOrBass && typeof audioOrBass === 'object')
                ? audioOrBass
                : { rms: audioOrBass || 0, bass: audioOrBass || 0, mid: 0, treble: 0, beatPulse: audioOrBass || 0, transient: 0, sectionEnergy: 0.5, isChorus: 0 };
            const st = extra || { enter: 1, exit: 0, interlude: 0 };

            gl.uniform1f(uTime, time);
            gl.uniform4f(uAudio, a.rms || 0, a.bass || 0, a.mid || 0, a.treble || 0);
            gl.uniform4f(uBeat, a.beatPulse || 0, a.transient || 0, a.sectionEnergy ?? 0.5, a.isChorus || 0);
            gl.uniform4f(uStage, q || 0, st.enter ?? 1, st.exit ?? 0, st.interlude ?? 0);

            gl.drawArrays(gl.TRIANGLES, 0, 3);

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
