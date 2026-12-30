// An elapsed-time dial and a lyric wheel share a playhead. Derive every angle
// from media time so a seek and a continuous run give the same frame.
window.SekaiPendolo = function(canvas,c,rows){
    const tau=Math.PI*2, gold='#dcb881', ivory='#fff1cf', ruby='#ff7855', blue='#101e28';
    const clamp=v=>Math.max(0,Math.min(1,v));
    const smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
    const two=n=>String(n).padStart(2,'0');
    const stamp=t=>two(Math.floor(t/60))+':'+two(Math.floor(t%60));
    const serif='Georgia,"Songti SC","Noto Serif CJK SC",SimSun,serif';
    const chars=new Intl.Segmenter(undefined,{granularity:'grapheme'});
    function at(x,y,angle,fn){
        c.save();c.translate(x,y);c.rotate(angle);fn();c.restore();
    }
    function paint(color,width){
        if(width){c.lineWidth=width;c.strokeStyle=color;c.stroke();}
        else{c.fillStyle=color;c.fill();}
    }
    function ring(r,color,width=0,a=0,b=tau){
        c.beginPath();c.arc(0,0,r,a,b);paint(color,width);
    }
    function path(points,color,width=0){
        c.beginPath();
        for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
        paint(color,width);
    }
    function label(str,x,y,size,color,max=2000,family=serif){
        c.fillStyle=color;c.font=size+'px '+family;c.fillText(str,x,y,max);
    }
    function gear(x,y,r,teeth,angle,color){
        at(x,y,angle,()=>{
            const tooth=tau/teeth;
            c.beginPath();
            for(let i=0;i<teeth;i++){
                for(const d of [0,.16,.52,.68]){
                    const a=(i+d)*tooth,rad=r+(d===0||d===.68?-4:4);
                    c.lineTo(Math.cos(a)*rad,Math.sin(a)*rad);
                }
            }
            c.closePath();paint(color,2.6);
            ring(r-9,color,4);
            for(let j=0;j<5;j++){
                c.rotate(tau/5);path([0,0,r-9,0],color,4);
            }
            ring(12,blue);ring(11,color,3);ring(4,gold);
        });
    }
    function hand(angle,length,width,color,tail){
        at(0,0,angle,()=>path([-width,tail,-width*.48,-length*.83,0,-length,width*.48,-length*.83,width,tail],color));
    }
    // Cache the engraved dial separately from the escapement and moving hands.
    const face=document.createElement('canvas');
    face.width=face.height=1200;
    function engrave(){
        const main=c;
        c=face.getContext('2d');c.setTransform(1.5,0,0,1.5,600,600);
        c.textAlign='center';c.textBaseline='middle';
        const enamel=c.createRadialGradient(-90,-140,25,0,0,382);
        enamel.addColorStop(0,'#284551');enamel.addColorStop(.72,'#112833');enamel.addColorStop(1,'#08141e');
        ring(376,enamel);
        for(const [r,width] of [[375,3],[369,1],[356,1],[318,2],[252,1],[245,3],[225,1]])ring(r,gold,width);
        for(let i=0;i<300;i++){
            const major=i%25===0,sec=i%5===0;
            c.rotate(tau/300);
            path([0,-354,0,major?-319:sec?-333:-345],major?ivory:sec?gold:'#826e54',major?5:sec?2.4:1);
        }
        const roman=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
        roman.forEach((v,i)=>{
            const a=i*tau/12;
            label(v,284*Math.sin(a),-284*Math.cos(a),43,ivory);
        });
        for(let i=0;i<48;i++){
            c.rotate(tau/48);c.beginPath();c.ellipse(0,-125,48,95,0,0,tau);paint('#ab996e41',1);
        }
        ring(180,'#10232d');ring(179,'#ae9769',1);
        path([-64,-111,64,-111],gold,1);path([-64,-51,64,-51],gold,1);
        c=main;
    }
    engrave();
    function dial(t,position,rate,still){
        c.drawImage(face,-400,-400,800,800);
        const tick=still?0:Math.floor(t)+smooth((t%1)/.115);
        gear(-63,56,69,30,position*tau/30,'#c29456');
        gear(51,56,46,20,-position*tau/20+.08,'#ebcc92');
        const swing=still?0:.84*Math.sin(t*tau*rate);
        at(66,-15,swing,()=>{
            ring(23,gold,2);path([-23,0,23,0],gold,3);ring(5,ruby);
        });

        hand(tau*t/3600,232,7,ivory,32);
        hand(tau*tick/60,343,2.8,ruby,88);
        // Raised time window stays legible when the minute hand crosses XII.
        c.fillStyle='#09141d';c.fillRect(-68,-107,136,52);
        label(stamp(t),0,-81,35,ivory,127,'monospace');
        ring(16,gold);ring(11,blue);ring(6,ruby);
    }
    // A short approach starts before the cue. The wheel catches, then settles.
    function wheel(t,i,still){
        if(still||i<0)return i;
        const k=rows[i+1] && t>=rows[i+1].time-.12?i+1:i;
        if(!rows[k]||!k)return i;
        const gap=rows[k].time-rows[k-1].time;
        if(rows[k].time-(rows[k-1].cue?.end??rows[k].time)>2.5)return i;
        const lead=Math.min(.12,gap*.22);
        const lock=Math.min(.24,(rows[k+1]?rows[k+1].time-rows[k].time:1)*.38);
        const u=clamp((t-rows[k].time+lead)/(lead+lock));
        return k-1+smooth(u)+.34*Math.sin(Math.PI*u)*u*u;
    }
    function draw(t,i,progress,text,next,freeze,zoom=1,speed=1,phase=0,prev='',start=0,older='',span=4){
        const h=canvas.height,w=canvas.width*1000/h,portrait=w<1080;
        const still=freeze||span<.45;
        const pos=wheel(t,i,still);
        const r=portrait?Math.min(185,w*.34):Math.min(353,w*.215);
        const cx=portrait?w/2:Math.min(w*.255,r+102),cy=portrait?284:477;
        const ax=portrait?w/2:cx+r+Math.min(110,w*.065),ay=portrait?615:cy;
        const width=portrait?w*.86:w*.94-ax;
        c.save();c.setTransform(h/1000,0,0,h/1000,0,0);
        c.textBaseline='middle';c.textAlign='center';
        const wash=c.createRadialGradient(cx,cy,0,cx,cy,Math.max(820,w*.79));
        wash.addColorStop(0,'#233b41');wash.addColorStop(.59,'#0c1b24');wash.addColorStop(1,'#071119');
        c.fillStyle=wash;c.fillRect(0,0,w,1000);
        at(cx,cy,0,()=>{
            c.scale(r/375,r/375);
            dial(freeze?Math.max(0,start):t,Math.max(0,pos),speed,still);
            if(!portrait){
                ring(407,'#d5b37b72',1,-1.14,1.14);
                const tooth=.387/6;
                for(let n=-18;n<=24;n++){
                    const a=(n-(pos%1)*6)*tooth;
                    if(Math.abs(a)<1.12)at(0,0,a,()=>path([397,0,n%6?403:411,0],n%6?'#927e5f':gold,n%6?1:3));
                }
                path([388,0,421,-7,421,7],ruby);
            }
        });
        c.textAlign=portrait?'center':'left';
        if(i<0){
            label(text,ax,ay,Math.min(width*.12,84)*zoom,ivory,width);
            label(next,ax,ay+71,portrait?28:32,gold,width);
            if(prev)label(prev,ax,ay+(portrait?138:169),portrait?25:33,'#94a5aa',width);
            c.restore();return;
        }
        const step=portrait?124:164;
        const activeSize=Math.min(portrait?64:94,width*.128)*Math.min(zoom,1.2);
        for(let j=Math.max(0,i-3);j<=Math.min(rows.length-1,i+3);j++){
            const distance=j-pos,abs=Math.abs(distance);
            const weight=1-smooth(abs);
            const fade=portrait?1-smooth((abs-.87)/.35):1-smooth((abs-1.48)/.83);
            if(!fade)continue;
            const angle=distance*.387;
            const x=portrait?ax:ax-(1-Math.cos(angle))*r*.84;
            const y=ay+step*distance;
            if(portrait && y<cy+r+22)continue;
            const row=rows[j],str=row.text;
            const aux=(row.cue?.extra||[]).filter(v=>v&&v!==str).slice(0,2);
            const fontSize=(portrait?28:35)+(activeSize-(portrait?28:35))*weight;
            const max=width*(.84+.16*weight);
            const hasLong=str.length>12;

            c.font='600 '+activeSize+'px '+serif;
            let parts=[str];
            if(hasLong&&c.measureText(str).width>width*1.38){
                const units=Array.from(chars.segment(str),a=>a.segment);
                let mid=Math.ceil(units.length/2);
                const space=units.findIndex((ch,k)=>k>=mid*.72&&k<=mid*1.28&&ch===' ');
                if(space>0)mid=space+1;
                parts=[units.slice(0,mid).join(''),units.slice(mid).join('')];
            }
            const size=Math.min(fontSize,parts.length===2?(portrait?38:54):portrait?65:100);
            const lineHeight=size*1.08;
            const shift=(parts.length-1)*lineHeight*.5+weight*aux.length*(portrait?11:14);
            at(x,y,portrait?0:angle*.17,()=>{
                c.globalAlpha=fade*(.38+.62*weight)*(portrait?smooth((y-cy-r-22)/19):1);
                if(!portrait){
                    c.textAlign='right';
                    label(stamp(row.time),-12,0,16,weight>.6?gold:'#a4b3b6',Math.min(52,w*.033),'monospace');
                    c.textAlign='left';
                }
                c.font='600 '+size+'px '+serif;
                const timed=j===i?row.cue?.position?.(t,start+span)?.fill:undefined;
                const q=j<i?1:j>i?0:freeze?1:clamp(timed??(t-start)/span);
                parts.forEach((part,k)=>{
                    const localY=k*lineHeight-shift;
                    const len=Math.min(max,c.measureText(part).width);
                    c.fillStyle=weight>.5?'#baafa0':'#cedbda';
                    c.fillText(part,0,localY,max);
                    if(weight>0){
                        const left=portrait?-len/2:0;
                        const amount=clamp(q*parts.length-k);
                        c.save();c.beginPath();c.rect(left-2,localY-size,len*amount+2,size*2);c.clip();
                        c.fillStyle=ivory;c.fillText(part,0,localY,max);c.restore();
                        if(!k&&!portrait&&parts.length===1){
                            path([0,localY+size*.66,len,localY+size*.66],'#8a7856',1);
                            path([0,localY+size*.66,len*amount,localY+size*.66],ruby,2);
                        }
                    }
                });
                c.globalAlpha=smooth((weight-.5)*2);
                aux.forEach((line,k)=>label(line,0,(parts.length-1)*lineHeight-shift+size*.68+(portrait?17:21)+k*(portrait?26:32),portrait?22:27,k?'#b0c2c6':gold,width));
            });
        }
        c.restore();
    }
    draw.seconds=.36;
    draw.interlude=(t,start,end,title,artist,next,freeze,zoom,speed)=>
        draw(t,-1,1,title,artist,freeze,zoom,speed,0,next,start,'',end-start);
    return draw;
};
