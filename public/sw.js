const VERSION="cl-pwa-v2";
const SHELL=VERSION+"-shell";
const STATIC=VERSION+"-static";
const DATA=VERSION+"-data";
const OFFLINE="/offline";
const PUBLIC_DATA=["/api/content","/api/discovery"];
self.addEventListener("install",event=>event.waitUntil(caches.open(SHELL).then(cache=>cache.addAll([OFFLINE,"/icons/icon.svg"])).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>!key.startsWith(VERSION)).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener("message",event=>{if(event.data==="SKIP_WAITING")self.skipWaiting();});
self.addEventListener("fetch",event=>{
 const req=event.request;if(req.method!=="GET")return;
 const url=new URL(req.url);if(url.origin!==self.location.origin||req.headers.has("range"))return;
 if(url.pathname.startsWith("/api/")&&!PUBLIC_DATA.includes(url.pathname))return;
 if(PUBLIC_DATA.includes(url.pathname)){event.respondWith(networkThenCache(req,DATA));return;}
 if(url.pathname.startsWith("/_next/static/")||url.pathname.startsWith("/icons/")){event.respondWith(cacheFirst(req,STATIC));return;}
 if(req.mode==="navigate"&&!url.pathname.startsWith("/admin"))event.respondWith(fetch(req).catch(()=>caches.match(OFFLINE)));
});
async function networkThenCache(req,name){const cache=await caches.open(name);try{const res=await fetch(req);if(res.ok)await cache.put(req,res.clone());return res;}catch{const hit=await cache.match(req);return hit||new Response("[]",{status:503,headers:{"Content-Type":"application/json"}});}}
async function cacheFirst(req,name){const cache=await caches.open(name);const hit=await cache.match(req);if(hit)return hit;const res=await fetch(req);if(res.ok)await cache.put(req,res.clone());return res;}
