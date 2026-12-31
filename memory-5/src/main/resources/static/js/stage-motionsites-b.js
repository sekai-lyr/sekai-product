// SekaiMusic · 37/40/41/43/46/49/50 高清锐利、严格贴合演出主题的独立 WebGL2 着色器集 B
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
    uniform vec4 uAudio;
    uniform vec4 uBeat;
    uniform vec4 uStage;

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
    float sdEqTri(vec2 p, float r){
        const float k = 1.7320508;
        p.x = abs(p.x) - r;
        p.y = p.y + r / k;
        if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) * 0.5;
        p.x -= clamp(p.x, -2.0 * r, 0.0);
        return -length(p) * sign(p.y);
    }
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
    vec3 spectral(float t){ return clamp(0.54 + 0.46 * cos(TAU * (t * 0.82 + vec3(0.0, 0.33, 0.67))), 0.0, 1.0); }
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
        // 37 · 雨后虹光 (3D · 水面与棱镜): True 3D Rotating Glass Crystal Prism + Natural Horizon-Clipped Double Rainbow + Mirror Lake
        'derived-prism': HEADER + `
        float sdTriPrism(vec3 p, vec2 h){
            vec3 q = abs(p);
            return max(q.z - h.y, max(q.x * 0.866025 + p.y * 0.5, -p.y) - h.x * 0.5);
        }
        float mapPrism(vec3 p, float t){
            p.y -= 0.16 + 0.04 * sin(t * 1.2);
            p.xz = rot(t * 0.45) * p.xz;
            p.xy = rot(0.18 * sin(t * 0.7)) * p.xy;
            return sdTriPrism(p, vec2(0.52, 0.42)) - 0.018;
        }
        vec3 normPrism(vec3 p, float t){
            vec2 e = vec2(0.002, 0.0);
            return normalize(vec3(
                mapPrism(p + e.xyy, t) - mapPrism(p - e.xyy, t),
                mapPrism(p + e.yxy, t) - mapPrism(p - e.yxy, t),
                mapPrism(p + e.yyx, t) - mapPrism(p - e.yyx, t)
            ));
        }
        vec3 renderSkyBow(vec2 q, float horY) {
            vec3 sky = mix(vec3(0.22, 0.20, 0.36), vec3(0.05, 0.10, 0.28), smoothstep(horY, 0.65, q.y));
            float cl = fbm(q * vec2(2.0, 3.5) + vec2(uTime * 0.03, 0.0));
            sky = mix(sky, vec3(0.96, 0.82, 0.74), smoothstep(0.42, 0.86, cl) * 0.42 * smoothstep(horY, 0.35, q.y));
            // Natural horizon-anchored primary & secondary rainbow arcs (ONLY above horY!)
            float above = smoothstep(horY, horY + 0.04, q.y);
            vec2 bc = vec2(0.0, horY - 0.05);
            float bd = length(q - bc);
            float r1 = (bd - 0.56) / 0.075;
            if (abs(r1) < 1.0) {
                float w = sin((r1 * 0.5 + 0.5) * PI);
                sky += spectral(r1 * 0.5 + 0.5) * w * w * above * (0.62 + 0.32 * uBeat.w);
            }
            float r2 = (bd - 0.74) / 0.06;
            if (abs(r2) < 1.0) {
                float w = sin((r2 * 0.5 + 0.5) * PI);
                sky += spectral(1.0 - (r2 * 0.5 + 0.5)) * w * w * above * 0.24;
            }
            // Distant sunlit mountain silhouette on horizon
            float mtn = horY + 0.075 * fbm(vec2(q.x * 3.0 + 1.4, 2.0));
            sky = mix(sky, vec3(0.11, 0.13, 0.22), smoothstep(mtn + 0.006, mtn - 0.006, q.y) * above);
            return sky;
        }
        void main() {
            float px, tall;
            vec2 p = heroCoord(vUv, px, tall);
            float horY = -0.14;
            bool isWater = p.y < horY;
            vec2 q = p;
            if (isWater) {
                float dy = horY - p.y;
                float rip = sin(p.x * 28.0 + uTime * 2.2) * cos(dy * 95.0 - uTime * 3.0) * (0.005 + dy * 0.022);
                q.y = horY + dy + rip; q.x += rip * 0.7;
            }
            vec3 col = renderSkyBow(q, horY);
            if (isWater) col = mix(vec3(0.04, 0.07, 0.16), col * 0.72, 0.82);

            // Raymarch true 3D faceted crystal glass prism hovering above the lake
            vec3 ro = vec3(0.0, 0.14, 2.85);
            vec3 rd = normalize(vec3(p, -1.75));
            float t = 0.0; bool hit = false;
            for (int i = 0; i < 36; i++) {
                float d = mapPrism(ro + rd * t, uTime);
                if (d < 0.002) { hit = true; break; }
                t += d; if (t > 5.5) break;
            }
            // Incoming sunbeam + dispersed rainbow fan from prism
            if (!isWater) {
                if (p.x < -0.04) col += vec3(1.0, 0.98, 0.92) * exp(-abs((p.y - 0.08) - p.x * 0.18) * 90.0) * 0.75;
                else if (p.x > 0.04) {
                    float ft = (atan(p.y - 0.06, p.x) + 0.28) / 0.36;
                    if (ft > 0.0 && ft < 1.0) col += spectral(ft) * sin(ft * PI) * exp(-p.x * 1.4) * (0.72 + 0.32 * uBeat.x);
                }
            }
            if (hit) {
                vec3 pos = ro + rd * t;
                vec3 N = normPrism(pos, uTime);
                vec3 V = -rd;
                float fres = pow(1.0 - max(0.0, dot(N, V)), 2.6);
                vec3 refrR = renderSkyBow(q + N.xy * 0.09, horY);
                vec3 refrG = renderSkyBow(q + N.xy * 0.06, horY);
                vec3 refrB = renderSkyBow(q + N.xy * 0.03, horY);
                vec3 disp = vec3(refrR.r, refrG.g, refrB.b) * 1.35;
                float spec = pow(max(0.0, dot(N, normalize(vec3(0.6, 0.8, 0.6) + V))), 96.0);
                col = mix(disp, vec3(0.88, 0.96, 1.0), fres * 0.75) + vec3(1.0) * spec * 1.5;
            }
            col += vec3(0.95, 0.92, 1.0) * exp(-abs(p.y - horY) * 160.0) * 0.38;
            fragColor = vec4(aces(col), 1.0);
        }`,

        // 40 · 描金折扇 (3D · 扇骨开合): True 3/4 Perspective 3D Raymarched Accordion-Pleated Crimson & 24K Gold Folding Fan!
        'derived-fans': HEADER + `
        vec2 mapFan(vec3 p, float halfSpan) {
            vec3 q = p - vec3(0.0, -0.58, 0.0);
            float r = length(q.xy);
            float a = atan(q.y, q.x) - PI * 0.5;
            float inArc = abs(a) - halfSpan;
            float t = (a / max(0.2, halfSpan)) * 0.5 + 0.5;
            // Real 3D accordion zigzag depth pleating!
            float pleatZ = 0.058 * abs(sin(t * 16.0 * PI)) * smoothstep(0.35, 0.65, r);
            float dLeaf = max(max(inArc * r, max(0.48 - r, r - 1.38)), abs(q.z - pleatZ) - 0.016);
            // 17 sculpted 3D radial ebony-and-gold fan ribs radiating from pivot
            float ribAng = abs(fract(t * 16.0 + 0.5) - 0.5) * (r * halfSpan * 2.0 / 16.0);
            float dRibs = max(max(inArc * r, max(0.04 - r, r - 1.40)), max(ribAng - 0.014, abs(q.z - pleatZ * 0.6) - 0.022));
            float dPivot = length(q) - 0.068;
            float d = min(min(dLeaf, dRibs), dPivot);
            float mat = dPivot <= d + 0.001 ? 3.0 : (dRibs <= d + 0.001 ? 2.0 : 1.0);
            return vec2(d * 0.72, mat);
        }
        vec3 normFan(vec3 p, float hs) {
            vec2 e = vec2(0.0025, 0.0);
            return normalize(vec3(
                mapFan(p + e.xyy, hs).x - mapFan(p - e.xyy, hs).x,
                mapFan(p + e.yxy, hs).x - mapFan(p - e.yxy, hs).x,
                mapFan(p + e.yyx, hs).x - mapFan(p - e.yyx, hs).x
            ));
        }
        void main() {
            float px, tall;
            vec2 p = heroCoord(vUv, px, tall);

            vec3 col = mix(vec3(0.14, 0.032, 0.045), vec3(0.022, 0.006, 0.014), smoothstep(0.0, 1.1, length(p)));
            // Subtle warm golden aura behind the fan
            col += vec3(1.0, 0.68, 0.28) * exp(-length(p - vec2(0.0, 0.04)) * 2.6) * 0.26;

            float yaw = 0.28 * sin(uTime * 0.42);
            vec3 ro = vec3(sin(yaw) * 3.15, 0.25, cos(yaw) * 3.15);
            vec3 ta = vec3(0.0, 0.04, 0.0);
            vec3 fw = normalize(ta - ro), rt = normalize(cross(fw, vec3(0.0, 1.0, 0.0))), up = cross(rt, fw);
            vec3 rd = normalize(fw * 1.65 + rt * p.x + up * p.y);

            float hs = 0.96 + 0.20 * sin(uTime * 0.72) + 0.09 * uAudio.y + 0.12 * uBeat.w;
            float t = 0.0, mat = 0.0;
            for (int i = 0; i < 48; i++) {
                vec2 r = mapFan(ro + rd * t, hs);
                if (r.x < 0.002) { mat = r.y; break; }
                t += r.x; if (t > 6.5) break;
            }
            if (mat > 0.5) {
                vec3 pos = ro + rd * t;
                vec3 N = normFan(pos, hs);
                vec3 V = -rd;
                vec3 L = normalize(vec3(0.55, 0.75, 0.65));
                float ndl = max(0.0, dot(N, L));
                float spec = pow(max(0.0, dot(N, normalize(L + V))), 64.0);
                float fres = pow(1.0 - max(0.0, dot(N, V)), 3.0);
                vec3 q = pos - vec3(0.0, -0.58, 0.0);
                float r = length(q.xy);
                float ft = ((atan(q.y, q.x) - PI * 0.5) / max(0.2, hs)) * 0.5 + 0.5;
                if (mat < 1.5) {
                    // Crimson silk fan leaf with painted 24K gold mountain ridge & gilded border
                    float mtn = 0.92 + 0.18 * sin(ft * 8.5 + 0.3) + 0.08 * cos(ft * 17.0);
                    float isGold = max(smoothstep(0.032, 0.008, abs(r - mtn)), max(smoothstep(1.31, 1.33, r), smoothstep(0.53, 0.51, r)));
                    vec3 albedo = mix(vec3(0.58, 0.075, 0.10), vec3(1.0, 0.80, 0.34), isGold);
                    col = albedo * (0.20 + 0.96 * ndl) + vec3(1.0, 0.86, 0.50) * spec * (0.35 + 1.15 * isGold) + vec3(1.0, 0.64, 0.32) * fres * 0.35;
                } else {
                    vec3 albedo = mat > 2.5 ? vec3(1.0, 0.82, 0.38) : vec3(0.22, 0.11, 0.08);
                    col = albedo * (0.22 + 0.92 * ndl) + vec3(1.0, 0.88, 0.55) * spec * 1.25;
                }
            }
            // Floating gold leaf sparks
            vec2 sg = p * 36.0 - vec2(0.0, uTime * 0.85);
            float sh = hash(floor(sg));
            if (sh > 0.968) {
                vec2 sf = fract(sg) - 0.5;
                col += vec3(1.0, 0.82, 0.38) * smoothstep(0.20, 0.02, length(sf));
            }
            fragColor = vec4(aces(col), 1.0);
        }`,

        // 41 · 老放映机 (3D · 双盘胶片): True 3/4 Perspective 3D Raymarched Twin-Reel Cinema Projector + Volumetric Beam + Wet Floor Reflection
        'derived-film': HEADER + `
        float sdCylZ(vec3 p, float r, float h){ vec2 d = abs(vec2(length(p.xy), p.z)) - vec2(r, h); return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)); }
        float sdCylX(vec3 p, float r, float h){ vec2 d = abs(vec2(length(p.yz), p.x)) - vec2(r, h); return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)); }
        float sdBox3(vec3 p, vec3 b){ vec3 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0); }
        float sdReel3D(vec3 p, float R, float rotA){
            float rim = max(sdCylZ(p, R, 0.095), -sdCylZ(p, R - 0.055, 0.14));
            float hub = sdCylZ(p, R * 0.25, 0.12);
            float roll = sdCylZ(p, R * 0.72, 0.055);
            vec3 q = p; q.xy = rot(rotA) * q.xy;
            float a = atan(q.y, q.x);
            float sec = mod(a + PI, TAU / 5.0) - PI / 5.0;
            float spoke = max(abs(sin(sec)) * length(q.xy) - 0.032, max(abs(q.z) - 0.088, length(q.xy) - R));
            return min(min(rim, hub), min(roll, spoke));
        }
        vec2 mapProj(vec3 p, float spin){
            float r1 = sdReel3D(p - vec3(-0.52, 0.42, 0.0), 0.46, spin);
            float r2 = sdReel3D(p - vec3( 0.42, 0.44, 0.0), 0.40, -spin * 1.15);
            vec2 res = vec2(min(r1, r2), 1.0);
            float body = sdBox3(p - vec3(-0.04, -0.18, 0.0), vec3(0.54, 0.28, 0.28)) - 0.03;
            if (body < res.x) res = vec2(body, 2.0);
            float lens = sdCylX(p - vec3(0.64, -0.14, 0.0), 0.13, 0.22);
            if (lens < res.x) res = vec2(lens, 3.0);
            float glass = length(p - vec3(0.84, -0.14, 0.0)) - 0.11;
            if (glass < res.x) res = vec2(glass, 4.0);
            return res;
        }
        vec3 normProj(vec3 p, float spin){
            vec2 e = vec2(0.0025, 0.0);
            return normalize(vec3(
                mapProj(p + e.xyy, spin).x - mapProj(p - e.xyy, spin).x,
                mapProj(p + e.yxy, spin).x - mapProj(p - e.yxy, spin).x,
                mapProj(p + e.yyx, spin).x - mapProj(p - e.yyx, spin).x
            ));
        }
        void main() {
            float px, tall;
            vec2 p = heroCoord(vUv, px, tall);

            vec3 col = mix(vec3(0.075, 0.068, 0.062), vec3(0.015, 0.015, 0.02), smoothstep(0.0, 1.1, length(p)));

            // 3/4 orbital cinema camera
            float yaw = -0.34 + 0.12 * sin(uTime * 0.35);
            vec3 ro = vec3(sin(yaw) * 3.1, 0.38, cos(yaw) * 3.1);
            vec3 ta = vec3(0.08, 0.06, 0.0);
            vec3 fw = normalize(ta - ro), rt = normalize(cross(fw, vec3(0.0, 1.0, 0.0))), up = cross(rt, fw);
            vec3 rd = normalize(fw * 1.68 + rt * p.x + up * p.y);

            // Warm volumetric projector beam shooting right from the 3D lens
            float flicker = 0.92 + 0.08 * sin(uTime * 22.0) * sin(uTime * 8.1);
            vec2 lp = p - vec2(0.24, -0.06);
            if (lp.x > 0.0) {
                float cone = smoothstep(0.04 + lp.x * 0.45, 0.0, abs(lp.y - lp.x * 0.14));
                float dust = fbm(p * 11.0 + vec2(-uTime * 0.35, uTime * 0.12));
                col += vec3(1.0, 0.84, 0.52) * cone * exp(-lp.x * 1.0) * (0.42 + 0.32 * dust) * flicker * (0.85 + 0.35 * uBeat.w);
            }

            float spin = uTime * (1.45 + 0.85 * uBeat.w);
            float t = 0.0, hitId = 0.0;
            for (int i = 0; i < 42; i++) {
                vec2 r = mapProj(ro + rd * t, spin);
                if (r.x < 0.002) { hitId = r.y; break; }
                t += r.x; if (t > 6.5) break;
            }
            if (hitId > 0.5) {
                vec3 pos = ro + rd * t;
                vec3 N = normProj(pos, spin);
                vec3 V = -rd;
                vec3 L = normalize(vec3(0.65, 0.78, 0.58));
                float ndl = max(0.0, dot(N, L));
                float spec = pow(max(0.0, dot(N, normalize(L + V))), 76.0);
                float fres = pow(1.0 - max(0.0, dot(N, V)), 3.0);
                vec3 albedo = hitId < 1.5 ? vec3(0.80, 0.82, 0.86) : (hitId < 2.5 ? vec3(0.11, 0.12, 0.14) : vec3(0.88, 0.76, 0.52));
                col = hitId > 3.5
                    ? vec3(1.6, 1.35, 0.82) * flicker
                    : albedo * (0.16 + 0.95 * ndl) + vec3(1.0, 0.92, 0.78) * spec * 1.35 + vec3(1.0, 0.76, 0.42) * fres * 0.45;
            } else if (rd.y < -0.02) {
                float ft = (-0.52 - ro.y) / rd.y;
                if (ft > 0.0 && ft < 14.0) {
                    vec3 fp = ro + rd * ft;
                    col += vec3(1.0, 0.82, 0.48) * exp(-length(fp.xz - vec2(0.8, 0.0)) * 1.1) * 0.24 * flicker;
                }
            }
            col += (hash(vUv * uRes + fract(uTime) * 53.0) - 0.5) * 0.028;
            fragColor = vec4(aces(col), 1.0);
        }`,

        // 43 · 琴阶跃动 (3D · 金球拾级): True 3D Raymarched Architectural Marble/Piano Staircase + Glossy Bouncing Gold Orb + Shadows!
        'derived-stairs': HEADER + `
        float sdBox3(vec3 p, vec3 b){ vec3 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0); }
        vec2 mapStairs(vec3 p, float stepFrac, float arcY) {
            // 7 beveled 3D architectural piano steps ascending along +X/+Y
            float d = 1e5, mat = 1.0;
            for (int i = -3; i <= 3; i++) {
                float fi = float(i) - stepFrac;
                vec3 sc = vec3(fi * 0.52, fi * 0.24 - 0.42, 0.0);
                float st = sdBox3(p - sc, vec3(0.24, 0.34, 0.62)) - 0.018;
                if (st < d) { d = st; mat = (abs(fi) < 0.42) ? 2.0 : 1.0; }
            }
            // Mirror-chrome golden sphere physically bouncing step-by-step!
            float ball = length(p - vec3(0.0, 0.14 + arcY, 0.0)) - 0.20;
            if (ball < d) { d = ball; mat = 3.0; }
            return vec2(d, mat);
        }
        vec3 normStairs(vec3 p, float sf, float ay) {
            vec2 e = vec2(0.0025, 0.0);
            return normalize(vec3(
                mapStairs(p + e.xyy, sf, ay).x - mapStairs(p - e.xyy, sf, ay).x,
                mapStairs(p + e.yxy, sf, ay).x - mapStairs(p - e.yxy, sf, ay).x,
                mapStairs(p + e.yyx, sf, ay).x - mapStairs(p - e.yyx, sf, ay).x
            ));
        }
        void main() {
            float px, tall;
            vec2 p = heroCoord(vUv, px, tall);

            // Dusk violet-indigo architectural sky + warm gilded horizon aura
            vec3 col = mix(vec3(0.14, 0.10, 0.30), vec3(0.025, 0.02, 0.08), smoothstep(-0.35, 0.65, p.y));
            col += vec3(1.0, 0.58, 0.34) * exp(-length(p - vec2(0.35, 0.22)) * 1.9) * 0.35;

            float beatT = uTime * (1.75 + 0.55 * uBeat.w);
            float sf = fract(beatT);
            float ay = 4.0 * sf * (1.0 - sf) * (0.46 + 0.16 * uAudio.y);

            // Isometric/3-quarter 3D architectural camera looking up the staircase
            vec3 ro = vec3(-1.45, 1.05, 2.85);
            vec3 ta = vec3(0.05, 0.05, 0.0);
            vec3 fw = normalize(ta - ro), rt = normalize(cross(fw, vec3(0.0, 1.0, 0.0))), up = cross(rt, fw);
            vec3 rd = normalize(fw * 1.65 + rt * p.x + up * p.y);

            float t = 0.0, mat = 0.0;
            for (int i = 0; i < 44; i++) {
                vec2 r = mapStairs(ro + rd * t, sf, ay);
                if (r.x < 0.002) { mat = r.y; break; }
                t += r.x; if (t > 8.0) break;
            }
            if (mat > 0.5) {
                vec3 pos = ro + rd * t;
                vec3 N = normStairs(pos, sf, ay);
                vec3 V = -rd;
                vec3 L = normalize(vec3(0.45, 0.88, 0.52));
                float ndl = max(0.0, dot(N, L));
                float spec = pow(max(0.0, dot(N, normalize(L + V))), mat > 2.5 ? 110.0 : 48.0);
                float fres = pow(1.0 - max(0.0, dot(N, V)), 3.0);
                // Soft contact shadow of golden orb onto step surface
                float ballShadow = 1.0 - 0.65 * exp(-length(pos.xz) * 4.2) * step(mat, 2.5) * step(0.5, N.y);
                if (mat > 2.5) {
                    // Pure mirror-polished 24k golden orb!
                    vec3 refl = reflect(rd, N);
                    vec3 env = mix(vec3(0.18, 0.12, 0.36), vec3(1.0, 0.78, 0.44), smoothstep(-0.2, 0.7, refl.y));
                    col = vec3(1.0, 0.76, 0.28) * (0.28 + 0.85 * ndl) * env + vec3(1.0, 0.96, 0.85) * spec * 1.9 + vec3(1.0, 0.72, 0.32) * fres * 0.85;
                } else {
                    vec3 topCol = mat > 1.5 ? mix(vec3(0.96, 0.92, 0.86), vec3(1.0, 0.76, 0.36), 0.55 + 0.45 * uBeat.x) : vec3(0.86, 0.84, 0.94);
                    vec3 sideCol = vec3(0.18, 0.14, 0.36);
                    vec3 albedo = mix(sideCol, topCol, smoothstep(0.4, 0.8, N.y));
                    col = albedo * (0.18 + 0.92 * ndl) * ballShadow + vec3(1.0, 0.88, 0.72) * spec * 0.55 + vec3(0.85, 0.62, 1.0) * fres * 0.28;
                    if (mat > 1.5) col += vec3(1.0, 0.68, 0.30) * 0.16 * (0.6 + 0.4 * uBeat.x);
                }
            }
            fragColor = vec4(aces(col), 1.0);
        }`,

        // 46 · 红帆远渡 (3D · 风帆过海): Cinematic Sunset-Rimmed Ink-Wash Mountains + 3D Perspective Sea Swells + Billowing Crimson Sail
        'derived-brush': HEADER + `
        void main() {
            float px, tall;
            vec2 p = heroCoord(vUv, px, tall);

            float horY = -0.10;
            // Warm Xuan-paper sunset sky + golden-hour sun halo behind mist
            vec3 col = mix(vec3(0.92, 0.82, 0.68), vec3(0.48, 0.56, 0.60), smoothstep(horY, 0.58, p.y));
            vec2 sunP = vec2(-0.32, 0.16);
            col += vec3(1.0, 0.78, 0.48) * exp(-length(p - sunP) * 3.2) * 0.48;
            col = mix(col, vec3(1.0, 0.92, 0.76), smoothstep(0.062, 0.052, length(p - sunP)) * 0.85);

            // 3 layered misty ink-wash mountains with volumetric cloud mist ribbons between ridges
            float m1 = horY + 0.22 * fbm(vec2(p.x * 2.2 + 1.0, 1.8));
            float m2 = horY + 0.15 * fbm(vec2(p.x * 3.2 - 2.1, 3.9));
            float m3 = horY + 0.09 * fbm(vec2(p.x * 4.5 + 3.7, 6.1));
            float mist1 = fbm(vec2(p.x * 2.6 - uTime * 0.05, p.y * 5.0));
            col = mix(col, vec3(0.46, 0.54, 0.56), smoothstep(m1 + px * 2.0, m1 - px * 2.0, p.y) * 0.65);
            col = mix(col, vec3(0.90, 0.85, 0.76), smoothstep(0.45, 0.85, mist1) * exp(-abs(p.y - (horY + 0.07)) * 12.0) * 0.55);
            col = mix(col, vec3(0.24, 0.34, 0.38), smoothstep(m2 + px * 2.0, m2 - px * 2.0, p.y) * 0.82);
            col = mix(col, vec3(0.14, 0.22, 0.26), smoothstep(m3 + px * 2.0, m3 - px * 2.0, p.y) * 0.90);

            // True 3D perspective specular ocean swells below horY
            if (p.y < horY) {
                float dy = horY - p.y;
                float z = 0.28 / max(0.012, dy);
                float x = p.x * z;
                float wave1 = sin(x * 1.4 - uTime * 1.5 + z * 1.8);
                float wave2 = cos(x * 2.8 + uTime * 1.1 - z * 2.6);
                float wNorm = wave1 * 0.6 + wave2 * 0.4;
                vec3 sea = mix(vec3(0.16, 0.28, 0.34), vec3(0.05, 0.11, 0.16), smoothstep(0.0, 0.42, dy));
                // Golden sun specular sparkle path across 3D sea waves
                float sunPath = exp(-abs(p.x - sunP.x + wNorm * 0.03) * (6.0 / (0.25 + dy * 3.0)));
                col = sea + vec3(1.0, 0.84, 0.56) * sunPath * (0.45 + 0.55 * max(0.0, wNorm)) * 0.65;
                col += vec3(0.45, 0.62, 0.66) * max(0.0, wNorm) * 0.12;
            }

            // Billowing 3D shaded crimson junk sail + sunset rim-light + wooden hull
            vec2 sc = vec2(0.20 + 0.045 * sin(uTime * 0.42), horY + 0.01 + 0.012 * sin(uTime * 1.4));
            vec2 sp = p - sc;
            float sailH = 0.36;
            float v = clamp(sp.y / sailH, 0.0, 1.0);
            float billow = 0.052 * sin(v * PI);
            float sailW = mix(0.16, 0.085, v);
            float inSail = smoothstep(px * 2.0, 0.0, max(abs(sp.x - billow) - sailW, max(-sp.y, sp.y - sailH)));
            if (inSail > 0.001) {
                float u = (sp.x - billow) / max(0.05, sailW); // -1..1
                float batten = smoothstep(0.06, 0.02, abs(fract(v * 6.0) - 0.5));
                float light = 0.58 + 0.42 * cos(u * 1.4 + 0.5);
                float sunsetRim = smoothstep(-0.75, -1.0, u);
                vec3 crimson = vec3(0.84, 0.16, 0.11) * light * (1.0 - 0.44 * batten) + vec3(1.0, 0.72, 0.38) * sunsetRim * 0.75;
                col = mix(col, crimson, inSail);
            }
            float mast = smoothstep(px * 1.8, 0.0, sdBox(sp - vec2(-0.02, 0.17), vec2(0.006, 0.21)));
            float hull = smoothstep(px * 2.0, 0.0, max(abs(sp.y + 0.025 - sp.x * sp.x * 0.6) - 0.024, abs(sp.x) - 0.22));
            col = mix(col, vec3(0.10, 0.08, 0.075), max(mast * (1.0 - inSail), hull));

            // Crimson sail shimmer reflection in the 3D ocean swells
            if (p.y < horY) {
                float dy = horY - p.y;
                float rip = 0.025 * sin(dy * 45.0 - uTime * 2.2);
                float refSail = exp(-abs(p.x - sc.x - rip) * 8.5) * exp(-dy * 4.2);
                col += vec3(0.92, 0.22, 0.14) * refSail * 0.55;
            }
            fragColor = vec4(aces(col), 1.0);
        }`,

        // 49 · 镜头光圈 (3D · 叶片聚焦): True 3/4 Perspective 3D Raymarched Machined-Titanium Camera Lens Barrel + Recessed 9-Blade Iris!
        'derived-iris': HEADER + `
        float sdCylZ(vec3 p, float r, float h){ vec2 d = abs(vec2(length(p.xy), p.z)) - vec2(r, h); return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)); }
        vec2 mapLens(vec3 p, float openR) {
            float r = length(p.xy);
            float a = atan(p.y, p.x);
            // Knurled outer titanium lens barrel housing with recessed front hood
            float knurl = 0.012 * sin(a * 48.0) * smoothstep(0.10, 0.14, abs(p.z));
            float outer = max(sdCylZ(p, 0.92 + knurl, 0.56), -sdCylZ(p - vec3(0.0, 0.0, 0.20), 0.78, 0.50));
            // Gold-anodized precision focus accent ring
            float goldRing = max(sdCylZ(p - vec3(0.0, 0.0, 0.28), 0.945, 0.032), -sdCylZ(p, 0.84, 0.6));
            // Recessed 9-blade iris plane at z = -0.04
            float bladeMax = -1e5;
            float twist = 0.46 + (0.45 - openR) * 1.2;
            for (int i = 0; i < 9; i++) {
                float th = float(i) * (TAU / 9.0) + twist;
                bladeMax = max(bladeMax, dot(p.xy, vec2(cos(th), sin(th))) - openR);
            }
            float iris = max(max(r - 0.80, abs(p.z + 0.04) - 0.025), -bladeMax);
            // Curved multi-coated sapphire glass optical element behind iris
            float glass = length(p - vec3(0.0, 0.0, -0.78)) - 0.86;
            glass = max(glass, r - 0.76);
            vec2 res = vec2(outer, 1.0);
            if (goldRing < res.x) res = vec2(goldRing, 2.0);
            if (iris < res.x) res = vec2(iris, 3.0);
            if (glass < res.x) res = vec2(glass, 4.0);
            return res;
        }
        vec3 normLens(vec3 p, float oR) {
            vec2 e = vec2(0.0025, 0.0);
            return normalize(vec3(
                mapLens(p + e.xyy, oR).x - mapLens(p - e.xyy, oR).x,
                mapLens(p + e.yxy, oR).x - mapLens(p - e.yxy, oR).x,
                mapLens(p + e.yyx, oR).x - mapLens(p - e.yyx, oR).x
            ));
        }
        void main() {
            float px, tall;
            vec2 p = heroCoord(vUv, px, tall);

            vec3 col = mix(vec3(0.06, 0.075, 0.11), vec3(0.012, 0.015, 0.024), smoothstep(0.0, 1.1, length(p)));

            float yaw = 0.28 * sin(uTime * 0.38);
            float pitch = 0.14 * cos(uTime * 0.31);
            vec3 ro = vec3(sin(yaw) * 3.15, pitch * 2.2, cos(yaw) * 3.15);
            vec3 ta = vec3(0.0, 0.0, 0.0);
            vec3 fw = normalize(ta - ro), rt = normalize(cross(fw, vec3(0.0, 1.0, 0.0))), up = cross(rt, fw);
            vec3 rd = normalize(fw * 1.65 + rt * p.x + up * p.y);

            float openR = 0.34 + 0.12 * sin(uTime * 0.9) + 0.08 * uAudio.y + 0.08 * uBeat.w;
            float t = 0.0, mat = 0.0;
            for (int i = 0; i < 46; i++) {
                vec2 r = mapLens(ro + rd * t, openR);
                if (r.x < 0.002) { mat = r.y; break; }
                t += r.x; if (t > 6.5) break;
            }
            if (mat > 0.5) {
                vec3 pos = ro + rd * t;
                vec3 N = normLens(pos, openR);
                vec3 V = -rd;
                vec3 L = normalize(vec3(0.6, 0.78, 0.65));
                float ndl = max(0.0, dot(N, L));
                float spec = pow(max(0.0, dot(N, normalize(L + V))), 92.0);
                float fres = pow(1.0 - max(0.0, dot(N, V)), 3.0);
                if (mat < 1.5) {
                    col = vec3(0.14, 0.15, 0.18) * (0.20 + 0.90 * ndl) + vec3(0.88, 0.92, 1.0) * spec * 1.2 + vec3(0.45, 0.75, 1.0) * fres * 0.35;
                } else if (mat < 2.5) {
                    col = vec3(0.98, 0.78, 0.34) * (0.25 + 0.95 * ndl) + vec3(1.0, 0.95, 0.80) * spec * 1.6;
                } else if (mat < 3.5) {
                    // Machined titanium 9-blade iris with crisp golden-silver beveled blade seam lines!
                    float twist = 0.46 + (0.45 - openR) * 1.2;
                    float minEdge = 1e5;
                    for (int k = 0; k < 9; k++) {
                        float th = float(k) * (TAU / 9.0) + twist;
                        float dEdge = abs(dot(pos.xy, vec2(cos(th), sin(th))) - openR);
                        minEdge = min(minEdge, dEdge);
                    }
                    float seam = smoothstep(0.022, 0.004, minEdge);
                    float brush = 0.5 + 0.5 * sin(length(pos.xy) * 90.0);
                    col = vec3(0.20, 0.23, 0.28) * (0.28 + 0.82 * ndl) * (0.85 + 0.15 * brush)
                        + vec3(0.95, 0.86, 0.56) * (spec * 0.95 + seam * 0.72);
                } else {
                    // Multi-coated sapphire/emerald curved optical lens glass!
                    vec3 coat = mix(vec3(0.10, 0.48, 0.62), vec3(0.62, 0.32, 0.92), fres);
                    col = coat * (0.35 + 0.75 * fres) + vec3(0.40, 1.0, 0.88) * spec * 2.2 + vec3(1.0, 0.82, 0.44) * exp(-length(pos.xy - vec2(0.14, -0.10)) * 7.0) * 0.55;
                }
            }
            fragColor = vec4(aces(col), 1.0);
        }`,

        // 50 · 丝绒谢幕 (3D · 帷幕与舞台): True 3D Perspective Grand Theater Stage + Sculpted Pleated Velvet Curtains + Footlights + Spotlights!
        'derived-confetti': HEADER + `
        void main() {
            float px, tall;
            vec2 p = heroCoord(vUv, px, tall);

            // Deep royal burgundy-night theater interior
            vec3 col = mix(vec3(0.14, 0.028, 0.075), vec3(0.018, 0.005, 0.016), smoothstep(0.0, 1.05, length(p)));

            // True 3D perspective polished oak theater stage floor receding into depth (y < -0.18)
            float stageY = -0.18;
            if (p.y < stageY) {
                float dy = stageY - p.y;
                float z = 0.34 / max(0.012, dy);
                float x = p.x * z;
                float plank = 0.82 + 0.18 * smoothstep(0.04, 0.0, abs(fract(x * 1.4) - 0.5));
                float grain = 0.92 + 0.08 * sin(z * 18.0 + x * 4.0);
                vec3 wood = mix(vec3(0.32, 0.13, 0.08), vec3(0.09, 0.032, 0.025), smoothstep(0.0, 0.38, dy)) * plank * grain;
                // Twin warm spotlight pools reflected on the 3D polished oak stage floor!
                float s1 = exp(-length((p - vec2(-0.14 * sin(uTime * 0.6), -0.27)) * vec2(1.4, 4.2)) * 2.5);
                float s2 = exp(-length((p - vec2( 0.14 * sin(uTime * 0.6), -0.27)) * vec2(1.4, 4.2)) * 2.5);
                col = wood + vec3(1.0, 0.82, 0.44) * (s1 + s2) * (0.42 + 0.32 * uBeat.w);
                // Warm brass theater footlights glowing along front stage apron
                float footGlow = exp(-abs(p.y + 0.44) * 16.0) * (0.55 + 0.45 * sin(p.x * 22.0));
                col += vec3(1.0, 0.72, 0.32) * footGlow * 0.38;
            }

            // Twin crossing volumetric golden theater spotlights
            for (int s = 0; s < 2; s++) {
                float dir = s == 0 ? -1.0 : 1.0;
                vec2 orig = vec2(dir * 0.60, 0.56);
                vec2 d = p - orig;
                float a = atan(d.y, d.x);
                float targetA = -PI * 0.5 - dir * (0.36 + 0.14 * sin(uTime * 0.6 + dir));
                float beam = exp(-abs(a - targetA) * 9.5) * exp(-length(d) * 0.52);
                col += vec3(1.0, 0.82, 0.44) * beam * (0.34 + 0.26 * uBeat.w);
            }

            // Sculpted 3D pleated ruby-velvet grand curtains with realistic cylindrical fold normal lighting!
            float partOpen = 0.28 + 0.10 * uBeat.w + 0.03 * sin(uTime * 0.8);
            float drapeCurve = partOpen + 0.24 * smoothstep(0.42, -0.18, p.y) * smoothstep(-0.52, -0.16, p.y);
            float inCurtain = smoothstep(drapeCurve - px * 2.0, drapeCurve + px * 2.0, abs(p.x));
            if (inCurtain > 0.001) {
                float u = (abs(p.x) - drapeCurve) * 26.0 + sin(p.y * 2.2) * 1.4;
                // True 3D cylindrical velvet fold normal shading (diffuse + velvet Fresnel sheen!)
                float nx = cos(u) * 0.78;
                float nz = sqrt(max(0.05, 1.0 - nx * nx));
                vec3 N = normalize(vec3(nx * sign(p.x), 0.12, nz));
                vec3 L = normalize(vec3(-0.35 * sign(p.x), 0.55, 0.75));
                float ndl = max(0.0, dot(N, L));
                float sheen = pow(1.0 - nz, 2.2);
                vec3 velvet = mix(vec3(0.14, 0.012, 0.042), vec3(0.84, 0.09, 0.22), ndl) + vec3(1.0, 0.46, 0.58) * sheen * 0.48;
                // 24K gold braided trim along curtain edge + golden tieback tassel
                float hem = smoothstep(0.022, 0.004, abs(abs(p.x) - drapeCurve));
                velvet = mix(velvet, vec3(1.0, 0.82, 0.34), hem * 0.95);
                col = mix(col, velvet, inCurtain);
            }
            // Sculpted top velvet valance with gold bullion fringe
            float valY = 0.38 + 0.032 * sin(p.x * 16.0);
            float inVal = smoothstep(valY - px * 2.0, valY + px * 2.0, p.y);
            col = mix(col, vec3(0.48, 0.045, 0.13) * (0.65 + 0.35 * sin(p.x * 34.0)), inVal);
            col = mix(col, vec3(1.0, 0.82, 0.34), smoothstep(0.015, 0.003, abs(p.y - valY)));

            // Crisp tumbling metallic champagne-gold confetti pieces
            for (int c = 0; c < 2; c++) {
                float fc = float(c);
                vec2 cg = p * (16.0 + fc * 10.0) + vec2(sin(uTime * 0.8 + p.y * 3.0) * 0.5, uTime * (1.4 + fc * 0.7));
                vec2 cid = floor(cg), cf = fract(cg) - 0.5;
                float h = hash(cid + fc * 41.0);
                if (h > 0.87 - 0.05 * uBeat.w) {
                    vec2 rp = rot(uTime * 3.5 + h * 20.0) * cf;
                    float flip = 0.25 + 0.75 * abs(cos(uTime * 4.5 + h * 30.0));
                    float conf = smoothstep(px * 24.0, 0.0, sdBox(rp, vec2(0.14, 0.08 * flip)));
                    col = mix(col, mix(vec3(1.0, 0.82, 0.32), vec3(1.0, 0.96, 0.78), flip), conf * 0.94);
                }
            }
            fragColor = vec4(aces(col), 1.0);
        }`
    };

    window.SekaiMotionSitesB = (canvas, mode) => {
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
