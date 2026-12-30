// 只整理展示层，保留原文件及原始行时间。
(() => {
    const marks = /<(\d+):([0-5]?\d)(?:[.:](\d{1,3}))?>/g;
    const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter() : null;
    const letters = s => segmenter ? Array.from(segmenter.segment(s), item => item.segment) : Array.from(s);
    function parse(raw, start) {
        let cursor = 0, clean = '';
        const stops = [];
        for (const m of raw.matchAll(marks)) {
            clean += raw.slice(cursor, m.index);
            cursor = m.index + m[0].length;
            const at = 60*Number(m[1])+Number(m[2])+Number('0.'+(m[3]||0));
            const length = letters(clean.trim()).length;
            if (at >= start && (!stops.length || at >= stops.at(-1).at)) stops.push({at,length,offset:letters(clean.trimStart()).length});
        }
        const text = (clean+raw.slice(cursor)).trim();
        if (!text || !stops.length) return {text};
        const count = letters(text).length;
        if (stops[0].length) stops.unshift({at:start,length:0,offset:0});
        function position(t,end) {
            let a = stops[0], b;
            if(t < a.at)return {fill:0,index:0,from:0,to:0};
            for(let j=1;j<stops.length;j++){
                if(t < stops[j].at){ b=stops[j]; break; }
                a=stops[j];
            }
            const limit = Math.min(end,b?.at ?? end);
            const fraction = Math.min(1,Math.max(0,(t-a.at)/Math.max(.001,limit-a.at)));
            const pos = a.length+fraction*((b?.length ?? count)-a.length);
            // pv38sync: half-open LRC interval. A repeated boundary marks a rest.
            const from=Math.min(count,a.offset), to=t<limit ? Math.min(count,b?.offset ?? count) : from;
            return {fill:pos/count,index:Math.min(count-1,Math.floor(pos)),from,to};
        }
        return {text,position,end:stops.at(-1).length===count ? stops.at(-1).at : null};
    }
    const lines = new Map();
    for(const row of document.querySelectorAll('#lyrics p[data-time]')){
        const b=row.querySelector('b'), start=Number(row.dataset.time);
        if(!b || !Number.isFinite(start))continue;
        const cue=parse(b.textContent,start);
        if(!cue.text){row.remove();continue;}
        const main=lines.get(start);
        if(!main){
            lines.set(start,row);
            row.sekaiCue=cue;
            b.textContent=cue.text;
            continue;
        }
        row.remove();
        const original=main.sekaiCue;
        if(original.text===cue.text){
            if(!original.position && cue.position){
                original.position=cue.position;
                original.end=cue.end;
            }
            continue;
        }
        original.extra ||= [];
        if(original.extra.includes(cue.text))continue;
        original.extra.push(cue.text);
        const sub=document.createElement('small');
        sub.style.cssText='display:block;font-size:.68em;line-height:1.45;opacity:.85;overflow-wrap:anywhere';
        sub.textContent=cue.text;
        main.append(sub);
    }
    const counts=new Map();
    for(const [,row] of [...lines].sort(([a],[b])=>a-b)){
        const cue=row.sekaiCue;
        const key=cue.text.trim().replace(/\s+/g,' ').toLowerCase();
        cue.occurrence=counts.get(key) || 0;
        counts.set(key,cue.occurrence+1);
    }
})();

