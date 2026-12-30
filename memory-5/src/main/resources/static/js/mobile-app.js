(()=>{
    const link=(rel,href)=>{if(!document.querySelector(`link[rel="${rel}"]`)){const element=document.createElement('link');element.rel=rel;element.href=href;document.head.append(element);}};
    const meta=(name,content)=>{if(!document.querySelector(`meta[name="${name}"]`)){const element=document.createElement('meta');element.name=name;element.content=content;document.head.append(element);}};
    link('manifest','/manifest.webmanifest');link('apple-touch-icon','/images/app/icon-180.png');
    meta('theme-color','#142c3c');meta('apple-mobile-web-app-capable','yes');meta('apple-mobile-web-app-title','Sekai Song');
    if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
})();
