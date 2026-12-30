(() => {
    'use strict';
    const themes = { a: 'A · 清透玻璃', b: 'B · 深色音乐舱', c: 'C · 樱花动漫', d: 'D · 黑金唱片' };
    const key = 'sekai.site.theme';
    const root = document.documentElement;
    function apply(value) {
        root.dataset.siteTheme = Object.hasOwn(themes, value) ? value : 'a';
        document.querySelectorAll('[data-site-theme-select]').forEach(select => {
            select.value = root.dataset.siteTheme;
        });
    }
    let saved;
    try { saved = localStorage.getItem(key); } catch (_) { /* Storage may be disabled. */ }
    apply(saved);
    document.addEventListener('DOMContentLoaded', () => {
        const host = document.querySelector('.sidebar-panel') || document.querySelector('.login-card, .register-card');
        if (!host) return;
        const picker = document.createElement('label');
        picker.className = 'site-theme-picker';
        const title = document.createElement('span');
        title.textContent = '网站外观';
        const select = document.createElement('select');
        select.dataset.siteThemeSelect = '';
        select.setAttribute('aria-label', '网站外观');
        for (const [id, name] of Object.entries(themes)) select.add(new Option(name, id));
        select.value = root.dataset.siteTheme;
        select.addEventListener('change', () => {
            apply(select.value);
            try { localStorage.setItem(key, select.value); } catch (_) { /* Keep the current-page choice. */ }
        });
        picker.append(title, select);
        const userBox = host.querySelector('.user-box');
        if (userBox) host.insertBefore(picker, userBox);
        else host.append(picker);
    });
    window.addEventListener('storage', event => {
        if (event.key === key || event.key === null) apply(event.newValue);
    });
})();

(()=>{
    const mobile=/Android|iPhone|iPad|SekaiSongAndroid/i.test(navigator.userAgent) ||
        (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
    if(!mobile)return;
    window.SekaiMobile={enabled:true};
    const effectsFrame=window.parent!==window && /^(folia|folia-classic|lyrics)$/.test(new URLSearchParams(location.search).get('mode') || '');
    if(!effectsFrame){
        document.documentElement.classList.add('sekai-mobile-lite');
        const css=document.createElement('link');css.rel='stylesheet';css.href='/css/mobile-performance.css?v=20261112p2';document.head.append(css);
    }
    let worker=null,workerURL=null,sequence=0;
    const requests=new Map();
    const stopWorker=message=>{
        worker?.terminate();worker=null;
        if(workerURL){URL.revokeObjectURL(workerURL);workerURL=null;}
        for(const job of requests.values()){clearTimeout(job.timer);job.reject(new Error(message));}
        requests.clear();
    };
    window.SekaiMobile.readMetadata=(file,options={})=>new Promise((resolve,reject)=>{
        if(!worker){
            try{if(window.SekaiMobile.workerSource)workerURL=URL.createObjectURL(new Blob([window.SekaiMobile.workerSource],{type:'text/javascript'}));worker=new Worker(workerURL || '/js/metadata-worker.js?v=20261112p2');}
            catch{reject(new Error('当前系统不支持后台媒体解析，请使用同名歌词与封面'));return;}
            worker.onmessage=event=>{
                const job=requests.get(event.data.id);if(!job)return;
                requests.delete(event.data.id);clearTimeout(job.timer);
                if(event.data.error)job.reject(new Error(event.data.error));else job.resolve(event.data.result);
            };
            worker.onerror=()=>stopWorker('后台媒体解析失败，请稍后重试');
        }
        const id=++sequence;
        const timer=setTimeout(()=>stopWorker('媒体信息读取超时，已保留文件名和同名素材'),15000);
        requests.set(id,{resolve,reject,timer});
        worker.postMessage({id,file,options});
    });
    window.addEventListener('pagehide',()=>stopWorker('页面已离开'),{once:true});
    const cache=new WeakMap();
    window.SekaiMobile.thumbnail=blob=>{
        if(!blob || blob.size<50000)return Promise.resolve(blob);
        if(cache.has(blob))return cache.get(blob);
        const pending=(async()=>{
            let bitmap;
            try{
                if(typeof createImageBitmap!=='function')return blob;
                bitmap=await createImageBitmap(blob,{resizeWidth:384,resizeQuality:'low'});
                const canvas=document.createElement('canvas');canvas.width=bitmap.width;canvas.height=bitmap.height;
                canvas.getContext('2d').drawImage(bitmap,0,0);
                return await new Promise(resolve=>canvas.toBlob(result=>resolve(result || blob),'image/jpeg',0.8));
            }catch{return blob;}finally{bitmap?.close();}
        })();
        cache.set(blob,pending);return pending;
    };
    document.addEventListener('DOMContentLoaded',()=>{
        document.querySelectorAll('[data-circular-selection]').forEach(root=>root.removeAttribute('data-circular-selection'));
        document.querySelectorAll('.selection-track img').forEach(image=>{image.loading='lazy';image.decoding='async';});
    },{once:true});
})();
