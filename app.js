// Instalação e funcionamento sem internet
(()=>{
  const $=i=>document.getElementById(i),inst=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  if('serviceWorker'in navigator&&location.protocol.startsWith('http'))
    navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{const e=$('off-ok');if(e)e.hidden=false}).catch(()=>{});
  // Versão nova com o aplicativo já aberto: troca sozinho só na página de abertura, para não apagar respostas
  if('serviceWorker'in navigator&&navigator.serviceWorker.controller){
    navigator.serviceWorker.addEventListener('controllerchange',()=>{const h=$('home');if(h&&!h.hidden)location.reload()});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)navigator.serviceWorker.getRegistration().then(r=>r?.update()).catch(()=>{})});
  }
  const s=$('instalar'),w=$('web'),ap=$('b-app');if(!s)return;
  if(inst){s.hidden=true;w?.remove();ap?.remove();return}
  let ev=null;const b=$('b-inst');
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();ev=e;b.hidden=false});
  addEventListener('appinstalled',()=>{s.hidden=true;w?.remove();ap?.remove()});
  const pede=async()=>{if(!ev)return;const x=ev;ev=null;x.prompt();await x.userChoice;b.hidden=true};
  b.addEventListener('click',pede);
  // Na abertura, instala direto quando o navegador permite; nos demais casos, mostra o passo a passo
  for(const q of[w,ap?.parentElement])q?.addEventListener('click',e=>{if(ev&&e.target.closest('#b-web,#b-app')){e.stopPropagation();pede()}},true);
})();
