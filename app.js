// Instalação e funcionamento sem internet
(()=>{
  const $=i=>document.getElementById(i),inst=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  if('serviceWorker'in navigator&&location.protocol.startsWith('http'))
    navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{const e=$('off-ok');if(e)e.hidden=false}).catch(()=>{});
  // Versão nova com o aplicativo já aberto: troca sozinho só na página de abertura, para não apagar respostas
  if('serviceWorker'in navigator&&navigator.serviceWorker.controller){
    navigator.serviceWorker.addEventListener('controllerchange',()=>{const h=$('home');if(h&&!h.hidden){if(!$('intro'))history.replaceState({viu:1},'');location.reload()}});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)navigator.serviceWorker.getRegistration().then(r=>r?.update()).catch(()=>{})});
  }
  const s=$('instalar'),w=$('web'),ap=$('b-app');if(!s)return;
  // Com o app instalado, a opção continua à vista e informa a situação, em vez de desaparecer
  const pronto=()=>{for(const b of[ap,$('b-web')])if(b)b.lastChild.data=b===ap?'App instalado':'Instalar em outro';ap?.querySelector('path').setAttribute('d','M5 12.500l4.500 4.500L19 7.500');const p=w?.querySelector('p');if(p)p.textContent='O app já está instalado neste aparelho.';const j=$('ja');if(j)j.hidden=false;$('b-inst').hidden=true};
  if(inst){pronto();return}
  let ev=null;const b=$('b-inst');
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();ev=e;b.hidden=false});
  addEventListener('appinstalled',()=>{ev=null;pronto()});
  const pede=async()=>{if(!ev)return;const x=ev;ev=null;x.prompt();await x.userChoice;b.hidden=true};
  b.addEventListener('click',pede);
  // Na abertura, instala direto quando o navegador permite; nos demais casos, mostra o passo a passo
  for(const q of[w,ap?.parentElement])q?.addEventListener('click',e=>{if(ev&&e.target.closest('#b-web,#b-app')){e.stopPropagation();pede()}},true);
})();
