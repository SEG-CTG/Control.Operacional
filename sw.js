/* Control Operacional: permite abrir y recargar la aplicación sin señal.
   Aquí se guardan los archivos de la aplicación; los datos los guarda index.html. */
const CACHE='control-op-offline-v1';
const PAGE=new URL('./index.html',self.location).href;
const HOME=new URL('./',self.location).href;
const SDK=['app','database','auth'].map(n=>`https://www.gstatic.com/firebasejs/12.19.0/firebase-${n}.js`);
const EXTRA=['./manifest.json','./apple-touch-icon.png'].map(u=>new URL(u,self.location).href);

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    const page=await fetch(PAGE,{cache:'reload'});
    if(!page.ok)throw new Error('No se pudo guardar la aplicación');
    await cache.put(PAGE,page);
    await cache.addAll(SDK);
    await Promise.allSettled(EXTRA.map(u=>cache.add(u)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const names=await caches.keys();
    await Promise.all(names.filter(n=>/^control-op-/.test(n)&&n!==CACHE).map(n=>caches.delete(n)));
    await self.clients.claim();
  })());
});

/* La página: primero la red (para recibir actualizaciones); si no responde, la copia guardada. */
async function page(request){
  const cache=await caches.open(CACHE);
  const net=fetch(request).then(async r=>{
    if(r.ok&&!r.redirected)await cache.put(PAGE,r.clone());
    return r;
  });
  const slow=new Promise(res=>setTimeout(res,4000));
  try{
    const r=await Promise.race([net,slow]);
    if(r&&r.ok)return r;
    return (await cache.match(PAGE))||r||await net;
  }catch(e){
    return (await cache.match(PAGE))||Response.error();
  }
}

/* Librerías, fuentes e iconos: primero la copia guardada. */
async function asset(request){
  const cache=await caches.open(CACHE);
  const saved=await cache.match(request.url);
  if(saved)return saved;
  const r=await fetch(request);
  if(r.ok||r.type==='opaque')await cache.put(request.url,r.clone());
  return r;
}

self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url),clean=url.origin+url.pathname;
  if(request.mode==='navigate'){
    if(clean===HOME||clean===PAGE)event.respondWith(page(request));
    return;
  }
  if(SDK.includes(request.url)||EXTRA.includes(request.url)||url.hostname==='fonts.googleapis.com'||url.hostname==='fonts.gstatic.com')
    event.respondWith(asset(request));
});
