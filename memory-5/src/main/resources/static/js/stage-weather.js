// One reusable surface. All motion samples the playback clock, including seeks.
window.SekaiWeather = (() => {
    // material, horizon or canopy edge, light source x, wind
    const scenes = {
        disc:[1,.63,.79,.74], sea:[1,.65,.68,.79], bloom:[1,.695,.22,.44],
        dialogue:[1,.625,.51,.32], cappella:[1,.735,.18,.38], tempera:[8,.48,.22,.74],
        still:[1,.77,.43,.23], claddagh:[1,.706,.07,.63],
        drift:[2,.51,.2,.64], lumiere:[8,.55,.47,.89], fume:[2,.56,.34,.33], tilt:[3,.56,.7,.64],
        monet:[3,.39,.13,1], cadenza:[9,.38,.57,.56], sonnet:[3,.743,.22,.49],
        partita:[4,.62,.91,.83], diorama:[10,.53,.52,1], fold:[2,.84,.46,.76],
        stars:[5,.75,.19,.53], gather:[4,.66,.76,.51],
        matrix:[6,.568,.51,1], pendolo:[9,.77,.5,.77], classic:[7,.65,.429,1]
    };
    const fragment = `
    precision highp float;
    uniform sampler2D photo, field, relief, letters, typography, glyphDepth;
    uniform bool typeset;
    uniform bool spatial;
    uniform float aspect,plane,stage;
    uniform vec4 view, sound, mood;
    uniform vec4 scene, crop;
    uniform float clock, cut;
    varying vec2 uv;
    float n(vec2 p){vec2 f=fract(p); return texture2D(field,(floor(p)+f*f*(3.-2.*f)+.5)/256.).r;}
    float weather(vec2 p){
        return .55*n(p)+.28*n(p*2.13+9.)+.12*n(p*4.47)+.05*n(p*9.2);
    }
    float bell(float x){return exp(-x*x);}
    void main(){
        float kind=scene.x, h=scene.y, lamp=scene.z, t=clock*scene.w;
        vec2 p=crop.xy+uv*crop.zw;
        vec2 sourceUV=p;
        float depth=0.;
        if(spatial){
            // Reproject from the near plane towards the horizon. Prefer the nearest surface.
            vec2 shift=view.xy;
            for(int i=0;i<8;i++){
                float slice=1.-float(i)/8.;
                vec2 query=sourceUV+shift*(slice-.34);
                float sampled=texture2D(relief,query).r;
                if(sampled>=slice-.125){
                    depth=sampled;
                    break;
                }
            }
            p=sourceUV+shift*(depth-.34);
            depth=texture2D(relief,p).r;
            // pv35. Move the surfaces themselves in source space, pin the horizon.
            if(stage==12. || stage==14. || stage==11. || stage==20.){
                float field=smoothstep(.28,.82,depth);
                float gust=sin(13.*p.x+6.*p.y-clock*1.17)+.41*sin(23.*p.x-clock*2.17);
                float bend=(stage==11. || stage==20.)?1.-smoothstep(.3,.93,p.y):smoothstep(h,h+.27,p.y);
                p.x+=.008*field*bend*gust;
                p.y+=.002*field*bend*gust*gust;
            }else if(stage==4. || stage==16. || stage==18. || stage==21. || stage==22.){
                float distanceToBank=max(0.,p.y-h);
                float swell=sin(14./(.3+distanceToBank)+clock*1.23+sin(18.*p.x));
                p.y+=distanceToBank*.017*swell;
                p.x+=distanceToBank*.009*sin(35.*p.x-clock+swell);
            }else if(stage==5. || stage==10. || stage==13. || stage==23.){
                float cloud=(1.-smoothstep(.07,.42,depth))*(1.-smoothstep(h-.38,h-.14,p.y));
                p.x+=.022*cloud*sin(clock*.16+3.*p.y);
                p.y+=.006*cloud*cos(clock*.23+p.x*5.);
            }
            p=clamp(p,.001,.999);
        }

        float x=p.x, y=p.y;
        float ground=smoothstep(h-.04,h+.14,y);
        float sky=1.-smoothstep(h-.19,h-.015,y);
        if(kind==3.)sky*=.3;
        if(kind==4.)sky*=.56;
        float gain=1.;
        vec3 light=vec3(0.);
        vec3 sun=vec3(1.,.77,.48);
        vec2 wind=vec2(1.,.28)*t;
        // Independent advection of cloud cover and its shadow on the land.
        if(kind==4. || kind==5. || kind==1. || kind==3.){
            vec2 pos=p*vec2(7.,5.);
            float veil=weather(pos-wind*.36);
            float mist=smoothstep(.35,.71,veil);
            if(kind==5.){
                vec2 axis=vec2(.58,1.29), q=p-axis;
                float a=.052*sin(.105*t)*sky;
                p=axis+mat2(cos(a),sin(a),-sin(a),cos(a))*q;
                float dust=weather(vec2(x*5.,y*12.)-wind*.46);
                gain-=sky*mist*.34;
                light+=sky*vec3(.21,.26,.34)*smoothstep(.4,.78,dust)*(.45+.55*mist);
            }else{
                float bank=weather(vec2(x*4.,y*19.)-wind*.52);
                if(spatial)bank=mix(.45,bank,.38);
                p.x+=sky*(kind==1.?.22:1.)*(.025*sin(t*.30)+.013*(bank-.5));
                gain+=sky*(mist-.5)*(spatial?.095:.23);
                light+=sky*vec3(.066,.078,.10)*smoothstep(.4,.71,bank);
                if(kind==4. || kind==3.){
                    float shade=weather(vec2(5.*x,12.*y)-wind*.63);
                    gain+=(smoothstep(.29,.7,shade)-.56)*.37*ground;
                    light+=sun*bell((y-h+.015)*13.)*smoothstep(.36,.68,bank)*.13;
                }
            }
        }
        if(kind==1.){
            // Shore masks exclude trees, sand, rock shelves and the pier.
            float edge=h;
            if(h>.73 && h<.74)edge-=.147*(x-.48);
            float water=smoothstep(edge,edge+.016,y);
            if(h>.69 && h<.7)water*=(1.-smoothstep(.64,.85,x))*(1.-smoothstep(.94-.13*x,.966-.13*x,y));
            if(h>.73 && h<.74)water*=smoothstep(.74-.13*x,.8-.13*x,y);
            if(h>.74 && h<.75)water*=smoothstep(.34,.55,x)*(1.-smoothstep(.76+.26*x,.81+.26*x,y));
            if(h<.628)water*=1.-smoothstep(.9,.937,x);
            if(h>.76)water*=1.-smoothstep(.87,.95,y);
            float d=max(.015,(y-edge)/(1.-edge));
            vec2 world=vec2((x-.5)*12.,-9.)/(d+.17);
            float swell=sin(world.y+t*2.5+world.x*.42);
            float chop=sin(world.y*2.15-world.x*.7+t*3.8);
            float crest=weather(world*vec2(1.8,2.6)+vec2(t,-t*3.1));
            float slope=.37*swell+.22*chop+1.6*(crest-.5);
            float amplitude=water*sqrt(d)*min(1.,abs(scene.w)*1.5);
            p.y+=amplitude*.021*slope;
            p.x+=amplitude*.006*(chop+swell);
            float path=bell((x-lamp+.054*slope)/(.028+.105*d));
            float sparkle=smoothstep(.40,.86,slope);
            light+=amplitude*(sun*path*(.09+.86*sparkle)+vec3(.18,.21,.23)*sparkle);
            gain+=amplitude*slope*.32;
            if(spatial){
                // Two crossing swells and a shorter capillary component in sea-plane coordinates.
                float z=1./(.24+d);
                vec2 sea=vec2((x-.5)*9.,-6.)*z;
                vec2 normal=vec2(0.);
                float wave=0.;
                for(int j=0;j<5;j++){
                    float k=float(j);
                    float freq=.68*exp2(.77*k);
                    float a=.41*sin(1.78*k+.7);
                    vec2 dir=vec2(sin(a),cos(a));
                    float angle=dot(sea,dir)*freq+sqrt(9.81*freq)*t*.77+2.3*k;
                    float amp=.49*exp(-.39*k);
                    wave+=amp*sin(angle);
                    normal+=dir*amp*cos(angle);
                }
                float rough=crest-.5;
                normal+=vec2(rough,.46*rough);
                float crestLine=smoothstep(.44,.93,wave+rough*.33);
                float strength=amplitude*(.82+.22*sound.x);
                p.y+=strength*.022*wave;
                p.x+=strength*.019*normal.x;
                vec2 ref=vec2(p.x+.067*normal.x,edge-.09-.28*d+.11*normal.y);
                vec3 skyColor=texture2D(photo,clamp(ref,.01,.99)).rgb;
                float spec=pow(max(0.,1.-abs(normal.y-.24+rough)*1.65),9.);
                float streak=bell((x-lamp+.18*normal.x)/(.021+.076*d));
                light+=strength*(skyColor*(.10+.23*crestLine)+sun*spec*streak*(1.45+sound.z));
                gain+=strength*(.22*normal.y-.13);
            }

        }
        if(kind==2. || kind==3.){
            float gust=sin(x*11.+y*4.-t*2.6)+.56*sin(26.*x-4.*t+y*7.);
            float fine=n(p*vec2(98.,37.)-wind*2.);
            if(kind==3.){
                float blades=smoothstep(h,.97,y);
                if(spatial)blades*=.22+1.1*depth;
                float bend=.009*gust+.004*sin(x*218.+t*5.+fine);
                p.x+=blades*bend;
                p.y+=blades*(.003*gust+.005*(fine-.5));
                gain+=blades*(gust*.087+.15*(fine-.5));
            }else{
                float canopy=1.-smoothstep(.05,h,y);
                if(spatial)canopy*=.31+1.35*depth;
                p.x+=canopy*(.004*gust+.002*(fine-.5));
                p.y+=canopy*.0017*sin(x*43.+t*3.);
                float leaf=weather(vec2(x*15.-y*4.,y*8.)-wind*.88);
                float rays=weather(vec2((x-lamp)*(12.-y*6.)+y*2.,t*.36));
                light+=sun*(.055+.15*leaf)*smoothstep(.42,.75,rays)*(.7+.3*canopy);
                gain+=(.42*leaf-.21)*(.5+ground);
            }
        }
        if(kind==6.){
            // Light from passing carriages falls across the platform in perspective.
            vec2 q=vec2(x-lamp,y-h);
            float r=length(q*vec2(1.,.62));
            float u=1./(.07+r);
            float train=fract(t*.146+.29);
            float sweep=bell((train-.5)*4.8);
            float windows=smoothstep(.24,.49,sin(6.*u-t*14.));
            float side=smoothstep(.01,.26,abs(q.x));
            float band=bell((q.y-.17*abs(q.x))/(.025+.42*r));
            float railGlow=bell((q.y+.06)/(.04+.18*r))*smoothstep(.2,.8,sin(u*3.2-t*6.5));
            light+=mix(vec3(.36,.7,1.),sun,step(.7,h))*sweep*
                (.42*band*side*(.22+.78*windows)+.24*bell((r-.55*train)*8.))+vec3(.22,.68,.84)*railGlow*(.08+.12*sound.x);
            gain+=.24*sweep*windows*ground;
        }
        if(kind==7.){
            // Dual-layer slanted rain and passing headlights, reflected on wet pavement.
            vec2 street=vec2(x-lamp,y-h);
            float wet=smoothstep(0.,.26,street.y-abs(street.x)*.39);
            float puddles=n(p*vec2(25.,165.)+vec2(0.,t*1.1));
            float ripple=sin(p.x*95.+p.y*140.-t*6.5)*.5+.5;
            float car=fract(.155*t);
            float beam=bell((car-.54)*5.);
            light+=sun*beam*(.31*bell((x-.22-.55*car)*6.)+.52*wet*puddles)+vec3(.61,.51,.35)*wet*ripple*(.06+.1*sound.y);
            vec2 rainFar=vec2(x*510.+y*62.,y*33.-clock*12.);
            vec2 rainNear=vec2(x*260.+y*42.,y*16.-clock*16.);
            light+=vec3(.19,.22,.26)*smoothstep(.81,.99,n(rainFar))*smoothstep(.54,.84,n(rainFar*.36));
            light+=vec3(.12,.14,.16)*smoothstep(.88,.995,n(rainNear))*(.55+.45*sound.z);
        }
        if(kind==8.){
            vec2 q=p-vec2(lamp,h);
            float shaft=(q.x+.24*q.y)/(.8+abs(q.y));
            float patch=weather(vec2(shaft*7.-t*.37,y*2.));
            float frame=smoothstep(.07,.19,abs(fract(shaft*5.+.25*sin(t*.52))-.5));
            float prism=bell((shaft-.12*sin(t*.65))*4.2)*smoothstep(.45,.82,patch);
            gain+=(patch-.5)*.35-.11*(1.-frame);
            light+=sun*.18*frame*patch+vec3(.38,.78,.95)*prism*(.09+.11*sound.z);
        }
        if(kind==9.){
            float axis=lamp+.27*sin(.86*t);
            float cone=bell((x-axis)/(.1+.25*y));
            float dust=weather(vec2(x*14.-t*.22,y*11.-t*.35));
            gain+=.26*cone-.13;
            light+=sun*(.16+.1*sound.y)*cone*bell((y-h)*3.)+sun*.09*cone*smoothstep(.58,.86,dust);
        }
        if(kind==10.){
            vec2 q=p-vec2(lamp,h);
            float z=length(q*vec2(1.,.68));
            float arch=sin(2.4/(z+.08)+t*2.4+sound.x*.6);
            float streak=smoothstep(.65,.96,sin(atan(q.y,q.x)*14.+t*1.2))*smoothstep(.08,.48,z);
            gain+=.21*arch*smoothstep(.06,.26,z);
            light+=vec3(.1,.17,.22)*bell((z-.28-.15*sin(t))*10.)*smoothstep(.12,.45,abs(q.x))+vec3(.18,.52,.66)*streak*(.08+.12*sound.z);
        }
        // pv31: slope of a travelling meniscus, sampled before the lens pass.
        if(spatial){
            if(kind==7.){
                vec2 cell=uv*vec2(aspect,1.)*9.;
                cell.y-=clock*.43;
                float seed=n(floor(cell));
                vec2 d=fract(cell)-vec2(.21+.58*seed,.21+.58*n(floor(cell)+17.));
                d.y*=.76;
                float lens=(1.-smoothstep(.09,.145,length(d)))*smoothstep(.8,.99,seed);
                p+=lens*d*.125;
                light+=vec3(.26,.31,.38)*lens*.4*bell((length(d+vec2(.021,.033))-.115)*75.);
            }else if(kind==1.){
                vec2 q=(p-vec2(lamp,h))*vec2(24.,138.);
                float a=sin(q.x+q.y-clock*2.3),b=sin(q.y*.73-q.x*1.6+clock*1.73);
                float surf=smoothstep(h,h+.12,p.y)*(1.-smoothstep(.66,.96,depth));
                p+=vec2(a-b,a+b)*surf*vec2(.0015,.0022);
                light+=sun*surf*pow(max(0.,a*b),9.)*(.14+sound.w*.13);
            }else if(kind==3.||kind==4.){
                vec2 ray=vec2((x-.5)*4.,(y-h)*11.);
                float fog=0.;
                for(int j=0;j<3;j++){
                    float z=float(j)+1.;
                    float f=weather(ray*(.64+z*.24)+vec2(clock*.031*z,7.*z-clock*.009));
                    fog+=(1.-fog)*smoothstep(.38,.74,f)*.32;
                }
                light+=mix(vec3(.55,.69,.88),sun,.42)*fog*(1.-depth)*bell((y-h)*5.);
            }else if(kind==6.||kind==10.){
                vec2 q=p-vec2(lamp,h);
                float strip=bell((abs(q.x)-.89*abs(q.y))*26.);
                float flow=bell((fract(1.4/(.09+length(q))-clock*1.2)-.5)*5.);
                light+=vec3(.31,.65,.85)*strip*flow*smoothstep(.07,.24,length(q))*(.22+.28*sound.w);
            }
        }
        vec3 rgb=texture2D(photo,p).rgb;
        rgb=rgb*gain+light*(1.-rgb);
        if(spatial){
            // Ray-plane intersection with an independently tilted lyric plane.
            vec2 screen=(uv-.5)*vec2(aspect,1.);
            vec3 eyeRay=vec3(screen,1.48);
            vec3 axis=normalize(vec3(1.,0.,view.z));
            vec3 normal=normalize(vec3(-view.z,view.w,1.));
            vec3 up=cross(normal,axis);
            float distance=1.48*normal.z/dot(eyeRay,normal);
            vec3 surfacePoint=eyeRay*distance-vec3(0.,0.,1.48);
            vec2 st=vec2(dot(surfacePoint,axis)/aspect,dot(surfacePoint,up))+.5;
            float layer=plane+(1.-distance)*.63;
            float nearMask=smoothstep(layer-.055,layer+.055,depth);
            float legibility=bell((st.y-.49)*4.)*bell((st.x-.5)*2.45);
            float block=nearMask*(.75-.54*legibility)*(.68+.32*cut);
            float air=clamp(.13*(1.-depth)+.08*cut,0.,.24);
            vec3 haze=mix(vec3(.54,.65,.76),vec3(.95,.84,.67),lamp);
            // Pull focus away from the foreground during a phrase handoff or scenic interlude.
            float interlude=mood.z;
            float focal=mix(plane,.17+.12*lamp,clamp(cut+.48*interlude,0.,1.));
            float coc=smoothstep(.15,.70,abs(depth-focal))*(.0019+.0052*cut+.0022*interlude);
            vec2 blur=vec2(coc/aspect,coc)*crop.zw;
            vec3 local=texture2D(photo,p).rgb;
            if(coc>.00038){
                vec3 soft=local;
                float total=1.;
                vec2 v=vec2(.95,.31);
                for(int i=0;i<6;i++){
                    vec2 q=p+blur*v;
                    float w=1.-smoothstep(.06,.25,abs(texture2D(relief,q).r-depth));
                    vec3 sampleColor=texture2D(photo,q).rgb;
                    w*=1.+1.6*smoothstep(.72,1.,sampleColor.g);
                    soft+=sampleColor*w;total+=w;
                    v=mat2(.5,.866,-.866,.5)*v;
                }
                rgb+=(soft/total-local)*.87*gain;
            }
            // Wide highlight spill, kept behind the typography.
            vec3 spill=vec3(0.);
            for(int i=1;i<=3;i++){
                float k=float(i);
                vec2 dx=vec2(.0028*k*k/aspect,0.)*crop.zw;
                spill+=(max(texture2D(photo,p-dx).rgb-.72,0.)+
                        max(texture2D(photo,p+dx).rgb-.72,0.))/k;
            }
            rgb+=spill*vec3(.21,.134,.102)*(1.-rgb);
            rgb+=(n(gl_FragCoord.xy+floor(clock*24.)*vec2(57.,17.))-.5)*.014;
            float windowLight=bell((p.x-lamp-.23*(p.y-h)-.11*sin(t*.31))*5.);
            rgb*=1.+(.042+.055*cut+.03*interlude)*(windowLight-.36)*(1.-depth);
            float luma=dot(local,vec3(.2126,.7152,.0722));
            // P2: Chorus/Peak whip-cut directional RGB shimmer + crisp exposure pop.
            float cutFlash=mood.x;
            if(cutFlash>.008){
                vec2 chroma=vec2(.0042*cutFlash,0.)*crop.zw;
                float rShift=texture2D(photo,clamp(p+chroma,.002,.998)).r;
                float bShift=texture2D(photo,clamp(p-chroma,.002,.998)).b;
                rgb=mix(rgb,vec3(rShift,rgb.g,bShift)*gain+light*(1.-rgb),.72*cutFlash);
                rgb+=mix(sun,vec3(1.),.45)*(.085*cutFlash)*(1.-rgb);
            }
            // Cinematic PV halation on bright skies, sun rims, and beat swells.
            float halo=smoothstep(.64,.96,luma)*(.07+.08*mood.y+.07*sound.z+.05*interlude);
            rgb+=mix(sun,haze,.35)*halo*(1.-rgb);
            // Preserve highlight roll-off. Let distant ridges catch atmospheric colour.
            rgb=mix(rgb,haze,air*(.25+.46*luma));
            rgb=(rgb-.45)*1.08+.45;
            if(kind==2.||kind==3.||kind==8.||kind==4.){
                float shafts=weather(vec2((x-lamp)*(8.-y*3.4)+y*1.4,t*.21));
                float through=smoothstep(.32,.79,shafts)*(1.-depth);
                light=sun*through*(.072+sound.z*.098+.04*interlude);
                rgb+=light*(1.-rgb);
            }
            if(kind==1. && h>.64 && h<.66){
                // Sunlit sea-floor caustics and horizon shimmer for朝潮倒影.
                float ray=weather(vec2((x-lamp)*7.5+y*2.2,t*.34))*smoothstep(.15,.78,y);
                rgb+=vec3(.24,.64,.78)*smoothstep(.52,.84,ray)*(.08+.09*sound.y)*(1.-rgb);
            }
            if((kind==1. && h>.64 && h<.66)||kind==7.||kind==8.||kind==2. && h>.8){
                bool glass=kind==8.||kind==2.;
                vec2 mirror=glass?vec2(1.-st.x,st.y):vec2(st.x,1.21-st.y);
                mirror+=vec2(sin(st.y*189.+clock*3.),sin(st.x*67.-clock*2.))*(glass?.002:.007);
                vec4 reflected=texture2D(letters,mirror);
                if(typeset){
                    vec4 echo=texture2D(typography,mirror);
                    reflected=echo+reflected*(1.-echo.a);
                }
                float strength=glass?.042:(kind==7.?.1:.19)*smoothstep(.58,.74,st.y);
                rgb+=reflected.rgb*strength*(1.-rgb);
            }
            if(kind==7.)rgb*=1.-.29*bell((uv.y-.49)*3.8);
            // pv32. Lighting stays in photo coordinates as the camera moves.
            float cycle=clock*.105;
            float passage=mood.w;
            float farField=1.-smoothstep(.22,.72,depth);
            float sunlit=0.;
            vec3 colour=sun;
            if(stage==3.){
                float track=(p.y-h)-abs(p.x-lamp)*.60;
                float approach=fract(clock/13.);
                float front=approach*approach;
                sunlit=bell((track+.017)*22.)*bell((abs(p.x-lamp)-front)*11.)*sin(approach*3.14159);
                colour=vec3(.52,.83,1.);
            }else if(stage==4.){
                float moon=.24+.055*sin(cycle);
                float lane=bell((x-moon)*10.);
                float glint=n(vec2(x*44.,y*233.-clock*.86));
                sunlit=.55*lane*sky+smoothstep(h,1.,y)*lane*glint*2.;
                colour=vec3(.66,.77,1.);
            }else if(stage==5. || stage==10. || stage==13. || stage==18.){
                float drift=stage==13.?.146:stage==18.?.019:.046;
                float layerA=weather(vec2(x*4.-clock*drift,y*14.+sin(cycle)));
                float layerB=weather(vec2(x*7.+clock*drift*.54,y*25.));
                float altitude=stage==5.?.44:stage==10.?.61:stage==13.?.71:.67;
                float ridge=bell((y-altitude-.19*(layerA-.5))*5.);
                float density=smoothstep(.29,.74,layerA*.64+layerB*.36)*ridge;
                vec3 mist=stage==10.?vec3(1.,.78,.54):vec3(.85,.91,.96);
                rgb=mix(rgb,mist,density*(.16+.28*farField));
                sunlit=stage==10.?bell((x-.77+.06*sin(cycle))*5.)*ridge:0.;
            }else if(stage==6. || stage==7.){
                float billow=sin(y*5.+cycle*4.)*.03+sin(y*9.-cycle*2.)*.014;
                float edge=stage==6.?x+billow+y*.06:abs(x-.48)/(abs(y-.54)+.35);
                float fold=.5+.5*cos(34.*edge+cycle*2.);
                float sheer=stage==6.?(1.-smoothstep(.04,.24,min(x,1.-x)+billow)):bell((edge-.61-.22*sin(cycle))*12.);
                rgb=mix(rgb,vec3(.97,.96,.88),sheer*(.12+.21*fold));
                sunlit=fold*sheer;
            }else if(stage==8.){
                float road=smoothstep(.62,.94,y-abs(x-.45)*.18);
                float streetLight=.5+.5*sin(cycle*1.87);
                float reflection=bell((x-.42-.15*streetLight+.021*sin(124.*y+clock))*9.);
                sunlit=road*reflection*n(vec2(x*42.,y*168.+clock*.55))*1.5;
            }else if(stage==9. || stage==15.){
                vec2 q=vec2(x-.5,y+.15);
                float sweep=stage==9.?.31*sin(cycle*2.):.13*cos(cycle);
                float beam=bell((q.x-sweep*q.y)/(q.y*.18+.024));
                rgb*=.88+.12*beam;
                sunlit=beam*(.34+.66*farField);
            }else if(stage==11. || stage==20.){
                float gust=.036*sin(5.*y+cycle*3.1);
                float leaves=weather(vec2(12.*(x+gust)-clock*.17,y*17.));
                float dapple=smoothstep(.32,.71,leaves);
                float trunks=sin(40.*(x+gust*.23)+3.*y);
                rgb*=.91+.12*dapple+(stage==20.?.047*trunks:0.);
                sunlit=dapple*farField*.68;
            }else if(stage==12. || stage==14.){
                float field=ground*depth;
                float gust=sin(x*10.+y*13.-clock*1.34)+.5*sin(18.*y-clock*.82);
                float ripple=weather(vec2(x*23.-gust,y*61.));
                sunlit=field*smoothstep(.23,.72,ripple)*(.66+.32*gust);
                colour=stage==12.?vec3(1.,.67,.43):vec3(1.,.88,.5);
            }else if(stage==16. || stage==21. || stage==22.){
                vec2 q=vec2(x-(stage==22.?.72:.27),(y-h)*4.);
                float d=length(q);
                float angle=d*70.-clock*2.2+sin(x*18.+clock*.27);
                float wake=smoothstep(.74,1.,sin(angle))*bell((d-fract(clock*.093)*1.6)*4.);
                float crest=sin(x*31.+y*136.-clock*2.1)+sin(y*116.+clock*1.33);
                sunlit=smoothstep(h,h+.08,y)*(stage==21.?smoothstep(1.08,1.97,crest):wake)*.88;
            }else if(stage==17.){
                vec2 q=vec2(x-lamp,y-h);
                float d=length(q);
                float glint=bell((fract(.5/(d+.05)-clock*.28)-.5)*8.);
                sunlit=smoothstep(.1,.46,d)*glint*abs(q.x);
                colour=vec3(.31,.74,1.);
            }else if(stage==19.){
                float band=weather(vec2(x*3.8+cycle*.44,y*6.-cycle*.13));
                float rim=bell((y-.45+.28*sin(3.3*x+cycle*.19)-.23*band)*6.);
                colour=mix(vec3(.68,.47,.94),vec3(.25,.78,.87),band);
                sunlit=sky*rim*band;
            }else if(stage==23.){
                float afterglow=bell((y-h+.12*sin(cycle*.4))*6.);
                sunlit=afterglow*farField*(.5+.43*sin(cycle));
                colour=vec3(1.,.42,.23);
            }
            rgb+=colour*sunlit*(.19+.15*passage)*(1.-rgb);
            rgb*=1.-.052*(1.-passage)*farField;

            vec4 ink=texture2D(letters,st);
            if(any(lessThan(st,vec2(0.)))||any(greaterThan(st,vec2(1.))))ink=vec4(0.);
            float behind=1.-block*.55;
            float edgeShadow=max(
                texture2D(letters,st-vec2(.0016,.0032)).a,
                texture2D(letters,st+vec2(.0014,.0022)).a*.62
            );
            // Soft cinematic vignette on corners to frame the PV composition.
            vec2 vc=uv-.5;
            float vig=1.-dot(vc,vc)*(.28+.12*interlude);
            rgb*=vig;
            if(kind==1. && h==.65)rgb*=1.-.31*bell((uv.y-.4)*3.8);
            rgb*=1.-edgeShadow*.30*behind;
            vec3 tinted=ink.rgb*(.96+.04*local)+ink.a*light*.08;
            rgb=rgb*(1.-ink.a*behind)+tinted*behind;
            // pv38. Compare at the reprojected photo coordinate, not at screen UV.
            if(typeset && all(greaterThanEqual(st,vec2(0.))) && all(lessThanEqual(st,vec2(1.)))){
                vec4 glyph=texture2D(typography,st);
                vec4 mask=texture2D(glyphDepth,st);
                vec2 data=mask.rg/max(.001,mask.a);
                float protect=mix(1.,data.g,smoothstep(.0,.75,mask.a));
                float surface=smoothstep(data.r-.042,data.r+.042,depth);
                float foreground=max(surface,ink.a*behind);
                float visible=1.-foreground*(1.-.96*protect);
                float shade=texture2D(typography,st-vec2(.0012,.0027)).a;
                rgb*=1.-.30*shade*visible;
                rgb=mix(rgb,glyph.rgb*(.96+.04*local)+glyph.a*light*.08+rgb*(1.-glyph.a),visible);
            }
        }

        float lane=bell((uv.y-.48)*3.5);
        gl_FragColor=vec4(rgb*(1.-.045*cut*lane),1.);
    }`;
    let render;
    function create(){
        const surface=document.createElement('canvas');
        const gl=surface.getContext('webgl',{alpha:false,antialias:false,depth:false});
        if(!gl)return ()=>null;
        const program=gl.createProgram();
        function shader(type,code){
            const s=gl.createShader(type);
            gl.shaderSource(s,code);gl.compileShader(s);
            if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
            gl.attachShader(program,s);
        }
        shader(gl.VERTEX_SHADER,'attribute vec2 pos; varying vec2 uv; void main(){uv=pos*vec2(.5,-.5)+.5;gl_Position=vec4(pos,0.,1.);}');
        shader(gl.FRAGMENT_SHADER,fragment);
        gl.linkProgram(program);
        if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
        gl.useProgram(program);
        const loc=k=>gl.getUniformLocation(program,k);
        const vertex=gl.getAttribLocation(program,'pos');
        gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
        gl.enableVertexAttribArray(vertex);gl.vertexAttribPointer(vertex,2,gl.FLOAT,false,0,0);
        const scene=loc('scene'),clock=loc('clock'),crop=loc('crop'),cut=loc('cut');
        for(let i=1;i>=0;i--){
            gl.activeTexture(gl.TEXTURE0+i);
            gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
            gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
            for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,i?gl.REPEAT:gl.CLAMP_TO_EDGE);
            if(i){
                let state=1987;
                const pixels=new Uint8Array(65536);
                for(let k=0;k<pixels.length;k++){state=(Math.imul(1664525,state)+1013904223)>>>0;pixels[k]=state>>>24;}
                gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,256,256,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,pixels);
                gl.uniform1i(loc('field'),1);
            }
        }
        surface.addEventListener('webglcontextlost',e=>e.preventDefault());
        surface.addEventListener('webglcontextrestored',()=>{render=null;});
        const stage=loc('stage'),typeset=loc('typeset');
        const order='matrix bloom sonnet tempera lumiere classic cadenza partita fume tilt claddagh monet pendolo cappella diorama still stars fold sea dialogue gather'.split(' ');
        const useDepth=loc('spatial'),aspect=loc('aspect'),plane=loc('plane'),view=loc('view'),sound=loc('sound'),mood=loc('mood');
        for(const [unit,name] of [[2,'relief'],[3,'letters'],[4,'typography'],[5,'glyphDepth']]){
            gl.activeTexture(gl.TEXTURE0+unit);
            gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
            gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
            for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
            gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
            gl.uniform1i(loc(name),unit);
        }
        gl.activeTexture(gl.TEXTURE0);
        let source,depthSource,sourceComplete=false,depthComplete=false;
        return (photo,engine,t,w,h,rect,focus,layer)=>{
            if(gl.isContextLost())return null;
            if(!photo?.complete || !photo?.naturalWidth)return null;
            if(layer && (!layer.map?.complete || !layer.map.naturalWidth))return null;
            if(source!==photo || !sourceComplete){
                gl.activeTexture(gl.TEXTURE0);
                gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,photo);
                source=photo;sourceComplete=true;
            }
            const ratio=Math.min(1,1440/Math.max(w,h));
            w=Math.max(1,Math.round(w*ratio));h=Math.max(1,Math.round(h*ratio));
            if(surface.width!==w||surface.height!==h){
                surface.width=w;surface.height=h;gl.viewport(0,0,w,h);
            }
            const hasDepth=!!(layer && layer.map?.complete && layer.map?.naturalWidth);
            gl.uniform1i(useDepth,hasDepth?1:0);
            if(hasDepth){
                gl.uniform1f(stage,3+order.indexOf(engine));
                gl.uniform1f(aspect,w/h);
                gl.uniform1f(plane,layer.z);
                gl.uniform4fv(view,layer.view);
                gl.uniform4fv(sound,layer.sound);
                gl.uniform4fv(mood,layer.mood||[0,.6,0,0]);
                if(depthSource!==layer.map || !depthComplete){
                    gl.activeTexture(gl.TEXTURE2);
                    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,layer.map);
                    depthSource=layer.map;depthComplete=true;
                }
                gl.activeTexture(gl.TEXTURE3);
                gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
                gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,layer.ink);
                gl.uniform1i(typeset,layer.type?1:0);
                if(layer.type){
                    gl.activeTexture(gl.TEXTURE4);
                    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,layer.type);
                    gl.activeTexture(gl.TEXTURE5);
                    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,layer.zMap);
                }
                gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
                gl.activeTexture(gl.TEXTURE0);
            }
            gl.uniform4fv(scene,scenes[engine]);gl.uniform4fv(crop,rect);
            gl.uniform1f(clock,t);gl.uniform1f(cut,focus);
            gl.drawArrays(gl.TRIANGLES,0,3);
            return surface;
        };
    }
    return (...args)=>{
        try { render ||= create();return render(...args); }
        catch(error){console.warn('Stage weather unavailable',error);render=()=>null;return null;}
    };
})();

