/* ==========================================================================
   Sekai Song — 播放页五层动画舞台引擎（player-stage.js）
   --------------------------------------------------------------------------
   单条主时间线：所有动画（碟片匀速旋转 / 封面浮动 / 背景漂移 / 频谱固定规律
   跳动 / 歌词缓慢上滚 + 当前句金色放大高亮 / 进度同步）都由 applyStage(t)
   这一个函数驱动，t 来自同一条时间线：
     - 渲染模式（?render=1，用于 60fps 成片输出）：t = 帧号 / 60，完全确定；
     - 实时播放：t = audio.currentTime（暂停时冻结；无音频时保持静止）。
   渲染模式暴露 window.__stageSetFrame(i, fps)，配合逐帧截图输出 60fps 成片。
   ========================================================================== */
(() => {
    "use strict";

    const stage = document.querySelector(".player-stage");
    if (!stage) {
        return; // B 站视频等无舞台页面
    }

    // 通知 player.js：频谱画布与歌词滚动由舞台引擎接管
    window.__sekaiStageEngine = true;

    const audio = document.querySelector("audio.stage-audio");
    const lyricsBox = document.querySelector("[data-stage-lyrics]");
    const canvas = document.querySelector("[data-visualizer]");
    const disc = stage.querySelector(".stage-disc");
    const bgImg = document.querySelector(".stage-bg-img"); // 全屏背景是固定层，不在舞台内部
    let water;
    if (bgImg && !stage.closest('.player-bg')?.dataset.localCoverBg) {
        if(window.SekaiWeather){
            water=document.createElement('canvas');
            water.className='stage-bg-img';
            water.style.cssText='position:absolute;inset:0;transform:none';
            bgImg.after(water);
        }
        bgImg.removeAttribute('data-local-cover');
        bgImg.src = new URL('../images/stage-nature/disc.webp', document.currentScript.src).href;
    }
    const seek = stage.querySelector("[data-stage-seek]");
    const timeCurrent = stage.querySelector("[data-stage-time-current]");
    const timeTotal = stage.querySelector("[data-stage-time-total]");
    const playBtn = stage.querySelector("[data-player-action='play']");
    const toolsToggle = stage.querySelector("[data-stage-tools-toggle]");
    const tools = stage.querySelector("[data-stage-tools]");

    const params = new URLSearchParams(window.location.search);
    const RENDER_MODE = params.has("render");
    const FPS = 60;

    // ---------- 歌词行 ----------
    function collectLyricRows() {
        return Array.from(document.querySelectorAll("#lyrics p[data-time]"))
            .filter((row) => (row.querySelector("b")?.textContent || "").trim());
    }

    let rows = collectLyricRows();
    let activeRow = null;
    let centerActiveRow = false;

    // 渲染模式且歌曲没有歌词时，生成一段演示时间轴（不影响真实数据）
    if (RENDER_MODE && rows.length === 0) {
        const demoLines = [
            ["1.5", "♪ ～ ♪"],
            ["5.5", "让旋律在房间里慢慢流淌"],
            ["9.5", "此刻只属于这一首歌"],
            ["13.5", "闭上眼 跟随节拍轻轻摇摆"],
            ["17.5", "每一句歌词都落在心上"],
            ["21.5", "♪ ～ ♪"],
            ["25.5", "灯光暗下来 世界安静了"],
            ["29.5", "这一分钟 只为你循环"],
            ["33.5", "♪ ～ ♪"],
            ["37.5", "把心情写进每一段副歌"],
            ["41.5", "旋律不停 故事继续"],
            ["45.5", "♪ ～ ♪"],
            ["49.5", "下一次播放 我们还在这里"],
            ["53.5", "♪ ～ ♪"]
        ];
        demoLines.forEach(([time, text]) => {
            const p = document.createElement("p");
            p.dataset.time = time;
            const b = document.createElement("b");
            b.textContent = text;
            p.appendChild(b);
            lyricsBox.appendChild(p);
        });
        const emptyHint = lyricsBox.querySelector("p.empty");
        if (emptyHint) {
            emptyHint.remove();
        }
        rows = collectLyricRows();
    }

    const renderDuration = rows.length
        ? Math.max(60, Number(rows[rows.length - 1].dataset.time) + 14)
        : 90;

    // ---------- 时间线状态 ----------
    let renderT = 0;       // 渲染模式下的确定时间（帧号 / fps）
    let raf = 0;
    let seekDragging = false;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches === true;

    function stageDuration() {
        if (audio && Number.isFinite(audio.duration) && audio.duration > 0) {
            return audio.duration;
        }
        return renderDuration;
    }

    // 单条主时间线的唯一取值处
    function stageTime() {
        if (RENDER_MODE) {
            return renderT;
        }
        if (audio && audio.duration > 0) {
            return audio.currentTime; // 播放中前进，暂停时冻结
        }
        return 0;
    }

    // ---------- 频谱：固定规律（纯函数，同一 t 结果完全一致） ----------
    const BAR_COUNT = 56;

    function barHeight(i, t) {
        const n = BAR_COUNT;
        const env = 1 - 0.42 * (i / (n - 1));                       // 低频段更高
        const beat = 0.6 + 0.4 * Math.pow(Math.max(0, Math.sin(Math.PI * ((t * 2.0) % 1))), 1.8); // 节拍脉冲 2Hz
        const w1 = 0.5 + 0.5 * Math.sin(t * 1.7 + i * 0.19);
        const w2 = 0.5 + 0.5 * Math.sin(t * 2.6 - i * 0.11 + 1.3);
        const w3 = 0.5 + 0.5 * Math.sin(t * 0.85 + i * 0.31 + 2.1);
        const w = w1 * 0.5 + w2 * 0.3 + w3 * 0.2;
        const h = (0.22 + 0.78 * w) * beat * env;
        return Math.max(0.1, Math.min(1, h));
    }

    function drawSpectrum(t) {
        if (!canvas) {
            return;
        }
        const ctx = canvas.getContext("2d");
        const w = canvas.width;
        const h = canvas.height;
        ctx.clearRect(0, 0, w, h);
        if (!w) {
            return;
        }
        const ink = ctx.createLinearGradient(0,0,w,0);
        ink.addColorStop(0,'#87e7ea');
        ink.addColorStop(.48,'#ffe6a9');
        ink.addColorStop(1,'#ff92bb');
        ctx.strokeStyle = ctx.fillStyle = ink;
        const heights = Array.from({length: BAR_COUNT},(_,i) =>
            barHeight(i,t) * Math.sin(Math.PI*(i+.5)/BAR_COUNT) * h*.44);
        for (let band=-3;band<=3;band++) {
            ctx.beginPath();
            heights.forEach((amp,i) => {
                const x = i*w/(BAR_COUNT-1);
                const y = h*.5 + amp*Math.sin(i*.21+t*1.8+band*.23) + band*3*h/132;
                ctx.lineTo(x,y);
                if (!band && i%3===0) ctx.fillRect(x-1.5,y-1.5,3,3);
            });
            ctx.lineWidth = (band ? 1.2 : 2.5)*h/132;
            ctx.globalAlpha = band ? .46-.1*Math.abs(band) : .98;
            ctx.stroke();
        }
        ctx.globalAlpha = 1;
    }

    // ---------- 歌词：当前句金色放大高亮 + 缓慢上滚 ----------
    let inBreak = false;
    function highlightLyric(seconds) {
        let active = null;
        for (const row of rows) {
            if (Number(row.dataset.time || "0") <= seconds) {
                active = row;
            }
        }
        const stop = active?.sekaiCue?.end;
        const until = Number(active?.nextElementSibling?.dataset.time) || stageDuration();
        const pause = stop!=null && seconds>=stop && until-stop>2.5;
        if (active !== activeRow || pause !== inBreak) {
            inBreak = pause;
            activeRow?.querySelector("b")?.style.removeProperty("background");
            activeRow?.querySelector("b")?.style.removeProperty("background-clip");
            activeRow?.querySelector("b")?.style.removeProperty("color");
            activeRow?.querySelector("b")?.style.removeProperty("text-shadow");
            if (activeRow) {
                const last = rows.indexOf(activeRow);
                for(let k=Math.max(0,last-3); k<=Math.min(last+3,rows.length-1); k++)rows[k].style.removeProperty('translate');
            }
            activeRow = active;
            rows.forEach((row) => row.classList.toggle("active", row === active && !inBreak));
            centerActiveRow = true;
        }
    }

    // 用相邻时间戳估算句内进度，扫光跟随暂停与跳转。
    const ruler = document.createElement("canvas").getContext("2d");
    const segmenter = typeof Intl.Segmenter === "function" ? new Intl.Segmenter() : null;
    let measuredTitle, advances;
    function illuminate(t) {
        if (!activeRow || reducedMotion || inBreak) return;
        const title = activeRow.querySelector("b");
        if (!title) return;
        const start = Number(activeRow.dataset.time);
        const end = Number(activeRow.nextElementSibling?.dataset.time) || start + 4;
        const phase = activeRow.sekaiCue?.position?.(t,end)?.fill ?? Math.min(1, Math.max(0, (t-start)/Math.max(.01,end-start)));
        if (title !== measuredTitle) {
            measuredTitle = title;
            const style = getComputedStyle(title);
            ruler.font = style.fontWeight+" "+style.fontSize+" "+style.fontFamily;
            const spacing = parseFloat(style.letterSpacing) || 0;
            const chars = segmenter ? Array.from(segmenter.segment(title.textContent),v=>v.segment) : Array.from(title.textContent);
            advances = [0];
            for (const c of chars) advances.push(advances.at(-1)+ruler.measureText(c).width+spacing);
        }
        const cursor = phase*(advances.length-1);
        const i = Math.floor(cursor);
        const width = advances[i]+(cursor-i)*((advances[i+1] ?? advances[i])-advances[i]);
        const edge = width/Math.max(1,advances.at(-1))*100;
        title.style.background = `linear-gradient(90deg,#ffdfa9 ${edge-2}%,#fff9eb ${edge+2}%)`;
        title.style.backgroundClip = "text";
        title.style.color = "transparent";
    }

    function scrollLyrics(t) {
        centerActiveRow = false;
        if (!lyricsBox) return;
        if (!activeRow) {
            lyricsBox.scrollTop = 0;
            return;
        }
        const height = lyricsBox.clientHeight;
        const center = row => Math.max(0, row.offsetTop - (height - row.offsetHeight) / 2);
        const i = rows.indexOf(activeRow);
        const previous = rows[i-1], next = rows[i+1];
        const start = Number(activeRow.dataset.time);
        // Travel starts just before the change. The baseline reaches its rest point after it.
        function advance(at, before, after) {
            const span = Math.min(.54, (at-before)*.42, (after-at)*.42);
            if (span<=0 || reducedMotion) return t>=at ? 1 : 0;
            const q = Math.max(0,Math.min(1,(t-at)/span+.34));
            return q*q*(3-2*q);
        }
        const end = next ? Number(next.dataset.time) : start+4;
        const enter = previous ? advance(start,Number(previous.dataset.time),end) : 1;
        const exit = next ? advance(end,start,Number(rows[i+2]?.dataset.time ?? end+4)) : 0;
        const origin = center(activeRow);
        lyricsBox.scrollTop = origin+(previous?(center(previous)-origin)*(1-enter):0)
            +(next?(center(next)-origin)*exit:0);
        for(let j=Math.max(0,i-3);j<=Math.min(i+3,rows.length-1);j++){
            const distance = Math.min(1,Math.abs(j-i+1-enter-exit));
            rows[j].style.translate = reducedMotion ? '' : (distance*12)+'px 0';
        }
    }

    // ---------- 进度与时间 ----------
    function formatTime(seconds) {
        const s = Math.max(0, Math.floor(seconds));
        const m = Math.floor(s / 60);
        return `${m}:${String(s % 60).padStart(2, "0")}`;
    }

    function updateProgress(t) {
        const dur = stageDuration();
        const pct = Math.min(100, (t / dur) * 100);
        seek.style.setProperty("--seek", pct.toFixed(2) + "%");
        if (!seekDragging) {
            seek.value = String(Math.round(pct * 10));
        }
        timeCurrent.textContent = formatTime(t);
        timeTotal.textContent = formatTime(dur);
    }

    // ---------- 单条主时间线：所有动画都在这里 ----------
    function applyStage(t) {
        // L3 碟片与封面圆盘匀速旋转：30°/s（12 秒一圈）——变量设在舞台，两层碟片共同继承
        const motionT = reducedMotion ? 0 : t;
        if (disc) {
            stage.style.setProperty("--cd-angle", ((motionT * 30) % 360).toFixed(3) + "deg");
        }
        // L2 封面圆盘轻微浮动
        if (disc) {
            disc.style.setProperty("--cover-float", (reducedMotion ? 0 : Math.sin(motionT * 0.9) * 7).toFixed(2) + "px");
        }
        if(water && bgImg.naturalWidth && !reducedMotion){
            const w=water.clientWidth,h=water.clientHeight;
            const ratio=Math.max(w/bgImg.naturalWidth,h/bgImg.naturalHeight)*1.06;
            const a=w/(ratio*bgImg.naturalWidth),b=h/(ratio*bgImg.naturalHeight);
            const frame=w && h && window.SekaiWeather(bgImg,'disc',motionT,w,h,[(1-a)/2,(1-b)/2,a,b],0);
            if(frame){
                if(water.width!==frame.width || water.height!==frame.height){
                    water.width=frame.width;water.height=frame.height;
                }
                water.getContext('2d').drawImage(frame,0,0);
            }
        }
        if (bgImg) {
            bgImg.style.setProperty("--bg-drift", (reducedMotion ? 0 : Math.sin(motionT * 0.12) * 10).toFixed(2) + "px");
        }
        // 频谱（固定规律）
        drawSpectrum(reducedMotion ? 0 : t);
        // L4 歌词高亮 + 缓慢上滚
        highlightLyric(t);
        if (lyricsBox) {
            const until = Number(activeRow?.nextElementSibling?.dataset.time) || stageDuration();
            const depth = inBreak && !reducedMotion
                ? Math.min(1,(t-activeRow.sekaiCue.end)/.6,(until-t)/.7) : 0;
            lyricsBox.style.opacity = depth>0 ? String(1-.72*depth) : '';
        }
        illuminate(t);
        scrollLyrics(t);
        // L5 进度同步
        updateProgress(t);
    }

    let lastFrame = -1;
    function tick() {
        const timelineRunning = Boolean(audio && !audio.paused && !audio.ended);
        const time = stageTime();
        if (!document.hidden && (timelineRunning || time !== lastFrame || centerActiveRow)) {
            applyStage(time);
            lastFrame = time;
        }
        raf = requestAnimationFrame(tick);
    }

    // ---------- 控件 ----------
    if (playBtn && audio) {
        const updatePlayIcon = () => {
            playBtn.textContent = audio.paused ? "▶" : "⏸";
            stage.classList.toggle("is-playing", !audio.paused && !audio.ended);
        };
        audio.addEventListener("play", updatePlayIcon);
        audio.addEventListener("pause", updatePlayIcon);
        playBtn.addEventListener("click", () => {
            if (audio.paused) {
                audio.play().catch(() => {});
            } else {
                audio.pause();
            }
        });
        updatePlayIcon();
    }

    if (seek && audio) {
        seek.addEventListener("input", () => {
            seekDragging = true;
            const pct = Math.min(100, Math.max(0, Number(seek.value) / 10));
            const t = (pct / 100) * stageDuration();
            seek.style.setProperty("--seek", pct.toFixed(2) + "%");
            timeCurrent.textContent = formatTime(t);
            if (audio) {
                audio.currentTime = t;
            }
        });
        seek.addEventListener("change", () => {
            seekDragging = false;
        });
    }

    if (toolsToggle && tools) {
        toolsToggle.addEventListener("click", () => {
            const willHide = !tools.hidden;
            tools.hidden = willHide;
            toolsToggle.textContent = willHide ? "更多 ▾" : "更多 ▴";
        });
    }

    // 右侧抽屉：播放队列 / 书签 / 最近播放
    const stageDrawer = document.querySelector("[data-stage-drawer]");
    const stageDrawerToggle = document.querySelector("[data-stage-queue-toggle]");
    const stageDrawerClose = document.querySelector("[data-stage-drawer-close]");
    if (stageDrawer && stageDrawerToggle) {
        stageDrawerToggle.addEventListener("click", () => {
            const open = stageDrawer.classList.toggle("open");
            stageDrawer.setAttribute("aria-hidden", String(!open));
        });
        if (stageDrawerClose) {
            stageDrawerClose.addEventListener("click", () => {
                stageDrawer.classList.remove("open");
                stageDrawer.setAttribute("aria-hidden", "true");
            });
        }
        // 点击舞台区域关闭抽屉（排除队列按钮本身，避免刚打开就被关闭）
        stage.addEventListener("click", (event) => {
            if (stageDrawer.classList.contains("open")
                && !stageDrawer.contains(event.target)
                && !event.target.closest("[data-stage-queue-toggle]")) {
                stageDrawer.classList.remove("open");
                stageDrawer.setAttribute("aria-hidden", "true");
            }
        });
    }

    audio?.addEventListener("loadedmetadata", () => { lastFrame=-1; });
    window.addEventListener("resize", () => { measuredTitle=null;lastFrame=-1;centerActiveRow=true; });
    // 画布按实际宽度保持清晰
    function resizeCanvas() {
        if (!canvas) {
            return;
        }
        const ratio = Math.min(2,window.devicePixelRatio || 1);
        const width = Math.max(320,Math.round(canvas.clientWidth*ratio));
        if (canvas.width !== width) {
            canvas.width = width;
            canvas.height = Math.round(132*ratio);
            drawSpectrum(stageTime());
        }
    }
    if (canvas && typeof ResizeObserver !== "undefined") {
        const ro = new ResizeObserver(resizeCanvas);
        ro.observe(canvas);
    }




    // ---------- 启动 ----------
    if (RENDER_MODE) {
        // 渲染模式：铺满全屏、隐藏辅助 UI、音频静音冻结
        document.body.classList.add("render-mode");
        if (audio) {
            audio.pause();
            audio.muted = true;
        }
        window.__stageSetFrame = (i, fps = FPS) => {
            renderT = i / fps;
            applyStage(renderT);
            return i;
        };
        window.__stageState = () => ({
            t: renderT,
            rows: rows.length,
            active: activeRow ? activeRow.dataset.time : null,
            duration: stageDuration(),
            cdAngle: stage.style.getPropertyValue("--cd-angle"),
            canvasPixels: canvas ? `${canvas.width}x${canvas.height}` : null
        });
        window.__stageReady = true;
        applyStage(0);
    } else {
        raf = requestAnimationFrame(tick);
    }

    // 调试：暴露时间线
    window.__stageTimeline = {
        now: stageTime,
        apply: applyStage
    };
})();
