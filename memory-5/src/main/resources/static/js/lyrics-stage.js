/* ==========================================================================
   Sekai Song — 沉浸歌词舞台
   与 player-stage.js 一样只使用一条主时间线：audio.currentTime，或渲染模式的帧时间。
   ========================================================================== */
(() => {
    "use strict";

    const stage = document.querySelector(".lyric-stage");
    if (!stage) {
        return;
    }

    window.__sekaiStageEngine = true;

    const audio = stage.querySelector("audio.stage-audio");
    document.body.classList.remove('stage-mode-folia','stage-mode-folia-classic','stage-mode-lyrics');
    document.body.classList.add('immersive-lyrics-page','stage-mode-gallery');
    const mode = window.SekaiStages.find(item => item.id === stage.dataset.stageMode) || window.SekaiStages[1];
    const rows = Array.from(stage.querySelectorAll('#lyrics p[data-time]'), row => ({
        time: Number(row.dataset.time),
        cue: row.sekaiCue,
        text: row.querySelector('b')?.textContent.trim()
    })).filter(row => row.text && Number.isFinite(row.time) && !/^\[(offset|by|ti|ar|al|re|ve):/i.test(row.text))
      .sort((a,b) => a.time-b.time);
    if(mode.engine!=='drift'){
        const tags={verse:'verse',主歌:'verse',chorus:'chorus',副歌:'chorus',bridge:'bridge',桥段:'bridge',高潮:'peak',climax:'peak',intro:'intro',前奏:'intro',间奏:'break',interlude:'break',outro:'break',尾奏:'break'};
        let section, keep=0;
        for(const row of rows){
            const parts=[row.text,...(row.cue?.extra||[])];
            const content=[];
            for(const part of parts){
                const tag=part.match(/^[【\[(（](.+?)\s*\d*[】\])）]$/u);
                const kind=tag && tags[tag[1].trim().toLowerCase()];
                if(typeof kind!=='string'){content.push(part);continue;}
                if((kind==='break'||kind==='intro') && keep){
                    const prev=rows[keep-1];
                    prev.cue={...prev.cue,end:prev.cue?.end??row.time};
                }
                section=kind==='break'||kind==='intro'?null:kind;
            }
            if(!content.length)continue;
            if(content.length!==parts.length){
                row.text=content[0];
                row.cue={...row.cue,text:row.text,extra:content.slice(1)};
            }
            row.section=section;
            rows[keep++]=row;
        }
        rows.length=keep;
    }
    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'display:block;position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
    const scene = stage.querySelector('.lyric-scene');
    scene.replaceChildren(canvas);
    const cover = stage.querySelector('.lyric-backdrop img');
    const photo = new Image();
    const flat=mode.flat;
    const depth=flat || mode.engine==='drift'?null:new Image();
    function imagesReady(){
        if(!photo.complete || (depth && !depth.complete))return;
        const done=()=>{
            dirty = true;
            if (renderMode) {
                applyStage(renderT);
            }
            window.__stageReady = true;
        };
        const waits=[];
        if(photo.naturalWidth && photo.decode)waits.push(photo.decode().catch(()=>{}));
        if(depth?.naturalWidth && depth.decode)waits.push(depth.decode().catch(()=>{}));
        if(waits.length)Promise.all(waits).then(done);
        else done();
    };
    photo.onload=photo.onerror=imagesReady;
    if(depth){
        depth.onload=depth.onerror=imagesReady;
        depth.src=new URL('../images/stage-depth/'+mode.engine+'.webp?v=depth22',document.currentScript.src).href;
    }
    if(!flat) photo.src = new URL('../images/stage-nature/' + mode.engine + '.webp?v=depth22', document.currentScript.src).href;
    const draw = window.SekaiScene(canvas, mode, stage.dataset.songId, rows, cover, photo, depth);
    cover?.addEventListener('load', () => { dirty = true; });
    const seek = stage.querySelector("[data-stage-seek]");
    const timeCurrent = stage.querySelector("[data-stage-time-current]");
    const timeTotal = stage.querySelector("[data-stage-time-total]");
    const playBtn = stage.querySelector('[data-player-action="play"]');
    const drawer = document.querySelector("[data-stage-drawer]");
    const drawerToggle = stage.querySelector("[data-stage-queue-toggle]");
    const drawerClose = drawer?.querySelector("[data-stage-drawer-close]");
    const params = new URLSearchParams(window.location.search);
    const renderMode = params.has("render");
    const fps = 60;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches === true;
    const renderDuration = rows.length
        ? Math.max(60, Number(rows[rows.length - 1].time) + 8)
        : 90;

    let renderT = 0;
    let activeIndex = -1, lastBreak;
    let seekDragging = false;
    function clamp(value, min = 0, max = 1) {
        return Math.min(max, Math.max(min, value));
    }

    function stageDuration() {
        return audio && Number.isFinite(audio.duration) && audio.duration > 0
            ? audio.duration
            : renderDuration;
    }

    function stageTime() {
        if (renderMode) {
            return renderT;
        }
        return audio && Number.isFinite(audio.duration) && audio.duration > 0
            ? audio.currentTime
            : 0;
    }

    function formatTime(seconds) {
        const safe = Math.max(0, Math.floor(seconds || 0));
        return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, "0")}`;
    }

    function updateProgress(t) {
        const duration = stageDuration();
        const percent = clamp(t / duration) * 100;
        stage.style.setProperty("--folia-progress", `${percent.toFixed(2)}%`);
        stage.style.setProperty("--folia-progress-ratio", (percent / 100).toFixed(5));
        if (seek) {
            seek.style.setProperty("--seek", `${percent.toFixed(2)}%`);
            if (!seekDragging) {
                seek.value = String(Math.round(percent * 10));
            }
        }
        if (timeCurrent) {
            timeCurrent.textContent = formatTime(t);
        }
        if (timeTotal) {
            timeTotal.textContent = formatTime(duration);
        }
    }


    const settings = document.querySelector('[data-folia-settings-host]');
    const freeze = document.createElement('input');
    freeze.type = 'checkbox';
    freeze.checked = reducedMotion;
    const options = {zoom:1,speed:1,hue:0};
    const key = 'sekai.scene.' + mode.id;
    try {
        const saved = JSON.parse(localStorage.getItem(key));
        if(saved) freeze.checked = reducedMotion || saved.freeze;
    } catch {}
    function change() {
        dirty = true;
        canvas.style.filter = options.hue ? 'hue-rotate(' + options.hue + 'deg)' : '';
        try { localStorage.setItem(key, JSON.stringify({...options,freeze:freeze.checked})); } catch {}
    }
    if (settings) {
        const label = document.createElement('label');
        label.append(freeze, ' 静态排版 · 关闭动效');
        settings.replaceChildren(label);
        for (const [name,title,min,max,step] of [
            ['zoom','字号',.65,1.45,.05],['speed',flat?'律动速度':'背景速度',0,2,.1],['hue','色调',-180,180,5]
        ]) {
            const row = document.createElement('label');
            row.style.cssText = 'display:flex;justify-content:space-between;margin:12px 0';
            const input = document.createElement('input');
            Object.assign(input,{type:'range',min,max,step});
            try { input.value = JSON.parse(localStorage.getItem(key))?.[name] ?? options[name]; }
            catch { input.value = options[name]; }
            options[name] = input.valueAsNumber;
            input.oninput = () => { options[name] = input.valueAsNumber; change(); };
            row.append(title,input);
            settings.append(row);
        }
    }
    let dirty = true, lastTime = -1;
    // P4: Pre-analyze real audio envelope (local blob or same-origin) for seek-accurate beat & climax detection.
    let preProfile = null, preSrc = '', generation=0;
    // pv38. A 10 ms hop, window-centred positive spectral flux, independent of RAF.
    function beatGrid(samples, rate) {
        const N=512, stride=Math.max(1,Math.floor(rate/16000)), hop=Math.round(rate*.01);
        const re=new Float32Array(N), im=new Float32Array(N), previous=new Float32Array(N/2);
        const cos=new Float32Array(N), sin=new Float32Array(N), reverse=new Uint16Array(N);
        for(let i=0;i<N;i++){
            cos[i]=Math.cos(2*Math.PI*i/N);sin[i]=Math.sin(2*Math.PI*i/N);
            reverse[i]=(reverse[i>>1]>>1)|((i&1)<<8);
        }
        const flux=[];
        for(let center=0;center<samples.length;center+=hop){
            for(let i=0;i<N;i++){
                let sample=0;
                for(let k=0;k<stride;k++)sample+=samples[center+(i-N/2)*stride+k]||0;
                re[reverse[i]]=sample*(1-cos[i])*.5/stride;
            }
            im.fill(0);
            for(let half=1;half<N;half*=2){
                for(let i=0;i<N;i+=half*2)for(let k=0;k<half;k++){
                    const a=i+k,b=a+half,j=k*N/(2*half);
                    const x=cos[j]*re[b]+sin[j]*im[b], y=cos[j]*im[b]-sin[j]*re[b];
                    re[b]=re[a]-x;im[b]=im[a]-y;re[a]+=x;im[a]+=y;
                }
            }
            let sum=0;
            for(let k=1;k<N/2;k++){
                const level=Math.log1p(Math.sqrt(re[k]*re[k]+im[k]*im[k]));
                sum+=Math.max(0,level-previous[k])*(k<8?3:k<64?1:.55);
                previous[k]=level;
            }
            flux.push(sum);
        }
        const peaks=[];
        for(let i=1;i<flux.length-1;i++){
            if(flux[i]<flux[i-1]||flux[i]<=flux[i+1])continue;
            const local=flux.slice(Math.max(0,i-16),i+17).sort((a,b)=>a-b);
            if(flux[i]<1.48*local[local.length>>1]+.8)continue;
            const last=peaks[peaks.length-1];
            if(i-last<8){
                if(flux[i]>flux[last])peaks[peaks.length-1]=i;
            }else peaks.push(i);
        }
        const onsets=peaks.map(i=>i*hop/rate);
        const limit=peaks.map(i=>flux[i]).sort((a,b)=>b-a)[Math.floor(peaks.length*.12)]||1;
        const weights=peaks.map(i=>Math.min(1,flux[i]/limit));
        const histogram=new Float32Array(201);
        for(let i=0;i<onsets.length;i++)for(let j=i+1;j<onsets.length;j++){
            const dt=onsets[j]-onsets[i];
            if(dt>2.6)break;
            for(let multiple=1;multiple<=4;multiple++){
                const bpm=60*multiple/dt;
                if(bpm<65||bpm>196)continue;
                for(let b=Math.round(bpm)-3;b<=Math.round(bpm)+3;b++)
                    histogram[b]+=weights[i]*weights[j]*Math.exp(-.29*(b-bpm)**2)/Math.sqrt(multiple);
            }
        }
        let bpm=0;
        for(let b=65;b<=196;b++)if(histogram[b]>histogram[bpm])bpm=b;
        return {onsets,weights,bpm};
    }
    function analyzeBeats(ch,sr){
        const code='onmessage=e=>postMessage(('+beatGrid.toString()+')(e.data.ch,e.data.sr))';
        const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
        let worker;
        return new Promise((resolve,reject)=>{
            worker=new Worker(url);
            worker.onmessage=e=>resolve(e.data);
            worker.onerror=reject;
            const samples=ch.slice();
            worker.postMessage({ch:samples,sr},[samples.buffer]);
        }).catch(()=>beatGrid(ch,sr)).finally(()=>{
            worker?.terminate();URL.revokeObjectURL(url);
        });
    }

    async function preAnalyzeAudio(src) {
        if (!src || src === preSrc || mode.engine === 'drift') return;
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        preSrc = src;
        const ticket=++generation;
        try {
            const resp = await fetch(src);
            if (!resp.ok)throw new Error('audio unavailable');
            const buf = await resp.arrayBuffer();
            if(ticket!==generation)return;
            // Decode high-resolution local FLAC at a fixed rate without opening an output device.
            const Offline=window.OfflineAudioContext || window.webkitOfflineAudioContext;
            const decodeCtx=Offline?new Offline(1,1,48000):new AudioCtx();
            const decoded=await decodeCtx.decodeAudioData(buf).finally(()=>decodeCtx.close?.().catch(()=>{}));
            if(ticket!==generation)return;
            const ch = decoded.getChannelData(0);
            const sr = decoded.sampleRate;
            const fpsBins = 20;
            const hop = Math.max(1, Math.floor(sr / fpsBins));
            const count = Math.floor(ch.length / hop);
            const bass = new Float32Array(count), vocal = new Float32Array(count), treble = new Float32Array(count);
            let lp = 0, prev = 0, maxB = .001, maxV = .001, maxT = .001;
            const alpha = 1 - Math.exp(-2 * Math.PI * 190 / sr);
            for (let b = 0; b < count; b++) {
                let sb = 0, sv = 0, st = 0;
                const startIdx = b * hop, step = Math.max(1, Math.floor(hop / 256));
                let nSamp = 0;
                for (let j = 0; j < hop; j += step) {
                    const x = ch[startIdx + j];
                    lp += alpha * (x - lp);
                    const mid = x - lp;
                    const hi = x - prev;
                    prev = x;
                    sb += lp * lp; sv += mid * mid; st += hi * hi; nSamp++;
                }
                bass[b] = Math.sqrt(sb / nSamp);
                vocal[b] = Math.sqrt(sv / nSamp);
                treble[b] = Math.sqrt(st / nSamp);
                if (bass[b] > maxB) maxB = bass[b];
                if (vocal[b] > maxV) maxV = vocal[b];
                if (treble[b] > maxT) maxT = treble[b];
            }
            for (let b = 0; b < count; b++) {
                bass[b] = Math.min(1, bass[b] / (maxB * .82));
                vocal[b] = Math.min(1, vocal[b] / (maxV * .82));
                treble[b] = Math.min(1, treble[b] / (maxT * .82));
            }
            const grid=await analyzeBeats(ch,sr);
            if(ticket!==generation)return;
            preProfile = { ...grid, fps: fpsBins, bass, vocal, treble, duration: decoded.duration };
            draw.applyAudioProfile?.(preProfile);
            dirty = true;
        } catch {
            if(ticket===generation)preSrc='';
            // Cross-origin or unsupported codec: gracefully fall back to live analyser or lyric clock.
        }
    }
    function samplePreProfile(t) {
        if (!preProfile || t < 0) return null;
        const idx = Math.floor(t * preProfile.fps);
        if (idx < 0 || idx >= preProfile.bass.length) return null;
        return { bass: preProfile.bass[idx], vocal: preProfile.vocal[idx], treble: preProfile.treble[idx] };
    }
    if(renderMode && audio && mode.engine!=='drift'){
        const analyze=()=>preAnalyzeAudio(audio.currentSrc || audio.src);
        audio.addEventListener('loadedmetadata',analyze);
        if(audio.readyState)analyze();
    }
    // Observe a clone of the playback stream. Never reroute the player's audio output.
    if (audio && mode.engine !== 'drift' && !renderMode) {
        let context, stream, meter, bins, source;
        function listen() {
            if (freeze.checked) return;
            if (audio.currentSrc || audio.src) preAnalyzeAudio(audio.currentSrc || audio.src);
            if (!audio.captureStream || !window.AudioContext) return;
            try {
                context ||= new AudioContext();
                if (context.state === 'suspended') context.resume().catch(() => {});
                if (source) return;
                stream ||= audio.captureStream();
                if (!stream.getAudioTracks().length) return;
                meter = context.createAnalyser();
                meter.fftSize = 2048;
                // Leave headroom for mastered recordings with sustained low end.
                meter.maxDecibels = -8;
                meter.minDecibels = -80;
                meter.smoothingTimeConstant = .32;
                bins = new Uint8Array(meter.frequencyBinCount);
                source = context.createMediaStreamSource(stream);
                source.connect(meter);
            } catch {
                // Protected or cross-origin playback can expose only lyric timing.
                meter = null;
            }
        }
        audio.addEventListener('playing', listen);
        audio.addEventListener('loadedmetadata', () => {
            if (audio.currentSrc || audio.src) preAnalyzeAudio(audio.currentSrc || audio.src);
        });
        freeze.addEventListener('change', () => { if (!audio.paused) listen(); });
        audio.addEventListener('loadedmetadata',()=>preAnalyzeAudio(audio.currentSrc||audio.src));
        audio.addEventListener('emptied', () => {
            source?.disconnect();
            source = meter = stream = null;
            generation++; preProfile = null; preSrc = ''; draw.applyAudioProfile?.(null);
        });
        if (!audio.paused) listen();
        else if (audio.currentSrc || audio.src) preAnalyzeAudio(audio.currentSrc || audio.src);
        draw.spectrum = () => {
            if (meter && context?.state === 'running' && !audio.paused) {
                meter.getByteFrequencyData(bins);
                const hz = context.sampleRate / meter.fftSize;
                function energy(from, to) {
                    const lo = Math.ceil(from/hz), hi = Math.ceil(to/hz);
                    let total = 0;
                    for (let i=lo; i<hi; i++) total += bins[i];
                    return total / ((hi-lo)*255);
                }
                return {bass:energy(40,185), vocal:energy(350,2400), treble:energy(3000,7600)};
            }
            return samplePreProfile(stageTime());
        };
    }

    freeze.onchange = change;
    change();
    function resize() {
        const ratio = Math.min(2, window.devicePixelRatio || 1, 2160/Math.max(1,scene.clientWidth,scene.clientHeight));
        canvas.width = Math.max(1,Math.round(scene.clientWidth*ratio));
        canvas.height = Math.max(1,Math.round(scene.clientHeight*ratio));
        dirty = true;
        if (renderMode) applyStage(renderT);
    }
    function applyStage(t) {
        if (!dirty && t === lastTime) return;
        lastTime = t;
        updateProgress(t);
        let lo = 0, hi = rows.length;
        while (lo < hi) {
            const mid = (lo + hi) >>> 1;
            if (rows[mid].time <= t) lo = mid + 1;
            else hi = mid;
        }
        const index = lo - 1;
        const row = rows[index], next = rows[lo];
        const until = next?.time ?? stageDuration();
        const end = row?.cue?.end;
        const inBreak = !row || (end!=null && t>=end && until-end>2.5);
        const changed = dirty || index!==activeIndex || lastBreak!==inBreak;
        if (!changed && freeze.checked) return;
        lastBreak=inBreak;
        const title = inBreak ? stage.dataset.songTitle || 'Sekai Song' : row.text;
        const span = row ? Math.max(.01,(next?.time ?? stageDuration()) - row.time) : 4;
        const phase = row ? clamp((t-row.time)/Math.min(span,8)) : .45;
        const progress = row && draw.seconds ? clamp((t-row.time)/Math.min(draw.seconds,span*.28)) : 1;
        if (changed) scene.setAttribute('aria-label', inBreak ? title : [title,...(row.cue?.extra||[])].join(' · '));
        activeIndex = index;
        dirty = false;
        if(inBreak){
            draw.interlude(t,end ?? 0,until,title,stage.dataset.songArtist || '',next?.text || '',freeze.checked,options.zoom,options.speed);
            return;
        }
        const timing = row?.cue?.position;
        const wordProgress = timing ? clamp((t - row.time) / Math.min(draw.seconds || .5, span * .28, .28)) : progress;
        draw(t,index,wordProgress,title,next?.text || (!rows.length ? stage.dataset.songArtist : ''),freeze.checked,options.zoom,options.speed,phase,rows[index-1]?.text || '',row?.time ?? 0,rows[index-2]?.text || '',span);
    }
    function tick() {
        const time = stageTime();
        const changed=mode.engine==='drift'
            ? Math.abs(time-lastTime)>=1/60 || audio?.paused
            : Math.floor(time*60)!==Math.floor(lastTime*60);
        if (!document.hidden && (dirty || changed)) applyStage(time);
        requestAnimationFrame(tick);
    }
    audio?.addEventListener("seeked", () => { if(!renderMode) applyStage(stageTime()); });
    audio?.addEventListener("loadedmetadata", () => { dirty=true; });
    resize();
    new ResizeObserver(resize).observe(scene);
    window.__stageReady = photo.complete && (!depth || depth.complete);

    function updatePlayIcon() {
        if (!playBtn) {
            return;
        }
        playBtn.textContent = audio && !audio.paused ? "⏸" : "▶";
        stage.classList.toggle("is-playing", Boolean(audio && !audio.paused && !audio.ended));
    }

    if (playBtn && audio) {
        playBtn.addEventListener("click", () => {
            if (audio.paused) {
                audio.play().catch(() => {});
            } else {
                audio.pause();
            }
        });
        audio.addEventListener("play", updatePlayIcon);
        audio.addEventListener("pause", updatePlayIcon);
        audio.addEventListener("ended", updatePlayIcon);
    }

    if (seek && audio) {
        seek.addEventListener("input", () => {
            seekDragging = true;
            const ratio = clamp(Number(seek.value) / Number(seek.max || 1000));
            const percent = ratio * 100;
            audio.currentTime = ratio * stageDuration();
            if (timeCurrent) {
                timeCurrent.textContent = formatTime(audio.currentTime);
            }
            seek.style.setProperty("--seek", `${percent.toFixed(2)}%`);
        });
        seek.addEventListener("change", () => {
            seekDragging = false;
        });
    }

    if (drawer && drawerToggle) {
        drawerToggle.addEventListener("click", () => {
            const open = drawer.classList.toggle("open");
            drawer.setAttribute("aria-hidden", String(!open));
        });
        drawerClose?.addEventListener("click", () => {
            drawer.classList.remove("open");
            drawer.setAttribute("aria-hidden", "true");
        });
    }

    if (renderMode) {
        document.body.classList.add("render-mode", "lyric-render-mode");
        audio?.pause();
        if (audio) {
            audio.muted = true;
        }
        window.__stageSetFrame = (frame, frameRate = fps) => {
            renderT = frame / frameRate;
            applyStage(renderT, 1 / frameRate);
            return frame;
        };
        window.__stageState = () => ({
            t: renderT,
            rows: rows.length,
            active: activeIndex,
            duration: stageDuration(),
            bpm: draw.music?.bpm || 0
        });
        applyStage(0, 1 / fps);
    } else {
        requestAnimationFrame(tick);
    }

    updatePlayIcon();
    window.__stageTimeline = { now: stageTime, apply: applyStage };
})();
