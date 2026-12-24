// Leitura opcional por foto. A imagem é lida dentro do aparelho, com o Tesseract (licença Apache 2.0) guardado em ocr/. Ela não é enviada nem gravada.
// Nada é preenchido sem que a pessoa veja o recorte e confirme.
self.Foto=(()=>{
  const $=i=>document.getElementById(i),RS='(?:R\\$\\s*)?(\\d{1,3}(?:[.\\s]\\d{3})+,\\s?\\d{2}|\\d{1,6},\\s?\\d{2})(?!\\s*%|\\d)',DT='(\\d{2})[\\/.-](\\d{2})[\\/.-](\\d{4}|\\d{2})(?!\\d)';
  const limpa=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  // Campo do teste: nome, palavras que o acompanham no documento, palavras que o excluem e tipo do dado
  const C={
    fat:{n:'Pagamento mínimo da fatura',k:/pag(amento|to)?\.?\s*minimo|valor\s+minimo(?!\s+consignado)|minimo\s+(a\s+pagar|desta|da\s+fatura)|^\W*minimo\b/,nao:/n\s?signado|parcelamento|juros|encargo|%/,t:'rs',dica:'pagamento mínimo'},
    O:{n:'Desconto mensal escrito no contrato',k:/(valor|minimo)\s+(minimo\s+)?\W*\w{0,3}\s?\w{0,2}signado|valor\s+(da\s+)?(margem|reserva)|valor\s+reservado|margem\s+consignavel|reserva\s+de\s+margem|emprestimo\s+sobre\s+a\s+rmc|desconto\s+(em\s+folha|mensal|de\s+cartao)/,nao:/%/,t:'rs',dica:'valor consignado'},
    C:{n:'Valor recebido ou gasto',k:/saque|valor\s+(liberado|creditado|solicitado|do\s+credito|do\s+emprestimo)|credito\s+em\s+conta|\bted\b/,nao:/tarifa|\bt[a-z]{2,5}a\s+de\s+saque|iof|limite|disponivel|juros|encargo|retirada|exterior|pais\b|%/,t:'rs',dica:'saque ou valor liberado'},
    data:{n:'Data do saque ou da compra',k:/saque|liberado|creditado|credito\s+em\s+conta|\bted\b|data\s+d[ao]\s+(liberacao|credito|contratacao|operacao)/,nao:/tarifa|vencimento|limite/,t:'dt',dica:'data ao lado do saque'},
    enc:{n:'Tarifa e impostos',k:/\biof\b|tarifa\s+(de\s+|do\s+)?(saque|emissao|cadastro)|\btar\.?\s+saque/,nao:/isent|total\s+de\s+encargos|%/,t:'rs',dica:'IOF ou tarifa de saque'},
    i:{n:'Juros ao mês',k:/juros|rotativo|encargos|financiamento|a\.?\s?m\b|ao\s+mes|taxa/,nao:/\bcet\b|custo\s+efetivo|multa|mora\b|\biof\b|compra|parcela/,t:'pc',dica:'juros ou taxa, com "a.m." ou "ao mês"'}
  };
  let achados=[],leu=0,ocupado=false,W=null;
  const base=()=>new URL('ocr/',document.baseURI).href;
  const simd=()=>{try{return WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11]))}catch{return false}};
  async function motor(diz){
    if(W)return W;if(typeof WebAssembly!=='object')throw Error('nav');
    if(!self.Tesseract)await new Promise((ok,ruim)=>{const s=document.createElement('script');s.src=base()+'tesseract.min.js';s.onload=ok;s.onerror=()=>ruim(Error('rede'));document.head.append(s)});
    const w=await Tesseract.createWorker('por',1,{workerPath:base()+'worker.min.js',corePath:base()+`tesseract-core-${simd()?'simd-':''}lstm.wasm.js`,langPath:base().slice(0,-1),workerBlobURL:false,cacheMethod:'none',errorHandler:()=>{},logger:m=>diz(m.status==='recognizing text'?`Lendo a foto: ${Math.round(m.progress*100)}%.`:'Preparando o leitor. Na primeira vez, ele baixa cerca de 3 MB.')});
    await w.setParameters({tessedit_pageseg_mode:'11',preserve_interword_spaces:'1'});return W=w;
  }
  const abre=f=>new Promise((ok,ruim)=>{const u=URL.createObjectURL(f),i=new Image;i.onload=()=>{URL.revokeObjectURL(u);ok(i)};i.onerror=()=>{URL.revokeObjectURL(u);ruim(Error('img'))};i.src=u});
  // Tons de cinza, sem as sombras da foto: cada ponto é comparado com o fundo ao redor dele
  function prepara(img,giro){
    const w0=img.naturalWidth||img.width,h0=img.naturalHeight||img.height,e=Math.min(3,Math.max(w0,h0)<1700?2000/Math.max(w0,h0):Math.min(1,2600/Math.max(w0,h0))),w=Math.round(w0*e),h=Math.round(h0*e),c=document.createElement('canvas'),v=giro%180;
    c.width=v?h:w;c.height=v?w:h;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.save();x.translate(c.width/2,c.height/2);x.rotate(giro*Math.PI/180);x.imageSmoothingQuality='high';x.drawImage(img,-w/2,-h/2,w,h);x.restore();
    const cor=document.createElement('canvas');cor.width=c.width;cor.height=c.height;cor.getContext('2d').drawImage(c,0,0);
    const D=x.getImageData(0,0,c.width,c.height),p=D.data,B=24,bw=Math.ceil(c.width/B),bh=Math.ceil(c.height/B),F=new Float32Array(bw*bh);
    for(let k=0;k<p.length;k+=4)p[k]=p[k]*.3+p[k+1]*.59+p[k+2]*.11;
    // Fundo: tom claro de cada quadro de 24 pontos, suavizado com os vizinhos
    for(let by=0;by<bh;by++)for(let bx=0;bx<bw;bx++){const v=[];for(let y=by*B;y<Math.min(c.height,by*B+B);y+=3)for(let z=bx*B;z<Math.min(c.width,bx*B+B);z+=3)v.push(p[(y*c.width+z)*4]);v.sort((a,b)=>a-b);F[by*bw+bx]=v[Math.floor(v.length*.85)]}
    const G=new Float32Array(bw*bh);for(let by=0;by<bh;by++)for(let bx=0;bx<bw;bx++){let s=0,n=0;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const q=by+a,r=bx+b;if(q>=0&&r>=0&&q<bh&&r<bw){s+=F[q*bw+r];n++}}G[by*bw+bx]=s/n}
    for(let y=0;y<c.height;y++){const fy=Math.max(0,Math.min(bh-1.001,y/B-.5)),y0=Math.floor(fy),ty=fy-y0,y1=Math.min(bh-1,y0+1);for(let z=0;z<c.width;z++){const fx=Math.max(0,Math.min(bw-1.001,z/B-.5)),x0=Math.floor(fx),tx=fx-x0,x1=Math.min(bw-1,x0+1),f=(G[y0*bw+x0]*(1-tx)+G[y0*bw+x1]*tx)*(1-ty)+(G[y1*bw+x0]*(1-tx)+G[y1*bw+x1]*tx)*ty,k=(y*c.width+z)*4,g=p[k];
      p[k]=p[k+1]=p[k+2]=f<110?g:Math.max(0,Math.min(255,(g/f-.35)*400))}}
    x.putImageData(D,0,0);return{c,cor};
  }
  // Junta as palavras em linhas pela altura, porque a fatura tem colunas
  // Folha torta ou em perspectiva: procura a inclinação (e a variação dela de cima para baixo) que melhor alinha as palavras
  function alinha(P){
    const X=Math.max(...P.map(w=>w.x1)),Y=Math.max(...P.map(w=>w.y1)),hs=P.map(w=>w.y1-w.y0).sort((a,b)=>a-b),q=Math.max(3,hs[hs.length>>1]*.3);let me=[-1,0,0];
    const f=(w,a,b)=>{const x=(w.x0+w.x1)/2,y=(w.y0+w.y1)/2;return y-(x-X/2)*(a+b*(y/Y-.5))},nota=(a,b)=>{const H={};for(const w of P){const v=f(w,a,b)/q,k=Math.floor(v),r=v-k,n=w.t.length;H[k]=(H[k]||0)+n*(1-r);H[k+1]=(H[k+1]||0)+n*r}let s=0;for(const k in H)s+=H[k]**2;return s*(1-Math.abs(a)*.2-Math.abs(b)*.2)};
    for(let a=-.12;a<=.1201;a+=.006)for(let b=-.09;b<=.0901;b+=.015){const s=nota(a,b);if(s>me[0])me=[s,a,b]}
    const[,a0,b0]=me;for(let a=a0-.006;a<=a0+.0061;a+=.0015)for(let b=b0-.015;b<=b0+.0151;b+=.005){const s=nota(a,b);if(s>me[0])me=[s,a,b]}
    return w=>f(w,me[1],me[2]);
  }
  function linhas(P){
    if(!P.length)return[];const f=alinha(P),L=[];P=P.map(w=>({...w,ym:f(w)}));
    for(const w of[...P].sort((a,b)=>a.ym-b.ym)){const m=w.ym,l=L.find(l=>Math.abs(l.m-m)<Math.min(l.h,w.y1-w.y0)*.5);if(l){l.w.push(w);l.m=l.w.reduce((s,q)=>s+q.ym,0)/l.w.length;l.h=Math.max(l.h,w.y1-w.y0)}else L.push({w:[w],m,h:w.y1-w.y0})}
    return L.map(l=>{l.w.sort((a,b)=>a.x0-b.x0);let t='';for(const w of l.w){w.i=t.length;t+=w.t+' ';w.f=t.length-1}return{...l,t}}).sort((a,b)=>a.m-b.m);
  }
  const caixa=W=>({x0:Math.min(...W.map(w=>w.x0)),y0:Math.min(...W.map(w=>w.y0)),x1:Math.max(...W.map(w=>w.x1)),y1:Math.max(...W.map(w=>w.y1))}),pega=(l,a,b)=>l.w.filter(w=>w.f>a&&w.i<b);
  const valor=(t,m)=>{if(t==='rs'){const v=+m[1].replace(/[.\s]/g,'').replace(',','.');return v>0?{v:v.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}),n:v}:null}
    if(t==='pc'){const v=+m[1].replace(/\s/g,'').replace(',','.');return v>0&&v<=20?{v:m[1].replace(/\s/g,'').replace('.',','),n:v}:null}
    const d=+m[1],me=+m[2],a=+m[3]<100?2000+ +m[3]:+m[3],s=`${a}-${String(me).padStart(2,'0')}-${String(d).padStart(2,'0')}`;return d>=1&&d<=31&&me>=1&&me<=12&&a>=2003&&s<=new Date().toLocaleDateString('en-CA')?{v:s,n:s,m:s.split('-').reverse().join('/')}:null};
  const RX={rs:RS,pc:'(\\d{1,2}[,.]\\s?\\d{1,4})\\s*%?',dt:DT};
  function procura(P){
    const L=linhas(P),R=[];
    for(const[k,c]of Object.entries(C))L.forEach((l,j)=>{
      const s=limpa(l.t);let m;const K=new RegExp(c.k.source,'g');
      while((m=K.exec(s))){
        const kw=pega(l,m.index,m.index+m[0].length);if(!kw.length)continue;const kb=caixa(kw),h=kb.y1-kb.y0,ate=(re,l2,f)=>{const o=[];let z;const r=new RegExp(re,'g');while((z=r.exec(l2.t))){const w=pega(l2,z.index,z.index+z[0].length);if(w.length&&f(caixa(w),z))o.push({z,b:caixa(w),l:l2})}return o};
        const curto=limpa(l.t.slice(Math.max(0,m.index-26),m.index+m[0].length+(k==='fat'?24:14)));if(k!=='i'&&c.nao.test(curto))continue;
        let A=ate(RX[c.t],l,(b,z)=>c.t==='dt'||b.x0>=kb.x1-h);
        if(c.t==='pc'){const so=/juros|rotativo|encargos|financiamento|taxa/.test(s),viz=limpa((so?'':L[j-1]?.t||'')+' '+(L[j+1]&&L[j+1].m-l.m<h*2.2&&/^\W*(de\s+)?(mora|compra|parcela)/.test(limpa(L[j+1].t))?L[j+1].t:''));if(c.nao.test(s)||c.nao.test(viz))continue;A=ate(RX.pc,l,(b,z)=>{const d=limpa(l.t.slice(z.index,z.index+z[0].length+14));return(/%|a\.?\s?m\b|mes/.test(d))&&!/a\.?\s?a\b|ano|anual/.test(d)})}
        // Sem valor ao lado: procura logo abaixo, na mesma coluna
        if(!A.length&&c.t!=='dt')for(let q=j+1;q<L.length&&L[q].m-l.m<h*4.2&&!A.length&&!(c.t==='pc'&&c.nao.test(limpa(L[q].t)));q++)if(!c.nao.test(limpa(L[q].t))||c.t==='rs')A=ate(RX[c.t],L[q],(b,z)=>b.x0<kb.x1+h*3&&b.x1>kb.x0-h*2&&(c.t!=='pc'||/%/.test(z[0])));
        // Alguns bancos escrevem o nome embaixo do valor
        if(!A.length&&c.t==='rs'&&j&&l.m-L[j-1].m<h*2.6&&!/[a-z]{4}/.test(limpa(L[j-1].t).slice(0,18)))A=ate(RX.rs,L[j-1],b=>b.x0<kb.x1&&b.x1>kb.x0);
        if(c.t==='rs'&&A.length)A=[A.sort((a,b)=>(a.l===l?a.b.x0:1e6+Math.abs(a.b.x0-kb.x0))-(b.l===l?b.b.x0:1e6+Math.abs(b.b.x0-kb.x0)))[0]];
        for(const a of A){const v=valor(c.t,a.z);if(v)R.push({k,...v,b:caixa([kb,a.b].map(b=>({...b}))),conf:Math.min(...a.l.w.filter(w=>w.x0>=a.b.x0&&w.x1<=a.b.x1).map(w=>w.c))})}
      }
    });
    const S=new Set;return R.filter(r=>{const q=r.k+r.v;return!S.has(q)&&S.add(q)});
  }
  function recorte(cor,b){const h=b.y1-b.y0,m=Math.max(14,h*.6),x=Math.max(0,b.x0-m),y=Math.max(0,b.y0-m),w=Math.min(cor.width-x,b.x1-b.x0+2*m),a=Math.min(cor.height-y,h+2*m),e=Math.min(1,900/w),c=document.createElement('canvas');c.width=w*e;c.height=a*e;c.getContext('2d').drawImage(cor,x,y,w,a,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.8)}
  const palavras=data=>(data.blocks||[]).flatMap(b=>b.paragraphs.flatMap(p=>p.lines.flatMap(l=>l.words))).filter(x=>x.text.trim()&&x.confidence>15).map(x=>({t:x.text.trim(),c:x.confidence,...x.bbox}));
  async function le(arq,diz,quer=[],giros=[0,90,270]){
    const img=await abre(arq),w=await motor(diz);let melhor=null;
    for(const g of giros){
      const{c,cor}=prepara(img,g),{data}=await w.recognize(c,{},{blocks:true,text:false});const P=palavras(data);
      const bons=P.filter(x=>x.c>70&&/[a-zà-ú]{3}/i.test(x.t)).length,r={P,cor,bons,R:procura(P)};if(!melhor||r.bons>melhor.bons)melhor=r;if(bons>=12)break;
    }
    // Falta algum dado da tela: segunda leitura, que entende melhor quadros e colunas
    if(melhor.bons>=12&&quer.some(k=>!melhor.R.some(r=>r.k===k))){
      await w.setParameters({tessedit_pageseg_mode:'3'});
      try{const{data}=await w.recognize(melhor.cor,{},{blocks:true,text:false}),P=palavras(data);for(const r of procura(P))if(!melhor.R.some(q=>q.k===r.k))(melhor.mais=melhor.mais||[]).push(r);melhor.R.push(...(melhor.mais||[]))}finally{await w.setParameters({tessedit_pageseg_mode:'11'})}
    }
    return{achou:melhor.R.map(r=>({...r,img:recorte(melhor.cor,r.b),b:undefined})),bons:melhor.bons,P:melhor.P};
  }
  // Tela
  const NOMES=Object.keys(C),daTela=()=>NOMES.filter(k=>{const e=$('w-'+k);return e&&!e.hidden&&e.closest('.pg.cur')});
  function mostra(){
    const K=daTela(),x=$('foto');if(!x)return;x.hidden=!K.length||x.dataset.off==='1';if(x.hidden)return;
    const pg=document.querySelector('.pg.cur'),o=pg.querySelector('.ond'),fw=x.parentNode;o?o.before(fw):pg.append(fw);
    const A=achados.filter(a=>K.includes(a.k)),O=[...new Set(achados.filter(a=>!K.includes(a.k)).map(a=>C[a.k].n.toLowerCase()))];
    $('ft-l').innerHTML=A.map(a=>`<li><img src="${a.img}" alt="Recorte da foto com o dado encontrado"><p>${C[a.k].n}: <strong>${a.t||(C[a.k].t==='rs'?'R$ ':'')+(a.m||a.v)+(C[a.k].t==='pc'?'% ao mês':'')}</strong></p>${a.conf<70?'<p class="mut">A imagem está pouco nítida neste ponto. Compare cada número.</p>':''}<button type="button" data-ft="${achados.indexOf(a)}">${a.k==='enc'?a.u?'Somado. Toque para retirar':'Confere, somar este valor':'Confere, usar este valor'}</button></li>`).join('');
    $('ft-x').textContent=!leu||ocupado?'':A.length?'Compare o número com o recorte antes de usar. '+(K.includes('enc')?'O campo recebe a soma do que você confirmar. Se faltar algum acréscimo, some-o e digite o total.':'Se nenhum estiver certo, digite o valor.'):`Este dado não foi encontrado nas fotos. A busca procura por ${K.map(k=>C[k].dica).join(' ou ')}. Tente outra foto, mais próxima e sem sombra, ou digite o valor.${O.length?` Já foram encontrados: ${O.join(', ')}. Eles aparecem nas perguntas certas.`:''}`;
    $('ft-t').textContent=leu?'Ler outra foto':'Ler de uma foto (opcional)';
  }
  async function recebe(f){
    if(!f||ocupado)return;ocupado=true;const st=$('ft-s'),bs=document.querySelectorAll('#foto label');bs.forEach(b=>b.classList.add('oc'));const diz=t=>{if(st.textContent!==t)st.textContent=t};diz('Abrindo a foto.');mostra();
    try{const r=await le(f,diz,daTela());$('foto').querySelector('details').open=!r.achou.length;achados=[...r.achou,...achados.filter(a=>!r.achou.some(b=>b.k===a.k&&b.v===a.v))];leu++;
      diz(r.bons<12?'A foto está difícil de ler. Tire outra com boa luz, de perto e com a folha reta.':r.achou.length?'Leitura concluída. O aplicativo não enviou nem guardou a foto.':'Leitura concluída, mas nenhum dado do teste foi reconhecido.')}
    catch(e){diz(e.message==='img'?'Este arquivo não pôde ser aberto. Use uma foto ou uma captura de tela, em JPG ou PNG.':e.message==='nav'||typeof WebAssembly!=='object'?'Este navegador não consegue ler fotos. Digite o valor.':navigator.onLine===false?'Na primeira vez, a leitura precisa de internet para baixar o leitor. Digite o valor ou tente depois.':'Não foi possível ler a foto neste aparelho. Digite o valor.')}
    ocupado=false;bs.forEach(b=>b.classList.remove('oc'));mostra();
  }
  function usa(a){const e=$(a.k),x=$(a.k+'-x');if(x&&x.checked){x.checked=false;x.dispatchEvent(new Event('change',{bubbles:true}))}e.disabled=false;let v=a.v;if(a.k==='enc'){a.u=!a.u;const s=achados.filter(b=>b.k==='enc'&&b.u).reduce((s,b)=>s+b.n,0);v=s?s.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}):''}e.value=v;if(a.k==='i')$('iu').value='m';for(const t of['input','change'])e.dispatchEvent(new Event(t,{bubbles:true}));if(a.k==='enc')mostra();$('ft-s').textContent=v?'Valor preenchido. Confira e toque em Continuar.':'Valor retirado.';e.focus({preventScroll:true});e.scrollIntoView({block:'center'})}
  const inicia=()=>{const x=$('foto');if(!x)return;for(const i of x.querySelectorAll('input[type=file]'))i.addEventListener('change',()=>{const f=i.files[0];i.value='';recebe(f)});
    x.addEventListener('click',e=>{const b=e.target.closest('[data-ft]');if(b)usa(achados[+b.dataset.ft])})};
  return{inicia,mostra,le,procura,linhas,esquece(){achados=[];leu=0;if($('ft-s'))$('ft-s').textContent=''},desliga(v){if($('foto'))$('foto').dataset.off=v?'1':''}};
})();
Foto.inicia();Foto.mostra();
