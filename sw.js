/* Solo se guardan los recursos públicos de esta aplicación. */
'use strict';
const ROOT=self.registration.scope;
const PREFIX='presupuestos-alarmas:'+new URL(ROOT).pathname+':';
// Cambiar la revisión al publicar archivos nuevos para renovar la caché completa.
const CACHE=PREFIX+'v4-1';
const toURL=path=>new URL(path,ROOT).href;
const RESOURCES=[
 'index.html','manifest.webmanifest','base.css','styles.css?v=4','tarifas.css','instalar.css',
 'instalar.js','app.js?v=4','document.js?v=4','model.js?v=4','tarifas.js?v=3',
 'acceso.css','acceso.js','contenido.js?v=4',
 'assets/icons.js','assets/resources.js','assets/qr.js','assets/marca.png','assets/equipo.png',
 'assets/negocio.svg','assets/vivienda.svg','assets/R.woff','assets/T.woff','assets/B.woff','assets/U.woff',
 'app-192.png','app-512.png','app-maskable.png','app-180.png'
].map(toURL);
const KNOWN=new Set(RESOURCES);
const INDEX=toURL('index.html');
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(RESOURCES.map(url=>new Request(url,{cache:'reload',credentials:'same-origin'})));
  await self.skipWaiting();
 })());
});
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)));
  await self.clients.claim();
 })());
});
self.addEventListener('fetch',event=>{
 const req=event.request;
 if(req.method!=='GET'||!req.url.startsWith(ROOT)||req.headers.has('range'))return;
 let key=req.url;
 if(req.mode==='navigate'){
  const url=new URL(req.url);
  url.search='';url.hash='';
  if(url.href!==ROOT&&url.href!==INDEX)return;
  key=INDEX;
 }
 if(!KNOWN.has(key))return;
 event.respondWith((async()=>{
  let hit;
  try{hit=await caches.match(key,{cacheName:CACHE})}catch{}
  return hit || fetch(req);
 })());
});
