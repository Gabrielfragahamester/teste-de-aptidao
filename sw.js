// Guarda o aplicativo no aparelho. Com internet, busca a versão mais nova; sem internet, usa a cópia.
const V='aptidao-a279a25f18',F=['./','index.html','calculadora.html','taxa-critica.html','app.js','relatorio.js','publicas.js','dinheiro.js','transfere.js','foto.js','auditoria.js','acesso.js','jspdf.min.js','manifest.webmanifest','icone-192.png','icone-512.png','apple-touch-icon.png'];
addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>skipWaiting())));
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('aptidao-')&&x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  // O leitor de fotos é grande e não muda: fica guardado depois do primeiro uso
  if(u.pathname.includes('/ocr/'))return e.respondWith((async()=>{const c=await caches.open('leitor-1'),k=u.origin+u.pathname,g=await c.match(k);if(g)return g;const r=await fetch(e.request.url);if(r.ok)c.put(k,r.clone());return r})());
  e.respondWith((async()=>{
    const c=await caches.open(V),ab=new AbortController,t=setTimeout(()=>ab.abort(),4000);
    try{const r=await fetch(e.request.url,{signal:ab.signal,cache:'no-cache'});if(r.ok){await c.put(u.origin+u.pathname,r.clone());return r}if(r.status<500)return r;throw 0}
    catch{return await c.match(u.origin+u.pathname)||(e.request.mode==='navigate'?await c.match('index.html'):null)||Response.error()}
    finally{clearTimeout(t)}
  })());
});
