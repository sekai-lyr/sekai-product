// Sekai Song · 光景。坐标单位为画面高度的千分之一，所有运动由播放时间决定。
window.SekaiScene = function (canvas, mode, seed, timeline=[], cover=null, photo=null, depthMap=null) {
    const ctx = canvas.getContext('2d', {alpha:!!depthMap});
    const {sin, cos, PI} = Math, tau = PI * 2;
    const [night, sky, light, tint] = (mode.engine==='classic'?'161c23 424950 ffdda3 fff4dd':mode.palette).split(' ').map(c => '#'+c);
    function line(points, color, width=1, alpha=1) {
        ctx.beginPath();
        for (let i=0;i<points.length;i+=2) ctx.lineTo(points[i],points[i+1]);
        ctx.globalAlpha=alpha;
        if (width===0) { ctx.fillStyle=color; ctx.fill(); }
        else { ctx.lineWidth=width; ctx.strokeStyle=color; ctx.stroke(); }
    }
    function arc(x,y,r,color,alpha=1,width=0,start=0,end=tau) {
        ctx.beginPath(); ctx.arc(x,y,r,start,end); ctx.globalAlpha=alpha;
        if (width) { ctx.lineWidth=width; ctx.strokeStyle=color; ctx.stroke(); }
        else { ctx.fillStyle=color; ctx.fill(); }
    }
    function glow(x,y,r,color,a) {
        const g=ctx.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,color); g.addColorStop(1,color+'00');
        ctx.fillStyle=g; ctx.globalAlpha=a; ctx.fillRect(x-r,y-r,2*r,2*r);
    }
    const repeat=(n,fn)=>{for(let i=0;i<n;i++)fn(i);};
    // Source photos are rectilinear crops. Reserve overscan for a slow, seekable camera.
    function swell(q,t){
        const phase=13/(q+.18);
        return q*(3*sin(phase+t*1.3)+2*sin(phase*1.7+t*.91));
    }
    // Horizontal and vertical vanishing directions, glyph travel and the depth of the reading plane.
    const space={
        matrix:[-.67,.24,.39,.51],bloom:[.28,-.42,.16,.48],sonnet:[.6,.12,.19,.39],
        tempera:[-.69,.03,.19,.55],lumiere:[.83,-.19,.44,.51],classic:[-.78,.32,.25,.47],
        cadenza:[0,-.52,.25,.59],partita:[.38,-.29,.21,.32],fume:[-.35,.16,.23,.32],
        tilt:[-.52,.28,.18,.45],claddagh:[.51,.42,.24,.61],monet:[.19,-.42,.19,.56],
        pendolo:[-.65,.56,.31,.51],cappella:[.51,.19,.18,.43],diorama:[.52,-.47,.48,.41],
        still:[0,.09,.04,.65],stars:[-.38,.61,.24,.32],fold:[.72,-.13,.23,.54],
        sea:[.24,-.71,.24,.44],dialogue:[-.61,.15,.23,.56],gather:[.47,.62,.36,.46]
    };
    let composite;
    function finishLayer(){
        if(!composite)return;
        const {t,w,focus,x,y,width,height,rect,lens,track,interlude,cutFlash,passage,type,zMap}=composite;
        composite=null;
        const [vx,vy,,z]=space[engine];
        const pan=(lens?.x||0)+(track?.x||0), rise=((lens?.y||0)+(track?.y||0))/100;
        const active=t!==0;
        const bass=active?music.bass:0,beat=active?music.anticipation:0;
        const sweep=sin(t*.31)*.013+pan*.119+vx*focus*.023+(interlude?sin(t*.19)*.018:0);
        const view=[sweep,cos(t*.24)*.006+rise*.016+.003*bass+(interlude?cos(t*.17)*.008:0),
            (vx*.25+pan*.54)/Math.max(1,canvas.width/canvas.height*.68),vy*.28+rise*.12];
        const layer={
            ink:canvas,map:depthMap,view,type,zMap,
            z:z-.13*focus+.065*beat+(interlude?.04:0),
            sound:[bass,active?music.vocal:0,active?music.air:0,beat],
            mood:[cutFlash||0,active?.58+.35*energy:.35,interlude||0,passage]
        };
        const frame=window.SekaiWeather?.(photo,engine,t,canvas.width,canvas.height,rect,focus,layer);
        ctx.save();ctx.resetTransform();ctx.globalAlpha=1;
        if(frame)ctx.drawImage(frame,0,0,canvas.width,canvas.height);
        else{
            if(type)ctx.drawImage(type,0,0);
            ctx.globalCompositeOperation='destination-over';
            ctx.drawImage(photo,x,y,width,height,0,0,canvas.width,canvas.height);
        }
        ctx.restore();
    }

    // P3: Deterministic 21-stage animated PV scene layer — living light beams, silhouettes, water ripples, clouds, rain-on-lens.
    function atmosphere(w,t,hit=0,interludeMix=0){
        if(engine==='drift' || t===0)return;
        const W=canvas.width,H=canvas.height;
        const u=Math.min(w,950);
        const boost=.84+.12*energy+.12*hit+.18*interludeMix;
        const h1=i=>{const v=sin(i*127.1+311.7)*43758.5453;return v-Math.floor(v);};
        const h2=i=>{const v=sin(i*269.5+183.3)*43758.5453;return v-Math.floor(v);};
        function beam(x0,y0,x1,y1,w0,w1,color,alpha){
            const g=ctx.createLinearGradient(x0,y0,x1,y1);
            g.addColorStop(0,color);g.addColorStop(.55,color+'66');g.addColorStop(1,color+'00');
            ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=clip(alpha);
            ctx.fillStyle=g;ctx.beginPath();
            ctx.moveTo(x0-w0,y0);ctx.lineTo(x0+w0,y0);ctx.lineTo(x1+w1,y1);ctx.lineTo(x1-w1,y1);
            ctx.closePath();ctx.fill();ctx.restore();
        }
        ctx.save();
        ctx.setTransform(H/1000,0,0,H/1000,W/2,H/2);
        switch(engine){
        case 'classic': // Raindrops sliding down camera lens + dual-layer slanted rain + neon wet-street bokeh
            repeat(32,i=>{
                const rx=(h1(i)-.5)*w*2.2, spd=.59+h2(i)*.46;
                const y=((h2(i+11)+t*spd)%1.25-.62)*1080;
                const x=rx-((h2(i+11)+t*spd)%1.25)*145;
                line([x,y,x-11,y+46+28*h1(i+3)],'#d8e8ff',1.05,.09+.07*h2(i));
            });
            break;
        case 'matrix': { // Headlamp and wet rail highlights share a vanishing point.
            const phase=(t/13)%1, near=phase*phase;
            const x=near*w*1.12, y=64+near*258;
            glow(x,y,12+near*75,'#ffefbf',.36*sin(phase*PI));
            glow(x,y+68*near,20+near*108,'#b8e7ff',.14*sin(phase*PI));
            break;}
        case 'bloom': {
            const x=-w*(.48-.055*sin(t*.105)), y=-267+22*sin(t*.085);
            glow(x,y,156,'#d1def7',.19);
            ctx.save();ctx.translate(x,y);ctx.rotate(-.48);
            ctx.beginPath();ctx.arc(0,0,25,.28*PI,1.72*PI);
            ctx.bezierCurveTo(-8,-15,-9,15,25*cos(.28*PI),25*sin(.28*PI));
            ctx.fillStyle='#fff5dc';ctx.globalAlpha=.86;ctx.fill();ctx.restore();
            break;}
        case 'sonnet': // Multi-layer ink-wash mountain cloud banks + distant flying crane silhouettes
            repeat(6,i=>{
                const y=-220+i*135+sin(t*.25+i)*22;
                const x=((h1(i)+t*(.018+i*.004))%1.4-.7)*w*2.1;
                glow(x,y,270+95*h1(i+4),'#f7f1e4',(.07+.035*sin(t*.4+i))*boost);
            });
            repeat(3,i=>{
                const p=(t*.045+i*.31)%1;
                const bx=(p-.5)*w*2.2, by=-240+i*42+sin(t*1.4+i*2)*16;
                const wing=sin(t*5.5+i*2.1)*6;
                ctx.save();ctx.strokeStyle='#2c3c42';ctx.lineWidth=1.6;ctx.globalAlpha=.26*sin(p*PI);
                ctx.beginPath();ctx.moveTo(bx-13,by-wing);ctx.quadraticCurveTo(bx-5,by-5,bx,by);
                ctx.quadraticCurveTo(bx+5,by-5,bx+13,by-wing);ctx.stroke();ctx.restore();
            });
            break;
        case 'tempera': // Swaying sunlit sheer curtain rays & warm floating window dust
            repeat(4,i=>{
                const sway=sin(t*.72+i*1.1)*42;
                beam(-w*.58+i*220+sway,-520,-w*.15+i*280+sway*1.4,540,48,135,light,(.12+.05*sin(t*.9+i))*boost);
            });
            repeat(22,i=>{
                const x=(h1(i)-.5)*w*1.75+sin(t*.38+i)*34;
                const y=((h2(i)+t*(.028+h1(i+4)*.025))%1)*960-480;
                glow(x,y,8+14*h2(i+8),light,(.14+.11*sin(t*1.4+i))*boost);
            });
            break;
        case 'lumiere': // Prismatic corridor light-rib sweeps & rainbow glass refraction glints
            repeat(4,i=>{
                const p=(t*.19+i*.25)%1;
                const side=i%2?1:-1;
                beam(side*w*.08,-420,side*w*(.35+p*.85),540,18,110,i%2?'#8ef5ff':'#ffd4f0',.13*sin(p*PI)*boost);
            });
            repeat(12,i=>{
                const phase=(t*(.24+h1(i)*.2)+h2(i))%1;
                const side=i%2?1:-1;
                const x=side*(.12+phase*.88)*w, y=(h1(i+5)-.5)*760*(.4+.6*phase);
                glow(x,y,20+40*phase,i%2?light:tint,(.11+.09*sin(phase*PI))*boost);
            });
            break;
        case 'cadenza': { // Dual sweeping theatrical spotlights + subtle side curtain breath
            const s1=sin(t*.62)*u*.32, s2=cos(t*.48)*u*.28;
            beam(-u*.45,-540,s1,540,36,240,light,.16*boost);
            beam(u*.45,-540,-s2,540,36,220,tint,.12*boost);
            repeat(22,i=>{
                const spread=(h1(i)-.5)*u*1.15;
                const y=((h2(i)-t*(.032+h1(i+3)*.03))%1+1)%1*960-480;
                const inCone=Math.exp(-((spread/(u*.52))**2));
                glow(spread+sin(t*.5+i)*18,y,7+11*h2(i+7),light,(.16*inCone*(.5+.5*sin(t*1.6+i)))*boost);
            });
            break;}
        case 'partita': // Expanding golden sunrise crepuscular god-rays + drifting dawn cloud wisps
            repeat(5,i=>{
                const a=-.45+i*.22+sin(t*.35+i)*.04;
                beam(w*.62,-120,w*.62+sin(a)*1100-700,520,26,165,light,(.11+.04*sin(t*.8+i))*boost);
            });
            repeat(18,i=>{
                const x=((h1(i)+t*(.038+h2(i)*.028))%1)*w*2-w;
                const y=(h2(i)-.5)*860+sin(t*.6+i)*22;
                glow(x,y,11+17*h1(i+6),light,(.12+.09*sin(t*1.3+i))*boost);
            });
            break;
        case 'fume': case 'fold': // Swaying foreground bamboo-branch silhouettes + dappled sunlight & leaves
            repeat(2,s=>{
                const side=s?1:-1, sway=sin(t*.95+s*1.8)*26;
                ctx.save();ctx.strokeStyle=engine==='fume'?'#0b1d20':'#23121e';
                ctx.globalAlpha=.24;ctx.lineWidth=11;
                ctx.beginPath();ctx.moveTo(side*w*.96,540);
                ctx.quadraticCurveTo(side*(w*.82)+sway*.5,40,side*(w*.76)+sway,-520);
                ctx.stroke();ctx.restore();
            });
            beam(engine==='fume'?-w*.25:0,-540,w*.18+sin(t*.5)*60,540,55,190,light,.11*boost);
            repeat(15,i=>{
                const p=(t*(.065+h1(i)*.055)+h2(i))%1;
                const x=(h1(i+2)-.5)*w*2.1+sin(t*.9+i*1.7)*68-p*145;
                const y=(p-.5)*1040;
                ctx.save();ctx.translate(x,y);ctx.rotate(t*.75+i+sin(t+i)*.5);
                ctx.fillStyle=engine==='fume'?'#c4ffea':'#f9ad85';
                ctx.globalAlpha=(.14+.09*sin(p*PI))*boost;
                ctx.beginPath();ctx.ellipse(0,0,12+7*h2(i+5),3+1.6*h1(i+9),0,0,tau);ctx.fill();
                ctx.restore();
            });
            break;
        case 'tilt': // Golden-hour sun flare + wind-swept flower petal gusts
            glow(w*.44,-280,260,light,.16*boost);
            repeat(22,i=>{
                const p=(t*(.085+h1(i)*.065)+h2(i))%1;
                const x=(p-.5)*w*2.35, y=(h2(i+4)-.5)*900+sin(t*1.4+i)*52-p*95;
                ctx.save();ctx.translate(x,y);ctx.rotate(t*1.2+i*2);
                ctx.fillStyle=i%2?light:tint;
                ctx.globalAlpha=(.18+.11*sin(p*PI))*boost;
                ctx.beginPath();ctx.ellipse(0,0,9+5.5*h1(i+3),4.5+2.5*h2(i+8),0,0,tau);ctx.fill();
                ctx.restore();
            });
            break;
        case 'monet': // Golden wind-wave ribbons rolling over wheat + sunlit pollen
            repeat(5,i=>{
                const pts=[], y0=80+i*85;
                for(let j=0;j<=14;j++){
                    const x=(j/14-.5)*w*2.1;
                    pts.push(x,y0+sin(j*.65-t*2.4+i*1.2)*26);
                }
                line(pts,light,2.2,(.09+.05*sin(t*1.6+i))*boost);
            });
            repeat(20,i=>{
                const x=((h1(i)+t*(.06+h2(i)*.045))%1)*w*2.1-w*1.05;
                const y=(h2(i)-.5)*840+sin(t*1.5+x*.006)*30;
                glow(x,y,9+12*h1(i+8),light,(.12+.09*sin(t*1.9+i))*boost);
            });
            break;
        case 'pendolo': // Rotating cathedral dome sunbeams + floating golden dust
            repeat(4,i=>{
                const ang=sin(t*.28+i*1.5)*.38;
                beam(sin(ang)*u*.25,-540,sin(ang)*u*.95+(i-1.5)*220,540,34,150,light,(.11+.05*sin(t*.9+i))*boost);
            });
            repeat(16,i=>{
                const a=t*.16+i*tau/16;
                const rad=160+270*h1(i);
                glow(cos(a)*rad*1.2,sin(a)*rad*.8,13+17*h2(i),light,(.11+.08*sin(t*1.2+i))*boost);
            });
            break;
        case 'cappella': // Expanding concentric lakeside water ripples + twilight fireflies
            repeat(5,i=>{
                const p=(t*.26+i*.2)%1;
                const cx=(h1(i+30)-.5)*w*1.2, cy=220+h2(i+30)*210;
                ctx.save();ctx.strokeStyle=light;ctx.lineWidth=1.5;ctx.globalAlpha=.24*(1-p)*sin(p*PI)*boost;
                ctx.beginPath();ctx.ellipse(cx,cy,(30+150*p),(8+36*p),0,0,tau);ctx.stroke();ctx.restore();
            });
            repeat(18,i=>{
                const x=(h1(i)-.5)*w*1.85+sin(t*.42+i*1.9)*38;
                const y=(h2(i)-.35)*740+cos(t*.55+i)*24;
                const pulse=Math.max(0,sin(t*1.4+i*2.3));
                glow(x,y,11+15*h2(i+3),i%2?light:tint,.20*pulse*boost);
            });
            break;
        case 'diorama': // Continuous perspective cyan tunnel light rings + radial speed-streaks
            repeat(5,i=>{
                const p=(t*.42+i*.2)%1;
                const rad=(.08+p*p*1.15)*Math.max(w,620);
                ctx.save();ctx.globalCompositeOperation='screen';
                ctx.strokeStyle=i%2?light:tint;ctx.lineWidth=1.8+2.6*p;
                ctx.globalAlpha=.22*sin(p*PI)*boost;
                ctx.beginPath();ctx.ellipse(0,0,rad,rad*.72,0,0,tau);ctx.stroke();ctx.restore();
            });
            repeat(22,i=>{
                const ang=h1(i)*tau;
                const p=(t*(.52+h2(i)*.48)+h1(i+9))%1;
                const r0=(.08+p*.95)*Math.max(w,600), r1=r0+38+72*p;
                line([cos(ang)*r0,sin(ang)*r0*.72,cos(ang)*r1,sin(ang)*r1*.72],i%2?light:tint,1.5,.16*sin(p*PI)*boost);
            });
            break;
        case 'still': case 'claddagh': {
            const high=engine==='claddagh';
            repeat(high?3:1,i=>{
                const f=(t*(high?.031:.013)+i*.083+.21)%1;
                const x=(f-.5)*w*2.34, y=-252+42*sin(f*PI*2)+28*i;
                const beat=sin(t*2.3+i)*.19+.28;
                ctx.save();ctx.globalAlpha=sin(f*PI)*.56;ctx.translate(x,y);
                ctx.rotate(.14*cos(t*.37+i));ctx.scale(high?1.3:.82,high?1.3:.82);
                ctx.fillStyle=high?'#fff6e4':'#36404a';
                ctx.beginPath();ctx.moveTo(-28,-beat*26);
                ctx.quadraticCurveTo(-13,-beat*35,0,-2);
                ctx.quadraticCurveTo(13,-beat*35,28,-beat*26);
                ctx.quadraticCurveTo(12,-beat*15,0,4);
                ctx.quadraticCurveTo(-12,-beat*15,-28,-beat*26);
                ctx.fill();ctx.restore();
            });
            break;}
        case 'stars': // Drifting aurora nebula veil + twinkling star glints + shooting stars
            repeat(3,i=>{
                const x=sin(t*.15+i*2.1)*w*.45, y=-220+i*130;
                glow(x,y,340,i%2?tint:light,(.075+.04*sin(t*.45+i))*boost);
            });
            repeat(26,i=>{
                const x=(h1(i)-.5)*w*1.95, y=(h2(i)-.5)*900;
                const tw=Math.pow(Math.max(0,sin(t*(1.4+h1(i+5)*1.6)+i*3.1)),4);
                if(tw<.05)return;
                const s=6+11*h2(i+7)*tw;
                line([x-s,y,x+s,y],light,1.3,.46*tw*boost);
                line([x,y-s,x,y+s],light,1.3,.46*tw*boost);
            });
            repeat(2,j=>{
                const m=(t*.19+j*.53)%1;
                if(m<.22){
                    const k=m/.22, sx=(-w*.55+j*w*.35)+k*w*.95, sy=(-380+j*90)+k*230;
                    line([sx,sy,sx-105,sy-38],light,1.8,.54*sin(k*PI));
                }
            });
            break;
        case 'sea': case 'dialogue': {
            const f=(.24+t*(engine==='sea'?.012:.007))%1;
            const x=(f-.5)*w*2.25, y=179+6*sin(t*.84);
            const size=engine==='sea'?1.04:.64;
            ctx.save();ctx.translate(x,y);ctx.scale(size,size);ctx.rotate(sin(t*.96)*.039);
            ctx.globalAlpha=.78*sin(f*PI);ctx.fillStyle='#202935';
            ctx.beginPath();ctx.moveTo(-30,0);ctx.lineTo(29,-3);ctx.lineTo(15,5);ctx.lineTo(-21,6);ctx.fill();
            ctx.fillStyle='#ffebcd';ctx.beginPath();ctx.moveTo(-5,-57);
            ctx.quadraticCurveTo(-2,-21,21,-7);ctx.lineTo(-5,-5);ctx.fill();
            ctx.beginPath();ctx.moveTo(-8,-50);ctx.lineTo(-23,-5);ctx.lineTo(-8,-5);ctx.fill();
            for(let i=0;i<7;i++){
                const dx=sin(t*1.9+i)*5;
                line([dx-15+i,11+i*4,dx+14-i*2,11+i*4],'#fff0c8',1.6,.29*sin(f*PI));
            }
            ctx.restore();break;}
        case 'gather': // Twinkling city skyline lights + twilight beacon + rising warm embers
            repeat(14,i=>{
                const cx=(h1(i+60)-.5)*w*1.85, cy=140+h2(i+60)*220;
                const tw=.35+.65*Math.pow(Math.max(0,sin(t*(1.1+h1(i+64))+i*2.4)),2);
                glow(cx,cy,14+20*h2(i+62),i%3?light:tint,.13*tw*boost);
            });
            repeat(20,i=>{
                const x=(h1(i)-.5)*w*1.9+sin(t*.5+i)*22;
                const y=((h2(i)-t*(.055+h1(i+3)*.04))%1+1)%1*980-490;
                glow(x,y,12+21*h2(i+6),i%2?light:tint,(.13+.08*sin(t*1.5+i))*boost);
            });
            break;
        }
        ctx.restore();
    }

    // Smooth sung-word focal vector so camera & 3D parallax gently follow the active syllable.
    function sungVector(sung,shot,narrow){
        if(engine==='drift' || engine==='still')return {x:0,y:0,z:0};
        const dir=shot?.direction||1;
        const s=(clip(sung)-.5)*2; // -1 .. +1 across phrase
        const breathe=sin(PI*clip(sung))*(shot?.role==='peak'?.034:shot?.role==='chorus'?.024:.014);
        const amp=narrow?.55:1;
        if(['fume','fold','dialogue'].includes(engine))return {x:-s*.018*dir*amp,y:s*28*amp,z:breathe};
        if(['claddagh','tilt'].includes(engine))return {x:s*.042*dir*amp,y:-s*18*amp,z:breathe};
        if(['bloom','pendolo','stars','sea'].includes(engine))return {x:s*.044*amp,y:(s*s-.35)*20*amp,z:breathe};
        return {x:s*.046*dir*amp,y:0,z:breathe};
    }

    // pv33. Silhouettes between the depth pass and the type. No frame history.
    function scenery(t,at,force){
        if(engine==='drift')return;
        const H=canvas.height,w=500*canvas.width/H;
        const [truck,lift,push]=rail(at);
        const rnd=i=>{const x=sin(i*68.17+17)*3513;return x-Math.floor(x);};
        const cycle=(duration,phase=0)=>(t/duration+phase)%1;
        ctx.save();ctx.setTransform(H/1000,0,0,H/1000,canvas.width/2,H/2);
        const ink='#142431',ivory='#fff6dd';
        function petal(x,y,len,r,angle,color,opacity){
            ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.beginPath();
            ctx.moveTo(0,0);ctx.bezierCurveTo(len*.25,-r,len*.83,-r,len,0);
            ctx.bezierCurveTo(len*.72,r,len*.23,r,0,0);
            ctx.globalAlpha=opacity;ctx.fillStyle=color;ctx.fill();ctx.restore();
        }
        function curve(x,y,a,b,c,d,color,width,alpha){
            ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(a,b,c,d);
            ctx.strokeStyle=color;ctx.lineWidth=width;ctx.globalAlpha=alpha;ctx.stroke();
        }
        // Bending stalks: the root stays still, wind propagates across the field.
        if(['tilt','monet','fold','fume','sonnet'].includes(engine)){
            const wheat=engine==='monet',bamboo=engine==='fold',flowers=engine==='tilt';
            const high=bamboo||engine==='fume';
            const count=high?14:Math.ceil(w/(flowers?14:7));
            repeat(count,i=>{
                const near=rnd(i+8),side=i%2?1:-1;
                const x=(high?side*w*(.73+.5*rnd(i)):w*(rnd(i)*2.36-1.18))-truck*near*55;
                const root=high?-535:535;
                const length=(high&&w<400?.64:1)*(high?112+330*near:58+near*(flowers?151:wheat?126:95));
                const gust=sin(x*.006+t*1.17)+.38*sin(t*2.17+x*.021);
                const lean=(high?-side*(bamboo?.32:.52):.19)+gust*(high?.065:.22);
                const dx=length*lean,top=root+(high?1:-1)*length*(1-.12*lean*lean);
                const color=high?(bamboo?'#343d20':'#131f18'):wheat?'#9c6827':'#354428';
                const alpha=.35+.46*near;
                curve(x,root,x+dx*.12,(root+top)*.5,x+dx,top,color,high?2+near:1.7,alpha);
                if(high){
                    repeat(9,k=>{
                        const u=.24+k*.093;
                        petal(x+dx*u*(.24+.76*u),root+(top-root)*u,(bamboo?87:48)*(.58+near),bamboo?8:12,
                            PI*.5-lean+(k%2?1:-1)*(.65+.23*gust),color,alpha);
                    });
                }else if(wheat){
                    const angle=-PI/2+lean;
                    repeat(10,k=>petal(x+dx+k*3*cos(angle),top+k*3*sin(angle),18+9*near,3.5,
                        angle+(k%2?.39:-.39),'#eabe70',alpha));
                }else if(flowers){
                    repeat(6,k=>petal(x+dx,top,(8+15*near)*(1+.14*gust),6+near*4,k*PI/3+lean,
                        i%3?ivory:'#eeae9c',alpha));
                    arc(x+dx,top,2+near*3,'#e8af54',alpha);
                }else petal(x,root,length*(.71+.65*rnd(i+231)),3,-PI/2+lean+.35*sin(i),color,alpha);
            });
        }
        if(engine==='matrix'){
            // A train passing on the far side. Project the nose and roof along one rail.
            const p=cycle(22,.22),k=.04+3.6*p*p;
            ctx.save();ctx.translate(.08*w-truck*21,13+lift*14);ctx.scale(w/850,.74);
            ctx.globalAlpha=.9*sin(PI*p);
            const end=840*k,roof=-154*k;
            ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(end-57*k,roof);
            ctx.quadraticCurveTo(end,roof,end,roof+93*k);ctx.lineTo(end,97*k);
            ctx.lineTo(0,0);ctx.fillStyle='#adb8b9';ctx.fill();
            line([0,0,end-8*k,-112*k,end,-13*k],ink,0,.84*sin(PI*p));
            line([0,0,end,34*k,end,55*k],'#277784',0,.93*sin(PI*p));
            repeat(24,i=>{
                const a=k/(1+.23*i);
                line([793*a,-106*a,793*a,-14*a],'#8e9ba0',4*a,.75*sin(PI*p));
            });
            ctx.restore();
        }
        if(['bloom','sea','still','cappella','classic'].includes(engine)){
            const rain=engine==='classic',lake=engine==='cappella';
            if(rain||lake){
                repeat(rain?33:9,i=>{
                    const p=cycle((rain?1.5:5)+rnd(i),rnd(i+23)),x=(rnd(i)*2-1)*w,y=200+rnd(i+7)*310;
                    const r=(rain?50:156)*p*(y/500);
                    ctx.globalAlpha=.56*sin(PI*p)*(1-p);ctx.strokeStyle=ivory;
                    ctx.lineWidth=1.8;ctx.beginPath();ctx.ellipse(x,y,r,r*.18,0,0,tau);ctx.stroke();
                    if(rain)curve(x-5,y-22*p,x,y-37*p,x+6,y,ivory,1.6,.45*(1-smooth(4*p)));
                });
            }else repeat(7,i=>{
                const p=cycle(engine==='still'?26:engine==='bloom'?15:9,i/7);
                const depth=p*p,y=(engine==='still'?229:195)+340*depth;
                const points=[];
                for(let j=-64;j<=64;j++){
                    const x=w*j/64;
                    const swell=sin(x*.009+t*.83+i)+.32*sin(x*.027-t*1.41)+.19*sin(x*.074+i);
                    points.push(x,y+depth*(swell*23+x*(engine==='sea'?-.044:.013)));
                }
                const opacity=sin(PI*p)*depth;
                line(points,'#193744',2+depth*18,opacity*.32);
                for(let j=1;j<points.length;j+=2)points[j]-=6*depth;
                line(points,ivory,1+depth*8,opacity*.85);
            });
        }
        if(engine==='cadenza'||engine==='tempera'){
            const red=engine==='cadenza';
            for(const side of [-1,1]){
                const draw=red?.15+.09*cos(t*.28)-.075*force:.19+.042*sin(t*.74+side);
                repeat(14,i=>{
                    const u=i/14,points=[];
                    for(let j=0;j<=30;j++){
                        const h=j/30,flutter=sin(h*5-t*1.34+side);
                        const edge=red?1-.69*sin(h*2.07):1+.48*h*flutter+.22*h;
                        points.push(side*w*(1.05-(1-u)*draw*edge),h*1040-520);
                    }
                    points.push(side*w*1.1,520,side*w*1.1,-520);
                    line(points,red?(i%3?'#3b0713':'#aa2830'):(i%3?ivory:'#bba18b'),0,
                        red?(i===0?.83:.29):.13);
                });
            }
        }
        if(['claddagh','partita','dialogue','gather','lumiere'].includes(engine)){
            const plane=engine==='claddagh'||engine==='gather',paper=engine==='lumiere';
            repeat(plane||paper?1:7,i=>{
                const p=cycle(plane?18:paper?11:31,.24),a=sin(t*.71+i);
                const x=(p*2-1)*(w+116+i*43)-i*43;
                const y=(engine==='dialogue'?126:-257)+a*17-i%3*26-(plane?sin(p*PI)*108:0);
                ctx.save();ctx.translate(x,y);ctx.rotate(-.15+.14*a);
                const k=paper?1.6:plane?.42+sin(p*PI):.44+.19*rnd(i);
                ctx.scale(k,k);
                if(engine==='gather'){
                    const sway=sin(t*1.37);
                    curve(0,27,-19+32*sway,81,-68+28*a,117,ivory,1.4,.72);
                    line([0,-24,-28,-6,0,32],'#e77a52',0,.86);
                    line([0,-24,23,-6,0,32],ivory,0,.94);
                    curve(-28,-6,-5,-16,23,-6,ink,1,.52);
                }else if(engine==='claddagh'){
                    ctx.rotate(.23*a);
                    petal(-54,2,112,6,-.08,ivory,.9);
                    line([-21,3,15,-3,-36,-54],ivory,0,.86);
                    line([6,-3,-16,0,-34,49],'#b3c8d2',0,.91);
                    line([-49,2,-35,1,-55,-12],ivory,0,.91);
                }else if(paper){
                    const bank=sin(t*.85);
                    line([-85,-27,65,0,-38,7+12*bank],ivory,0,.9);
                    line([-38,7+12*bank,65,0,-30,29],'#708495',0,.84);
                    line([-30,29,65,0,-69,19+19*bank],'#e5f4f4',0,.88);
                }else{
                    const flap=sin(t*3.1+i*1.3)*23;
                    for(const d of [-1,1])petal(0,0,42,6,d<0?PI+flap*.023:-flap*.023,ink,.76);
                    petal(-12,0,25,5,0,ink,.84);
                }
                ctx.restore();
            });
        }
        if(engine==='pendolo'||engine==='stars'||engine==='diorama'){
            const dome=engine==='pendolo',stars=engine==='stars';
            repeat(dome?9:stars?4:18,i=>{
                const p=cycle(stars?24:14,i/(stars?4:18));
                if(dome){
                    const x=(i-4)*w*.249+sin(t*.64+i*.32)*23;
                    const y=-402+76*cos(i*.77)+9*sin(t*.87+i);
                    curve(x-10,-510,x,-450,x,y,'#64441f',2,.72);
                    petal(x,y,44,15,PI/2+.2*sin(t+i),'#ffe7a5',.85);
                }else if(stars){
                    const x=w*(p*2.5-1.25),y=-345+sin(p*4+i)*108+92*i;
                    curve(x-280,y-130,x-85,y-12,x,y,'#bbddff',2,.46*sin(p*PI));
                    arc(x,y,4,ivory,.85*sin(p*PI));
                }else{
                    const k=.18+1.66*p*p,angle=i*2.4+t*.19;
                    const x=w*k*cos(angle),y=550*k*sin(angle);
                    ctx.save();ctx.translate(x,y);ctx.rotate(angle+.15*sin(t+i));
                    const alpha=sin(p*PI)*.76;
                    petal(-38*k,0,86*k,15*k,0,'#9ce6dc',alpha);
                    const tail=13*k*sin(t*4+i);
                    line([-29*k,0,-53*k,tail-12*k,-53*k,tail+12*k],'#80ccc8',0,alpha);
                    ctx.restore();
                }
            });
        }
        ctx.restore();
    }


    function paint(w,t,travel=0,at=0,pulse=0,layered=false,track=null,interlude=0,cutFlash=0) {
        ctx.globalAlpha=1;
        if(!photo?.complete || !photo?.naturalWidth){
            panel(0,0,w*2,1000,engine==='sonnet'?paper:faces[engine]?.[0]||night,1);
            return;
        }
        const sw=photo.naturalWidth,sh=photo.naturalHeight;
        // Track the nearest lyric boundary on both sides of the cut.
        let lo=0,hi=timeline.length;
        while(lo<hi){
            const mid=(lo+hi)>>1;
            if(timeline[mid].time<at)lo=mid+1;else hi=mid;
        }
        if(lo && (!timeline[lo] || at-timeline[lo-1].time<timeline[lo].time-at))lo--;
        const current=timeline[lo]?.time??0;
        const before=current-(timeline[lo-1]?.time??current-2);
        const after=(timeline[lo+1]?.time??current+2)-current;
        const radius=Math.min(.56,.46*before,.46*after);
        const u=radius>.18 ? smooth(.5+.5*(at-current)/radius) : .5;
        const focus=lo && engine!=='still' && radius>.18 && t && !interlude ? 4*u*(1-u) : 0;
        const shot=shots[engine];
        const lens=t?lensAt(at):null;
        if(lens && engine!=='drift'){
            const [truck,lift,push]=rail(at);
            lens.x=.44*lens.x+.13*truck;
            lens.y=.41*lens.y+lift*84;
            lens.z=.32*lens.z+push*.13;
        }
        if(engine==='classic'){track=null;cutFlash=0;}
        const drive=shot && engine!=='still' ? focus*.075 : 0;
        const z=(engine==='drift'?1.09:1.134)+(lens?.z||0)*.25+(track?.z||0)*.8+(interlude?.045*sin(t*.25):0)+(engine==='drift'?.028:.009)*focus+(shot?shot[3]*.17*drive:0);
        const scale=Math.max(2*w/sw,1000/sh)*z;
        const width=w*2/scale,height=1000/scale;
        const pan=engine==='sonnet'?sin(travel*.0012):sin(t*.085);
        const cross=shot ? (lo%2?1:-1)*shot[0]*drive : 0;
        const x=(sw-width)*(.5-.75*cross-((lens?.x||0)+(track?.x||0))*.61)+Math.min((sw-width)*(shot?.34:.38),72)*pan;
        const y=(sh-height)*(.5-((lens?.y||0)+(track?.y||0))*.0017)+focus*sh*.009-(shot?shot[1]*.0002*sh*drive:0);
        if(layered && depthMap?.complete && depthMap?.naturalWidth && window.SekaiWeather){
            const i=at<current?lo-1:lo;
            const a=score[Math.max(0,i)],b=score[i+1]||a;
            const passage=a?mix(a.force,b.force,smooth((at-a.time)/Math.max(.25,a.span))):.45;
            composite={t,w,focus,x,y,width,height,passage,rect:[x/sw,y/sh,width/sw,height/sh],lens,track,interlude,cutFlash};
            ctx.save();ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height);ctx.restore();
            scenery(t,t?at:0,passage);
            return (sh*.68-y)*scale-500;
        }
        const frame=window.SekaiWeather?.(photo,engine,t,canvas.width,canvas.height,
            [x/sw,y/sh,width/sw,height/sh],focus);
        if(frame){
            ctx.drawImage(frame,-w,-500,w*2,1000);
            return (sh*.68-y)*scale-500;
        }
        const ocean=engine==='sea';
        ctx.drawImage(photo,x,y,width,height,-w,-500,w*2,1000);
        if(!ocean)return;
        // Restrict swell to open water below the distant shoreline. Distant ripples converge.
        const shore=sh*.68;
        const depth=sh-shore;
        for(let row=shore;row<y+height;row+=3){
            const q=(row-shore)/depth;
            const phase=13/(q+.18);
            const dx=swell(q,t);
            const dy=q*q*(2*sin(phase+t*1.3)+sin(phase*2.1+t*1.8));
            ctx.drawImage(photo,x+dx,row+dy,width,3.6,-w,(row-y)*scale-500,w*2,3.6*scale);
        }
        return (shore-y)*scale-500;
    }

    const segmenter = typeof Intl.Segmenter==='function' ? new Intl.Segmenter() : null;
    // 光景第二章：按整句时长编舞。所有变换均可从时间戳直接重算。
    const engine=mode.engine;
    let lastPack;
    function balanced(text,width,zoom,vertical){
        const key=[text,width,zoom,vertical].join('|');
        if(lastPack?.key===key)return lastPack;
        ctx.font='800 100px '+family;
        const tokens=phrases(text);
        const lengths=tokens.map(s=>vertical?split(s).length*100:ctx.measureText(s).width);
        const total=lengths.reduce((sum,v)=>sum+v,0);
        const target=Math.min(tokens.length,Math.max(1,Math.round(Math.sqrt(total*(vertical?width/720:415/width)/100))));
        const lines=[];
        let left=total,at=0;
        for(let row=0;row<target;row++){
            const goal=left/(target-row);
            const start=at;
            let used=0;
            let best=Infinity,trial=0;
            const limit=tokens.length-(target-row-1);
            for(let end=start;end<limit;end++){
                trial+=lengths[end];
                if(row===target-1 && end<limit-1)continue;
                const pause=/[，。！？；：、,.!?;:]\s*$/u.test(tokens[end]);
                const cost=Math.abs(trial-goal)-(pause?Math.min(210,goal*.32):0);
                if(cost<best){best=cost;used=trial;at=end+1;}
            }
            left-=used;
            const str=tokens.slice(start,at).join('').trim();
            if(str)lines.push(str);
        }
        const longest=Math.max(1,...lines.map(s=>vertical?split(s).length*100:ctx.measureText(s).width));
        const size=Math.min(122*zoom,vertical?48500/longest:100*width/longest,(vertical?width*.76:372)/lines.length);
        let cursor=0;
        const runs=lines.map(line=>{
            const offset=text.indexOf(line,cursor);
            const start=split(text.slice(0,offset)).length;
            cursor=offset+line.length;
            const chars=split(line);
            return {start,chars,end:start+chars.length};
        });
        lastPack={key,lines,size,runs};
        return lastPack;
    }


    const serif=['drift','sonnet','monet','still','stars','sea','fume','partita'].includes(engine);
    const family=serif?'"Songti SC","SimSun",serif':'"Microsoft YaHei",system-ui,sans-serif';
    const clip=x=>Math.max(0,Math.min(1,x));
    const smooth=x=>clip(x)**2*(3-2*clip(x));
    const glyphCache=new Map();
    function split(s){
        if(!glyphCache.has(s)){
            if(glyphCache.size>400)glyphCache.clear();
            glyphCache.set(s,segmenter?Array.from(segmenter.segment(s),v=>v.segment):Array.from(s));
        }
        return glyphCache.get(s);
    }
    const white='#fffdf6';
    function word(str,x,y,size,width,color=white,opacity=1,angle=0,outline=false,weight=800){
        if(!str||opacity<=0||size<1)return;
        ctx.save();ctx.translate(x,y);ctx.rotate(angle);
        ctx.globalAlpha=clip(opacity);
        ctx.font=weight+' '+size+'px '+family;
        if(outline){
            ctx.strokeStyle=color;ctx.lineWidth=Math.max(1,size*.009);
            ctx.strokeText(str,0,0,width);
        }else{
            ctx.fillStyle=color;ctx.fillText(str,0,0,width);
        }
        ctx.restore();
    }
    function panel(x,y,w,h,color,opacity){
        ctx.fillStyle=color;ctx.globalAlpha=clip(opacity);ctx.fillRect(x-w/2,y-h/2,w,h);
    }
    function mask(x,y,w,h,fn){
        ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();fn();ctx.restore();
    }
    function artwork(x,y,width,height,t,alpha=1){
        ctx.save();
        ctx.translate(x,y);
        ctx.globalAlpha=alpha;
        if(cover?.naturalWidth && cover.naturalHeight && !cover.src?.includes("login-music-room.png")){
            const ratio=Math.max(width/cover.naturalWidth,height/cover.naturalHeight);
            const sw=width/ratio,sh=height/ratio;
            ctx.drawImage(cover,(cover.naturalWidth-sw)/2,(cover.naturalHeight-sh)/2,sw,sh,-width/2,-height/2,width,height);
        }else{
            mask(-width/2,-height/2,width,height,()=>{
                const g=ctx.createLinearGradient(-width/2,-height/2,width/2,height/2);
                g.addColorStop(0,tint);g.addColorStop(.55,sky);g.addColorStop(1,night);
                panel(0,0,width,height,g,alpha);
                arc(width*.16,-height*.12,Math.min(width,height)*.21,light,alpha*.88);
                repeat(12,i=>{
                    const points=[];
                    for(let j=0;j<=30;j++)points.push((j/30-.5)*width,height*(.2+.023*i+.09*sin(j*.21+i*.16+t*.23)));
                    line(points,light,1.8,alpha*.5);
                });
            });
        }
        ctx.restore();
    }
    function portrait(x,y,r,t){
        ctx.save();
        ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.clip();
        artwork(x,y,2*r,2*r,t);
        ctx.restore();
        arc(x,y,r,light,.78,2);
    }
    const language=typeof Intl.Segmenter==='function'?new Intl.Segmenter('zh',{granularity:'word'}):null;
    const japanese=typeof Intl.Segmenter==='function'?new Intl.Segmenter('ja',{granularity:'word'}):null;
    const wordCache=new Map();
    function phrases(str){
        if(wordCache.has(str))return wordCache.get(str);
        const units=[];
        const parser=engine!=='drift' && /[ぁ-ヿ]/u.test(str)?japanese:language;
        for(const token of parser?parser.segment(str):split(str)){
            const s=token.segment??token;
            if(units.length && /^[\s，。！？、；：…,.!?;:’”）]+$/u.test(s))units[units.length-1]+=s;
            else units.push(s);
        }
        if(wordCache.size>40)wordCache.clear();
        wordCache.set(str,units);
        return units;
    }
    function translation(extra){
        if(!extra?.length)return;
        const w=canvas.width,h=canvas.height;
        const size=Math.max(11,Math.min(h*.043,w*.046));
        ctx.save();ctx.resetTransform();
        ctx.font='500 '+size+'px '+family;
        ctx.textAlign='center';ctx.textBaseline='middle';
        const value=extra.join('   ·   ');
        const lines=[];
        let lineText='';
        for(const unit of phrases(value)){
            if(lineText && ctx.measureText(lineText+unit).width>w*.84){
                lines.push(lineText.trim());lineText='';
            }
            lineText+=unit;
        }
        lines.push(lineText.trim());
        const display=lines.length<=2?lines:[lines[0],lines.slice(1).join(' ')];
        // P5: Keep portrait subtitles cleanly above the mobile player control bar.
        const portraitScreen=w<h;
        const y=h*(portraitScreen?.72:w/h>1.8?.76:.81);
        const height=size*(display.length*1.26+.46);
        const width=Math.min(w*.90,Math.max(...display.map(l=>ctx.measureText(l).width))+size*1.6);
        panel(w/2,y,width,height,night,.91);
        ctx.fillStyle=white;ctx.globalAlpha=1;
        display.forEach((l,j)=>ctx.fillText(l,w/2,y+(j-(display.length-1)/2)*size*1.26,width-size*.7));
        ctx.restore();
    }
    // A phrase is the smallest movable unit. Use the same word boundaries for wrapping and focus.
    const layouts=new Map();
    function typeset(text,limit=2){
        const id=limit+'|'+text;
        if(layouts.has(id))return layouts.get(id);
        const words=[];
        for(const token of phrases(text)){
            if(words.length && (/^[了着过里后们的]$/u.test(token) || /^[旧新小老每第那这]$/u.test(words.at(-1)) || /的$/u.test(words.at(-1))))
                words[words.length-1]+=token;
            else words.push(token);
        }
        const lengths=words.map(s=>split(s).length);
        const n=lengths.reduce((a,b)=>a+b,0);
        const runs=[];
        let at=0,start=0;
        for(let left=Math.min(limit,words.length);left;left--){
            let cost=Infinity,stop=words.length,len=0;
            for(let k=at;k<=words.length-left;k++){
                len+=lengths[k];
                if(left===1 && k!==words.length-1)continue;
                const score=Math.abs(len-(n-start)/left)-(/[，。！？、,!?]$/u.test(words[k])?1.8:0);
                if(score<cost){cost=score;stop=k+1;}
            }
            const raw=words.slice(at,stop).join('');
            const count=split(raw).length;
            if(raw.trim())runs.push({s:raw.trim(),start,count});
            at=stop;start+=count;
        }
        if(layouts.size>150)layouts.clear();
        layouts.set(id,runs);
        return runs;
    }
    const ink='#19272d',paper='#f7f1e4';
    const faces={
        monet:['#f3edcc','#dedeb2'],partita:['#f9e0ac','#fbf3d9'],tilt:['#ffab6d','#ffdba0'],
        tempera:['#ffe4d9','#f3c3bd'],fold:['#f4dfc2','#edc094'],still:['#eee9db','#f9f6ed'],
        cappella:['#f1e9e3','#f5e1d8'],drift:['#f7eade','#ebc7bc']
    };
    const base=engine==='sonnet'?ink:engine==='classic'?'#fff7e6':faces[engine]?ink:white;
    const accent=engine==='sonnet'?'#923d25':faces[engine]?'#a23d28':light;
    const fontStack=serif?'"STSong","Songti SC",SimSun,serif':'"Microsoft YaHei",system-ui,sans-serif';
    const mix=(a,b,t)=>a+(b-a)*t;
    const eases={classic:.44,pendolo:.58,partita:.46,cadenza:.32,monet:.42,diorama:.72,dialogue:.48,claddagh:.68,fold:.56};
    const duration=eases[engine]||.52;
    // Compile once from the complete timed text. No dependence on playback or seek history.
    function planSong(rows,engine,seed){
        const keys=rows.map(r=>r.text.toLowerCase().replace(/[\s\p{P}\p{S}]/gu,''));
        const lengths=rows.map((r,i)=>(rows[i+1]?.time??r.time+4)-r.time);
        const spans=lengths.filter(t=>t>.35 && t<10).sort((a,b)=>a-b);
        const typical=spans[Math.floor(spans.length/2)]||3;
        const pairs=new Map(), refrain=new Set();
        for(let i=1;i<keys.length;i++){
            if(!keys[i]||!keys[i-1]||keys[i].length+keys[i-1].length<5 || lengths[i-1]>typical*2.7)continue;
            const key=keys[i-1]+'|'+keys[i], prior=pairs.get(key);
            if(prior==null)pairs.set(key,i);
            else if(i-prior>=3)for(const j of [prior-1,prior,i-1,i])refrain.add(j);
        }
        const plan=rows.map((row,i)=>{
            const span=lengths[i];
            if(i+1<rows.length && span>Math.max(11,typical*3.8) &&
                keys[i].length<=12 && !row.cue?.position && row.cue?.end==null){
                row.cue={...row.cue,end:row.time+Math.min(span-4,typical*1.6)};
            }
            const end=row.cue?.end;
            const pause=end!=null ? span-(end-row.time) : 0;
            const duration=Math.max(.1,span-Math.max(0,pause));
            const role=row.section || (refrain.has(i)?'chorus':'verse');
            return {time:row.time,role,explicit:!!row.section,density:Array.from(keys[i]).length/duration,
                breakAfter:pause>2.5,span};
        });
        const hooks=plan.filter(s=>s.role==='chorus');
        // A final return gets a new lens and cadence. Do not force a climax on a short fragment.
        if(hooks.length>=4 && !plan.some(s=>s.role==='peak') && hooks.some((s,i)=>i && (hooks[i-1].breakAfter || hooks[i-1].time+hooks[i-1].span<s.time-.01))){
            let i=plan.lastIndexOf(hooks.at(-1));
            for(let j=0;j<4 && i>=0 && plan[i].role==='chorus' && (j===0 || !plan[i].breakAfter);j++,i--)plan[i].role='peak';
        }
        let salt=17;
        for(const ch of engine+seed+keys.join('|'))salt=(Math.imul(31,salt)+ch.codePointAt(0))>>>0;
        // pv41. Shuffle once per score. Rests do not consume a cut.
        let state=salt || 1;
        const deck=[];
        let last=-1;
        function nextCut(){
            if(!deck.length){
                for(let i=0;i<13;i++)deck.push(i);
                for(let i=12;i>0;i--){
                    state^=state<<13;state^=state>>>17;state^=state<<5;
                    const j=(state>>>0)%(i+1);
                    [deck[i],deck[j]]=[deck[j],deck[i]];
                }
                if(deck[12]===last)[deck[12],deck[0]]=[deck[0],deck[12]];
            }
            last=deck.pop();
            return last;
        }
        const used=new Map();
        let head=0,group=0;
        for(let i=0;i<plan.length;i++){
            const shot=plan[i],prev=plan[i-1];
            if(i && (prev.breakAfter || prev.role!==shot.role || i-head>=4 ||
                (i-head>=2 && /[。？！.!?]$/.test(rows[i-1].text)))){
                head=i;group++;
            }
            if(prev && !prev.breakAfter)shot.cut=nextCut();
            shot.group=group;
            const hot=shot.role==='peak',chorus=shot.role==='chorus';
            shot.force=hot?1:chorus?.78:shot.role==='bridge'?.31:.43;
            shot.direction=((group+salt)%2?1:-1);
            const pool=hot?[4,2,1,5,0]:chorus?[2,3,4,0,1]:[0,1,5,3,2];
            const first=(salt+i*7+group+Math.floor(shot.density))%pool.length;
            for(let k=0;k<pool.length;k++){
                const lens=pool[(first+k)%pool.length];
                if(lens!==prev?.lens && lens!==plan[i-2]?.lens && lens!==used.get(keys[i])){
                    shot.lens=lens;break;
                }
            }
            used.set(keys[i],shot.lens);
            shot.emphasis=(hot||chorus) && (i===head || shot.lens===4);
            shot.pace=clip(typical/Math.max(.5,shot.span)*.55);
        }
        return plan;
    }
    const score=engine==='drift'?[]:planSong(timeline,engine,String(seed));
    // The phrase owns the composition. The audio controls how quickly we reach it.
    const images=[
        [/海|波|河|潮|雨|水|wave|river|ocean/i,'water'],
        [/空|飛|飞|星|雲|云|翼|sky|fly|star/i,'sky'],
        [/跑|奔|駆|走|追|風|风|run|wind/i,'rush'],
        [/眠|静|寂|夜|夢|梦|quiet|sleep|dream/i,'rest']
    ];
    const motifs=timeline.map(row=>images.find(([re])=>re.test(row.text))?.[1]);
    score.forEach((s,i)=>{
        s.short=split(timeline[i].text.trim()).length<=6;
        s.center=s.time+Math.min(s.span*.45,2.6);
    });
    const originalRoles=score.map(({role,force,emphasis,cut})=>({role,force,emphasis,cut}));
    // pv32. Continuous world-space paths sampled at the audio clock. The same
    // path moves the landscape and the lettering at different parallax depths.
    function rail(t){
        const a=t*.177,b=t*.089, x=sin(a), y=cos(a), z=sin(b);
        // lateral, elevation, forward travel, bank. No beat-controlled transforms.
        switch(engine){
        case 'matrix':return [.24*z,-.32*y,-cos(a*.84),0];
        case 'bloom':return [x,.32*cos(2*a),.48*y,.12*z];
        case 'sonnet':return [.86*z,.34*sin(a+.5),.24*y,0];
        case 'tempera':return [.72*x,.5*z,.25*sin(a*2),-.13*y];
        case 'lumiere':return [.9*y,.13*z,.76*x,-.27*x];
        case 'classic':return [.36*z,.08*x,.26*sin(b+.8),0];
        case 'cadenza':return [.11*x,-.22*z,.92*sin(a*.67),0];
        case 'partita':return [-.58*z,-.96*sin(a*.69),.31*x,-.17*y];
        case 'fume':return [.28*y,.75*z,-.27*x,0];
        case 'tilt':return [.76*x,-.52*x,.21*z,.45*sin(a*.74)];
        case 'claddagh':return [.68*z,.96*y,.64*x,.84*sin(b+.71)];
        case 'monet':return [.96*sin(a*.8),.22*sin(a*1.6),-.34*y,.08*x];
        case 'pendolo':return [.64*x,-.78*y,.4*z,.52*y];
        case 'cappella':return [.33*z,.42*y,.51*sin(b+.6),0];
        case 'diorama':return [.37*sin(2*a),.51*cos(2*a),.96*z,.49*x];
        case 'still':return [.15*sin(.6*b),.18*z,.17*y,0];
        case 'stars':return [.77*y,-.59*x,.43*cos(2*a),-.69*z];
        case 'fold':return [.68*sin(a+.3),-.24*x,.69*y,-.14*z];
        case 'sea':return [.32*z,.51*sin(a*1.42),.68*cos(a*.71),.14*x];
        case 'dialogue':return [Math.tanh(1.65*x),-.13*y,.29*sin(2*a),0];
        case 'gather':return [.48*x,-.83*z,.79*sin(b+.56),.19*y];
        default:return [0,0,0,0];
        }
    }

    // pv32 — world units are thousandths of the viewport height.
    // azimuth, elevation, roll, lens angle, lateral travel, dolly, focus depth
    const rigs={
        matrix:[-.12,.06,0,49,.14,115,820],bloom:[.29,-.11,-.05,53,.12,85,900],
        sonnet:[-.067,.038,-.012,38,.19,42,1150],tempera:[-.24,.07,.025,47,.15,89,980],
        lumiere:[.16,-.12,.041,62,.21,178,890],classic:[-.055,.048,-.008,47,.065,26,990],
        cadenza:[0,-.055,0,33,.04,67,1300],partita:[-.14,-.14,-.082,51,.18,94,940],
        fume:[.065,.09,.01,36,.09,49,1200],tilt:[.18,-.07,-.14,56,.15,82,900],
        claddagh:[-.21,.15,.125,64,.18,145,815],monet:[.11,.08,-.036,42,.12,59,975],
        pendolo:[-.32,.2,.064,60,.08,117,880],cappella:[.09,-.13,.016,39,.11,47,1120],
        diorama:[.06,.03,-.089,66,.09,185,780],still:[.018,-.015,0,31,.05,28,1500],
        stars:[.23,.12,.16,61,.17,124,910],fold:[-.26,.06,.019,46,.13,104,990],
        sea:[.19,.16,-.029,57,.16,82,940],dialogue:[-.15,.04,.038,45,.23,61,1070],
        gather:[.14,-.11,.068,54,.15,119,910]
    };
    let profile=null;
    function lastOnset(t){
        const a=profile?.onsets;
        if(!a)return -1;
        let l=0,h=a.length;
        while(l<h){const k=(l+h)>>1;if(a[k]<=t)l=k+1;else h=k;}
        return l-1;
    }
    function gridPulse(t){
        const k=lastOnset(t);
        if(k<0)return 0;
        return profile.weights[k]*Math.exp(-(t-profile.onsets[k])/.085);
    }
    function strikeTime(t){
        const k=lastOnset(t+.16);
        let best=profile?.onsets?Infinity:t,weight=0;
        for(let j=k;j>=0 && profile.onsets[j]>=t;j--){
            const value=profile.weights[j]-.9*Math.abs(profile.onsets[j]-t);
            if(value>weight){weight=value;best=profile.onsets[j];}
        }
        return best;
    }
    // Four views per rig. Catmull-Rom tangents use actual seconds on both sides of a cut.
    function cameraAt(t,u,mobile){
        const [az,el,bank,fov,travel,dolly,focus]=rigs[engine];
        let i=0;
        while(i<score.length && score[i].center<t)i++;
        const a=Math.max(0,i-1),b=Math.min(i,score.length-1);
        const dt=score[b].center-score[a].center;
        let f=dt?clip((t-score[a].center)/dt):0;
        if(dt && /[，。？！、…,.?!]$/u.test(timeline[a].text)){
            // A pause at punctuation with unchanged endpoint tangents.
            const stop=f*f*(1-f)*(1-f);
            f+=stop*1.48*sin(2*PI*f);
        }
        const pose=(k)=>{
            const s=score[k];
            const close=s.short, bridge=s.role==='bridge', rapid=s.role==='peak'||s.role==='chorus';
            const orbit=rapid?1.15:bridge?.24:close?.46:.74;
            const sign=sin(s.center*.34+.57*az);
            return [az*orbit*sign,el*(bridge?-1:sign)*orbit,bank*orbit*sign,
                fov+(bridge?5:close?-4:rapid?3:0),sign*travel*orbit,close?dolly:bridge?-dolly*.43:rapid?dolly*.44:0];
        };
        const l=Math.max(0,a-1),r=Math.min(score.length-1,b+1);
        const A=pose(a),B=pose(b),L=pose(l),R=pose(r);
        const v=A.map((x,k)=>{
            const m=(B[k]-L[k])*dt/Math.max(.01,score[b].center-score[l].center);
            const n=(R[k]-x)*dt/Math.max(.01,score[r].center-score[a].center);
            return mix(x,B[k],smooth(f))+f*(1-f)*(m*(1-f)-n*f);
        });
        const [truck,lift,push,banking]=rail(t);
        const yaw=v[0]*.52+truck*.15,pitch=v[1]*.62+lift*.079;
        const roll=(v[2]*.42+banking*.125)*(mobile?.48:1);
        const focal=500/Math.tan((v[3]+.85*sin(t*.71))*PI/360);
        const distance=focus-v[5]*.58-push*dolly*.52,cx=cos(yaw),sx=sin(yaw),cy=cos(pitch),sy=sin(pitch);
        const cr=cos(roll),sr=sin(roll),unit=focus/(500/Math.tan(fov*PI/360));
        const anchor=(v[4]*.45+truck*.19)*u*(mobile?.4:.74);
        const altitude=lift*(mobile?48:68);
        function project(x,y,z){
            const X=unit*(x*cx-z*sx), Z=unit*(x*sx+z*cx);
            const Y=unit*y*cy-Z*sy, depth=distance+Z*cy+unit*y*sy;
            const k=focal/Math.max(90,depth);
            return {x:anchor+(X*cr-Y*sr)*k,y:altitude+(X*sr+Y*cr)*k,depth,k:k*unit};
        }
        return {project,roll,distance,anchor,altitude,scale:focal*unit/distance};
    }
    // pv35. Keep grapheme indices stable across punctuation, spaces and line breaks.
    // pv38. Use installed fonts only. Fall back per glyph when a script is absent.
    const families={
        book:'Georgia,"Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP","Songti SC",SimSun,serif',
        brush:'"STKaiti","Kaiti SC",KaiTi,"Yu Mincho","Noto Serif CJK SC",serif',
        round:'"Avenir Next","Hiragino Maru Gothic ProN",YouYuan,"Yu Gothic","Microsoft YaHei",sans-serif',
        gothic:'"Century Gothic","Yu Gothic","Hiragino Sans","Noto Sans CJK JP","Microsoft YaHei",sans-serif',
        poster:'"Arial Black","Microsoft YaHei","Hiragino Sans","Noto Sans CJK SC",sans-serif',
        narrow:'"Arial Narrow","Yu Gothic","PingFang SC","Microsoft YaHei",sans-serif'
    };
    // Family, hero weight, regular weight, width, depth at the local foreground edge.
    const printing={
        matrix:['poster',800,500,.89,.24], bloom:['book',600,400,1,.18],
        sonnet:['brush',600,400,1,.15], tempera:['round',600,400,.97,.33],
        lumiere:['narrow',600,400,.91,.44], classic:['gothic',700,500,.96,.41],
        cadenza:['book',800,400,1,.51], partita:['book',600,400,.94,.14],
        fume:['book',600,500,.98,.25], tilt:['poster',800,500,.94,.17],
        claddagh:['gothic',600,400,1,.49], monet:['brush',600,400,.98,.48],
        pendolo:['book',700,600,1,.21], cappella:['round',600,400,.95,.17],
        diorama:['poster',700,500,.90,.42], still:['book',500,400,.94,.12],
        stars:['book',600,600,.98,.13], fold:['brush',700,400,.98,.32],
        sea:['book',600,400,1,.18], dialogue:['round',600,400,.99,.21],
        gather:['gothic',800,500,.96,.14]
    }[engine];
    const advances=new Map();
    function glyphFont(factor){
        const [family,bold,normal]=printing;
        return (factor>1?bold:factor<1?Math.min(normal,500):normal)+' 100px '+families[family];
    }
    function advanceWidth(ch,weight){
        if(/\s/.test(ch))return .36;
        if(!/[\x21-\x7e]/.test(ch))return 1;
        const font=glyphFont(weight),key=font+ch;
        if(!advances.has(key)){
            ctx.save();ctx.font=font;
            const w=ctx.measureText(ch).width*.01*printing[3];
            ctx.restore();advances.set(key,Math.max(.32,w+.092));
        }
        return advances.get(key);
    }
    const lettering=score.map((s,i)=>{
        const row=timeline[i], chars=split(row.text);
        const weight=chars.map(()=>1);
        const boundary=j=>{
            if(!row.cue?.position)return s.span*j/chars.length;
            let low=0,high=s.span;
            for(let k=0;k<9;k++){
                const m=(low+high)*.5;
                if(row.cue.position(row.time+m,row.time+s.span).fill*chars.length<j)low=m;
                else high=m;
            }
            return low;
        };
        let pos=0,best=-1,hero;
        for(const token of phrases(row.text)){
            const end=pos+split(token).length;
            const word=token.replace(/[\s\p{P}]+$/gu,'');
            const len=split(word).length;
            const minor=/^(ながら|から|まで|だけ|って|けど|は|を|に|で|が|へ|も|と|の|だ|な|よ|て|的|了|是|着|和|a|the|to|of|in|and)$/iu.test(word);
            if(minor)weight.fill(.68,pos,end);
            if(len && !minor){
                const span=boundary(pos+len)-boundary(pos)||s.span*len/chars.length;
                const rank=Math.min(1.4,span)+.45*Number(/\p{Script=Han}/u.test(word))+.25*Number(len>1)-.13*Math.max(0,len-5);
                if(rank>best){best=rank;hero=[pos,pos+len];}
            }
            pos=end;
        }
        if(hero)weight.fill(engine==='cadenza'?1.62:engine==='tilt'||engine==='gather'?1.42:1.23,...hero);
        chars.forEach((ch,j)=>{if(/\p{P}/u.test(ch))weight[j]=.64;});
        const prev=timeline[i-1];
        let link;
        if(prev && !score[i-1].breakAfter){
            const from=split(prev.text);
            for(let j=0;j<chars.length;j++){
                const ch=chars[j],a=from.lastIndexOf(ch);
                if(a<0||!/\p{Script=Han}|\p{Script=Katakana}/u.test(ch)||/[的是了]/u.test(ch))continue;
                const cost=j/chars.length+(from.length-1-a)/from.length;
                if(!link||cost<link.cost)link={a,b:j,cost};
            }
        }
        const vertical=['fold','sonnet','fume'].includes(engine)&&!/[a-zA-Z]/.test(row.text);
        const layout=(narrow,section)=>{
            const count=chars.length;
            let limit=Math.ceil(count/(narrow?6:10));
            if(vertical)limit=count<=4?1:count>14?3:2;
            else if(['cadenza','partita','tilt','dialogue','classic','tempera','gather'].includes(engine)&&count>=5)
                limit=Math.max(limit,count>=9&&engine==='partita'?3:2);
            if(section==='peak' && count>=5)limit=Math.max(limit,count>=10?3:2);
            if(section==='reprise' && count>=5)limit=Math.max(limit,Math.ceil(count/(narrow?5:7)),2);
            if(section==='bridge')limit=Math.ceil(count/(vertical?8:narrow?7:13));
            const lead=['cadenza','gather','tilt'].includes(engine);
            const paired=['lumiere','cappella','sea','matrix'].includes(engine);
            if(paired && count>=7 && section!=='bridge')limit=Math.max(2,limit);
            if(engine==='still' && !narrow && count<=8)limit=1;
            // Keep the lead word intact; distribute its two clauses independently.
            const groups=lead && hero && count>=6 && count<=15 && section!=='bridge'
                && Math.max(hero[0],count-hero[1])<=(narrow?6:9)
                ? [chars.slice(0,hero[0]),chars.slice(...hero),chars.slice(hero[1])]
                    .map(chunk=>({s:chunk.join('').trim()})).filter(r=>r.s)
                : typeset(row.text,Math.min(limit,4));
            let cursor=0;
            return groups.map(r=>{
                const units=split(r.s);
                while(cursor<chars.length&&!chars[cursor].trim())cursor++;
                const start=cursor;cursor+=units.length;
                const tracking=engine==='still'?1.14:engine==='stars'?1.19:
                    engine==='claddagh'?1.14:engine==='sonnet'?1.12:engine==='monet'?1.09:1;
                const widths=units.map((c,j)=>(weight[start+j]||1)*advanceWidth(c,weight[start+j])*tracking);
                return {units,start,widths,sum:widths.reduce((a,b)=>a+b,0)};
            });
        };
        const pages=narrow=>({normal:layout(narrow),reprise:layout(narrow,'reprise'),peak:layout(narrow,'peak'),bridge:layout(narrow,'bridge')});
        return {weight,link,vertical,wide:pages(false),phone:pages(true)};
    });

    // pv35. Separate type direction from the existing backdrop's score.
    // Compile once per decoded track. All lookups during playback are by absolute time.
    function directLyrics(){
        if(!score.length)return [];
        const beat=60/(profile?.bpm||100);
        const n=score.length;
        const end=i=>Math.min(score[i].time+score[i].span,timeline[i].cue?.end??Infinity);
        const keys=timeline.map(r=>r.text.toLowerCase().replace(/[\s\p{P}]/gu,''));
        const echoes=new Map();
        const energy=score.map((s,i)=>{
            if(!profile)return s.force;
            const start=Math.max(0,Math.floor(s.time*profile.fps));
            const stop=Math.min(profile.bass.length,Math.ceil(end(i)*profile.fps));
            let sum=0;
            for(let j=start;j<stop;j++)sum+=.42*profile.bass[j]+.38*profile.vocal[j]+.2*profile.treble[j];
            return sum/Math.max(1,stop-start);
        });
        const mean=(a,b)=>energy.slice(a,b).reduce((x,y)=>x+y,0)/Math.max(1,b-a);
        const levels=energy.slice().sort((a,b)=>a-b);
        const contrast=Math.max(.05,levels[Math.floor(n*.9)]-levels[Math.floor(n*.1)]);
        const roles=score.map(s=>s.explicit?s.role:'verse');
        const mark=(a,b,role)=>{
            for(let j=a;j<b && j<n;j++){
                if(j>a && score[j].time-end(j-1)>Math.max(4,beat*7))break;
                if(!score[j].explicit)roles[j]=role;
            }
        };
        for(let i=1;i<n;i++){
            if(keys[i-1].length+keys[i].length<6)continue;
            const pair=keys[i-1]+'|'+keys[i];
            if(!echoes.has(pair))echoes.set(pair,i-1);
            const prev=echoes.get(pair);
            if(i-1-prev<4)continue;
            for(const start of [prev,i-1]){
                if((start>=2 || mean(start,start+2)>levels[Math.floor(n*.6)]) && mean(start,start+2)>=levels[Math.floor(n*.2)])mark(start,start+4,'chorus');
            }
        }
        // Compare multi-line windows, not the loudest isolated syllable.
        function best(lo,hi,rank){
            let index=lo,value=-Infinity;
            for(let j=lo;j<hi;j++){
                const v=rank(j);
                if(v>value){value=v;index=j;}
            }
            return index;
        }
        if(n>=12 && !score.every(s=>s.explicit)){
            const peak=best(Math.floor(n*.67),n-2,j=>
                mean(j,j+3)/contrast+.62*j/n+(roles[j]==='chorus'?.31:0)
                -(score[j].breakAfter||score[j+1].breakAfter?.47:0));
            const chorus=best(Math.floor(n*.18),peak-4,j=>
                mean(j,j+3)/contrast+(roles[j]==='chorus'?.65:0)-.34*j/n
                -(score[j].breakAfter||score[j+1].breakAfter?.37:0));
            if(!roles.slice(0,peak-2).includes('chorus'))mark(chorus,chorus+4,'chorus');
            // A second sung section can have completely different words.
            const mid=Math.floor(n*.48);
            if(peak-mid>=8 && !roles.slice(mid,peak-3).includes('chorus')){
                const second=best(mid,peak-5,j=>mean(j,j+3)/contrast-(score[j].breakAfter?.4:0));
                if(mean(second,second+3)>levels[Math.floor(n*.55)])mark(second,second+3,'chorus');
            }
            const bridge=best(Math.max(2,Math.floor(peak*.59)),peak-1,j=>
                -mean(j,j+2)/contrast+(score[j-1].breakAfter?.34:0)
                -(roles[j]==='chorus'?.55:0)+.33*j/peak);
            mark(bridge,Math.min(peak,bridge+3),'bridge');
            mark(peak,peak+5,'peak');
        }
        let head=0,reprise=0;
        return score.map((s,i)=>{
            const role=roles[i];
            if(!i||role!==roles[i-1]||score[i-1].breakAfter||i-head>=4)head=i;
            if(role==='chorus'&&roles[i-1]!=='chorus')reprise++;
            const bar=i-head;
            const beatAt=strikeTime(s.time);
            const tail=Math.max(0,s.time+s.span-end(i));
            const quick=s.density*beat>3.2;
            const seam=Math.min(quick?.52:.95,beat*(role==='bridge'?1.42:role==='peak'?1.03:1.19),
                s.span*.42,(score[i-1]?.span??2)*.42);
            const at=timeline[i].cue?.position;
            const onset=lastOnset(s.time+.075);
            const accent=onset>=0 && Math.abs(profile.onsets[onset]-s.time)<.075
                ?clip(profile.weights[onset]):0;
            const attack=at?clip(at(s.time+.16,s.time+s.span).fill*split(timeline[i].text).length):0;
            return {role,bar,reprise,seam,tail,quick,accent,attack,start:s.time,
                cue:beatAt<=s.time+.12?beatAt:s.time,stop:Math.max(s.time+.1,end(i))};
        });
    }
    let sheet=directLyrics();

    const roundStage=['bloom','pendolo','stars'].includes(engine);
    const tunnelStage=['matrix','lumiere','diorama','claddagh'].includes(engine);
    const mirrorStage=['fold','tempera','sea','classic'].includes(engine);
    const projected=roundStage||tunnelStage||mirrorStage;
    let glyphCanvas,depthCanvas;
    function typeLayers(){
        if(!composite)return {ink:ctx};
        glyphCanvas??=document.createElement('canvas');
        depthCanvas??=document.createElement('canvas');
        function surface(c,w,h){
            if(c.width!==w||c.height!==h){c.width=w;c.height=h;}
            const g=c.getContext('2d');
            g.resetTransform();g.clearRect(0,0,w,h);
            g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
            return g;
        }
        const ink=surface(glyphCanvas,canvas.width,canvas.height);
        const depth=surface(depthCanvas,Math.ceil(canvas.width/2),Math.ceil(canvas.height/2));
        ink.setTransform(ctx.getTransform());
        composite.type=glyphCanvas;composite.zMap=depthCanvas;
        return {ink,depth};
    }
    // Reveal only ink. Coordinates are local to a 100-unit em square.
    function reveal(g,q,side){
        const edge=132*q-66;
        g.beginPath();
        switch(engine){
        case 'bloom':case 'pendolo':case 'stars':
            g.arc(engine==='stars'?-28:0,engine==='bloom'?38:engine==='pendolo'?-35:0,114*q,0,tau);
            break;
        case 'monet':case 'sea':case 'cappella':
            g.moveTo(-71,74);g.lineTo(-71,-edge);
            g.bezierCurveTo(-16,-edge+side*25,20,-edge-side*25,71,-edge);
            g.lineTo(71,74);break;
        case 'still':
            g.arc(0,0,82*q,0,tau);break;
        case 'dialogue':
            g.rect(side>0?-69:69-138*q,-70,138*q,140);break;
        case 'fold':case 'cadenza':
            g.rect(-66*q,-70,132*q,140);break;
        case 'sonnet':case 'fume':
            g.rect(-70,-69,140,138*q);break;
        case 'classic':case 'partita':case 'tilt':case 'claddagh':
            g.moveTo(-74,-74);g.lineTo(176*q-69,-74);
            g.lineTo(176*q-106,74);g.lineTo(-74,74);break;
        case 'tempera':case 'lumiere':
            g.rect(side>0?-69:69-138*q,-70,138*q,140);break;
        default:g.rect(-69,-70,138*q,140);
        }
        g.clip();
    }
    // Cache the stationary outlines only. The reveal, ink and depth remain time dependent.
    const tiles=new Map();
    function outline(font,ch,small){
        const id=font+ch+Number(small);
        if(tiles.has(id))return tiles.get(id);
        if(tiles.size>=128)tiles.delete(tiles.keys().next().value);
        const tile=document.createElement('canvas');
        tile.width=tile.height=192;
        const pen=tile.getContext('2d');
        pen.setTransform(1.5,0,0,1.5,96,96);
        pen.textAlign='center';pen.textBaseline='middle';pen.lineJoin='round';
        pen.font=font;
        const dark=faces[engine]||engine==='sonnet';
        pen.lineWidth=(dark?2.3:3.2)+(small?1.45:.72);
        pen.strokeStyle=dark?'rgba(255,253,240,.72)':'rgba(11,19,28,.76)';
        pen.strokeText(ch,0,0,100);
        if(small||printing[0]==='brush'||printing[0]==='book'){
            pen.strokeStyle=base;pen.lineWidth=small?1.45:.92;pen.strokeText(ch,0,0,100);
        }
        pen.fillStyle=base;pen.fillText(ch,0,0,100);
        tiles.set(id,tile);
        return tile;
    }
    function drawLetter(g,ch,opacity,lit,phase,side,emphasis){
        const tile=composite?outline(g.font,ch,!emphasis):null;
        g.fillStyle=base;
        const trace=engine==='stars'||engine==='pendolo'||engine==='lumiere'||engine==='still';
        const write=(x,y)=>{
            if(tile)g.drawImage(tile,x-64,y-64,128,128);
            else g.fillText(ch,x,y,100);
            if(lit){
                g.save();
                g.fillStyle=accent;
                g.shadowColor=accent+'99';
                g.shadowBlur=Math.min(14,Math.abs(g.getTransform().d)*12);
                g.fillText(ch,x,y,100);g.restore();
            }
        };
        if(trace && phase<1){
            g.save();g.globalAlpha=opacity*(1-phase)*.84;
            g.strokeStyle=lit?accent:base;g.lineWidth=1.7;
            g.setLineDash([12+250*phase,270*(1-phase)+1]);g.strokeText(ch,0,0,100);g.restore();
        }
        if(phase<1){
            g.save();g.globalAlpha=opacity*(trace?.28:.46)*(1-phase);
            g.fillText(ch,0,0,100);g.restore();
            reveal(g,phase,side);
        }
        write(0,0);
    }


    // pv38. Ink travels through a stationary aperture in the coordinates of the
    // text plane. Both halves of a cut use the same clock, including after seeks.
    function aperture(letters,q,reverse,outgoing){
        let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
        for(const {point,em} of letters){
            left=Math.min(left,point.x-.78*em);right=Math.max(right,point.x+.78*em);
            top=Math.min(top,point.y-.78*em);bottom=Math.max(bottom,point.y+.78*em);
        }
        const w=right-left,h=bottom-top;
        const path=new Path2D();
        if(outgoing)path.rect(left-5,top-5,w+10,h+10);
        const X=x=>left+w*(reverse?1-x:x), Y=y=>top+h*y;
        const box=(x,y,dx,dy)=>path.rect(X(x),Y(y),dx*w*(reverse?-1:1),dy*h);
        function sweep(horizontal,f){
            path.moveTo(X(0),Y(0));
            for(let i=0;i<=36;i++){
                const p=i/36,edge=clip(f(p));
                path.lineTo(X(horizontal?edge:p),Y(horizontal?p:edge));
            }
            path.lineTo(X(horizontal?0:1),Y(horizontal?1:0));path.closePath();
        }
        function iris(x,y,rx,ry){
            path.moveTo(X(x)+rx*w,Y(y));
            path.ellipse(X(x),Y(y),rx*w,ry*h,0,0,tau);path.closePath();
        }
        const arc=4*q*(1-q);
        switch(engine){
        case 'matrix':sweep(true,y=>q+arc*.32*Math.abs(y-.5));break;
        case 'bloom':iris(.12,.94,1.32*q,1.3*q);break;
        case 'sonnet':sweep(true,y=>q+.038*arc*sin(y*8));break;
        case 'tempera':
            box(0,0,q*.5,1);box(1-q*.5,0,q*.5,1);break;
        case 'lumiere':
            for(let i=0;i<3;i++)box(i/3,0,clip(q*1.5-i*.25)/3,1);
            break;
        case 'classic':sweep(true,y=>q+arc*(.22-.44*y));break;
        case 'cadenza':iris(.5,.5,.78*q,.83*q);break;
        case 'partita':sweep(false,x=>q+arc*(.4*Math.abs(x-.5)-.19));break;
        case 'fume':
            for(let i=0;i<3;i++)box(i/3,0,1/3,clip(q*1.7-.35*i));
            break;
        case 'tilt':sweep(false,x=>q+arc*.65*(.5-x));break;
        case 'claddagh':sweep(true,y=>q+arc*(.2-.42*y*y));break;
        case 'monet':sweep(false,x=>q+.13*arc*sin(9*x-PI*q));break;
        case 'pendolo':iris(.5,.04,.77*q,1.32*q);break;
        case 'cappella':box(0,.5-q*.5,1,q);break;
        case 'diorama':
            path.moveTo(X(.5),Y(.5));
            for(let j=0;j<=48;j++){
                const a=tau*q*j/48-PI/2;
                path.lineTo(X(.5+cos(a)),Y(.5+sin(a)));
            }
            path.closePath();break;
        case 'still':sweep(true,y=>q+arc*.14*cos(PI*y));break;
        case 'stars':sweep(true,y=>q+arc*.18*sin(PI*(y-.3)));break;
        case 'fold':box(.5-q*.5,0,q,1);break;
        case 'sea':sweep(false,x=>q+arc*(.07*sin(14*x)+.04*cos(25*x)));break;
        case 'dialogue':box(0,1-q,.5,q);box(.5,0,.5,q);break;
        case 'gather':
            path.moveTo(X(.5),Y(.5-q));path.lineTo(X(.5+q),Y(.5));
            path.lineTo(X(.5),Y(.5+q));path.lineTo(X(.5-q),Y(.5));path.closePath();break;
        }
        return path;
    }


    // pv41. Each route returns lateral travel and optical depth in stage units.
    // p = signed reading position, l = lane, t = travel, h = incoming/outgoing.
    const typeRoutes={
        matrix:[ // platform: rails, switch, passing train, vanishing point
            (p,l,t,h)=>[h*(1.4+l),p*h+.6],
            (p,l,t,h)=>[l*(1+t)+p*.4,1.4-l*h],
            (p,l,t,h)=>[h*(1.7-p*p),l*.4-h*.46],
            (p,l,t,h)=>[-1.2*p+.3*h,1.7-p*h]],
        bloom:[ // crescent
            (p,l,t,h)=>[sin(1.5*p+t*h),1-cos(1.5*p+t*h)],
            (p,l,t,h)=>[h*cos(p*1.3),.6+p*p],
            (p,l,t,h)=>[-p*cos(t)+l*.36,h*sin(p*2)],
            (p,l,t,h)=>[sin(2*l+h*t),1.1-cos(p+l)]],
        sonnet:[ // ink scroll
            (p,l,t,h)=>[-1.2*h+.45*l,.4+p*.5],
            (p,l,t,h)=>[l*(1.4-t),.8-l*h],
            (p,l,t,h)=>[-l+.4*sin(2*p),1.4-p*p],
            (p,l,t,h)=>[h*cos(l+p*.5),.6+.7*sin(p*2+t)]],
        tempera:[
            (p,l,t,h)=>[l*(1.3+t*.4),.7+p*l],
            (p,l,t,h)=>[h*(1-p*p)-l,.5+p*h],
            (p,l,t,h)=>[-p*(1+t),1.2-Math.abs(p)],
            (p,l,t,h)=>[l*cos(t*2)+h*.6,l*h+.8]],
        lumiere:[
            (p,l,t,h)=>[h*.5-p,1.8+p*l],
            (p,l,t,h)=>[1.3*l,h*(.5+p*.55)],
            (p,l,t,h)=>[h*cos(2*p),1.3+sin(2*p)],
            (p,l,t,h)=>[p*(1.6-t),1.7-Math.abs(l)]],
        classic:[
            (p,l,t,h)=>[h*(1.15-l*.65),.54+p*.3],
            (p,l,t,h)=>[l-p*.68,.9+sin(p*2-t)*.4],
            (p,l,t,h)=>[h*.75+sin(p+t)*.45,1.15+l*.52],
            (p,l,t,h)=>[-h*l*1.34,.75+cos(2*p)]],
        cadenza:[
            (p,l,t,h)=>[p*(1.6-t*.5),.3+1.3*p*p],
            (p,l,t,h)=>[-p*.84,1.9*(1-p*p)],
            (p,l,t,h)=>[h*(1.2-p*p),.9*l*l],
            (p,l,t,h)=>[l*1.28,.75-h*cos(p*1.5)]],
        partita:[
            (p,l,t,h)=>[h*(1.1+.6*p),.5+l*h],
            (p,l,t,h)=>[sin(2*p-t*h),1+p*.75],
            (p,l,t,h)=>[l+p*t,1.2-h*l*.6],
            (p,l,t,h)=>[1.4*h*cos(p+l),.6+p*p]],
        fume:[
            (p,l,t,h)=>[-l*1.5,1.3+l*h],
            (p,l,t,h)=>[h*(1.2+p*.45),.55-l*p],
            (p,l,t,h)=>[l+sin(p*2)*.45,1.5-l*l],
            (p,l,t,h)=>[-h*cos(l*2),.9+sin(p+l)]],
        tilt:[
            (p,l,t,h)=>[h+p*1.1,.66+h*p],
            (p,l,t,h)=>[l*1.5-p*.5,.8+p*l],
            (p,l,t,h)=>[p*cos(t*2)+h,.6-sin(2*p)*h],
            (p,l,t,h)=>[-1.4*p,.5+1.3*Math.abs(l)]],
        claddagh:[
            (p,l,t,h)=>[1.45*h+.45*l,1.4-.6*p],
            (p,l,t,h)=>[sin(p+t)*h,.72+cos(l+p)],
            (p,l,t,h)=>[p*1.42,.3+1.5*p*p],
            (p,l,t,h)=>[-p*.75+h,1.35+l*h*.65]],
        monet:[
            (p,l,t,h)=>[sin(p*2+t*h)*.86,.9+cos(2*p)],
            (p,l,t,h)=>[h+.32*sin(3*l+p),.5+l*.4],
            (p,l,t,h)=>[l*.7-p*.8,1.3+.5*sin(p+l)],
            (p,l,t,h)=>[cos(p*2-t)*h,.8-p*l*.7]],
        pendolo:[
            (p,l,t,h)=>[sin(p*1.8+h*t)*1.2,1.2-cos(p*1.8)],
            (p,l,t,h)=>[h*(1.3-l*l),.4+l*l],
            (p,l,t,h)=>[-sin(2*p)*1.24,.9+h*cos(2*p)],
            (p,l,t,h)=>[cos(p+l)*h,1.2+sin(l+t)]],
        cappella:[
            (p,l,t,h)=>[l*1.35+.22*h,1.15-.8*p*l],
            (p,l,t,h)=>[-h*sin(2*p+l),.8+.6*l],
            (p,l,t,h)=>[p*(1.4-t)+l*.56,.6+cos(p)],
            (p,l,t,h)=>[h*(1.5-p*p*.6),.85+h*l]],
        diorama:[
            (p,l,t,h)=>[sin(2*p+h*t),1.65+.55*cos(2*p)],
            (p,l,t,h)=>[-p*1.52,1.8-.4*l*l],
            (p,l,t,h)=>[cos(l*2+t)*h,1.55-p*h],
            (p,l,t,h)=>[p*1.3-l*.36,h*.65+1-p*p*.45]],
        still:[
            (p,l,t,h)=>[h*.72,.6+.6*p],
            (p,l,t,h)=>[-p*.65,1.55-l*.4],
            (p,l,t,h)=>[l*.74,.4+p*p*.68],
            (p,l,t,h)=>[p*.56+h*.45,1.4-p*h*.5]],
        stars:[
            (p,l,t,h)=>[sin(2*p+l+t*h)*1.45,1-cos(p*2+l)],
            (p,l,t,h)=>[h*cos(p*2+t),.72+sin(2*p+h*t)],
            (p,l,t,h)=>[p*1.62,.6+l*h-p*p*.4],
            (p,l,t,h)=>[l+sin(p*2),1.3+.7*cos(l*2)]],
        fold:[
            (p,l,t,h)=>[l*(1.7-t*.5),.4+Math.abs(l)],
            (p,l,t,h)=>[-l*1.18,.85+l*h*.7],
            (p,l,t,h)=>[h*(1-l*l)+l*.6,.65+p*l],
            (p,l,t,h)=>[l*cos(t*2)-p*.45,1.5-.6*p*h]],
        sea:[
            (p,l,t,h)=>[l*sin(2*p+h*t),1.2-l*h*.7],
            (p,l,t,h)=>[h*(1+.35*cos(p*3)),.5+sin(p+t)*.6],
            (p,l,t,h)=>[p+l*.85,1.15-.7*cos(p+l)],
            (p,l,t,h)=>[-h*l*1.45,.68+.42*sin(p*3+t)]],
        dialogue:[
            (p,l,t,h)=>[1.6*l*h,.7-p*l],
            (p,l,t,h)=>[-l*.86+p*.42,1.25+h*l*.8],
            (p,l,t,h)=>[h*(1.3+l*.7),.7+p*h*.6],
            (p,l,t,h)=>[l*(1.55-p*p),1.2-p*l*.8]],
        gather:[
            (p,l,t,h)=>[-p*1.22-l*.4,.6+p*p],
            (p,l,t,h)=>[p*1.35,.45+cos(p*2)],
            (p,l,t,h)=>[-sin(p+l)*1.24,1.4+.52*l*h],
            (p,l,t,h)=>[h*cos(p*1.5)+l*.68,1.2-.88*p*p]]
    }[engine];


    function spatialVerse(cam,time,index,u,narrow,word,zoom){
        const width=u*(narrow?1.36:engine==='dialogue'?1.04:1.21);
        const book=engine==='sonnet'||engine==='fume';
        const along=book;
        const seam=k=>{
            if(k<1||k>=score.length||score[k-1].breakAfter)return 0;
            const slow=engine==='still'||engine==='sonnet'||engine==='bloom';
            const d=Math.min(slow?.68:.5,sheet[k].seam);
            // Shape the approach around the nearest attack without shifting the lyric clock.
            const cue=sheet[k].accent;
            const turn=cue*Math.min(.12,d*.22);
            const q=clip(.5+.5*(time-score[k].time)/Math.max(.04,d));
            return smooth(q+turn*q*(1-q)*(q-.5)*4);
        };
        const drift=seam(index+1)-(index>0&&!score[index-1].breakAfter?1-seam(index):0);
        const scroll=index+drift;
        const next=drift>0?index+1:index;
        const cutId=score[next]?.cut;
        const axis=(book?-1:1)*(score[next]?.direction||1);
        const strength=Math.min(1,(sheet[next]?.seam||0)/.4)*(narrow?.62:1);
        const travelX=u*(book?.105:mirrorStage?.16:.19);
        const travelZ=tunnelStage?275:roundStage?235:book?125:185;
        const planeGap=engine==='diorama'?140:engine==='matrix'?112:95;
        const layers=[];
        const start=Math.max(0,index-1),end=Math.min(index+1,score.length-1);
        for(let k=start;k<=end;k++){
            const delta=k-scroll,active=k===index;
            const offset=.065*delta;
            if(!active && (k<index?score[k].breakAfter:score.slice(index,k).some(s=>s.breakAfter)))continue;
            const gap=Math.abs(delta);
            if(gap>=1)continue;

            const text=timeline[k].text,n=split(text).length;
            const plan=lettering[k],vertical=plan.vertical;
            const pages=narrow?plan.phone:plan.wide;
            const reprise=sheet[k].role==='chorus' && sheet[k].reprise%2===0;
            const rows=reprise?pages.reprise:pages[sheet[k].role]||pages.normal;
            const cut=sheet[k];
            const peak=cut.role==='peak',chorus=cut.role==='chorus',bridge=cut.role==='bridge';
            const direction=(cut.reprise+Math.floor(cut.bar/2))%2?-1:1;
            const progress=smooth((time-cut.cue)/Math.max(1.5,cut.stop-cut.cue));
            const advance=progress-.5;
            const power=(peak?1:chorus?.72:bridge?.11:.28)*(cut.quick?.67:1);
            const size=peak?1.055:reprise?.96:chorus?1:bridge?.8:.91;
            const scaleX=size*(narrow?.94:1);
            const scaleY=size*(rows.length>=3?.89:1);
            const originX=u*direction*(peak?0:chorus?.042:bridge?.18:.103)*(narrow?.66:1);
            const originY=peak?-13:reprise?39:chorus?-34:bridge?68:27*direction;


            const z0=tunnelStage?planeGap*offset:(Math.hypot(offset,.09)-.09)*158;
            const sign=k%2?1:-1;
            const entry=smooth(Math.abs(offset));
            const flying=offset<0;
            const lead=engine==='matrix'?-.27:engine==='lumiere'?.41:engine==='claddagh'?-.34:.09;
            const center=along?offset*u*(engine==='fume'?-.88:-1.14):tunnelStage?u*(lead*offset*.6+(flying?sign*.36*offset*offset:0)):0;
            const pitch=Math.min(engine==='dialogue'?184:engine==='still'?124:158,404/rows.length);
            const latinBook=book && !vertical;
            for(const [j,r] of rows.entries()){
                const {units:chars,widths:weights,sum}=r;
                const key=weights.some(w=>w>1);
                const headline=engine==='cadenza'||engine==='gather'||engine==='tilt';
                const maxEm=headline?(key?.86:.61):engine==='cappella'?(j?.54:.81):
                    engine==='dialogue'?(j?.62:.78):key?.81:.66;
                const step=vertical?Math.min(475/sum,u*.26,126*zoom)
                    :Math.min(width/sum,pitch*maxEm,(n<=6?170:127)*zoom);
                const radius=Math.max(145,step*sum*(engine==='pendolo'?.53:.61));
                const lineY=(j-(rows.length-1)*.5)*pitch;
                const margin=Math.max(0,width-step*sum)*.5;
                const align=engine==='matrix'?-1:engine==='classic'||engine==='tilt'?(j%2?1:-1):
                    engine==='still'?-.72:engine==='dialogue'?sign*(j%2?-1:1):0;
                let cursor=-sum*.5;
                for(const [h,ch] of chars.entries()){
                    const a=r.start+h;
                    let x=(cursor+weights[h]/2)*step,y=lineY,z=z0,face=1;
                    cursor+=weights[h];
                    if(!ch.trim())continue;
                    if(!vertical)x+=align*margin*(narrow?.36:.68);
                    const b=x/radius;
                    const slope=.5*(1+cos(Math.PI*b));
                    const side=j%2?-1:1;
                    switch(engine){
                    case 'sonnet':
                    case 'fume':
                        if(vertical){
                            const lane=Math.min(narrow?u*.42:232,engine==='fume'?145:210);
                            x=-lineY*lane/pitch+(engine==='sonnet'?.15:-.06)*u;
                            y=(cursor-weights[h]/2)*step+(engine==='sonnet'?side*48:sum*step*.5-202);
                            z+=engine==='fume'?lineY*.56:x*.19;
                        }else y+=side*28;
                        break;
                    case 'cadenza':
                        x+=key?0:u*.24*side;y+=side*8;
                        z+=Math.abs(x)*.17+90*entry;
                        break;
                    case 'partita':
                        x+=lineY*(narrow?.38:1.25);y-=x*.17+44*slope;z+=x*.25;
                        break;
                    case 'tilt':
                        x-=lineY*(narrow?.36:.74);y-=x*.21;z-=lineY*.39;
                        break;
                    case 'monet':
                        y+=17*sin(x*.005)+side*11;
                        z+=46*cos(x*.005+time*.91);
                        break;
                    case 'cappella':
                        y+=side*21+22*cos(b);z+=lineY*.43;
                        break;
                    case 'still':
                        x=x*.83-.12*u;y=y*.81-45;z+=180;
                        break;
                    case 'dialogue':
                        x=x*.83+side*sign*u*.19;y-=side*13;z+=side*sign*68;
                        break;
                    case 'gather':
                        x*=1+.27*entry;y-=side*entry*(24+Math.abs(x)*.09);
                        z+=entry*88*(a%3);break;

                    case 'matrix': // Trackside vanishing point, level baselines.
                        x+=u*.054*(1-entry);
                        z+=x*.19+Math.abs(lineY)*.34;
                        y+=lineY*.11;
                        break;
                    case 'bloom': { // Suspended crescent, read along its inner rim.
                        const angle=.91*b+.12*sin(time*.32);
                        x=radius*sin(angle);y+=151*(cos(angle)-.83)-46;
                        z+=radius*(1-cos(angle))*.75;face=cos(angle*.74);
                        break;}
                    case 'pendolo': { // Concentric vaults around a common keystone.
                        const angle=b*.92+.16*sin(time*.41);
                        const lat=lineY/(radius+320);
                        x=radius*sin(angle)*cos(lat);
                        y=(radius+320)*sin(lat)+115*(.77-cos(angle));
                        z+=radius*(1-cos(angle)*cos(lat));
                        face=cos(angle)*cos(lat);
                        break;}
                    case 'stars': { // Inclined orbit with a descending far side.
                        const angle=b+.16*sin(time*.3);
                        x=radius*sin(angle);y+=-x*.25+cos(1.7*angle)*68-34;
                        z+=radius*(1-cos(angle))*.93;face=cos(angle);
                        break;}
                    case 'tempera': // Two leaves, opening from the spine.
                        x*=.9;x+=side*u*.115;
                        z+=Math.abs(x)*(.23+.31*entry);
                        y+=side*14+side*x*.055;
                        break;
                    case 'fold': { // Vertical bamboo columns, right to left.
                        if(vertical){
                            const lane=Math.min(u*.48,198);
                            const turn=.24+.52*entry+.14*sin(time*.42);
                            x=-lineY*lane/pitch*cos(turn);
                            y=(cursor-weights[h]/2)*step+side*34;
                            z+=Math.abs(lineY)*sin(turn);face=cos(turn);
                        }else{y+=side*27;z+=Math.abs(x)*.46;}
                        break;}
                    case 'sea':
                        y+=-87+17*sin(2.7*b+j*.47);
                        z+=54*cos(2*b-time*.6)+lineY*.28;
                        break;
                    case 'classic':
                        x+=side*u*(narrow?.055:.14);
                        y+=x*.052+side*17;z+=x*.13;
                        break;
                    case 'lumiere':
                        x+=side*u*.118;y+=side*x*.072;
                        z+=side*x*.32+Math.abs(lineY)*.31;
                        break;
                    case 'claddagh':
                        y+=-x*.18-55*slope+22*sin(time*.53);
                        z+=x*.18+62*(1-slope);
                        break;
                    case 'diorama':{
                        const turn=.11*sin(time*.43);
                        const dx=x*cos(turn)-lineY*sin(turn);
                        y=x*sin(turn)+lineY*cos(turn);x=dx;
                        z+=75*(1-slope);
                        break;}
                    }

                    // The text plane has its own lens. Its trajectory never changes the photo camera.
                    const d=advance*power, fan=side*power, rank=(a+.5)/n-.5;
                    switch(engine){
                    case 'matrix': z+=165*(rank-d);x+=u*.12*d;break;
                    case 'bloom': y-=power*72*(1-4*rank*rank);z+=124*rank*d;break;
                    case 'sonnet': x+=u*.125*d;y+=side*(1-progress)*42*power;break;
                    case 'tempera': x+=fan*u*(.09-.07*progress);z-=95*d*side;break;
                    case 'lumiere': z+=side*123*power;x+=side*u*.083*d;break;
                    case 'classic': x+=fan*u*(.092-.065*progress);y-=x*.12*power;break;
                    case 'cadenza': z-=key?115*d:0;y+=key?-21*d:-16*fan;break;
                    case 'partita': y+=63*power*(Math.abs(rank)*2-progress);x+=u*.06*d;break;
                    case 'fume': z+=side*115*d;y-=12*d;break;
                    case 'tilt': y-=x*.115*power;x+=fan*u*.083;break;
                    case 'claddagh': y-=18*d;z+=125*rank*power;break;
                    case 'monet': y+=power*17*sin(PI*rank*2);break;
                    case 'pendolo': y+=power*(118*rank*rank-36);z+=110*side*d;break;
                    case 'cappella': y-=side*power*(35-18*progress);x+=side*u*.073*d;break;
                    case 'diorama': z+=power*147*(rank-d);y+=x*.14*d;break;
                    case 'still': y+=28*advance;z-=58*d;break;
                    case 'stars': y-=x*.125*power;z+=160*d*rank;break;
                    case 'fold': x+=fan*u*.088*(1-progress);y+=side*12*d;break;
                    case 'sea': y+=power*(-12*side-10*d);z+=x*.12*d;break;
                    case 'dialogue': x+=side*direction*u*.09*(1-progress);z+=side*direction*90*d;break;
                    case 'gather': x+=u*.22*power*rank*(1-progress);y-=fan*25*(1-progress);break;
                    }
                    if(reprise){x+=side*u*.055;y-=x*.063*direction;}
                    x=x*scaleX+originX;
                    y=y*scaleY+originY;

                    // Move the whole phrase or its lanes. No per-beat displacement.
                    const travel=vertical?0:u*.028*power*sin(tau*progress);
                    const baseline=cutId && gap?cam.project(center+x+travel,y,z):null;
                    let cueShift=0;
                    if(baseline){
                        const p=2*rank;
                        const lane=rows.length>1?2*j/(rows.length-1)-1:p;
                        const hand=Math.sign(delta);
                        const route=typeRoutes[(cutId-1)%4];
                        const mode=Math.floor((cutId-1)/4);
                        const {accent,attack,role}=sheet[next];
                        const order=mode===0?p:mode===1?lane*axis:plan.weight[a]>1?-.84:.48;
                        cueShift=hand*order*(.145-.054*attack);
                        const t=smooth((gap-.2-cueShift)/(.6-.065*accent));
                        const reach=t*strength*(role==='bridge'?.54:role==='peak'?.98:.8);
                        const [dx,dz]=route(p,lane,t,hand*axis);
                        const swing=sin(PI*t)*strength;
                        if(mode===0){
                            x+=dx*travelX*reach;
                            z+=dz*travelZ*reach;
                        }else if(mode===1){
                            // Counter-rotate lanes about an off-centre hinge.
                            const angle=reach*(.56*dx+.31*lane);
                            const hinge=u*.32*lane;
                            z+=dz*travelZ*reach*.7+(x-hinge)*sin(angle)*.42;
                            x=hinge+(x-hinge)*cos(angle)+travelX*dx*swing*.56;
                            face*=cos(angle);
                        }else{
                            // Hold the stressed word while the surrounding text passes behind it.
                            const key=plan.weight[a]>1;
                            const pull=reach*(key?.32:1);
                            z+=travelZ*pull*(.85+dz*.72);
                            x+=pull*(travelX*dx*.86-.27*x)+travelX*swing*p*.4;
                        }
                    }
                    const point=cam.project(center+x+travel,y,z);
                    // Keep the original reading baseline during a perspective hand-off.
                    if(baseline)point.y=baseline.y;
                    point.k*=Math.min(scaleX,scaleY);
                    if(latinBook){point.k*=1.24;point.x*=1.18;}
                    if(point.depth<135)continue;
                    const defocus=Math.abs(point.depth-cam.distance)/cam.distance;
                    let alpha=(.22+.78*smooth((face+.12)/.75))/(1+defocus*.94);
                    if(roundStage || engine==='fume')alpha=mix(alpha,Math.max(alpha,.89),1-smooth(gap*2));
                    const factor=plan.weight[a]||1;

                    const glyphSize=step*(engine==='still'?.68:.82)*factor*Math.min(1.55,point.k);
                    // Keep the last word through a breath, then fade into the next plane.
                    if(cut.tail>.38 && time>cut.stop)alpha*=1-.22*smooth((time-cut.stop)/.43);
                    // Fade the outgoing plane before the projected glyph crosses the aperture.
                    // Compress only the outer margin, independently of the active syllable.
                    if(narrow){
                        const fit=(v,edge)=>{
                            const room=Math.max(1,edge-.82*glyphSize);
                            if(Math.abs(v)<=room*.9)return v;
                            return Math.sign(v)*room*(.9+.1*Math.tanh(10*(Math.abs(v)/room-.9)));
                        };
                        point.x=fit(point.x,u*.96);
                        point.y=fit(point.y,345);
                    }
                    const edgeX=(u*.96-Math.abs(point.x))/glyphSize;
                    const edgeY=((narrow?345:393)-Math.abs(point.y))/glyphSize;
                    alpha*=smooth((Math.min(edgeX,edgeY)-.38)/.54);
                    if(alpha<.025)continue;
                    const guard=1-smooth((gap-.34)/.45);
                    const phase=k===0||score[k-1].breakAfter
                        ?smooth((time-cut.start+.18-.065*a/n)/.31):1;
                    // pv38sync: only the live LRC interval owns the glow, never the beat grid.
                    const lit=active && (!word || (a>=word.from && a<word.to));
                    if(!lit)alpha*=.82;
                    if(cutId){
                        const veil=smooth((gap-.34-cueShift)/.32);
                        alpha*=lit && word?1:1-veil;
                        if(!alpha)continue;
                    }
                    layers.push({k,factor,ch,point,em:glyphSize,alpha,ink:alpha,face,phase,side,guard,a,lit,
                        shared:lit && !!word});
                }
            }
        }
        // Resolve collisions in screen space without moving a sung glyph.
        if(cutId && drift){
            for(const l of layers){
                if(l.lit)continue;
                let cover=0;
                for(const r of layers){
                    if(l.k===r.k)continue;
                    const distance=Math.hypot(l.point.x-r.point.x,l.point.y-r.point.y);
                    const overlap=1-smooth((distance/(l.em+r.em)-.24)/.31);
                    cover=Math.max(cover,overlap*(r.lit?1:smooth(r.ink/.67)*smooth(.5+(r.ink-l.ink)*2)));
                }
                l.alpha*=1-cover;
            }
        }
        // Keep one physical glyph through the hand-off; either end can be occluded.
        const link=lettering[next]?.link;
        if(!cutId && link && drift && Math.abs(drift)>.08){
            const l=layers.find(g=>g.k===next-1 && g.a===link.a);
            const r=layers.find(g=>g.k===next && g.a===link.b);
            if(l && r && !l.lit && !r.lit && l.ch===r.ch && Math.abs(l.point.y-r.point.y)<6 && Math.abs(l.point.x-r.point.x)<48){
                const q=smooth((scroll-next+.76)/.52);
                const join=smooth((Math.min(l.alpha,r.alpha)-.025)/.13);
                if(join>0){
                    const source=q<.5?l:r,other=q<.5?r:l;
                    for(const key of ['x','y','depth'])source.point[key]=mix(source.point[key],mix(l.point[key],r.point[key],q),join);
                    for(const key of ['em','face','guard','phase'])source[key]=mix(source[key],mix(l[key],r[key],q),join);
                    source.alpha=mix(source.alpha,Math.min(1,l.alpha+r.alpha),join);
                    source.guard=mix(source.guard,1,join);source.phase=mix(source.phase,1,join);other.alpha*=1-join;
                    source.shared=join>.98;
                }
            }
        }
        layers.sort((a,b)=>b.point.depth-a.point.depth);
        const {ink:g,depth}=typeLayers();
        const [,,,widthRatio,threshold]=printing;
        const crossing=!cutId && drift!==0 && layers.some(l=>l.k===next-1) && layers.some(l=>l.k===next);
        const reverse=engine==='sonnet'||engine==='fume'||engine==='sea'||
            (['classic','dialogue','lumiere','stars'].includes(engine)&&next%2===0);
        const shared=crossing && layers.some(l=>l.shared);
        for(const plane of crossing?(shared?[next-1,next,null]:[next-1,next]):[index]){
            const masked=crossing && plane!==null;
            const batch=crossing?layers.filter(l=>masked?!l.shared && l.k===plane:l.shared):layers;
            if(!batch.length)continue;
            if(masked){
                const progress=clip(scroll-next+1);
                const lead=engine==='dialogue'?.19:.035;
                const path=aperture(batch,progress+4*progress*(1-progress)*(plane<next?-lead:lead),reverse,plane<next);
                g.save();g.clip(path,'evenodd');
                if(depth){
                    depth.save();
                    const m=g.getTransform();
                    depth.setTransform(m.a*.5,m.b*.5,m.c*.5,m.d*.5,m.e*.5,m.f*.5);
                    depth.clip(path,'evenodd');
                }
            }
            for(const {ch,factor,point,em:size,alpha,face,phase,side,guard,lit} of batch){
                if(!alpha)continue;
                const major=factor>1;
                g.save();g.translate(point.x,point.y);
                g.rotate(cam.roll+(engine==='stars'?-.16:engine==='classic'?.018:0));
                g.scale(Math.max(.39,Math.abs(face))*widthRatio*size/100,size/100);
                g.globalAlpha=clip(alpha);
                g.font=glyphFont(factor);
                if(depth){
                    // Red is the per-glyph depth, green protects the currently sung plane.
                    const z=clip(threshold+.32*(cam.distance-point.depth)/cam.distance+.11*guard);
                    const m=g.getTransform();
                    depth.setTransform(m.a*.5,m.b*.5,m.c*.5,m.d*.5,m.e*.5,m.f*.5);
                    depth.font=g.font;
                    depth.fillStyle='rgb('+Math.round(255*z)+','+Math.round(255*guard)+',0)';
                    depth.fillText(ch,0,0,100);
                }
                drawLetter(g,ch,clip(alpha),lit,lit && word?1:phase,side,major);
                g.restore();
            }
            if(masked){g.restore();depth?.restore();}
        }
    }

    let drive=0;
    function phrasing(i,elapsed,span,u,mobile){
        const motif=motifs[i];
        const speed=motif==='rest'?0:motif==='rush'?1:drive;
        const settle=Math.min(span*.43,.67-.49*speed);
        const envelope=smooth(elapsed/settle)*smooth((span-elapsed)/settle);
        const lift=motif==='sky'?-82:motif==='water'?52:motif==='rest'?38:0;
        const push=motif==='rush'?.16:.046;
        const drift=(elapsed/span-.5)*push*(mobile?.44:1);
        ctx.translate(u*drift*envelope,lift*envelope);
        return envelope;
    }
    const routes=[
        [-.15,-63,-.041,.042], [.135,56,.035,-.068], [0,-38,0,.136],
        [-.11,79,.061,-.03], [.105,-68,-.038,.098], [0,28,0,-.102]
    ];
    // A spline through the line centres: position and velocity agree at every knot.
    function lensAt(t){
        if(!score.length)return null;
        let lo=0,hi=score.length;
        while(lo<hi){
            const k=(lo+hi)>>1;
            if(score[k].time+score[k].span*.43<t)lo=k+1;else hi=k;
        }
        const anchor=i=>score[Math.max(0,Math.min(score.length-1,i))];
        const a=anchor(lo-1),b=anchor(lo),l=anchor(lo-2),r=anchor(lo+1);
        const knot=s=>s.time+s.span*.43;
        const span=knot(b)-knot(a);
        const f=span>0?clip((t-knot(a))/span):0;
        function dimension(k){
            const value=s=>routes[s.lens][k]*(k===0||k===2?s.direction:1)*(.5+.5*s.force);
            const va=value(a),vb=value(b);
            const m=(vb-value(l))*span/Math.max(.1,knot(b)-knot(l));
            const n=(value(r)-va)*span/Math.max(.1,knot(r)-knot(a));
            return mix(va,vb,smooth(f))+f*(1-f)*((1-f)*m-f*n);
        }
        const quiet=engine==='still'?.27:engine==='drift'?1:.69;
        return {x:dimension(0)*quiet,y:dimension(1)*quiet,angle:dimension(2)*quiet,z:dimension(3)*quiet};
    }
    function follow(lens,u,narrow){
        if(!lens)return;
        const shift=narrow?.54:1;
        ctx.translate(lens.x*u*shift,lens.y);
        ctx.rotate(lens.angle*shift);
        const scale=1+lens.z*.72-Math.abs(lens.x)*.49;
        ctx.scale(scale,scale);
    }

    // A rolling onset train. Fit a beat grid only after multiple compatible attacks.
    const beats=[];
    const music={bpm:0,confidence:0,phase:0,anticipation:0,bass:0,vocal:0,air:0};
    let period=0, origin=0;
    function trackBeat(t,weight){
        beats.push({t,weight});
        while(beats.length>24 || t-beats[0].t>10)beats.shift();
        if(beats.length<5)return;
        let best=0,step=0,epoch=0;
        for(let bpm=65;bpm<=184;bpm++){
            const d=60/bpm;
            // Candidate phases taken from recent onsets, including a possible offbeat.
            for(const ref of beats.slice(-3)){
                let votes=0,error=0,weightSum=0;
                const seen=new Set();
                for(const b of beats){
                    const k=Math.round((b.t-ref.t)/d);
                    const e=b.t-ref.t-k*d;
                    const w=b.weight*Math.exp((b.t-t)/6);
                    weightSum+=w;
                    if(Math.abs(e)>.105*d || seen.has(k))continue;
                    seen.add(k);
                    const fit=w*(1-(e/(.13*d))**2);
                    votes+=fit;error+=fit*e;
                }
                if(seen.size<4)continue;
                const coverage=Math.min(1,seen.size/(1+(t-beats[0].t)/d));
                const value=votes/weightSum*Math.sqrt(coverage);
                if(value>best){best=value;step=d;epoch=ref.t+error/votes;}
            }
        }
        music.confidence=best;
        if(best<.48){period=0;music.bpm=0;return;}
        period=period && Math.abs(step-period)<.03?mix(period,step,.4):step;
        origin=epoch;
        music.bpm=Math.round(60/period);
    }
    function bands(t,dt,b){
        if(!b||dt<0||dt>.24){
            beats.length=0;period=0;
            for(const key in music)music[key]=0;
            return;
        }
        // Separate the low swell, vocal-range sustain and high-frequency transients.
        const follow=(key,value,attack,release)=>{
            const rate=value>music[key]?attack:release;
            music[key]+= (value-music[key])*(1-Math.exp(-dt*rate));
        };
        follow('bass',clip((b.bass-.14)*1.45),13,4);
        follow('vocal',clip(((b.vocal||0)-.09)*1.8),9,5);
        follow('air',clip((b.treble-tone)*3.6),30,9);
        if(period && t-beats.at(-1).t>period*2.3){
            period=0;music.confidence=music.bpm=0;
        }
        music.phase=period?((t-origin)/period%1+1)%1:0;
        music.anticipation=period?music.confidence*Math.exp(-((Math.min(music.phase,1-music.phase)/.19)**2)):0;
    }


    // Measure changes against the recent level, not against a fixed BPM or loudness.
    let energy=0, last=-1, previousBass=0, previousHigh=0, floor=0, tone=0, strike=-1, strength=0;
    function accentAt(t,reader){
        if(profile){
            const i=Math.min(profile.bass.length-1,Math.max(0,Math.floor(t*profile.fps)));
            const hit=gridPulse(t);
            music.bass=profile.bass[i]||0;music.vocal=profile.vocal[i]||0;
            music.air=profile.treble[i]||0;music.anticipation=hit;
            music.bpm=profile.bpm;
            energy=.5*music.bass+.35*music.vocal+.15*music.air;
            drive=clip(.55*energy+.25*music.air+.2*hit);
            return hit;
        }
        const band=reader?.() || window.__sekaiAudioSpectrum?.();
        const dt=t-last;
        bands(t,dt,band);
        if(!band || dt<0 || dt>.24){
            floor=band?.bass||0; tone=band?.treble||0;
            strike=-1; strength=0; energy=0; drive=0;
        }else if(dt>0){
            const level=clip(.54*band.bass+.31*(band.vocal||0)+.15*band.treble);
            energy+=(level-energy)*(1-Math.exp(-dt*(level>energy?4:1.8)));
            const flux=Math.max(0,band.bass-floor)*3.1+Math.max(0,band.treble-tone)*1.9;
            const rise=Math.max(0,band.bass-previousBass)*3.1+Math.max(0,band.treble-previousHigh)*1.9;
            // Require a larger attack while the previous accent is still decaying.
            const threshold=.19+.75*strength*Math.exp(-(t-strike)/.32);
            if(flux>threshold && rise>threshold*.76 && t-strike>.17){
                strike=t;
                strength=clip(flux);
                trackBeat(t,strength);
            }
            // Blend sustained brightness and onset density over several beats.
            const attacks=beats.filter(b=>t-b.t<2).length;
            const pace=clip(.43*clip((energy-.24)*2.7)+.35*clip((attacks-1)/5)+.22*clip((tone-.12)*3));
            drive+=(pace-drive)*(1-Math.exp(-dt*.84));
            floor+=(band.bass-floor)*(1-Math.exp(-dt*6));
            tone+=(band.treble-tone)*(1-Math.exp(-dt*10));
        }
        previousBass=band?.bass||0; previousHigh=band?.treble||0;
        last=t;
        const age=(t-strike)/.075;
        return strength*age*Math.exp(1-age);
    }

    // Camera travel (horizontal, vertical, roll, push) at the seam between lines.
    const shots={
        matrix:[0,29,0,.085], bloom:[-.038,9,-.042,.025], tempera:[.095,0,0,0],
        lumiere:[0,-22,0,.107], classic:[-.094,11,.036,.018], cadenza:[0,13,0,.116],
        partita:[.043,-27,-.024,.012], fume:[.068,0,0,.018], tilt:[-.055,19,-.069,0],
        claddagh:[.067,-42,-.034,.032], monet:[-.036,16,.024,0], pendolo:[.023,0,.079,.02],
        cappella:[-.088,0,0,.012], diorama:[0,-12,0,.145], still:[0,-9,0,0],
        stars:[-.026,-15,.048,.02], fold:[0,24,0,-.065], sea:[.021,19,0,.022],
        dialogue:[.097,0,0,-.047], gather:[0,-23,0,-.088]
    };



    function draw(time,index,progress,text,next,frozen,zoom=1,speed=1,phase=0,prev='',start=0,older='',span=4){
        const W=canvas.width,H=canvas.height,w=500*W/H,u=Math.min(w,950),narrow=w<490;
        const still=frozen || engine==='still';
        const row=timeline[index],cue=row?.cue;
        const elapsed=Math.max(0,time-start),left=span-elapsed;
        const gap=cue?.end!=null && start+span-cue.end>2.5;
        const prior=timeline[index-1]?.cue?.end;
        const fresh=prior!=null && start-prior>2.5;
        const lrcRange=cue?.position?.(time,start+span);
        const p=still?.5:clip(lrcRange?.fill??phase);
        const t=still?0:time*speed;
        const units=split(text),n=units.length;
        const fast=span<.72;
        const cut=score[index];
        const step=Math.min(duration*(cut?1.23-.35*cut.pace:1),span*.44);
        const entryStep=cue?.position ? Math.min(step*.56,.26) : step;
        const exitStep=cue?.position ? Math.min(step*.42,.22) : step*.48;
        const hold=still || fast;
        const entry=hold?1:smooth(elapsed/Math.max(.04,entryStep));
        const exitStart=cue?.end!=null ? Math.max(cue.end-.06,start+span-exitStep) : start+span-exitStep;
        const leave=hold || !next || gap?0:smooth((time-exitStart)/Math.max(.04,start+span-exitStart));
        const side=index%2?-1:1;
        const runs=typeset(text,n>15?3:2);
        const fraction=r=>clip((n*p-r.start)/r.count);
        const wide=u*1.56;
        const cjk=/^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}，。！？、]+$/u.test(text);
        ctx.save();ctx.setTransform(H/1000,0,0,H/1000,W/2,H/2);
        ctx.textAlign='center';ctx.textBaseline='middle';
        const active=!frozen && engine!=='drift' && !fast;
        const shot=score[index];
        const directed=!frozen && engine!=='drift' && !fast && !!shot;
        const hit=!frozen && score.length?accentAt(time,draw.spectrum):0;
        const sung=engine==='still'?clip(lrcRange?.fill??phase):p;
        const role=shot?.role||'verse';
        // P2: Section Director — beat-locked whip-pan / snap-zoom on chorus & peak cuts.
        const cutWindow=role==='peak'?.24:role==='chorus'?.19:.0;
        const snapAge=time-strikeTime(start);
        const cutSnap=(!still && directed && cutWindow>0 && snapAge>=0 && snapAge<cutWindow) ? (1-smooth(snapAge/cutWindow))**2 : 0;
        const cutFlash=engine==='classic'?0:cutSnap*(role==='peak'?.19:.11);
        const focusVec=active&&!projected?sungVector(sung,shot,narrow):null;
        if(focusVec){
            const settle=smooth(elapsed/.48)*smooth(left/.48);
            focusVec.x*=settle;focusVec.y*=settle;focusVec.z*=settle;
        }
        const shore=paint(w,frozen?0:time*speed,0,time,hit,true,focusVec,0,cutFlash);
        ctx.save();
        // P5: Portrait safe-zone framing — lift stage into optical upper-center above bottom player controls.
        if(narrow && engine!=='drift'){ctx.translate(0,-66);ctx.scale(.96,.96);}
        if(cue?.extra?.length){ctx.translate(0,narrow?-48:-70);ctx.scale(.86,.81);}
        const rig=!frozen && score.length?cameraAt(time,u,narrow):null;
        if(score[index]){
            ctx.save();
            ctx.beginPath();ctx.rect(-w,narrow?-347:-396,2*w,narrow?701:792);ctx.clip();
            spatialVerse(rig||cameraAt(start,u,narrow),frozen?start+.4:time,index,u,narrow,lrcRange,zoom);
            ctx.restore();
        }else{
        const opacity=x=>clip(x);
        function place(x,y,angle,scale,fn){
            ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,scale);fn();ctx.restore();
        }
        function paintGlyph(ch,cx,cy,drawGlyph){
            ctx.save();ctx.translate(cx,cy);drawGlyph(ch);ctx.restore();
        }

        // P1: Stage-specific kinetic ink style + Japanese/CJK particle vs hero kanji hierarchy.
        const inkStyle=['matrix','lumiere','diorama','stars','gather','claddagh'].includes(engine)
            ? 'hollow'
            : ['tempera','classic','cadenza','fold','dialogue','pendolo'].includes(engine)
                ? 'slice'
                : 'editorial';
        const particleRe=/^[のをにはがでともへてよよねなや的了着过在和与地得、，。…·]$/u;
        let textFade=1;
        function type(s,x,y,size,width,color=base,a=1,weight=600,align='center',mark=0,offset){
            if(!s || a<=.001 || width<1)return;
            ctx.save();
            ctx.font=weight+' 100px '+fontStack;
            const units=Math.max(.1,ctx.measureText(s).width/100);
            const em=Math.min(size*zoom,width/units,size*1.17);
            const len=em*units;
            ctx.font=weight+' '+em+'px '+fontStack;
            ctx.textAlign=align;ctx.fillStyle=color;ctx.globalAlpha=opacity(a)*textFade;
            const startAt=offset??text.indexOf(s);
            if(active && startAt>=0 && n<=52){
                const chars=cjk?split(s):[s];
                const useHierarchy=cjk && chars.length>=3 && engine!=='still';
                const scales=chars.map((ch,k)=>{
                    if(!useHierarchy)return 1;
                    if(particleRe.test(ch))return .72;
                    if(startAt+k===0 && (role==='chorus'||role==='peak'))return 1.12;
                    return 1;
                });
                const scaleSum=scales.reduce((acc,v)=>acc+v,0);
                const origin=x-(align==='left'?0:align==='right'?len:len/2);
                ctx.textAlign='center';
                let cursor=0;
                for(const [k,ch] of chars.entries()){
                    const sc=scales[k];
                    const stride=len*(sc/scaleSum);

                    const at=startAt+k;
                    const glyphEm=em*sc;
                    const isParticle=useHierarchy && sc<.8;
                    const glyphWeight=isParticle?400:(sc>1.05?800:weight);
                    const dyBias=isParticle?em*.09:0;
                    const fill=clip(mark*chars.length-k);
                    const cx=origin+cursor+stride*.5;
                    cursor+=stride;
                    paintGlyph(ch,cx,y+dyBias,
                        value=>{
                            ctx.font=glyphWeight+' '+glyphEm+'px '+fontStack;
                            if(inkStyle==='slice' && !still && entry<.99){
                                const sliceProg=clip((entry*1.25)-k*.035);
                                ctx.save();
                                ctx.beginPath();
                                ctx.rect(-stride*.6,-glyphEm*.75,stride*1.2,glyphEm*1.5*sliceProg);
                                ctx.clip();
                                ctx.fillStyle=color;ctx.fillText(value,0,0,stride*1.04);
                                if(fill){
                                    ctx.beginPath();ctx.rect(-stride/2,-glyphEm,stride*fill,2*glyphEm);ctx.clip();
                                    ctx.fillStyle=accent;ctx.fillText(value,0,0,stride*1.04);
                                }
                                ctx.restore();
                                if(sliceProg>.06 && sliceProg<.96){
                                    const edgeY=-glyphEm*.75+glyphEm*1.5*sliceProg;
                                    ctx.strokeStyle=accent;ctx.lineWidth=Math.max(1.4,glyphEm*.018);
                                    ctx.beginPath();ctx.moveTo(-stride*.45,edgeY);ctx.lineTo(stride*.45,edgeY);ctx.stroke();
                                }
                                return;
                            }
                            if(inkStyle==='hollow' && !still && !faces[engine]){
                                // Hollow vector outline before sung -> luminous solid fill on sung sweep!
                                ctx.save();
                                ctx.globalAlpha*=.24+.76*fill;
                                ctx.fillStyle=fill>.05?color:color;
                                ctx.fillText(value,0,0,stride*1.04);
                                ctx.restore();
                                ctx.save();
                                ctx.strokeStyle=fill>.15?accent:color;
                                ctx.lineWidth=Math.max(1.2,glyphEm*.026);
                                ctx.globalAlpha*=(1-.55*fill);
                                ctx.strokeText(value,0,0,stride*1.04);
                                ctx.restore();
                                if(fill>0){
                                    ctx.beginPath();ctx.rect(-stride/2,-glyphEm,stride*fill,2*glyphEm);ctx.clip();
                                    ctx.fillStyle=accent;ctx.fillText(value,0,0,stride*1.04);
                                }
                                return;
                            }
                            // Editorial ink style: crisp fill + vermilion/gold corner seal on hero first glyph in chorus/peak.
                            ctx.fillStyle=color;
                            ctx.fillText(value,0,0,stride*1.04);
                            if(fill && !still){
                                ctx.beginPath();ctx.rect(-stride/2,-glyphEm,stride*fill,2*glyphEm);ctx.clip();
                                ctx.fillStyle=accent;ctx.fillText(value,0,0,stride*1.04);
                            }
                            if(inkStyle==='editorial' && at===0 && (role==='chorus'||role==='peak') && !still){
                                ctx.strokeStyle=accent;ctx.lineWidth=Math.max(1.6,glyphEm*.022);
                                ctx.beginPath();
                                ctx.moveTo(-stride*.44,-glyphEm*.54);ctx.lineTo(-stride*.44,-glyphEm*.28);
                                ctx.moveTo(-stride*.44,-glyphEm*.54);ctx.lineTo(-stride*.18,-glyphEm*.54);
                                ctx.stroke();
                            }
                        });
                }
                ctx.restore();
                return;
            }
            ctx.fillText(s,x,y,width);
            if(mark>0 && !still){
                const x0=x-(align==='left'?0:align==='right'?len:len/2);
                ctx.beginPath();ctx.rect(x0-1,y-em,len*mark+1,2*em);ctx.clip();
                ctx.fillStyle=accent;ctx.fillText(s,x,y,width);
            }
            ctx.restore();
        }
        function block(s,x,y,size,width,color=base,a=1,align='center',weight=600,mark=0){
            if(!s||a<.001)return;
            const len=split(s).length;
            const lines=typeset(s,Math.min(4,Math.max(1,Math.ceil(len/(narrow?9:15)))));
            const em=size/Math.max(1,lines.length*.88);
            lines.forEach((r,j)=>type(r.s,x,y+(j-(lines.length-1)/2)*em*1.23,em,width,color,a,weight,align,clip((mark*len-r.start)/r.count)));
        }
        function column(s,x,y,height,em,color,a=1,weight=500,offset=text.indexOf(s)){
            const glyphs=split(s);
            const d=Math.min(em,height/glyphs.length);
            glyphs.forEach((c,k)=>type(c,x,y+(k-(glyphs.length-1)/2)*d,d*.91,d*.98,color,a,weight,'center',0,offset<0?-1:offset+k));
        }
        function lyric(k){
            if(!k)return text;
            const target=index+k;
            for(let j=Math.min(index,target);j<Math.max(index,target);j++){
                const e=timeline[j]?.cue?.end;
                if(e!=null && timeline[j+1]?.time-e>2.5)return '';
            }
            return timeline[target]?.text || (k===1?next:k===-1?prev:k===-2?older:'');
        }
        // One shared camera coordinate for adjacent lines, bounded by the shorter line.
        function travel(i){
            if(i<=0 || !timeline[i])return 0;
            const at=timeline[i].time;
            const stop=timeline[i-1].cue?.end;
            if(stop!=null && at-stop>2.5)return time>=at?1:0;
            const d=Math.min(duration,(at-timeline[i-1].time)*.45,((timeline[i+1]?.time??at+4)-at)*.45);
            if(d<.18)return time<at?0:1;
            return smooth((time-at)/d+.36);
        }
        const camera=still?0:travel(index+1)-(index>0&&!fresh?1-travel(index):0);
        if(rig){
            ctx.translate(rig.anchor,rig.altitude);ctx.rotate(rig.roll);
            const k=(narrow?.88:.91)*Math.min(1.06,rig.scale);
            ctx.scale(k,k);
        }
        if(focusVec){
            ctx.translate(-focusVec.x*u*.58,-focusVec.y*.42);
            const fz=1+focusVec.z*.55;
            ctx.scale(fz,fz);
        }
        const envelope=directed?phrasing(index,elapsed,span,u,narrow):0;
        function track(radius,fn){
            for(let k=-radius;k<=radius;k++){
                const s=lyric(k),d=k-camera;
                if(s && Math.abs(d)<radius)fn(s,d,Math.max(0,1-Math.abs(d)),k);
            }
        }
        function splitRows(fn){
            runs.forEach((r,j)=>fn(r,j,j-(runs.length-1)/2,runs.length===1?1:j/(runs.length-1)));
        }
        // A short CJK phrase can follow a path. Keep words and long lines intact.
        function pathText(str,width,size,color,alpha,point,mark=-1){
            const chars=split(str);
            if(!cjk || chars.length>18 || /[a-zA-Z]/.test(str)){
                const [x,y,angle]=point(0,0);
                place(x,y,angle,1,()=>block(str,0,0,size,width,color,alpha,'center',600,mark));
                return;
            }
            const step=Math.min(size*1.24*zoom,width/Math.max(1,chars.length));
            chars.forEach((ch,i)=>{
                const f=(i+.5)/chars.length-.5;
                const [x,y,angle,scale=1]=point(f*step*chars.length,f);
                place(x,y,angle,scale,()=>type(ch,0,0,step*.84/zoom,step*.94,color,alpha,600,'center',clip(mark*chars.length-i),text.includes(str)?text.indexOf(str)+i:-1));
            });
        }
        const rhythm=still?0:sin(PI*p);
        const segmented=['drift','bloom','tilt','partita','classic','gather','sea','cadenza','monet'];
        // The old line clears just before the new one lands. Keep word-timed syllables crisp.
        if(segmented.includes(engine) && !hold){
            const rise=1-smooth(elapsed/Math.min(cue?.position?.18:.21,entryStep));
            const out=gap?0:leave;
            if(engine==='drift'){
                ctx.translate(0,(cue?.position?22:36)*rise-(cue?.position?18:31)*out);
                ctx.scale(1-(cue?.position?.03:.05)*rise,1-(cue?.position?.03:.05)*rise);
            }
            textFade=(1-(cue?.position?.42:.62)*rise)*(1-(cue?.position?.55:.68)*out);
        }
        // Refrain shots keep the same reading order but change the spatial relationship.
        function refrain(){
            const triplet=['gather','cadenza','diorama'].includes(engine);
            const lines=typeset(text,Math.min(3,narrow?Math.ceil(n/5):n>12||triplet?3:2));
            const dir=shot.direction;
            const rise=smooth(elapsed/Math.min(.44,span*.24));
            const release=next&&!gap?smooth(1-left/Math.min(.31,span*.16)):0;
            const peak=shot.role==='peak';
            const depth=1-rise;
            const vertical=['fume','fold','dialogue'].includes(engine) && cjk;
            const curved=['stars','bloom','pendolo','monet','sea'].includes(engine);
            const vanishing=['matrix','lumiere','diorama','gather'].includes(engine);
            const hinge=['classic','cappella','tempera','partita'].includes(engine);
            textFade=(.47+.53*rise)*(1-.72*release);
            const hero=engine==='cadenza'?Math.floor(lines.length/2):peak?lines.length-1:0;
            const broad=lines.length<3;
            const pitch=narrow?179:broad?242:210;
            if(engine==='claddagh')ctx.rotate(narrow?-.12:-.235);
            if(engine==='tilt')ctx.rotate(.117*dir);
            if(engine==='pendolo')ctx.rotate(.27*dir*(1-2*smooth(p)));
            if(engine==='sea')ctx.translate(-u*.075,-136);
            if(engine==='partita')ctx.translate(0,-76);
            if(engine==='stars')ctx.rotate(-.13+.16*p);
            lines.forEach((r,j)=>{
                const row=j-(lines.length-1)/2;
                const major=j===hero;
                const voice=fraction(r);
                const sign=(j%2?-1:1)*dir;
                const em=major?(broad?(peak?202:176):169):96;
                const weight=major?700:400;
                if(vertical){
                    const lane=Math.min(engine==='dialogue'?u*.81:engine==='fold'?240:174,u*1.5/lines.length);
                    const x=-row*lane+sign*depth*lane*.32;
                    const y=sign*((engine==='fold'?98:47)+depth*69)-release*46;
                    column(r.s,x,y,560,Math.min(em,lane*.86),major?base:accent,1,weight,r.start);
                }else if(curved){
                    const bend=engine==='sea'?-.41:engine==='monet'?.28:engine==='pendolo'?-.76:.63;
                    const shift=engine==='stars'?row*.21:engine==='monet'?sign*.14:0;
                    place(u*shift,row*pitch-22+release*51,dir*(.036+.072*depth),1,()=>{
                        pathText(r.s,u*(major?1.55:1.18),em,base,1,(x,f)=>{
                            if(engine==='monet')return [x,34*sin(f*4.2-4*p),.09*cos(f*4.2-4*p)];
                            const k=bend*(1-.46*voice)*(narrow?.48:1);
                            return [x,k*640*(f*f-.08),Math.atan(1280*k*f/(1.5*u)),1-.22*Math.abs(f)];
                        },voice);
                    });
                }else if(vanishing){
                    const z=(major?1:.84)*(1-depth*(.32+.09*j))*(1+.08*voice);
                    const spread=engine==='lumiere'?.22:engine==='diorama'?-.11:0;
                    const dx=sign*(spread+.15*depth);
                    place(dx*u,row*pitch*(.87+.13*z),dx*.42,z,()=>{
                        if(engine==='matrix' && cjk){
                            const chars=split(r.s),d=Math.min(em,1.51*u/chars.length);
                            chars.forEach((ch,k)=>{
                                const y=(1-smooth(elapsed/.37-k*.039))*-72;
                                type(ch,(k-(chars.length-1)/2)*d,y,d,d*.92,base,1,weight,'center',clip(voice*chars.length-k),r.start+k);
                            });
                            return;
                        }
                        type(r.s,0,0,em,(1.53-1.5*Math.abs(spread))*u,base,1,weight,'center',voice,r.start);
                    });
                }else{
                    if(engine==='cadenza'){
                        const shift=major?0:row*u*(.4+.19*depth);
                        type(r.s,shift,row*pitch,major?225:84,major?1.54*u:.74*u,major?paper:light,1,weight,'center',voice,r.start);
                        return;
                    }
                    const align=sign>0?'left':'right';
                    const x=sign*u*(-.72+.25*depth+.08*release);
                    const slope=engine==='partita'?-.083:engine==='classic'?sign*.095:hinge?0:-.027;
                    place(x,row*pitch+sign*depth*22,slope,1,()=>{
                        type(r.s,0,0,em,u*(major?1.42:1.16),base,1,weight,align,voice,r.start);
                    });
                }
            });
        }

        // A single ink line follows a scene-specific baseline. Keep the sung word in place.
        function contour(){
            const motif=motifs[index];
            const dir=shot.direction;
            const focus=motif==='rest' || engine==='still';
            const margin=narrow?.08:focus?.34:.22;
            const width=u*(narrow?1.53:focus?1.02:1.27);
            const advance=Math.min(width/n,focus?112:169);
            const depth=Math.min(1,advance/96);
            const offset=(1-envelope)*(1-drive*.63);

            const x0=dir*u*margin*(1-.36*drive);
            const y0=engine==='sea'?-148:engine==='stars'?-95:dir*68;
            const pivot=clip(sung)*2-1;
            for(let k=0;k<n;k++){
                const z=(2*k+1)/n-1;
                const near=1-smooth(Math.abs(z-pivot)*n*.32);
                let x=z*n*advance*.5,y=0,angle=0,size=1;
                switch(engine){
                case 'matrix':y=48*Math.floor((z+1)*1.5)-48;break;
                case 'bloom':y=103*(.45-z*z);angle=-.26*z;break;
                case 'tempera':y=z<0?-83:83;x+=Math.sign(z)*advance*.23;break;
                case 'lumiere':size=.82+.18*z;y=-92*z;angle=-.09;break;
                case 'classic':y=52*z+(k%2?24:-24);break;
                case 'cadenza':size=.7+.33*(1-z*z);y=39*z*z;break;
                case 'partita':y=119*Math.abs(z+.12)-72;angle=z<-.12?-.17:.14;break;
                case 'fume':y=272*z;x=advance*.45*sin(PI*z);size=Math.min(1,510/(n*advance));break;
                case 'tilt':y=-132*z;angle=-.17;break;
                case 'claddagh':y=-88*sin(z*2);angle=-.22*Math.cos(z*2);break;
                case 'monet':y=48*sin(4*z+2*sung);angle=.16*Math.cos(4*z+2*sung);break;
                case 'pendolo':y=182*z*z-70;angle=.46*z;break;
                case 'cappella':y=36*Math.cos(PI*z);size=.94-.18*z;break;
                case 'diorama':size=.64+.36*Math.abs(z);y=85*Math.abs(z);break;
                case 'stars':y=-127*z+57*z*z;angle=.15*z-.14;break;
                case 'fold':y=-96*Math.abs(z);angle=z<0?.15:-.15;break;
                case 'sea':y=24*sin(PI*(z-sung));break;
                case 'dialogue':y=z<0?-115:115;break;
                case 'gather':y=106*z*(1-envelope);x*=1+.12*offset;break;
                }
                const rise=motif==='sky'?-62*z:motif==='water'?30*sin(4*z-3*sung):0;
                const em=advance*size*.86;
                place(x0+x,y0+(engine==='fume'?y:y*depth)+rise+offset*dir*35,angle,1,()=>{
                    type(units[k],0,0,em,advance*.96,base,.86+.14*near,500,'center',clip(sung*n-k),k);
                });
            }
        }
        // Long lines are staged by phrase. Each line arrives on the axis its predecessor left.
        function passage(){
            const east=/^[\p{Script=Han}ぁ-ヿ\s、。！？…「」]+$/u.test(text);
            const vertical=east && ['fume','fold','tempera'].includes(engine);
            const arc=east && ['bloom','pendolo','stars','monet','partita','sea'].includes(engine);
            const rows=typeset(text,narrow||vertical||n>23||engine==='matrix'||engine==='gather'?3:2);
            const lead=shot.direction;
            const at=hold?0:1-smooth(elapsed/Math.min(span*.22,cue?.position?.24:.46-.21*drive));
            const out=next&&!gap&&!hold?leave:0;
            const scale=narrow?.7:1;
            const step=rows.length===3?174:224;
            for(const [j,r] of rows.entries()){
                const rank=j-(rows.length-1)/2;
                const side=j%2?-1:1;
                const speaking=smooth((sung*n-r.start+1.5)/2)*(1-smooth((sung*n-r.start-r.count+.5)/2));
                const arrive=at*(1+.22*j),depart=out*(1+.18*(rows.length-1-j));
                const glide=arrive-depart;
                let x=0,y=rank*step,angle=0,size=1;
                switch(engine){
                case 'matrix':x=-.15+rank*.12;size=j===1?1.19:.77;break;
                case 'bloom':x=.21*side+.13*glide;y+=52*(1-glide*glide);angle=-.095*side;break;
                case 'tempera':x=side*(.27+.17*glide);angle=side*.036;break;
                case 'lumiere':x=.27*rank;size=1+.32*rank-.16*glide;angle=-.092;break;
                case 'classic':x=-side*(.18+.08*glide);y+=glide*87;angle=.065;break;
                case 'cadenza':size=j===rows.length-1?1.3:.69;y-=glide*58;break;
                case 'partita':angle=-.14;x=.21*rank;y-=86*glide;break;
                case 'fume':x=.14*side;y+=glide*89;break;
                case 'tilt':angle=-.18+glide*.09;x=-.17*rank;break;
                case 'claddagh':angle=-.095*side+.16*glide;x=.12*glide;y+=72*sin(PI*glide);break;
                case 'monet':x=.21*side;angle=.06*sin(t*1.3+j);y+=25*sin(t*1.3+j);break;
                case 'pendolo':angle=.14*rank+.13*glide;x=-.23*glide;y-=34;break;
                case 'cappella':size=j===0?1.16:.82;y+=49+side*44*glide;break;
                case 'diorama':size=.96-.23*glide;x=rank*.19;break;
                case 'still':x=-.24*lead;size=.73;y=y*.8+60;break;
                case 'stars':angle=-.13;x=rank*.27+.14*glide;y-=64;break;
                case 'fold':x=.24*side*(1-glide);angle=.09*side*glide;break;
                case 'sea':y=y*.83-117+14*sin(.8*t+j);x=.11*side;break;
                case 'dialogue':x=-.29*side;y+=side*glide*63;break;
                case 'gather':x=rank*(.19+.28*glide);size=rank===0?1.25:.77;break;
                }
                const width=u*(narrow?1.51-.98*Math.abs(x):1.41-Math.abs(x)*1.21);
                const em=(rows.length===3?117:145)*size*.97;
                const alpha=(.79+.21*speaking)*(1-.42*at)*(1-.52*out);
                if(vertical){
                    const lane=Math.min(narrow?145:228,u*.52);
                    const hinge=engine==='fold'?rank*(1-.3*at):rank;
                    const top=engine==='tempera'?rank*72:engine==='fold'?Math.abs(rank)*96-70:side*66;
                    const colSize=Math.min(lane*.74,525/split(r.s).length);
                    place(-hinge*lane,top+glide*45,engine==='fold'?rank*.12*glide:0,1,()=>{
                        const cells=split(r.s);
                        cells.forEach((ch,k)=>{
                            const pos=r.start+k;
                            type(ch,0,(k-(cells.length-1)/2)*colSize,colSize*.88,colSize*.96,base,alpha,600,'center',clip(sung*n-pos),pos);
                        });
                    });
                }else if(arc){
                    const cells=split(r.s);
                    const pitch=Math.min(width/cells.length,em*1.08);
                    const length=pitch*cells.length;
                    const bend=Math.min(step*.38,length*.13);
                    function path(z){
                        switch(engine){
                        case 'pendolo':return bend*(z*z-.48);
                        case 'bloom':return bend*(.46-z*z);
                        case 'monet':return .52*bend*sin(z*3.4+t*1.2+j);
                        case 'partita':return bend*(Math.abs(z+.2)-.6);
                        case 'stars':return bend*(z*z*.37-.71*z);
                        default:return bend*.31*sin(z*2.7-t);
                        }
                    }
                    cells.forEach((ch,k)=>{
                        const z=(2*k+1)/cells.length-1;
                        const slope=Math.atan((path(z+.02)-path(z-.02))/(length*.02));
                        const pos=r.start+k;
                        place(x*u*scale+length*z*.5,y+path(z),angle*.45+slope*.77,1,()=>{
                            type(ch,0,0,pitch*.86,pitch*.93,base,alpha,600,'center',clip(sung*n-pos),pos);
                        });
                    });
                }else{
                    place(x*u*scale,y,angle,1,()=>{
                        type(r.s,0,0,em,width,base,alpha,600,'center',fraction(r),r.start);
                    });
                }
            }
        }
        // Always express each stage's signature graphic & spatial architecture.
        const leadChar=units[0]||'';
        const flip=index%2?1:-1;
        if(directed && n>34 && !cjk && engine!=='still')passage();
        else switch(engine){
        case 'drift': {
            // Wind follows the gap between phrases, with the previous line receding upwind.
            const axis=-.115;
            const a=1-entry;
            place(0,0,axis,1,()=>{
                line([-u,-222,u,-222],ink,1,.25);
                block(lyric(-1),-u*.71,-282,52,1.21*u,ink,.4*entry,'left',400);
                splitRows((r,j,k,f)=>{
                    const x=u*((f-.5)*.53-a*.27),y=k*153+54*a;
                    type(r.s,x,y,j===0?155:109,u*1.08,base,1-.47*a,j?400:700,'center',fraction(r));
                });
                line([u*.15,235,u*(.21+.57*p),235],accent,2,.85);
            });break;}
        case 'matrix': {
            // 03 站台跳字: Mechanical split-flap departure board with track index, hinge seam & LED ticker.
            const lines=typeset(text,Math.min(4,Math.ceil(n/(narrow?4:6))));
            const cols=Math.max(...lines.map(r=>r.count));
            const d=Math.min(186,u*1.46/(cols+.52),450/lines.length);
            // Platform track header bar
            word(`TRACK ${String((index%9)+1).padStart(2,'0')}  ·  EXPRESS`,0,-(lines.length*.5)*d-62,20,u*1.3,light,.78,0,false,700);
            lines.forEach(({s,start},j)=>{
                const chars=cjk?split(s):[s];
                chars.forEach((c,i)=>{
                    const k=start+i;
                    const x=(i-(chars.length-1)/2)*d+(j%2?1:-1)*d*.12;
                    const y=(j-(lines.length-1)/2)*d;
                    const q=hold?1:smooth((elapsed/Math.max(.06,entryStep)-k/n*.28)/.72);
                    const lit=cjk?Math.floor(Math.min(.999,p)*n)===k:p*n>=start&&p*n<start+s.length;
                    const width=cjk?d:u*1.44;
                    ctx.save();
                    ctx.translate(x,y);ctx.scale(1,.08+.92*q);ctx.translate(-x,-y);
                    line([x-width*.46,y,x+width*.46,y],lit?night:light,1.4,.32);
                    type(c,x,y,d*.74,width*.86,lit?night:white,.62+.38*q,lit?800:500,'center',0,k);ctx.restore();
                });
            });
            line([-u*.74,286,u*.74,286],light,1.4,.34);
            block(lyric(1),u*.66,326,48,u*1.32,light,.65,'right',400);break;}
        case 'bloom': {
            // 04 月湾弦歌: Luminous crescent-moon medallion with giant watermark kanji & curved lunar arc.
            const pair=typeset(text,2);
            const R=Math.min(u*.52,330);
            glow(0,-40,R*1.25,light,.14);
            arc(0,-40,R*.72,light,.11);
            arc(0,-40,R*.96,light,.32,1.6,-2.5,-.64);
            arc(0,-40,R*1.12,tint,.18,1,-2.2,-.9);
            if(leadChar)word(leadChar,0,-40,R*1.05,R*1.2,white,.08,0,false,800);
            place(0,-58,0,1,()=>{
                pathText(pair[0].s,1.52*u,role==='peak'?168:148,white,1,(x,f)=>{
                    const bend=340-120*entry;
                    return [x,4*f*f*bend*.44-112,Math.atan(3.5*f*bend/(1.52*u)),1-.22*Math.abs(f)];
                },fraction(pair[0]));
                if(pair[1])type(pair[1].s,0,148,88,u*1.12,light,entry,400,'center',fraction(pair[1]));
            });
            break;}
        case 'tempera': {
            // 06 晴窗双笺: Sunlit dual stationery letter-cards framed by 2x2 window-mullion grid.
            const pair=typeset(text,2);
            line([0,-370,0,350],ink,1.8,.26);
            line([-u*.84,-16,u*.84,-16],ink,1.8,.26);
            pair.forEach((r,j)=>{
                const y=pair.length===1?-128:j?116:-138;
                const q=hold?1:smooth((elapsed/Math.max(.06,entryStep)-j*.16)/.84);
                const x=j?u*.70:-u*.70;
                const cardX=j?u*.36:-u*.36;
                ctx.save();ctx.strokeStyle=ink;ctx.globalAlpha=.22*q;ctx.lineWidth=1.2;
                ctx.restore();
                mask(j?x-u*1.36*q:x,y-108,u*1.36*q,216,()=>{
                    type(r.s,x,y,j?102:156,u*1.18,ink,1,j?500:700,j?'right':'left',fraction(r));
                });
            });
            block(lyric(-1),u*.70,-308,44,u*1.08,ink,.48,'right',400);
            break;}
        case 'lumiere': {
            // 07 玻璃长廊: Perspective 3D glass corridor walls + double-refracted glass ghost echo!
            line([-u*.9,-420,-u*.18,-40],light,1.5,.30);
            line([u*.9,-420,u*.18,-40],light,1.5,.30);
            line([-u*.9,420,-u*.18,60],light,1.5,.24);
            line([u*.9,420,u*.18,60],light,1.5,.24);
            track(2,(str,d,h,k)=>{
                const sign=(index+k)%2?1:-1;
                const z=1/(1+.68*Math.max(0,d));
                const x=sign*u*(.22+.44*Math.max(0,-d));
                const y=26-d*245;
                place(x,y,sign*.24*(1-h*.65),z,()=>{
                    line([-u*.58,-64,u*.58,-64],light,1.2,.30*h);
                    line([-u*.58,64,u*.58,64],tint,1.2,.26*h);
                    if(k===0)block(str,12,-8,82+h*86,u*1.24,tint,.22*h,'center',400,0);
                    block(str,0,0,82+h*86,u*1.24,white,clip(1-Math.abs(d)*.72),'center',h>.6?700:400,k?0:p);
                });
            });
            break;}
        case 'classic': {
            // 08 雨巷错步: Tilted glowing dark-glass neon signboards split across wet-street diagonal slash!
            line([-u*.82,250,u*.82,-250],tint,2.2,.44);
            const gapX=u*(.18+.05*rhythm);
            const retreat=1-entry;
            splitRows((r,j,k)=>{
                const dir=(j%2?1:-1)*flip;
                const dx=runs.length===1?0:dir*(gapX+u*.16+u*.16*retreat);
                const y=k*204+dir*64*retreat;
                place(dx,y,dir*.115,1,()=>{
                    const bw=u*(runs.length===1?1.46:1.02);
                    ctx.save();ctx.strokeStyle=j%2?light:tint;ctx.lineWidth=2.2;ctx.globalAlpha=.82;
                    ctx.restore();
                    type(r.s,0,0,140,bw*.9,white,1,700,'center',fraction(r));
                });
            });
            block(lyric(-1),0,-318,40,u*1.2,light,.40*(1-leave),'center',400);break;}
        case 'cadenza': {
            // 09 红幕独白: Giant 500px ghost-kanji theater backdrop + spotlight monolith + gilded stage frame!
            const groups=typeset(text,n>5?3:2);
            const focus=groups.length===3?1:groups.length-1;
            const a=1-leave;
            const release=hold||!next?1:1-leave;
            if(leadChar)word(leadChar,0,0,500,u*1.4,tint,.09,0,false,800);
            ctx.save();ctx.strokeStyle=light;ctx.globalAlpha=.34;ctx.lineWidth=1.8;
            ctx.restore();
            place(0,0,0,1+.08*(1-entry)+.05*(1-a),()=>{
                groups.forEach((r,j)=>{
                    const delta=j-focus;
                    const x=delta*u*(.39+.14*(1-entry))+.09*u*(sung-.5);
                    const y=delta*174-14+32*(.5-sung);
                    const spotlight=smooth((sung*n-r.start+1)/1.5)*(1-smooth((sung*n-r.start-r.count+.5)/1.6));
                    type(r.s,x,y,delta?73+26*spotlight:201+33*spotlight,u*(delta?.82:1.36),delta?light:white,release*(.35+.65*entry),delta?400:800,'center',fraction(r));
                });
            });break;}
        case 'partita': {
            // 10 山脊晨光: Topographic contour arcs + ascending 3-step sunlit ridge staircase with altitude ticks!
            const steps=typeset(text,n>6?3:2);
            for(let c=0;c<3;c++){
                const pts=[];
                for(let j=0;j<=12;j++)pts.push((j/12-.5)*u*1.85,180-j*34+c*56+sin(j*.7+c)*18);
                line(pts,accent,1.2,.24);
            }
            steps.forEach((r,j)=>{
                const rank=j-(steps.length-1)/2;
                const dx=rank*u*.32-.13*u*(sung-.5);
                const dy=-rank*139+30*(1-entry)+34*(sung-.5);
                place(dx,dy,-.082,1,()=>{
                    line([-u*.36,56,u*.36,56],accent,2,.55);
                    type(r.s,0,0,j===steps.length-1?154:112,u*1.04,ink,1,j===steps.length-1?800:500,'center',fraction(r));
                });
            });
            break;}
        case 'fume': {
            // Two or three brush columns share the same travelling axis. Only the
            // current line owns glyphs; an inactive neighbour never obscures a word.
            const columns=typeset(text,n>14?3:n>5?2:1);
            const gap=Math.min(u*.44,188);
            const horizontal=/[a-zA-Z]/.test(text);
            columns.forEach((r,j)=>{
                const rank=(columns.length-1)/2-j;
                const x=gap*rank+u*.13*camera+u*.085*(sung-.5);
                const y=rank*54-24+44*(.5-sung);
                if(horizontal){
                    type(r.s,0,-rank*118,91,u*1.36,paper,1,500,'center',fraction(r),r.start);
                }else{
                    const chars=split(r.s);
                    const em=Math.min(gap*.76,520/chars.length);
                    chars.forEach((ch,k)=>{
                        const at=r.start+k;
                        const pos=y+(k-(chars.length-1)/2)*em;
                        type(ch,x,pos,em*.89,em*.96,paper,1,500,'center',clip(n*sung-at),at);
                    });
                }
            });
            break;}
        case 'tilt': {
            // 12 花田斜阳: Bold Japanese magazine cover spread — oversized sheared headline + colored accent pill!
            const pair=typeset(text,2);
            place(u*.1*(.5-sung),-16,-.15+.063*sin(t*.43),1,()=>{
                ctx.save();ctx.transform(1,0,-.12,1,0,0);
                type(pair[0]?.s,-u*.10,-78,176,1.40*u,ink,1,800,'center',fraction(pair[0]));
                ctx.restore();
                line([-u*.88,18,u*.88,18],accent,2.8,.68);
                if(pair[1]){
                    const subX=u*(.24-.16*sung);
                    type(pair[1].s,subX,96,98,u*.92,ink,1,500,'center',fraction(pair[1]));
                }
            });
            break;}
        case 'claddagh': {
            // 13 云上滑翔: Steep soaring diagonal skyway with kinetic motion-echo ghost & wing-horizon ticks!
            place(0,0,-.30*Math.min(u/480,1)*flip,1,()=>{
                line([-u*.95,46,u*.95,46],light,1.4,.28);
                track(2,(s,d,h,k)=>{
                    const x=(d*.62-.08)*u,y=-d*265-68;
                    if(k===0)block(s,x-26,y+12,62+102*h,u*(.52+.86*h),tint,.24,'center',400,0);
                    block(s,x,y,62+102*h,u*(.52+.86*h),h>.4?white:light,smooth(1-Math.abs(d)*.79),'center',h>.5?700:400,k===0?p:0);
                });
            });break;}
        case 'monet': {
            // 14 麦田起伏: Sunlit drifting paper ribbons carrying living sine-wave calligraphy across the wheat!
            const pair=typeset(text,2);
            pair.forEach((r,j)=>{
                place((j?.14:-.14)*u,j?104:-98,0,1,()=>{
                    pathText(r.s,u*1.38,j?110:158,ink,1,(x,f)=>{
                        const wave=still?0:4.8*f-1.15*t+j*1.3;
                        return [x,37*sin(wave),.115*cos(wave),1+.063*sin(wave)];
                    },fraction(r));
                });
            });
            break;}
        case 'pendolo': {
            // 15 穹顶回旋: Full celestial cathedral rose-window astrolabe with radial spokes & tick marks!
            const cx=-u*1.02,R=u*.74;
            arc(cx,0,R,light,.52,2.4,-1.5,1.5);
            arc(cx,0,R*.86,tint,.28,1.2,-1.45,1.45);
            for(let m=-6;m<=6;m++){
                const a=m*.22;
                line([cx+R*.86*cos(a),R*.86*sin(a),cx+R*1.02*cos(a),R*1.02*sin(a)],light,1.4,.35);
            }
            line([cx+R-72,0,cx+R+28,0],accent,3,.96);
            track(4,(s,d,h,k)=>{
                const theta=d*Math.min(.42,132/R);
                const x=cx+R*cos(theta)+36;
                place(x,Math.max(108*u/500,R)*sin(theta)+(narrow?d*24:0),theta*.82,1,()=>{
                    block(s,0,0,42+88*h,u*1.06,light,(1-Math.abs(d)/4)*(.66+.34*h),'left',h>.6?700:400,k===0?p:0);
                });
            });break;}
        case 'cappella': {
            // 16 湖畔回声: Alternating opposite-shoreline call-and-response with radiating acoustic ripple arcs!
            track(3,(s,d,h,k)=>{
                const right=(index+k)%2===1;
                const sign=right?1:-1,y=d*206+22*cos(t*.47);
                const x=sign*u*(.69-.19*(1-h)+.073*sin(t*.38));
                if(k===0){
                    for(let r=1;r<=3;r++)arc(x,y,28+r*34,accent,.22*(1-r*.22),1.4);
                }
                line([x,y-58,x,y+58],h>.5?accent:ink,3.8,.45+.55*h);
                block(s,x-sign*28,y,48+h*92,u*1.16,ink,clip(1-Math.abs(d)*.46),right?'right':'left',h>.6?700:400,k===0?p:0);
            });break;}
        case 'diorama': {
            // 17 蓝瓷隧道: Deep Z-axis tunnel fly-through with 3 receding Z-trail ghost echoes & perspective frames!
            for(let f=0;f<4;f++){
                const s=.28+f*.26;
                ctx.save();ctx.strokeStyle=f%2?light:tint;ctx.globalAlpha=.16;ctx.lineWidth=1.5;
                ctx.restore();
            }
            track(3,(str,d,h,k)=>{
                if(d<-.95)return;
                const z=1/(1+.64*d);
                const y=26-164*d*z-82*d;
                if(k===0){
                    for(let g=2;g>=1;g--){
                        place(-.12*u*(1-z),y-g*16,0,z*(1-g*.11),()=>block(str,0,0,142,u*1.42,tint,.14/g,'center',400,0));
                    }
                }
                place(-.12*u*(1-z),y,0,z*(1+.12*h),()=>{
                    block(str,0,0,142,u*1.42,white,clip(1-Math.abs(d)*.54)*clip(1+d),'center',h>.55?700:400,k?0:p);
                });
            });
            break;}
        case 'still': {
            const lines=typeset(text,Math.max(1,Math.ceil(n/(narrow?6:12))));
            const rest=frozen?.5:smooth(clip(elapsed/Math.max(span,.1)));
            lines.forEach((r,j)=>{
                const x=u*(narrow?.06:.21)*side*(.9-rest*.45);
                const y=-104+(j-(lines.length-1)/2)*Math.min(98,390/lines.length)+rest*28;
                type(r.s,x,y,Math.min(102,355/lines.length),u*1.19,ink,1,400,'center',fraction(r),r.start);
            });
            break;}
        case 'stars': {
            // 19 银河巡弋: 3D planetary orbital rings + constellation node dots + giant faint star-watermark!
            if(leadChar)word(leadChar,0,0,460,u*1.3,light,.06,0,false,700);
            ctx.save();ctx.rotate(-.16*flip);
            ctx.strokeStyle=light;ctx.globalAlpha=.28;ctx.lineWidth=1.4;
            ctx.beginPath();ctx.ellipse(0,20,u*.88,240,0,0,tau);ctx.stroke();
            ctx.beginPath();ctx.ellipse(0,20,u*.62,155,0,0,tau);ctx.stroke();
            for(let j=0;j<6;j++){
                const a=j*tau/6+t*.12;
                arc(cos(a)*u*.88,20+sin(a)*240,4.5,light,.75);
            }
            ctx.restore();
            track(2,(str,d,h,k)=>{
                place(-u*.17*d,-78+d*268,-.18+.16*d,1,()=>{
                    pathText(str,1.48*u,66+78*h,white,clip(1-Math.abs(d)*.75),
                        (x,f)=>[x,f*f*380,Math.atan(f*760/(1.48*u))],k?0:p);
                });
            });
            break;}
        case 'fold': {
            // 20 竹径对开: Translucent bi-fold origami shoji panels opening outward from center hinge!
            line([0,-370,0,370],ink,2.2,.38);
            const pair=typeset(text,2);
            pair.forEach((r,j)=>{
                const q=hold?1:smooth((elapsed/Math.max(.06,entryStep)-j*.16)/.84);
                const x=(pair.length===1?0:j?-1:1)*u*(.26+.22*(1-q));
                const y=j?46:-48;
                ctx.save();ctx.strokeStyle=ink;ctx.globalAlpha=.24*q;ctx.lineWidth=1.2;
                ctx.restore();
                mask(x-.44*u,y-330,.88*u,660*q,()=>{
                    if(cjk && r.count<=10)column(r.s,x,y,550,Math.min(u*.32,j?100:150),j?accent:ink,1,j?500:700);
                    else block(r.s,x,y,90,.74*u,ink);
                });
            });
            break;}
        case 'sea': {
            // 21 朝潮倒影: Sky-zone horizon typography + LIVE animated wave-rippled mirror reflection below!
            const y=-162;
            const tide=still?0:sin(t*.74)*12;
            const pair=typeset(text,2);
            pair.forEach((r,j)=>type(r.s,u*(j?.16:-.16)*flip,y+tide+(j?68:-98),j?102:162,u*1.32,white,1,j?400:700,'center',fraction(r)));
            const surface=Math.max(shore,82)+84+tide*.4;
            line([-u*.86,surface-12,u*.86,surface-12],light,1.5,.36);
            ctx.save();
            ctx.translate(0,surface+62);
            ctx.scale(1,-.66);
            for(let j=-64;j<64;j+=6){
                const drift=swell(.31-j*.0018,t);
                mask(-w,j,2*w,6,()=>block(text,drift*4.5,0,120,wide,light,.46));
            }
            ctx.restore();
            break;}
        case 'dialogue': {
            // 22 湖岸对话: Dual-bank twilight glass speech pillars conversing across the quiet water center!
            line([0,-280,0,280],light,1.2,.22);
            const v=1-entry;
            const s=index%2?1:-1;
            const col=(value,dir,k)=>{
                if(!value)return;
                const x=dir*u*(.38+.10*(1-k)+.047*cos(t*.51));
                const py=dir*(83+52*sin(t*.33));
                ctx.save();ctx.strokeStyle=k>.5?light:tint;ctx.globalAlpha=.45*k;ctx.lineWidth=1.4;
                ctx.restore();
                if(cjk && split(value).length<=12)column(value,x,py,530,104*k+54,k>.5?white:tint,.58+.42*k,k>.5?700:400);
                else block(value,x,py,58+56*k,u*.64,white,.5+.5*k);
            };
            col(lyric(-1),-s,v);col(text,s,entry);break;}
        case 'gather': {
            // 23 天台汇合: Blueprint laser guide-lines converging 4 scattered rooftop fragments into one horizon line!
            if(narrow && n>7){
                const rows=typeset(text,Math.min(4,Math.ceil(n/5)));
                rows.forEach((r,j)=>type(r.s,(j%2?1:-1)*u*.46*(1-entry),-32+(j-(rows.length-1)/2)*126,120,u*1.56,white,.6+.4*entry,600,'center',fraction(r)));
                break;
            }
            const parts=typeset(text,Math.min(4,n));
            let offset=0;
            for(const [i,r] of parts.entries()){
                const q=hold?1:smooth((elapsed/Math.max(.06,entryStep)-i*.06)/.78);
                const width=1.54*u*r.count/n;
                const x=-.77*u+offset+width/2;
                const sign=i%2?1:-1;
                const sx=x*(.91+.13*(1-q)), sy=-54+sign*(1-q)*(110+29*i);

                place(sx,sy,sign*.28*(1-q),.68+.32*q,()=>{
                    type(r.s,0,0,168,width,white,.58+.42*q,700,'center',fraction(r));
                });
                offset+=width;
            }

            block(lyric(-1),0,-292,48,u*1.25,light,.42*entry,'center',400);
            break;}
        }
        }
        ctx.restore();ctx.restore();
        finishLayer();
        atmosphere(w,frozen?0:time*speed,hit,0);
        translation(cue?.extra);
    }
    // P4: Upgrade section roles & intensity from real pre-analyzed audio loudness curve.
    draw.applyAudioProfile=function(data){
        profile=data;
        score.forEach((s,i)=>Object.assign(s,originalRoles[i]));
        sheet=directLyrics();
        if(!profile || !score.length)return;
        // Prefer a hinge on a strong attack and a held word on a sustained note.
        // Only exchange cards within the current shuffled round.
        const edits=score.map((s,i)=>i).filter(i=>score[i].cut!=null);
        for(let n=0;n<edits.length;n++){
            const i=edits[n], {accent,attack,role}=sheet[i];
            const family=accent>.58?1:attack<.48 || role==='bridge'?2:0;
            const end=Math.min(edits.length,n+4,n+13-n%13);
            for(let m=n;m<end;m++){
                const candidate=score[edits[m]];
                if(Math.floor((candidate.cut-1)/4)!==family)continue;
                if(candidate.cut===score[edits[n-1]]?.cut)continue;
                if(m%13===12 && score[i].cut===score[edits[m+1]]?.cut)continue;
                [score[i].cut,candidate.cut]=[candidate.cut,score[i].cut];
                break;
            }
        }
        const {fps,bass,vocal,treble}=profile;
        const energies=score.map(s=>{
            const a=Math.max(0,Math.floor(s.time*fps));
            const b=Math.min(bass.length,Math.ceil((s.time+s.span)*fps));
            if(b<=a)return 0;
            let sum=0;
            for(let k=a;k<b;k++)sum+=.5*bass[k]+.35*vocal[k]+.15*treble[k];
            return sum/(b-a);
        });
        const sorted=[...energies].sort((x,y)=>x-y);
        const hi=sorted[Math.floor(sorted.length*.72)]||.55;
        const top=sorted[Math.floor(sorted.length*.88)]||.72;
        score.forEach((s,i)=>{
            if(s.explicit)return;
            const e=energies[i];
            if(e>=top && i>=score.length*.55){s.role='peak';s.force=1;s.emphasis=true;}
            else if(e>=hi){s.role='chorus';s.force=Math.max(s.force,.8);}
            else if(e<sorted[Math.floor(sorted.length*.27)] && i>0 && s.role==='verse'){
                s.role='bridge';s.force=.3;
            }
        });
    };
    Object.defineProperty(draw,'sheet',{get:()=>sheet});
    draw.music=music;draw.score=score;
    draw.order='0';draw.seconds=duration;


    let tile;
    draw.interlude=function(time,start,end,title,artist,next,frozen,zoom,speed){
        const hit=!frozen && score.length ? accentAt(time,draw.spectrum) : 0;
        const still=frozen || engine==='still';
        const duration=Math.max(.01,end-start);
        const elapsed=Math.max(0,time-start),left=Math.max(0,end-time);
        const t=still?0:elapsed*speed;
        const p=still?.5:clip(elapsed/duration);
        const reveal=still?1:smooth(elapsed/Math.min(.7,duration*.22));
        const cue=still||!next?0:smooth(1-left/Math.min(1.6,duration*.42));
        const fade=still?1:engine==='drift'?(next?1-.36*cue:1-.6*smooth(1-left/1.5)):
            (start===0?reveal*(1-smooth((elapsed-2.1)/1.32)):next?0:smooth((elapsed-.4)/1.5)*(1-smooth(1-left/1.5)));
        const w=500*canvas.width/canvas.height,u=Math.min(900,w);
        const wide=w>640;
        // Stages 3-23: continuous PV scene through intro/interlude/outro (keep drift untouched).
        if(engine!=='drift'){
            ctx.save();
            ctx.setTransform(canvas.height/1000,0,0,canvas.height/1000,canvas.width/2,canvas.height/2);
            ctx.textAlign='center';ctx.textBaseline='middle';
            const drift=sin(p*PI)**2;
            const driftVec={x:sin(t*.22)*.038*drift,y:cos(t*.18)*18*drift,z:.022*drift};
            paint(w,frozen?0:time*speed,0,time,hit,true,driftVec,1);
            const side=['sonnet','classic','dialogue','monet','stars','diorama','bloom','cappella'].includes(engine)?-1:1;
            const vertical=wide && ['monet','fume','still','sonnet','fold','dialogue'].includes(engine) && /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]+$/u.test(title);
            const width=wide?u*.96:u*1.58;
            const size=Math.min(104*zoom,width*.18);
            const label=balanced(title,vertical?Math.min(width,340):width,zoom,vertical);
            const face=Math.min(size,label.size,(wide?250:150)/label.lines.length);
            const rows=vertical?Math.max(...label.runs.map(run=>run.chars.length)):label.lines.length;
            const step=vertical?Math.min(96*zoom,420/rows,width/label.lines.length):face*1.14;
            const block=step*rows;
            const tx=wide?side*u*(engine==='cadenza'||engine==='pendolo'||engine==='still'?0:.22):0;
            const ty=(!wide?-64:engine==='sea'?-135:engine==='stars'?-90:-24)+22*(1-reveal)-cue*20;
            ctx.save();
            ctx.translate(tx,ty);
            if(wide && ['tilt','classic','claddagh'].includes(engine))ctx.rotate(engine==='tilt'?.11:-.09);
            const titleColor=faces[engine]?ink:white;
            const subColor=faces[engine]?'#5b4636':light;
            if(vertical){
                label.runs.forEach(({chars},j)=>chars.forEach((c,i)=>{
                    const x=((label.lines.length-1)/2-j)*step;
                    word(c,x,(i-(rows-1)/2)*step,step*.86,step*.94,titleColor,fade*.96);
                }));
            }else label.lines.forEach((s,j)=>word(s,0,(j-(label.lines.length-1)/2)*face*1.14,face,width,titleColor,fade*.96));
            const base=block/2+34;
            line([-width*.28,base,width*.28,base],subColor,1.4,.32*fade);
            if(!still)line([-width*.28,base,width*(.56*p-.28),base],accent,2.4,.92*fade);
            word(artist,0,base+42,Math.min(36,width*.072),width,subColor,.88*(1-cue)*fade,0,false,500);
            if(cue)word(next,0,base+42+22*(1-cue),Math.min(42,width*.086),width,titleColor,cue*.96,0,false,600);
            ctx.restore();
            ctx.restore();
            finishLayer();
            atmosphere(w,frozen?0:time*speed,hit,1);
            return;
        }
        const side=1;
        const drift=still||!score.length?0:sin(p*PI);
        const x=wide?side*u*(.46-.095*drift):0,y=(wide?-25:-145)-31*drift;
        const r=Math.min(wide?u*.34:u*.62,wide?285:196);
        ctx.save();
        ctx.setTransform(canvas.height/1000,0,0,canvas.height/1000,canvas.width/2,canvas.height/2);
        ctx.textAlign='center';ctx.textBaseline='middle';
        const sliced=['matrix','gather','fold','tilt','classic','sea','lumiere','fume','cappella','dialogue'].includes(engine);
        if(sliced){
            // Render once at output resolution before the opaque backdrop replaces it.
            tile ||= document.createElement('canvas');
            const size=Math.max(1,Math.floor(r*canvas.height/500));
            if(tile.width!==size || tile.height!==size)tile.width=tile.height=size;
            ctx.save();ctx.setTransform(1,0,0,1,0,0);
            artwork(size/2,size/2,size,size,t);
            tile.getContext('2d').drawImage(canvas,0,0,size,size,0,0,size,size);
            ctx.restore();
        }
        ctx.save();paint(w,frozen?0:time*speed,0,time);ctx.restore();
        panel(0,0,w*2,1000,night,.32);
        ctx.save();ctx.translate(x,y);
        const z=(.84+.16*reveal)*(1-.16*cue)*(1+.17*drift);
        ctx.scale(z,z);
        const fan=sin(t*.94),breath=sin(t*.56);
        const coverAt=(scale=1)=>{
            if(!sliced)return artwork(0,0,r*2*scale,r*2*scale,t);
            ctx.globalAlpha=1;
            ctx.drawImage(tile,-r,-r,2*r,2*r);
        };
        const strips=(count,horizontal,offset)=>{
            const step=2*r/count;
            repeat(count,j=>{
                const a=j*step-r,delta=offset(j,j/(count-1))*r;
                ctx.save();ctx.translate(horizontal?delta:0,horizontal?0:delta);
                if(horizontal)mask(-r,a,2*r,step-.9,coverAt);
                else mask(a,-r,step-.9,2*r,coverAt);
                ctx.restore();
            });
        };
        switch(engine){
        case 'matrix': case 'gather':
            repeat(16,j=>{
                const col=j%4,row=Math.floor(j/4),k=engine==='matrix'?.05+.04*sin(t*2+j):.16*(1-reveal)+.035*(1+fan);
                const dx=(col-1.5)*r*.5,dy=(row-1.5)*r*.5;
                ctx.save();ctx.translate(dx*k,dy*k);
                if(engine==='gather')ctx.rotate((j%2?1:-1)*k*.44);
                mask(dx-r*.25,dy-r*.25,r*.49,r*.49,coverAt);ctx.restore();
            });break;
        case 'fold': case 'tilt': case 'classic':
            ctx.rotate(engine==='classic'?-.14:engine==='tilt'?.18:0);
            strips(engine==='fold'?8:5,engine==='classic',(j,v)=>engine==='tilt'?(v-.5)*.42*fan:(j%2?1:-1)*(.065+.07*breath));break;
        case 'sea':
            ctx.translate(0,-r*.41);ctx.scale(.62,.62);coverAt();
            ctx.translate(0,1.63*r);ctx.scale(1,-.63);
            strips(20,true,(j,v)=>.064*sin(t*2+j*.82)*(1-v));
            panel(0,0,2.2*r,2*r,night,.57);break;
        case 'lumiere': case 'fume': case 'cappella':
            strips(engine==='fume'?30:13,engine!=='cappella',(j,v)=>.105*sin(j*.63+t*1.35)*(engine==='fume'?1-v:1));break;
        case 'pendolo':
            ctx.translate(0,-r*1.45);ctx.rotate(.24*fan);line([0,0,0,r*.53],light,2,.9);
            portrait(0,r*1.45,r*.94,t);break;
        case 'dialogue':
            repeat(2,j=>{
                ctx.save();
                ctx.translate((j?1:-1)*r*(.07+.05*fan),0);
                mask(-r,j?5:-r,2*r,r-5,coverAt);ctx.restore();
            });break;
        case 'monet':
            ctx.rotate(-.06);
            panel(0,0,r*1.79,r*2.38,light,.85);
            artwork(0,0,r*1.63,r*2.21,t);break;
        case 'sonnet':
            repeat(3,j=>{
                ctx.save();ctx.rotate((2-j)*-.09+.034*breath);
                ctx.translate((j-2)*r*.105,(2-j)*r*.058);
                panel(0,0,r*1.96,r*2.04,j===2?light:tint,.96);
                artwork(0,-r*.046,r*1.82,r*1.82,t);ctx.restore();
            });break;
        case 'diorama': case 'cadenza': case 'tempera':
            for(let j=4;j>0;j--){
                const a=j*.074;
                ctx.save();
                if(engine==='diorama')ctx.translate(-a*r,-a*r);
                if(engine==='tempera')ctx.rotate(a*fan);
                const size=r*(1+a*(1+.25*breath));
                ctx.strokeStyle=j%2?light:tint;ctx.globalAlpha=.8-j*.13;ctx.lineWidth=3;
                ctx.strokeRect(-size,-size,2*size,2*size);ctx.restore();
            }
            coverAt(engine==='cadenza'?.92+.08*fan:1);break;
        case 'still':coverAt();break;
        default:{
            const petals=engine==='bloom'?12:engine==='stars'?7:engine==='claddagh'?2:5;
            repeat(petals,j=>{
                ctx.save();ctx.rotate(j*tau/petals+t*.16);
                if(engine==='bloom')arc(0,-r*.78,r*.39,light,.66,2);
                else if(engine==='claddagh'){ctx.scale(1,.54);arc(0,0,r*1.31,light,.9,3);}
                else arc(0,r*(1.06+.09*sin(t+j)),r*(engine==='stars'?.031:.016),light,.9);
                ctx.restore();
            });
            portrait(0,engine==='partita'?-r*.13*breath:0,r*.87,t);
            if(engine==='drift')line([-r*1.19,r*.57,r*1.19,-r*.57],light,2,.68);
            break;}
        }
        ctx.restore();
        const tx=wide?-side*u*.46:0,ty=wide?-20:150;
        const width=wide?u*.83:u*1.68;
        const size=Math.min(110*zoom,width*.19);
        const vertical=wide && ['monet','fume','still','sonnet'].includes(engine) && /^[\p{Script=Han}]+$/u.test(title);
        const label=balanced(title,vertical?Math.min(width,350):width,zoom,vertical);
        const face=Math.min(size,label.size,(wide?280:155)/label.lines.length);
        const rows=vertical?Math.max(...label.runs.map(run=>run.chars.length)):label.lines.length;
        const step=vertical?Math.min(105*zoom,436/rows,width/label.lines.length):face*1.12;
        const block=step*rows;
        ctx.save();ctx.translate(tx,ty+28*(1-reveal)-cue*24);
        if(wide && ['tilt','classic','drift'].includes(engine))ctx.rotate(engine==='tilt'?.16:-.12);
        if(vertical){
            label.runs.forEach(({chars},j)=>chars.forEach((c,i)=>{
                const x=((label.lines.length-1)/2-j)*step;
                word(c,x,(i-(rows-1)/2)*step,step*.86,step*.94,white,fade);
            }));
        }else label.lines.forEach((s,j)=>word(s,0,(j-(label.lines.length-1)/2)*face*1.12,face,width,white,fade));
        const base=block/2+32;
        line([-width*.32,base,width*.32,base],light,1.6,.35);
        if(!still)line([-width*.32,base,width*(.64*p-.32),base],light,3,.96);
        word(artist,0,base+43,Math.min(39,width*.079),width,light,.9*(1-cue),0,false,500);
        if(cue)word(next,0,base+43+25*(1-cue),Math.min(45,width*.09),width,white,cue);
        ctx.restore();ctx.restore();
    };

    // 青山长卷。以词组排印，整段共用山水和观察点。
    if(engine==='sonnet')return scrollSonnet();
    function scrollSonnet(){
        const ink='#172f37',red='#ab3e29',paper='#f6f0df';
        const face='"STSong","Songti SC","SimSun","Noto Serif CJK SC",serif';
        const plans=new Map();
        const sections=[];
        let chapter=0,first=0;
        timeline.forEach((row,i)=>{
            const last=timeline[i-1];
            if(last && (score[i]?.group!==score[i-1]?.group || i-first>=3 || row.time-(last.cue?.end ?? last.time)>(last.cue?.end==null?6:2.5) ||
                /[。！？.!?]$/u.test(last.text) || (i>first && split(last.text || '').length>7 && split(row.text || '').length<=4 && !/^(还|又|也|却|才|仍|都|和|的|在)/u.test(row.text)))){
                first=i;chapter++;
            }
            sections.push({chapter,slot:i-first});
        });

        // Keep punctuation with its word. Prefer whole phrases either side of the fold.
        function composeLine(text,chapter,slot){
            const id=[text,chapter%3,slot].join('|');
            if(plans.has(id))return plans.get(id);
            const units=[];
            for(const word of phrases(text)){
                // Bind aspect particles and locative endings to their stems.
                if(units.length && (/^[了着过里后上们的]$/u.test(word) ||
                    /^[旧新小老每第那这]$/u.test(units.at(-1)) || /的$/u.test(units.at(-1))))
                    units[units.length-1]+=word;
                else units.push(word);
            }
            const n=split(text).length;
            const vertical=!(chapter%3===2 && slot!==2) && /^[\p{Script=Han}\p{Script=Katakana}\p{Script=Hiragana}。、，！？]+$/u.test(text) && n<=14 && (slot===0 || chapter%3===1);
            const target=n<=3?1:n<=6?2:n<=12?3:Math.min(5,Math.ceil(n/(vertical?5:11))+1);
            const groups=[];
            let start=0,at=0;
            for(let left=Math.min(target,units.length);left;left--){
                let best=Infinity,stop=units.length,len=0;
                for(let k=at;k<=units.length-left;k++){
                    len+=split(units[k]).length;
                    if(left===1 && k!==units.length-1)continue;
                    const cost=Math.abs(len-(n-start)/left)+(/^[了着过]$/u.test(units[k+1])?3:0)-(/[，。！？、,!?]$/u.test(units[k])?2:0);
                    if(cost<best){best=cost;stop=k+1;}
                }
                const raw=units.slice(at,stop).join('');
                const chars=split(raw.trim());
                if(chars.length)groups.push({str:raw.trim(),chars,start});
                start+=split(raw).length;at=stop;
            }
            const lead=groups.length>1?1:0;
            const plan={groups,n,vertical,lead};
            if(plans.size>64)plans.clear();
            plans.set(id,plan);return plan;
        }

        function printLine(text,section,x,y,scale,alpha,elapsed,span,pos,width,zoom,still){
            if(alpha<.005 || !text)return;
            const {groups,n,vertical,lead}=composeLine(text,section.chapter,section.slot);
            const corner=vertical && groups.length===2 && groups[0].chars.length===2 && groups[1].chars.length===2 && section.slot===0;
            const sizes=groups.map((g,i)=>i===lead?1:i<lead?.46:.52);
            const total=sizes.reduce((a,b)=>a+b,0)+.18*(groups.length-1);
            const longest=Math.max(1,...groups.map((g,j)=>g.chars.length*sizes[j]));
            const em=Math.min((section.slot===0?217:194)*zoom,vertical?width/total:width/longest,
                vertical?456/longest:425/total,groups.length>3?width*.43:Infinity);
            const hinge=section.chapter%3===2 && section.slot===1 && !vertical && groups.length===3 && width>640 && n<=10;
            ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
            let cursor=-total*.5;
            groups.forEach(({str,chars,start},j)=>{
                const size=em*sizes[j],offset=(cursor+sizes[j]*.5)*em;
                cursor+=sizes[j]+.18;
                const delay=span<.9 || still?0:Math.min(.38,span*.2)*start/n;
                const show=still || span<.9?1:smooth((elapsed-delay)/Math.min(.27,span*.16)+(j===0?.39:0));
                const drift=(1-show)*em*.19;
                const stagger=(j-lead)*Math.min(em*(vertical?.31:.56),width*.125,em/(groups.length-1||1));
                ctx.save();
                if(corner && j===0)ctx.translate(em*.52,-em*1.12+drift);
                else if(corner)ctx.translate(-em*.26,em*.17+drift);
                else if(hinge)ctx.translate(stagger*1.65+drift,offset);
                else ctx.translate(vertical?-offset:stagger+drift,vertical?stagger+drift:offset);
                ctx.globalAlpha=alpha*show;
                if(!still && show<1 && j===lead){
                    const z=1+.16*(1-show);
                    ctx.scale(z,z);
                }
                ctx.fillStyle=j===lead?(hinge?red:ink):'#384b4b';
                ctx.font=(j===lead?'700 ':'400 ')+size+'px '+face;
                if(vertical && !(corner && j===0)){
                    chars.forEach((c,k)=>{
                        const yy=(k-(chars.length-1)/2)*size;
                        ctx.fillText(c,0,yy,size);
                    });
                }else ctx.fillText(str,0,0,corner?em*.86:width);
                if(j===lead && chars.length){
                    const length=vertical?chars.length*size:Math.min(width,ctx.measureText(str).width);
                    const progress=clip((pos-start)/chars.length);
                    ctx.fillStyle=red;
                    if(corner){
                        ctx.fillRect(-size*.49,-length*.54,size*.95*clip(progress*2),2.4);
                        ctx.fillRect(size*.46,-length*.54,2.4,length*clip(progress*2-1));
                    }else if(vertical)ctx.fillRect(size*.6,-length*.5,2.2,length*progress);
                    else ctx.fillRect(-length*.5,size*.58,length*progress,2.2);
                }
                ctx.restore();
            });
            ctx.restore();
        }

        function frame(time,index,progress,text,next,freeze,zoom=1,speed=1,phase=0,prev='',start=0,older='',span=4){
            const row=timeline[index],cue=row?.cue;
            const part=sections[index] || {chapter:0,slot:0};
            const {slot,chapter}=part;
            const w=500*canvas.width/canvas.height;
            const u=Math.min(w,900),mobile=w<520;
            const elapsed=Math.max(0,time-start);
            const still=freeze || span<.9;
            const q=still?.5:clip(elapsed/span);
            const timed=cue?.position?.(time,start+span);
            const pos=still?Infinity:(timed?.fill ?? q)*split(text).length;
            // Start the retreat in the previous line, preserving its resting position at a cut.
            const advance=(at,before,after)=>{
                const d=Math.min(.66,(at-before)*.34,(after-at)*.34);
                return d>0?smooth((time-at)/d+.24):1;
            };
            const arrival=still?1:slot?advance(start,timeline[index-1].time,start+span):smooth(elapsed/Math.min(timed?.26:.54,span*.31));
            const nextSection=sections[index+1];
            const breaks=nextSection && nextSection.chapter!==chapter;
            const leaveStart=cue?.end!=null ? Math.max(cue.end-.06,start+span-.24) : start+span-Math.min(.24,span*.15);
            const leave=still||!breaks?0:.78*smooth((time-leaveStart)/Math.max(.04,start+span-leaveStart));
            const dir=chapter%2?1:-1;
            const extra=cue?.extra;
            const x0=dir*u*(mobile?.055:.17);
            const y0=(extra?.length?-114:-85)+(slot?53:-27);
            const width=u*(mobile?1.31:1.03);
            const pan=still?0:Math.min(1,elapsed/Math.min(span,3.5));
            const page=chapter*710+slot*160;
            const travel=page+pan*38+(!still && nextSection && !breaks?122*advance(start+span,start,timeline[index+2]?.time??start+span+4):0);
            const last=sections[index-1];
            const world=still||!last?travel:travel-(1-arrival)*(page-last.chapter*710-last.slot*160-38);
            ctx.save();
            ctx.setTransform(canvas.height/1000,0,0,canvas.height/1000,canvas.width/2,canvas.height/2);
            ctx.textAlign='center';ctx.textBaseline='middle';
            const hit=freeze?0:accentAt(time,frame.spectrum);
            const sonnetFocus=!still && index>=0 ? sungVector(timed?.fill??q,score[index],mobile) : {x:sin(time*.2)*.03,y:0,z:.015};
            paint(w,freeze?0:time*speed,freeze?0:world*speed,time,hit,true,sonnetFocus,index<0?1:0);
            if(index>=0 && score[index]){
                if(mobile)ctx.translate(0,-66);
                if(extra?.length){ctx.translate(0,-55);ctx.scale(.86,.81);}
                const at=freeze?start+.4:time;
                spatialVerse(cameraAt(at,u,mobile),at,index,u,mobile,timed,zoom);
                ctx.restore();finishLayer();
                atmosphere(w,freeze?0:time*speed,hit,0);translation(extra);
                return;
            }
            if(!freeze && score.length){
                const rig=cameraAt(time,u,mobile);
                ctx.translate(rig.anchor,rig.altitude);ctx.rotate(rig.roll);
                const k=Math.min(mobile?.88:.92,rig.scale);
                ctx.scale(k,k);
            }
            if(!still && index>=0){
                const open=phrasing(index,elapsed,span,u,mobile);
                const scale=1+open*(mobile?.044:.063);
                // Follow the ink across the page before the next scroll enters.
                const turn=slot?-1:1;
                ctx.rotate(turn*.026*open*(2*q-1));
                ctx.translate(-sonnetFocus.x*u*.4,turn*open*(.5-q)*74);
                ctx.translate(dir*u*(mobile?.045:.077)*open,open*48*(.5-q));
                ctx.scale(scale,scale);
            }
            if(slot && prev && sections[index-1]){
                const old=sections[index-1];
                const oldY=(timeline[index-1]?.cue?.extra?.length?-114:-85)+(old.slot?53:-27)+(old.slot&&mobile?54:0);
                const ox=(old.slot?-x0:x0)-dir*u*.055;
                const tx=mobile?0:dir*u*.67;
                const ty=mobile?-270:-128;
                printLine(prev,old,ox+(tx-ox)*arrival,oldY*(1-arrival)+ty*arrival,
                    1-(mobile?.77:.65)*arrival,(1-.49*arrival)*(1-leave),1,1,Infinity,width,zoom,true);
            }
            const delay=still?0:timed?0:slot?Math.min(span*.12,.21):0;
            const move=still?0:(timed?.55:1)*(1-arrival);
            const carry=!still && !breaks && nextSection && span>=.9 && !gapAhead()
                ? advance(start+span,start,timeline[index+2]?.time??start+span+4):0;
            function gapAhead(){return cue?.end!=null && start+span-cue.end>2.5;}

            const focus=score[index]?.force??0;
            const scale=still?1:.94+.13*focus+.06*(1-pan)+.08*leave;
            const x=(slot?-x0:x0)+dir*u*((mobile?.04:.075)*move-.055*pan);
            const y=y0+(slot&&mobile?54:0)+move*22-leave*32;
            printLine(text,part,mix(x,mobile?0:dir*u*.67,carry),mix(y,mobile?-358:-128,carry),
                scale*(1-(mobile?.77:.65)*carry),(1-leave)*(1-.49*carry),elapsed-delay,span,pos,width,zoom,still);
            if(index<0 && next)word(next,0,206,Math.min(36,u*.09),1.4*u,ink,.76,0,false,400);
            ctx.restore();
            finishLayer();
            atmosphere(w,freeze?0:time*speed,hit,index<0?1:0);
            translation(extra);
        }
        Object.defineProperty(frame,'sheet',{get:()=>sheet});
        frame.music=music;frame.score=score;frame.applyAudioProfile=draw.applyAudioProfile;
        frame.order='0';frame.seconds=.54;
        frame.interlude=(t,start,end,title,artist,next,freeze,zoom,speed)=>{
            frame(t,-1,1,title,artist,freeze,zoom,speed,0,'',start,'',end-start);
        };
        return frame;
    }

    return draw;
};

