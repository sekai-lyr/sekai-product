// SekaiMusic · 24–50 号 3D 演出 WebGL2 PBR 渲染引擎 (独立电影构图 / 实时音频驱动 / 60fps)
(() => {
    'use strict';

    const VERTEX = `#version 300 es
void main(){
    gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0);
}`;

    const COMMON = `#version 300 es
precision highp float;
out vec4 fragColor;

uniform vec2 uRes;
uniform float uTime;
uniform vec4 uAudio; // x:rms, y:bass, z:mid/vocal, w:treble
uniform vec4 uBeat;  // x:beatPulse, y:transient, z:sectionEnergy, w:isChorus
uniform vec4 uStage; // x:q(lyricProgress), y:enter, z:exit, w:isInterlude
uniform float uLine;
uniform float uSong;

#define PI 3.14159265
#define TAU 6.28318531
#define sat(x) clamp((x), 0.0, 1.0)

mat2 rot(float a){ float s=sin(a), c=cos(a); return mat2(c, s, -s, c); }

float hash11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float hash21(vec2 p){ vec3 v=fract(p.xyx*.1031); v+=dot(v,v.yzx+33.33); return fract((v.x+v.y)*v.z); }
vec2 hash22(vec2 p){ vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); p3+=dot(p3,p3.yzx+33.33); return fract((p3.xx+p3.yz)*p3.zy); }

float noise(vec2 p){
    vec2 i=floor(p), f=fract(p);
    f=f*f*(3.0-2.0*f);
    return mix(mix(hash21(i), hash21(i+vec2(1,0)), f.x),
               mix(hash21(i+vec2(0,1)), hash21(i+vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p){
    float s=0.0, a=0.56;
    mat2 m=mat2(0.80,0.60,-0.60,0.80);
    for(int i=0;i<3;i++){ s+=a*noise(p); p=m*p*2.04+vec2(17.1,9.3); a*=0.48; }
    return s;
}
float fbm5(vec2 p){
    float s=0.0, a=0.54;
    mat2 m=mat2(0.80,0.60,-0.60,0.80);
    for(int i=0;i<4;i++){ s+=a*noise(p); p=m*p*2.03+vec2(11.7,5.3); a*=0.48; }
    return s;
}

float sdBox(vec3 p, vec3 b){ vec3 q=abs(p)-b; return length(max(q,0.0))+min(max(q.x,max(q.y,q.z)),0.0); }
float sdRoundBox(vec3 p, vec3 b, float r){ return sdBox(p, b-vec3(r))-r; }
float sdCyl(vec3 p, float r, float h){ vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,h); return min(max(d.x,d.y),0.0)+length(max(d,0.0)); }
float sdTorus(vec3 p, vec2 t){ vec2 q=vec2(length(p.xz)-t.x, p.y); return length(q)-t.y; }
float sdCap(vec3 p, vec3 a, vec3 b, float r){ vec3 pa=p-a, ba=b-a; float h=sat(dot(pa,ba)/max(1e-5,dot(ba,ba))); return length(pa-ba*h)-r; }
float sdEllipsoid(vec3 p, vec3 r){ float k0=length(p/r); float k1=length(p/(r*r)); return k0*(k0-1.0)/max(1e-4,k1); }
float sdCone(vec3 p, float r1, float r2, float h){
    vec2 q=vec2(length(p.xz), p.y);
    float b=(r1-r2)/h, a=sqrt(max(0.001,1.0-b*b));
    float k=dot(q,vec2(-b,a));
    if(k<0.0) return length(q)-r1;
    if(k>a*h) return length(q-vec2(0.0,h))-r2;
    return dot(q,vec2(a,b))-r1;
}
float smin(float a, float b, float k){ float h=max(k-abs(a-b),0.0)/max(k,1e-4); return min(a,b)-h*h*k*0.25; }
float repLim(float x, float s, float n){ return x - s*clamp(round(x/s), -n, n); }
void opU(inout vec2 m, float d, float id){ if(d<m.x) m=vec2(d,id); }

// Spectral rainbow dispersion approximation (physical visible spectrum 400-700nm)
vec3 spectral(float t){
    t = sat(t);
    vec3 c;
    c.r = smoothstep(0.42, 0.72, t) - 0.15*smoothstep(0.92, 1.0, t) + 0.25*smoothstep(0.18, 0.0, t);
    c.g = smoothstep(0.12, 0.45, t) * (1.0 - smoothstep(0.68, 0.96, t));
    c.b = smoothstep(0.0, 0.22, t) * (1.0 - smoothstep(0.44, 0.68, t));
    return pow(sat(c), vec3(0.85));
}

// ACES Filmic tone mapping
vec3 aces(vec3 x){
    return sat((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14));
}

// GGX PBR shading helper
vec3 pbrShade(vec3 n, vec3 v, vec3 l, vec3 albedo, float rough, float metal, vec3 keyCol, vec3 ambCol, float ao, float sh){
    vec3 h = normalize(l + v);
    float ndl = max(dot(n, l), 0.0);
    float ndv = max(dot(n, v), 0.001);
    float ndh = max(dot(n, h), 0.0);
    float vdh = max(dot(v, h), 0.0);

    vec3 F0 = mix(vec3(0.04), albedo, metal);
    vec3 F = F0 + (1.0 - F0) * pow(1.0 - vdh, 5.0);
    float a = max(0.04, rough * rough);
    float a2 = a * a;
    float denom = ndh * ndh * (a2 - 1.0) + 1.0;
    float D = a2 / (PI * denom * denom + 1e-5);
    float k = (rough + 1.0); k = (k * k) / 8.0;
    float G = (ndv / (ndv * (1.0 - k) + k)) * (ndl / (ndl * (1.0 - k) + k + 1e-4));
    vec3 spec = (D * F * G) / (4.0 * ndv * ndl + 0.001);
    vec3 kD = (1.0 - F) * (1.0 - metal);
    vec3 direct = (kD * albedo / PI + spec) * keyCol * ndl * sh;
    vec3 env = mix(ambCol * 0.45, ambCol * 1.15, n.y * 0.5 + 0.5) * albedo * (1.0 - metal * 0.65);
    // Fresnel environment rim reflection
    vec3 envSpec = ambCol * F * (1.0 - rough * 0.72) * (0.45 + 0.55 * pow(1.0 - ndv, 3.0));
    return (direct + (env + envSpec) * ao);
}

mat3 lookAt(vec3 ro, vec3 ta, float roll){
    vec3 cw = normalize(ta - ro);
    vec3 cp = vec3(sin(roll), cos(roll), 0.0);
    vec3 cu = normalize(cross(cw, cp));
    vec3 cv = cross(cu, cw);
    return mat3(cu, cv, cw);
}
`;

    // Helper template for raymarched scenes with custom map, material, sky, floor, post, camera
    function buildRaymarchShader(cfg) {
        return `${COMMON}
${cfg.helpers || ''}
vec2 mapScene(vec3 p){
    vec2 m = vec2(80.0, 0.0);
${cfg.map}
    return m;
}
vec3 calcNormal(vec3 p){
    vec2 e = vec2(0.0022, -0.0022);
    return normalize(e.xyy*mapScene(p+e.xyy).x + e.yyx*mapScene(p+e.yyx).x +
                     e.yxy*mapScene(p+e.yxy).x + e.xxx*mapScene(p+e.xxx).x);
}
float calcAO(vec3 p, vec3 n){
    float occ = 0.0, sca = 1.0;
    for(int i=0;i<3;i++){
        float h = 0.04 + 0.16*float(i);
        float d = mapScene(p + h*n).x;
        occ += (h - d)*sca;
        sca *= 0.65;
    }
    return sat(1.0 - 2.1*occ);
}
float calcShadow(vec3 ro, vec3 rd, float mint, float maxt){
    float res = 1.0, t = mint;
    for(int i=0;i<8;i++){
        float h = mapScene(ro + rd*t).x;
        res = min(res, 7.0*h/t);
        t += clamp(h, 0.04, 0.36);
        if(res < 0.04 || t > maxt) break;
    }
    return sat(res);
}
vec3 renderSky(vec3 rd, vec2 uv){
${cfg.sky}
}
void main(){
    vec2 uv = gl_FragCoord.xy / uRes;
    float ar = uRes.x / max(1.0, uRes.y);
    bool tall = ar < 1.05;
    float rms = uAudio.x, bass = uAudio.y, mid = uAudio.z, treble = uAudio.w;
    float beat = uBeat.x, trans = uBeat.y, secE = uBeat.z, chorus = uBeat.w;
    float q = uStage.x, enter = uStage.y, exitP = uStage.z, interlude = uStage.w;
${cfg.camera}
    vec3 col = renderSky(rd, uv);
    float floorY = ${cfg.floorY !== undefined ? cfg.floorY : '-1.25'};
    float floorT = (${cfg.hasFloor === false ? 'false' : 'rd.y < -0.002'}) ? (floorY - ro.y) / rd.y : 99.0;
    float maxDist = ${cfg.maxDist || '24.0'};
    float tHit = 0.15, matId = 0.0;
    float limitT = min(maxDist, floorT > 0.0 ? floorT : maxDist);
    for(int i=0;i<${Math.min(cfg.steps || 56, 58)};i++){
        if(tHit > limitT) break;
        vec2 h = mapScene(ro + rd*tHit);
        if(h.x < 0.0020*tHit + 0.0010){ matId = h.y; break; }
        tHit += h.x * ${cfg.stepScale || '0.94'};
    }
    if(matId > 0.5){
        vec3 p = ro + rd*tHit;
        vec3 n = calcNormal(p);
        float ao = calcAO(p, n);
${cfg.shade}
    } else if(${cfg.hasFloor === false ? 'false' : 'floorT > 0.0 && floorT < 42.0'}){
        vec3 p = ro + rd*floorT;
${cfg.floor || 'col = mix(col, vec3(0.06), 0.5);'}
    }
${cfg.post || ''}
    col = aces(col);
    col = pow(col, vec3(0.96));
    col += (hash21(gl_FragCoord.xy + 17.0) - 0.5) * 0.008;
    fragColor = vec4(col, 1.0);
}`;
    }

    const SHADERS = {
        // 24 · 活版滚筒 · Printing Press Workshop (Low-angle macro + cast iron press + 3 rollers + moving paper ribbon)
        'derived-press': buildRaymarchShader({
            floorY: '-1.08',
            camera: `
    float yaw = -0.34 + 0.16*sin(uTime*0.24) + 0.06*chorus*sin(uTime*0.7);
    float pitch = 0.24 + 0.06*cos(uTime*0.19);
    vec3 ro = vec3(sin(yaw)*5.1, 1.35 + pitch*2.2, cos(yaw)*5.1);
    vec3 ta = vec3(0.0, -0.12, 0.25);
    mat3 cam = lookAt(ro, ta, 0.02*sin(uTime*0.3));
    vec2 sc = (uv - (tall ? vec2(0.5, 0.686) : vec2(0.5, 0.36))) * vec2(ar, 1.0);
    float lens = (tall ? min(0.46*ar/0.462, 0.46*1.35) : 1.18) *
        (1.0 + 0.045*chorus + 0.016*rms - 0.065*interlude);
    vec3 rd = normalize(cam * vec3(sc, lens));`,
            map: `
    vec3 qv = p; qv.xz = rot(0.22)*qv.xz;
    // Heavy cast-iron flatbed & table rails
    opU(m, sdRoundBox(qv - vec3(0.0, -0.82, 0.0), vec3(2.2, 0.16, 1.65), 0.05), 1.0);
    opU(m, sdRoundBox(qv - vec3(0.0, -0.62, 0.0), vec3(1.95, 0.05, 1.45), 0.02), 2.0);
    // Side cast-iron A-frame arches
    vec3 sf = qv; sf.x = abs(sf.x) - 1.72;
    opU(m, sdRoundBox(sf - vec3(0.0, 0.12, -0.15), vec3(0.14, 1.05, 0.58), 0.04), 1.0);
    opU(m, sdCyl(sf.yxz - vec3(0.82, 0.0, -0.15), 0.28, 0.18), 4.0);
    // Three ink rollers rotating with music & lyric progress
    for(int i=0;i<3;i++){
        float fi = float(i);
        vec3 rp = qv - vec3(0.0, -0.24 + fi*0.56, -0.15 + (i==1?0.24:-0.08));
        float rRad = i==0 ? 0.30 : (i==1 ? 0.24 : 0.21);
        opU(m, sdCyl(rp.yxz, rRad, 1.54), 10.0 + fi);
        opU(m, sdCyl(rp.yxz, 0.085, 1.98), 4.0); // brass axle
    }
    // Moving cream paper sheet feeding out over the front edge
    float feed = sin(p.z*2.8 - uTime*1.6)*0.025*smoothstep(0.4, 2.2, qv.z);
    opU(m, sdBox(qv - vec3(0.0, -0.55 + feed, 0.95), vec3(1.28, 0.014, 1.45)), 3.0);
    // Brass lead-type blocks arranged on front right tray
    vec3 tb = qv - vec3(1.25, -0.54, 1.15);
    tb.x = repLim(tb.x, 0.14, 3.0); tb.z = repLim(tb.z, 0.14, 2.0);
    opU(m, sdBox(tb, vec3(0.055, 0.08 + 0.03*hash21(floor(qv.xz*7.0)), 0.055)), 4.0);`,
            sky: `
    vec3 col = mix(vec3(0.09,0.055,0.05), vec3(0.24,0.13,0.09), exp(-abs(rd.y+0.08)*2.8));
    // Warm overhead workshop pendant glow
    float lamp = exp(-length(rd.xy - vec2(-0.12, 0.34))*4.5);
    col += vec3(1.0, 0.72, 0.42) * lamp * (0.45 + 0.25*uAudio.x);
    return col;`,
            shade: `
    vec3 keyDir = normalize(vec3(-0.45, 0.85, 0.52));
    float sh = calcShadow(p + n*0.015, keyDir, 0.04, 8.0);
    vec3 albedo = vec3(0.14, 0.13, 0.14); float rough = 0.45, metal = 0.65;
    if(matId==2.0){ albedo = vec3(0.25, 0.18, 0.14); rough=0.35; metal=0.2; }
    else if(matId==3.0){
        // Cream textured rag paper with printed vermilion & ink register bars
        vec2 pu = (rot(0.22)*p.xz);
        float grain = noise(pu*65.0)*0.05;
        albedo = vec3(0.95, 0.91, 0.81) - grain;
        float stripe = step(0.86, fract(pu.y*4.5 - uTime*0.35));
        float redBar = step(0.92, fract(pu.y*1.5 - uTime*0.18)) * step(abs(pu.x), 1.05);
        albedo = mix(albedo, vec3(0.12,0.11,0.14), stripe*0.55);
        albedo = mix(albedo, vec3(0.84,0.19,0.13), redBar*0.85);
        rough = 0.78; metal = 0.0;
    } else if(matId==4.0){ albedo = vec3(0.88, 0.68, 0.34); rough=0.24; metal=0.92; }
    else if(matId>=10.0){
        float ang = atan(p.y+0.24, p.z+0.15) + uTime*(1.4 + bass*2.0)*(matId==11.0?-1.0:1.0);
        float inkBands = 0.5 + 0.5*sin(ang*8.0);
        albedo = matId==10.0 ? mix(vec3(0.76,0.16,0.12), vec3(0.94,0.28,0.18), inkBands)
               : matId==11.0 ? mix(vec3(0.10,0.24,0.34), vec3(0.18,0.42,0.54), inkBands)
               : mix(vec3(0.14,0.12,0.16), vec3(0.28,0.24,0.30), inkBands);
        rough = 0.22; metal = 0.15;
    }
    vec3 keyCol = vec3(1.55, 1.28, 0.96) * (0.95 + 0.35*beat);
    col = pbrShade(n, -rd, keyDir, albedo, rough, metal, keyCol, vec3(0.26,0.19,0.16), ao, sh);
    col = mix(col, renderSky(rd, uv), smoothstep(9.0, 22.0, tHit)*0.65);
    float fiber=noise(p.xz*vec2(180.0,52.0));
    col*=0.92+0.16*fiber;
    col+=vec3(0.38,0.21,0.08)*exp(-24.0*abs(reflect(rd,n).y-0.62))*ao;`,
            floor: `
    float wood = fbm(p.xz * vec2(1.8, 18.0));
    vec3 wCol = mix(vec3(0.14,0.08,0.055), vec3(0.26,0.15,0.095), wood);
    float sh = calcShadow(p + vec3(0,0.02,0), normalize(vec3(-0.45,0.85,0.52)), 0.05, 8.0);
    wCol *= (0.35 + 0.65*sh) * exp(-dot(p.xz,p.xz)*0.045);
    col = mix(wCol, col, smoothstep(7.0, 24.0, floorT));`
        }),

    // 25 · 日冕掠影 · Total Solar Eclipse
        'derived-eclipse': buildRaymarchShader({
            hasFloor: false,
            steps: 72,
            camera: `
    float yaw = 0.18*sin(uTime*0.16);
    vec3 ro = vec3(sin(yaw)*6.4, 0.35*sin(uTime*0.12), cos(yaw)*6.4);
    vec3 ta = vec3(0.0, 0.0, 0.0);
    mat3 cam = lookAt(ro, ta, 0.03*sin(uTime*0.14));
    vec2 sc = (uv - (tall ? vec2(0.5, 0.686) : vec2(0.5, 0.64))) * vec2(ar, 1.0);
    float lens = (tall ? min(0.65*ar/0.462, 0.65*1.35) : 1.26) *
        (1.0 + 0.1*chorus + 0.016*rms - 0.065*interlude);
    vec3 rd = normalize(cam * vec3(sc, lens));`,
            map: `
    // Obsidian moon disc (fast analytic sphere; lunar crater relief shaded in surface pass)
    opU(m, length(p) - 1.18, 1.0);
    // Two tilted gravitational accretion rings
    vec3 r1 = p; r1.xy = rot(0.32)*r1.xy; r1.yz = rot(0.26 + 0.08*sin(uTime*0.28))*r1.yz;
    opU(m, sdTorus(r1, vec2(1.92, 0.018 + 0.008*uBeat.x)), 2.0);
    vec3 r2 = p; r2.xy = rot(-0.22)*r2.xy; r2.yz = rot(-0.18 + 0.06*cos(uTime*0.21))*r2.yz;
    opU(m, sdTorus(r2, vec2(2.38, 0.010)), 3.0);
    // Orbiting moonlet catching golden rim light
    float oa = uTime*0.38 + uStage.x*1.2;
    vec3 satP = r1 - vec3(1.92*cos(oa), 0.0, 1.92*sin(oa));
    opU(m, length(satP) - 0.13, 4.0);`,
            sky: `
    vec3 col = mix(vec3(0.015,0.012,0.038), vec3(0.075,0.035,0.085), exp(-abs(rd.y)*3.2));
    // Deep galactic dust nebula
    float neb = fbm5(rd.xy*3.4 + vec2(uTime*0.012, -0.4));
    col += vec3(0.18, 0.07, 0.14) * pow(neb, 2.2) * (0.7 + 0.4*uBeat.z);
    // Crisp starfield
    vec2 sg = rd.xy * 190.0;
    float s = hash21(floor(sg));
    col += vec3(0.85, 0.90, 1.0) * step(0.972, s) * exp(-22.0*length(fract(sg)-0.5)) * (0.6 + 0.4*sin(uTime*2.5 + s*80.0));
    return col;`,
            shade: `
    vec3 keyDir = normalize(vec3(0.55, 0.35, -0.75));
    if(matId==1.0){
        float rim = pow(1.0 - sat(dot(n, -rd)), 3.4);
        float tex = fbm(p.xy*5.5);
        col = vec3(0.025, 0.022, 0.042)*(0.7+0.5*tex) + vec3(1.8, 0.72, 0.25)*rim*(1.1 + 0.9*beat + 0.5*chorus);
    } else if(matId==2.0){
        col = vec3(1.7, 0.78, 0.32) * (0.9 + 0.6*beat + 0.3*treble);
    } else if(matId==3.0){
        col = vec3(0.95, 0.85, 0.72) * (0.65 + 0.35*mid);
    } else {
        col = pbrShade(n, -rd, keyDir, vec3(0.82,0.74,0.66), 0.52, 0.1, vec3(1.9,1.1,0.55), vec3(0.12,0.09,0.18), ao, 1.0);
    }
    float crater=fbm(n.xy*19.0);
    col*=0.78+0.42*crater;
    col+=vec3(0.68,0.24,0.04)*pow(1.0-sat(dot(n,-rd)),6.0)*(0.32+treble);`,
            post: `
    // Radial volumetric solar corona & diamond-ring flare behind moon
    vec2 cPos = sc + lens*vec2(dot(ro,cam[0]),dot(ro,cam[1]))/dot(-ro,cam[2]);
    float rad = length(cPos);
    float ang = atan(cPos.y, cPos.x);
    float edge = lens*1.174/sqrt(dot(ro,ro)-1.378);
    float coronaBand = exp(-max(0.0, rad - edge) * (8.5 - 2.2*chorus));
    float rays = 0.55 + 0.45*fbm(vec2(ang*6.0, rad*7.0 - uTime*0.35));
    float plumes = pow(0.5 + 0.5*cos(ang*2.0 - 0.55), 3.0) * exp(-max(0.0, rad - edge)*3.6);
    float maskOut = smoothstep(edge*0.92, edge*1.04, rad);
    col += vec3(1.35, 0.52, 0.16) * coronaBand * rays * maskOut * (0.85 + 0.55*bass + 0.35*chorus);
    col += vec3(1.0, 0.78, 0.48) * plumes * maskOut * (0.55 + 0.35*mid);
    // Diamond ring flash at upper-right rim on beats & transitions
    vec2 dPos = cPos - vec2(cos(0.62), sin(0.62)) * edge * 1.02;
    float diamond = exp(-length(dPos)*28.0) + 0.35*exp(-abs(dPos.x+dPos.y)*65.0)*exp(-length(dPos)*7.0)
                  + 0.35*exp(-abs(dPos.x-dPos.y)*65.0)*exp(-length(dPos)*7.0);
    col += vec3(1.8, 1.45, 0.95) * diamond * (0.55 + 0.85*beat + 0.7*trans);`
        }),

        // 26 · 织梭经纬 · Silk Loom (Diagonal macro loom frame, woven shimmering warp & weft threads, flying brass shuttle)
        'derived-loom': buildRaymarchShader({
            floorY: '-1.35',
            camera: `
    float yaw = 0.42 + 0.12*sin(uTime*0.22);
    vec3 ro = vec3(sin(yaw)*4.7, 0.42 + 0.18*cos(uTime*0.18), cos(yaw)*4.7);
    vec3 ta = vec3(0.0, 0.08, 0.0);
    mat3 cam = lookAt(ro, ta, -0.04);
    vec2 sc = (uv - (tall ? vec2(0.5, 0.686) : vec2(0.5, 0.68))) * vec2(ar, 1.0);
    float lens = (tall ? min(0.51*ar/0.462, 0.51*1.35) : 0.88) *
        (1.0 + 0.06*chorus + 0.016*rms - 0.065*interlude);
    vec3 rd = normalize(cam * vec3(sc, lens));`,
            map: `
    // Polished mahogany loom frame
    vec3 sf = p; sf.x = abs(sf.x) - 1.85;
    opU(m, sdRoundBox(sf - vec3(0.0, 0.1, 0.0), vec3(0.11, 1.65, 0.14), 0.03), 1.0);
    vec3 hb = p; hb.y = abs(hb.y - 0.1) - 1.42;
    opU(m, sdCyl(hb.yxz, 0.13, 2.02), 1.0);
    // Warp threads (vertical silk)
    vec3 wp = p; wp.x = repLim(wp.x, 0.105, 16.0);
    float colIdx = round(p.x/0.105);
    float weaveZ = 0.055 * cos(p.y*22.0 + PI*colIdx);
    float waveBeat = 0.025 * sin(p.y*6.0 - uTime*3.0) * (uAudio.z + 0.25);
    opU(m, sdBox(vec3(wp.x, p.y-0.1, p.z - weaveZ - waveBeat), vec3(0.026, 1.38, 0.018))*0.65, 2.0);
    // Weft threads (horizontal terracotta/gold silk)
    vec3 wf = p; wf.y = repLim(wf.y - 0.1, 0.105, 11.0);
    opU(m, sdBox(vec3(p.x, wf.y, p.z + weaveZ - waveBeat), vec3(1.72, 0.032, 0.019))*0.65, 3.0);
    // Flying brass & rosewood shuttle sweeping across on beat/q
    float shX = sin(uTime*1.35 + uStage.x*PI) * 1.45;
    vec3 sp = p - vec3(shX, -0.05 + 0.25*sin(uLine*1.7), 0.24);
    opU(m, sdEllipsoid(sp, vec3(0.52, 0.11, 0.13)), 4.0);`,
            sky: `
    vec3 col = mix(vec3(0.03,0.09,0.095), vec3(0.09,0.22,0.21), exp(-abs(rd.y-0.05)*2.5));
    col += vec3(0.85,0.52,0.26) * exp(-length(rd.xy - vec2(-0.35, 0.25))*3.2) * 0.28;
    return col;`,
            shade: `
    vec3 keyDir = normalize(vec3(-0.55, 0.72, 0.65));
    vec3 albedo = vec3(0.24, 0.13, 0.08); float rough = 0.36, metal = 0.12;
    if(matId==2.0){ albedo = vec3(0.95, 0.87, 0.70); rough=0.32; metal=0.15; }
    else if(matId==3.0){
        float band = 0.5 + 0.5*sin(p.y*9.0 + uLine);
        albedo = mix(vec3(0.84, 0.38, 0.22), vec3(0.94, 0.72, 0.34), band);
        rough = 0.28; metal = 0.28;
    } else if(matId==4.0){ albedo = vec3(0.94, 0.74, 0.36); rough=0.18; metal=0.92; }
    col = pbrShade(n, -rd, keyDir, albedo, rough, metal, vec3(1.5,1.25,0.92)*(0.9+0.35*beat), vec3(0.14,0.28,0.26), ao, 1.0);
    // Anisotropic silk sheen
    if(matId==2.0 || matId==3.0) col += vec3(0.95,0.82,0.55)*pow(1.0-abs(dot(n,-rd)), 3.0)*0.22;
    vec2 thread=p.xy*118.0;
    col*=0.88+0.12*abs(cos(thread.x+thread.y));
    col+=vec3(0.44,0.32,0.17)*pow(abs(n.z),16.0)*ao*mid;`,
            floor: `
    vec3 g = mix(vec3(0.03,0.08,0.08), vec3(0.07,0.16,0.15), noise(p.xz*3.0));
    col = mix(g, col, smoothstep(5.0, 22.0, floorT));`
        }),

        // 27 · 夜曲琴键 · Grand Piano Recital (Full concert grand keyboard, pressed keys driven by audio bands, red felt, strings, glossy lid reflection, spotlight)
        'derived-piano': buildRaymarchShader({
            floorY: '-1.12',
            camera: `
    float yaw = -0.52 + 0.14*sin(uTime*0.21) + 0.08*chorus*sin(uTime*0.45);
    float elev = 0.54 + 0.06*cos(uTime*0.18);
    vec3 ro = vec3(sin(yaw)*cos(elev)*5.2, sin(elev)*5.2, cos(yaw)*cos(elev)*5.2);
    vec3 ta = vec3(0.0, -0.25, -0.15);
    mat3 cam = lookAt(ro, ta, 0.02*sin(uTime*0.2));
    vec2 sc = (uv - (tall ? vec2(0.5, 0.686) : vec2(0.5, 0.405))) * vec2(ar, 1.0);
    float lens = (tall ? min(0.49*ar/0.462, 0.49*1.35) : 1.22) *
        (1.0 + 0.095*chorus + 0.016*rms - 0.065*interlude);
    vec3 rd = normalize(cam * vec3(sc, lens));`,
            map: `
    vec3 qv = p;
    // White keys (21 visible) pressed dynamically by audio spectrum & lyric cursor
    float kIdx = clamp(round(qv.x / 0.255), -10.0, 10.0);
    float activeK = (uStage.x * 20.0) - 10.0;
    float melodyHit = exp(-pow((kIdx - activeK)*0.95, 2.0)) * uAudio.z;
    float bassHit = exp(-pow((kIdx + 6.0)*0.55, 2.0)) * uAudio.y * 0.85;
    float trebHit = exp(-pow((kIdx - 6.0)*0.55, 2.0)) * uAudio.w * 0.75;
    float press = clamp(melodyHit + bassHit + trebHit, 0.0, 1.0);
    vec3 wk = qv - vec3(kIdx*0.255, -0.52 - press*0.095, 0.28);
    wk.yz = rot(press * 0.075) * wk.yz;
    opU(m, sdRoundBox(wk, vec3(0.114, 0.11, 0.92), 0.015), 1.0 + step(0.42, press)*0.5);
    // Black keys
    float bIdx = clamp(round((qv.x - 0.1275) / 0.255), -10.0, 9.0);
    float m7 = mod(bIdx + 14.0, 7.0);
    if(m7 != 2.0 && m7 != 6.0){
        float bPress = exp(-pow((bIdx - activeK + 0.5)*1.1, 2.0)) * (bIdx< -3.0?uAudio.y:bIdx>3.0?uAudio.w:uAudio.z)*0.9;
        vec3 bk = qv - vec3(bIdx*0.255 + 0.1275, -0.35 - bPress*0.06, -0.14);
        opU(m, sdRoundBox(bk, vec3(0.062, 0.115, 0.54), 0.016), 2.0);
    }
    // Red velvet felt strip behind keys
    opU(m, sdBox(qv - vec3(0.0, -0.26, -0.57), vec3(2.85, 0.04, 0.05)), 3.0);
    // Glossy ebony piano body, cheek blocks & open harp frame
    opU(m, sdRoundBox(qv - vec3(0.0, -0.78, -0.35), vec3(3.05, 0.22, 1.68), 0.04), 4.0);
    vec3 chk = qv; chk.x = abs(chk.x) - 2.86;
    opU(m, sdRoundBox(chk - vec3(0.0, -0.36, 0.22), vec3(0.16, 0.28, 1.05), 0.03), 4.0);
    opU(m, sdRoundBox(qv - vec3(0.0, -0.23, -1.25), vec3(3.05, 0.36, 0.58), 0.05), 4.0);
    // Golden brass harp & strings visible inside the open piano
    vec3 st = qv - vec3(0.0, 0.22, -1.18);
    st.x = repLim(st.x, 0.12, 22.0);
    opU(m, sdCyl(st.xzy, 0.011, 0.42), 5.0);
    opU(m, sdBox(qv - vec3(0.0, 0.23, -0.82), vec3(2.75, 0.028, 0.032)), 5.0);`,
            sky: `
    vec3 col = mix(vec3(0.03,0.025,0.048), vec3(0.11,0.075,0.12), exp(-abs(rd.y-0.1)*2.4));
    // Warm concert hall spotlight cone from above
    float spot = exp(-pow((rd.x + 0.08)*3.8, 2.0)) * smoothstep(-0.35, 0.65, rd.y);
    col += vec3(0.95, 0.72, 0.44) * spot * (0.28 + 0.22*uAudio.x + 0.18*uBeat.w);
    return col;`,
            shade: `
    vec3 keyDir = normalize(vec3(-0.32, 0.92, 0.48));
    float sh = calcShadow(p + n*0.012, keyDir, 0.03, 7.0);
    vec3 albedo = vec3(0.95, 0.92, 0.85); float rough = 0.22, metal = 0.0;
    if(matId==1.5){ albedo = vec3(1.0, 0.86, 0.62); rough=0.18; }
    else if(matId==2.0){ albedo = vec3(0.04, 0.04, 0.055); rough=0.14; metal=0.15; }
    else if(matId==3.0){ albedo = vec3(0.68, 0.11, 0.10); rough=0.88; metal=0.0; }
    else if(matId==4.0){ albedo = vec3(0.028, 0.026, 0.038); rough=0.08; metal=0.25; }
    else if(matId==5.0){ albedo = vec3(0.92, 0.74, 0.36); rough=0.20; metal=0.95; }
    vec3 keyCol = vec3(1.65, 1.38, 1.05) * (0.9 + 0.3*beat + 0.2*chorus);
    col = pbrShade(n, -rd, keyDir, albedo, rough, metal, keyCol, vec3(0.22,0.18,0.28), ao, sh);
    if(matId==1.5) col += vec3(0.92, 0.38, 0.16) * (0.25 + 0.45*mid);
    if(matId==4.0){
        vec3 refl = reflect(rd, n);
        col += renderSky(refl, uv) * 0.45 * pow(1.0-sat(dot(n,-rd)), 2.5);
    }
    if(matId==4.0||matId==2.0){
        vec3 railLight=reflect(rd,n);
        col+=vec3(0.34,0.38,0.51)*exp(-39.0*abs(railLight.x+0.32))*ao;
    }
    if(matId==3.0)col*=0.66+0.58*noise(p.xy*168.0);
    if(matId==5.0)col+=vec3(0.73,0.52,0.22)*pow(abs(cos(p.x*94.0)),12.0)*(0.25+treble);`,
            floor: `
    vec3 g = vec3(0.045, 0.035, 0.055) * exp(-dot(p.xz,p.xz)*0.05);
    vec3 refl = reflect(rd, vec3(0,1,0));
    g += renderSky(refl, uv) * 0.22;
    col = mix(g, col, smoothstep(6.0, 22.0, floorT));`,
            post: `
    // Subtle volumetric stage dust motes in spotlight
    float beam = exp(-pow((uv.x - 0.52 - (uv.y-0.5)*0.18)*4.2, 2.0)) * smoothstep(0.05, 0.95, uv.y);
    col += vec3(1.0, 0.80, 0.52) * beam * (0.09 + 0.08*chorus + 0.05*beat);`
        }),

        // 28 · 暮山电报 · Dusk Valley Telegraph (Receding poles & sagging copper wires across misty twilight mountain valley, glowing morse light pulses)
        'derived-telegram': buildRaymarchShader({
            floorY: '-1.38',
            camera: `
    vec3 ro = vec3(0.25*sin(uTime*0.24), 0.72 + 0.12*cos(uTime*0.2), 4.6);
    vec3 ta = vec3(-0.15*sin(uTime*0.18), 0.45, -6.0);
    mat3 cam = lookAt(ro, ta, 0.0);
    vec2 sc = (uv - (tall ? vec2(0.5, 0.686) : vec2(0.5, 0.46))) * vec2(ar, 1.0);
    float lens = (tall ? min(0.87*ar/0.462, 0.87*1.35) : 1.25) *
        (1.0 + 0.13*chorus + 0.016*rms - 0.065*interlude);
    vec3 rd = normalize(cam * vec3(sc, lens));`,
            map: `
    vec3 qv = p;
    qv.z = mod(qv.z + uTime*1.35, 3.2) - 1.6;
    vec3 pp = qv; pp.x = abs(pp.x) - 2.05;
    // Wooden telegraph poles
    opU(m, sdCyl(pp - vec3(0.0, 0.15, 0.0), 0.078, 2.2), 1.0);
    // Double crossarms
    opU(m, sdBox(pp - vec3(0.0, 1.68, 0.0), vec3(0.68, 0.052, 0.058)), 1.0);
    opU(m, sdBox(pp - vec3(0.0, 1.32, 0.0), vec3(0.52, 0.045, 0.052)), 1.0);
    // Ceramic insulators
    vec3 ins = pp; ins.x = repLim(ins.x, 0.36, 1.0);
    opU(m, sdCyl(ins - vec3(0.0, 1.79, 0.0), 0.052, 0.075), 2.0);
    // Catenary telegraph wires with subtle wind sway
    float sag = 0.22 * (1.0 - cos(qv.z * 1.96));
    float sway = 0.03 * sin(uTime*2.1 + qv.z*0.8);
    opU(m, length(vec2(ins.x + sway, pp.y - 1.78 + sag)) - 0.015, 3.0);
    // Glowing Morse signal pulse racing down the wire
    float pulseZ = mod(p.z + uTime*6.8, 4.5) - 2.25;
    vec3 mp = vec3(abs(p.x) - 2.05, p.y - 1.78 + 0.18, pulseZ);
    opU(m, length(mp*vec3(1.0, 1.0, 0.35)) - 0.055, 4.0);`,
            sky: `
    float h = rd.y;
    vec3 zenith = vec3(0.045, 0.11, 0.17);
    vec3 midSky = vec3(0.16, 0.34, 0.36);
    vec3 horiz  = vec3(0.92, 0.56, 0.32);
    vec3 col = mix(horiz, midSky, smoothstep(-0.04, 0.24, h));
    col = mix(col, zenith, smoothstep(0.18, 0.68, h));
    // Distant dusk clouds
    vec2 cuv = rd.xy / max(0.18, rd.y + 0.35);
    float cl = fbm(cuv*1.8 + vec2(uTime*0.015, 0.0));
    col = mix(col, vec3(0.95, 0.68, 0.48), smoothstep(0.45, 0.78, cl)*0.32*smoothstep(-0.05, 0.35, h));
    // Layered mountain ridges silhouetted at dusk
    for(int i=0;i<3;i++){
        float fi = float(i);
        float ridge = fbm(vec2(rd.x*2.6 + fi*2.1, fi*4.7))*0.24 - 0.06 - fi*0.055;
        vec3 mCol = mix(vec3(0.16,0.24,0.29), vec3(0.04,0.09,0.12), fi*0.45);
        col = mix(col, mCol, smoothstep(0.008, -0.008, h - ridge));
    }
    return col;`,
            shade: `
    vec3 keyDir = normalize(vec3(0.18, 0.42, -0.88));
    vec3 albedo = vec3(0.16, 0.11, 0.09); float rough=0.72, metal=0.05;
    if(matId==2.0){ albedo = vec3(0.76, 0.88, 0.86); rough=0.18; metal=0.0; }
    else if(matId==3.0){ albedo = vec3(0.08, 0.10, 0.12); rough=0.28; metal=0.85; }
    col = pbrShade(n, -rd, keyDir, albedo, rough, metal, vec3(1.4,0.85,0.52), vec3(0.12,0.24,0.28), ao, 1.0);
    if(matId==4.0) col = vec3(0.35, 1.65, 1.25) * (0.85 + 0.85*uAudio.w + 0.5*beat);
    col = mix(col, renderSky(rd, uv), smoothstep(8.0, 22.0, tHit)*0.78);
    float haze=smoothstep(4.0,21.0,tHit);
    col=mix(col,renderSky(rd,uv),0.56*haze);
    col+=vec3(0.51,0.24,0.11)*pow(sat(-n.x),6.0)*(1.0-haze);`,
            floor: `
    vec3 road = mix(vec3(0.04,0.07,0.09), vec3(0.08,0.13,0.15), fbm(p.xz*1.5));
    float centerLine = smoothstep(0.07, 0.02, abs(p.x)) * step(0.45, fract(p.z*0.5 + uTime*0.7));
    road += vec3(0.45, 0.88, 0.72) * centerLine * 0.25;
    col = mix(road, col, smoothstep(5.0, 26.0, floorT));`
        }),

        // 29 · 双生花 · Twin Blossoms (Optimized 60fps sculpted porcelain-silk camellia corollas with warm subsurface scattering)
        'derived-petal': buildRaymarchShader({
            hasFloor: false,
            steps: 68,
            camera: `
    float yaw = 0.22*sin(uTime*0.2);
    vec3 ro = vec3(sin(yaw)*5.1, 0.32 + 0.16*cos(uTime*0.18), cos(yaw)*5.1);
    vec3 ta = vec3(0.18, -0.05, 0.0);
    mat3 cam = lookAt(ro, ta, 0.02*sin(uTime*0.25));
    vec2 sc = (uv - (tall ? vec2(0.5, 0.686) : vec2(0.64, 0.51))) * vec2(ar, 1.0);
    float lens = (tall ? min(0.49*ar/0.462, 0.49*1.35) : 1.37) *
        (1.0 + 0.06*chorus + 0.016*rms - 0.065*interlude);
    vec3 rd = normalize(cam * vec3(sc, lens));`,
            map: `
    float bloom = 0.16*sin(uTime*0.65) + 0.22*uAudio.z + 0.16*uBeat.w;
    for(int b=0;b<2;b++){
        float fb = float(b)*2.0 - 1.0;
        vec3 c = vec3(0.35 + fb*0.95, fb*0.30 + 0.10*sin(uTime*0.5+fb), -abs(fb)*0.22);
        vec3 v = p - c;
        v.yz = rot(-0.75 + 0.16*fb)*v.yz;
        v.xy = rot(0.30*fb + 0.14*sin(uTime*0.4+fb))*v.xy;
        opU(m, length(v) - 0.22, 3.0);
        float seg = TAU / 6.0;
        float a = atan(v.z, v.x);
        float idA = round(a / seg);
        vec3 pv = v; pv.xz = rot(-idA*seg)*pv.xz;
        float r = length(pv.xz);
        pv.y -= (0.25 - bloom*0.14)*r*r;
        float dPet = sdEllipsoid(pv - vec3(0.66, 0.0, 0.0), vec3(0.55, 0.058, 0.34)) * 0.72;
        opU(m, dPet, b==0 ? 1.0 : 2.0);
        // Inner petal tier offset by 30 deg
        vec3 pv2 = v;
        float a2 = atan(pv2.z, pv2.x) + 0.5236;
        pv2.xz = rot(-round(a2/seg)*seg + 0.5236)*pv2.xz;
        float r2 = length(pv2.xz);
        pv2.y -= (0.38 - bloom*0.12)*r2*r2 - 0.12;
        opU(m, sdEllipsoid(pv2 - vec3(0.46, 0.0, 0.0), vec3(0.38, 0.05, 0.24)) * 0.75, b==0 ? 2.0 : 1.0);
    }`,
            sky: `
    vec3 col = mix(vec3(0.12,0.035,0.095), vec3(0.32,0.095,0.20), smoothstep(-0.5, 0.65, rd.y));
    float bokeh = pow(fbm(rd.xy*3.2 + vec2(uTime*0.02, 0.0)), 2.5);
    col += vec3(0.95, 0.48, 0.58) * bokeh * 0.32;
    return col;`,
            shade: `
    vec3 keyDir = normalize(vec3(-0.48, 0.78, 0.55));
    vec3 albedo = matId==1.0 ? vec3(0.96, 0.44, 0.58) : matId==2.0 ? vec3(0.99, 0.88, 0.84) : vec3(1.0, 0.80, 0.34);
    float rough = matId==3.0 ? 0.42 : 0.30;
    col = pbrShade(n, -rd, keyDir, albedo, rough, 0.02, vec3(1.55,1.28,1.18)*(0.9+0.3*beat), vec3(0.38,0.16,0.28), ao, 1.0);
    // Warm subsurface petal translucency
    float sss = pow(sat(dot(-rd, keyDir + n*0.45)), 3.0) + 0.35*pow(1.0-sat(dot(n,-rd)), 2.5);
    if(matId < 2.5) col += albedo * vec3(1.2, 0.55, 0.65) * sss * (0.45 + 0.35*mid);
    float veins=pow(abs(cos(36.0*atan(n.y,n.x)+3.0*noise(p.xy*6.0))),9.0);
    col*=1.0-0.14*veins;
    col+=vec3(0.52,0.16,0.12)*pow(1.0-sat(dot(-rd,n)),3.0);`
        }),

        // 30 · 镭射织带 · Iridescent Ribbons (3 flowing thin-film interference silk ribbons sweeping full-frame in aurora void)
        'derived-ribbon': buildRaymarchShader({
            hasFloor: false,
            steps: 78,
            camera: `
    vec3 ro = vec3(0.35*sin(uTime*0.28), 0.25*cos(uTime*0.22), 5.0 - 0.35*chorus);
    vec3 ta = vec3(0.0, 0.0, 0.0);
    mat3 cam = lookAt(ro, ta, 0.08*sin(uTime*0.21));
    vec2 sc = (uv - (tall ? vec2(0.5, 0.686) : vec2(0.5, 0.41))) * vec2(ar, 1.0);
    float lens = (tall ? min(0.58*ar/0.462, 0.58*1.35) : 1.24) *
        (1.0 + 0.14*chorus + 0.016*rms - 0.065*interlude);
    vec3 rd = normalize(cam * vec3(sc, lens));`,
            map: `
    vec3 qv = p; qv.xy = rot(0.18)*qv.xy;
    for(int i=0;i<3;i++){
        float fi = float(i);
        vec3 v = qv;
        float amp = 0.72 + 0.28*uAudio.z + 0.22*uBeat.w;
        v.y -= sin(v.x*0.85 + uTime*(0.75+fi*0.18) + fi*2.1) * amp;
        v.z -= cos(v.x*0.68 - uTime*0.52 + fi*1.7) * 0.95;
        v.yz = rot(v.x*0.65 + uTime*0.42 + fi*1.2) * v.yz;
        opU(m, sdBox(v, vec3(5.5, 0.022, 0.42 + 0.06*fi))*0.56, 1.0 + fi);
    }`,
            sky: `
    vec3 col = mix(vec3(0.02,0.04,0.14), vec3(0.08,0.12,0.28), smoothstep(-0.4, 0.7, rd.y));
    float aurora = pow(0.5 + 0.5*cos(rd.x*6.5 + sin(uTime*0.45) + rd.y*3.5), 5.0);
    col += mix(vec3(0.12,0.85,0.92), vec3(0.82,0.28,0.88), 0.5+0.5*sin(rd.x*2.0+uTime*0.3)) * aurora * (0.28 + 0.25*uAudio.x);
    return col;`,
            shade: `
    vec3 keyDir = normalize(vec3(-0.35, 0.82, 0.62));
    // Thin-film iridescence color shift from viewing angle
    float ndv = sat(dot(n, -rd));
    vec3 irid = 0.54 + 0.46*cos(TAU*(ndv*1.45 + matId*0.24 + uTime*0.09 + vec3(0.0, 0.33, 0.67)));
    col = pbrShade(n, -rd, keyDir, irid, 0.14, 0.72, vec3(1.5,1.5,1.65)*(0.9+0.4*beat), vec3(0.22,0.34,0.58), ao, 1.0);
    col += irid * pow(1.0 - ndv, 3.0) * (0.65 + 0.45*treble);
    vec3 sheen=reflect(rd,n);
    col+=vec3(0.53,0.79,0.92)*exp(-31.0*abs(sheen.y-0.46))*(0.46+treble);
    col*=0.94+0.06*cos(p.x*116.0+p.z*24.0);`
        }),

        // 31 · 交错双环 · Interlocking Sculptural Rings (Coral lacquer & cobalt chrome rings with brass Vernier ring & glossy studio floor)
        'derived-split': buildRaymarchShader({
            floorY: '-1.42',
            camera: `
    float yaw = 0.26*sin(uTime*0.24);
    vec3 ro = vec3(sin(yaw)*5.3, 0.48 + 0.15*cos(uTime*0.19), cos(yaw)*5.3);
    vec3 ta = vec3(0.0, 0.02, 0.0);
    mat3 cam = lookAt(ro, ta, 0.0);
    vec2 sc = (uv - (tall ? vec2(0.5, 0.686) : vec2(0.5, 0.65))) * vec2(ar, 1.0);
    float lens = (tall ? min(0.48*ar/0.462, 0.48*1.35) : 1.14) *
        (1.0 + 0.08*chorus + 0.016*rms - 0.065*interlude);
    vec3 rd = normalize(cam * vec3(sc, lens));`,
            map: `
    float spin = uTime*0.35 + uStage.x*0.65;
    for(int i=0;i<2;i++){
        float f = float(i)*2.0 - 1.0;
        vec3 v = p - vec3(f*(0.76 + 0.08*uBeat.x), 0.08, f*0.18);
        v.xy = rot(f*0.52)*v.xy;
        v.yz = rot(f*0.62 + spin*f)*v.yz;
        opU(m, sdTorus(v.xzy, vec2(1.08, 0.24)), i==0 ? 1.0 : 2.0);
        opU(m, sdTorus(v.xzy, vec2(1.44, 0.026)), 3.0);
    }`,
            sky: `
    vec3 leftCol = vec3(0.24, 0.075, 0.11);
    vec3 rightCol = vec3(0.055, 0.11, 0.24);
    vec3 col = mix(leftCol, rightCol, smoothstep(-0.35, 0.35, rd.x));
    col += vec3(0.12, 0.09, 0.15) * exp(-abs(rd.y)*3.0);
    return col;`,
            shade: `
    vec3 keyDir = normalize(vec3(-0.55, 0.78, 0.55));
    vec3 albedo = matId==1.0 ? vec3(0.95, 0.24, 0.22) : matId==2.0 ? vec3(0.10, 0.44, 0.94) : vec3(0.94, 0.76, 0.42);
    float rough = matId==3.0 ? 0.18 : 0.12;
    float metal = matId==3.0 ? 0.94 : (matId==2.0 ? 0.75 : 0.28);
    col = pbrShade(n, -rd, keyDir, albedo, rough, metal, vec3(1.6,1.45,1.35)*(0.9+0.35*beat), vec3(0.24,0.22,0.34), ao, 1.0);
    vec3 refl = reflect(rd, n);
    col += vec3(1.0, 0.95, 0.90) * smoothstep(0.75, 0.96, refl.y) * 0.32;
    vec3 studio=reflect(rd,n);
    col+=vec3(0.85,0.92,1.0)*smoothstep(0.82,0.94,studio.y)*smoothstep(0.0,0.12,abs(studio.x))*ao;
    col+=vec3(0.56,0.21,0.11)*exp(-27.0*abs(studio.x+0.49));`,
            floor: `
    vec3 refl = reflect(rd, vec3(0,1,0));
    vec3 g = mix(vec3(0.06,0.03,0.06), renderSky(refl, uv)*0.42, 0.55) * exp(-dot(p.xz,p.xz)*0.04);
    col = mix(g, col, smoothstep(6.0, 24.0, floorT));`
        }),

        // 32 · 土星薄暮 · Saturn Twilight (Banded gas giant, translucent Cassini rings casting shadow, icy moons, deep starfield)
        'derived-orbit': buildRaymarchShader({
            hasFloor: false,
            steps: 78,
            camera: `
    float yaw = 0.22*sin(uTime*0.14);
    vec3 ro = vec3(sin(yaw)*5.8, 0.95 + 0.25*cos(uTime*0.16), cos(yaw)*5.8);
    vec3 ta = vec3(0.0, 0.02, 0.0);
    mat3 cam = lookAt(ro, ta, -0.14);
    vec2 sc = (uv - (tall ? vec2(0.5, 0.686) : vec2(0.5, 0.65))) * vec2(ar, 1.0);
    float lens = (tall ? min(0.51*ar/0.462, 0.51*1.35) : 1.21) *
        (1.0 + 0.11*chorus + 0.016*rms - 0.065*interlude);
    vec3 rd = normalize(cam * vec3(sc, lens));`,
            map: `
    vec3 qv = p;
    opU(m, length(qv) - 0.96, 1.0);
    vec3 r = qv; r.xy = rot(-0.34)*r.xy; r.yz = rot(0.46)*r.yz;
    // Main ring disc with Cassini division gap
    float rad = length(r.xz);
    float ringD = max(abs(r.y) - 0.014, abs(rad - 1.66) - 0.46);
    float cassini = abs(rad - 1.78) - 0.042;
    ringD = max(ringD, -cassini);
    opU(m, ringD, 2.0);
    // Two orbiting icy moons
    float a1 = uTime*0.32 + uStage.x*0.9;
    opU(m, length(r - vec3(2.38*cos(a1), 0.02, 2.38*sin(a1))) - 0.16, 3.0);
    float a2 = -uTime*0.52 + 1.8;
    opU(m, length(r - vec3(1.26*cos(a2), 0.14, 1.26*sin(a2))) - 0.08, 3.0);`,
            sky: `
    vec3 col = mix(vec3(0.015,0.028,0.085), vec3(0.065,0.095,0.20), exp(-abs(rd.y+0.1)*3.0));
    vec2 sg = rd.xy * 175.0;
    float s = hash21(floor(sg));
    col += vec3(0.88, 0.92, 1.0) * step(0.968, s) * exp(-20.0*length(fract(sg)-0.5)) * (0.65+0.35*sin(uTime*2.0+s*70.0));
    col += vec3(0.95, 0.62, 0.32) * exp(-length(rd.xy - vec2(-0.48, 0.28))*3.2) * 0.25;
    return col;`,
            shade: `
    vec3 keyDir = normalize(vec3(-0.72, 0.42, 0.55));
    float sh = calcShadow(p + n*0.02, keyDir, 0.04, 7.0);
    if(matId==1.0){
        // Saturn latitudinal atmospheric bands
        vec3 sp = p; sp.xy = rot(-0.34)*sp.xy; sp.yz = rot(0.46)*sp.yz;
        float band = fbm(vec2(sp.x*1.2 + uTime*0.04, sp.y*9.5));
        vec3 albedo = mix(vec3(0.86,0.72,0.52), vec3(0.62,0.44,0.30), band);
        albedo = mix(albedo, vec3(0.95,0.88,0.72), smoothstep(0.6, 0.85, sin(sp.y*18.0)*0.5+0.5)*0.4);
        col = pbrShade(n, -rd, keyDir, albedo, 0.68, 0.0, vec3(1.65,1.32,0.95), vec3(0.10,0.16,0.28), ao, sh);
        col += vec3(0.95, 0.72, 0.42) * pow(1.0 - sat(dot(n,-rd)), 3.2) * 0.35;
    } else if(matId==2.0){
        vec3 r = p; r.xy = rot(-0.34)*r.xy; r.yz = rot(0.46)*r.yz;
        float rad = length(r.xz);
        float rings = 0.55 + 0.45*sin(rad*68.0 + noise(vec2(rad*22.0, 0.0))*3.0);
        vec3 albedo = mix(vec3(0.55,0.46,0.38), vec3(0.96,0.86,0.68), rings);
        col = albedo * (0.35 + 0.95*sh) * (0.9 + 0.25*mid);
    } else {
        col = pbrShade(n, -rd, keyDir, vec3(0.88,0.90,0.94), 0.45, 0.05, vec3(1.6,1.4,1.15), vec3(0.12,0.18,0.30), ao, sh);
    }
    float cloudBelts=fbm(vec2(n.x*3.0+uTime*0.03,n.y*34.0));
    col*=0.76+0.45*cloudBelts;
    col+=vec3(0.19,0.44,0.8)*pow(1.0-sat(dot(n,-rd)),4.0)*max(0.0,n.x);`
        }),

        // 33 · 山景相纸 · Polaroid Studio Desk (Warm walnut desk, 3 gently curving triptych Polaroid prints with painted landscapes & masking tape)
        'derived-cutout': buildRaymarchShader({
            floorY: '-1.18',
            camera: `
    float yaw = 0.14*sin(uTime*0.2);
    vec3 ro = vec3(sin(yaw)*4.8, 0.95 + 0.15*cos(uTime*0.18), cos(yaw)*4.8);
    vec3 ta = vec3(0.0, 0.02, 0.0);
    mat3 cam = lookAt(ro, ta, 0.0);
    vec2 sc = (uv - (tall ? vec2(0.5, 0.686) : vec2(0.5, 0.65))) * vec2(ar, 1.0);
    float lens = (tall ? min(0.48*ar/0.462, 0.48*1.35) : 1.15) *
        (1.0 + 0.04*chorus + 0.016*rms - 0.065*interlude);
    vec3 rd = normalize(cam * vec3(sc, lens));`,
            map: `
    for(int j=0;j<3;j++){
        float f = float(j) - 1.0;
        vec3 v = p - vec3(f*1.38, 0.10 - 0.14*abs(f) + 0.06*sin(uTime*0.9 + f*1.6), -0.32*abs(f));
        v.xy = rot(f*0.18 + 0.03*sin(uTime*0.7+f))*v.xy;
        v.xz = rot(-0.26*f)*v.xz;
        v.yz = rot(0.14)*v.yz;
        // Subtle photo paper curl
        v.z -= 0.035*v.x*v.x;
        opU(m, sdRoundBox(v, vec3(0.76, 1.02, 0.024), 0.012), 1.0);
        opU(m, sdBox(v - vec3(0.0, 0.12, 0.028), vec3(0.66, 0.74, 0.008)), 10.0 + float(j));
        // Kraft masking tape at top
        opU(m, sdBox(v - vec3(0.0, 0.99, 0.038), vec3(0.32, 0.085, 0.012)), 2.0);
    }`,
            sky: `
    vec3 col = mix(vec3(0.14,0.095,0.075), vec3(0.28,0.18,0.12), exp(-abs(rd.y-0.08)*2.5));
    col += vec3(1.0, 0.78, 0.48) * exp(-length(rd.xy - vec2(0.28, 0.35))*3.2) * 0.32;
    return col;`,
            shade: `
    vec3 keyDir = normalize(vec3(0.35, 0.82, 0.58));
    vec3 albedo = vec3(0.97, 0.94, 0.86); float rough=0.58, metal=0.0;
    if(matId==2.0){ albedo = vec3(0.86, 0.71, 0.42); rough=0.72; }
    else if(matId>=10.0){
        float f = matId - 11.0;
        vec3 v = p - vec3(f*1.38, 0.10 - 0.14*abs(f) + 0.06*sin(uTime*0.9 + f*1.6), -0.32*abs(f));
        v.xy = rot(f*0.18 + 0.03*sin(uTime*0.7+f))*v.xy;
        v.xz = rot(-0.26*f)*v.xz; v.yz = rot(0.14)*v.yz;
        vec2 pu = (v.xy - vec2(0.0, 0.12)) / vec2(0.66, 0.74);
        // Painted twilight mountain & sun landscape inside each Polaroid
        albedo = mix(vec3(0.98, 0.64, 0.38), vec3(0.12, 0.34, 0.54), sat(pu.y*0.65 + 0.45));
        float sun = smoothstep(0.22, 0.16, length(pu - vec2(0.25*f, 0.32)));
        albedo = mix(albedo, vec3(1.0, 0.92, 0.64), sun);
        float m1 = 0.05 + 0.25*fbm(vec2(pu.x*2.4 + matId*3.0, 1.0));
        float m2 = -0.25 + 0.28*fbm(vec2(pu.x*3.1 + matId*1.7, 4.0));
        if(pu.y < m1) albedo = vec3(0.18, 0.32, 0.38);
        if(pu.y < m2) albedo = vec3(0.07, 0.14, 0.19);
        rough = 0.18;
    }
    col = pbrShade(n, -rd, keyDir, albedo, rough, metal, vec3(1.45,1.22,0.95)*(0.92+0.25*beat), vec3(0.28,0.20,0.15), ao, 1.0);
    float silver=exp(-12.0*abs(reflect(rd,n).x-0.18));
    col+=vec3(0.24,0.21,0.19)*silver*(0.3+mid);
    col*=0.93+0.14*noise(p.xy*224.0);`,
            floor: `
    float wood = fbm(p.xz * vec2(1.5, 16.0));
    vec3 wCol = mix(vec3(0.18,0.11,0.068), vec3(0.32,0.20,0.12), wood) * exp(-dot(p.xz,p.xz)*0.04);
    col = mix(wCol, col, smoothstep(6.0, 24.0, floorT));`
        }),

        // 34 · 黑胶唱机 · Vintage Turntable (Walnut plinth, brushed aluminum platter, anisotropic microgroove vinyl, S-shaped tonearm tracking q, counterweight, warm lamp)
        'derived-vinyl': buildRaymarchShader({
            floorY: '-1.08',
            camera: `
    float yaw = 0.28 + 0.12*sin(uTime*0.18);
    float elev = 0.68 + 0.06*cos(uTime*0.15);
    vec3 ro = vec3(sin(yaw)*cos(elev)*5.2, sin(elev)*5.2, cos(yaw)*cos(elev)*5.2);
    vec3 ta = vec3(0.05, -0.32, 0.0);
    mat3 cam = lookAt(ro, ta, 0.0);
    vec2 sc = (uv - (tall ? vec2(0.5, 0.686) : vec2(0.5, 0.37))) * vec2(ar, 1.0);
    float lens = (tall ? min(0.52*ar/0.462, 0.52*1.35) : 1.16) *
        (1.0 + 0.075*chorus + 0.016*rms - 0.065*interlude);
    vec3 rd = normalize(cam * vec3(sc, lens));`,
            map: `
    vec3 qv = p; qv.xz = rot(0.16)*qv.xz;
    // Walnut wooden turntable plinth with chamfered edges
    opU(m, sdRoundBox(qv - vec3(0.0, -0.78, 0.0), vec3(2.25, 0.24, 1.85), 0.06), 1.0);
    // Brushed aluminum platter with strobe dots bevel
    vec3 pc = qv - vec3(-0.32, -0.49, 0.0);
    opU(m, sdCyl(pc, 1.54, 0.075), 2.0);
    // Vinyl record disc
    opU(m, sdCyl(pc - vec3(0.0, 0.088, 0.0), 1.48, 0.022), 3.0);
    // Center paper label & brass spindle
    opU(m, sdCyl(pc - vec3(0.0, 0.102, 0.0), 0.48, 0.018), 4.0);
    opU(m, sdCyl(pc - vec3(0.0, 0.15, 0.0), 0.042, 0.11), 2.0);
    // Tonearm gimbal base & counterweight
    vec3 baseP = qv - vec3(1.58, -0.42, -1.12);
    opU(m, sdCyl(baseP, 0.26, 0.16), 2.0);
    opU(m, sdCyl(baseP - vec3(0.0, 0.20, 0.0), 0.15, 0.12), 5.0);
    // Tonearm tracking inwards smoothly with song progress
    float armA = -0.24 - 0.45*uSong;
    vec3 pivot = vec3(1.58, -0.18, -1.12);
    vec3 elbow = pivot + vec3(sin(armA)*1.38, 0.01, cos(armA)*1.38);
    vec3 head  = elbow + vec3(sin(armA - 0.42)*0.72, -0.14, cos(armA - 0.42)*0.72);
    vec3 backW = pivot - vec3(sin(armA)*0.34, -0.02, cos(armA)*0.34);
    vec3 bend=mix(pivot,elbow,0.53)+vec3(0.09,0.035,0.04);
    opU(m,sdCap(qv,backW,pivot,0.105),5.0);
    opU(m,sdCap(qv,pivot,bend,0.036),2.0);
    opU(m,sdCap(qv,bend,elbow,0.036),2.0);
    opU(m, sdCap(qv, elbow, head, 0.038), 2.0);
    opU(m, sdRoundBox(qv - head, vec3(0.09, 0.055, 0.13), 0.015), 5.0);
    // Speed knob & warm power LED on front right
    opU(m, sdCyl(qv - vec3(1.68, -0.50, 1.32), 0.16, 0.08), 2.0);
    opU(m, length(qv - vec3(1.22, -0.53, 1.48)) - 0.045, 6.0);`,
            sky: `
    vec3 col = mix(vec3(0.10,0.06,0.12), vec3(0.28,0.16,0.18), exp(-abs(rd.y-0.05)*2.5));
    col += vec3(1.0, 0.76, 0.42) * exp(-length(rd.xy - vec2(-0.32, 0.36))*2.6) * 0.55;
    return col;`,
            shade: `
    vec3 keyDir = normalize(vec3(-0.42, 0.86, 0.48));
    float sh = calcShadow(p + n*0.015, keyDir, 0.04, 7.0);
    vec3 qv = p; qv.xz = rot(0.16)*qv.xz;
    vec3 albedo = vec3(0.38, 0.20, 0.10); float rough = 0.30, metal = 0.06;
    if(matId==1.0){
        float g = fbm(qv.xz*vec2(2.0, 34.0)+noise(qv.xz*2.2)*3.0);
        albedo = mix(vec3(0.30,0.15,0.08), vec3(0.56,0.30,0.15), g);
        rough = 0.26;
    } else if(matId==2.0){ albedo = vec3(0.90, 0.88, 0.84); rough=0.16; metal=0.92;
        vec2 rim=qv.xz+vec2(0.32,0.0);
        if(length(rim)>1.36 && n.y<0.42)albedo*=0.32+0.68*step(0.57,fract((atan(rim.y,rim.x)-3.49*uTime)*19.1)); }
    else if(matId==3.0){
        vec2 dv = qv.xz - vec2(-0.32, 0.0);
        float r = length(dv), a = atan(dv.y, dv.x);
        float grooves = 0.5 + 0.5*sin(r * 210.0 + sin(a + uTime*1.8)*0.4);
        float bowtie = pow(abs(cos(a*2.0 - 0.8 + 0.14*sin(uTime*3.49))), 5.0) * smoothstep(0.50, 0.65, r);
        albedo = vec3(0.055, 0.052, 0.068) + vec3(0.055)*grooves;
        rough = 0.14; metal = 0.28;
        col = pbrShade(n, -rd, keyDir, albedo, rough, metal, vec3(2.15,1.72,1.25), vec3(0.34,0.24,0.32), ao, sh);
        col += vec3(1.15, 0.90, 0.62) * bowtie * (0.45 + 0.25*grooves + 0.20*beat);
        albedo = vec3(-1.0);
    } else if(matId==4.0){
        vec2 dv = rot(uTime*1.8) * (qv.xz - vec2(-0.32, 0.0));
        float ring = smoothstep(0.32, 0.34, length(dv)) * (1.0 - smoothstep(0.37, 0.39, length(dv)));
        albedo = mix(vec3(0.86, 0.26, 0.26), vec3(1.0, 0.90, 0.68), ring + step(abs(dv.y), 0.04)*step(0.12, abs(dv.x))*0.5);
        rough = 0.55;
    } else if(matId==5.0){ albedo = vec3(0.16, 0.15, 0.18); rough=0.22; metal=0.65; }
    else if(matId==6.0){ col = vec3(2.2, 0.80, 0.28)*(0.85+0.65*beat); albedo = vec3(-1.0); }
    if(albedo.x >= 0.0) col = pbrShade(n, -rd, keyDir, albedo, rough, metal, vec3(2.1,1.68,1.22)*(0.92+0.25*beat), vec3(0.34,0.24,0.32), ao, sh);`,
            floor: `
    vec3 w = mix(vec3(0.08,0.05,0.08), vec3(0.15,0.09,0.12), noise(p.xz*4.0)) * exp(-dot(p.xz,p.xz)*0.045);
    col = mix(w, col, smoothstep(6.0, 22.0, floorT));`
        }),

        // 35 · 车站点阵 · Grand Station Split-Flap & Amber LED Departure Board
        'derived-ticker': buildRaymarchShader({
            floorY: '-1.55',
            camera: `
    float yaw = -0.24 + 0.10*sin(uTime*0.2);
    vec3 ro = vec3(sin(yaw)*5.4, 0.15 + 0.12*cos(uTime*0.18), cos(yaw)*5.4);
    vec3 ta = vec3(0.0, 0.02, 0.0);
    mat3 cam = lookAt(ro, ta, 0.0);
    vec2 sc = (uv - (tall ? vec2(0.5, 0.686) : vec2(0.5, 0.692))) * vec2(ar, 1.0);
    float lens = (tall ? min(0.53*ar/0.462, 0.53*1.35) : 0.84) *
        (1.0 + 0.08*chorus + 0.016*rms - 0.065*interlude);
    vec3 rd = normalize(cam * vec3(sc, lens));`,
            map: `
    // Industrial steel housing frame & hanging gantry rods
    opU(m, sdRoundBox(p - vec3(0.0, 0.0, -0.35), vec3(3.48, 1.92, 0.22), 0.05), 1.0);
    vec3 hg = p; hg.x = abs(hg.x) - 2.65;
    opU(m, sdCyl(hg - vec3(0.0, 2.45, -0.35), 0.065, 0.72), 1.0);
    // 5 rows of recessed mechanical LED/split-flap modules
    vec3 rp = p; rp.y = repLim(rp.y, 0.66, 2.0);
    opU(m, sdRoundBox(rp - vec3(0.0, 0.0, -0.06), vec3(3.26, 0.29, 0.18), 0.02), 2.0);
    opU(m, sdBox(rp - vec3(0.0, 0.0, 0.13), vec3(3.18, 0.24, 0.02)), 3.0);`,
            sky: `
    vec3 col = mix(vec3(0.04,0.038,0.055), vec3(0.11,0.09,0.12), exp(-abs(rd.y-0.1)*2.5));
    // Warm station hall overhead pendant glow
    col += vec3(1.0, 0.74, 0.30) * exp(-length(rd.xy - vec2(0.0, 0.48))*3.6) * 0.28;
    return col;`,
            shade: `
    vec3 keyDir = normalize(vec3(0.25, 0.85, 0.65));
    if(matId==3.0){
        // Live amber dot-matrix display scrolling with real audio energy
        vec2 cell = vec2(p.x*14.0 + uTime*3.2, p.y*14.0);
        vec2 f = fract(cell) - 0.5;
        vec2 id = floor(cell);
        float dotMask = 1.0 - smoothstep(0.22, 0.38, length(f));
        float barH = 0.25 + 0.75*hash21(vec2(floor(id.x*0.35), floor(p.y*1.5))) * (0.55 + 0.65*uAudio.x + 0.35*beat);
        float lit = step(0.42, hash21(vec2(id.x, floor(id.y*0.5)))) * step(fract(p.y*1.51), barH);
        vec3 offCol = vec3(0.06, 0.045, 0.03);
        vec3 onCol = mix(vec3(1.45, 0.88, 0.16), vec3(1.85, 0.42, 0.14), step(0.82, hash21(id*0.5)));
        col = mix(offCol, onCol, dotMask * lit);
    } else {
        vec3 albedo = matId==1.0 ? vec3(0.16, 0.15, 0.17) : vec3(0.05, 0.05, 0.06);
        col = pbrShade(n, -rd, keyDir, albedo, 0.35, 0.75, vec3(1.4,1.2,0.95), vec3(0.18,0.14,0.12), ao, 1.0);
    }
    vec2 glass=reflect(rd,n).xy;
    col+=vec3(0.12,0.16,0.22)*smoothstep(0.46,0.69,glass.y+glass.x*0.31);
    col*=0.86+0.14*smoothstep(0.0,0.08,abs(fract(p.y*3.0)-0.5));`,
            floor: `
    vec3 tile = vec3(0.05, 0.045, 0.06) * (0.85 + 0.15*step(0.04, min(fract(p.x*0.8), fract(p.z*0.8))));
    col = mix(tile, col, smoothstep(5.0, 22.0, floorT));`
        }),

        // 36 · 海窗听雨 · Rainy Seaside Window (Deep timber window framing misty twilight ocean, refracting raindrop streaks on glass, celadon vase & blossom twigs)
        'derived-rain': buildRaymarchShader({
            floorY: '-1.15',
            camera: `
    vec3 ro = vec3(0.15*sin(uTime*0.18), 0.12 + 0.06*cos(uTime*0.15), 4.65);
    vec3 ta = vec3(0.0, 0.02, 0.0);
    mat3 cam = lookAt(ro, ta, 0.0);
    vec2 sc = (uv - (tall ? vec2(0.5, 0.686) : vec2(0.54, 0.5))) * vec2(ar, 1.0);
    float lens = (tall ? min(0.6*ar/0.462, 0.6*1.35) : 1.25) *
        (1.0 + 0.05*chorus + 0.016*rms - 0.065*interlude);
    vec3 rd = normalize(cam * vec3(sc, lens));`,
            map: `
    // Deep wooden window frame & mullions
    vec3 mX = p; mX.x = repLim(mX.x, 1.78, 2.0);
    opU(m, sdBox(mX - vec3(0.0, 0.2, 0.0), vec3(0.065, 3.2, 0.12)), 1.0);
    vec3 mY = p; mY.y = repLim(mY.y - 0.15, 1.65, 1.0);
    opU(m, sdBox(mY - vec3(0.0, 0.0, 0.0), vec3(5.2, 0.06, 0.12)), 1.0);
    // Wet timber windowsill
    opU(m, sdRoundBox(p - vec3(0.0, -0.92, 0.22), vec3(5.4, 0.12, 0.52), 0.025), 2.0);
    // Celadon porcelain vase & slender plum branches on right sill
    vec3 vp = p - vec3(1.32, -0.52, 0.34);
    float vaseR = 0.22 - 0.07*sin(vp.y*4.5);
    opU(m, sdCyl(vp, vaseR, 0.32), 3.0);
    for(int i=0;i<3;i++){
        float fi = float(i) - 1.0;
        vec3 tip = vec3(fi*0.42 + 0.05*sin(uTime*1.2+fi), 0.92 + 0.22*cos(fi*1.5), 0.12);
        opU(m, sdCap(vp, vec3(0.0, 0.22, 0.0), tip, 0.015), 1.0);
        opU(m, length(vp - tip) - 0.09, 4.0);
    }`,
            sky: `
    // Refracted rainy ocean & misty sunset mountains outside the window glass
    float skyAr = uRes.x / max(1.0, uRes.y);
    vec2 gUV = uv * vec2(skyAr, 1.0);
    vec2 rGrid = gUV * vec2(18.0, 4.5);
    float colSeed = hash11(floor(rGrid.x));
    rGrid.y += uTime * (0.65 + 0.55*colSeed) + colSeed*12.0;
    vec2 rf = fract(rGrid) - 0.5;
    float drop = smoothstep(0.18, 0.04, length(rf * vec2(1.0, 2.2)));
    float streak = smoothstep(0.06, 0.01, abs(rf.x)) * smoothstep(0.0, 0.45, rf.y) * 0.45;
    vec3 drd = normalize(rd + vec3(rf.x, rf.y, 0.0) * (drop + streak*0.4) * 0.16);
    float h = drd.y;
    vec3 col = mix(vec3(0.88, 0.58, 0.46), vec3(0.11, 0.30, 0.44), smoothstep(-0.08, 0.36, h));
    float cl = fbm(drd.xy*2.8 + vec2(uTime*0.02, 0.0));
    col = mix(col, vec3(0.80, 0.85, 0.88), smoothstep(0.42, 0.78, cl)*0.36);
    if(h < -0.02){
        float w = fbm(vec2(drd.x*8.0, 1.0/max(0.03, -h)*1.5 + uTime*0.7));
        col = mix(vec3(0.06, 0.19, 0.28), vec3(0.52, 0.66, 0.72), w*0.55);
    }
    col += vec3(0.82, 0.94, 1.0) * (drop*0.24 + streak*0.10);
    return col;`,
            shade: `
    vec3 keyDir = normalize(vec3(-0.35, 0.55, -0.75));
    vec3 albedo = matId==1.0 ? vec3(0.09,0.065,0.055) : matId==2.0 ? vec3(0.16,0.11,0.075)
                : matId==3.0 ? vec3(0.68,0.82,0.78) : vec3(0.95,0.58,0.54);
    float rough = matId==3.0 ? 0.15 : 0.42;
    col = pbrShade(n, -rd, keyDir, albedo, rough, 0.05, vec3(1.2,0.95,0.85), vec3(0.18,0.28,0.34), ao, 1.0);
    // Warm backlit edge rim from rainy sky
    col += vec3(0.78, 0.88, 0.95) * pow(1.0 - sat(dot(n,-rd)), 3.0) * 0.30;
    col+=vec3(0.21,0.32,0.39)*pow(sat(n.y),9.0)*ao;
    col+=vec3(0.31,0.46,0.67)*exp(-24.0*abs(reflect(rd,n).x+0.15));`,
            floor: `col = mix(vec3(0.04,0.08,0.11), col, smoothstep(4.0, 16.0, floorT));`
        }),

        // 37 · 雨后虹光 · After-Rain Rainbow & Lake (Dynamic cumulus clouds, distant mountains, sunbeams, physical primary + secondary rainbow, reflective wet lake, crystal prism)
        'derived-prism': buildRaymarchShader({
            floorY: '-0.85',
            camera: `
    float yaw = 0.12*sin(uTime*0.14);
    vec3 ro = vec3(sin(yaw)*5.4, 0.55 + 0.08*cos(uTime*0.18), cos(yaw)*5.4);
    vec3 ta = vec3(0.0, 0.25, -2.0);
    mat3 cam = lookAt(ro, ta, 0.0);
    vec2 sc = (uv - (tall ? vec2(0.5, 0.6) : vec2(0.5, 0.48))) * vec2(ar, 1.0);
    float lens = (tall ? min(0.47*ar/0.462, 0.47*1.35) : 0.97) *
        (1.0 + 0.025*chorus + 0.016*rms - 0.065*interlude);
    vec3 rd = normalize(cam * vec3(sc, lens));`,
            map: `
    // Delicate small crystal optical prism on lower right foreground so the natural rainbow sky & lake shine unobstructed
    vec3 v = p - vec3(1.65, -0.17 + 0.06*sin(uTime*0.65), 1.45);
    v.xz = rot(0.28 + 0.26*sin(uTime*0.28))*v.xz;
    v.xy = rot(0.12)*v.xy;
    float tri = max(-v.y - 0.34, abs(v.x)*0.866 + v.y*0.5 - 0.20);
    opU(m, max(tri, abs(v.z) - 0.13) - 0.012, 1.0);`,
            sky: `
    float h = max(-0.05, rd.y);
    // Fresh after-rain sky gradient
    vec3 col = mix(vec3(0.76, 0.87, 0.94), vec3(0.16, 0.42, 0.72), smoothstep(0.0, 0.58, h));
    // Volumetric dynamic cumulus clouds
    vec2 cuv = rd.xz / max(0.16, h + 0.12);
    float c1 = fbm5(cuv*0.55 + vec2(uTime*0.025, 0.0));
    float c2 = fbm(cuv*1.2 - vec2(uTime*0.018, 1.3));
    float cloud = smoothstep(0.42, 0.78, c1*0.75 + c2*0.35) * smoothstep(0.0, 0.14, h);
    vec3 cloudCol = mix(vec3(0.68,0.75,0.84), vec3(1.0, 0.98, 0.94), smoothstep(0.35, 0.75, c2));
    col = mix(col, cloudCol, cloud * 0.78);
    // Sunbeams breaking through clouds on upper left
    vec2 sunDir = vec2(-0.45, 0.38);
    float sunGlow = exp(-length(rd.xy - sunDir)*4.2);
    float shafts=noise(vec2(atan(rd.y-0.63,rd.x+0.52)*19.0,uTime*0.07));
    col+=vec3(1.0,0.89,0.62)*sunGlow*shafts*(1.0-cloud);
    
    col += vec3(1.0, 0.93, 0.76) * sunGlow * (0.45 + 0.25*uAudio.x);
    // Physical Primary Rainbow (42 deg) & Faint Reversed Secondary Rainbow (51 deg)
    vec3 antiSun = normalize(vec3(0.06,-0.53,-1.0));
    float rAng = degrees(acos(clamp(dot(normalize(rd),antiSun),-1.0,1.0)));
    float priT = (rAng - 39.7) / 2.9;
    col*=1.0-0.15*smoothstep(42.0,44.0,rAng)*(1.0-smoothstep(49.0,51.0,rAng));
    float priMask = smoothstep(0.0, 0.2, priT) * (1.0 - smoothstep(0.8, 1.0, priT)) * smoothstep(-0.02, 0.16, rd.y);
    col += spectral(priT) * priMask * (0.58 + 0.25*uBeat.w + 0.15*uAudio.z) * (1.0 - cloud*0.35);
    // Secondary reversed rainbow + Alexander's dark band between them
    float secT = 1.0 - (rAng - 50.2) / 3.9;
    float secMask = smoothstep(0.0, 0.2, secT) * (1.0 - smoothstep(0.8, 1.0, secT)) * smoothstep(0.02, 0.22, rd.y);
    col += spectral(secT) * secMask * 0.36 * (1.0 - cloud*0.4);
    // Distant misty mountain ranges
    for(int i=0;i<3;i++){
        float fi = float(i);
        float ridge = fbm(vec2(rd.x*2.8 + fi*1.9, fi*5.2))*0.18 - 0.02 - fi*0.038;
        vec3 mCol = mix(vec3(0.38,0.52,0.62), vec3(0.14,0.28,0.34), fi*0.45);
        col = mix(col, mCol, smoothstep(0.007, -0.007, rd.y - ridge));
    }
    return col;`,
            shade: `
    // Dispersive crystal glass refraction
    vec3 refrR = renderSky(refract(rd, n, 0.78), uv);
    vec3 refrG = renderSky(refract(rd, n, 0.75), uv);
    vec3 refrB = renderSky(refract(rd, n, 0.72), uv);
    vec3 glass = vec3(refrR.r, refrG.g, refrB.b);
    float fres = pow(1.0 - sat(dot(n, -rd)), 3.2);
    col = mix(glass, renderSky(reflect(rd, n), uv), fres*0.65) + vec3(1.0)*pow(sat(dot(reflect(rd,n), normalize(vec3(-0.5,0.6,0.5)))), 32.0)*0.6;
    vec3 localP=p-vec3(1.65,-0.17+0.06*sin(uTime*0.65),1.45);
    localP.xz=rot(0.28+0.26*sin(uTime*0.28))*localP.xz;
    localP.xy=rot(0.12)*localP.xy;
    float border=max(-localP.y-0.34,abs(localP.x)*0.866+localP.y*0.5-0.20);
    col=mix(col,vec3(0.69,0.88,0.94),0.22+0.41*smoothstep(-0.02,0.0,border));
    col+=vec3(0.14,0.28,0.32)*smoothstep(-0.18,0.12,localP.y);`,
            floor: `
    // Wet lake surface reflecting the rainbow, clouds & distant mountains with gentle ripples
    float w1 = fbm(p.xz*vec2(1.4, 6.5) + vec2(uTime*0.28, uTime*0.42));
    float w2 = sin(p.z*4.2 + uTime*1.3 + w1*3.0)*0.02;
    vec3 wn = normalize(vec3((w1-0.5)*0.10, 1.0, (w1-0.5)*0.16 + w2));
    vec3 refl = reflect(rd, wn);
    refl.y = abs(refl.y);
    vec3 skyR = renderSky(refl, uv);
    float fres = 0.25 + 0.75*pow(1.0 - sat(dot(wn, -rd)), 4.0);
    vec3 lake = mix(vec3(0.06, 0.16, 0.22), skyR, fres);
    col = mix(lake, col, smoothstep(10.0, 36.0, floorT));`
        }),

        // 38 · 楚河棋局 · Classical Chinese Xiangqi Study (Rosewood table, carved thick chess pieces, Chu River & Han Border, falling/capturing piece animation, tea cup, warm lattice sunlight)
        'derived-seal': buildRaymarchShader({
            floorY: '-0.95',
            camera: `
    float yaw = -0.22 + 0.10*sin(uTime*0.16);
    float elev = 0.74 + 0.05*cos(uTime*0.14);
    vec3 ro = vec3(sin(yaw)*cos(elev)*5.0, sin(elev)*5.0, cos(yaw)*cos(elev)*5.0);
    vec3 ta = vec3(0.0, -0.35, 0.05);
    mat3 cam = lookAt(ro, ta, 0.0);
    vec2 sc = (uv - (tall ? vec2(0.5, 0.686) : vec2(0.6, 0.535))) * vec2(ar, 1.0);
    float lens = (tall ? min(0.38*ar/0.462, 0.38*1.35) : 1.01) *
        (1.0 + 0.06*chorus + 0.016*rms - 0.065*interlude);
    vec3 rd = normalize(cam * vec3(sc, lens));`,
            map: `
    vec3 qv = p; qv.xz = rot(-0.18)*qv.xz;
    // Thick carved rosewood Xiangqi board on study table
    opU(m, sdRoundBox(qv - vec3(0.0, -0.72, 0.0), vec3(2.02, 0.16, 2.24), 0.035), 1.0);
    // The move and capture share an absolute timeline, including during instrumental breaks.
    float capture = smoothstep(0.46, 0.51, uSong);
    float drop = 1.65*capture*(1.0-capture);
    for(int i=0;i<13;i++){
        vec2 loc = i==0?vec2(0.0, 0.5) : i==1?vec2(-2.0, 1.5) : i==2?vec2(2.0, 1.5)
                 : i==3?vec2(-3.0, 3.5) : i==4?vec2(3.0, 3.5) : i==5?vec2(-1.0, -1.5)
                 : i==6?vec2(2.0, -2.5) : i==7?vec2(-3.0, -3.5) : i==8?vec2(0.0,-3.5)
                 : i==9?vec2(4.0,-4.5):i==10?vec2(-4.0,-4.5):i==11?vec2(1.0,4.5):vec2(-1.0,4.5);
        if(i==0)loc.y-=3.0*capture;
        if(i==6)loc.x=5.45*smoothstep(0.55,0.96,capture);
        vec3 cp = qv - vec3(loc.x*0.42, -0.49 + (i==0 ? drop : 0.0), loc.y*0.42);
        // Thick chamfered wooden disc
        float disc = sdCyl(cp, 0.172, 0.068) - 0.016;
        opU(m, disc, i < 5 || i>=11 ? 2.0 : 3.0);
    }
    // Celadon teacup resting beside the board on right
    vec3 tp = qv - vec3(2.52, -0.68, -0.42);
    opU(m,sdCyl(tp-vec3(0.0,0.137,0.0),0.215,0.009),6.0);
    opU(m,sdBox(qv-vec3(-2.51,-0.95,0.19),vec3(0.4,0.014,1.22)),7.0);
    opU(m, max(sdCyl(tp, 0.28, 0.22), -sdCyl(tp - vec3(0.0, 0.08, 0.0), 0.22, 0.20)), 4.0);
    // Xuan paper scroll & vermilion seal box on left
    opU(m, sdRoundBox(qv - vec3(-2.55, -0.82, 0.55), vec3(0.28, 0.12, 0.28), 0.02), 5.0);`,
            sky: `
    vec3 col = mix(vec3(0.09,0.065,0.05), vec3(0.22,0.14,0.09), exp(-abs(rd.y-0.08)*2.6));
    // Warm late-afternoon sun glowing through paper window lattice
    col += vec3(1.0, 0.72, 0.36) * exp(-length(rd.xy - vec2(-0.38, 0.36))*3.0) * 0.38;
    return col;`,
            shade: `
    vec3 keyDir = normalize(vec3(-0.58, 0.76, 0.42));
    float sh = calcShadow(p + n*0.014, keyDir, 0.03, 7.5);
    vec3 qv = p; qv.xz = rot(-0.18)*qv.xz;
    // Window lattice shadow projection across the whole study desk
    float latX = smoothstep(0.06, 0.11, abs(fract((qv.x+0.38*qv.z)*0.55 + 0.15) - 0.5));
    float latZ = smoothstep(0.06, 0.11, abs(fract(qv.z*0.55 - 0.1) - 0.5));
    float sunBeam = 0.58 + 0.42 * min(latX, latZ);
    vec3 albedo = vec3(0.76, 0.52, 0.28); float rough=0.38, metal=0.04;
    if(matId==1.0){
        vec2 u = qv.xz;
        float grain = fbm(u*vec2(4.0, 57.0)+2.5*noise(u*2.0));
        albedo = mix(vec3(0.54,0.26,0.12), vec3(0.84,0.60,0.34), grain);
        // Carved 9x10 Xiangqi grid, Chu River gap, and Nine-Palace diagonals
        if(abs(u.x) < 1.70 && abs(u.y) < 1.92){
            vec2 cell = u / 0.42 + vec2(0.0, 0.5);
            vec2 ln = abs(fract(cell + 0.5) - 0.5);
            float d = min(ln.y, (abs(u.y) > 0.21 || abs(u.x) > 1.62) ? ln.x : 1.0);
            if(abs(u.x) < 0.42 && abs(u.y) > 1.05) d = min(d, abs(abs(u.x) - abs(abs(u.y) - 1.47)) / 0.42);
            albedo *= mix(0.16, 1.0, smoothstep(0.012, 0.056, d));
        }
        rough = 0.32;
    } else if(matId==2.0 || matId==3.0){
        vec2 u = qv.xz;
        if(abs(u.x)<0.20 && matId==2.0)u.y+=1.26*smoothstep(0.46,0.51,uSong);
        if(abs(u.y+1.05)<0.20 && matId==3.0)u.x-=2.289*smoothstep(0.55,0.96,smoothstep(0.46,0.51,uSong));
        vec2 v = (fract(u/0.42 + vec2(0.0, 0.5) + 0.5) - 0.5)*0.42;
        albedo = vec3(0.92, 0.76, 0.48);
        if(n.y > 0.65){
            float ring = abs(length(v) - 0.132) - 0.008;
            vec2 a = abs(v);
            float glyph = min(ring, min(max(a.x-0.012, a.y-0.085), max(a.y-0.012, a.x-0.075)));
            if(matId==2.0){
                glyph=min(glyph,max(abs(a.y-0.043)-0.007,a.x-0.062));
                glyph=min(glyph,max(abs(a.x-0.059)-0.007,a.y-0.044));
                glyph=min(glyph,max(abs(a.y-0.081)-0.006,a.x-0.077));
            }
            else glyph=min(glyph,max(abs(v.y-0.069)-0.009,a.x-0.055));
            vec3 inkCol = matId==2.0 ? vec3(0.68, 0.11, 0.09) : vec3(0.08, 0.07, 0.06);
            albedo = mix(inkCol, albedo, smoothstep(-0.003, 0.004, glyph));
        }
        rough = 0.24;
    } else if(matId==4.0){ albedo = vec3(0.62, 0.78, 0.72); rough=0.14; }
    else if(matId==5.0){ albedo = vec3(0.65, 0.12, 0.10); rough=0.28; }
    else if(matId==6.0){albedo=vec3(0.31,0.103,0.02);rough=0.065;}
    else if(matId==7.0)albedo=vec3(0.95,0.81,0.57)*(0.9+0.1*noise(qv.xz*120.0));
    col = pbrShade(n, -rd, keyDir, albedo, rough, metal, vec3(1.65,1.25,0.82)*sunBeam*(0.92+0.22*beat), vec3(0.24,0.17,0.12), ao, sh);`,
            post: `
    vec3 cup=vec3(rot(0.18)*vec2(2.52,-0.42),-0.49).xzy-ro;
    vec2 steam=sc-lens*vec2(dot(cup,cam[0]),dot(cup,cam[1]))/dot(cup,cam[2]);
    steam/=lens;
    steam.x+=0.014*sin(steam.y*43.0-uTime*1.5);
    col+=vec3(0.18,0.16,0.14)*exp(-abs(steam.x)*86.0)*smoothstep(0.0,0.04,steam.y)*(1.0-smoothstep(0.04,0.27,steam.y));`,
            floor: `
    float wood = fbm(p.xz * vec2(1.6, 20.0));
    vec3 wCol = mix(vec3(0.14,0.07,0.04), vec3(0.26,0.13,0.07), wood);
    float lat = 0.62 + 0.38*smoothstep(0.08, 0.14, abs(fract(p.x*0.52)-0.5));
    col = mix(wCol*lat*exp(-dot(p.xz,p.xz)*0.04), col, smoothstep(6.0, 22.0, floorT));`
        }),

        // 39 · 电子歌姬 · Holographic Virtual Diva Concert (Closer hero framing, glowing cyber eyes, twin-tails, holographic stage & LED screen)
        // 39 · 电子歌姬 · Hatsune Miku-Inspired 3D Virtual Diva Concert (Sculpted anime proportions, twin-tails, hair ties, teal necktie, pleated skirt, arm warmers, thigh-highs, holographic stage)
        'derived-pulse': buildRaymarchShader({
            floorY: '-1.12',
            steps: 58,
            helpers: `
float sdTaperCap(vec3 p, vec3 a, vec3 b, float r1, float r2){
    vec3 pa = p - a, ba = b - a;
    float h = sat(dot(pa, ba) / max(1e-5, dot(ba, ba)));
    return length(pa - ba*h) - mix(r1, r2, h);
}`,
            camera: `
    float yaw = 0.18*sin(uTime*0.36) + 0.24*chorus*sin(uTime*0.55);
    float elev = 0.04 + 0.05*sin(uTime*0.24) - 0.03*chorus;
    vec3 ro = vec3(sin(yaw)*3.55, 0.34 + elev*1.4, cos(yaw)*3.55 - 0.32*chorus);
    vec3 ta = vec3(0.0, 0.32, 0.0);
    mat3 cam = lookAt(ro, ta, 0.02*chorus*sin(uTime*1.2));
    vec2 sc = (uv - (tall ? vec2(0.5, 0.64) : vec2(0.52, 0.45))) * vec2(ar, 1.0);
    float lens = (tall ? min(0.62*ar/0.462, 0.62*1.35) : 1.18) *
        (1.0 + 0.08*chorus + 0.015*rms - 0.06*interlude);
    vec3 rd = normalize(cam * vec3(sc, lens));`,
            map: `
    vec3 v = p;
    float sway = sin(uTime*1.8)*0.045*(0.5 + 0.5*uAudio.z);
    v.y -= 0.035*uBeat.x;
    v.xz = rot(0.14*sin(uTime*0.65))*v.xz;

    // Safe bounding sphere around the virtual diva (clamps step to sphere boundary to prevent overshoot!)
    float divaBound = length(v - vec3(0.0, 0.12, 0.0)) - 1.55;
    if(divaBound < 0.08){
        // 1. Anime sculpted head (gentle chin taper) & slender neck
        vec3 h = v - vec3(sway*0.5, 1.08, 0.02);
        h.xy = rot(sway*0.40)*h.xy;
        float skull = sdEllipsoid(h - vec3(0.0, 0.02, 0.0), vec3(0.195, 0.205, 0.192));
        float chin  = sdEllipsoid(h - vec3(0.0, -0.092, 0.045), vec3(0.112, 0.122, 0.122));
        float headD = smin(skull, chin, 0.075);
        float neckD = sdCap(v, vec3(sway*0.2, 0.79, 0.0), vec3(sway*0.45, 0.94, 0.01), 0.050);
        opU(m, smin(headD, neckD, 0.028), 10.0);

        // 1b. Sweet anime eyes, gentle curved upper eyelashes & petite singing smile
        vec3 ef = h; ef.x = abs(ef.x) - 0.068;
        // Eye sclera & vivid Hatsune Miku teal-emerald iris
        float eyeSclera = sdEllipsoid(ef - vec3(0.0, -0.024, 0.184), vec3(0.040, 0.042, 0.018));
        opU(m, eyeSclera, 15.0);
        float eyeIris = sdEllipsoid(ef - vec3(0.0, -0.026, 0.194), vec3(0.028, 0.034, 0.014));
        opU(m, eyeIris, 16.0);
        // Gentle, delicate curved anime upper eyelash (no angry thick brows!)
        float eyeLash = sdTaperCap(ef, vec3(-0.034, 0.012, 0.191), vec3(0.040, 0.010, 0.190), 0.0055, 0.0065);
        opU(m, eyeLash, 17.0);
        // Petite coral-pink singing smile placed gracefully lower near chin
        float mOpen = 0.006 + 0.009 * sat(uAudio.z * 1.1);
        float smile = sdEllipsoid(h - vec3(0.0, -0.128, 0.172), vec3(0.022, mOpen, 0.012));
        opU(m, smile, 18.0);

        // 2. Full teal hair crown + layered sculpted Miku bangs + seamless cheek-framing side locks
        float crown = sdEllipsoid(h - vec3(0.0, 0.048, -0.022), vec3(0.228, 0.232, 0.228));
        float faceCut = min(h.z - 0.055, 0.045 - h.y);
        float hairCap = max(crown, faceCut);
        // Thick multi-strand sculpted front bangs sweeping clearly in front of the forehead
        float bangFringe = 0.016 * cos(h.x * 46.0) - 0.015 * abs(h.x);
        float bangs = sdEllipsoid(h - vec3(0.0, 0.105, 0.115), vec3(0.205, 0.128, 0.132));
        bangs = max(bangs, -(h.y - (0.032 + bangFringe)));
        bangs = max(bangs, -(h.z - 0.06));
        // Seamless long cheek-framing side locks anchored cleanly into temples
        vec3 sl = h; sl.x = abs(sl.x) - 0.162;
        float sideLock = sdTaperCap(sl, vec3(-0.01, 0.12, 0.09), vec3(0.015, -0.22, 0.135), 0.042, 0.014);
        float hairAll = smin(min(hairCap, bangs), sideLock, 0.025);

        // 3. Iconic ultra-long silky Hatsune Miku twin-tails with smooth continuous taper
        float wave1 = sin(uTime*2.2)*0.042*(0.45 + 0.55*uAudio.z);
        float wave2 = cos(uTime*1.9)*0.068*(0.45 + 0.55*uAudio.z + 0.25*uBeat.w);
        for(int s=-1; s<=1; s+=2){
            float fs = float(s);
            vec3 p0 = h - vec3(fs*0.230, 0.125, -0.042);
            vec3 ht = p0; ht.xy = rot(fs*-0.42)*ht.xy;
            opU(m, sdRoundBox(ht, vec3(0.046, 0.060, 0.050), 0.012), 11.0);
            vec3 a0 = vec3(fs*0.25, 0.12, -0.05);
            vec3 a1 = vec3(fs*(0.46 + wave1*fs), -0.22, -0.15);
            vec3 a2 = vec3(fs*(0.60 - wave2*fs), -0.82, -0.22);
            vec3 a3 = vec3(fs*(0.74 + wave2*1.0*fs), -1.42, -0.26);
            float tt = smin(sdTaperCap(h, a0, a1, 0.054, 0.072), sdTaperCap(h, a1, a2, 0.072, 0.058), 0.14);
            tt = smin(tt, sdTaperCap(h, a2, a3, 0.058, 0.018), 0.14);
            hairAll = min(hairAll, tt);
        }
        opU(m, hairAll, 3.0);

        // 4. Sleek cyber headset (clean face unobstructed since she holds the stage mic)
        vec3 ear = h; ear.x = abs(ear.x) - 0.215;
        opU(m, sdCyl(ear.yxz - vec3(0.0, 0.0, -0.02), 0.066, 0.026), 11.0);
        opU(m, sdTorus(ear.yxz - vec3(0.0, 0.0, -0.02), vec2(0.050, 0.010)), 2.0);

        // 5. Sleeveless silver-white collar blouse (sculpted slender anime torso & waist)
        vec3 tp = v - vec3(sway*0.2, 0.57, 0.0);
        float chest = sdEllipsoid(tp - vec3(0.0, 0.10, 0.015), vec3(0.168, 0.155, 0.118));
        float waist = sdEllipsoid(tp - vec3(0.0, -0.10, 0.0), vec3(0.118, 0.165, 0.092));
        float torso = smin(chest, waist, 0.07);
        opU(m, torso, 12.0);
        // Collar rim glow
        opU(m, sdTorus(tp - vec3(0.0, 0.22, 0.01), vec2(0.095, 0.014)), 2.0);
        // Iconic flowing teal necktie on front chest
        vec3 tie = tp - vec3(0.02*sin(uTime*2.8), 0.01, 0.125);
        float tieD = sdRoundBox(tie, vec3(0.032 + max(0.0, -tie.y)*0.10, 0.195, 0.014), 0.006);
        opU(m, tieD, 3.0);

        // 6. Signature black 16-pleat miniskirt with glowing teal bottom trim
        vec3 sk = v - vec3(0.0, 0.20, 0.0);
        float pleat = 0.018 * cos(atan(sk.z, sk.x) * 16.0);
        float skR = mix(0.125, 0.365, sat((0.20 - sk.y) / 0.42)) + pleat;
        float skirtD = max(abs(sk.y) - 0.21, length(sk.xz) - skR) * 0.78;
        opU(m, skirtD, 5.0);
        // Glowing cyan belt chain & skirt hem
        opU(m, sdTorus(v - vec3(0.0, 0.39, 0.0), vec2(0.132, 0.014)), 2.0);
        opU(m, sdTorus(v - vec3(0.0, -0.005, 0.0), vec2(0.368, 0.014)), 2.0);

        // 7. Expressive arms with iconic black flared arm warmers & cyan cuff screens
        // Right arm raised holding/singing near mic
        vec3 rs = vec3(0.175, 0.72, 0.0);
        vec3 re = vec3(0.34, 0.50, 0.16);
        vec3 rh = vec3(0.15, 0.76, 0.30);
        opU(m, sdTaperCap(v, rs, re, 0.045, 0.038), 10.0);
        opU(m, sdTaperCap(v, re, rh, 0.044, 0.064), 13.0);
        opU(m, length(v - rh) - 0.046, 10.0);
        // Handheld stage mic glowing tip
        opU(m, sdCap(v, rh + vec3(-0.02, -0.04, 0.02), rh + vec3(-0.06, 0.09, 0.05), 0.022), 6.0);
        opU(m, length(v - (rh + vec3(-0.06, 0.11, 0.05))) - 0.042, 7.0);
        // Left arm extended gracefully outward toward audience
        vec3 ls = vec3(-0.175, 0.72, 0.02);
        vec3 le = vec3(-0.36, 0.56 + 0.04*uAudio.z, 0.12);
        vec3 lh = vec3(-0.52, 0.80 + 0.12*uAudio.z + 0.06*uBeat.w, 0.26);
        opU(m, sdTaperCap(v, ls, le, 0.042, 0.036), 10.0);
        opU(m, sdTaperCap(v, le, lh, 0.040, 0.056), 13.0);
        opU(m, length(v - (lh + vec3(-0.02, 0.03, 0.02))) - 0.040, 10.0);

        // 8. Slender anime legs in iconic black thigh-high boots/stockings with teal top trim
        // Dynamic concert stance (right leg slightly forward)
        vec3 rHip = vec3(0.105, 0.02, 0.02), rKnee = vec3(0.125, -0.44, 0.08), rFoot = vec3(0.14, -0.94, 0.04);
        vec3 lHip = vec3(-0.105, 0.02, -0.01), lKnee = vec3(-0.135, -0.44, -0.03), lFoot = vec3(-0.15, -0.94, -0.05);
        // Upper thigh (skin)
        opU(m, sdTaperCap(v, rHip, mix(rHip, rKnee, 0.48), 0.072, 0.060), 10.0);
        opU(m, sdTaperCap(v, lHip, mix(lHip, lKnee, 0.48), 0.072, 0.060), 10.0);
        // Thigh-high stockings & futuristic stage boots
        float rStock = smin(sdTaperCap(v, mix(rHip, rKnee, 0.42), rKnee, 0.063, 0.052), sdTaperCap(v, rKnee, rFoot, 0.052, 0.046), 0.03);
        float lStock = smin(sdTaperCap(v, mix(lHip, lKnee, 0.42), lKnee, 0.063, 0.052), sdTaperCap(v, lKnee, lFoot, 0.052, 0.046), 0.03);
        opU(m, min(rStock, lStock), 14.0);
        // Boot shoes
        opU(m, sdEllipsoid(v - (rFoot + vec3(0.0, 0.02, 0.055)), vec3(0.055, 0.052, 0.115)), 14.0);
        opU(m, sdEllipsoid(v - (lFoot + vec3(0.0, 0.02, 0.055)), vec3(0.055, 0.052, 0.115)), 14.0);
        // Glowing teal stocking tops
        opU(m, sdTorus(v - mix(rHip, rKnee, 0.44), vec2(0.064, 0.011)), 2.0);
        opU(m, sdTorus(v - mix(lHip, lKnee, 0.44), vec2(0.064, 0.011)), 2.0);
    } else {
        opU(m, divaBound, 0.0);
    }

    // Circular multi-tier holographic stage platform
    opU(m, sdCyl(p - vec3(0.0, -1.04, 0.0), 1.72, 0.10), 6.0);
    opU(m, sdTorus(p - vec3(0.0, -0.92, 0.0), vec2(1.66, 0.026)), 2.0);
    opU(m, sdTorus(p - vec3(0.0, -0.98, 0.0), vec2(2.18, 0.018)), 7.0);
    // Curved transparent holographic LED back wall & audio spectrum pillars
    vec3 bgP = p - vec3(0.0, 0.65, -1.65);
    float arcR = length(vec2(bgP.x, bgP.z + 2.2));
    opU(m, max(abs(arcR - 2.65) - 0.025, max(abs(bgP.y) - 1.45, abs(bgP.x) - 2.45)), 8.0);
    vec3 eq = p - vec3(0.0, -0.95, -0.85);
    float eqCol = clamp(round(eq.x / 0.55), -5.0, 5.0);
    if(abs(eqCol) >= 2.0){
        float hBar = 0.28 + (0.32 + 0.67*uAudio.y + 0.55*uAudio.w)*hash11(abs(eqCol)*7.3);
        hBar *= 0.36 + (abs(eqCol)<3.0 ? uAudio.y : abs(eqCol)<4.0 ? uAudio.z : uAudio.w);
        opU(m, sdBox(eq - vec3(eqCol*0.55, hBar*0.5, 0.0), vec3(0.14, hBar*0.5, 0.12)), 2.0);
    }`,
            sky: `
    vec3 col = mix(vec3(0.02,0.04,0.09), vec3(0.05,0.14,0.20), exp(-abs(rd.y-0.05)*2.5));
    for(int i=0;i<3;i++){
        float fi = float(i) - 1.0;
        float ang = fi*-0.55 + (uAudio.z-0.36)*0.36;
        vec2 dir = vec2(sin(ang), cos(ang));
        float beam = exp(-abs(dot(rd.xy - vec2(fi*0.42, 0.47), vec2(dir.y, -dir.x)))*(12.0 - 4.0*uBeat.w));
        vec3 bCol = i==1 ? vec3(0.12, 0.98, 0.88) : vec3(0.96, 0.24, 0.64);
        col += bCol * beam * smoothstep(-0.34, 0.3, rd.y) * (0.24 + 0.28*uBeat.x + 0.22*uBeat.w);
    }
    return col;`,
            shade: `
    vec3 keyDir = normalize(vec3(-0.32, 0.72, 0.68));
    float scan = 0.82 + 0.18*sin(p.y*90.0 - uTime*9.0);
    float ndl = dot(n, keyDir);
    float cel = smoothstep(-0.15, 0.22, ndl);
    float fres = pow(1.0 - sat(dot(n, -rd)), 2.4);

    if(matId==10.0){
        // Warm porcelain anime skin with soft rosy cheek blush
        vec3 skinLit = vec3(1.00, 0.90, 0.85);
        vec3 skinShd = vec3(0.84, 0.64, 0.68);
        col = mix(skinShd, skinLit, 0.36 + 0.64*cel) * (0.90 + 0.12*ao);
        float blush = exp(-length((vec2(abs(p.x) - 0.10, p.y - 1.02))*vec2(1.0, 1.8))*24.0) * smoothstep(0.0, 0.5, n.z);
        col = mix(col, vec3(1.0, 0.55, 0.64), blush * 0.42);
        col += vec3(0.20, 0.94, 0.90) * fres * 0.32;
    } else if(matId==15.0){
        // Crisp anime eye sclera
        col = vec3(0.98, 0.99, 1.0) * (0.88 + 0.12*cel);
    } else if(matId==16.0){
        // Vivid Hatsune Miku teal-emerald gradient iris with dark pupil & dual starlight catchlights
        float topGrad = smoothstep(-0.35, 0.45, n.y);
        col = mix(vec3(0.32, 1.12, 1.02), vec3(0.03, 0.36, 0.46), topGrad);
        float pupil = smoothstep(0.94, 0.985, n.z);
        col = mix(col, vec3(0.03, 0.11, 0.18), pupil * 0.88);
        // Starlight specular catchlights
        float spec1 = pow(sat(dot(n, normalize(vec3(-0.32, 0.42, 0.85)))), 42.0);
        float spec2 = pow(sat(dot(n, normalize(vec3(0.28, -0.35, 0.88)))), 64.0);
        col += vec3(1.6) * (spec1 + spec2 * 0.7);
    } else if(matId==17.0){
        // Deep ink anime eyelashes
        col = vec3(0.04, 0.06, 0.11);
    } else if(matId==18.0){
        // Cute coral-rose singing mouth
        col = mix(vec3(0.96, 0.46, 0.56), vec3(0.62, 0.18, 0.28), smoothstep(0.4, 0.95, n.z));
    } else if(matId==3.0){
        // Iconic Hatsune Miku vibrant teal hair & necktie with anime Angel-Ring specular band
        vec3 baseTeal = vec3(0.08, 0.78, 0.76);
        vec3 shadowTeal = vec3(0.03, 0.34, 0.46);
        float strand = 0.88 + 0.12*sin(p.x*55.0 + p.y*16.0);
        col = mix(shadowTeal, baseTeal, 0.28 + 0.72*cel) * strand * (0.85 + 0.2*ao);
        // Bright anime hair halo / angel ring
        float angel = pow(sat(dot(normalize(keyDir - rd), n)), 18.0) * smoothstep(0.1, 0.8, abs(n.y + 0.35));
        col += vec3(0.55, 1.35, 1.25) * (angel * 0.75 + fres * (0.55 + 0.25*mid));
    } else if(matId==11.0){
        // Iconic black hair tie cuffs with bright magenta glowing trim
        float edge = smoothstep(0.28, 0.85, fres);
        col = mix(vec3(0.08, 0.09, 0.13), vec3(1.65, 0.24, 0.68), edge * 0.92);
    } else if(matId==12.0){
        // Sleeveless silver-white sailor blouse with subtle cel shading & cyan rim
        col = pbrShade(n, -rd, keyDir, vec3(0.84, 0.88, 0.92), 0.36, 0.12, vec3(1.35,1.45,1.55), vec3(0.24,0.38,0.44), ao, 1.0);
        col += vec3(0.16, 0.95, 0.90) * fres * 0.35;
    } else if(matId==13.0 || matId==14.0){
        // Black futuristic arm warmers & thigh-high stockings with glowing cyan digital trim
        col = pbrShade(n, -rd, keyDir, vec3(0.06, 0.08, 0.12), 0.22, 0.35, vec3(1.2,1.5,1.6), vec3(0.12,0.28,0.34), ao, 1.0);
        float cuffGlow = smoothstep(0.86, 0.98, sin(p.y*38.0)) * 0.45;
        col += vec3(0.10, 1.05, 0.96) * (fres * 0.48 + cuffGlow * (matId==13.0 ? 0.65 : 0.22));
    } else if(matId==2.0){
        col = vec3(0.08, 1.15, 1.05) * (0.90 + 0.55*beat + 0.35*chorus) * scan;
    } else if(matId==7.0){
        col = vec3(1.55, 0.26, 0.68) * (0.85 + 0.55*treble);
    } else if(matId==8.0){
        float grid = step(0.88, fract(p.x*10.0)) + step(0.88, fract(p.y*10.0));
        float band = mix(bass, mid, smoothstep(0.0, 1.2, abs(p.x)));
        band = mix(band, treble, smoothstep(1.2, 2.2, abs(p.x)));
        float wave = step(p.y + 0.78, band*(1.5 + hash11(floor(p.x*8.0))))*step(0.2, fract(p.y*13.0))*0.53;
        col = renderSky(rd, uv)*0.55 + vec3(0.10, 0.95, 0.88)*(0.18*grid + 1.15*wave*(0.6+0.6*chorus)) * scan;
    } else {
        vec3 albedo = matId==5.0 ? vec3(0.07, 0.11, 0.17) : vec3(0.12, 0.16, 0.22);
        col = pbrShade(n, -rd, keyDir, albedo, 0.22, 0.38, vec3(1.15,1.65,1.62)*(0.9+0.3*beat), vec3(0.16,0.38,0.44), ao, 1.0);
        col += vec3(0.14, 1.02, 0.94) * fres * (0.55 + 0.35*beat);
        if(matId==5.0) col += vec3(0.08, 0.95, 0.92)*smoothstep(0.92, 1.0, cos(p.y*48.0))*0.65;
        if(matId==6.0 && p.y < -0.91) col += renderSky(reflect(rd, n), uv)*0.58;
    }`,
            floor: `
    vec2 g = abs(fract(p.xz*0.9) - 0.5);
    float grid = smoothstep(0.46, 0.495, max(g.x, g.y));
    vec3 refl = reflect(rd, vec3(0,1,0));
    vec3 fl = renderSky(refl, uv)*0.42 + vec3(0.02,0.06,0.10);
    fl += vec3(0.12, 0.95, 0.88) * (grid*0.28 + exp(-abs(length(p.xz)-2.3)*4.5)*0.45) * (0.7 + 0.5*beat);
    fl += vec3(0.95, 0.25, 0.65) * exp(-length(p.xz)*0.65) * 0.22;
    col = mix(fl, col, smoothstep(6.0, 24.0, floorT));`,
            post: `
    float gl = step(0.84, trans + chorus*0.25) * step(0.88, hash11(floor(uv.y*28.0) + floor(uTime*18.0)));
    col = mix(col, vec3(0.18, 1.15, 1.05), gl * 0.20);`
        }),

        // 40 · 描金折扇 · Gold-Leaf Folding Fan (21-rib black lacquer & gold-leaf pleated fan opening smoothly with music, warm candlelight shimmer)
        'derived-fans': buildRaymarchShader({
            floorY: '-1.38',
            camera: `
    float yaw = 0.20*sin(uTime*0.2);
    vec3 ro = vec3(sin(yaw)*4.9, 0.38 + 0.14*cos(uTime*0.18), cos(yaw)*4.9);
    vec3 ta = vec3(0.0, 0.12, 0.0);
    mat3 cam = lookAt(ro, ta, 0.0);
    vec2 sc = (uv - (tall ? vec2(0.5, 0.686) : vec2(0.5, 0.62))) * vec2(ar, 1.0);
    float lens = (tall ? min(0.48*ar/0.462, 0.48*1.35) : 1.22) *
        (1.0 + 0.09*chorus + 0.016*rms - 0.065*interlude);
    vec3 rd = normalize(cam * vec3(sc, lens));`,
            map: `
    vec3 v = p + vec3(0.0, 0.95, 0.0);
    v.yz = rot(0.18)*v.yz;
    // The entire folded leaf, ribs and pivot lie inside this slab.
    if(abs(v.z)>0.19) return vec2(abs(v.z)-0.16,0.0);
    float spread = (0.85 + 0.35*sat(uStage.y) + 0.12*uBeat.w) * 1.12;
    float a = atan(v.x, v.y);
    float r = length(v.xy);
    float stepA = spread / 10.0;
    float k = clamp(round(a / stepA), -10.0, 10.0);
    vec3 rib = v; rib.xy = rot(k*stepA)*rib.xy;
    // Lacquered bamboo fan ribs
    opU(m, sdBox(rib - vec3(0.0, 1.32, 0.02), vec3(0.024, 1.32, 0.028)), 1.0);
    // Pleated gold-leaf silk fan surface
    float pleat = 0.048 * cos(a * (PI / stepA));
    float leaf = max(max(abs(r - 1.88) - 0.72, (abs(a) - spread)*1.1), abs(v.z + 0.04 + pleat) - 0.022) * 0.48;
    opU(m, leaf, 2.0);
    // Pivot rivet & jade tassel ring
    opU(m, sdCyl(v.xzy, 0.11, 0.12), 3.0);`,
            sky: `
    vec3 col = mix(vec3(0.12,0.035,0.055), vec3(0.28,0.09,0.11), exp(-abs(rd.y)*2.8));
    col += vec3(1.0, 0.72, 0.32) * exp(-length(rd.xy - vec2(0.22, 0.25))*3.2) * 0.30;
    return col;`,
            shade: `
    vec3 keyDir = normalize(vec3(0.45, 0.72, 0.58));
    if(matId==1.0){
        col = pbrShade(n, -rd, keyDir, vec3(0.12,0.06,0.05), 0.24, 0.15, vec3(1.5,1.2,0.85), vec3(0.24,0.10,0.10), ao, 1.0);
    } else if(matId==2.0){
        vec3 v = p + vec3(0.0, 0.95, 0.0);
        float goldMtn = smoothstep(0.36, 0.62, fbm(v.xy*2.6 + vec2(0.4, 0.0)));
        float foil = 0.85 + 0.15*noise(v.xy*32.0);
        vec3 albedo = mix(vec3(0.56, 0.12, 0.14), vec3(1.0, 0.82, 0.38)*foil, goldMtn);
        col = pbrShade(n, -rd, keyDir, albedo, mix(0.40, 0.15, goldMtn), goldMtn*0.85, vec3(2.2,1.75,1.15)*(0.95+0.35*beat), vec3(0.36,0.16,0.16), ao, 1.0);
        col += vec3(1.0, 0.78, 0.36) * pow(1.0 - sat(dot(n,-rd)), 2.8) * 0.28;
    } else {
        col = pbrShade(n, -rd, keyDir, vec3(0.94,0.78,0.38), 0.18, 0.92, vec3(1.6,1.3,0.9), vec3(0.22,0.12,0.10), ao, 1.0);
    }
    float foil=noise(p.xy*145.0)*smoothstep(0.09,0.14,abs(p.y-0.21));
    col+=vec3(0.7,0.39,0.08)*foil*pow(abs(dot(n,normalize(vec3(0.27,0.45,0.82)))),8.0);`,
            floor: `
    vec3 g = vec3(0.10, 0.035, 0.045) * (0.8 + 0.2*noise(p.xz*12.0)) * exp(-dot(p.xz,p.xz)*0.05);
    col = mix(g, col, smoothstep(5.0, 22.0, floorT));`
        }),

        // 41 · 老放映机 · Vintage 35mm Cinema Projector (Dual spinning film reels, brass lens barrel, volumetric flickering projection cone with dust)
        'derived-film': buildRaymarchShader({
            floorY: '-1.18',
            camera: `
    float yaw = -0.44 + 0.10*sin(uTime*0.18);
    vec3 ro = vec3(sin(yaw)*5.2, 0.52 + 0.12*cos(uTime*0.15), cos(yaw)*5.2);
    vec3 ta = vec3(0.18, 0.18, 0.0);
    mat3 cam = lookAt(ro, ta, 0.0);
    vec2 sc = (uv - (tall ? vec2(0.5, 0.686) : vec2(0.39, 0.51))) * vec2(ar, 1.0);
    float lens = (tall ? min(0.54*ar/0.462, 0.54*1.35) : 1.39) *
        (1.0 + 0.055*chorus + 0.016*rms - 0.065*interlude);
    vec3 rd = normalize(cam * vec3(sc, lens));`,
            map: `
    vec3 qv = p; qv.xz = rot(-0.22)*qv.xz;
    // Matte cast-iron projector body & cooling vents
    opU(m, sdRoundBox(qv - vec3(-0.15, -0.05, 0.0), vec3(1.02, 0.62, 0.52), 0.08), 1.0);
    // Pedestal base
    opU(m, sdCyl(qv - vec3(-0.15, -0.92, 0.0), 0.22, 0.28), 2.0);
    opU(m, sdRoundBox(qv - vec3(-0.15, -1.12, 0.0), vec3(0.95, 0.07, 0.68), 0.02), 1.0);
    // Dual spinning 35mm perforated film reels
    for(int j=0;j<2;j++){
        vec3 rv = qv - vec3(-0.82 + float(j)*1.38, 1.12, 0.22);
        rv.xy = rot(uTime*(1.1 + 0.4*uAudio.x)) * rv.xy;
        vec3 cut = rv;
        cut.xy = rot(-round(atan(cut.y, cut.x)/1.0472)*1.0472)*cut.xy;
        float reel = max(sdCyl(rv.xzy, 0.66, 0.09), -sdCyl((cut - vec3(0.38,0.0,0.0)).xzy, 0.16, 0.22));
        opU(m, reel, 2.0);
        opU(m, sdCyl(rv.xzy, 0.13, 0.14), 1.0);
    }
    // Brass optical lens barrel & glowing aperture glass
    opU(m, sdCyl((qv - vec3(1.12, 0.02, 0.0)).yxz, 0.34, 0.36), 2.0);
    opU(m, sdCyl((qv - vec3(1.50, 0.02, 0.0)).yxz, 0.27, 0.04), 3.0);`,
            sky: `
    vec3 col = mix(vec3(0.03,0.04,0.06), vec3(0.09,0.11,0.15), exp(-abs(rd.y)*2.8));
    return col;`,
            shade: `
    vec3 keyDir = normalize(vec3(0.65, 0.62, 0.45));
    if(matId==3.0){
        float flicker = 0.88 + 0.12*sin(uTime*48.0);
        col = vec3(2.2, 1.68, 0.92) * flicker * (0.9 + 0.35*beat);
    } else {
        vec3 albedo = matId==1.0 ? vec3(0.18,0.19,0.22) : vec3(0.94,0.74,0.38);
        float rough = matId==1.0 ? 0.38 : 0.20;
        float metal = matId==1.0 ? 0.62 : 0.92;
        col = pbrShade(n, -rd, keyDir, albedo, rough, metal, vec3(1.95,1.58,1.12)*(0.92+0.3*beat), vec3(0.24,0.26,0.34), ao, 1.0);
        col += vec3(0.95, 0.72, 0.40) * pow(1.0 - sat(dot(n,-rd)), 2.8) * 0.35;
    }
    float brushed=noise(vec2(length(p.xy)*130.0,p.z*2.0));
    col*=0.87+0.22*brushed;
    col+=vec3(0.52,0.35,0.18)*exp(-25.0*abs(reflect(rd,n).x-0.45));`,
            floor: `
    vec3 g = vec3(0.04, 0.045, 0.06) * exp(-dot(p.xz,p.xz)*0.05);
    col = mix(g, col, smoothstep(5.0, 22.0, floorT));`,
            post: `
    // Volumetric warm cinema light beam shooting out of the lens to the right with floating dust
    float flicker = 0.87 + 0.12*trans + 0.15*beat;
    vec2 bp = sc-vec2(0.24*lens,0.0);
    float cone = smoothstep(-0.02, 0.08, bp.x) * exp(-abs(bp.y) / (0.045 + max(0.0, bp.x)*0.48)) * exp(-max(0.0, bp.x)*1.2);
    float dust = 0.8 + 0.2*fbm(uv*16.0 + vec2(uTime*0.18, -uTime*0.12));
    col += vec3(1.0, 0.78, 0.44) * cone * dust * flicker * 0.62;`
        }),

        // 42 · 书页余温 · Sunlit Open Book (Curved open pages with real arch, ribbon bookmark, wooden pencil, dappled afternoon tree-leaf shadows)
        'derived-bloom': buildRaymarchShader({
            floorY: '-1.02',
            camera: `
    float yaw = 0.22 + 0.10*sin(uTime*0.16);
    float elev = 0.76 + 0.05*cos(uTime*0.14);
    vec3 ro = vec3(sin(yaw)*cos(elev)*4.9, sin(elev)*4.9, cos(yaw)*cos(elev)*4.9);
    vec3 ta = vec3(0.0, -0.45, 0.12);
    mat3 cam = lookAt(ro, ta, 0.0);
    vec2 sc = (uv - (tall ? vec2(0.5, 0.686) : vec2(0.5, 0.39))) * vec2(ar, 1.0);
    float lens = (tall ? min(0.53*ar/0.462, 0.53*1.35) : 1.15) *
        (1.0 + 0.04*chorus + 0.016*rms - 0.065*interlude);
    vec3 rd = normalize(cam * vec3(sc, lens));`,
            map: `
    vec3 qv = p; qv.xz = rot(0.18)*qv.xz;
    // Open hardcover book with naturally arched pages
    float arch = 0.16 * sin(sat(abs(qv.x)/1.65) * PI);
    vec3 bp = qv - vec3(0.0, -0.76 + arch, 0.0);
    opU(m, sdRoundBox(bp, vec3(1.72, 0.14, 1.32), 0.025), 1.0);
    opU(m, sdRoundBox(qv - vec3(0.0, -0.92, 0.0), vec3(1.80, 0.045, 1.40), 0.015), 2.0);
    // Turning translucent page lifting smoothly on transitions
    float turn = sat(uStage.y);
    if(turn < 0.98){
        vec3 tp = qv - vec3(0.0, -0.62, 0.0);
        tp.xy = rot(PI * (1.0 - turn)) * tp.xy;
        opU(m, sdBox(tp - vec3(0.82, 0.0, 0.0), vec3(0.80, 0.008, 1.24)), 1.0);
    }
    // Resting wooden pencil diagonally across the open page
    opU(m, sdCap(qv, vec3(-1.05, -0.50, 0.55), vec3(1.12, -0.46, 1.18), 0.042), 3.0);`,
            sky: `
    vec3 col = mix(vec3(0.04,0.12,0.10), vec3(0.11,0.26,0.20), exp(-abs(rd.y)*2.8));
    col += vec3(1.0, 0.88, 0.58) * exp(-length(rd.xy - vec2(-0.35, 0.35))*3.2) * 0.34;
    return col;`,
            shade: `
    vec3 keyDir = normalize(vec3(-0.52, 0.82, 0.38));
    float sh = calcShadow(p + n*0.014, keyDir, 0.03, 7.0);
    vec3 qv = p; qv.xz = rot(0.18)*qv.xz;
    // Dappled afternoon sunlight swaying through garden leaves
    float leafDapple = 0.62 + 0.38*smoothstep(0.32, 0.68, fbm(qv.xz*1.6 + vec2(sin(uTime*0.4)*0.3, uTime*0.08)));
    vec3 albedo = vec3(0.94, 0.90, 0.78); float rough=0.72, metal=0.0;
    if(matId==1.0){
        float lines = step(0.82, fract(qv.z*12.0)) * step(0.18, abs(qv.x)) * step(abs(qv.x), 1.48) * step(abs(qv.z), 1.05);
        albedo = mix(albedo, vec3(0.32, 0.30, 0.26), lines * 0.48 * step(0.35, noise(qv.xz*14.0)));
    } else if(matId==2.0){ albedo = vec3(0.10, 0.26, 0.21); rough=0.42; }
    else if(matId==3.0){ albedo = vec3(0.88, 0.66, 0.28); rough=0.32; metal=0.15; }
    col = pbrShade(n, -rd, keyDir, albedo, rough, metal, vec3(1.62,1.42,1.02)*leafDapple, vec3(0.16,0.28,0.22), ao, sh);
    float gutter=abs(p.x-0.33*p.z);
    col*=0.68+0.32*smoothstep(0.0,0.24,gutter);
    col*=0.92+0.14*noise(p.xz*vec2(43.0,170.0));`,
            floor: `
    float wood = fbm(p.xz*vec2(2.0, 18.0));
    float dapple = 0.62 + 0.38*smoothstep(0.32, 0.68, fbm(p.xz*1.5 + vec2(sin(uTime*0.4)*0.3, uTime*0.08)));
    vec3 w = mix(vec3(0.14,0.10,0.06), vec3(0.26,0.18,0.10), wood) * dapple * exp(-dot(p.xz,p.xz)*0.045);
    col = mix(w, col, smoothstep(6.0, 22.0, floorT));`
        }),

        // 43 · 琴阶跃动 · Monument Valley Melodic Stairs (Ascending architectural steps with audio-lit top strips & bouncing gilded sphere)
        'derived-stairs': buildRaymarchShader({
            floorY: '-1.55',
            camera: `
    float yaw = -0.32 + 0.14*sin(uTime*0.2);
    vec3 ro = vec3(sin(yaw)*5.6, 1.35 + 0.22*cos(uTime*0.22), cos(yaw)*5.6);
    vec3 ta = vec3(0.15, 0.20, 0.0);
    mat3 cam = lookAt(ro, ta, 0.0);
    vec2 sc = (uv - (tall ? vec2(0.5, 0.686) : vec2(0.54, 0.45))) * vec2(ar, 1.0);
    float lens = (tall ? min(0.55*ar/0.462, 0.55*1.35) : 1.32) *
        (1.0 + 0.125*chorus + 0.016*rms - 0.065*interlude);
    vec3 rd = normalize(cam * vec3(sc, lens));`,
            map: `
    float k = clamp(round(p.x / 0.54), -5.0, 5.0);
    vec3 st = p - vec3(k*0.54, k*0.28 - 1.55, 0.0);
    opU(m, sdRoundBox(st, vec3(0.26, 1.65, 1.55), 0.015), 1.0);
    float activeStep = uStage.x * 10.0 - 5.0;
    float isLit = smoothstep(1.2, 0.0, abs(k - activeStep));
    opU(m, sdBox(st - vec3(0.0, 1.66, 0.0), vec3(0.255, 0.022, 1.52)), isLit > 0.3 ? 3.0 : 2.0);
    // Polished golden sphere leaping rhythmically from step to step
    float ballStep = activeStep;
    float hop = abs(sin(ballStep * PI));
    vec3 bp = p - vec3(ballStep*0.54, ballStep*0.28 + 0.48 + hop*(0.52 + 0.28*uBeat.x), 0.0);
    opU(m, length(bp) - 0.34, 4.0);`,
            sky: `
    vec3 col = mix(vec3(0.06,0.045,0.16), vec3(0.22,0.14,0.34), smoothstep(-0.2, 0.7, rd.y));
    col += vec3(0.98, 0.58, 0.34) * exp(-length(rd.xy - vec2(0.35, 0.25))*3.0) * 0.35;
    return col;`,
            shade: `
    vec3 keyDir = normalize(vec3(-0.45, 0.82, 0.48));
    float sh = calcShadow(p + n*0.015, keyDir, 0.03, 8.0);
    if(matId==3.0){
        col = vec3(1.85, 1.15, 0.52) * (0.9 + 0.5*beat);
    } else if(matId==4.0){
        col = pbrShade(n, -rd, keyDir, vec3(0.98,0.78,0.34), 0.12, 0.96, vec3(1.75,1.4,1.0), vec3(0.28,0.20,0.42), ao, sh);
    } else {
        vec3 albedo = matId==1.0 ? vec3(0.18,0.14,0.34) : vec3(0.55,0.36,0.52);
        col = pbrShade(n, -rd, keyDir, albedo, 0.42, 0.15, vec3(1.45,1.15,0.95), vec3(0.22,0.18,0.38), ao, sh);
    }
    float edge=pow(1.0-sat(dot(-rd,n)),4.0);
    col+=vec3(0.6,0.28,0.12)*edge*(0.45+beat);
    col+=vec3(0.14,0.09,0.19)*max(0.0,n.y)*exp(-abs(p.x-4.0*(q-0.5))*3.0);`,
            floor: `
    vec2 g = abs(fract(p.xz*0.7) - 0.5);
    vec3 fl = vec3(0.05,0.04,0.14) + vec3(0.95,0.55,0.32)*smoothstep(0.47,0.495,max(g.x,g.y))*0.22;
    col = mix(fl, col, smoothstep(6.0, 24.0, floorT));`
        }),

        // 44 · 海防雷达 · Naval Radar Console (Heavy instrument bezel, curved glass reflection, phosphor persistence sweep, coastal terrain contours, tracked targets, rotating parabolic antenna)
        'derived-radar': buildRaymarchShader({
            floorY: '-1.12',
            camera: `
    float yaw = 0.12*sin(uTime*0.18);
    float elev = 0.66 + 0.06*cos(uTime*0.15);
    vec3 ro = vec3(sin(yaw)*cos(elev)*5.0, sin(elev)*5.0, cos(yaw)*cos(elev)*5.0);
    vec3 ta = vec3(0.0, -0.18, -0.15);
    mat3 cam = lookAt(ro, ta, 0.0);
    vec2 sc = (uv - (tall ? vec2(0.5, 0.686) : vec2(0.41, 0.49))) * vec2(ar, 1.0);
    float lens = (tall ? min(0.43*ar/0.462, 0.43*1.35) : 0.95) *
        (1.0 + 0.05*chorus + 0.016*rms - 0.065*interlude);
    vec3 rd = normalize(cam * vec3(sc, lens));`,
            map: `
    // Heavy naval radar console housing & machined brass/steel bezel
    vec3 base = p - vec3(0.0, -0.78, 0.15);
    opU(m, sdCyl(base, 2.02, 0.24), 1.0);
    vec3 lug=base;lug.xz=rot(-round(atan(base.z,base.x)*16.0/TAU)*TAU/16.0)*base.xz;
    opU(m,sdCyl(lug-vec3(1.95,0.32,0.0),0.043,0.038),2.0);
    opU(m, sdTorus(base - vec3(0.0, 0.22, 0.0), vec2(1.94, 0.11)), 2.0);
    // Phosphor CRT screen glass
    opU(m, sdCyl(base - vec3(0.0, 0.24, 0.0), 1.84, 0.022), 3.0);
    // Rotating parabolic radar dish mast mounted behind console
    vec3 mast = p - vec3(0.0, 0.05, -1.62);
    opU(m, sdCyl(mast, 0.095, 0.92), 2.0);
    vec3 dish = mast - vec3(0.0, 0.92, 0.0);
    dish.xz = rot(1.570796-uTime*1.15)*dish.xz;
    dish.yz = rot(0.32)*dish.yz;
    float r = length(dish.xy);
    opU(m, max(abs(dish.z - 0.30*r*r) - 0.028, r - 0.78)*0.72, 4.0);
    opU(m, sdCap(dish, vec3(0.0), vec3(0.0, 0.0, 0.58), 0.025), 2.0);
    opU(m, length(dish - vec3(0.0, 0.0, 0.60)) - 0.068, 5.0);`,
            sky: `
    vec3 col = mix(vec3(0.015,0.055,0.068), vec3(0.04,0.12,0.14), exp(-abs(rd.y)*2.8));
    return col;`,
            shade: `
    vec3 keyDir = normalize(vec3(-0.42, 0.85, 0.52));
    if(matId==3.0){
        // Real naval radar phosphor CRT with persistence decay, coastline contours, range rings & tracked echoes
        vec2 v = p.xz - vec2(0.0, 0.15);
        float r = length(v), a = atan(v.y, v.x);
        float sweepAngle = mod(uTime*1.15 - a + TAU, TAU);
        float phosphor = exp(-sweepAngle * 1.85);
        float rangeRings = smoothstep(0.95, 0.99, fract(r * 2.2)) * 0.45;
        float bearingTicks = smoothstep(0.94, 0.99, fract(a * 11.46)) * step(1.58, r) * 0.55;
        float crossH = (smoothstep(0.018, 0.005, abs(v.x)) + smoothstep(0.018, 0.005, abs(v.y))) * 0.25;
        // Coastal terrain contour map revealed by phosphor sweep
        float coast = fbm(v*1.45 + vec2(1.2, -0.8));
        float contour = smoothstep(0.035, 0.008, abs(coast - 0.56)) * 0.75 + smoothstep(0.56, 0.68, coast)*0.22;
        // 3 moving tracked vessel targets with echo bloom
        vec2 t1 = vec2(0.85*cos(uTime*0.18), 0.72*sin(uTime*0.14));
        vec2 t2 = vec2(-0.68, 0.42 + 0.15*sin(uTime*0.22));
        vec2 t3 = vec2(0.32, -0.95);
        float ping = exp(-length(v-t1)*16.0) + exp(-length(v-t2)*18.0) + exp(-length(v-t3)*15.0);
        float sweepLine = exp(-sweepAngle * 28.0) * 1.35;
    for(int j=1;j<=6;j++){
            float lag=float(j)*0.44;
            vec2 history=vec2(0.85*cos((uTime-lag)*0.18),0.72*sin((uTime-lag)*0.14));
            ping+=exp(-length(v-history)*82.0-lag*0.6);
        }
        contour+=0.28*exp(-96.0*abs(coast-0.49))+0.15*exp(-100.0*abs(coast-0.42));
        vec3 phosCol = vec3(0.14, 1.0, 0.62);
        col = vec3(0.01, 0.055, 0.05) + phosCol * (rangeRings + bearingTicks + crossH + contour*(0.21+phosphor)+0.28*phosphor + sweepLine + ping*(0.45 + 0.85*phosphor + 0.5*beat));
        // Curved instrument glass reflection
        vec3 refl = reflect(rd, normalize(n + vec3(v.x, 0.0, v.y)*0.12));
    col+=vec3(0.15,0.28,0.29)*exp(-28.0*abs(refl.x-0.17))*smoothstep(0.7,1.7,r);
        col += vec3(0.45, 0.78, 0.72) * smoothstep(0.65, 0.95, refl.y) * 0.18;
    } else if(matId==5.0){
        col = vec3(0.25, 1.8, 1.05) * (0.85 + 0.65*beat);
    } else {
        vec3 albedo = matId==1.0 ? vec3(0.10,0.14,0.15) : matId==2.0 ? vec3(0.36,0.42,0.44) : vec3(0.76,0.84,0.81);
        float metal = matId==2.0 ? 0.85 : 0.45;
        col = pbrShade(n, -rd, keyDir, albedo, 0.30, metal, vec3(1.1,1.35,1.25), vec3(0.08,0.22,0.22), ao, 1.0);
    }
    if(matId==4.0)col+=vec3(0.14,0.29,0.25)*(0.8+0.2*cos(p.y*83.0));`,
            floor: `
    vec2 g = abs(fract(p.xz*0.85) - 0.5);
    vec3 fl = vec3(0.015,0.055,0.06) + vec3(0.16,0.92,0.60)*smoothstep(0.47,0.495,max(g.x,g.y))*0.18;
    col = mix(fl, col, smoothstep(6.0, 22.0, floorT));`
        }),

        // 45 · 松木围棋 · Zen Kaya-Wood Go Board (Thick kaya goban, glossy obsidian & clam-shell stones forming a game, wooden stone bowls, swaying courtyard bamboo shadows)
        'derived-tiles': buildRaymarchShader({
            floorY: '-1.02',
            camera: `
    float yaw = 0.24 + 0.10*sin(uTime*0.15);
    float elev = 0.76 + 0.05*cos(uTime*0.14);
    vec3 ro = vec3(sin(yaw)*cos(elev)*5.0, sin(elev)*5.0, cos(yaw)*cos(elev)*5.0);
    vec3 ta = vec3(0.0, -0.35, 0.0);
    mat3 cam = lookAt(ro, ta, 0.0);
    vec2 sc = (uv - (tall ? vec2(0.5, 0.686) : vec2(0.5, 0.403))) * vec2(ar, 1.0);
    float lens = (tall ? min(0.38*ar/0.462, 0.38*1.35) : 0.91) *
        (1.0 + 0.045*chorus + 0.016*rms - 0.065*interlude);
    vec3 rd = normalize(cam * vec3(sc, lens));`,
            map: `
    vec3 qv = p; qv.xz = rot(0.22)*qv.xz;
    // Thick traditional Kaya-wood Goban
    opU(m, sdRoundBox(qv - vec3(0.0, -0.68, 0.0), vec3(1.88, 0.28, 1.98), 0.035), 1.0);
    // Gradually placed Go stones on 19x19 intersections
    vec2 cell = clamp(round(qv.xz / 0.185), vec2(-9.0), vec2(9.0));
    float move = uSong*134.0 + 14.0;
    float keyY = mod(cell.y + cell.x*cell.x + 9.0,19.0)-9.0;
    float keyX = mod(cell.x + keyY*keyY + 9.0,19.0)-9.0;
    float ordinal = mod((keyX + 19.0*keyY)*272.0,361.0);
    if(ordinal <= move){
        float lift = 0.43*pow(1.0-smoothstep(0.0,0.44,move-ordinal),2.0);
        vec3 sp = qv - vec3(cell.x*0.185, -0.355+lift, cell.y*0.185);
        opU(m,sdEllipsoid(sp,vec3(0.088,0.044,0.088)),mod(ordinal,2.0)<0.5?3.0:2.0);
    }
    // Two authentic wooden Go bowls (Goke) beside the board
    vec3 b1 = qv - vec3(-2.45, -0.78, -0.55);
    opU(m, max(length(b1) - 0.46, b1.y - 0.18), 4.0);
    opU(m, sdCyl(b1 - vec3(0.0, 0.16, 0.0), 0.35, 0.025), 3.0);
    vec3 b2 = qv - vec3(2.45, -0.78, 0.55);
    opU(m, max(length(b2) - 0.46, b2.y - 0.18), 4.0);
    opU(m, sdCyl(b2 - vec3(0.0, 0.16, 0.0), 0.35, 0.025), 2.0);`,
            sky: `
    vec3 col = mix(vec3(0.10,0.08,0.065), vec3(0.24,0.20,0.16), exp(-abs(rd.y-0.08)*2.6));
    col += vec3(1.0, 0.90, 0.72) * exp(-length(rd.xy - vec2(-0.35, 0.38))*3.2) * 0.32;
    return col;`,
            shade: `
    vec3 keyDir = normalize(vec3(-0.55, 0.80, 0.45));
    float sh = calcShadow(p + n*0.012, keyDir, 0.025, 7.0);
    vec3 qv = p; qv.xz = rot(0.22)*qv.xz;
    // Swaying courtyard bamboo leaf shadows projected across the Goban
    float sway = sin(uTime*0.75 + qv.z*0.9)*0.18;
    float bamboo = smoothstep(0.16, 0.32, abs(fract((qv.x + qv.z*0.42 + sway)*0.48) - 0.5));
    vec2 leaf=fract(rot(0.58)*qv.xz*vec2(1.1,2.4)+sway)-0.5;
    float shadowLight=(0.65+0.35*bamboo)*(0.67+0.33*smoothstep(0.1,0.39,length(leaf*vec2(1.0,3.2))));
    vec3 albedo = vec3(0.86, 0.62, 0.30); float rough=0.34, metal=0.02;
    if(matId==1.0){
        float grain = fbm(qv.xz*vec2(5.0, 48.0));
        albedo = mix(vec3(0.80,0.55,0.25), vec3(0.92,0.68,0.36), grain);
        if(abs(qv.x)<1.672 && abs(qv.z)<1.672 && n.y > 0.75){
            vec2 gr = abs(fract(qv.xz/0.185 + 0.5) - 0.5);
            albedo *= 0.16 + 0.84*smoothstep(0.014, 0.072, min(gr.x, gr.y));
            vec2 star = abs(qv.xz) - 1.11*round(abs(qv.xz)/1.11);
            if(length(star) < 0.032) albedo *= 0.12;
        }
        // Subtle ripple ring around center drop
        float move = uSong*134.0 + 14.0;
        float key = mod(floor(move)*73.0+180.0,361.0);
        vec2 stone = vec2(mod(key,19.0),floor(key/19.0))-9.0;
        stone.x=mod(stone.x-stone.y*stone.y+9.0,19.0)-9.0;
        stone.y=mod(stone.y-stone.x*stone.x+9.0,19.0)-9.0;
        float impact=smoothstep(0.34,1.0,fract(move));
        float rip=exp(-38.0*abs(length(qv.xz-stone*0.185)-impact*0.69))*(1.0-impact)*smoothstep(0.0,0.12,impact);
        albedo += vec3(0.25, 0.20, 0.12) * rip * 0.6;
    } else if(matId==2.0){
        // Clam-shell white stone with subtle nacre sheen
        albedo = vec3(0.96, 0.94, 0.88) - 0.064*sin(qv.x*170.0+9.0*noise(qv.xz*4.0));
        rough = 0.18;
    } else if(matId==3.0){
        // Glossy obsidian slate black stone
        albedo = vec3(0.035, 0.038, 0.048);
        rough = 0.12; metal = 0.12;
    } else if(matId==4.0){
        albedo = vec3(0.32, 0.17, 0.09); rough = 0.26;
    }
    col = pbrShade(n, -rd, keyDir, albedo, rough, metal, vec3(1.58,1.38,1.08)*shadowLight, vec3(0.22,0.20,0.18), ao, sh);
    if(matId==2.0||matId==3.0)col+=vec3(0.61,0.74,0.82)*exp(-16.0*abs(reflect(rd,n).x+0.28))*max(0.0,n.y);`,
            floor: `
    float tatami = 0.85 + 0.15*noise(p.xz*vec2(45.0, 4.0));
    float sway = sin(uTime*0.75 + p.z*0.9)*0.18;
    float bamboo = 0.65 + 0.35*smoothstep(0.16, 0.32, abs(fract((p.x + p.z*0.42 + sway)*0.48) - 0.5));
    vec3 fl = vec3(0.24, 0.20, 0.13) * tatami * bamboo * exp(-dot(p.xz,p.xz)*0.045);
    col = mix(fl, col, smoothstep(6.0, 22.0, floorT));`
        }),

        // 46 · 红帆远渡 · Crimson Sail Ink Sea (Vast ink-wash sky & mountains, wooden junk boat rocking on real sea swells with billowing crimson sail)
        'derived-brush': buildRaymarchShader({
            floorY: '-0.82',
            camera: `
    float yaw = 0.12*sin(uTime*0.16);
    vec3 ro = vec3(sin(yaw)*5.6, 0.42 + 0.08*cos(uTime*0.2), cos(yaw)*5.6);
    vec3 ta = vec3(0.0, 0.15, -1.0);
    mat3 cam = lookAt(ro, ta, 0.0);
    vec2 sc = (uv - (tall ? vec2(0.5, 0.686) : vec2(0.6, 0.43))) * vec2(ar, 1.0);
    float lens = (tall ? min(0.65*ar/0.462, 0.65*1.35) : 1.38) *
        (1.0 + 0.07*chorus + 0.016*rms - 0.065*interlude);
    vec3 rd = normalize(cam * vec3(sc, lens));`,
            map: `
    vec3 v = p - vec3(0.25*sin(uTime*0.28), -0.78 + 0.06*sin(uTime*1.25), 0.15);
    v.xz = rot(0.32)*v.xz;
    v.xy = rot(0.04*sin(uTime*1.15))*v.xy;
    // Wooden boat hull
    float hull = sdRoundBox(v, vec3(1.18, 0.14, 0.28), 0.08);
    opU(m, hull, 1.0);
    // Bamboo mast
    opU(m, sdCyl(v - vec3(0.05, 1.08, 0.0), 0.026, 1.08), 2.0);
    // Billowing crimson main sail & ivory jib sail
    vec3 s1 = v - vec3(0.05, 1.15, 0.0);
    float billow = (0.18 + 0.06*uAudio.z) * sin(sat(s1.x + 0.7)*2.6);
    float mainSail = max(max(-s1.y - 0.75, s1.x*0.85 + s1.y*0.42 - 0.44), max(-s1.x + 0.02, abs(s1.z - billow) - 0.025))*0.72;
    opU(m, mainSail, 3.0);
    float jibSail = max(max(-s1.y - 0.75, -s1.x + 0.34*s1.y - 0.48), max(s1.x + 0.02, abs(s1.z + billow*0.6) - 0.022))*0.72;
    opU(m, jibSail, 4.0);`,
            sky: `
    // Warm Xuan-paper ink-wash sky & misty cyan-slate mountain silhouettes (balanced luminance for crisp ink contrast)
    vec3 col = mix(vec3(0.84, 0.80, 0.71), vec3(0.60, 0.66, 0.66), smoothstep(-0.05, 0.65, rd.y));
    float inkWash = fbm(rd.xy*2.5 + vec2(uTime*0.015, 0.0));
    col = mix(col, vec3(0.72, 0.70, 0.62), inkWash*0.30);
    for(int i=0;i<3;i++){
        float fi = float(i);
        float ridge = fbm(vec2(rd.x*2.4 + fi*2.3, fi*4.1))*0.22 - 0.02 - fi*0.045;
        vec3 mCol = mix(vec3(0.46,0.54,0.54), vec3(0.18,0.26,0.29), fi*0.45);
        col = mix(col, mCol, smoothstep(0.008, -0.008, rd.y - ridge));
    }
    return col;`,
            shade: `
    vec3 keyDir = normalize(vec3(-0.45, 0.75, 0.55));
    vec3 albedo = matId==1.0 ? vec3(0.16,0.12,0.10) : matId==2.0 ? vec3(0.45,0.34,0.22)
                : matId==3.0 ? vec3(0.74,0.16,0.12) : vec3(0.95,0.92,0.84);
    col = pbrShade(n, -rd, keyDir, albedo, 0.52, 0.04, vec3(1.45,1.32,1.12), vec3(0.45,0.48,0.46), ao, 1.0);
    col*=0.86+0.19*noise(p.xy*vec2(37.0,135.0));
    col+=vec3(0.37,0.19,0.09)*pow(sat(-n.x),4.0)*smoothstep(-0.6,0.5,p.y);`,
            floor: `
    float w = fbm(p.xz*vec2(1.2, 8.5) + vec2(uTime*0.35, uTime*0.48));
    vec3 wn = normalize(vec3((w-0.5)*0.12, 1.0, (w-0.5)*0.22));
    vec3 refl = reflect(rd, wn); refl.y = abs(refl.y);
    vec3 sea = mix(vec3(0.24, 0.34, 0.36), renderSky(refl, uv), 0.55 + 0.35*w);
    // Crimson sail reflection shimmer in the water
    sea = mix(sea, vec3(0.68, 0.22, 0.18), exp(-abs(p.x - 0.25)*2.2)*smoothstep(0.3, 0.7, w)*0.32);
    col = mix(sea, col, smoothstep(9.0, 34.0, floorT));`
        }),

        // 47 · 潮汐灯塔 · Coastal Lighthouse (Rocky headland, crashing sea waves, red-white striped lighthouse with lantern room & gallery, sweeping 360° volumetric beam through sea mist, distant ship lights)
        'derived-tide': buildRaymarchShader({
            floorY: '-1.02',
            steps: 86,
            camera: `
    float yaw = -0.18 + 0.12*sin(uTime*0.14);
    vec3 ro = vec3(sin(yaw)*6.2, 0.45 + 0.10*cos(uTime*0.16), cos(yaw)*6.2);
    vec3 ta = vec3(0.0, 0.62, -0.4);
    mat3 cam = lookAt(ro, ta, 0.0);
    vec2 sc = (uv - (tall ? vec2(0.5, 0.686) : vec2(0.62, 0.46))) * vec2(ar, 1.0);
    float lens = (tall ? min(0.64*ar/0.462, 0.64*1.35) : 1.21) *
        (1.0 + 0.06*chorus + 0.016*rms - 0.065*interlude);
    vec3 rd = normalize(cam * vec3(sc, lens));`,
            map: `
    float bound = length(p - vec3(0.0, 0.1, 0.0)) - 2.35;
    if(bound > 0.25) return vec2(bound, 0.0);
    vec3 v = p - vec3(0.0, -0.05, 0.0);
    // Tapered cylindrical lighthouse tower
    opU(m, max(length(v.xz) - 0.36 + 0.085*v.y, abs(v.y) - 1.05), 1.0);
    // Gallery deck, iron railing & glass lantern room
    opU(m, sdCyl(v - vec3(0.0, 1.08, 0.0), 0.46, 0.065), 2.0);
    opU(m, sdTorus(v - vec3(0.0, 1.24, 0.0), vec2(0.43, 0.018)), 2.0);
    opU(m, sdCyl(v - vec3(0.0, 1.32, 0.0), 0.24, 0.21), 3.0);
    // Lantern gallery railing (bounded volume check to avoid expensive polar atan/rot in empty space)
    if(abs(v.y - 1.26) < 0.34 && length(v.xz) < 0.62){
        vec3 rail=v;rail.xz=rot(-round(atan(v.z,v.x)*12.0/TAU)*TAU/12.0)*v.xz;
        opU(m,sdCyl(rail-vec3(0.43,1.18,0.0),0.016,0.074),2.0);
        opU(m,sdCyl(rail-vec3(0.245,1.32,0.0),0.018,0.21),2.0);
    }
    opU(m, sdCone(v - vec3(0.0, 1.54, 0.0), 0.34, 0.04, 0.26), 4.0);
    opU(m, sdCyl(v - vec3(0.0, 1.84, 0.0), 0.025, 0.14), 2.0);
    // Jagged coastal rocky headland
    vec3 rk = p - vec3(0.0, -1.32, 0.0);
    vec3 reef=rk;reef.x=abs(reef.x)-1.43;
    opU(m,sdEllipsoid(reef-vec3(0.0,0.27,0.23),vec3(0.51,0.42,0.65)),5.0);
    float rockDisp = 0.16*(sin(rk.x*3.4)*cos(rk.z*2.9) + 0.45*sin(rk.x*6.8 + rk.z*5.4));
    opU(m, sdEllipsoid(rk, vec3(1.55, 0.62, 1.25)) - rockDisp, 5.0);`,
            sky: `
    // Twilight-to-midnight coastal sky shifting with section energy
    float dusk = 0.45 + 0.45*uBeat.z;
    vec3 horiz = mix(vec3(0.16, 0.32, 0.44), vec3(0.82, 0.46, 0.28), dusk*0.55);
    vec3 zenith = vec3(0.025, 0.075, 0.16);
    vec3 col = mix(horiz, zenith, smoothstep(-0.04, 0.55, rd.y));
    float cl = fbm(rd.xy*2.6 + vec2(uTime*0.022, 0.0));
    col = mix(col, vec3(0.32, 0.44, 0.52), smoothstep(0.45, 0.78, cl)*0.32*smoothstep(0.0, 0.4, rd.y));
    // Distant ship silhouette lights on horizon
    vec2 ship=rd.xy-vec2(-0.41,-0.023);
    if(abs(ship.x)<0.052 && abs(ship.y)<0.006 || abs(ship.x+0.011)<0.015 && abs(ship.y-0.01)<0.009)col*=0.22;
    float ship1 = exp(-length(rd.xy - vec2(-0.41, -0.02))*75.0);
    float ship2 = exp(-length(rd.xy - vec2(0.62, -0.03))*85.0);
    col += vec3(1.0, 0.78, 0.42)*ship1 + vec3(1.0, 0.32, 0.24)*ship2;
    return col;`,
            shade: `
    vec3 keyDir = normalize(vec3(0.45, 0.65, 0.55));
    if(matId==3.0){
        col = vec3(2.2, 1.78, 1.05) * (1.0 + 0.4*beat);
    } else {
        vec3 albedo = vec3(0.14,0.16,0.20); float rough=0.55, metal=0.1;
        if(matId==1.0){ albedo = mod(p.y + 1.02, 0.84) < 0.38 ? vec3(0.84,0.19,0.14) : vec3(0.95,0.92,0.84); rough=0.62; }
        else if(matId==4.0){ albedo = vec3(0.76,0.16,0.12); rough=0.32; metal=0.35; }
        else if(matId==5.0){ albedo = vec3(0.10,0.12,0.15)*(0.7+0.5*noise(p.xz*8.0)); rough=0.88; }
        col = pbrShade(n, -rd, keyDir, albedo, rough, metal, vec3(1.25,1.05,0.92), vec3(0.12,0.24,0.34), ao, 1.0);
        // Warm glow spilled onto tower below lantern
        col += vec3(1.0, 0.68, 0.30) * exp(-2.4*length(p - vec3(0.0, 1.25, 0.0))) * 0.65;
    }`,
            floor: `
    float w = fbm(p.xz*vec2(1.1, 7.5) + vec2(uTime*0.32, uTime*0.62));
    float swell = sin(p.z*2.8 + uTime*1.5 + w*3.0)*0.04;
    vec3 wn = normalize(vec3((w-0.5)*0.16, 1.0, (w-0.5)*0.24 + swell));
    vec3 refl = reflect(rd, wn); refl.y = abs(refl.y);
    vec3 sea = mix(vec3(0.025, 0.11, 0.18), renderSky(refl, uv), 0.38 + 0.45*w);
    // White sea foam crashing around headland rocks
    float foam = (1.0-smoothstep(1.45,2.15,length(p.xz))) * smoothstep(0.42, 0.72, w + 0.15*sin(uTime*2.4 - length(p.xz)*4.0));
    sea = mix(sea, vec3(0.86, 0.94, 0.96), foam * 0.65);
    // Sweeping golden lighthouse reflection path on dark waves
    float beamSweep = cos(uTime*0.85);
    sea+=vec3(1.0,0.69,0.29)*exp(-abs(p.x+0.34*(w-0.5))*3.0)*smoothstep(0.35,0.71,w)*smoothstep(0.6,2.5,p.z);
    sea += vec3(1.0, 0.72, 0.32) * exp(-abs(p.x - beamSweep*2.5)*1.8) * smoothstep(0.45, 0.80, w) * 0.65;
    col = mix(sea, col, smoothstep(8.0, 32.0, floorT));`,
            post: `
    // Sweeping 360-degree volumetric lighthouse light beam piercing sea fog
    vec3 lamp = vec3(0.0, 1.27, 0.0) - ro;
    float fz = dot(lamp, cam[2]);
    vec2 lp = vec2(dot(lamp, cam[0]), dot(lamp, cam[1])) / max(0.2, fz);
    vec2 dv = sc - lp * lens;
    float axis = cos(uTime*0.85);
    float along = dv.x * axis;
    float beam = smoothstep(0.0, 0.044, along) * exp(-abs(dv.y + 0.03*dv.x) / (0.012 + 0.16*abs(dv.x))) * exp(-abs(dv.x)*2.4) * (0.45 + 0.55*abs(axis));
    float halo = exp(-length(dv)*20.0)*(0.47+0.53*max(0.0,sin(uTime*0.85)));
    col += vec3(1.0, 0.80, 0.42) * (halo*(0.95 + 0.45*beat) + beam*(0.78 + 0.35*chorus + 0.22*beat));`
        }),

        // 48 · 蜡封来信 · Wax-Sealed Starlight Letter (Floating parchment envelope with embossed crimson wax seal, ribbon, & glowing stardust)
        'derived-comet': buildRaymarchShader({
            hasFloor: false,
            steps: 78,
            camera: `
    vec3 ro = vec3(0.32*sin(uTime*0.2), 0.18*cos(uTime*0.18), 4.8);
    vec3 ta = vec3(0.0, 0.02, 0.0);
    mat3 cam = lookAt(ro, ta, 0.0);
    vec2 sc = (uv - (tall ? vec2(0.5, 0.686) : vec2(0.5, 0.62))) * vec2(ar, 1.0);
    float lens = (tall ? min(0.57*ar/0.462, 0.57*1.35) : 1.3) *
        (1.0 + 0.08*chorus + 0.016*rms - 0.065*interlude);
    vec3 rd = normalize(cam * vec3(sc, lens));`,
            map: `
    vec3 v = p - vec3(0.0, 0.08 + 0.14*sin(uTime*0.75), 0.0);
    v.xy = rot(-0.18 + 0.06*sin(uTime*0.55))*v.xy;
    v.xz = rot(0.34 + 0.12*cos(uTime*0.35))*v.xz;
    // Thick deckled-edge parchment envelope
    opU(m, sdRoundBox(v, vec3(1.52, 0.88, 0.048), 0.028), 1.0);
    // Embossed crimson wax seal with raised outer ring
    vec3 sp = v - vec3(0.0, -0.06, 0.072);
    opU(m, sdCyl(sp.xzy, 0.24, 0.036), 2.0);
    opU(m, sdTorus(sp.xzy - vec3(0.0, 0.03, 0.0), vec2(0.18, 0.024)), 3.0);`,
            sky: `
    vec3 col = mix(vec3(0.055,0.03,0.14), vec3(0.16,0.08,0.24), exp(-abs(rd.y)*2.8));
    vec2 sg = rd.xy * 155.0;
    float s = hash21(floor(sg));
    col += vec3(0.92, 0.84, 1.0) * step(0.965, s) * exp(-18.0*length(fract(sg)-0.5)) * (0.65+0.35*sin(uTime*2.5+s*90.0));
    col += vec3(0.75, 0.48, 0.96) * exp(-length(rd.xy - vec2(0.15, 0.22))*3.0) * 0.28;
    return col;`,
            shade: `
    vec3 keyDir = normalize(vec3(-0.35, 0.72, 0.65));
    vec3 v = p - vec3(0.0, 0.08 + 0.14*sin(uTime*0.75), 0.0);
    v.xy = rot(-0.18 + 0.06*sin(uTime*0.55))*v.xy;
    v.xz = rot(0.34 + 0.12*cos(uTime*0.35))*v.xz;
    vec3 albedo = vec3(0.94, 0.86, 0.72); float rough=0.65, metal=0.02;
    if(matId==1.0){
        float grain = noise(v.xy*35.0)*0.05;
        float flap = smoothstep(0.015, 0.035, abs(abs(v.x)*0.56 + v.y - 0.82));
        albedo = mix(vec3(0.76,0.62,0.44), vec3(0.95,0.88,0.75) - grain, flap);
    } else if(matId==2.0){ albedo = vec3(0.74, 0.13, 0.17); rough=0.26; }
    else if(matId==3.0){ albedo = vec3(0.92, 0.72, 0.36); rough=0.22; metal=0.85; }
    col = pbrShade(n, -rd, keyDir, albedo, rough, metal, vec3(1.52,1.28,1.08)*(0.92+0.25*beat), vec3(0.24,0.16,0.34), ao, 1.0);
    float pulp=noise(p.xy*vec2(83.0,171.0));
    col*=0.88+0.21*pulp;
    if(col.r>col.g*1.6)col+=vec3(0.81,0.33,0.19)*exp(-15.0*abs(reflect(rd,n).x-0.35));`
        }),

        // 49 · 镜头光圈 · Cinema Prime Lens Aperture (Anodized black metal barrel, knurled focus rings, 9 overlapping iris blades opening/closing with audio & transitions, multi-coated optical glass)
        'derived-iris': buildRaymarchShader({
            hasFloor: false,
            steps: 80,
            camera: `
    float yaw = -0.26 + 0.14*sin(uTime*0.2);
    vec3 ro = vec3(sin(yaw)*4.7, 0.22*cos(uTime*0.18), cos(yaw)*4.7);
    vec3 ta = vec3(0.0, 0.0, 0.0);
    mat3 cam = lookAt(ro, ta, 0.0);
    vec2 sc = (uv - (tall ? vec2(0.5, 0.686) : vec2(0.5, 0.68))) * vec2(ar, 1.0);
    float lens = (tall ? min(0.53*ar/0.462, 0.53*1.35) : 0.88) *
        (1.0 + 0.105*chorus + 0.016*rms - 0.065*interlude);
    vec3 rd = normalize(cam * vec3(sc, lens));`,
            map: `
    vec3 v = p;
    v.xz = rot(-0.24)*v.xz; v.yz = rot(0.12)*v.yz;
    // Outer hollow anodized lens barrel + brass trim ring + knurled grip ridges + recessed 9-blade iris glass
    float barrel = max(sdCyl(v.xzy, 1.34, 0.92), -sdCyl((v - vec3(0.0, 0.0, 0.15)).xzy, 1.14, 0.96));
    opU(m, barrel, 1.0);
    opU(m, sdTorus((v - vec3(0.0, 0.0, 0.92)).xzy, vec2(1.26, 0.055)), 2.0);
    opU(m, sdCyl((v - vec3(0.0, 0.0, 0.62)).xzy, 1.13, 0.04), 3.0);
    vec3 kn = v; kn.z = repLim(kn.z, 0.11, 6.0);
    opU(m, sdTorus(kn.xzy, vec2(1.35, 0.024)), 1.0);`,
            sky: `
    vec3 col = mix(vec3(0.03,0.035,0.055), vec3(0.09,0.12,0.16), exp(-abs(rd.y)*2.8));
    col += vec3(0.32, 0.78, 0.84) * exp(-length(rd.xy - vec2(-0.35, 0.32))*3.2) * 0.28;
    return col;`,
            shade: `
    vec3 keyDir = normalize(vec3(-0.48, 0.76, 0.62));
    if(matId==3.0){
        // 9-blade mechanical iris diaphragm opening with audio & closing on transitions
        vec3 v = p; v.xz = rot(-0.24)*v.xz; v.yz = rot(0.12)*v.yz;
        float r = length(v.xy), a = atan(v.y, v.x);
        float openR = (0.36 + 0.26*sat(uStage.y) - 0.30*uStage.z + 0.12*uAudio.x + 0.14*chorus);
        float blade = fract(a * 9.0 / TAU + r * 0.55);
        vec3 glass = mix(vec3(0.04, 0.16, 0.24), vec3(0.28, 0.14, 0.44), 0.5 + 0.5*sin(r*4.0 - a));
        vec3 bladeCol = mix(vec3(0.10,0.12,0.16), vec3(0.28,0.34,0.40), blade);
        float bladeEdge = smoothstep(0.92, 0.99, blade) * 0.45;
        col = r < openR ? glass * (0.55 + 0.65*exp(-r*2.4)) : (bladeCol + vec3(0.45,0.58,0.66)*bladeEdge);
        // Emerald & violet multi-coating lens reflection
        float coat = exp(-length(v.xy - vec2(-0.35, 0.32))*3.5);
        col += vec3(0.24, 0.92, 0.76) * coat * 0.55 + vec3(0.72, 0.32, 0.96) * exp(-length(v.xy - vec2(0.42, -0.25))*4.0) * 0.42;
    } else {
        vec3 albedo = matId==1.0 ? vec3(0.07,0.075,0.09) : vec3(0.92,0.74,0.36);
        float metal = matId==1.0 ? 0.65 : 0.94;
        col = pbrShade(n, -rd, keyDir, albedo, matId==1.0?0.32:0.18, metal, vec3(1.5,1.4,1.25), vec3(0.14,0.22,0.28), ao, 1.0);
    }
    vec2 coating=reflect(rd,n).xy;
    col+=vec3(0.16,0.49,0.57)*exp(-6.0*length(coating-vec2(0.28,0.48)));
    col+=vec3(0.42,0.18,0.57)*exp(-31.0*abs(length(coating)-0.65))*0.34;`
        }),

        // 50 · 丝绒谢幕 · Grand Theater Velvet Curtain (Symmetric crimson velvet drapes with real folds & gold tassels opening on chorus, polished stage wood reflection, 3 volumetric spotlights)
        'derived-confetti': buildRaymarchShader({
            floorY: '-1.08',
            camera: `
    vec3 ro = vec3(0.18*sin(uTime*0.18), 0.45 + 0.08*cos(uTime*0.16), 5.6 - 0.4*chorus);
    vec3 ta = vec3(0.0, 0.12, 0.0);
    mat3 cam = lookAt(ro, ta, 0.0);
    vec2 sc = (uv - (tall ? vec2(0.5, 0.686) : vec2(0.5, 0.5))) * vec2(ar, 1.0);
    float lens = (tall ? min(0.61*ar/0.462, 0.61*1.35) : 1.35) *
        (1.0 + 0.075*chorus + 0.016*rms - 0.065*interlude);
    vec3 rd = normalize(cam * vec3(sc, lens));`,
            map: `
    vec3 v = p; v.x = abs(v.x);
    float open = 1.45 + 0.48*sat(uStage.y) + 0.38*uBeat.w - 0.62*uStage.z;
    float x = v.x - open;
    float fold = 0.18 * cos(9.5 * x + 0.4*sin(uTime*0.9));
    // Thick pleated crimson velvet theater curtains
    float drape = max(max(abs(v.z - 0.25 - fold) - 0.085, -x + 0.14*v.y), abs(v.y - 0.62) - 2.15) * 0.42;
    opU(m, drape, 1.0);
    // Gold proscenium arch header & stage apron trim
    opU(m, sdBox(p - vec3(0.0, 2.32, 0.25), vec3(4.5, 0.22, 0.32)), 2.0);
    opU(m, sdBox(p - vec3(0.0, -1.04, 0.35), vec3(4.2, 0.08, 1.85)), 3.0);
    opU(m, sdCyl(p - vec3(0.0, -0.94, -0.25), 1.42, 0.08), 4.0);`,
            sky: `
    vec3 col = mix(vec3(0.07,0.02,0.06), vec3(0.18,0.05,0.12), exp(-abs(rd.y)*2.8));
    // Three theatrical volumetric spotlights crossing center stage
    for(int i=-1;i<=1;i++){
        float fi = float(i);
        float beam = exp(-pow((rd.x - fi*0.24 - rd.y*fi*0.42)*(7.5 - 2.0*uBeat.w), 2.0)) * smoothstep(-0.35, 0.65, rd.y);
        col += vec3(1.0, 0.80, 0.44) * beam * (0.28 + 0.25*uBeat.x + 0.22*uBeat.w);
    }
    return col;`,
            shade: `
    vec3 keyDir = normalize(vec3(0.0, 0.88, 0.52));
    if(matId==1.0){
        // Plush velvet shading with bright grazing-angle sheen
        float sheen = pow(1.0 - sat(dot(n, -rd)), 2.6);
        vec3 base = vec3(0.56, 0.04, 0.14);
        col = pbrShade(n, -rd, keyDir, base, 0.82, 0.0, vec3(1.5,1.25,0.95), vec3(0.24,0.06,0.12), ao, 1.0);
        col += vec3(0.88, 0.16, 0.24) * sheen * (0.55 + 0.25*beat);
    } else if(matId==2.0){
        col = pbrShade(n, -rd, keyDir, vec3(0.94,0.74,0.34), 0.22, 0.92, vec3(1.6,1.35,0.95), vec3(0.26,0.16,0.12), ao, 1.0);
    } else if(matId==3.0){
        float wood = fbm(p.xz*vec2(2.0, 14.0));
        col = pbrShade(n, -rd, keyDir, mix(vec3(0.22,0.10,0.07), vec3(0.38,0.19,0.11), wood), 0.22, 0.1, vec3(1.55,1.28,0.92), vec3(0.20,0.08,0.12), ao, 1.0);
    } else {
        col = pbrShade(n, -rd, keyDir, vec3(0.16,0.05,0.12), 0.16, 0.25, vec3(1.6,1.35,0.95), vec3(0.25,0.12,0.20), ao, 1.0);
    }
    float nap=pow(1.0-sat(dot(n,-rd)),2.0);
    col+=vec3(0.49,0.065,0.044)*nap*ao;
    col*=0.94+0.09*noise(p.xy*193.0);`,
            floor: `
    vec3 g = vec3(0.08, 0.03, 0.06) * exp(-dot(p.xz,p.xz)*0.05);
    col = mix(g, col, smoothstep(6.0, 24.0, floorT));`,
            post: `
    // Drifting golden confetti glints during chorus & finale
    vec2 cf = uv * vec2(22.0, 12.0);
    cf.y += uTime * 1.45;
    float cid = hash21(floor(cf));
    float flake = step(0.91 - 0.06*chorus, cid) * smoothstep(0.24, 0.06, length(fract(cf) - 0.5));
    col += vec3(1.0, 0.84, 0.36) * flake * (0.45 + 0.55*chorus) * (0.5 + 0.5*sin(uTime*8.0 + cid*40.0));`
        })
    };

    window.SekaiVolume = (canvas, mode) => {
        if (mode.id === 'derived-pulse' && window.SekaiDivaMesh) {
            try {
                const meshRender = window.SekaiDivaMesh(canvas, mode);
                if (meshRender) return meshRender;
            } catch (e) { console.warn('SekaiDivaMesh fallback:', e); }
        }
        if (window.SekaiMotionSitesA) {
            try {
                const msA = window.SekaiMotionSitesA(canvas, mode);
                if (msA) return msA;
            } catch (e) { console.warn('SekaiMotionSitesA fallback:', e); }
        }
        if (window.SekaiMotionSitesB) {
            try {
                const msB = window.SekaiMotionSitesB(canvas, mode);
                if (msB) return msB;
            } catch (e) { console.warn('SekaiMotionSitesB fallback:', e); }
        }
        if (mode.id === 'derived-eclipse' && window.SekaiLattice3D) {
            try {
                const latRender = window.SekaiLattice3D(canvas, mode);
                if (latRender) return latRender;
            } catch (e) { console.warn('SekaiLattice3D fallback:', e); }
        }
        if (mode.id === 'derived-petal' && window.SekaiParticles3D) {
            try {
                const ptRender = window.SekaiParticles3D(canvas, mode);
                if (ptRender) return ptRender;
            } catch (e) { console.warn('SekaiParticles3D fallback:', e); }
        }
        if ((mode.id === 'derived-ticker' || mode.id === 'derived-bloom' || mode.id === 'derived-comet') && window.SekaiShowroom3D) {
            try {
                const showroomRender = window.SekaiShowroom3D(canvas, mode);
                if (showroomRender) return showroomRender;
            } catch (e) { console.warn('SekaiShowroom3D fallback:', e); }
        }
        const fragSrc = SHADERS[mode.id];
        let alternate;
        const fallback = (...args) => {
            if (alternate === undefined) {
                const factory = window.SekaiParticles3D || window.SekaiShowroom3D || window.SekaiLattice3D;
                alternate = factory ? factory(canvas, mode) : null;
            }
            return alternate ? alternate(...args) : false;
        };
        if (!fragSrc) return fallback;

        const surface = document.createElement('canvas');
        try {
            const gl = surface.getContext('webgl2', {
                alpha: false,
                depth: false,
                antialias: false,
                powerPreference: 'high-performance',
                preserveDrawingBuffer: false
            });
            if (!gl) return fallback;

            gl.disable(gl.DITHER);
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
            if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
                throw new Error(gl.getProgramInfoLog(program));
            }
            gl.useProgram(program);

            const locRes = gl.getUniformLocation(program, 'uRes');
            const locTime = gl.getUniformLocation(program, 'uTime');
            const locAudio = gl.getUniformLocation(program, 'uAudio');
            const locBeat = gl.getUniformLocation(program, 'uBeat');
            const locStage = gl.getUniformLocation(program, 'uStage');
            const locSong = gl.getUniformLocation(program, 'uSong');
            const locLine = gl.getUniformLocation(program, 'uLine');

            return (ctx, time, audioOrBass, q = 0, extra = null) => {
                if (gl.isContextLost()) return false;
                const { width, height } = canvas;
                if (!width || !height) return false;

                // A seek must reconstruct the same projection regardless of preceding frame times.
                const isLowTier = Math.min(width, height) < 620 || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
                const pixelBudget = isLowTier ? 280000 : 921600;
                const baseCap = Math.min(1.0, Math.sqrt(pixelBudget / (width * height)));
                const scale = baseCap;
                const w = Math.max(1, Math.round(width * scale));
                const h = Math.max(1, Math.round(height * scale));
                if (surface.width !== w || surface.height !== h) {
                    surface.width = w;
                    surface.height = h;
                    gl.viewport(0, 0, w, h);
                    gl.uniform2f(locRes, w, h);
                }

                const a = (audioOrBass && typeof audioOrBass === 'object')
                    ? audioOrBass
                    : { rms: audioOrBass || 0, bass: audioOrBass || 0, mid: 0, treble: 0, beatPulse: audioOrBass || 0, transient: 0, sectionEnergy: 0.5, isChorus: 0 };
                const st = extra || { enter: 1, exit: 0, interlude: 0, lineIndex: 0 };

                gl.uniform1f(locTime, time);
                gl.uniform4f(locAudio, a.rms || 0, a.bass || 0, a.mid || 0, a.treble || 0);
                gl.uniform4f(locBeat, a.beatPulse || 0, a.transient || 0, a.sectionEnergy ?? 0.5, a.isChorus || 0);
                gl.uniform4f(locStage, q || 0, st.enter ?? 1, st.exit ?? 0, st.interlude ?? 0);
                gl.uniform1f(locSong, st.song ?? 0);
                gl.uniform1f(locLine, st.lineIndex || 0);

                gl.drawArrays(gl.TRIANGLES, 0, 3);

                ctx.save();
                ctx.setTransform(1, 0, 0, 1, 0, 0);
                ctx.globalAlpha = 1;
                ctx.imageSmoothingEnabled = true;
                ctx.drawImage(surface, 0, 0, width, height);
                ctx.restore();
                return true;
            };
        } catch (err) {
            console.warn('Sekai 3D shader error:', mode.id, err);
            return fallback;
        }
    };
})();
