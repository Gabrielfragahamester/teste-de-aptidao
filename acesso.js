// Acessibilidade: letras maiores, contraste, leitura em voz alta e toque mais fácil. Só as escolhas desta tela ficam guardadas no aparelho; respostas nunca.
(()=>{
  const H=document.documentElement,K='acessibilidade',P={z:0,c:0,ler:0,dev:0,t:0,r:0,a:0},$=i=>document.getElementById(i);
  try{const g=JSON.parse(localStorage.getItem(K)||'{}');for(const k in P)if(Number.isInteger(g[k])&&g[k]>=0&&g[k]<3)P[k]=g[k]}catch{}
  const poe=()=>{for(const k of['z','c','t'])P[k]?H.dataset[k]=P[k]:delete H.dataset[k];dispatchEvent(new Event('resize'))};
  const grava=()=>{try{Object.values(P).some(Boolean)?localStorage.setItem(K,JSON.stringify(P)):localStorage.removeItem(K)}catch{}poe()};
  for(const k of['z','c','t'])if(P[k])H.dataset[k]=P[k];

  // Leitura em voz alta, só com vozes instaladas no aparelho: o texto da tela pode conter respostas e não vai para a internet
  const S=self.speechSynthesis;let fila=[],pos=0,vez=0,voz=null,barra=null;
  const vozes=()=>S?S.getVoices().filter(v=>/^pt/i.test(v.lang)&&v.localService):[];
  const acha=async()=>{if(!S||!self.SpeechSynthesisUtterance)return null;for(let k=0;k<12;k++){const v=vozes();if(v.length)return v.find(x=>/br/i.test(x.lang))||v[0];if(S.getVoices().length&&k>2)return null;await new Promise(r=>setTimeout(r,100))}return null};
  const some=e=>{for(let x=e;x&&x!==document.body;x=x.parentElement){if(x.hidden||x.getAttribute('aria-hidden')==='true'||/^(svg|script|style|select|option|noscript)$/i.test(x.tagName))return true;const d=x.parentElement;if(d&&d.tagName==='DETAILS'&&!d.open&&x.tagName!=='SUMMARY')return true}return !e.getClientRects().length};
  // Junta os trechos de texto por bloco visível, na ordem da página
  function blocos(raiz){
    const L=[],w=document.createTreeWalker(raiz,NodeFilter.SHOW_TEXT);let n;
    while(n=w.nextNode()){
      if(!n.data.trim()||!n.parentElement||n.parentElement.closest('.ax-fora'))continue;let e=n.parentElement;if(some(e))continue;while(getComputedStyle(e).display==='inline'&&e.parentElement)e=e.parentElement;
      const u=L.at(-1);if(u&&u.e===e)u.t+=n.data;else L.push({e,t:n.data});
    }
    return L.map(x=>({e:x.e,t:x.t.replace(/\s+/g,' ').trim()})).filter(x=>/[\p{L}\d]/u.test(x.t));
  }
  const limpa=()=>document.querySelectorAll('.ax-lendo').forEach(e=>e.classList.remove('ax-lendo'));
  function para(){vez++;S?.cancel();limpa();fila=[];if(barra)barra.hidden=true}
  function fala(){
    limpa();if(pos>=fila.length)return para();
    const x=fila[pos],m=vez,partes=x.t.match(/.{1,180}(?:[.;:!?]\s|\s|$)/g)||[x.t];
    if(x.e?.isConnected){x.e.classList.add('ax-lendo');const q=x.e.getBoundingClientRect();if(q.top<90||q.bottom>innerHeight-110)x.e.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})}
    partes.forEach((t,k)=>{const u=new SpeechSynthesisUtterance(t);u.lang='pt-BR';u.voice=voz;u.rate=P.dev?.78:.98;if(k===partes.length-1)u.onend=u.onerror=()=>{if(m===vez){pos++;fala()}};S.speak(u)});
  }
  async function le(L,comBarra=true){
    const m=++vez;S?.cancel();voz=voz||await acha();if(m!==vez)return true;if(!voz)return false;
    fila=L;pos=0;if(comBarra){barra.hidden=false;pausa(false)}fala();return true;
  }
  const pausa=x=>{const b=barra.querySelector('[data-ax=pausa]');b.dataset.on=x?1:'';b.textContent=x?'Continuar':'Pausar'};
  const raiz=()=>document.querySelector('main')||document.body;
  async function ouve(){if(!await le(blocos(raiz()))){abre();$('ax-voz').hidden=false;$('ax-voz').scrollIntoView({block:'nearest'})}}
  const curto=t=>le([{t}],false);

  const I={ou:'<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a7.500 7.500 0 0 1 0 11"/>',ac:'<circle cx="12" cy="12" r="9.200"/><path d="M7.500 10l4.500 1 4.500-1M12 11v3.500M12 14.500l-2.300 3.500M12 14.500l2.300 3.500"/><circle cx="12" cy="7.600" r=".9"/>'},
   ic=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`,
   chave=(k,t,x)=>`<button type="button" role="switch" class="ax-s" data-k="${k}" aria-checked="${!!P[k]}"><span><b>${t}</b><small>${x}</small></span><i aria-hidden="true"></i></button>`;
  let D=null;
  function abre(){if(!D)return;D.showModal?D.showModal():D.setAttribute('open','')}
  function monta(){
    const b=()=>{const e=document.createElement('div');e.className='ax-b ax-fora';e.innerHTML=`<button type="button" data-ax="ouve" aria-label="Ouvir esta tela">${ic('ou')}<span>Ouvir</span></button><button type="button" data-ax="abre" aria-label="Acessibilidade" aria-haspopup="dialog">${ic('ac')}<span>Acessibilidade</span></button>`;return e};
    document.querySelector('.marca')?.append(b());document.querySelector('.top .w')?.append(b());
    D=document.createElement('dialog');D.className='ax-d ax-fora';D.setAttribute('aria-labelledby','ax-t');
    D.innerHTML=`<div class="ax-c"><h2 id="ax-t">Acessibilidade</h2><button type="button" data-ax="fecha">Fechar</button></div>
