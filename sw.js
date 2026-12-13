/* Služba na pozadí: rýchly štart a vždy čerstvá verzia stránky. Údaje z tabuľky sa sem neukladajú. */
var CACHE='uctovnictvo-shell-v34';
var SHELL=['./','index.html','styles.css','app.js','config.js','manifest.webmanifest','icon-192.png'];
self.addEventListener('install',function(e){
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function(c){return Promise.all(SHELL.map(function(u){return c.add(new Request(u,{cache:'reload'})).catch(function(){})}))}));
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==CACHE}).map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}));
});
self.addEventListener('fetch',function(e){
  var req=e.request,url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==self.location.origin)return;
  e.respondWith((async function(){
    var cache=await caches.open(CACHE);
    var net=fetch(req,{cache:'no-cache'}).then(function(res){if(res&&res.ok)cache.put(req,res.clone());return res});
    var hit=await cache.match(req,{ignoreSearch:true})||(req.mode==='navigate'?await cache.match('index.html'):undefined);
    if(!hit)return net;
    // pomalá sieť (viac ako 3 s) alebo žiadna: použije sa uložená kópia
    var slow=new Promise(function(r){setTimeout(function(){r(hit)},3000)});
    return Promise.race([net.catch(function(){return hit}),slow]);
  })());
});
