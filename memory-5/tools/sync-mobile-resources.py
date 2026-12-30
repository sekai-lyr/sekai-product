"""Bundle the shared mobile performance resources for Android and iOS."""
from pathlib import Path
import shutil
root=Path(__file__).resolve().parents[1]
static=root/'src/main/resources/static';assets=root/'android-app/app/src/main/assets/web';assets.mkdir(parents=True,exist_ok=True)
js=['site-theme','mobile-app','app-motion','circular-selection','songs-selection','playlists-selection','local-library-covers','local-player','mobile-stage','metadata-worker']
for name in js:
 dst=assets/f'js/{name}.js';dst.parent.mkdir(exist_ok=True);shutil.copy2(static/f'js/{name}.js',dst)
for name in ['app','site-theme','library-experience','songs-selection','playlists-selection','circular-selection','local-player','playlist-audit','mobile-performance']:
 dst=assets/f'css/{name}.css';dst.parent.mkdir(exist_ok=True);shutil.copy2(static/f'css/{name}.css',dst)
(assets/'js/vendor').mkdir(exist_ok=True)
shutil.copy2(static/'js/vendor/local-metadata.js',assets/'js/vendor/local-metadata.js')
shutil.copy2(static/'js/vendor/local-metadata.js.LEGAL.txt',assets/'js/vendor/local-metadata.js.LEGAL.txt')
shutil.copy2(static/'mobile-stage.html',assets/'mobile-stage.html')
(assets/'images').mkdir(exist_ok=True);shutil.copy2(static/'images/app/icon-192.png',assets/'images/login-music-room.png')

from pathlib import Path
import json
r=Path(__file__).resolve().parents[1];static=r/'src/main/resources/static'
# Keep the serial worker protocol, without its network import.
worker='self.window=self;\n'+(static/'js/vendor/local-metadata.js').read_text(encoding='utf-8-sig')+'\nlet queue=Promise.resolve();'+(static/'js/metadata-worker.js').read_text(encoding='utf-8-sig').split('let queue=Promise.resolve();',1)[1]
stage=(static/'mobile-stage.html').read_text(encoding='utf-8-sig')
stage=stage.replace('<script src="/js/mobile-stage.js?v=20261112p2"></script>','<script>'+(static/'js/mobile-stage.js').read_text(encoding='utf-8-sig').replace('</script','<\\/script')+'</script>')
extra='\nif(window.SekaiMobile){window.SekaiMobile.workerSource='+json.dumps(worker,ensure_ascii=False)+';window.SekaiMobile.stageHTML='+json.dumps(stage,ensure_ascii=False)+';}\n'
f=r/'android-app/app/src/main/assets/web/js/site-theme.js';f.write_text((static/'js/site-theme.js').read_text(encoding='utf-8')+extra,encoding='utf-8')
ios=r/'ios-app/SekaiSong/MobileAssets';ios.mkdir(exist_ok=True)
helper=(static/'js/site-theme.js').read_text(encoding='utf-8').split('(()=>{\n    const mobile=',1)[1]
helper='(()=>{\n    const mobile='+helper
line="const css=document.createElement('link');css.rel='stylesheet';css.href='/css/mobile-performance.css?v=20261112p2';document.head.append(css);"
inline="const css=document.createElement('style');css.textContent="+json.dumps((static/'css/mobile-performance.css').read_text(encoding='utf-8-sig'),ensure_ascii=False)+";(document.head||document.documentElement).append(css);"
assert line in helper
helper=helper.replace(line,inline)
nav='''
document.addEventListener('DOMContentLoaded',()=>{
    const toggle=document.querySelector('[data-sidebar-toggle]');
    const sidebar=toggle?.closest('.sidebar');
    const scrim=sidebar?.querySelector('[data-sidebar-scrim]');
    const close=()=>{sidebar?.classList.remove('nav-open');toggle?.setAttribute('aria-expanded','false');if(scrim)scrim.hidden=true;document.body.classList.remove('nav-scroll-lock');};
    toggle?.addEventListener('click',()=>{const open=sidebar.classList.toggle('nav-open');toggle.setAttribute('aria-expanded',String(open));if(scrim)scrim.hidden=!open;document.body.classList.toggle('nav-scroll-lock',open);});
    scrim?.addEventListener('click',close);
    sidebar?.querySelector('[data-sidebar-panel]')?.addEventListener('click',event=>{if(event.target.closest('a'))close();});
},{once:true});
'''
runtime="(()=>{const start=()=>{\n"+helper+extra+nav+"\n};if(document.documentElement)start();else{const observer=new MutationObserver(()=>{if(document.documentElement){observer.disconnect();start();}});observer.observe(document,{childList:true});}})();"
(ios/'mobile-runtime.js').write_text(runtime,encoding='utf-8')
clients="if(document.getElementById('local-stage')){\n"+(static/'js/local-player.js').read_text(encoding='utf-8')+'\n}\n'+(static/'js/local-library-covers.js').read_text(encoding='utf-8')
(ios/'mobile-clients.js').write_text(clients,encoding='utf-8')
rules=[{'trigger':{'url-filter':r'^https://(www\.)?sekaisong\.com/js/(circular-selection|app-motion|songs-selection|playlists-selection|local-player|local-library-covers)\.js(\?.*)?$','resource-type':['script']},'action':{'type':'block'}}]
(ios/'rules.json').write_text(json.dumps(rules),encoding='utf-8')
print('Native performance resources include inline lightweight player and offline metadata worker')

import shutil
shutil.copy2(static/'js/vendor/local-metadata.js.LEGAL.txt',ios/'local-metadata.LEGAL.txt')
