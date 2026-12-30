const id="sekai-memory-book-v2";
self.addEventListener("install",e=>e.waitUntil(caches.open(id).then(c=>c.addAll(["./login","./css/login.css","./css/app.css","./images/yinghua.png"])).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.delete("sekai-memory-book-v1").then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=="GET" || !u.href.startsWith(self.registration.scope))return;
 if(e.request.mode==="navigate" || ["style","image","script"].includes(e.request.destination))
 e.respondWith(fetch(e.request).catch(()=>caches.open(id).then(c=>c.match(e.request.mode==="navigate"?"./login":e.request)).then(r=>r||Response.error())));
});
