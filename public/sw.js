const cacheName='kochavit-shell-077';
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(['/','/screens.js','/app.js','/bank.js','/studio.js','/activity.js','/pickers.js','/journey.js','/workshop.js','/quest-builder.js','/polish.js','/polish.css','/design.css','/icons.js','/ui.css','/fonts/ui-Regular.woff','/fonts/ui-Bold.woff','/icons/brand.svg','/style.css','/icon.png','/manifest.webmanifest']))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('kochavit-shell-')&&k!==cacheName).map(k=>caches.delete(k))))));
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);
 if(e.request.method!=='GET'||url.origin!==self.location.origin||!['/','/screens.js','/app.js','/style.css','/icon.png','/manifest.webmanifest'].includes(url.pathname))return;
 e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)));
});
