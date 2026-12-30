// Line-centred stage scores. Coordinates use a 1000-unit page height.
window.SekaiScores=function(canvas,c,mode,rows,cover){
    const [paper,ink,spot]=mode.palette.split(' ').map(v=>'#'+v);
    const kind=mode.id==='folia'?'folia':mode.engine;
    const {PI,sin,cos}=Math;
    const serif='Georgia,"Songti SC",SimSun,serif', sans='"Microsoft YaHei","PingFang SC",sans-serif';
    const clamp=v=>Math.max(0,Math.min(1,v));
    const ease=v=>{v=clamp(v);return v*v*(3-2*v);};
    const num=i=>String(i).padStart(2,'0');
    const segment=new Intl.Segmenter(undefined,{granularity:'grapheme'});
    const glyphs=s=>Array.from(segment.segment(s),g=>g.segment);
    function place(x,y,angle,draw){
        c.save();c.translate(x,y);c.rotate(angle);draw();c.restore();
    }
    function rect(x,y,w,h,color,a=1){
        c.fillStyle=color;c.globalAlpha=a;c.fillRect(x,y,w,h);
    }
    function circle(x,y,r,color,a=1,stroke=0){
        c.beginPath();c.arc(x,y,r,0,2*PI);c.globalAlpha=a;
        if(stroke){c.lineWidth=stroke;c.strokeStyle=color;c.stroke();}
        else{c.fillStyle=color;c.fill();}
    }
    function clip(x,y,w,h,fn){
        c.save();c.beginPath();c.rect(x,y,w,h);c.clip();fn();c.restore();
    }
    function type(str,x,y,em,max,color=ink,a=1,align='center',face=serif){
        if(!str||max<=0)return;
        c.textAlign=align;c.fillStyle=color;c.globalAlpha=clamp(a);
        c.font='600 '+em+'px '+face;
        const natural=c.measureText(str).width;
        if(natural>max*1.12)c.font='600 '+(em*max/natural*1.08)+'px '+face;
        c.fillText(str,x,y,max);
    }
    function chunks(g,count){
        count=Math.min(g.length,count);
        const breaks=[0];
        for(let k=1;k<count;k++){
            let at=Math.ceil(k*g.length/count);
            if(/[，。、！？：；…,.!?]/u.test(g[at]))at++;
            if(/[a-z]/i.test(g[at])&&/[a-z]/i.test(g[at-1])){
                const space=g.findIndex((ch,j)=>ch===' '&&j>breaks[k-1]&&Math.abs(j-at)<=2);
                if(space>=0)at=space+1;
            }
            breaks.push(Math.min(g.length-count+k,Math.max(at,breaks[k-1]+1)));
        }
        return breaks.map((a,i)=>g.slice(a,breaks[i+1]));
    }
    let profile;
    function frame(time,index,progress,text,next,frozen,zoom=1,speed=1,phase=0,prev='',start=0,older='',span=4){
        const w=1000*canvas.width/canvas.height,h=w/2,small=w<1000;
        const row=rows[index],intro=index<0,still=frozen||span<.58;
        const i=Math.max(0,index),dir=i%2?-1:1;
        const line=j=>intro?'':rows[i+j]?.text||'';
        const q=still?1:clamp(row?.cue?.position?.(time,start+span)?.fill??(time-start)/span);
        const u=still||intro?1:clamp(progress+progress*(1-progress)*.5*(speed-1));
        const enter=ease(u),back=1-enter;
        const g=glyphs(text),n=g.length,head=Math.min(n-1,Math.floor(q*n));
        const aux=intro?[next]:(row?.cue?.extra||[]).filter(s=>s!==text).slice(0,2);
        const beat=still?0:frame.spectrum?.()?.bass??profile?.bass[Math.floor(time*profile.fps)]??0;
        const page=num(i+1),wide=w*.84;
        const em=Math.min(142*zoom,wide/Math.max(1,n));
        let caption=ink,subY=745;
        c.save();c.setTransform(canvas.height/1000,0,0,canvas.height/1000,0,0);
        c.textBaseline='middle';rect(0,0,w,1000,paper);
        function verse(x,y,width,size,align='center',color=ink,face=serif){
            const lines=chunks(g,Math.min(4,Math.ceil(n*size*.66/width)));
            const font=Math.min(size,290/lines.length,width/Math.max(...lines.map(l=>l.length)));
            lines.forEach((l,k)=>type(l.join(''),x,y+(k-(lines.length-1)/2)*font*1.19,font,width,color,1,align,face));
        }
        function cells(maxCols,space,paint){
            const count=Math.min(n,maxCols), nr=Math.ceil(n/count);
            const parts=chunks(g,nr);
            const d=Math.min(140*zoom,space/Math.max(...parts.map(a=>a.length)),367/nr);
            let at=0;
            parts.forEach((run,r)=>run.forEach((ch,j)=>paint(ch,at++,h+(j-(run.length-1)/2)*d,458+(r-(nr-1)/2)*d,d)));
        }
        switch(kind){
        case 'drift':{
            const pw=wide*.88;
            place(h,454,-dir*.042,()=>{
                rect(-pw/2,-219,pw,438,'#dcceb4');
                type(prev,0,0,62,pw*.83);
            });
            place(h+dir*w*.16*back,457,dir*(.025+back*.13),()=>{
                rect(-pw/2,-210,pw,420,'#fffaf0');
                rect(-pw*.39,-210,1,420,spot,.33);
                for(let k=0;k<5;k++)rect(-pw*.44,-144+k*72,pw*.88,1,ink,.16);
                type(page,-pw*.44,-174,24,90,spot,1,'left');
                verse(0,0,pw*.86,96*zoom);
                const fold=42+back*83;
                c.globalAlpha=1;c.fillStyle=spot;c.beginPath();
                c.moveTo(pw/2-fold,210);c.lineTo(pw/2,210-fold);c.lineTo(pw/2-fold,210-fold);c.fill();
            });break;
        }
        case 'matrix':
            rect(0,225,w,3,spot);
            type(page,w*.08,190,45,100,spot,1,'left','monospace');
            type(next,w*.92,190,30,w*.58,ink,.65,'right',sans);
            cells(small?6:12,wide,(ch,j,x,y,d)=>{
                rect(x-d*.48,y-d*.47,d*.96,d*.94,'#283136');
                const phase=clamp(u*1.65-j/n*.65);
                place(x,y,0,()=>{
                    c.scale(1,Math.abs(cos(phase*PI)));
                    type(phase<.5?prev[j]||'–':ch,0,0,d*.79,d*.86,j===head?spot:ink,1,'center',sans);
                });
                rect(x-d*.48,y,d*.96,2,paper);
            });break;
        case 'folia':{
            const R=Math.min(w*.35,282);
            circle(h,412,R,spot,.93);
            circle(h+R*(.49+back*.57+q*.12),380,R,paper);
            rect(w*.08,490,wide,2,ink,.45);
            if(small&&n>10){
                rect(w*.05,304,w*.9,320,paper,.9);
                verse(h,462,wide,72*zoom);break;
            }
            const d=Math.min(110*zoom,wide/n);
            g.forEach((ch,j)=>{
                const a=((j+.5)/n-.5)*PI;
                const y=490-94*cos(a)*sin(q*PI)-back*80*sin(a);
                const x=h+(j-(n-1)/2)*d;
                circle(x,y,d*.56,paper);
                type(ch,x,y,d*.88,d,ink);
            });break;
        }
        case 'sonnet':{
            const begin=intro?0:Math.floor(i/4)*4,slot=i%4;
            if(small){
                type(num(begin/4+1),h,217,116,w*.7,spot);
                rect(w*.12,293,w*.76,2,ink);
                for(let k=0;k<4;k++){
                    const y=350+k*96;
                    if(k===slot)verse(h,y,wide,Math.min(58*zoom,wide*1.6/n));
                    else type(rows[begin+k]?.text,h,y,30,wide,ink,.54);
                }
                break;
            }
            place(w*.05-back*w*.17,0,0,()=>{
                type(num(begin/4+1),0,422,Math.min(460,w*.28),w*.34,spot,.92,'left');
                rect(w*.34,202,2,504,ink);
                for(let k=0;k<4;k++){
                    const active=k===slot, y=280+k*116;
                    if(active)rect(w*.34,y-28,8,56,spot);
                    type(active?text:rows[begin+k]?.text,w*.39,y,(active?74*zoom:38),w*.51,ink,active?1:.48,'left');
                }
            });break;
        }
        case 'tempera':{
            const shot=n<5?0:1+i%3;
            if(small&&n>10){
                rect(0,0,w,297,spot);
                type(g[0],h,193,172,w*.76,paper);
                verse(h,478,wide,84*zoom,'center',ink,sans);
                break;
            }
            if(!shot){
                circle(h,448,222+back*80,spot);
                type(text,h,450,Math.min(360,270*zoom),wide,paper);
            }else if(shot===1){
                rect(0,0,w*.43,1000,spot);caption=paper;
                type(g[0],w*.215,445,435*zoom,w*.39,paper);
                const parts=chunks(g.slice(1),small?3:2);
                parts.forEach((p,k)=>type(p.join(''),w*.47,455+(k-(parts.length-1)/2)*124+back*(k+1)*43,115*zoom,w*.48,ink,1,'left',sans));
                caption=ink;rect(0,694,w,142,paper);
            }else if(shot===2){
                place(h,456,-.088,()=>{
                    rect(-w,-183,w*2,366,ink);
                    const parts=chunks(g,2);
                    parts.forEach((p,k)=>type(p.join(''),(k?1:-1)*w*(.11+back*.25),k?77:-77,146*zoom,w*.62,paper,1,'center',sans));
                });
            }else{
                rect(0,100,w,248,spot);
                type(prev,h,227,166,w*.94,paper,.73);
                clip(0,349,w*enter,360,()=>verse(w*.08,506,wide,164*zoom,'left',ink,sans));
            }break;
        }
        case 'lumiere':{
            const chorus=['chorus','peak'].includes(row?.section);
            const x=h+dir*back*w*.28,beam=w*(chorus?.58:.39)+beat*34;
            const glow=c.createLinearGradient(0,70,0,730);
            glow.addColorStop(0,'#fff1d8');glow.addColorStop(1,'#c8653700');
            c.beginPath();c.moveTo(x-28,0);c.lineTo(x+28,0);c.lineTo(h+beam,730);c.lineTo(h-beam,730);c.fillStyle=glow;c.globalAlpha=.55;c.fill();
            rect(h-beam*.68,658,beam*1.36,4,spot);
            clip(h-beam*1.25,0,beam*2.5,800,()=>verse(h,488,wide,chorus?152*zoom:105*zoom));
            rect(0,0,w*.48*back,1000,paper);rect(w-w*.48*back,0,w*.48*back,1000,paper);break;
        }
        case 'classic':
            rect(w*.06,215,w*.88,464,'#121014');
            type(prev,h,252,34,wide,ink,.46);
            type(next,h,641,34,wide,ink,.46);
            rect(w*.06,207,w*.88,7,spot);rect(w*.06,684,w*.88,7,spot);
            cells(small?6:11,wide,(ch,j,x,y,d)=>{
                const drop=1-ease((u-j/n*.42)/.58);
                place(x,y-drop*d*.77,0,()=>{
                    rect(-d*.46,-d*.47,d*.92,d*.94,j===head?spot:'#483e3a',1-drop);
                    rect(-d*.46,d*.4,d*.92,d*.06,ink,.25*(1-drop));
                    type(ch,0,0,d*.77,d*.82,j===head?paper:ink,1-drop);
                });
            });break;
        case 'cadenza':{
            const split=chunks(g,3),offset=split[0].length;
            const focus=split.findIndex((_,j)=>head<Math.ceil(n*(j+1)/split.length));
            for(let k=0;k<5;k++)rect(w*.08,390+k*39,wide,1,spot,.28);
            split.forEach((p,k)=>{
                const hot=n<3?k===0:k===1;
                type(p.join(''),hot?h:k?w*.89:w*.11,hot?464:k?640:282,hot?179*zoom:64*zoom,hot?wide*(1-.42*back):w*.68,k===focus?ink:spot,k===focus?1:.78,hot?'center':k?'right':'left');
            });
            place(w*.09,470,-.2,()=>{
                circle(0,0,23,spot,1,4);circle(0,0,7,spot);
                rect(20,-98,4,100,spot);
            });
            if(split[1])rect(h-108,574,216*clamp((n*q-offset)/split[1].length),4,spot);
            for(let j=0;j<split.length;j++)circle(h+(j-1)*35,212,j===focus?9:5,j===focus?ink:spot);break;
        }
        case 'partita':{
            const parts=chunks(g,Math.min(4,Math.ceil(n/3)));
            if(small){
                parts.forEach((a,k)=>{
                    const left=w*(.08+.07*k),y=302+k*88+back*42;
                    rect(left,y+34,w-left,10,spot,.72);
                    type(a.join(''),left,y,60*zoom,w-left-28,ink,1,'left');
                });
                break;
            }
            const cw=wide/parts.length;
            let off=0;
            parts.forEach((part,k)=>{
                const x=w*.08+k*cw,y=542-k*61+back*65;
                const lit=clamp((n*q-off)/part.length);
                rect(x,y+63,cw,606-y,spot,.13);
                rect(x,y+63,cw*lit,6,spot);
                type(part.join(''),x+cw/2,y,85*zoom,cw*.92,ink,.6+.4*lit);
                off+=part.length;
            });break;
        }
        case 'fume':{
            const d=Math.min(w*.154,170);
            if(small&&n>10&&!/[a-z]{2}/i.test(text)){
                const runs=chunks(g,Math.ceil(n/9));
                runs.forEach((p,k)=>{
                    const x=h+((runs.length-1)/2-k-back)*d,sz=Math.min(56,wide/runs.length);
                    rect(x+d*.5,188,1,502,ink,.34);
                    p.forEach((ch,j)=>type(ch,x,222+j*sz,sz*.9,d*.83));
                });
                rect(h+Math.min(w*.43,runs.length*d/2),188,5,490*q,spot);
                break;
            }
            clip(0,143,w,562,()=>{
                for(let k=-4;k<=4;k++){
                    const str=k?line(k):text;if(!str)continue;
                    const x=h-(k+back)*d,letters=k?glyphs(str):g;
                    if(/[a-z]{2}/i.test(str)){
                        place(x,423,PI/2,()=>type(str,0,0,k?32:53,475,ink,k?.45:1));continue;
                    }
                    const size=Math.min(64*zoom,488/letters.length,d*.84);
                    rect(x+d*.48,162,1,510,ink,.23);
                    letters.forEach((ch,j)=>type(ch,x,195+j*size,size*.89,d*.82,!k&&j===head?spot:ink,k?.35:1));
                    if(!k)rect(x-size*.63,168,3,Math.min(494,letters.length*size)*q,spot);
                }
            });break;
        }
        case 'tilt':{
            const parts=chunks(g,Math.min(3,Math.ceil(n/4)));
            place(h,449,dir<0?-.096:0,()=>{
                c.transform(1,0,dir*.16,1,0,0);
                parts.forEach((p,k)=>{
                    const s=k%2?-1:1;
                    const reveal=ease(u*1.8-k*.39);
                    const x=-s*w*.105,y=(k-(parts.length-1)/2)*137;
                    rect(x-w*.29,y+60,w*.58*reveal,5,ink);
                    type(p.join(''),x-(1-reveal)*w*.2,y,132*zoom,w*.64,k%2?spot:ink,reveal,'center',sans);
                });
            });break;
        }
        case 'claddagh':{
            const rx=w*.375,ry=Math.min(215,w*.29);
            c.beginPath();c.ellipse(h,452,rx,ry,0,0,2*PI);c.lineWidth=2;c.strokeStyle=spot;c.stroke();
            if(n>12&&small){
                verse(h,447,w*.67,47*zoom);
                const a=q*2*PI;
                circle(h-rx*cos(a),452+ry*sin(a),10,spot);break;
            }
            const d=Math.min(98*zoom,rx*1.65/n,ry*.61);
            g.forEach((ch,j)=>{
                const a=((j+.5)/n-.5)*2.21+back*.84;
                place(h+rx*sin(a),452+ry*cos(a),-.38*a,()=>{
                    circle(0,0,d*.59,paper);type(ch,0,0,d,d,j===head?spot:ink);
                });
            });
            
            type(next,h,452-ry,36,w*.55,ink,.6);
            type(page,h,453,66,120,spot);break;
        }
        case 'monet':{
            const side=Math.min(small?250:418,w*.32),x=small?h-side/2:w*.09,y=small?149:450-side/2;
            rect(x-12,y-12,side+24,side+24,spot,.72);
            if(cover?.naturalWidth){
                const s=Math.min(cover.naturalWidth,cover.naturalHeight);
                c.globalAlpha=1;c.drawImage(cover,(cover.naturalWidth-s)/2,(cover.naturalHeight-s)/2,s,s,x,y,side,side);
            }else{
                rect(x,y,side,side,'#335f5d');
                circle(x+side*.5,y+side*.5,side*.37,paper);
                circle(x+side*.5,y+side*.5,side*.12,spot);
            }
            const left=small?h:x+side+w*.064;
            for(let k=-1;k<=1;k++){
                if(!k&&small&&n>10){verse(h,531,wide,Math.min(46,wide*1.6/n),'center',ink,sans);continue;}
                type(k?line(k):text,left,(small?531:448)+(k+back)*(small?81:120),k?37:76*zoom,small?wide:w*.92-left,ink,k?.38:1,small?'center':'left',sans);
            }break;
        }
        case 'cappella':{
            clip(0,162,w,543,()=>{
                for(let k=-2;k<=0;k++){
                    const str=k?line(k):text;if(!str)continue;
                    const right=(i+k)%2;
                    const len=Math.min(w*.75,Math.max(185,str.length*62+98));
                    const x=right?w*.93-len:w*.07,y=610+(k+back)*171;
                    const col=right?spot:'#384961';
                    circle(right?x+len+18:x-18,y+55,10,col,k?.6:enter);
                    c.globalAlpha=k?.62:enter;c.beginPath();c.roundRect(x,y-64,len,128,[43,43,right?3:43,right?43:3]);c.fillStyle=col;c.fill();
                    const runs=chunks(glyphs(str),small&&str.length>9?2:1);
                    runs.forEach((s,j)=>type(s.join(''),x+len/2,y+(j-(runs.length-1)/2)*48,runs.length>1?43:k?44:59*zoom,len-52,right?paper:ink,k?.75:enter,'center',sans));
                }
            });break;
        }
        case 'diorama':{
            for(let k=4;k>=0;k--){
                const s=(k+enter)*.156+.435;
                const x=h-w*.42*s,y=446-192*s;
                rect(x,y,w*.84*s,384*s,k%2?spot:'#32637b',.94);
                rect(x+7,y+7,w*.84*s-14,384*s-14,paper);
            }
            type(next,h,285,28,w*.42,spot,.72);
            rect(w*.13,650,w*.74*q,4,spot);
            verse(h,459,w*.47,Math.min(85*zoom,185));
            break;
        }
        case 'still':
            verse(h,452,wide,Math.min(82*zoom,small?54:82));
            caption=spot;subY=685;break;
        case 'stars':{
            for(let k=0;k<3;k++){
                c.globalAlpha=.26;c.strokeStyle=spot;c.lineWidth=1;
                c.beginPath();c.ellipse(h,408,w*(.22+.15*k),245+k*93,-.13,0,PI*2);c.stroke();
            }
            const pts=[[.11,309],[.29,202],[.47,310],[.67,225],[.9,334]];
            const from=i%4;
            pts.forEach(([x,y],k)=>{
                if(k){
                    const [a,b]=pts[k-1];
                    c.beginPath();c.moveTo(a*w,b);c.lineTo(x*w,y);
                    c.strokeStyle=spot;c.globalAlpha=.49;c.lineWidth=2;c.stroke();
                }
                circle(x*w,y,5,ink);type(num(i-from+k+1),x*w,y-28,21,70,spot);
            });
            const [a,b]=pts[from],[x,y]=pts[from+1];
            circle((a+(x-a)*q)*w,b+(y-b)*q,18+beat*7,spot,1,2);
            verse(h,506+back*24,wide,112*zoom);break;
        }
        case 'fold':{
            const parts=chunks(g,Math.min(6,Math.max(3,Math.ceil(n/4)))),d=wide/parts.length;
            parts.forEach((p,k)=>{
                const open=ease(u*1.8-k/parts.length*.8),x=w*.08+k*d;
                const y=214+(k%2?23:0);
                rect(x,y,d*open,470,k%2?spot:ink);
                const s=Math.min(d*.75,395/p.length,93*zoom);
                clip(x,y,d*open,470,()=>p.forEach((ch,j)=>type(ch,x+d*.5,y+231+(j-(p.length-1)/2)*s,s*.89,d*.8,k%2?ink:spot)));
            });break;
        }
        case 'sea':{
            const baseline=489+sin(q*PI)*14;
            rect(0,baseline,w,520,'#0a222e');
            if(small&&n>11){
                verse(h,344,wide,58*zoom);
            }else type(text,h,baseline-em*.63-back*64,em,wide);
            for(let k=0;k<12;k++){
                const dh=(small&&n>11?105:em)/10;
                clip(0,baseline+k*dh,w,dh,()=>{
                    place(h+sin(q*7+k*.8)*k*1.6,baseline,0,()=>{
                        c.scale(1,-.83);
                        if(small&&n>11)verse(0,-134,wide,58*zoom,'center','#296279');
                        else type(text,0,-em*.63-back*64,em,wide,spot,.52-k*.04);
                    });
                });
            }
            rect(w*.08,baseline,wide,2,spot);break;
        }
        case 'dialogue':{
            const divide=h+dir*back*w*.1;
            rect(divide,0,w,1000,ink);
            for(const left of [true,false]){
                const active=left===(dir===1),x=left?divide/2:(divide+w)/2;
                const tone=left?ink:paper;
                type(left?'I':'II',x,241,57,w*.21,tone,.72);
                if(active)verse(x,467,w*.38,92*zoom,'center',tone);
                else type(prev||next,x,510,44,w*.36,tone,.6);
            }
            rect(0,704,w,136,paper);
            const handover=dir===1?divide*.5:(w+divide)/2;
            rect(handover-w*.13,649,w*.26*q,4,dir===1?spot:paper);break;
        }
        case 'gather':{
            cells(small?5:9,wide,(ch,j,x,y,d)=>{
                const direction=j%2?1:-1;
                const swap=1-ease((u-.24*j/n)/.76);
                place(x+direction*d*swap,y+direction*d*.56*sin(swap*PI),0,()=>{
                    rect(-d*.48,-d*.48,d*.96,d*.96,j===head?spot:ink,.96);
                    type(ch,0,0,d*.76,d*.85,paper,1-swap*.6,'center',sans);
                });
            });break;
        }
        }
        aux.forEach((s,k)=>type(s,h,subY+40*k,Math.min(33,w*.048),wide,caption,k?.69:.9,'center',sans));
        c.restore();
    }
    frame.seconds=.46;
    frame.applyAudioProfile=data=>{frame.music=profile=data;};
    frame.interlude=(t,start,end,title,artist,next,freeze,zoom,speed)=>
        frame(t,-1,1,title,artist,freeze,zoom,speed,0,'',start,'',Math.max(.1,end-start));
    return frame;
};
