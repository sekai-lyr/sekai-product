// SekaiMusic · 24–50 号动态歌词与导演转场引擎 (12维真实音频驱动 / 27种独立文字演出与转场)
// 绝对不修改第 1–23 号演出：仅在 mode.flat === true 时接管渲染。
window.SekaiInk = function (canvas, mode) {
    const [scale, offset, strength] = mode.ink || [1, 0, 1];
    const map = document.createElement('canvas');
    map.width = 64; map.height = 36;
    const pen = map.getContext('2d', { willReadFrequently: true });
    let pixels = null;
    function sample() {
        pen.drawImage(canvas, 0, 0, 64, 36);
        pixels = pen.getImageData(0, 0, 64, 36).data;
    }
    function luminanceAt(nx, ny) {
        if (!pixels) return 0.25;
        const col = Math.max(1, Math.min(62, Math.floor(nx * 64)));
        const row = Math.max(1, Math.min(34, Math.floor(ny * 36)));
        let sum = 0;
        for (let j = row - 1; j <= row + 1; j++) {
            for (let i = col - 1; i <= col + 1; i++) {
                const k = (j * 64 + i) * 4;
                sum += (pixels[k] * 0.2126 + pixels[k + 1] * 0.7152 + pixels[k + 2] * 0.0722) / 255;
            }
        }
        return sum / 9;
    }
    function outline(x, y, color) {
        if (!pixels) return 0.065;
        const lum = luminanceAt(x, y);
        const rgb = parseInt(color.slice(1), 16);
        const val = (((rgb >> 16) * 0.2126 + ((rgb >> 8) & 255) * 0.7152 + (rgb & 255) * 0.0722) / 255);
        const diff = Math.abs(val - lum);
        return Math.min(0.12, (0.042 + Math.max(0, 0.55 - diff) * 0.14) * strength);
    }
    return { sample, luminanceAt, outline, scale, offset };
};

