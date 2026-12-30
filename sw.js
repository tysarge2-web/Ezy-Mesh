// Ezy-Mesh-Mods v1.5.1: mobile file-picker compatibility.
const CACHE='ezy-mobile-v151';
const ROOT=self.registration.scope;
const INDEX=new URL('index.html',ROOT).href;
const ASSETS=['manifest.webmanifest','icon-192.png','icon-512.png'].map(p=>new URL(p,ROOT).href);
async function patchedIndex(response){
  if(!response.ok)throw new Error('Editor unavailable: '+response.status);
  let html=await response.text();
  // Phone document providers may not recognise STL/EMM extensions. Keep the
  // existing editor's format validation, but allow the native picker to list all files.
  html=html.replace('z("fileInput").accept=[...Wl,"emm"].map(i=>"."+i).join(",");','z("fileInput").removeAttribute("accept");')
           .replace('z("partInput").accept=Wl.map(i=>"."+i).join(",");','z("partInput").removeAttribute("accept");')
           .replace('<title>Ezy-Mesh-Mods · an Argent Production</title>','<title>Ezy-Mesh-Mods 1.5.1 · an Argent Production</title>');
  // Remove any filter after editor initialization and immediately before either picker opens.
  const fallback='<script>document.addEventListener("click",function(e){const b=e.target.closest("#open,#importPart");if(b){const f=document.getElementById(b.id==="open"?"fileInput":"partInput");if(f)f.removeAttribute("accept")}},true);window.addEventListener("load",function(){for(const id of ["fileInput","partInput"]){const f=document.getElementById(id);if(f)f.removeAttribute("accept")}});</script>';
  html=html.replace('</body>',fallback+'</body>');
  const headers=new Headers(response.headers);
  for(const key of ['content-length','content-encoding','etag','last-modified'])headers.delete(key);
  headers.set('content-type','text/html; charset=utf-8');
  return new Response(html,{status:200,headers});
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(ASSETS.map(url=>new Request(url,{cache:'reload'})));
  await cache.put(INDEX,await patchedIndex(await fetch(INDEX,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await caches.delete('ezy-mobile-v1');
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||!url.href.startsWith(ROOT))return;
  if(event.request.mode==='navigate'&&(url.pathname===new URL(ROOT).pathname||url.pathname===new URL(INDEX).pathname)){
    event.respondWith((async()=>{
      const cache=await caches.open(CACHE);
      try{
        const page=await patchedIndex(await fetch(INDEX,{cache:'no-cache'}));
        await cache.put(INDEX,page.clone());
        return page;
      }catch{
        return await cache.match(INDEX)||new Response('Connect to the internet to load Ezy-Mesh-Mods.',{status:503});
      }
    })());
  }else if(ASSETS.includes(url.href))event.respondWith(caches.open(CACHE).then(cache=>cache.match(event.request)).then(response=>response||fetch(event.request)));
});