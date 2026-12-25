// Gera o relatório em PDF no próprio aparelho. Nada é enviado. Usa jspdf.min.js, guardado junto do aplicativo.
(()=>{
const AZ=[0,55,67],AZ2=[0,80,95],CZ=[82,96,106],LN=[185,199,204],PAN=[232,239,240],TX=[28,43,54],AM=[255,241,191];
const COR={apto:[0,80,95],inapto:[194,40,29],inc:[107,82,0],pend:[70,84,91]};
const L=x=>String(x??'').replace(/−/g,'-').replace(/\u00a0/g,' ').replace(/→/g,'->').replace(/\u202f/g,' ').replace(/≥/g,'>=').replace(/≤/g,'<=');
let lib=null;
const carrega=()=>lib??=new Promise((ok,no)=>{const s=document.createElement('script');s.src='jspdf.min.js';s.onload=()=>ok(self.jspdf.jsPDF);s.onerror=()=>{lib=null;s.remove();no(new Error('lib'))};document.head.append(s)});
function monta(P,r){
  const d=new P({unit:'mm',format:'a4',compress:true}),X=20,W=170,FIM=277;let y=0;
  d.setProperties({title:r.titulo,subject:r.sub,creator:'Teste de aptidão restitutória'});d.setLanguage?.('pt-BR');
  const f=(n,b,c)=>{d.setFont('helvetica',b?'bold':'normal');d.setFontSize(n);d.setTextColor(...(c||TX))};
  const alt=n=>n*.3528*1.36,cabe=h=>{if(y+h>FIM){d.addPage();y=20;return true}return false};
  // O espaço entre R$ e o valor não quebra a linha
  const quebra=(t,w)=>d.splitTextToSize(L(t).replace(/R\$ (?=\d)/g,'R$\u00a0'),w).map(l=>l.replace(/\u00a0/g,' '));
  // Texto corrido, linha a linha, para atravessar páginas
  const txt=(t,n=10,{b,c,x=X,w=W,dep=1.5}={})=>{f(n,b,c);const ls=quebra(t,w);for(const l of ls){if(cabe(alt(n)))f(n,b,c);d.text(l,x,y+n*.3528);y+=alt(n)}y+=dep};
  const tit=(t,h=22)=>{cabe(h);y+=4;f(13,1,AZ2);d.text(L(t),X,y+4.6);y+=9};
  const caixa=(cor,claro,ps)=>{let h=9;const ms=ps.filter(p=>p[0]).map(([t,n,b])=>{f(n,b);const ls=quebra(t,W-14);h+=ls.length*alt(n)+1.2;return[ls,n,b]});cabe(h+3);d.setFillColor(...cor);d.roundedRect(X,y,W,h,3.5,3.5,'F');let z=y+4.6;for(const[ls,n,b]of ms){f(n,b,claro?[255,255,255]:[43,35,0]);for(const l of ls){d.text(l,X+7,z+n*.3528);z+=alt(n)}z+=1.2}y+=h+3};
  // Tabela com colunas em largura relativa; repete o cabeçalho na página seguinte
  const tab=(cab,lin,ws,num,peq)=>{
    if(peq)num=2;
    const tot=ws.reduce((a,b)=>a+b),w=ws.map(x=>x/tot*W),n=num===2?8:num?8.5:9.5,pad=2;
    const linha=(cs,h1,neg0)=>{f(n,h1);const q=cs.map((c,k)=>{f(n,h1||neg0&&k===0);return quebra(c,w[k]-2*pad)}),h=Math.max(...q.map(l=>l.length))*alt(n)+(num?1.6:2.8);
      if(cabe(h)&&cab&&!h1)linha(cab,1);
      if(h1){d.setFillColor(...AZ2);d.rect(X,y,W,h,'F')}
      let x=X;q.forEach((l,k)=>{const dir=num===1&&k>0;f(n,h1||neg0&&k===0,h1?[255,255,255]:TX);l.forEach((s,j)=>d.text(s,dir?x+w[k]-pad:x+pad,y+(num?.8:1.4)+n*.3528+j*alt(n),dir?{align:'right'}:undefined));x+=w[k]});
      y+=h;if(!h1){d.setDrawColor(...LN);d.setLineWidth(.2);d.line(X,y,X+W,y)}};
    if(cab){cabe(18);linha(cab,1)}lin.forEach(l=>linha(l,0,!num));y+=3};
  // Passo de cálculo: fórmula, números, resultado e conclusão
  const passo=p=>{const LL=[['Fórmula',p.f],['Com os números',p.s],['Resultado',p.r]].filter(z=>z[1]);f(9.5);const tl=LL.map(([a,v])=>{f(9.5,a!=='Com os números');return[a,quebra(v,W-44)]}),h=tl.reduce((s,z)=>s+z[1].length*alt(9.5)+.8,0);cabe(9+(h?h+5:0)+6);
    txt(`${p.n?p.n+'. ':''}${p.t}`,10.5,{b:1,dep:.6});
    if(h){d.setFillColor(...PAN);d.roundedRect(X,y,W,h+4,2,2,'F');let z=y+2.2;for(const[a,ls]of tl){f(8.5,0,CZ);d.text(a,X+4,z+9.5*.3528);f(9.5,a!=='Com os números');for(const l of ls){d.text(l,X+36,z+9.5*.3528);z+=alt(9.5)}z+=.8}y+=h+5.4}
    if(p.c)txt(p.c,9.5,{dep:1});y+=2.6};
  // O gráfico encolhe até 38 mm para ficar na mesma página do título
  const graf=g=>{cabe(46);const H=Math.min(52,FIM-y-8),Lx=X+20,Rx=X+W-4;const mx=Math.max(...g.c,g.eq||0)*1.06||1,px=t=>Lx+(Rx-Lx)*t/(g.c.length-1||1),py=v=>y+H-(H-4)*v/mx;
    f(8,0,CZ);d.setDrawColor(...LN);d.setLineWidth(.2);for(const v of[0,mx/2/1.06,mx/1.06]){d.line(Lx,py(v),Rx,py(v));d.text(L(Math.round(v).toLocaleString('pt-BR')),Lx-2,py(v)+1,{align:'right'})}
    const cor=g.fim?COR.apto:COR.inapto;d.setDrawColor(...cor);d.setLineWidth(.8);for(let t=1;t<g.c.length;t++)d.line(px(t-1),py(g.c[t-1]),px(t),py(g.c[t]));
    if(g.eq){d.setDrawColor(...TX);d.setLineWidth(.25);d.setLineDashPattern([1.5,1.2],0);d.line(Lx,py(g.eq),Rx,py(g.eq));d.setLineDashPattern([],0);f(8,0,TX);d.text('Equilíbrio',Rx,py(g.eq)-1.2,{align:'right'})}
    f(8,0,CZ);d.text('início',Lx,y+H+4);d.text(`${g.c.length-1} meses`,Rx,y+H+4,{align:'right'});y+=H+8};
  // Capa
  d.setFillColor(...AZ);d.rect(0,0,210,38,'F');f(19,1,[255,255,255]);d.text(L(r.titulo),X,18);f(10.5,0,[213,227,232]);d.text(L(r.sub),X,25);d.text(L('Gerado em '+r.quando),X,31);y=45;
  caixa(AM,0,r.pericia?[['Material para auditoria e perícia. Não substitui a perícia.',10.5,1],['Todas as contas estão abertas, com a fórmula, os números e o resultado de cada passo. Usa só os dados informados, que precisam ser conferidos nos documentos.',10]]:[['É uma simulação, e não uma perícia.',10.5,1],['O resultado usa só os dados informados por quem fez o teste. Ele não substitui perícia, orientação de advogado nem decisão judicial.',10]]);
  if(r.exemplo)txt(r.exemplo,10,{c:CZ,dep:2.5});
  for(const c of r.caixas)caixa(COR[c.cor],1,[[c.t,18,1],[c.s,11,1],[c.x,10]]);
  for(const b of r.blocos){
    if(b.lin&&!b.lin.length)continue;
    b.h.split('\n').slice(0,-1).forEach(x=>tit(x,60));tit(b.h.split('\n').at(-1),b.graf?67:b.calc?52:b.normas||b.cab||b.partes?42:22);if(b.nota)txt(b.nota,9,{c:CZ,dep:2.5});
    if(b.graf)graf(b.graf);
    if(b.lin)tab(b.cab,b.lin,b.ws||[1,1],b.num,b.peq);
    if(b.calc)b.calc.forEach(passo);
    if(b.passos)b.passos.forEach((p,k)=>{cabe(16);txt(`${k+1}. ${p[0]}`,10.5,{b:1,dep:.3});txt(p[1],10,{x:X+5,w:W-5,dep:2.6})});
    if(b.partes)b.partes.forEach(p=>{cabe(18);txt(p[0],10.5,{b:1,dep:.4,c:AZ2});p[1].forEach(x=>{if(x[0]==='•'){cabe(8);f(10);d.text('•',X+1,y+3.5);txt(x.slice(2),10,{x:X+5,w:W-5,dep:1})}else txt(x,10,{dep:1.4})});y+=1.6});
    if(b.lista)b.lista.forEach(p=>{cabe(8);f(10);d.text('•',X+1,y+3.5);txt(p,10,{x:X+5,w:W-5,dep:1})});
    if(b.normas)b.normas.forEach(n=>{cabe(16);txt(n.t,10,{b:1,dep:.2});txt(n.v,10,{dep:.2});if(n.s)txt(n.s,9,{c:CZ,dep:.2});if(n.u){f(8.5,0,[11,92,125]);for(const l of quebra(n.u,W)){if(cabe(alt(8.5)))f(8.5,0,[11,92,125]);d.textWithLink(l,X,y+3,{url:n.u});y+=alt(8.5)}}y+=2.5});
  }
  const N=d.getNumberOfPages();for(let k=1;k<=N;k++){d.setPage(k);d.setDrawColor(...LN);d.setLineWidth(.2);d.line(X,283,X+W,283);f(8,0,CZ);d.text(L('Simulação. Não substitui perícia.  '+r.url),X,287.5);d.text(`Página ${k} de ${N}`,X+W,287.5,{align:'right'})}
  return d;
}
const nome=(a,e)=>{const dt=new Date(),z=n=>String(n).padStart(2,'0');return`${a}-${dt.getFullYear()}-${z(dt.getMonth()+1)}-${z(dt.getDate())}-${z(dt.getHours())}h${z(dt.getMinutes())}.${e}`};
const arquivo=async r=>{const P=await carrega(),b=monta(P,r).output('blob');return new File([b],nome(r.arquivo,'pdf'),{type:'application/pdf'})};
const baixa=f=>{const u=URL.createObjectURL(f),a=document.createElement('a');a.href=u;a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4)};
const ERRO='Não foi possível gerar o PDF. Atualize a página e tente de novo.';
// Janela de envio. O PDF fica pronto antes do toque que abre a lista de aplicativos, porque o celular recusa o envio pedido depois de uma espera.
function janela(r){
  const d=document.createElement('dialog');d.className='env';d.setAttribute('aria-labelledby','env-t');
  d.innerHTML='<h2 id="env-t" tabindex="-1">Enviar o PDF</h2><div class="env-c" role="status"><p>Preparando o PDF.</p></div><div class="env-b"><button type="button" data-f>Fechar</button></div>';
  d.querySelector('[data-f]').addEventListener('click',()=>d.close());d.addEventListener('close',()=>d.remove());document.body.append(d);d.showModal();
  return d;
}
const UA=navigator.userAgent,IOS=/iPhone|iPad|iPod/.test(UA)||(/Macintosh/.test(UA)&&navigator.maxTouchPoints>1),AND=/Android/.test(UA),SAM=/SamsungBrowser/.test(UA),CEL=IOS||AND;
const aceita=f=>{try{return!!navigator.share&&!!navigator.canShare?.({files:[f]})}catch{return false}};
// Só o arquivo: com título ou texto, alguns aplicativos deixam o anexo de fora
const manda=f=>navigator.share({files:[f]});
// Resumo em imagem: o navegador da Samsung recusa PDF na lista de aplicativos, mas aceita imagem
async function imagem(r){
  try{await Promise.all([400,600].map(p=>document.fonts.load(p+' 30px Figtree')))}catch{}
  const W=1080,M=72,c=document.createElement('canvas'),x=c.getContext('2d'),fam=' Figtree, Arial, sans-serif';let y=0,des=false;
  const txt=(s,t,o={})=>{x.font=`${o.b?600:400} ${t}px${fam}`;x.fillStyle=o.c||'#0d1719';const L=[];let l='';for(const p of String(s).replace(/\u00a0/g,' ').split(' ')){const n=l?l+' '+p:p;if(x.measureText(n).width>W-2*M&&l){L.push(l);l=p}else l=n}L.push(l);for(const q of L){y+=t*1.38;if(des)x.fillText(q,M,y-t*.32)}y+=o.d??14};
  const faz=()=>{y=0;let h0=0;const cx=r.caixas[0],cor={apto:'#00505f',inapto:'#c2281d',inc:'#ffcf4d'}[cx.cor]||'#00505f',ci=cx.cor==='inc'?'#2b2100':'#fff';
    const topo=()=>{y=56;txt(r.titulo,32,{c:ci,d:26});txt(cx.t,84,{b:1,c:ci,d:14});if(cx.s)txt(cx.s,32,{c:ci});if(cx.x)txt(cx.x,38,{c:ci,d:44});return y};
    const v=des;des=false;h0=topo();des=v;if(des){x.fillStyle=cor;x.fillRect(0,0,W,h0);topo()}y=h0+40;
    for(const[t,v]of r.simples||[]){txt(t,30,{b:1,c:'#00505f',d:4});txt(v,36,{d:32})}
    if(!r.simples)for(const b of r.blocos.filter(b=>b.lin&&!b.num).slice(0,2)){txt(b.h,34,{b:1,c:'#00505f',d:10});for(const l of b.lin.slice(0,10))txt(l.slice(0,2).join(': '),32,{d:8});y+=22}
    for(const b of r.caixas.slice(1)){txt(b.t,34,{b:1,d:6});txt(b.x,32,{d:30})}
    txt('Simulação feita com os dados informados. Não substitui perícia, orientação de advogado nem decisão judicial. O relatório completo está no PDF.',26,{c:'#55646a',d:8});txt(r.url+' · '+r.quando,26,{c:'#55646a',d:48})};
  faz();const H=Math.ceil(y);c.width=W;c.height=H;x.fillStyle='#fff';x.fillRect(0,0,W,H);des=true;faz();
  return new File([await new Promise(k=>c.toBlob(k,'image/png'))],r.arquivo+'.png',{type:'image/png'});
}
// Nenhum endereço de WhatsApp ou de e-mail leva arquivo: por ali sairia só uma mensagem, sem o PDF (Gabriel, 25/12). Por isso o aplicativo ou entrega o arquivo à lista do aparelho, ou o salva e ensina a anexar.
const MAC=/Macintosh/.test(UA)&&!IOS;
// Compor na página do provedor não aceita anexo: o PDF é salvo no mesmo clique, e o aplicativo diz que falta arrastar
const WEB={w:['WhatsApp Web','https://web.whatsapp.com/'],g:['Gmail','https://mail.google.com/mail/?view=cm&fs=1'],o:['Outlook','https://outlook.live.com/mail/0/deeplink/compose']};
function opcoes(d,f,r,via,erro,img){
  const c=d.querySelector('.env-c'),b=d.querySelector('.env-b'),fe=b.querySelector('[data-f]'),T=d.querySelector('h2');
  const tela=(t,h)=>{b.querySelectorAll(':scope > :not([data-f])').forEach(e=>e.remove());T.textContent=t;c.innerHTML=h};
  const poe=(e,t,p)=>{e.textContent=t;if(p)e.className='env-p';fe.before(e);return e};
  const bot=(t,g,p)=>{const e=document.createElement('button');e.type='button';e.addEventListener('click',g);return poe(e,t,p)};
  // O clique abre o provedor em outra aba e salva o PDF
  const web=(k,p,t)=>{const e=document.createElement('a');e.href=WEB[k][1];e.target='_blank';e.rel='noopener noreferrer';if(!t)e.addEventListener('click',()=>setTimeout(()=>anexa(k)));return poe(e,t||WEB[k][0],p)};
  const lista=()=>manda(f).then(()=>d.close(),e=>{if(e.name!=='AbortError')opcoes(d,f,r,via,e.name,img)});
  const volta=()=>bot('Voltar',()=>opcoes(d,f,r,'',erro,img));
  const passos=P=>`<p class="env-a"><span aria-hidden="true">PDF</span><strong></strong></p><ol>${P.map(x=>`<li>${x}</li>`).join('')}</ol>`;
  // O arquivo já está salvo e falta anexar
  function anexa(k){baixa(f);const z=via==='w',on=IOS?'em Arquivos, na pasta Downloads':'na pasta Downloads';
    tela('PDF salvo. Falta anexar',passos(CEL?z?['Abra a conversa no WhatsApp.',IOS?'Toque em <b>+</b> e em <b>Documento</b>.':'Toque no <b>clipe</b> e em <b>Documento</b>.',`Escolha o arquivo ${on}.`]:['Abra o seu e-mail e comece uma mensagem.','Toque no <b>clipe</b> para anexar.',`Escolha o arquivo ${on}.`]:[z?'Entre na conversa.':k?`Volte à mensagem aberta no ${WEB[k][0]}.`:'Abra o seu e-mail e comece uma mensagem.',`Arraste o arquivo da pasta Downloads para dentro da ${z?'conversa':'mensagem'}.`,'Confira se o PDF aparece e envie.']));
    c.querySelector('strong').textContent=f.name;if(k)web(k,1,'Abrir o '+WEB[k][0]);bot('Salvar de novo',()=>baixa(f));volta();T.focus()}
  if(!via){
    tela('Enviar o PDF','<p>Por onde você quer enviar?</p>');
    const vai=v=>()=>{via=v;CEL&&aceita(f)&&!erro?lista():opcoes(d,f,r,v,erro,img)};
    bot('WhatsApp',vai('w'),1).focus();bot('E-mail',vai('e'),1);return;
  }
  if(!CEL){
    if(via==='w'){tela('Enviar por WhatsApp','<p>O PDF é salvo no computador, e o WhatsApp Web abre em outra aba. Depois, é só arrastar o arquivo para a conversa.</p>');web('w',1,0).textContent='Salvar o PDF e abrir o WhatsApp';volta();return}
    const dir=aceita(f)&&!erro;
    tela('Qual e-mail você usa?',`<p>${dir?`<b>${MAC?'Mail do Mac':'Aplicativo do computador'}:</b> escolha-o na lista, e a mensagem abre com o PDF anexado.</p><p>`:''}<b>Gmail ou Outlook no navegador:</b> o PDF é salvo, a mensagem abre em outra aba, e falta só arrastar o arquivo para dentro dela.</p>${erro?'<p class="env-n">A lista do computador recusou o arquivo. Use uma das opções abaixo.</p>':''}`);
    if(dir)bot(MAC?'Mail do Mac':'Aplicativo do computador',lista,1);web('g',!dir);web('o',!dir);bot('Outro',()=>anexa(),0);volta();return;
  }
  if(aceita(f)&&!erro){
    tela(via==='w'?'Enviar por WhatsApp':'Enviar por e-mail',`<p>O PDF está pronto. Na lista do aparelho, escolha ${via==='w'?'o WhatsApp':'o e-mail que você usa'}, e o arquivo vai anexado.</p>`);
    bot(via==='w'?'Escolher o WhatsApp':'Escolher o e-mail',lista,1).focus();bot('Salvar e anexar',()=>anexa());return;
  }
  const nav=IOS?'Safari':'Chrome',end=r.url+(/\/(calculadora|taxa-critica)\.html$/.exec(location.pathname)?.[0]||'/');let dados='';try{dados='#r='+Transfere.pega()}catch{}
  tela('Enviar o PDF',`<p><strong>${SAM?'O navegador da Samsung não anexa PDF.':'Este navegador não anexou o PDF.'}</strong> Escolha outro caminho:</p><ol><li><b>Pelo ${nav}:</b> a página abre lá com os seus dados já preenchidos, e o PDF vai anexado.</li><li><b>Salvar e anexar:</b> o PDF fica no aparelho, e você o anexa pelo clipe.</li>${img&&aceita(img)?'<li><b>Em imagem:</b> o resumo do resultado vai anexado como foto.</li>':''}</ol><p class="env-n" role="status"></p>`);
  const a=document.createElement('a');a.href=IOS?'x-safari-https://'+end+dados:`intent://${end}${dados}#Intent;scheme=https;action=android.intent.action.VIEW;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent('https://'+end)};end`;poe(a,'Enviar pelo '+nav,1).focus();
  bot('Salvar e anexar',()=>anexa());
  if(img&&aceita(img))bot('Enviar em imagem',()=>manda(img).then(()=>d.close(),e=>{if(e.name!=='AbortError')c.querySelector('.env-n').textContent='A imagem também não foi aceita. Salve o PDF e anexe na conversa.'}));
}
// PDF feito de antemão, refeito quando os dados mudam
let pronto=null,vez=0,espera;
const chave=r=>JSON.stringify({...r,quando:''});
async function adianta(g){const n=++vez;try{const r=g(),k=chave(r);if(pronto?.k===k)return;const f=await arquivo(r),img=CEL?await imagem(r).catch(()=>null):null;if(n===vez)pronto={k,f,img}}catch{}}
self.Relatorio={
  baixa,nome,
  prepara:g=>{carrega().catch(()=>{});if(g){clearTimeout(espera);espera=setTimeout(()=>adianta(g),500)}},
  async salva(r,aviso){aviso('Preparando o PDF.');try{baixa(await arquivo(r));aviso('PDF salvo.')}catch{aviso(ERRO)}},
  // this.via: 'w' (WhatsApp), 'e' (e-mail) ou vazio, quando a pessoa ainda vai escolher
  async envia(r,aviso){
    const via=this.via||'';this.via='';aviso('');const ok=pronto?.k===chave(r);
    // Com o PDF pronto, o toque já abre a lista de aplicativos do celular
    if(via&&CEL&&ok&&aceita(pronto.f)){const f=pronto.f;try{await manda(f);aviso('Confira se o PDF foi junto. Se não foi, salve o PDF e anexe o arquivo pelo clipe.')}catch(e){if(e.name!=='AbortError')opcoes(janela(r),f,r,via,e.name,pronto?.img)}return}
    const d=janela(r);
    try{const f=ok?pronto.f:await arquivo(r),img=ok?pronto.img:CEL?await imagem(r).catch(()=>null):null;if(d.open)opcoes(d,f,r,via,'',img)}catch{if(d.open)d.querySelector('.env-c').innerHTML=`<p>${ERRO}</p>`}
  }
};
})();