<section><h3>Para ler melhor</h3><div class="ax-z" role="group" aria-label="Tamanho das letras">${['Normal','Grande','Muito grande'].map((t,k)=>`<button type="button" data-z="${k}" aria-pressed="${P.z===k}"><b aria-hidden="true">A</b>${t}</button>`).join('')}</div>${chave('c','Mais contraste','Letras mais escuras e contornos mais fortes.')}</section>
<section><h3>Para ouvir</h3><p id="ax-voz" hidden role="alert">Não encontrei uma voz em português instalada neste aparelho. Instale uma nas configurações de acessibilidade ou de conversão de texto em voz e abra o aplicativo de novo.</p><button type="button" class="p ax-o" data-ax="ouve">${ic('ou')}Ouvir esta tela</button>${chave('ler','Ler sozinho cada tela','A voz lê a pergunta e repete a resposta escolhida.')}${chave('dev','Falar mais devagar','A leitura fica mais lenta.')}<p>Quem já usa um leitor de tela, como VoiceOver ou TalkBack, pode continuar com ele.</p></section>
<section><h3>Para tocar com mais facilidade</h3>${chave('t','Botões maiores','Áreas de toque mais altas e mais afastadas.')}${chave('r','Ignorar toques repetidos','Para quem tem tremor: um segundo toque em seguida não conta.')}${document.getElementById('fp')||document.querySelector('.esc')?chave('a','Avançar ao escolher','Depois da resposta, o teste passa sozinho à próxima pergunta.'):''}</section>`;
    barra=document.createElement('div');barra.className='ax-l ax-fora';barra.hidden=true;barra.setAttribute('role','group');barra.setAttribute('aria-label','Leitura em voz alta');
    barra.innerHTML=`${ic('ou')}<span>Lendo a tela. Toque em um texto para ouvir a partir dele.</span><button type="button" data-ax="pausa">Pausar</button><button type="button" data-ax="para">Parar</button>`;
    document.body.append(D,barra);
    D.addEventListener('click',e=>{if(e.target===D)D.close()});
    const er=$('err');if(er)new MutationObserver(()=>{const t=er.textContent.trim();if(P.ler&&t)curto(t)}).observe(er,{childList:true,subtree:true});
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest?.('[data-ax],.ax-s,.ax-z button');
    if(!b){if(barra&&!barra.hidden&&!e.target.closest('button,a,input,select,label,summary')){const k=fila.findIndex(x=>x.e?.contains(e.target));if(k>=0){vez++;S.cancel();pos=k;pausa(false);fala()}}return}
    const x=b.dataset.ax;
    if(x==='ouve'){if(D.open)D.close();ouve()}else if(x==='abre'){para();$('ax-voz').hidden=true;abre()}else if(x==='fecha')D.close();else if(x==='para')para();
    else if(x==='pausa'){if(b.dataset.on){pausa(false);vez++;S.cancel();S.resume();fala()}else{pausa(true);vez++;S.cancel()}}
    else if(b.dataset.z!==undefined&&b.closest('.ax-z')){P.z=+b.dataset.z;D.querySelectorAll('.ax-z button').forEach(q=>q.setAttribute('aria-pressed',q===b));grava()}
    else if(b.dataset.k){const k=b.dataset.k;P[k]=P[k]?0:1;b.setAttribute('aria-checked',!!P[k]);grava();if(k==='ler'&&P.ler)curto('Leitura ligada. Cada tela será lida em voz alta.').then(ok=>{if(!ok){$('ax-voz').hidden=false;P.ler=0;b.setAttribute('aria-checked','false');grava()}})}
  });
  // Nova tela: lê, se a pessoa pediu
  addEventListener('tela',()=>{para();if(P.ler)setTimeout(()=>le(blocos(raiz())),350)});
  addEventListener('pagehide',()=>S?.cancel());
  // Toques repetidos: só conta o que começa depois de uma pausa
  let fim=0,mau=false,dedo=0;
  addEventListener('pointerdown',()=>{mau=!!P.r&&Date.now()-fim<700},true);
  addEventListener('pointerup',()=>{fim=dedo=Date.now()},true);
  addEventListener('click',e=>{if(mau&&e.detail>0){e.preventDefault();e.stopImmediatePropagation()}},true);
  addEventListener('keydown',e=>{if(P.r&&e.repeat&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopImmediatePropagation()}},true);
  // Resposta escolhida: repete em voz alta e, se pedido, avança quando a tela só tem essa pergunta
  let ta=0;document.addEventListener('change',e=>{
    const i=e.target;clearTimeout(ta);if(i.type!=='radio')return;
    if(P.ler)curto(`Escolhida: ${i.closest('label')?.innerText||''}`);
    const f=$('form'),pg=i.closest('.pg');if(!P.a||!f||!pg||Date.now()-dedo>900)return;
    ta=setTimeout(()=>{const v=[...pg.children].filter(x=>x.id&&!x.hidden&&x.getClientRects().length);if(pg.classList.contains('cur')&&v.length===1&&!v[0].querySelector('input:not([type=radio]),select'))f.requestSubmit()},P.ler?2200:900);
  });
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',monta):monta();
})();
