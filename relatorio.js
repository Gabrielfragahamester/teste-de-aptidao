// Gera o relatório em PDF no próprio aparelho. Nada é enviado. Usa jspdf.min.js, guardado junto do aplicativo.
(()=>{
const AZ=[18,51,63],AZ2=[31,78,95],CZ=[82,96,106],LN=[185,199,204],PAN=[232,239,240],TX=[28,43,54],AM=[255,241,191];
const COR={apto:[29,95,124],inapto:[161,45,36],inc:[107,82,0],pend:[70,84,91]};
const L=x=>String(x??'').replace(/−/g,'-').replace(/\u00a0/g,' ').replace(/→/g,'->').replace(/\u202f/g,' ');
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
  const tab=(cab,lin,ws,num)=>{
    const tot=ws.reduce((a,b)=>a+b),w=ws.map(x=>x/tot*W),n=num?8.5:9.5,pad=2;
    const linha=(cs,h1,neg0)=>{f(n,h1);const q=cs.map((c,k)=>{f(n,h1||neg0&&k===0);return quebra(c,w[k]-2*pad)}),h=Math.max(...q.map(l=>l.length))*alt(n)+(num?1.6:2.8);
      if(cabe(h)&&cab&&!h1)linha(cab,1);
      if(h1){d.setFillColor(...AZ2);d.rect(X,y,W,h,'F')}
      let x=X;q.forEach((l,k)=>{const dir=num&&k>0;f(n,h1||neg0&&k===0,h1?[255,255,255]:TX);l.forEach((s,j)=>d.text(s,dir?x+w[k]-pad:x+pad,y+(num?.8:1.4)+n*.3528+j*alt(n),dir?{align:'right'}:undefined));x+=w[k]});
      y+=h;if(!h1){d.setDrawColor(...LN);d.setLineWidth(.2);d.line(X,y,X+W,y)}};
    if(cab){cabe(18);linha(cab,1)}lin.forEach(l=>linha(l,0,!num));y+=3};
  // O gráfico encolhe até 38 mm para ficar na mesma página do título
  const graf=g=>{cabe(46);const H=Math.min(52,FIM-y-8),Lx=X+20,Rx=X+W-4;const mx=Math.max(...g.c,g.eq||0)*1.06||1,px=t=>Lx+(Rx-Lx)*t/(g.c.length-1||1),py=v=>y+H-(H-4)*v/mx;
    f(8,0,CZ);d.setDrawColor(...LN);d.setLineWidth(.2);for(const v of[0,mx/2/1.06,mx/1.06]){d.line(Lx,py(v),Rx,py(v));d.text(L(Math.round(v).toLocaleString('pt-BR')),Lx-2,py(v)+1,{align:'right'})}
    const cor=g.fim?COR.apto:COR.inapto;d.setDrawColor(...cor);d.setLineWidth(.8);for(let t=1;t<g.c.length;t++)d.line(px(t-1),py(g.c[t-1]),px(t),py(g.c[t]));
    if(g.eq){d.setDrawColor(...TX);d.setLineWidth(.25);d.setLineDashPattern([1.5,1.2],0);d.line(Lx,py(g.eq),Rx,py(g.eq));d.setLineDashPattern([],0);f(8,0,TX);d.text('Equilíbrio',Rx,py(g.eq)-1.2,{align:'right'})}
    f(8,0,CZ);d.text('início',Lx,y+H+4);d.text(`${g.c.length-1} meses`,Rx,y+H+4,{align:'right'});y+=H+8};
  // Capa
  d.setFillColor(...AZ);d.rect(0,0,210,38,'F');f(19,1,[255,255,255]);d.text(L(r.titulo),X,18);f(10.5,0,[213,227,232]);d.text(L(r.sub),X,25);d.text(L('Gerado em '+r.quando),X,31);y=45;
  caixa(AM,0,[['É uma simulação, e não uma perícia.',10.5,1],['O resultado usa só os dados informados por quem fez o teste. Ele não substitui perícia, orientação de advogado nem decisão judicial.',10]]);
  if(r.exemplo)txt(r.exemplo,10,{c:CZ,dep:2.5});
  for(const c of r.caixas)caixa(COR[c.cor],1,[[c.t,18,1],[c.s,11,1],[c.x,10]]);
  for(const b of r.blocos){
    if(b.lin&&!b.lin.length)continue;
    tit(b.h,b.graf?67:b.normas||b.cab||b.partes?42:22);if(b.nota)txt(b.nota,9,{c:CZ,dep:2.5});
    if(b.graf)graf(b.graf);
    if(b.lin)tab(b.cab,b.lin,b.ws||[1,1],b.num);
    if(b.passos)b.passos.forEach((p,k)=>{cabe(16);txt(`${k+1}. ${p[0]}`,10.5,{b:1,dep:.3});txt(p[1],10,{x:X+5,w:W-5,dep:2.6})});
    if(b.partes)b.partes.forEach(p=>{cabe(18);txt(p[0],10.5,{b:1,dep:.4,c:AZ2});p[1].forEach(x=>{if(x[0]==='•'){cabe(8);f(10);d.text('•',X+1,y+3.5);txt(x.slice(2),10,{x:X+5,w:W-5,dep:1})}else txt(x,10,{dep:1.4})});y+=1.6});
    if(b.lista)b.lista.forEach(p=>{cabe(8);f(10);d.text('•',X+1,y+3.5);txt(p,10,{x:X+5,w:W-5,dep:1})});
    if(b.normas)b.normas.forEach(n=>{cabe(16);txt(n.t,10,{b:1,dep:.2});txt(n.v,10,{dep:.2});if(n.s)txt(n.s,9,{c:CZ,dep:.2});if(n.u){f(8.5,0,[11,92,125]);for(const l of quebra(n.u,W)){if(cabe(alt(8.5)))f(8.5,0,[11,92,125]);d.textWithLink(l,X,y+3,{url:n.u});y+=alt(8.5)}}y+=2.5});
  }
  const N=d.getNumberOfPages();for(let k=1;k<=N;k++){d.setPage(k);d.setDrawColor(...LN);d.setLineWidth(.2);d.line(X,283,X+W,283);f(8,0,CZ);d.text(L('Simulação. Não substitui perícia.  '+r.url),X,287.5);d.text(`Página ${k} de ${N}`,X+W,287.5,{align:'right'})}
  return d;
}
const arquivo=async r=>{const P=await carrega(),b=monta(P,r).output('blob'),dt=new Date(),z=n=>String(n).padStart(2,'0');return new File([b],`${r.arquivo}-${dt.getFullYear()}-${z(dt.getMonth()+1)}-${z(dt.getDate())}-${z(dt.getHours())}h${z(dt.getMinutes())}.pdf`,{type:'application/pdf'})};
const baixa=f=>{const u=URL.createObjectURL(f),a=document.createElement('a');a.href=u;a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4)};
const ERRO='Não foi possível gerar o PDF. Atualize a página e tente de novo.';
// Sem envio de arquivos no navegador: salva o PDF e abre o canal escolhido para a pessoa anexar
function janela(f,r){
  const as=encodeURIComponent(r.titulo+': relatório em PDF'),d=document.createElement('dialog');d.className='env';
  d.innerHTML=`<h2>PDF salvo neste aparelho</h2><p>Este navegador não anexa o arquivo sozinho. Escolha por onde enviar e anexe o arquivo <strong></strong>, que está na pasta de downloads.</p><div><a href="https://web.whatsapp.com/" target="_blank" rel="noopener noreferrer">Abrir o WhatsApp</a><a href="mailto:?subject=${as}">Abrir o e-mail</a><button type="button">Fechar</button></div>`;
  d.querySelector('strong').textContent=f.name;d.querySelector('button').addEventListener('click',()=>d.close());d.addEventListener('close',()=>d.remove());document.body.append(d);d.showModal();
}
self.Relatorio={
  prepara:()=>carrega().catch(()=>{}),
  async salva(r,aviso){aviso('Preparando o PDF.');try{baixa(await arquivo(r));aviso('PDF salvo.')}catch{aviso(ERRO)}},
  // No celular, abre a lista de aplicativos do aparelho com o PDF anexado
  async envia(r,aviso){
    aviso('Preparando o PDF.');let f;
    try{f=await arquivo(r)}catch{return aviso(ERRO)}
    if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f],title:r.titulo});return aviso('')}catch(e){if(e.name==='AbortError')return aviso('')}}
    baixa(f);aviso('');janela(f,r);
  }
};
})();