window.SekaiTypeStage = function (canvas, c, mode, timeline) {

    const ink = window.SekaiInk(canvas, mode);
    const volume = window.SekaiVolume(canvas, mode);
    const { sin, cos, PI, abs, min, max, pow, exp, sqrt } = Math;
    const tau = PI * 2;
    const style = mode.engine;

    const serifSet = new Set(['seal', 'brush', 'fans', 'petal', 'rain', 'eclipse', 'bloom', 'confetti', 'comet', 'vinyl']);
    const calliSet = new Set(['seal', 'brush', 'fans', 'tiles']);
    const monoSet = new Set(['radar', 'ticker', 'telegram', 'pulse']);

    const font = (size, weight) => {
        const s = Math.max(10, size);
        if (calliSet.has(style)) return `${weight || 700} ${s}px "KaiTi","STKaiti","Songti SC","SimSun",serif`;
        if (monoSet.has(style)) return `${weight || 700} ${s}px "Consolas","JetBrains Mono","Microsoft YaHei",monospace`;
        if (serifSet.has(style)) return `${weight || 700} ${s}px "Songti SC","Noto Serif SC","SimSun",Georgia,serif`;
        return `${weight || 900} ${s}px "Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif`;
    };

    const segmenter = typeof Intl.Segmenter === 'function'
        ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
        : null;
    const splitGraphemes = text => segmenter
        ? Array.from(segmenter.segment(text), g => g.segment)
        : Array.from(text);

    const clamp = (x, a = 0, b = 1) => min(b, max(a, x));
    const fract = x => x - Math.floor(x);
    const rand = i => fract(sin(i * 77.13 + 7.1) * 43758.5453);

    // Smooth AMLL emphasis & Flutter fastOutSlowIn curves
    const emphasis = [0.0,0.1878,0.3542,0.5011,0.6294,0.7394,0.8308,0.9034,0.9563,0.9889,1.0,0.9654,0.8724,0.7397,0.5864,0.4305,0.2865,0.1655,0.0748,0.0188,0.0];
    const settle = [0.0,0.0058,0.0259,0.066,0.1339,0.2366,0.3673,0.5,0.6136,0.7043,0.7756,0.8317,0.876,0.9109,0.9382,0.9594,0.9753,0.9867,0.9944,0.9986,1.0];
    const sampleCurve = (tbl, x) => {
        const p = clamp(x) * 20, i = min(19, Math.floor(p));
        return tbl[i] + (tbl[i + 1] - tbl[i]) * (p - i);
    };

    // Per-mode curated palette & spatial composition layout (breaks uniform left-text/right-model template!)
    // pos: [xFrac(-0.5..0.5), yFrac(-0.5..0.5)] relative to stage center in 1000-unit coords
    const DESIGN = {
        press:    { fg: '#fff6e2', ac: '#ff4732', bg: '#160d0c', sub: '#f0d8b2', pos: [0.0, -0.34], chorusPos: [0.0, -0.32], scrim: 0.36 },
        eclipse:  { fg: '#ffffff', ac: '#ffb85c', bg: '#14161a', sub: '#ebe0cf', pos: [0.0, 0.28],  chorusPos: [0.0, 0.26],  scrim: 0.34 },
        loom:     { fg: '#fff2d8', ac: '#f49368', bg: '#0b2220', sub: '#d8e6cc', pos: [0.0, 0.27],  chorusPos: [0.0, 0.25],  scrim: 0.34 },
        piano:    { fg: '#fffaf0', ac: '#ffb35c', bg: '#100c18', sub: '#e2d5c4', pos: [0.0, -0.29], chorusPos: [0.0, -0.27], scrim: 0.34 },
        telegram: { fg: '#dcffeb', ac: '#55f2c1', bg: '#0a1820', sub: '#9cd8c8', pos: [0.0, -0.24], chorusPos: [0.0, -0.22], scrim: 0.32 },
        petal:    { fg: '#fff3f0', ac: '#ff8fb0', bg: '#260b1d', sub: '#f6cad6', pos: [-0.26, 0.0], chorusPos: [-0.24, 0.0], scrim: 0.30 },
        ribbon:   { fg: '#f6fcff', ac: '#5ce4ff', bg: '#0a1030', sub: '#b8dcff', pos: [0.0, -0.28], chorusPos: [0.0, -0.26], scrim: 0.28 },
        split:    { fg: '#fff9f0', ac: '#ff5252', bg: '#140c1f', sub: '#9fd0ff', pos: [0.0, 0.29],  chorusPos: [0.0, 0.27],  scrim: 0.34 },
        orbit:    { fg: '#fff8e8', ac: '#f5be66', bg: '#071126', sub: '#cbd8f0', pos: [0.0, 0.29],  chorusPos: [0.0, 0.27],  scrim: 0.28 },
        cutout:   { fg: '#fff8ea', ac: '#ff8c54', bg: '#1f1512', sub: '#ecd6b4', pos: [0.0, 0.29],  chorusPos: [0.0, 0.27],  scrim: 0.38 },
        vinyl:    { fg: '#fff0d4', ac: '#ff857c', bg: '#170f20', sub: '#e2c5a6', pos: [0.0, -0.30], chorusPos: [0.0, -0.28], scrim: 0.34 },
        ticker:   { fg: '#ffe380', ac: '#ff6a2b', bg: '#100d10', sub: '#d8b878', pos: [0.0, 0.0],   chorusPos: [0.0, 0.0],   scrim: 0.38 },
        rain:     { fg: '#e6f8ff', ac: '#7de0ff', bg: '#081e2e', sub: '#b9dce8', pos: [-0.25, -0.02],chorusPos:[-0.23, -0.02],scrim: 0.32 },
        prism:    { fg: '#ffffff', ac: '#ffe078', bg: '#13263d', sub: '#e6f4ff', pos: [0.0, 0.30],  chorusPos: [0.0, 0.28],  scrim: 0.34 },
        seal:     { fg: '#fff5e0', ac: '#e03e2d', bg: '#1a120d', sub: '#e8d0ad', pos: [-0.29, -0.02],chorusPos:[-0.28, -0.02],scrim: 0.38 },
        pulse:    { fg: '#f4ffff', ac: '#26f7e0', bg: '#07121e', sub: '#ff6ab0', pos: [0.0, -0.32], chorusPos: [0.0, -0.30], scrim: 0.30 },
        fans:     { fg: '#fff4d8', ac: '#f6c45c', bg: '#220b10', sub: '#e8c89c', pos: [0.0, 0.29],  chorusPos: [0.0, 0.27],  scrim: 0.34 },
        film:     { fg: '#fff5dc', ac: '#ffaa4f', bg: '#0e1116', sub: '#d6c6a6', pos: [0.22, -0.26],chorusPos: [0.20, -0.24],scrim: 0.32 },
        bloom:    { fg: '#f4ffea', ac: '#c8f274', bg: '#0b221c', sub: '#cde2c2', pos: [0.0, -0.29], chorusPos: [0.0, -0.27], scrim: 0.34 },
        stairs:   { fg: '#fff4e6', ac: '#ffaa64', bg: '#171238', sub: '#d6c4f2', pos: [-0.16, -0.26],chorusPos:[-0.14, -0.24],scrim: 0.32 },
        radar:    { fg: '#d6ffe6', ac: '#38ffa4', bg: '#051a1b', sub: '#84d8be', pos: [0.0, -0.32], chorusPos: [0.0, -0.30], scrim: 0.34 },
        tiles:    { fg: '#fff7e4', ac: '#f2b857', bg: '#18110c', sub: '#dfd0b8', pos: [0.0, -0.32], chorusPos: [0.0, -0.30], scrim: 0.36 },
        brush:    { fg: '#1a2024', ac: '#c23424', bg: '#f2ebdb', sub: '#3e4a4c', pos: [-0.22, -0.22],chorusPos:[-0.20, -0.20],scrim: 0.20, lightBg: true },
        tide:     { fg: '#f4fdff', ac: '#ffc066', bg: '#071b30', sub: '#a9e2e8', pos: [0.0, -0.30], chorusPos: [0.0, -0.28], scrim: 0.30 },
        comet:    { fg: '#faf4ff', ac: '#dfa6ff', bg: '#140c28', sub: '#e2c4f6', pos: [0.0, 0.29],  chorusPos: [0.0, 0.27],  scrim: 0.32 },
        iris:     { fg: '#fff7e2', ac: '#6ce2eb', bg: '#0c0f16', sub: '#d8cfa8', pos: [0.0, 0.29],  chorusPos: [0.0, 0.27],  scrim: 0.32 },
        confetti: { fg: '#fff6de', ac: '#ffd052', bg: '#260818', sub: '#f4cc98', pos: [0.0, -0.02], chorusPos: [0.0, -0.02], scrim: 0.32 }
    };
    const cfg = DESIGN[style] || DESIGN.ribbon;

    let profile = null;
    let cachedText = null, letters = [];
    let energySum = null;

    // 12-dimensional real audio feature extractor with deterministic fallback
    function computeAudio(time, index, still, rowSection) {
        if (still) {
            return { rms: 0.15, bass: 0.12, mid: 0.15, treble: 0.10, beatPulse: 0, transient: 0, sectionEnergy: 0.35, isChorus: 0, bpm: 0 };
        }
        // Prefer the decoded timeline: it survives pauses and random access.
        const live = profile?.bass?.length ? null : draw.spectrum?.();
        const fps = profile?.fps || 20;
        const count = profile?.bass?.length || 0;
        const position = clamp(time * fps, 0, max(0, count - 1));
        const bin = Math.floor(position);
        const band = (data, fallback) => {
            if (!data?.length) return fallback;
            const a = data[bin] ?? fallback;
            return a + ((data[bin+1] ?? a) - a) * (position - bin);
        };
        const bass = band(profile?.bass, live?.bass ?? 0);
        const mid = band(profile?.vocal, live?.vocal ?? 0);
        const treble = band(profile?.treble, live?.treble ?? 0);
        const rms = clamp(sqrt(0.42*bass*bass + 0.38*mid*mid + 0.20*treble*treble));
        const past = max(0, bin - Math.round(0.15*fps));
        const energy = i => 0.42*profile.bass[i]**2 + 0.38*(profile.vocal?.[i] ?? 0)**2 + 0.20*(profile.treble?.[i] ?? 0)**2;
        const transient = count ? clamp((rms - sqrt(energy(past))) * 3.8) : 0;

        // Beat pulse from real onset timestamps & weights
        let beatPulse = 0;
        if (profile?.onsets?.length) {
            const onsets = profile.onsets;
            let lo = 0, hi = onsets.length;
            while (lo < hi) {
                const m = (lo + hi) >>> 1;
                if (onsets[m] <= time) lo = m + 1; else hi = m;
            }
            const k = lo - 1;
            if (k >= 0) {
                const dt = time - onsets[k];
                if (dt >= 0 && dt < 0.45) {
                    beatPulse = clamp((profile.weights?.[k] ?? 0.8) * exp(-dt * 7.5));
                }
            }
        } else {
            beatPulse = clamp(transient * 1.15 + max(0, bass - 0.55) * 0.8);
        }

        // Integrate the full eight-second window without aliasing the kick pattern.
        let sectionEnergy = rms;
        if (energySum) {
            const from = max(0, bin - Math.round(4*fps));
            const to = min(count, bin + Math.round(4*fps) + 1);
            sectionEnergy = clamp((energySum[to]-energySum[from])/(to-from));
        }
        const isChorusTag = rowSection === 'chorus' || rowSection === 'peak';
        const isChorus = isChorusTag ? 1.0 : clamp((sectionEnergy - 0.58) * 3.2);

        return { rms, bass, mid, treble, beatPulse, transient, sectionEnergy, isChorus, bpm: profile?.bpm || 0 };
    }

    function draw(time, index, progress, text, next, freeze, zoom = 1, speed = 1, phase = 0, prev = '', start = 0, older = '', span = 4) {
        const w = 1000 * canvas.width / max(1, canvas.height);
        const half = w / 2;
        const tall = w < 1050;
        const narrow = w < 780;
        const still = freeze || span < 0.45;
        const row = timeline[index];
        const cue = row?.cue;
        const isInterlude = index < 0;
        const q = still ? 0.55 : clamp(cue?.position?.(time, start + span)?.fill ?? (time - start) / max(0.01, span));

        const audio = computeAudio(time, index, freeze, row?.section);
        const duration = profile?.duration || timeline.at(-1)?.cue?.end || (timeline.at(-1)?.time ?? 175) + 5;
        const song = clamp(time / max(1, duration));
        const intro = isInterlude && start === 0;
        const outro = song > 0.94 && (isInterlude || !next);
        const ending = outro ? sampleCurve(settle, (song-0.94)/0.06) : 0;
        const titleIn = sampleCurve(settle, (time-start)/min(1.1,span*0.32));
        const titleOut = sampleCurve(settle, (start+span-time)/min(0.66,span*0.24));
        if (isInterlude || outro) audio.isChorus = 0;
        const enter = still ? 1 : isInterlude ? titleIn :
            clamp(progress + progress*(1-progress)*(0.45*(speed-1)+0.38*audio.isChorus));
        const travel = sampleCurve(settle, enter);
        const rest = 1 - travel;
        const release = (style === 'ticker' || style === 'iris' || style === 'film' || style === 'confetti') ? 0.28 : 0.20;
        const exit = still ? 0 : isInterlude ? (outro ? 0 : 1-titleOut) :
            !next || span < 1.1 ? 0 : clamp((time-start-span+release)/release);
        const leave = exit * exit;

        // 1. Render 3D WebGL2 Scene full-screen with 12-dim audio uniforms
        c.save();
        c.setTransform(canvas.height / 1000, 0, 0, canvas.height / 1000, canvas.width / 2, canvas.height / 2);
        // Short cues simplify glyph animation, never rewind the camera to time zero.
        const clock = freeze ? 0 : time*speed;
        const spatial = volume(c, clock, audio, q, {
            enter, exit, song, interlude: isInterlude ? 1 : 0, lineIndex: max(0, index)
        });
        if (!spatial) {
            c.fillStyle = cfg.bg;
            c.fillRect(-half, -500, w, 1000);
        }
        time = clock;
        if (ending > 0 && !freeze) {
            c.fillStyle = cfg.bg;
            c.globalAlpha = 0.62 * ending;
            c.fillRect(-half,-500,w,1000);
            c.globalAlpha = 1;
        }

        // 2. Prepare grapheme layout
        const safeText = text || '';
        if (safeText !== cachedText) {
            c.font = font(100);
            letters = splitGraphemes(safeText).map(ch => ({
                ch,
                width: c.measureText(ch).width / 100 + (monoSet.has(style) ? 0.08 : 0.055)
            }));
            cachedText = safeText;
        }
        const n = letters.length;
        const head = min(max(0, n - 1), Math.floor(q * n));
        const dir = index % 2 ? -1 : 1;

        // 3. Determine composition anchor (breaks uniform left-bar; shifts dynamically in chorus & portrait)
        const basePos = cfg.pos.map((v,k) => v + audio.isChorus * (cfg.chorusPos[k]-v));
        let anchorX = tall ? 0 : basePos[0] * w;
        let anchorY = tall ? (isInterlude ? 0 : 175) : basePos[1] * 1000;
        if (!tall && (style === 'tide' || style === 'brush')) anchorX = -w*0.22;
        if (!tall && style === 'radar') {anchorX = w*0.295; anchorY = -52;}
        if (!tall && style === 'ticker') anchorY = 235;
        if (!tall && style === 'pulse') {anchorX = -w*0.29; anchorY = -30;}
        if (isInterlude && !tall) anchorY += (intro ? 32 : -24);
        if (tall) anchorY = isInterlude ? 127 : 143;
        if (isInterlude) anchorY += 22*rest;
        if (!tall && style === 'split') anchorY = 265;
        if (!tall && style === 'ribbon') anchorY = -248;

        // Vertical Chinese/Japanese calligraphy layout for specific artistic modes in verse
        const isCJK = !/[a-zA-Z]{2,}/.test(safeText);
        const vertical = !isInterlude && !tall && isCJK && n >= 4 && n <= 20
            && (style === 'seal' || style === 'rain' || (style === 'petal' && audio.isChorus < 0.5));

        const maxBoxW = tall ? w * (style === 'split' || style === 'stairs' ? 0.72 : 0.78) : min(w * 0.73, (half - abs(anchorX) - 52)*1.68, abs(anchorX)>w*0.14 ? w*0.39 : w);
        const units = letters.reduce((s, g) => s + g.width, 0);
        const rows = vertical
            ? clamp(Math.ceil(n / 8), 1, 3)
            : (units <= 16 && abs(anchorX) <= w * 0.14 && !tall ? 1 : clamp(Math.round(sqrt(max(0.5, units) * (tall ? 240 : 280) / max(240, maxBoxW))), 1, tall ? 4 : 3));

        const boundary = r => {
            let at = Math.ceil(r * n / rows);
            if (r>0 && r<rows && !isCJK) {
                const radius = min(7, Math.floor(n/rows*0.32));
                for (let step=0; step<=radius; step++) {
                    if (letters[at-step-1]?.ch === ' ') { at -= step; break; }
                    if (letters[at+step-1]?.ch === ' ') { at += step; break; }
                }
            }
            return at < n && at > 0 && /[，。、！？：；…,.!?]/.test(letters[at].ch) ? at + 1 : at;
        };
        const runs = Array.from({ length: rows }, (_, r) => letters.slice(boundary(r), boundary(r + 1))).filter(r => r.length);
        const rowCount = max(1, runs.length);
        const widths = runs.map(run => run.reduce((s, g) => s + g.width, 0));
        const maxUnits = max(1, ...widths);
        const chorusBoost = 0.92 + 0.22*audio.isChorus - 0.08*ending;
        const captionCount = isInterlude ? Number(!!next) : min(2,cue?.extra?.length || 0);
        const size = vertical
            ? min(74 * zoom, 480 / max(4, ...runs.map(r => r.length)), maxBoxW / (rowCount * 1.48))
            : min((intro ? 98 : isInterlude ? 68 : 84) * zoom * chorusBoost, (tall ? 146 : 176) / rowCount, maxBoxW / maxUnits);

        // 4. Local atmospheric contrast scrim behind text region (keeps 3D scene vivid, ensures crisp readability)
        const blockW = vertical ? rowCount * size * 1.55 : maxUnits * size;
        const blockH = vertical ? max(...runs.map(r => r.length)) * size * 1.18 : rowCount * size * 1.38;
        const captionSpace = captionCount * (tall ? 30 : 41) + 24;
        anchorY = clamp(anchorY, -396 + blockH/2, (tall ? 301 : 345) - captionSpace - blockH/2);
        const scrimRad = max(blockW * 0.72, blockH * 0.92, 220);
        ink.sample();
        const localContrast = ink.outline(0.5 + anchorX/w, 0.5 + anchorY/1000, cfg.fg);
        const grad = c.createRadialGradient(anchorX, anchorY, size * 0.25, anchorX, anchorY, scrimRad);
        const scrimRGB = cfg.lightBg ? '245,239,224' : '6,10,18';
        grad.addColorStop(0, `rgba(${scrimRGB},${(min(.86,cfg.scrim + 0.12 * audio.isChorus + 2.2*max(0,localContrast-.045))).toFixed(3)})`);
        grad.addColorStop(0.65, `rgba(${scrimRGB},${(cfg.scrim * 0.45).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${scrimRGB},0)`);
        c.fillStyle = grad;
        c.fillRect(-half, -500, w, 1000);

        // 5. Mode-specific thematic HUD / stage ornament layer (subtle, bespoke per mode)
        c.save();
        c.translate(anchorX, anchorY);
        if (style === 'radar' && !isInterlude) {
            // Tactical radar azimuth arc & live scan readout
            c.strokeStyle = cfg.ac; c.lineWidth = 1.6; c.globalAlpha = 0.42 + 0.2 * audio.beatPulse;
            c.strokeRect(-blockW * 0.56, -blockH * 0.62, blockW * 1.12, blockH * 1.24);
            c.font = font(18, 600); c.fillStyle = cfg.ac; c.textAlign = 'left';
            c.fillText(`AZ ${(time * 66 % 360).toFixed(0).padStart(3, '0')}°  RNG ${(12.4 - q * 4.2).toFixed(1)} NM`, -blockW * 0.54, -blockH * 0.62 - 14);
        } else if (style === 'seal' && !isInterlude && (!tall || blockW < w-154)) {
            // Vermilion carved Chinese seal stamp beside calligraphy
            const sx = vertical ? blockW * 0.5 + 48 : blockW * 0.5 + 42;
            const sy = vertical ? blockH * 0.36 : 0;
            const stampScale = 1 + 0.55 * pow(1 - clamp(enter * 1.8), 3);
            c.save(); c.translate(sx, sy); c.scale(stampScale, stampScale);
            c.globalAlpha = clamp(enter * 1.6) * (1 - leave);
            c.fillStyle = cfg.ac; c.fillRect(-26, -26, 52, 52);
            c.strokeStyle = '#fff5e0'; c.lineWidth = 2; c.strokeRect(-21, -21, 42, 42);
            c.fillStyle = '#fff5e0'; c.font = font(30, 700); c.textAlign = 'center'; c.textBaseline = 'middle';
            c.fillText(letters[0]?.ch || '印', 0, 1);
            c.restore();
        } else if (style === 'press' && !isInterlude) {
            // Registration crop marks & plate counter
            c.strokeStyle = cfg.ac; c.lineWidth = 2; c.globalAlpha = 0.75;
            for (const sx of [-1, 1]) {
                const cx = sx * (blockW * 0.54 + 28);
                c.beginPath(); c.arc(cx, 0, 11, 0, tau); c.stroke();
                c.fillStyle = cfg.ac; c.fillRect(cx - 17, -1, 34, 2); c.fillRect(cx - 1, -17, 2, 34);
            }
        } else if (style === 'iris' || style === 'confetti') {
            // Viewfinder brackets (iris) or theatrical gold divider (confetti)
            c.strokeStyle = cfg.ac; c.lineWidth = 2.2; c.globalAlpha = 0.72 * travel * (1 - leave);
            for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
                const x = sx * (blockW * 0.54 + 22 * rest), y = sy * (blockH * 0.58 + 16 * rest);
                c.beginPath();
                if (style === 'iris') {
                    c.moveTo(x - sx * 26, y); c.lineTo(x, y); c.lineTo(x, y - sy * 22);
                } else {
                    c.moveTo(x - sx * 36, y); c.lineTo(x, y);
                }
                c.stroke();
            }
        }
        c.restore();

        // 6. Theme-specific transition clip masks (Entry & Exit choreography)
        c.save();
        c.translate(anchorX, anchorY);
        if (enter < 1 || exit > 0) {
            c.beginPath();
            const rev = 0.04 + 0.96 * travel;
            if (style === 'vinyl') {
                const radius = Math.hypot(blockW,blockH);
                c.moveTo(0,blockH);
                c.arc(0,blockH,radius,PI+leave*PI,PI+rev*PI);
                c.closePath();
            } else if (style === 'iris') {
                const r = max(blockW, blockH) * 0.85 * rev * (1 - leave);
                c.arc(0, 0, max(1, r), 0, tau);
            } else if (style === 'film' || style === 'confetti') {
                // Cinema shutter / velvet curtain clip
                const spanH = blockH * 1.4 * (style === 'film' ? rev * (1-leave) : 1);
                const spanW = style === 'confetti' ? blockW * 1.5 * rev * (1 - leave) : w;
                c.rect(-spanW / 2, -spanH / 2, spanW, spanH);
            } else if (style === 'radar' || style === 'press' || style === 'prism' || style === 'brush' || style === 'tide') {
                // Directional light/roller/radar sweep reveal
                const x0 = -blockW * 0.75 + blockW * 1.5 * leave;
                c.rect(x0, -blockH * 1.4, blockW * 1.5 * rev, blockH * 2.8);
            } else {
                c.rect(-w, -500, w * 2, 1000);
            }
            c.clip();
        }

        // 7. Relay / Context lines (previous & next line whisper for poetic continuity)
        if (!isInterlude && !vertical) {
            c.textAlign = 'center'; c.textBaseline = 'middle';
            if (prev && anchorY-blockH*.62 > -340 && (style === 'stairs' || style === 'orbit' || style === 'piano' || style === 'bloom' || style === 'confetti')) {
                c.font = font(min(26, size * 0.36), 500);
                c.fillStyle = cfg.sub;
                c.globalAlpha = 0.42 * (1 - leave);
                c.fillText(prev, style === 'stairs' ? -60 : 0, -blockH * 0.62 - 22, min(w * 0.78, maxBoxW));
            }
        }

        // 8. Per-character kinetic typography rendering (27 distinct character choreography engines!)
        c.font = font(size);
        c.textAlign = 'center';
        c.textBaseline = 'middle';

        let gIndex = 0;
        runs.forEach((run, r) => {
            const rowW = widths[r] * size;
            let cursorX = -rowW / 2;
            const rank = rowCount === 1 ? 0 : r / (rowCount - 1) - 0.5;
            if (style === 'stairs' && rowCount > 1) cursorX += rank * min(160, w * 0.14);
            if (style === 'split' && rowCount > 1) cursorX += (r % 2 ? 1 : -1) * 44;

            run.forEach(({ ch, width }, j) => {
                const i = gIndex++;
                const u = (j + 0.5) / max(1, run.length) - 0.5;
                const dx = width * size;
                const hit = still || isInterlude ? 0 : sampleCurve(emphasis, q * n - i);
                const delay = (style === 'iris' || style === 'confetti' || style === 'fans')
                    ? abs(u) * 1.4
                    : (style === 'loom' || style === 'split') ? (i % 2) * 0.55 : i / max(1, n - 1);
                const stagger = 0.24 + audio.isChorus*0.23;
                const local = still ? 1 : clamp((enter - delay * stagger) / (1-stagger));
                const f = 1 - sampleCurve(settle, local);
                const activeWord = i === head && !still && !isInterlude;
                const sung = !still && !isInterlude && i < head;

                let x = cursorX + dx / 2;
                let y = (r - (rowCount - 1) / 2) * size * 1.30;
                let rotA = 0, scX = 1, scY = 1;
                let alpha = (1 - f * 0.85) * (1-0.65*ending);
                if (vertical) {
                    x = ((rowCount - 1) / 2 - r) * size * 1.42;
                    y = (j - (run.length - 1) / 2) * size * 1.15;
                }
                cursorX += dx;

                let fillCol = activeWord ? cfg.ac : cfg.fg;
                const sign = (i % 2 ? 1 : -1);

                // Mode-specific kinetic character mechanics
                switch (style) {
                    case 'press': // Letterpress ink stamp squash + CMYK offset
                        scY = 1 - 0.72 * pow(f, 2);
                        y += hit * size * 0.06;
                        break;
                    case 'eclipse': // Curved orbital arc along corona
                        y += size * (0.48 * u * u + 0.35 * f);
                        rotA = u * 0.28 * (1 - audio.isChorus * 0.5);
                        break;
                    case 'loom': // Alternating warp/weft interlace entry
                        y += sign * size * (0.65 * f + 0.07 * hit);
                        break;
                    case 'piano': // Key-press bounce down & rebound
                        y += size * (0.34 * hit - 0.24 * f);
                        break;
                    case 'telegram': // Morse typewriter step reveal
                        if (enter < 0.75 * i / max(1, n)) return;
                        alpha = 1;
                        break;
                    case 'petal': // Floating curve drift + gentle tilt
                        x += dir * size * 0.45 * f;
                        y -= size * 0.16 * sin(u * 4 + time * 1.4) * (0.3 + audio.mid * 0.5);
                        rotA = sign * 0.22 * f + 0.05 * sin(time * 1.6 + i);
                        break;
                    case 'ribbon': // Smooth 3D wave singing
                        y += size * 0.18 * sin(u * 6.0 - q * 5.2 + time * 1.8) + f * 58;
                        rotA = 0.09 * cos(u * 6.0 - q * 5.2);
                        break;
                    case 'split': // Dual-voice red/blue split & merge
                        x += sign * size * 0.42 * f;
                        fillCol = activeWord ? cfg.ac : (i % 2 ? '#8ed4ff' : cfg.fg);
                        break;
                    case 'orbit': // Tilted planetary ring arc
                        y += size * (0.42 * u * u) + x * 0.045 * dir;
                        rotA = u * 0.22 + 0.045 * dir;
                        break;
                    case 'cutout': // Polaroid drop & slight hand-placed tilt
                        rotA = (rand(i) - 0.5) * 0.14;
                        y -= pow(f, 2) * 120;
                        break;
                    case 'vinyl': // Spin-in groove curve
                        rotA = -f * 0.48 + u * 0.18;
                        y += size * 0.36 * u * u;
                        break;
                    case 'ticker': // Split-flap mechanical vertical flip
                        scY = max(0.08, abs(cos(f * PI * 0.5)));
                        break;
                    case 'rain': // Raindrop vertical glide
                        y -= f * 64;
                        break;
                    case 'prism': // Diagonal refraction glide
                        x -= f * 54; y += f * 32;
                        break;
                    case 'seal': // Brush & seal stamp drop
                        scX = scY = 1 + 0.36 * pow(f, 2) + 0.06 * hit;
                        break;
                    case 'pulse': // Holographic glitch & energetic vocal bounce
                        y -= size * (0.14 * hit + 0.05 * audio.beatPulse * (i % 2 ? 1 : -1));
                        scX = scY = 1 + 0.08 * hit;
                        break;
                    case 'fans': // Radial fan arc unfold
                        y += u * u * size * 0.95;
                        rotA = u * 0.45 * (1 - audio.isChorus * 0.35);
                        break;
                    case 'film': // 24fps stepped projector flicker
                        y += Math.round(f * 4) * 16;
                        alpha *= (0.9 + 0.1 * audio.transient);
                        break;
                    case 'bloom': // Book page rise
                        y += f * size * 0.45;
                        break;
                    case 'stairs': // Melodic step bounce
                        y -= size * (u * 0.18 + 0.38 * f + 0.16 * hit);
                        break;
                    case 'radar': // Phosphor reveal & pulse
                        alpha *= activeWord ? 1 : (sung ? 0.95 : 0.72);
                        scX = scY = 1 + 0.06 * hit;
                        break;
                    case 'tiles': // Go stone crisp placement
                        scX = scY = 0.25 + 0.75 * clamp(local * 1.4);
                        y -= size * (0.45 * f + 0.06 * hit);
                        break;
                    case 'brush': // Ink stroke reveal
                        alpha *= clamp((enter * n - i) * 1.45);
                        break;
                    case 'tide': // Ocean wave undulation
                        y += size * 0.14 * sin(u * 4.8 + time * 2.1);
                        rotA = 0.06 * cos(u * 4.8 + time * 2.1);
                        break;
                    case 'comet': // Slanted letter glide
                        x += f * 58; y -= f * 18 + x * 0.04;
                        rotA = -0.04;
                        break;
                    case 'iris': // Optical focus pull (scale settles smoothly)
                        scX = scY = 1 + 0.22 * f + 0.05 * hit;
                        break;
                    case 'confetti': // Grand theater rise
                        y += sign * rest * 36 - hit * size * 0.08;
                        break;
                }

                // Exit scatter/fade
                if (exit > 0) {
                    const stag = clamp(exit * 1.8 - i / max(1, n) * 0.7);
                    alpha *= (1 - stag);
                    y -= stag * size * 0.28;
                }

                c.save();
                if(activeWord && audio.isChorus > 0){
                    const accent = audio.isChorus * (0.045*audio.mid + 0.055*audio.beatPulse);
                    scY *= 1+accent;
                    y -= accent*size*0.38;
                }
                c.translate(x, y);
                c.rotate(rotA);
                c.scale(scX, scY);

                // Special character carriers & optical effects
                if (style === 'loom' && f>0) {
                    c.beginPath();
                    for (let strip=0; strip<6; strip++) {
                        const breadth = size*0.21;
                        c.rect(-dx, (strip-3)*breadth, dx*2, breadth*(1-f)+0.6);
                    }
                    c.clip();
                }
                if (style === 'comet' || style === 'bloom') {
                    // A folded edge travels along each glyph, then clears the reading area.
                    const fold = dx*(0.5-f);
                    if (f>0) {
                        c.fillStyle = cfg.ac;
                        c.globalAlpha = alpha*0.68;
                        c.beginPath();
                        c.moveTo(fold,-size*0.54);
                        c.lineTo(fold+0.24*dx,-size*0.31);
                        c.lineTo(fold,size*0.54);
                        c.fill();
                        c.beginPath();
                        c.rect(-dx,-size,dx+fold,size*2);
                        c.clip();
                    }
                }
                if (style === 'ticker') {
                    // Authentic split-flap mechanical tile with center hinge line
                    c.globalAlpha = alpha * 0.94;
                    c.fillStyle = '#141215';
                    c.fillRect(-dx * 0.47, -size * 0.54, dx * 0.94, size * 1.08);
                    c.strokeStyle = '#554228'; c.lineWidth = 1.6;
                    c.strokeRect(-dx * 0.47, -size * 0.54, dx * 0.94, size * 1.08);
                    c.fillStyle = '#070608';
                    c.fillRect(-dx * 0.47, -1.5, dx * 0.94, 3);
                    c.scale(0.84, 0.84);
                    fillCol = activeWord ? '#fff8cc' : '#ffca4f';
                } else if (style === 'tiles') {
                    // Alternating obsidian black & clam-shell white Go stone backing
                    const isWhite = (i % 2 === 0);
                    c.globalAlpha = alpha * 0.95;
                    c.beginPath(); c.arc(0, 0, size * 0.50, 0, tau);
                    c.fillStyle = isWhite ? '#f8f2e2' : '#12151a'; c.fill();
                    c.lineWidth = activeWord ? 3.2 : 1.5;
                    c.strokeStyle = activeWord ? cfg.ac : (isWhite ? '#c4b08e' : '#4a5260'); c.stroke();
                    fillCol = isWhite ? '#181410' : '#fff8e8';
                    c.scale(0.76, 0.76);
                } else if (style === 'piano') {
                    // Ivory piano key badge
                    c.globalAlpha = alpha * 0.92;
                    c.fillStyle = activeWord ? cfg.ac : '#f5efe2';
                    c.fillRect(-dx * 0.45, -size * 0.52, dx * 0.90, size * 1.06);
                    c.fillStyle = '#6c5644';
                    c.fillRect(-dx * 0.45, size * 0.50, dx * 0.90, size * 0.08);
                    fillCol = '#1b1620';
                    c.scale(0.84, 0.84);
                } else if (style === 'film') {
                    // 35mm cinema film frame with sprocket holes
                    c.globalAlpha = alpha * 0.88;
                    c.fillStyle = 'rgba(14,12,14,0.82)';
                    c.fillRect(-dx * 0.50, -size * 0.64, dx, size * 1.28);
                    c.fillStyle = '#e8d8b5';
                    for (const sy of [-1, 1]) c.fillRect(-dx * 0.16, sy * size * 0.55 - 3, dx * 0.32, 6);
                } else if (style === 'pulse' || style === 'prism' || style === 'press') {
                    // Chromatic RGB split (pulse/prism) or CMYK vermilion/cyan overprint (press)
                    const off = size * (0.028 + 0.07 * f + 0.035 * hit + 0.025 * audio.transient);
                    c.globalAlpha = alpha * 0.52;
                    c.fillStyle = style === 'press' ? '#e83b28' : '#ff3d8c';
                    c.fillText(ch, -off, 0);
                    c.fillStyle = style === 'press' ? '#1c88a8' : '#32f2ff';
                    c.fillText(ch, off, 0);
                } else if ((style === 'tide' || style === 'brush') && r===rowCount-1 && !captionCount) {
                    // Water / lake mirror reflection beneath active lyric
                    c.save();
                    c.translate(0, size * 0.92);
                    c.scale(1, -0.34);
                    c.globalAlpha = alpha * 0.24;
                    c.fillStyle = fillCol;
                    c.fillText(ch, sin(time * 3.0 + i) * 3.5, 0);
                    c.restore();
                }

                // Active word tactical brackets (radar) or glowing underline
                if (activeWord && style === 'radar') {
                    c.globalAlpha = alpha;
                    c.strokeStyle = cfg.ac; c.lineWidth = 2;
                    const e = size * 0.52;
                    c.fillStyle = cfg.ac;
                    c.globalAlpha = alpha*0.68;
                    c.fillRect((q*n-i-0.5)*dx,-e,max(1, size*0.022),2*e);
                    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
                        c.beginPath();
                        c.moveTo(sx * dx * 0.28, sy * e); c.lineTo(sx * dx * 0.48, sy * e); c.lineTo(sx * dx * 0.48, sy * e * 0.62);
                        c.stroke();
                    }
                }

                // High-contrast crisp stroke + fill
                if (style !== 'ticker' && style !== 'tiles' && style !== 'piano') {
                    c.globalAlpha = alpha * 0.92;
                    c.lineJoin = 'round';
                    c.lineWidth = max(2.2, size * max(localContrast, cfg.lightBg ? 0.058 : 0.073));
                    c.strokeStyle = cfg.lightBg ? 'rgba(246,240,226,0.92)' : 'rgba(6,10,18,0.88)';
                    c.strokeText(ch, 0, 0);
                }
                if (activeWord && (style === 'pulse' || style === 'eclipse' || style === 'tide' || style === 'confetti' || style === 'prism')) {
                    // Lightweight zero-blur halo (avoids Canvas2D shadowBlur CPU stall on low-end GPUs)
                    c.globalAlpha = alpha * (0.26 + 0.14 * audio.beatPulse);
                    c.lineJoin = 'round';
                    c.lineWidth = max(5, size * 0.13);
                    c.strokeStyle = cfg.ac;
                    c.strokeText(ch, 0, 0);
                }
                c.globalAlpha = alpha;
                c.fillStyle = fillCol;
                c.fillText(ch, 0, 0);

                // Subtle active progress accent bar for lyrical emphasis
                if (activeWord && !vertical && !['tiles', 'ticker', 'piano', 'radar'].includes(style)) {
                    const mark = clamp(q * n - i);
                    c.fillStyle = cfg.ac;
                    c.globalAlpha = alpha * 0.92;
                    c.fillRect(-dx * 0.40, size * 0.54, dx * 0.80 * mark, max(2.5, size * 0.032));
                }
                c.restore();
            });
        });
        c.restore();

        // 9. Translation / Secondary Lyric & Interlude Artist Subtitle (crisp, legible, never clipped)
        const subLines = isInterlude ? (next ? [next] : []) : (cue?.extra || []).slice(0, 2);
        if (subLines.length) {
            const subSize = min(tall ? 28 : 32, max(tall ? 20 : 26, size * 0.39), w * 0.049);
            c.font = font(subSize, 600);
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            const subBaseY = anchorY + blockH * 0.5 + subSize * 1.15 + 12;
            const safeSubY = min((tall ? 300 : 342) - (subLines.length-1)*subSize*1.32, subBaseY);
            const captionWidth = min(w*0.86, (half-abs(anchorX))*1.8);
            subLines.forEach((line, k) => {
                const sy = safeSubY + k * (subSize * 1.32);
                c.globalAlpha = 0.96 * travel * (1 - leave) * (1-ending*0.7);
                c.lineJoin = 'round';
                c.lineWidth = max(4, subSize * 0.22);
                c.strokeStyle = cfg.lightBg ? 'rgba(246,240,226,0.92)' : 'rgba(6,10,18,0.88)';
                c.strokeText(line, anchorX, sy, captionWidth);
                c.fillStyle = cfg.sub;
                c.fillText(line, anchorX, sy, captionWidth);
            });
        }
        c.restore();
    }

    draw.seconds = 0.42;
    draw.applyAudioProfile = data => {
        profile = draw.music = data;
        const count = data?.bass?.length;
        energySum = count ? new Float64Array(count+1) : null;
        for (let i=0; i<count; i++) {
            const mid = data.vocal?.[i] ?? 0, high = data.treble?.[i] ?? 0;
            energySum[i+1] = energySum[i] + sqrt(0.42*data.bass[i]**2 + 0.38*mid**2 + 0.2*high**2);
        }
    };
    draw.interlude = (t, start, end, title, artist, next, freeze, zoom, speed) =>
        draw(t, -1, 1, title, artist || next, freeze, zoom, speed, 0, '', start, '', max(0.01, end - start));
    return draw;
};

// Preserve stages 1–23 untouched: only route mode.flat === true (stages 24–50) to SekaiTypeStage
(() => {
    const original = window.SekaiScene;
    window.SekaiScene = function (canvas, mode, seed, timeline = []) {
        if (!mode || !mode.flat) return original(...arguments);
        const ctx = canvas.getContext('2d', { alpha: false });
        return window.SekaiTypeStage(canvas, ctx, mode, timeline);
    };
})();
