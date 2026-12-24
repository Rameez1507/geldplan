// Als App: Netz zuerst fuer Programm und Listen (Updates), grosse Dateien aus dem Speicher, wenn unveraendert
const C='babayaga-2';
addEventListener('install',()=>skipWaiting());
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('babayaga-')&&n!==C).map(n=>caches.delete(n)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||!q.url.startsWith(registration.scope))return;
  e.respondWith(caches.open(C).then(async c=>{
    try{const r=await fetch(q,{cache:'no-cache'});if(r.status===200)c.put(q,r.clone()).catch(()=>{});return r}
    catch(x){const h=await c.match(q,{ignoreSearch:true});if(h)return h;throw x}}))});
