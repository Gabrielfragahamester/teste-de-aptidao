// Instalação e funcionamento sem internet
(()=>{
  const $=i=>document.getElementById(i),inst=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  if('serviceWorker'in navigator&&location.protocol.startsWith('http'))
    navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{const e=$('off-ok');if(e)e.hidden=false}).catch(()=>{});
  const s=$('instalar');if(!s)return;
  if(inst){s.hidden=true;return}
  let ev=null;const b=$('b-inst');
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();ev=e;b.hidden=false});
  addEventListener('appinstalled',()=>{s.hidden=true});
  b.addEventListener('click',async()=>{if(!ev)return;ev.prompt();await ev.userChoice;ev=null;b.hidden=true});
})();
