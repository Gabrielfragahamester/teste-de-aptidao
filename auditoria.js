// Auditoria e perícia: memória de cálculo em PDF e planilha com fórmulas ativas, feitas no próprio aparelho.
// As contas são refeitas aqui, mês a mês, e comparadas com as do aplicativo.
(()=>{
const f2=(x,d=2)=>x.toLocaleString('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d}),rs=x=>(x<0?'-':'')+'R$ '+f2(Math.abs(x)),pc=(x,d=4)=>f2(x*100,d)+'%',dia=x=>x?x.split('-').reverse().join('/'):'',mai=s=>s[0].toUpperCase()+s.slice(1);
const mesN=d=>+d.slice(0,4)*12+ +d.slice(5,7)-1,comp=q=>String(q%12+1).padStart(2,'0')+'/'+Math.floor(q/12),nm=n=>`${n} ${n===1?'mês':'meses'}`;
// Regra do pagamento: {t:'fixo',O} ou {t:'perc',m,base:'fat'|'ant',piso,marg}
const exige=(r,F,a)=>{if(r.t==='fixo')return r.O;let o=r.m*(r.base==='ant'?a:F);if(r.piso)o=Math.max(o,r.piso);if(r.marg)o=Math.min(o,r.marg);return o},resto=r=>r.t==='perc'&&!r.piso&&r.m<1;
const contaR=(r,F,a)=>{if(r.t==='fixo')return rs(r.O);let s=`${pc(r.m,2)} × ${rs(r.base==='ant'?a:F)} = ${rs(r.m*(r.base==='ant'?a:F))}`;if(r.piso)s=`maior valor entre ${s} e ${rs(r.piso)}`;if(r.marg)s+=`, até o limite de ${rs(r.marg)}`;return s};
const nomeR=r=>r.t==='fixo'?`valor fixo de ${rs(r.O)} por mês`:`${pc(r.m,2)} ${r.base==='ant'?'do saldo anterior':'do total da fatura'}${r.piso?`, com mínimo de ${rs(r.piso)}`:''}${r.marg?`, limitado a ${rs(r.marg)}`:''}`;
// Uma projeção: partes [{nome,i}], entradas [{t,p,S}]. Uma parte só quando os juros são iguais; uma por dívida quando são diferentes.
function roda(p){
  const n=p.partes.length;let S=p.partes.map(()=>0);p.L=[];
  for(let t=0;t<=p.n;t++){
    const ini=S,a=ini.reduce((x,y)=>x+y,0),J=ini.map((s,k)=>s*p.partes[k].i),pri=ini.findIndex(s=>s>0),e=ini.map((_,k)=>k===pri?p.E:0),sJ=J.reduce((x,y)=>x+y,0),sE=a>0?p.E:0,F=a+sJ+sE;
    let O=a>0?exige(p.regra,F,a):0,q=false;if(a>0&&O>=F-p.tol&&!resto(p.regra)){O=F;q=true}else O=Math.min(O,F);
    let r=O;const pj=J.map((j,k)=>{const g=Math.min(r,j+e[k]);r-=g;return g}),ps=ini.map(s=>{const g=Math.min(r,s);r-=g;return g}),nova=ini.map(()=>0);
    let N=ini.map((s,k)=>{const x=q?0:s+J[k]+e[k]-pj[k]-ps[k];return x<1e-9?0:x});
    const antes=N;p.ent.filter(x=>x.t===t).forEach(x=>{nova[x.p]+=x.S});N=N.map((x,k)=>x+nova[k]);
    p.L.push({t,ini,a,J,e,sJ,sE,F,O,pj,ps,nova,antes,N,S:N.reduce((x,y)=>x+y,0),sPj:pj.reduce((x,y)=>x+y,0),sPs:ps.reduce((x,y)=>x+y,0),sN:nova.reduce((x,y)=>x+y,0)});S=N;
  }
  p.ult=Math.max(...p.ent.map(x=>x.t));const f=p.L.find(x=>x.t>p.ult&&x.S===0);p.fim=f?f.t-p.ult:null;
  return p;
}
// Conta de cada dívida: grandezas, projeções e conferência
function monta(K){
  const P=[],div=K.div,G=div.filter(x=>!x.propria&&!x.solta&&x.S!=null&&x.i!=null),mista=G.some(x=>Math.abs(x.i-G[0].i)>1e-12),m0=G[0]?.data?mesN(G[0].data):null;
  const nova=o=>{const p=roda({tol:o.conj?.005:K.tolP??.005,E:K.E,m0:null,...o});p.nome=`P${P.length+1}`;P.push(p);return p};
  const conj=(regra,titulo,app,key)=>{
    const ord=mista?[...G].sort((a,b)=>b.i-a.i):null,partes=mista?ord.map(x=>({nome:x.nome,i:x.i,d:x})):[{nome:'',i:G[0].i,d:G[0]}];
    return nova({titulo,regra,partes,m0,conj:1,key,ent:G.map(x=>({t:mesN(x.data)-m0,p:mista?ord.indexOf(x):0,S:x.S,d:x})),n:app.length-1,app});
  };
  const C1=K.un&&G.length>1&&K.cam?conj(K.regra,`Conjunto das dívidas, com ${nomeR(K.regra)}`,K.cam,1):null;
  for(const x of div){
    if(x.S==null||x.i==null)continue;
    const E=x.propria?0:K.E,regra=x.regra;x.E=E;if(!regra)continue;
    const g=G.indexOf(x),c0=C1&&g>0?C1.L[mesN(x.data)-m0]:null;
    // Saldo das anteriores no mês em que esta nasceu, antes da sua entrada
    x.partesAnt=c0?C1.partes.map((q,k)=>({nome:q.nome,i:q.i,d:q.d,k,S:mista?(G.indexOf(q.d)<g?c0.N[k]:0):c0.antes[0]+G.slice(0,g).filter(y=>y.data.slice(0,7)===x.data.slice(0,7)).reduce((s,y)=>s+y.S,0)})).filter(q=>q.S>0):[];
    x.antR=x.partesAnt.reduce((s,q)=>s+q.S,0);x.usaAnt=x.antR>.005&&!x.so;
    const lim=(app,n)=>Math.max(1,Math.min(600,app?.fim?app.n:Math.max(n||0,60)));
    if(x.soz)x.pS=nova({titulo:div.length>1&&!x.solta?`${x.nome}: sozinha, com todo o pagamento`:`${x.nome}: mês a mês`,regra,E,partes:[{nome:'',i:x.i,d:x}],ent:[{t:0,p:0,S:x.S,d:x}],n:lim(x.soz),app:x.soz.c,appN:x.soz.fim?x.soz.n:null,appTot:x.soz.tot,d1:x});
    const imx=x.iMax||0,ii=Math.max(x.i,imx);
    if(x.pj&&(x.usaAnt||imx>x.i||x.outra)){
      const ps=mista&&x.usaAnt?[...x.partesAnt.map(q=>({nome:q.nome,i:Math.max(q.i,imx),S:q.S,ant:q,d:q.d})),{nome:x.nome,i:ii,S:x.S,d:x}].sort((a,b)=>b.i-a.i):[{nome:'',i:ii,d:x}];
      x.pD=nova({titulo:x.usaAnt?`${x.nome}: somada ao que resta das anteriores`:`${x.nome}: hipótese decisiva`,regra,E,imx,partes:ps,ent:mista&&x.usaAnt?ps.map((q,k)=>({t:0,p:k,S:q.S,d:q.ant?null:x,ant:q.ant,de:x})):[...(x.usaAnt?[{t:0,p:0,S:x.antR,ant:'soma',de:x}]:[]),{t:0,p:0,S:x.S,d:x}],n:lim(x.pj),app:x.pj.c,appN:x.pj.fim?x.pj.n:null,appTot:x.pj.tot,d1:x});
    }
    const p=x.p=x.pD||x.pS;if(!p)continue;const L=p.L[1];
    x.S0=p.L[0].S;x.J=L.sJ;x.F=L.F;x.O=exige(regra,L.F,L.a);x.im=x.J/x.S0;x.A=x.O-x.J-E;
    x.ic=critica(x.S0,E,regra);x.fx=regra.t==='fixo';x.Se=x.fx&&x.im>0&&x.O>E?(x.O-E)/x.im:null;
    // Forma fechada: vale para pagamento fixo e juros iguais no saldo todo
    x.fech=x.fx&&(p.partes.length===1);x.nF=x.fech&&x.A>1e-9?Math.ceil(+(x.im?Math.log((x.O-E)/(x.O-E-x.J))/Math.log(1+x.im):x.S0/(x.O-E)).toFixed(8)):null;
    const c=p.L.slice(1,(p.fim??p.n)+1);x.tot=c.reduce((s,l)=>s+l.O,0);x.ultima=p.fim?c.at(-1).O:null;
  }
  for(const e of K.extras||[]){
    if(e.cam&&G.length>1)conj(e.regra,`${e.nome}: conjunto das dívidas`,e.cam);
    else if(e.pj&&div[0].S!=null)nova({titulo:`${e.nome}: ${div[0].nome.toLowerCase()}`,regra:e.regra,partes:[{nome:'',i:div[0].i,d:div[0]}],ent:[{t:0,p:0,S:div[0].S,d:div[0]}],n:Math.max(1,Math.min(600,e.pj.fim?e.pj.n:60)),app:e.pj.c,appN:e.pj.fim?e.pj.n:null,appTot:e.pj.tot});
  }
  // Conferência com os números da página
  const cf=[],ad=(t,a,b,un='r')=>{if(a!=null&&b!=null)cf.push({t,a,b,d:Math.abs(a-b),un})};
  P.forEach(p=>{if(!p.app.length)p.semM=1;p.dif=Math.max(0,...p.L.map((l,k)=>p.app[k]==null?0:Math.abs(l.S-p.app[k])));if(!p.semM)cf.push({t:`${p.nome}. ${p.titulo}: maior diferença entre ${p.L.length} saldos mensais`,a:null,b:null,d:p.dif,un:'r'});if('appN'in p){if(p.appN&&p.appN<=600)ad(`${p.nome}. Prazo de quitação, em meses`,p.fim,p.appN,'n');if(p.appN&&p.appTot!=null&&p.appN<=600)ad(`${p.nome}. Total pago`,p.L.slice(1).reduce((s,l)=>s+l.O,0),p.appTot)}});
  div.forEach(x=>{if(!x.p)return;ad(`${x.nome}. Saldo considerado`,x.S0,x.app?.S0);ad(`${x.nome}. Juros e encargo do primeiro mês`,x.J+x.E,x.app?.J);ad(`${x.nome}. Pagamento do primeiro mês`,x.O,x.app?.O);if(x.ic!=null)ad(`${x.nome}. Taxa crítica`,x.ic,x.app?.ic,'p');if(x.Se!=null)ad(`${x.nome}. Saldo de equilíbrio`,x.Se,x.app?.Se)});
  return{K,P,G,mista,C1,m0,cf,ok:cf.every(x=>x.d<(x.un==='p'?1e-7:.005))};
}
// Taxa que iguala o pagamento aos juros e encargos. Pagamento fixo: (O - E)/S. Percentual: a raiz da mesma igualdade.
function critica(S,E,r){
  if(!(S>0))return null;const z=v=>v>0?v:null;
  if(r.t==='fixo')return z((r.O-E)/S);
  let v=r.base==='ant'?(r.m*S-E)/S:r.m<1?(r.m*(S+E)-E)/(S*(1-r.m)):Infinity;if(r.piso)v=Math.max(v,(r.piso-E)/S);if(r.marg)v=Math.min(v,(r.marg-E)/S);return isFinite(v)?z(v):null;
}
const AVISO='Esta memória reúne os dados, as fórmulas e as contas do aplicativo, para que possam ser refeitas e contestadas. Ela não substitui a perícia: a conferência dos documentos e a escolha das premissas cabem ao perito.';
const CONV=['Os juros de cada mês incidem sobre o saldo do mês anterior. O encargo fixo e o pagamento entram no fim do mês.','Os pagamentos são feitos em dia e no valor exigido. Não há saque nem compra nova além das dívidas informadas.','As contas usam a precisão completa do computador, sem arredondar nenhum valor intermediário. Só a apresentação tem duas casas decimais, e por isso a soma dos valores impressos pode variar em um centavo.','A dívida é dada por quitada no mês em que o pagamento exigido alcança o saldo com juros e encargos, com tolerância de meio centavo. A última prestação é o valor que resta.','Quando há várias dívidas, a nova entra no fim do mês em que nasceu, e os juros dela começam no mês seguinte.'];
function formulas(M){
  const K=M.K,mx=M.mista,per=K.div.some(x=>x.regra?.t==='perc'),v=M.G.length>1&&K.un;
  return[
   ['Juros do mês','J(t) = i × S(t-1)','A taxa mensal incide sobre o saldo do mês anterior.'],
   ...(K.nominal?[['Taxa mensal','i = ia / 12','A taxa informada é anual e nominal, e por isso é dividida por doze.']]:[]),
   ...(K.anual?[['Taxa mensal','i = (1 + ia)^(1/12) - 1','A taxa informada é anual e efetiva. Esta é a taxa mensal que produz o mesmo resultado em doze meses.']]:[]),
   ['Total do mês','F(t) = S(t-1) + J(t) + E','É o que a fatura soma antes do pagamento.'],
   per?['Pagamento exigido','O(t) = maior valor entre m × base e Omin','A base é o total da fatura ou o saldo anterior, conforme a regra informada. Omin é o valor mínimo em reais, se houver.']:['Pagamento exigido','O(t) = menor valor entre O e F(t)','O valor é fixo. No último mês, paga-se só o que resta.'],
   ['Saldo do mês','S(t) = S(t-1) + J(t) + E - O(t)','Repetida mês a mês, esta igualdade forma as tabelas de projeção.'],
   ['Amortização','Am = O - E - i × S','É a parte do pagamento que diminui a dívida. Se for zero ou negativa, o saldo não diminui.'],
   ['Taxa crítica',per?'i* é a taxa em que O = i* × S + E':'i* = (O - E) / S','Com juros iguais ou maiores que ela, a dívida não diminui.'],
   ...(per?[]:[['Saldo de equilíbrio','S* = (O - E) / i','Uma dívida igual ou maior que esse valor não diminui com o pagamento O.'],
    ['Saldo depois de t meses','S(t) = S × (1 + i)^t - (O - E) × [(1 + i)^t - 1] / i','É a forma direta da projeção com pagamento e juros constantes. Se O - E for igual ou menor que i × S, o saldo nunca diminui, qualquer que seja t.'],
    ['Prazo de quitação','n = ln[(O - E) / (O - E - i × S)] / ln(1 + i)','Arredonda-se para o número inteiro seguinte. A conta só existe quando O - E é maior que i × S.']]),
   ...(K.div.some(x=>x.pmt)||K.sims?.some(x=>x.n)?[['Parcela que quita em n meses','P = i × S / [1 - (1 + i)^(-n)] + E','É a prestação constante que leva o saldo a zero em n meses.']]:[]),
   ...(v?[['Saldo somado','S = valor da dívida + saldo das anteriores','O saldo das anteriores é o da projeção do conjunto, no fim do mês em que a dívida nasceu.'],
    ['Divisão do pagamento','Primeiro os juros e encargos de todas as dívidas; depois, o saldo'+(mx?' da que tem os juros mais altos':''),`Arts. 354 e 355 do Código Civil.${mx?'':' Como a taxa é a mesma, a ordem entre as dívidas não muda o saldo somado.'}`]]:[['Divisão do pagamento','Primeiro os juros e encargos; depois, o saldo','Art. 354 do Código Civil.']]),
   ...(mx?[['Juros médios','im = [S1 × i1 + S2 × i2 + ...] / [S1 + S2 + ...]','É a média dos juros das dívidas, pelo saldo de cada uma. Serve para a conta do primeiro mês do saldo somado.']]:[])];
}
const SIMB=[['C','Valor recebido ou gasto'],['A','Tarifa e impostos somados à dívida'],['SD','Valor da dívida ao nascer'],['S','Saldo sobre o qual a conta é feita'],['S(t)','Saldo no fim do mês t'],['i','Taxa de juros ao mês'],['J','Juros do mês'],['E','Encargo fixo por mês, como seguro ou tarifa'],['O','Pagamento obrigatório por mês'],['Am','Amortização, a parte do pagamento que diminui a dívida'],['i*','Taxa crítica'],['S*','Saldo de equilíbrio'],['n','Número de meses'],['ln','Logaritmo natural']];
// Passos de uma dívida: fórmula, substituição, resultado e o que se conclui
function passos(x,M){
  const K=M.K,L=[],p=x.p,ad=(t,f,s,r,c)=>L.push({t,f,s,r,c}),E=x.E,cE=E?` - ${rs(E)}`:'',rC=K.rotA||'tarifa e impostos';
  if(x.S==null)return[{t:'Valor da dívida',c:'O valor da dívida não foi informado. Sem ele, não há conta.'}];
  if(x.exp)ad('Valor da dívida',...x.exp);
  else ad('Valor da dívida',x.soma?'SD = C + A':'SD = C',x.soma?`${rs(x.C)} + ${rs(x.enc)}`:rs(x.C),rs(x.S),x.soma||!x.enc?`${x.enc?`Inclui ${rC}.`:`Não houve ${rC}.`}`:`Os acréscimos de ${rs(x.enc)} não entram na conta, porque não estão previstos no contrato, conforme informado.`);
  if(K.anual&&!x.pi)ad('Taxa mensal','i = (1 + ia)^(1/12) - 1',`(1 + ${pc(K.anual,2)})^(1/12) - 1`,pc(x.i,6),'É a taxa mensal equivalente à taxa anual informada.');
  if(K.nominal&&!x.pi)ad('Taxa mensal','i = ia / 12',`${pc(K.nominal,2)} / 12`,pc(x.i,6),'A taxa informada é anual e nominal.');
  if(!p&&x.regra?.t==='fixo'&&x.i==null){ad('Taxa crítica','i* = (O - E) / S',`(${rs(x.regra.O)} - ${rs(K.E)}) / ${rs(x.S)}`,pc((x.regra.O-K.E)/x.S),'Com juros iguais ou maiores que ela, a dívida não diminui.');return L}
  if(!p){L.push({t:'Pagamento',c:x.semConta||'Falta a regra ou o valor do pagamento. Sem isso, não há projeção a fazer, e a classificação segue as respostas sobre os documentos.'});return L}
  if(M.C1&&!x.propria){const z=M.G.indexOf(x);ad('Saldo das dívidas anteriores','Saldo da projeção do conjunto no mês em que esta dívida nasceu',z===0?'É a primeira dívida':`${M.C1.nome}, linha de ${comp(mesN(x.data))}, antes da entrada desta dívida${x.partesAnt.length>1?`: ${x.partesAnt.map(q=>`${q.nome}, ${rs(q.S)}`).join('; ')}`:''}`,rs(x.antR),z===0?'Nada há a somar.':x.antR<=.005?'As anteriores já estariam quitadas.':x.so?'Esse saldo não é usado na conta desta dívida, porque ela não termina nem recebendo sozinha todo o pagamento.':'As anteriores dividem o mesmo pagamento e por isso entram na conta.')}
  if(x.usaAnt)ad('Saldo considerado','S = SD + saldo das anteriores',`${rs(x.S)} + ${rs(x.antR)}`,rs(x.S0),'');
  if(p.partes.length>1)ad('Juros médios','im = soma de (S × i) / soma de S',`(${p.partes.map((q,k)=>`${rs(p.L[0].N[k])} × ${pc(q.i,2)}`).join(' + ')}) / ${rs(x.S0)}`,pc(x.im),'Cada dívida mantém os próprios juros na projeção. A média serve só para a conta do primeiro mês.');
  if(x.iMax>x.i)L.push({t:'Taxa aplicada',c:`A conta usa ${pc(x.iMax,2)} ao mês, a maior taxa que o contrato admite, conforme informado. Com ela, a dívida não termina.`});
  ad('Juros do primeiro mês','J = i × S',`${pc(x.im)} × ${rs(x.S0)}`,rs(x.J),'');
  if(E)ad('Juros e encargo','J + E',`${rs(x.J)} + ${rs(E)}`,rs(x.J+E),'');
  ad('Pagamento exigido no primeiro mês',x.fx?x.pmt?'P = i × SD / [1 - (1 + i)^(-n)] + E':'O = valor fixo informado':'O = maior valor entre m × base e Omin',x.pmt?`Parcela que quita em ${x.pmt} meses: i × SD / [1 - (1 + i)^(-${x.pmt})]${E?' + E':''}`:contaR(x.regra,x.F,x.S0),rs(x.O),x.fx?'O valor não muda com o tamanho da dívida.'+(x.notaO?' '+x.notaO:''):'O valor diminui junto com a dívida.');
  ad('Amortização do primeiro mês',E?'Am = O - E - J':'Am = O - J',`${rs(x.O)}${cE} - ${rs(x.J)}`,rs(x.A),x.A>.005?'O pagamento cobre os juros'+(E?' e o encargo':'')+', e a sobra diminui a dívida.':x.A>=-.005?'O pagamento cobre só os juros'+(E?' e o encargo':'')+'. Nada diminui a dívida.':'O pagamento não cobre os juros'+(E?' e o encargo':'')+'. O que falta entra na dívida e rende juros.');
  if(x.ic!=null)ad('Taxa crítica',x.fx?'i* = (O - E) / S':'i* é a taxa em que O = i* × S + E',x.fx?`(${rs(x.O)}${E?` - ${rs(E)}`:' - R$ 0,00'}) / ${rs(x.S0)}`:`Com ${pc(x.ic)}, juros${E?' e encargo':''} de ${rs(x.ic*x.S0+E)} e pagamento de ${rs(exige(x.regra,x.S0*(1+x.ic)+E,x.S0))}`,pc(x.ic),`A taxa da conta, de ${pc(x.im,p.partes.length>1?4:2)}, é ${Math.abs(x.im-x.ic)<1e-9?'igual a ela':x.im<x.ic?'menor que ela. O saldo diminui.':'maior que ela. O saldo não diminui.'}`);
  if(x.Se!=null)ad('Saldo de equilíbrio','S* = (O - E) / i',`(${rs(x.O)}${E?` - ${rs(E)}`:' - R$ 0,00'}) / ${pc(x.im)}`,rs(x.Se),`O saldo da conta, de ${rs(x.S0)}, é ${x.S0<x.Se-.005?'menor que ele.':x.S0>x.Se+.005?'maior que ele.':'igual a ele.'}`);
  if(x.nF){const b=x.O-E;ad('Prazo pela fórmula',x.im?'n = ln[(O - E) / (O - E - i × S)] / ln(1 + i)':'n = S / (O - E)',x.im?`ln[${f2(b)} / (${f2(b)} - ${f2(x.J)})] / ln(${f2(1+x.im,6)}) = ${f2(Math.log(b/(b-x.J))/Math.log(1+x.im),4)}`:`${rs(x.S0)} / ${rs(b)}`,nm(x.nF),'Arredondado para o número inteiro seguinte.')}
  else if(x.fech&&x.A<=1e-9)ad('Prova de que não há prazo','S(t) - S = [i × S - (O - E)] × [(1 + i)^t - 1] / i',`[${rs(x.J)} - ${rs(x.O-E)}] × [(1 + ${pc(x.im,2)})^t - 1] / ${pc(x.im,2)}`,'Maior ou igual a zero para todo t','A diferença entre o saldo de qualquer mês e o inicial nunca é negativa. A conclusão vale para qualquer número de meses, e não só para os da tabela.');
  ad('Projeção mês a mês','S(t) = S(t-1) + J(t) + E - O(t)',`${p.nome}, com ${p.L.length-1} meses calculados`,p.fim?`Quitação em ${nm(p.fim)}`:`Saldo de ${rs(p.L.at(-1).S)} no fim da tabela`,p.fim?`Última prestação: ${rs(x.ultima)}. Total pago: ${rs(x.tot)}.${x.nF?x.nF===p.fim?' O prazo é o mesmo da fórmula.':' A diferença para a fórmula vem da tolerância de meio centavo.':''}`:!x.fx&&resto(x.regra)?'Cada pagamento é só uma parte do que se deve, e por isso o saldo diminui sem chegar a zero.':x.A<=.005?'O saldo não chega a zero.':p.n>=600?'O saldo não chega a zero nos meses calculados.':'O saldo não chega a zero no período calculado.');
  return L;
}
// Tabela mensal para o PDF. Todos os meses, sem resumo
function tabela(p,M){
  const E=p.E,ent=p.ult>0,mix=p.partes.length>1,m=t=>p.m0!=null?comp(p.m0+t):String(t);
  const cab=[p.m0!=null?'Mês':'Mês nº','Saldo anterior','Juros',...(E?['Encargo']:[]),'Pagamento','Paga juros'+(E?' e encargo':''),'Paga saldo',...(ent?['Dívida nova']:[]),'Saldo final'];
  // Meses sem nenhuma dívida em aberto ocupam uma linha só
  const vaz=l=>l&&l.t>0&&!l.a&&!l.sN,nc=cab.length,Lx=[];for(let k=0;k<p.L.length;k++){const l=p.L[k];if(vaz(l)){let j=k;while(vaz(p.L[j+1]))j++;if(j-k>1){Lx.push({z:[`${m(l.t)} a ${m(p.L[j].t)}`,...Array(nc-2).fill('0,00'),'0,00']});if(ent)Lx.at(-1).z[nc-2]='';k=j;continue}}Lx.push(l)}
  const lin=Lx.filter(l=>l.z||l.t||l.S).map(l=>l.z?l.z:l.t===0?['Início','','',...(E?['']:[]),'','','',...(ent?[f2(l.sN)]:[]),f2(l.S)]:[m(l.t),f2(l.a),f2(l.sJ),...(E?[f2(l.sE)]:[]),f2(l.O),f2(l.sPj),f2(l.sPs),...(ent?[l.sN?f2(l.sN):'']:[]),f2(l.S)]);
  const B=[{h:`${p.nome}. ${p.titulo}`,nota:`${p.partes.length>1?'Juros próprios em cada dívida':`Juros de ${pc(p.partes[0].i)} ao mês`}. Pagamento: ${nomeR(p.regra)}.${E?` Encargo fixo de ${rs(E)}.`:''} ${p.fim?`Quitação em ${nm(p.fim)}${p.conj?' depois da última dívida':''}.`:'O saldo não chega a zero no período.'} Valores em reais.`,cab,lin,ws:cab.map((_,k)=>k?1.1:.8),num:1}];
  if(mix)B.push({h:`${p.nome}. Divisão por dívida`,nota:'Como o pagamento de cada mês foi dividido. Os juros de todas vêm antes; depois, o saldo da que tem os juros mais altos.',cab:['Mês','Dívida','Saldo anterior','Juros'+(E?' e encargo':''),'Paga juros','Paga saldo','Saldo final'],lin:p.L.flatMap(l=>p.partes.map((q,k)=>l.ini[k]||l.nova[k]?[m(l.t),`${q.nome.replace('Dívida ','')} (${pc(q.i,2)})`,f2(l.ini[k]),f2(l.J[k]+(l.ini[k]?l.e[k]:0)),f2(l.pj[k]),f2(l.ps[k]),f2(l.N[k])]:null).filter(Boolean)),ws:[.8,.9,1.2,1.1,1.1,1.1,1.2],num:1});
  return B;
}
// Arquivo parcial: Q={dv:[dívidas],formulas,passos,meses,contraste,normas}. Sem Q, o arquivo é completo. Os dados, a conferência e a numeração da memória completa são mantidos.
const PARTES=[['formulas','Fórmulas e símbolos'],['passos','Passo a passo de cada dívida'],['meses','Projeções com todos os meses'],['contraste','Simulações de contraste'],['normas','Critérios, normas e fontes']];
const usaP=(p,K,Q)=>!Q||Q.meses&&(!p.d1||Q.dv.includes(K.div.indexOf(p.d1))),usaD=(k,Q)=>!Q||Q.dv.includes(k),simsQ=(K,Q)=>!Q?K.sims:Q.contraste?(K.sims||[]).filter(z=>{const m=/^Dívida (\d+)\. /.exec(z.t);return!m||Q.dv.includes(m[1]-1)}):[];
const txParcial=(K,Q)=>{const j=v=>v.length?v.join('; '):'nada',dv=(f)=>K.div.length>1?K.div.filter((_,k)=>Q.dv.includes(k)===f).map(x=>x.nome):[],pt=f=>PARTES.filter(([k])=>!!Q[k]===f).map(x=>x[1]);return[`ESTE ARQUIVO É PARCIAL. Ele não é a memória inteira do cálculo e não deve ser lido como se fosse.`,`Contém: ${j(['Dados usados','Conferência da conta',...pt(true),...dv(true)])}.`,`Ficou de fora: ${j([...pt(false),...dv(false)])}.`,'As dívidas que ficaram de fora continuam contadas no saldo das que foram incluídas, quando dividem o mesmo pagamento. As remissões a uma parte que ficou de fora, como a P1, seguem a numeração do arquivo completo. A memória inteira é gerada na opção "Completo" do aplicativo.']};
function pdf(K,Q){
  const M=monta(K),B=[];if(Q)B.push({h:'Arquivo parcial',lista:txParcial(K,Q)});
  B.push({h:'1. Como ler esta memória',lista:[AVISO,...CONV]});
  B.push({h:'2. Dados usados',nota:'Valores informados por quem usou o aplicativo. A última coluna diz em que documento cada um deve ser conferido.',cab:['Dado','Valor usado','Origem e conferência'],lin:K.dados,ws:[1.5,1.5,2]});
  if(!Q||Q.formulas)B.push({h:'3. Símbolos',cab:['Símbolo','Significado'],lin:SIMB.map(z=>z[0]==='A'&&K.rotA?['A',mai(K.rotA)]:z),ws:[1,5]});
  if(!Q||Q.formulas)B.push({h:'4. Fórmulas',calc:formulas(M).map(([t,f,c])=>({t,f,c}))});
  if(M.C1&&(!Q||Q.passos)){B.push({h:'5. As dívidas e o saldo no nascimento de cada uma',nota:`Resumo da projeção do conjunto (${M.C1.nome}), ${!Q||Q.meses?'que está completa na seção 7':'que não foi incluída neste arquivo'}.`,cab:['Dívida','Data','Valor (SD)','Saldo das anteriores','Saldo somado','Juros do mês'],lin:M.G.filter(x=>usaD(K.div.indexOf(x),Q)).map(x=>{const L=x.antR+x.S;return[x.nome.replace('Dívida ',''),dia(x.data),f2(x.S),f2(x.antR),f2(L),f2(x.partesAnt.reduce((s,q)=>s+q.S*q.i,0)+x.S*x.i)]}),ws:[.7,1.1,1.1,1.4,1.2,1.1],num:1})}
  K.div.forEach((x,k)=>(!Q||Q.passos&&usaD(k,Q))&&B.push({h:`${M.C1?6:5}${K.div.length>1?`.${k+1}`:''}. ${x.nome}${x.data?`, de ${dia(x.data)}`:''}: passo a passo`,calc:passos(x,M).map((p,j)=>({...p,n:j+1})).concat(x.classe||[])}));
  let s=M.C1?7:6;
  if(M.P.length){M.P.filter(p=>usaP(p,K,Q)).forEach((p,k)=>B.push(...tabela(p,M).map((b,j)=>({...b,h:k||j?b.h:`${s}. Projeções mês a mês\n${b.h}`}))));s++}
  const sm0=simsQ(K,Q);if(K.sims?.length&&!sm0.length)s++;else if(K.sims?.length)B.push({h:`${s++}. Simulações de contraste`,nota:'Mostram o que mudaria a conta. Não alteram a classificação. J = i × S. Am = O - E - J.',cab:['Hipótese','S','i ao mês','J','O','Am','Resultado'],lin:sm0.map(z=>z.n?[z.t,f2(z.S),pc(z.i,3),f2(z.i*z.S),z.r.replace('R$','').trim(),'',`Parcela para ${z.n} meses`]:z.S==null?[z.t,'','','','','',z.r]:[z.t,f2(z.S),pc(z.i,3),f2(z.i*z.S),f2(z.O),f2(z.O-K.E-z.i*z.S),z.r]),ws:[2.3,1.1,.95,.95,.95,1,1.6],peq:1});
  for(const q of K.quadros||[])B.push({h:`${s++}. ${q.h}`,nota:q.nota,cab:q.cab,lin:q.lin,ws:q.ws,num:q.num});
  if(K.regraCl&&Q&&!Q.normas)s++;else if(K.regraCl)B.push({h:`${s++}. Regra usada para classificar`,lista:K.regraCl});
  if(K.normas?.length&&Q&&!Q.normas)s++;else if(K.normas?.length)B.push({h:`${s++}. Normas e dados públicos`,nota:'Confirme no ato oficial a redação vigente na data da dívida.',normas:K.normas});
  B.push({h:`${s}. Conferência da conta`,nota:`Os números da página do aplicativo foram comparados com os desta memória, calculada em separado. ${M.ok?'Não há diferença de centavo em nenhum item.':'Há diferença em pelo menos um item. Confira os marcados.'}`,cab:['Item','Aplicativo','Memória','Diferença'],lin:M.cf.map(c=>{const z=v=>v==null?'':c.un==='p'?pc(v):c.un==='n'?String(v):f2(v);return[c.t,z(c.b),z(c.a),(c.un==='p'?pc(c.d):c.un==='n'?String(c.d):f2(c.d))+(c.d<(c.un==='p'?1e-7:.005)?'':' (!)')]}),ws:[3.2,1,1,.9],peq:1});
  return{titulo:Q?'Memória de cálculo parcial':'Memória de cálculo',sub:'Auditoria e perícia. '+K.sub,quando:K.quando+'. Versão do aplicativo: '+versao(),url:K.url,arquivo:'memoria-de-calculo-'+(Q?'parcial-':'')+K.arquivo,exemplo:K.exemplo,caixas:K.caixas,blocos:B,pericia:1,M};
}
const versao=()=>document.querySelector('meta[name=versao]')?.content||'';

// Planilha .xlsx sem biblioteca: cada célula é {v valor, f fórmula, s estilo}
const X=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'');
const col=n=>{let s='';for(n++;n;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s};
// Estilos: [fonte, fundo, formato, quebra, borda]
const EST={n:[0,0,0],tit:[1,0,0],cab:[2,2,0,2],r:[0,0,4,0,1],p:[0,0,164,0,1],t:[0,0,0,1,1],int:[0,0,1,0,1],mes:[0,0,165,0,1],dt:[0,0,166,0,1],er:[3,3,4,0,1],ep:[3,3,164,0,1],ei:[3,3,1,0,1],ed:[3,3,166,0,1],neg:[4,0,0,1,1],R:[4,0,4,0,1],nota:[5,0,0,1],sec:[6,0,0],ok:[4,4,0,0,1],d9:[0,0,167,0,1],e3:[3,3,168,0,1],q:[0,0,0,1]};
const EK=Object.keys(EST);
class Folha{
  constructor(nome,larg){this.nome=nome;this.larg=larg;this.L=[];this.fix=0;this.mes=[]}
  poe(l,c,v,s='n',f){(this.L[l]??=[])[c]={v,s,f};return`'${this.nome}'!$${col(c)}$${l+1}`}
  linha(l,vs,s){vs.forEach((v,k)=>v!=null&&this.poe(l,k,v,s))}
  xml(){
    const cel=(x,l,c)=>{const r=col(c)+(l+1),s=EK.indexOf(x.s),n=typeof x.v==='number'&&isFinite(x.v),f=x.f?`<f>${X(x.f)}</f>`:'';if(n)return`<c r="${r}" s="${s}">${f}<v>${x.v}</v></c>`;if(x.f)return`<c r="${r}" s="${s}" t="str">${f}<v>${X(x.v??'')}</v></c>`;return x.v==null||x.v===''?`<c r="${r}" s="${s}"/>`:`<c r="${r}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${X(x.v)}</t></is></c>`};
    let h='<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>';
    h+=`<sheetViews><sheetView showGridLines="0" workbookViewId="0"${this.pri?' tabSelected="1"':''}>${this.fix?`<pane${this.fixC?` xSplit="${this.fixC}"`:''} ySplit="${this.fix}" topLeftCell="${col(this.fixC||0)}${this.fix+1}" activePane="${this.fixC?'bottomRight':'bottomLeft'}" state="frozen"/>`:''}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>`;
    h+=`<cols>${this.larg.map((w,k)=>`<col min="${k+1}" max="${k+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>`;
    this.L.forEach((r,l)=>{if(!r)return;const alt=this.alt?.[l];h+=`<row r="${l+1}"${alt?` ht="${alt}" customHeight="1"`:''}>`;r.forEach((x,c)=>{if(x)h+=cel(x,l,c)});h+='</row>'});
    h+='</sheetData>'+(this.mes.length?`<mergeCells count="${this.mes.length}">${this.mes.map(m=>`<mergeCell ref="${m}"/>`).join('')}</mergeCells>`:'')+'<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/>';
    return h+'</worksheet>';
  }
  // Texto em uma célula mesclada, com a altura calculada
  txt(l,t,s='q',c=this.larg.length-1){this.poe(l,0,t,s);if(c>0)this.mes.push(`A${l+1}:${col(c)}${l+1}`);const w=this.larg.slice(0,c+1).reduce((a,b)=>a+b,0);(this.alt??={})[l]=Math.max(16,Math.ceil(String(t).length/(w*1.02))*15.5)}
}
const EST_XML=()=>{const F=[[11,0,'1C2B36'],[18,1,'00505F'],[10,1,'FFFFFF'],[11,0,'0B4FA8'],[11,1,'1C2B36'],[10,0,'5A6870'],[13,1,'00505F']],B=['none','gray125','00505F','FFF6D6','D9F4EE'];
  return`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="5"><numFmt numFmtId="168" formatCode="0.000"/><numFmt numFmtId="164" formatCode="0.0000%"/><numFmt numFmtId="165" formatCode="mm/yyyy"/><numFmt numFmtId="166" formatCode="dd/mm/yyyy"/><numFmt numFmtId="167" formatCode="0.000000000"/></numFmts><fonts count="${F.length}">${F.map(([z,b,c])=>`<font>${b?'<b/>':''}<sz val="${z}"/><color rgb="FF${c}"/><name val="Calibri"/><family val="2"/></font>`).join('')}</fonts><fills count="${B.length}">${B.map((c,k)=>k<2?`<fill><patternFill patternType="${c}"/></fill>`:`<fill><patternFill patternType="solid"><fgColor rgb="FF${c}"/><bgColor indexed="64"/></patternFill></fill>`).join('')}</fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/><bottom style="hair"><color rgb="FFB9C7CC"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${EK.length}">${EK.map(k=>{const[f,b,n,q,o]=EST[k];return`<xf numFmtId="${n}" fontId="${f}" fillId="${b}" borderId="${o?1:0}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"${q?' applyAlignment="1"><alignment vertical="'+(q>1?'center" horizontal="center':'top')+'" wrapText="1"/></xf>':'/>'}`}).join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`};
let CRC=null;const crc=b=>{CRC??=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^n>>>1:n>>>1;return n>>>0});let c=~0;for(let k=0;k<b.length;k++)c=CRC[(c^b[k])&255]^c>>>8;return~c>>>0};
async function zip(A){
  const e=new TextEncoder,P=[],D=[];let o=0;const n2=(v,n)=>Array.from({length:n},(_,k)=>v>>>8*k&255);
  for(const[n,t]of A){const nb=e.encode(n),b=e.encode(t),c=crc(b);let z=b,m=0;try{z=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());m=8}catch{z=b;m=0}
    const h=[...n2(20,2),0,8,...n2(m,2),0,0,0x21,0x5c,...n2(c,4),...n2(z.length,4),...n2(b.length,4),...n2(nb.length,2),0,0];
    P.push(new Uint8Array([0x50,0x4b,3,4,...h]),nb,z);D.push(new Uint8Array([0x50,0x4b,1,2,20,0,...h,0,0,0,0,0,0,0,0,0,0,...n2(o,4)]),nb);o+=30+nb.length+z.length}
  const t=D.reduce((s,x)=>s+x.length,0),q=n2(A.length,2);return new Blob([...P,...D,new Uint8Array([0x50,0x4b,5,6,0,0,0,0,...q,...q,...n2(t,4),...n2(o,4),0,0])],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
const serial=(a,m,d)=>Math.round(Date.UTC(a,m-1,d)/864e5)+25569,sd=x=>serial(+x.slice(0,4),+x.slice(5,7),+x.slice(8,10)),sm=q=>serial(Math.floor(q/12),q%12+1,1);
async function xlsx(K,Q){
  const M=monta(K),sm0=simsQ(K,Q);let W=[];const F=(n,l)=>{const f=new Folha(n,l);W.push(f);return f},div=K.div,E0=K.E;
  const LM=F('Leia-me',[118]);LM.pri=1;
  // Dados
  const D=F('Dados',[42,18,16,16,16,18,16,18]);D.poe(0,0,'Dados usados','tit');D.txt(1,'Os campos com fundo claro e letra azul são os dados informados. Altere-os para testar outra premissa: todas as folhas recalculam.','nota');
  let l=3;D.linha(l++,['Dado geral','Valor','Símbolo'],'cab');const ref={};
  const par=(k,t,v,s,b)=>{if(v==null)return;D.poe(l,0,t,'t');ref[k]=D.poe(l,1,v,s);D.poe(l++,2,b,'t')};
  if(K.anual)par('ia','Juros ao ano, efetivos',K.anual,'ep','ia');if(K.nominal)par('ia','Juros ao ano, nominais',K.nominal,'ep','ia');
  par('E','Encargo fixo por mês',E0,'er','E');par('tol','Tolerância para dar a dívida por quitada, em reais',.005,'e3','');
  const R=[K.regra,...(K.extras||[]).map(x=>x.regra),...div.map(x=>x.regra)].filter(Boolean),fixos=[...new Set(R.filter(r=>r.t==='fixo'&&r.ref).map(r=>r.ref))],NR={O:'Pagamento obrigatório por mês',O2:'Outro pagamento, para comparar',fat:'Pagamento mínimo da fatura',Omin:'Menor pagamento admitido'};
  fixos.forEach(k=>par(k,NR[k],R.find(r=>r.ref===k).O,'er','O'));
  const pr=R.find(r=>r.t==='perc');if(pr){par('m','Percentual exigido',pr.m,'ep','m');par('piso','Valor mínimo do pagamento (zero, se não houver)',pr.piso||0,'er','Omin');par('marg','Limite do pagamento (zero, se não houver)',pr.marg||0,'er','')}
  const iM=div.find(x=>x.iMax>x.i)?.iMax;if(iM)par('imax','Maior juros admitidos ao mês',iM,'ep','i');
  l++;D.linha(l++,[K.rotD||'Dívida','Data',K.rotC||'Valor recebido (C)',K.rotAc||'Tarifa e impostos (A)','Somar A? (1 = sim)','Valor da dívida (SD)','Juros ao mês (i)','Parcela própria'],'cab');
  div.forEach(x=>{const r=l+1;D.poe(l,0,x.nome,'neg');D.poe(l,1,x.data?sd(x.data):'','ed');D.poe(l,2,x.C,'er');D.poe(l,3,x.enc||0,'er');D.poe(l,4,x.soma?1:0,'ei');x.rS=D.poe(l,5,x.S,'R',`C${r}+IF(E${r}=1,D${r},0)`);x.rI=K.nominal&&!x.pi?D.poe(l,6,x.i,'p',`${ref.ia}/12`):K.anual&&!x.pi?D.poe(l,6,x.i,'p',`(1+${ref.ia})^(1/12)-1`):D.poe(l,6,x.i,'ep');if(x.propria){D.poe(l,7,x.propria.P,'er');x.rP=`'Dados'!$H$${r}`}l++});
  l+=1;D.poe(l++,0,'Respostas e origem de cada dado','sec');D.linha(l++,['Dado','Valor usado','','','Origem e conferência','','',''],'cab');D.mes.push(`B${l}:D${l}`,`E${l}:H${l}`);
  K.dados.forEach(([a,b,c])=>{D.poe(l,0,a,'t');D.poe(l,1,b,'t');D.mes.push(`B${l+1}:D${l+1}`);D.poe(l,4,c||'','t');D.mes.push(`E${l+1}:H${l+1}`);(D.alt??={})[l]=Math.max(16,Math.ceil(Math.max(a.length/40,b.length/48,(c||'').length/66))*15.5);l++});
  // Passos: uma coluna por dívida. As referências para as projeções são preenchidas depois
  const S=F('Passo a passo',[46,48,...div.map(()=>20)]);S.poe(0,0,'Passo a passo de cada '+(K.rotD?K.rotD.toLowerCase():'dívida'),'tit');S.txt(1,'Cada linha é um passo. A segunda coluna traz a fórmula com os símbolos, e as demais, a mesma fórmula ligada às células.','nota');S.linha(3,['Grandeza','Fórmula',...div.map(x=>x.nome)],'cab');S.fix=4;S.fixC=1;
  // Projeções
  M.P.forEach(p=>{
    const np=p.partes.length,mix=np>1,b0=14,f=p.f=F(p.nome,[9,11,15,13,12,15,14,14,14,14,15,15,13,...(mix?p.partes.flatMap(()=>[3,14,13,12,13,13,13,14]):[])]);
    f.poe(0,0,`${p.nome}. ${p.titulo}`,'tit');f.txt(1,`S(t) = S(t-1) + J(t) + E - O(t). ${mix?'O pagamento cobre primeiro os juros de todas as dívidas e depois o saldo da que tem os juros mais altos. O detalhe de cada uma está nas colunas à direita, na ordem das taxas; se as taxas forem alteradas, essa ordem precisa ser refeita.':'Do pagamento, saem primeiro os juros e o encargo, e depois o saldo.'} As duas últimas colunas comparam com o aplicativo.`,'nota',12);
    f.poe(3,0,'Juros ao mês','neg');f.poe(4,0,'Encargo','neg');f.poe(5,0,p.regra.t==='fixo'?'Pagamento':'Percentual','neg');for(const k of[3,4,5])f.mes.push(`A${k+1}:B${k+1}`);
    const q0=p.partes[0],fi=(q)=>p.imx&&ref.imax?`MAX(${q.d.rI},${ref.imax})`:q.d.rI;
    if(!mix)f.poe(3,2,q0.i,'p',fi(q0));else f.poe(3,2,'Por dívida','t');
    f.poe(4,2,p.E,'r',p.d1?.propria?undefined:ref.E);
    const rr=p.regra;if(rr.t==='fixo')f.poe(5,2,rr.O,'r',p.d1?.propria?p.d1.rP:rr.ref?ref[rr.ref]:rr.n?`${q0.d.rI}*${q0.d.rS}/(1-(1+${q0.d.rI})^-${rr.n})+${ref.E}`:undefined);
    else{f.poe(5,2,rr.m,'p',ref.m);f.poe(6,0,'Mínimo','neg');f.poe(6,2,rr.piso||0,'r',ref.piso);f.poe(7,0,'Limite','neg');f.poe(7,2,rr.marg||0,'r',ref.marg)}
    f.poe(3,4,'Quitação, em meses','neg');f.mes.push('E4:F4');f.poe(4,4,'Total pago no período','neg');f.mes.push('E5:F5');f.poe(5,4,'Maior diferença','neg');f.mes.push('E6:F6');
    const cb=['Mês nº',p.m0!=null?'Mês':'','Saldo anterior','Juros','Encargo','Total do mês (F)','Pagamento (O)','Paga juros e encargo','Paga saldo','Dívida nova','Saldo final','Saldo no aplicativo','Diferença'],h=b0-2;
    f.linha(h,cb,'cab');f.fix=b0-1;
    const bc=k=>13+k*8+1; // primeira coluna do bloco da parte k
    if(mix)p.partes.forEach((q,k)=>{f.poe(h-2,bc(k),q.nome,'neg');f.poe(h-2,bc(k)+1,q.i,'p',fi(q));['Saldo anterior','Juros','Encargo','Paga juros','Paga saldo','Dívida nova','Saldo final'].forEach((t,j)=>f.poe(h,bc(k)+j,t,'cab'))});
    const N=p.L.length,u=b0-1+N; // última linha (base 1)
    p.L.forEach((x,t)=>{
      const l=b0-1+t,r=l+1,a=r-1,pri=!t;
      f.poe(l,0,t,'int');f.poe(l,1,p.m0!=null?sm(p.m0+t):'',p.m0!=null?'mes':'t');
      const sum=(j)=>p.partes.map((_,k)=>col(bc(k)+j)+r).join('+');
      f.poe(l,2,x.a,'r',mix?sum(0):pri?'0':`K${a}`);f.poe(l,3,x.sJ,'r',mix?sum(1):`C${r}*$C$4`);f.poe(l,4,x.sE,'r',`IF(C${r}>0,$C$5,0)`);f.poe(l,5,x.F,'r',`C${r}+D${r}+E${r}`);
      const base=rr.base==='ant'?`C${r}`:`F${r}`,ex=rr.t==='fixo'?'$C$6':`IF($C$8>0,MIN($C$8,MAX($C$6*${base},$C$7)),MAX($C$6*${base},$C$7))`,semF=resto(rr);
      f.poe(l,6,x.O,'r',`IF(C${r}<=0,0,${semF?`MIN(${ex},F${r})`:`IF(${ex}>=F${r}-${p.tol?ref.tol:'0'},F${r},${ex})`})`);
      f.poe(l,7,x.sPj,'r',mix?sum(3):`MIN(G${r},D${r}+E${r})`);f.poe(l,8,x.sPs,'r',mix?sum(4):`G${r}-H${r}`);
      const en=p.ent.map((e,k)=>({...e,k})).filter(e=>e.t===t),lk=e=>e.d?e.d.rS:'@'+p.nome+'.'+e.k;
      const poeN=(c,es,v,ff)=>{if(!es.length)return f.poe(l,c,v,'r',ff);const y=f.poe(l,c,v,'r',es.map(lk).join('+'));(p.ligar??=[]).push([l,c,es])};
      poeN(9,mix?[]:en,x.sN,mix?sum(5):undefined);
      f.poe(l,10,x.S,'R',mix?sum(6):`IF(G${r}>=F${r},0,F${r}-G${r})+J${r}`);
      if(p.app[t]!=null){f.poe(l,11,p.app[t],'r');f.poe(l,12,Math.abs(x.S-p.app[t]),'d9',`ABS(K${r}-L${r})`)}
      if(mix)p.partes.forEach((q,k)=>{const c=bc(k),z=j=>col(c+j)+r,antS=[...Array(k).keys()].map(y=>col(bc(y))+r).join('+'),pjA=[...Array(k).keys()].map(y=>col(bc(y)+3)+r).join('-'),psA=[...Array(k).keys()].map(y=>col(bc(y)+4)+r).join('-');
        f.poe(l,c,x.ini[k],'r',pri?'0':`${col(c+6)}${a}`);f.poe(l,c+1,x.J[k],'r',`${z(0)}*$${col(c+1)}$${h-1}`);f.poe(l,c+2,x.ini[k]?x.e[k]:0,'r',`IF(AND(${z(0)}>0${k?`,${antS}=0`:''}),$C$5,0)`);
        f.poe(l,c+3,x.pj[k],'r',`MAX(0,MIN(G${r}${k?'-'+pjA:''},${z(1)}+${z(2)}))`);f.poe(l,c+4,x.ps[k],'r',`MAX(0,MIN(G${r}-H${r}${k?'-'+psA:''},${z(0)}))`);
        poeN(c+5,en.filter(e=>e.p===k),x.nova[k],'0');const b=`${z(0)}+${z(1)}+${z(2)}-${z(3)}-${z(4)}`;f.poe(l,c+6,x.N[k],'r',`IF(OR(G${r}>=F${r},${b}<0.000000001),0,${b})+${z(5)}`)});
    });
    const p0=b0+p.ult+1;// primeira linha depois da última entrada
    p.rFim=f.poe(3,6,p.fim??'Não quita','neg',`IFERROR(MATCH(0,K${p0}:K${u},0),"Não quita")`);p.rTot=f.poe(4,6,p.L.reduce((s,x)=>s+x.O,0),'r',`SUM(G${b0}:G${u})`);p.rDif=f.poe(5,6,p.dif,'d9',`MAX(M${b0}:M${u})`);
    p.b0=b0;p.u=u;p.bc=bc;
  });
  // Saldo das anteriores no mês da dívida: célula da projeção do conjunto, sem as entradas dela e das seguintes no mesmo mês
  const antF=(x,q)=>{const c=M.C1,t=mesN(x.data)-M.m0,r=c.b0+t,g=M.G.indexOf(x);if(M.mista)return`'${c.nome}'!$${col(c.bc(q.k)+6)}$${r}`;const dep=M.G.filter((y,k)=>k>=g&&mesN(y.data)-M.m0===t).map(y=>'-'+y.rS).join('');return`'${c.nome}'!$K$${r}${dep}`};
  M.P.forEach(p=>(p.ligar||[]).forEach(([l,c,es])=>{p.f.L[l][c].f=es.map(e=>e.d?e.d.rS:e.ant==='soma'?antF(e.de,null):antF(e.de,e.ant)).join('+')}));
  // Linhas do passo a passo
  let s=4;const lin=(t,fo,fn,est='r')=>{S.poe(s,0,t,'neg');S.poe(s,1,fo,'t');div.forEach((x,k)=>{const y=fn(x,col(2+k),k);if(y==null||y===''){S.poe(s,2+k,'','t');return}S.poe(s,2+k,y[0],y[2]||est,y[1])});return s++ +1};
  const pp=x=>x.p?x:null;
  const rSD=lin('Valor da dívida','SD = C + A',x=>x.S==null?null:[x.S,x.rS]);
  const rAn=M.C1?lin('Saldo das anteriores','Projeção do conjunto, no mês em que a dívida nasceu',x=>x.propria||!x.p?null:M.G.indexOf(x)<1?[0,'0']:[x.antR,!M.mista?antF(x):x.partesAnt.map(q=>antF(x,q)).join('+')||'0']):null;
  const rS0=lin('Saldo considerado',M.C1?'S = SD + saldo das anteriores. Se a dívida não termina nem sozinha, S = SD':'S = SD',(x,c)=>pp(x)&&[x.S0,`${c}${rSD}${x.usaAnt?`+${c}${rAn}`:''}`]);
  const rJ=lin('Juros do primeiro mês','J = i × S',x=>pp(x)&&[x.J,`'${x.p.nome}'!$D$${x.p.b0+1}`]);
  const rI=lin('Taxa ao mês','i = J / S'+(M.mista?', a média das dívidas pelo saldo':''),(x,c)=>pp(x)&&[x.im,`${c}${rJ}/${c}${rS0}`],'p');
  const rE=lin('Encargo fixo','E',x=>pp(x)&&[x.E,x.propria?'0':ref.E]);
  const rO=lin('Pagamento exigido','O, antes de limitar ao que resta',x=>pp(x)&&[x.O,x.fx?`'${x.p.nome}'!$C$6`:`'${x.p.nome}'!$G$${x.p.b0+1}`]);
  const rA=lin('Amortização','Am = O - E - J',(x,c)=>pp(x)&&[x.A,`${c}${rO}-${c}${rE}-${c}${rJ}`]);
  const rIc=lin('Taxa crítica',div.some(x=>x.regra?.t==='perc')?'i* é a taxa em que O = i* × S + E':'i* = (O - E) / S',(x,c)=>{if(!pp(x)||x.ic==null)return null;const S0=c+rS0,E=c+rE;if(x.fx)return[x.ic,`(${c}${rO}-${E})/${S0}`];let v=x.regra.base==='ant'?`(${ref.m}*${S0}-${E})/${S0}`:`(${ref.m}*(${S0}+${E})-${E})/(${S0}*(1-${ref.m}))`;if(x.regra.piso)v=`MAX(${v},(${ref.piso}-${E})/${S0})`;if(x.regra.marg)v=`MIN(${v},(${ref.marg}-${E})/${S0})`;return[x.ic,v]},'p');
  const rSe=lin('Saldo de equilíbrio','S* = (O - E) / i',(x,c)=>pp(x)&&x.Se!=null?[x.Se,`(${c}${rO}-${c}${rE})/${c}${rI}`]:null);
  const rN=lin('Prazo pela fórmula','n = ln[(O - E) / (O - E - i × S)] / ln(1 + i), no inteiro seguinte',(x,c)=>pp(x)&&x.fech?[x.nF??'Não existe',`IF(${c}${rA}>0.000000001,ROUNDUP(ROUND(IF(${c}${rI}=0,${c}${rS0}/(${c}${rO}-${c}${rE}),LN((${c}${rO}-${c}${rE})/${c}${rA})/LN(1+${c}${rI})),8),0),"Não existe")`,'int']:null);
  lin('Quitação na projeção, em meses','Primeiro mês com saldo zero',x=>pp(x)&&[x.p.fim??'Não quita',x.p.rFim,'int']);
  lin('Total pago até a quitação','Soma dos pagamentos da projeção',x=>pp(x)&&x.p.fim?[x.tot,x.p.rTot]:null);
  lin('O primeiro mês diminui a dívida?','Am > 0',(x,c)=>pp(x)&&[x.A>0?'Sim':'Não',`IF(${c}${rA}>0,"Sim","Não")`,'neg']);
  if(div.some(x=>x.notaO))lin('Origem do pagamento','O que falta conferir nos documentos',x=>[x.notaO||'',null,'t']);
  lin('Projeção usada','Folha com todos os meses',x=>pp(x)&&[x.p.nome,null,'t']);
  lin(K.rotCl||'Classificação do aplicativo','Texto do resultado, com base também nas respostas sobre os documentos',x=>[x.res||'',null,'neg']);
  // Contraste
  if(sm0?.length){const T=F('Contraste',[60,16,14,14,14,14,14,16,30]);T.poe(0,0,'Simulações de contraste','tit');T.txt(1,'Mostram o que mudaria a conta. Não alteram a classificação. O prazo pela fórmula vale para pagamento fixo e juros iguais em todo o saldo.','nota');T.linha(3,['Hipótese','S','i ao mês','J = i × S','O','E','Am = O - E - J','Prazo pela fórmula','No aplicativo'],'cab');T.fix=4;let r=4;
    for(const z of sm0){const q=r+1;T.poe(r,0,z.t,'t');if(z.S!=null){T.poe(r,1,z.S,'er');T.poe(r,2,z.i,'ep');T.poe(r,3,z.S*z.i,'r',`B${q}*C${q}`);T.poe(r,5,E0,'r',ref.E);if(z.n){T.poe(r,4,z.i*z.S/(1-(1+z.i)**-z.n)+E0,'r',`C${q}*B${q}/(1-(1+C${q})^-${z.n})+F${q}`)}else T.poe(r,4,z.O,'er');T.poe(r,6,z.n?null:z.O-E0-z.S*z.i,'r',`E${q}-F${q}-D${q}`);if(z.n)T.L[r][6].v=T.L[r][4].v-E0-z.S*z.i;
      if(!z.mix&&!z.perc){const a=T.L[r][6].v,b=T.L[r][4].v-E0;T.poe(r,7,z.n||(a>1e-9?Math.ceil(+(z.i?Math.log(b/a)/Math.log(1+z.i):z.S/b).toFixed(8)):'Não existe'),'int',`IF(G${q}>0.000000001,ROUNDUP(ROUND(IF(C${q}=0,B${q}/(E${q}-F${q}),LN((E${q}-F${q})/G${q})/LN(1+C${q})),${z.n?6:8}),0),"Não existe")`)}else T.poe(r,7,'Só na projeção','t')}T.poe(r,8,z.r,'t');r++}}
  for(const q of K.quadros||[]){if(!q.xl)continue;const T=F(q.aba,q.xl.larg);T.poe(0,0,q.h,'tit');T.txt(1,q.nota||'','nota');T.linha(3,q.cabX||q.cab,'cab');q.xl.lin(ref,div).forEach((L,k)=>L.forEach((c,j)=>T.poe(4+k,j,c.v,c.s,c.f)))}
  // Conferência
  const Cf=F('Conferência',[78,18,18,16,10]);Cf.poe(0,0,'Conferência com o aplicativo','tit');Cf.txt(1,'A coluna Aplicativo traz os números que a página mostrou. A coluna Planilha é calculada aqui. Se um dado for alterado, a diferença deixa de ser zero, porque o aplicativo usou o dado original.','nota');Cf.linha(3,['Item','Aplicativo','Planilha','Diferença','Confere?'],'cab');Cf.fix=4;let r=4;
  const cl=(t,a,v,fo,e,tol)=>{const q=r+1;Cf.poe(r,0,t,'t');if(a!=null)Cf.poe(r,1,a,e);Cf.poe(r,2,v,e,fo);Cf.poe(r,3,a==null?v:Math.abs(a-v),'d9',a==null?`C${q}`:`ABS(B${q}-C${q})`);Cf.poe(r,4,(a==null?v:Math.abs(a-v))<tol?'Sim':'Não','ok',`IF(D${q}<${tol},"Sim","Não")`);r++};
  M.P.filter(p=>usaP(p,K,Q)).forEach(p=>{if(!p.semM)cl(`${p.nome}. ${p.titulo}: maior diferença entre os saldos mensais`,null,p.dif,p.rDif,'d9',.005);if(p.appN&&p.appN<=600){cl(`${p.nome}. Quitação, em meses`,p.appN,p.fim,p.rFim,'int',.5);if(p.appTot!=null)cl(`${p.nome}. Total pago`,p.appTot,p.L.reduce((a,x)=>a+x.O,0),p.rTot,'r',.005)}});
  div.forEach((x,k)=>{if(!x.p||!x.app||!usaD(k,Q))return;const c=q=>`'Passo a passo'!$${col(2+k)}$${q}`,g=(t,a,v,f,e,o)=>a!=null&&v!=null&&cl(`${x.nome}. ${t}`,a,v,f,e,o);g('Saldo considerado',x.app.S0,x.S0,c(rS0),'r',.005);g('Juros e encargo do primeiro mês',x.app.J,x.J+x.E,c(rJ)+'+'+c(rE),'r',.005);g('Pagamento do primeiro mês',x.app.O,x.O,c(rO),'r',.005);g('Taxa crítica',x.app.ic,x.ic,c(rIc),'p',1e-7);g('Saldo de equilíbrio',x.app.Se,x.Se,c(rSe),'r',.005)});
  Cf.poe(r+1,0,'Todos os itens conferem?','neg');Cf.poe(r+1,4,M.ok?'Sim':'Não','ok',`IF(COUNTIF(E5:E${r},"Não")=0,"Sim","Não")`);
  if(K.normas?.length&&(!Q||Q.normas)){const T=F('Normas e fontes',[48,92,60]);T.poe(0,0,'Normas e dados públicos','tit');T.txt(1,'Confirme no ato oficial a redação vigente na data da dívida.','nota');T.linha(3,['Fonte','Conteúdo','Endereço'],'cab');K.normas.forEach((n,k)=>{const v=n.v+(n.s?' '+n.s:'');T.poe(4+k,0,n.t,'t');T.poe(4+k,1,v,'t');T.poe(4+k,2,n.u||'','t');(T.alt??={})[4+k]=Math.max(16,Math.ceil(Math.max(n.t.length/46,v.length/92,(n.u||'').length/58))*15.5)})}
  if(Q){
    // Folhas e colunas não escolhidas saem. A célula que dependia delas fica com o valor, sem a fórmula
    div.forEach((_,k)=>{if(!usaD(k,Q)){S.L.forEach(r=>{if(r)delete r[2+k]});S.larg[2+k]=2}});
    const fora=new Set([...M.P.filter(p=>!usaP(p,K,Q)).map(p=>p.nome),...(Q.passos?[]:['Passo a passo'])]);W=W.filter(f=>!fora.has(f.nome));
    // Referência a uma dívida retirada: coluna da folha Passo a passo, dita com o nome da folha ou, na própria folha, sem ele
    const cols=div.map((_,k)=>k).filter(k=>!usaD(k,Q)).map(k=>{let n=2+k,q='';for(n++;n;n=Math.floor((n-1)/26))q=String.fromCharCode(65+(n-1)%26)+q;return q}),rx=cols.length&&new RegExp(`(?<![A-Z$'!])\\$?(${cols.join('|')})\\$?\\d`),rq=cols.length&&new RegExp(`'Passo a passo'!\\$?(${cols.join('|')})\\$?\\d`);
    for(const f of W)f.L.forEach(r=>r?.forEach(x=>{if(x?.f&&([...x.f.matchAll(/'([^']+)'!/g)].some(m=>fora.has(m[1]))||rq&&rq.test(x.f)||rx&&f===S&&rx.test(x.f.replace(/'[^']+'!\$?[A-Z]+\$?\d+(:\$?[A-Z]+\$?\d+)?/g,''))))x.f=undefined}));
  }
  // Capa
  l=0;LM.poe(l++,0,Q?'Planilha parcial para auditoria e perícia':'Planilha para auditoria e perícia','tit');LM.poe(l++,0,`${K.sub} Gerada em ${K.quando}. Versão do aplicativo: ${versao()}. ${K.url}`,'nota');l++;
  if(K.exemplo){LM.txt(l++,K.exemplo);l++}
  const bl=(t,L)=>{LM.poe(l++,0,t,'sec');L.forEach(x=>LM.txt(l++,x));l++};
  if(Q)bl('Arquivo parcial',[...txParcial(K,Q),'Nas células que dependiam de uma folha não incluída, há o valor calculado no lugar da fórmula. Elas não recalculam.']);
  bl('Resultado no aplicativo',K.caixas.map(c=>[c.t,c.s,c.x].filter(Boolean).join('. ').replace(/\.\./g,'.')));
  bl('Finalidade',[AVISO]);
  bl('Folhas',['Dados: tudo o que foi informado, com a origem. É a única folha a preencher.',...(!Q||Q.passos?['Passo a passo: as grandezas de cada '+(K.rotD?K.rotD.toLowerCase():'dívida')+', uma por linha.']:[]),...M.P.filter(p=>usaP(p,K,Q)).map(p=>`${p.nome}: ${p.titulo}, mês a mês. Pagamento: ${nomeR(p.regra)}.`),...(sm0?.length?['Contraste: o que mudaria com outros valores.']:[]),...(K.quadros||[]).filter(q=>q.xl).map(q=>`${q.aba}: ${q.h.toLowerCase()}.`),'Conferência: compara cada número da planilha com o do aplicativo.']);
  bl('Convenções da conta',CONV);
  if(!Q||Q.formulas)bl('Fórmulas',formulas(M).map(([t,f,c])=>`${t}: ${f}. ${c}`));
  if(!Q||Q.formulas)bl('Símbolos',SIMB.map(x=>`${x[0]}: ${x[1]}`));
  if(K.regraCl&&(!Q||Q.normas))bl('Regra usada para classificar',K.regraCl);
  const H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',O='http://schemas.openxmlformats.org/officeDocument/2006/relationships',PK='http://schemas.openxmlformats.org/package/2006/';
  const A=[['[Content_Types].xml',`${H}<Types xmlns="${PK}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${W.map((_,k)=>`<Override PartName="/xl/worksheets/sheet${k+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
   ['_rels/.rels',`${H}<Relationships xmlns="${PK}relationships"><Relationship Id="rId1" Type="${O}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
   ['xl/workbook.xml',`${H}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${O}"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${W.map((f,k)=>`<sheet name="${X(f.nome)}" sheetId="${k+1}" r:id="rId${k+1}"/>`).join('')}</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`],
   ['xl/_rels/workbook.xml.rels',`${H}<Relationships xmlns="${PK}relationships">${W.map((_,k)=>`<Relationship Id="rId${k+1}" Type="${O}/worksheet" Target="worksheets/sheet${k+1}.xml"/>`).join('')}<Relationship Id="rId${W.length+1}" Type="${O}/styles" Target="styles.xml"/></Relationships>`],
   ['xl/styles.xml',EST_XML()],...W.map((f,k)=>[`xl/worksheets/sheet${k+1}.xml`,f.xml()])];
  return{b:await zip(A),M};
}
self.Auditoria={
  monta,pdf,xlsx,PARTES,
  liga(e,dados,parte=()=>null){
    const st=e.querySelector('[role=status]'),av=m=>{st.textContent=m};
    e.addEventListener('pointerenter',()=>Relatorio.prepara(),{once:true});
    e.querySelector('[data-aud=pdf]').addEventListener('click',()=>{let r;try{r=pdf(dados(),parte())}catch(x){console.error(x);av('Não foi possível montar a memória. Atualize a página e tente de novo.');return}Relatorio.salva(r,m=>av(m.replace('PDF salvo.','Memória de cálculo salva.')))});
    e.querySelector('[data-aud=xlsx]').addEventListener('click',async()=>{av('Preparando a planilha.');try{const K=dados(),Q=parte(),{b}=await xlsx(K,Q);Relatorio.baixa(new File([b],Relatorio.nome('auditoria-'+(Q?'parcial-':'')+K.arquivo,'xlsx'),{type:b.type}));av('Planilha salva.')}catch(x){console.error(x);av('Não foi possível montar a planilha. Atualize a página e tente de novo.')}});
  },
  // Arquivos do bloco técnico, no fim do resultado
  html:'<div class="nav"><button type="button" data-aud="pdf">Memória de cálculo (PDF)</button><button type="button" data-aud="xlsx">Planilha com fórmulas (Excel)</button></div><p class="aud-n">A memória traz cada fórmula, os números substituídos e todos os meses. A planilha tem as mesmas contas em fórmulas ativas. Nenhum dos dois substitui a perícia.</p><p role="status"></p>'
};
})();
