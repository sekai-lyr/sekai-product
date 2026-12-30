// One point cloud, animated entirely on the GPU. Each seed keeps its identity
// across frames so the feathers bend without resampling their barbs.
if (new URLSearchParams(location.search).get("particles") !== "off") {
    // Let the page paint before allocating WebGL resources.
    requestAnimationFrame(() => requestAnimationFrame(startParticles));
}

function startParticles() {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl", {alpha:true, antialias:false, depth:false});
    if (!gl) return;
    const vertex = `
precision highp float;
attribute vec4 seed;
uniform float time, mode, density, scale, burst;
uniform vec2 view, center, mouse;
varying vec4 tint;
const float PI = 3.14159265;
mat2 turn(float a) { return mat2(cos(a),sin(a),-sin(a),cos(a)); }
void main() {
    float t=time, u=seed.x, v=seed.y, w=seed.z, q=seed.w;
    float side=sign(q-.5), f=fract(q*2.);
    float phase=t*1.65;
    float size=1.1+1.8*w*w, intensity=.52;
    vec3 p=vec3(0.);
    vec3 ice=vec3(.12,.68,1.), rose=vec3(1.,.23,.46), gold=vec3(1.,.67,.19);
    vec3 color=ice;
    if (q<.055) {
        // Foreground embers drift across the entire viewport.
        p=vec3((u-.5)*view.x,(fract(v+t*.028*(.4+w))-.5)*view.y,w-.5);
        p.xy+=vec2(sin(9.*v+t),cos(13.*u+t))*.025*view.y+mouse*w*18.;
        size=1.+pow(w,7.)*6.;
        color=mix(ice,gold,fract(q*169.));
        intensity=.22+.22*sin(t*2.+120.*u);
    } else {
        if (mode<.5) {
            // Three ranks of flight feathers, a crest, neck and trailing plumes.
            f=fract((q-.055)/.945*2.);
            side=sign(q-.5275);
            if(f<.72) {
                float row=floor(f/.24);
                float k=floor(fract(f/.24)*24.)/23.;
                float lengthScale=1.-.19*row;
                float root=.045+.53*k;
                float ridge=.04+.31*sin(k*1.95);
                float span=lengthScale*(.055+.42*pow(k,1.7));
                float drop=lengthScale*(.33+.21*sin(PI*k)-.43*pow(k,3.));
                float barb=(v-.5)*.077*pow(max(0.,sin(PI*u)),.65);
                if(w<.19) barb*=.06;
                p.x=root+span*u+barb+.025*sin(u*PI);
                p.y=ridge+.025*row-drop*u+barb*1.2+.06*sin(u*PI);
                float beat=phase-1.55*p.x-.8*u;
                p.z=.12*sin(3.*k)+.065*row+.17*u*cos(beat);
                p.y+=p.x*(.21*sin(beat)+.055);
                p.x*=side;
                color=mix(mix(gold,rose,smoothstep(.05,.55,u)),mix(vec3(.42,.19,1.),ice,k),smoothstep(.28,1.,u));
                if(w<.19) color=mix(color,vec3(1.,.87,.62),.48);
                intensity=.49+.42*pow(.5+.5*cos(18.*u-4.*t+4.*k),5.);
            } else if(f<.92) {
                float k=floor((f-.72)*45.)/8.;
                float a=u*(1.-.35*k);
                p.y=-.09-a*.81;
                p.x=side*(.012+k*a*.55+.09*sin(a*6.-t*1.4+k)*a+(v-.5)*.06*sin(PI*u));
                p.z=.18*sin(a*5.+k+t)*a;
                color=mix(rose,ice,u);
                intensity=.64;
            } else {
                float a=u*PI*2.;
                float r=.066*sqrt(w)*sin(PI*v);
                p=vec3(r*cos(a),v*.53-.24,.1+r*sin(a));
                p.x+=.055*smoothstep(.48,1.,v);
                if(v>.84) {
                    p.x+=.095*(v-.84)*6.;
                    p.y-=.13*(v-.84)*6.;
                    if(w<.33) { p.x-=.21*(v-.84)*6.; p.y+=.20*(v-.84)*6.; }
                }
                if(v<.13) p.y-=.1*w;
                color=mix(rose,vec3(1.,.92,.51),v);
                intensity=.46;
            }
            p.y+=.045*cos(phase);
        } else if(mode<1.5) {
            // Long coherent wave fronts, swept through perspective.
            float z=(floor(v*130.)/130.-.5)*1.55;
            float a=(u-.5)*3.4;
            p=vec3(a,.28*sin(3.*a+z*3.+t)+.11*sin(6.*a-z*4.-t*.62)-.44*z,z);
            p.y+=(w-.5)*.012;
            color=mix(ice,vec3(.63,.27,1.),.5+.5*sin(3.*a+z+t));
            intensity=.56;
        } else {
            // Spiral streams with a clear centre for card playback.
            float r=.25+u*1.23;
            float arm=floor(v*7.);
            float a=arm*.897598+3.8*sqrt(r)-t*.32+(w-.5)*.31;
            p=vec3(r*cos(a),r*sin(a)*.62,.28*sin(2.*a+t*.42)+.12*fract(v*7.));
            p.y+=(fract(v*7.)-.5)*.08;
            color=mix(vec3(.52,.21,1.),mix(gold,rose,w),.5+.5*sin(a*3.+t));
            intensity=.65;
        }
        p.xz=turn(mouse.x*.42+.1*sin(.6*t))*p.xz;
        p.yz=turn(-mouse.y*.27)*p.yz;
        p+=burst*vec3(cos(65.*w),sin(65.*w),v-.5)*(.12+.48*u);
        float depth=3.3/(3.3-p.z);
        p.xy=p.xy*depth*scale+center;
        size*=depth;
    }
    gl_Position=vec4(2.*p.xy/view,0.,1.);
    gl_PointSize=max(1.2,size*density);
    tint=vec4(color,intensity);
}`;
    const fragment = `
precision mediump float;
varying vec4 tint;
void main() {
    vec2 d=gl_PointCoord*2.-1.;
    float light=max(0.,1.-dot(d,d));
    gl_FragColor=vec4(tint.rgb,light*light*tint.a);
}`;
    const program = gl.createProgram();
    for (const [kind, source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
        const shader = gl.createShader(kind);
        gl.shaderSource(shader,source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) {
            console.warn(gl.getShaderInfoLog(shader));
            return;
        }
        gl.attachShader(program,shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return;
    gl.useProgram(program);
    const count = innerWidth < 760 ? 36000 : 96000;
    const seeds = Float32Array.from({length:count*4}, () => Math.random());
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,seeds,gl.STATIC_DRAW);
    const attr = gl.getAttribLocation(program,"seed");
    gl.enableVertexAttribArray(attr);
    gl.vertexAttribPointer(attr,4,gl.FLOAT,false,0,0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE);
    const uniform = Object.fromEntries(["time","mode","density","scale","burst","view","center","mouse"]
        .map(name => [name,gl.getUniformLocation(program,name)]));
    const auth = document.getElementById("auth-screen");
    const shell = document.getElementById("app-shell");
    const page = document.documentElement.dataset.show;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    canvas.setAttribute("aria-hidden","true");
    canvas.style.cssText="position:fixed;inset:0;width:100%;height:100%;pointer-events:none;mix-blend-mode:screen";
    let frame, last=-100, start=-5000, x=0, y=0, mx=0, my=0, still=false;
    function draw(now) {
        if (!still) frame=requestAnimationFrame(draw);
        if (now-last<32) return;
        last=now;
        x+=(mx-x)*.07;
        y+=(my-y)*.07;
        const age=Math.min(1,(now-start)/1450);
        gl.uniform1f(uniform.time,still ? 0 : now*.001);
        gl.uniform1f(uniform.burst,still ? 0 : Math.sin(age*Math.PI)*(1-age));
        gl.uniform2f(uniform.mouse,still ? 0 : x,still ? 0 : y);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.POINTS,0,count);
    }
    function layout() {
        cancelAnimationFrame(frame);
        if (document.hidden || (!page && document.body.classList.contains("battle-active"))) {
            canvas.remove();
            return;
        }
        const login=auth && !auth.classList.contains("hidden");
        const route=page || (login ? "login" : shell.dataset.page);
        const mode=["login","home","draw","film","shop","skills"].includes(route) ? 0 :
            ["model","status","backs","settings","rules","decks","artshop"].includes(route) ? 1 : 2;
        const host=login ? auth : document.body;
        if (canvas.parentNode!==host) host.append(canvas);
        canvas.style.zIndex=login ? "0" : "4";
        canvas.style.opacity=login ? "1" : page==="match" ? ".22" : page ? ".66" : ".45";
        const W=innerWidth,H=innerHeight,dpr=Math.min(devicePixelRatio,1.25,Math.sqrt(1550000/(W*H)));
        if (canvas.width!==Math.round(W*dpr)) canvas.width=Math.round(W*dpr);
        if (canvas.height!==Math.round(H*dpr)) canvas.height=Math.round(H*dpr);
        gl.viewport(0,0,canvas.width,canvas.height);
        const portrait=login && W<760;
        const width=login && !portrait ? auth.querySelector(".auth-panel").getBoundingClientRect().left : W;
        const radius=mode===0 ? Math.min(width*.465,H*.55) : Math.max(W*.43,H*.66);
        gl.uniform2f(uniform.view,W,H);
        gl.uniform2f(uniform.center,(width-W)/2,portrait ? H*.5-W*.28 : mode===0 ? H*.065 : 0);
        gl.uniform1f(uniform.mode,mode);
        gl.uniform1f(uniform.scale,radius);
        gl.uniform1f(uniform.density,dpr*Math.max(.8,Math.min(2.4,radius/260)));
        still=reduced.matches || document.body.classList.contains("reduce-motion");
        last=-100;
        draw(performance.now());
    }
    addEventListener("pointermove",e=>{
        mx=e.clientX/innerWidth*2-1;
        my=1-e.clientY/innerHeight*2;
    },{passive:true});
    addEventListener("pointerdown",e=>{
        if (!e.target.closest("button,input,select,a,textarea")) start=performance.now();
    },{passive:true});
    addEventListener("resize",layout);
    document.addEventListener("visibilitychange",layout);
    reduced.addEventListener("change",layout);
    // Never write observed classes from layout: that can starve the paint loop.
    auth?.classList.add("has-phoenix");
    const observer=new MutationObserver(layout);
    for (const node of [auth,shell,document.body]) {
        if (node) observer.observe(node,{attributes:true,attributeFilter:["class","data-page"]});
    }
    layout();
}
