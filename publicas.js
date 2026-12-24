// Consultas automáticas a fontes oficiais que aceitam pedido direto do navegador. Só saem do aparelho códigos, datas e palavras fixas, nunca o que a pessoa digitou.
self.Publicas=(()=>{
const M=new Map,TX=['jan.','fev.','mar.','abr.','maio','jun.','jul.','ago.','set.','out.','nov.','dez.'];
const pega=(u,tipo='json')=>{if(!M.has(u))M.set(u,fetch(u,{signal:AbortSignal.timeout(15000),credentials:'omit',referrerPolicy:'no-referrer'}).then(r=>{if(!r.ok)throw r.status;return r[tipo]()}).catch(e=>{M.delete(u);throw e}));return M.get(u)};
const br=d=>d.split('-').reverse().join('/'),iso=d=>{const[a,b,c]=d.split('/');return`${c}-${b}-${a}`};
const hoje=()=>{const d=new Date;return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
return{
  hoje,br,
  // Última taxa média mensal publicada pelo Banco Central
  async media(serie){const[x]=(await pega(`https://api.bcb.gov.br/dados/serie/bcdata.sgs.${serie}/dados/ultimos/1?formato=json`)).slice(-1),[,m,a]=x.data.split('/');return{v:+x.valor,mes:`${TX[m-1]} ${a}`}},
  // Menor e maior taxa entre os bancos, no período mais recente
  async bancos(mod){const L=(await pega(`https://olinda.bcb.gov.br/olinda/servico/taxaJuros/versao/v2/odata/ConsultaUnificada?$filter=codigoModalidade%20eq%20'${mod}'&$orderby=InicioPeriodo%20desc&$top=120&$format=json`)).value,N=L.filter(x=>x.InicioPeriodo===L[0].InicioPeriodo&&x.TaxaJurosAoMes>0),t=N.map(x=>x.TaxaJurosAoMes);if(!t.length)throw 0;return{min:Math.min(...t),max:Math.max(...t),n:t.length,de:br(L[0].InicioPeriodo),ate:br(L[0].FimPeriodo)}},
  // Atos do Diário Oficial da União sobre empréstimo ou cartão consignado, entre duas datas
  async diario(ini,fim,orgao=''){
    const z=d=>d.split('-').reverse().join('-'),x=await pega(`https://www.in.gov.br/consulta/-/buscar/dou?q=${encodeURIComponent('empréstimo consignado cartão juros benefício')}&s=do1&exactDate=personalizado&publishFrom=${z(ini)}&publishTo=${z(fim)}&sortType=1&delta=20${orgao?'&orgPrin='+encodeURIComponent(orgao):''}`,'text');
    const m=/_BuscaDouPortlet_params"[^>]*>([\s\S]*?)<\/script>/.exec(x);if(!m)throw 0;
    const S=new Set;return JSON.parse(m[1]).jsonArray.map(a=>({data:iso(a.pubDate),t:String(a.title).replace(/\s+/g,' ').trim(),c:String(a.content).replace(/<[^>]+>/g,''),u:'https://www.in.gov.br/web/dou/-/'+encodeURIComponent(a.urlTitle)})).filter(a=>/^(resolu|instru|portaria|lei|medida|decreto)/i.test(a.t)&&/empr[eé]stimos?\s*(pessoa[li]s?\s*)?consignad|cart[aã]o de cr[eé]dito consignad|cart[aã]o consignad|consigna[cç][oõ]es (facultativas|em folha)|consignad\w* em (folha|benef)/i.test(a.t+' '+a.c)&&!S.has(a.t)&&S.add(a.t)).sort((a,b)=>a.data<b.data?1:-1)},
  // Medidas provisórias sobre consignado apresentadas à Câmara a partir de uma data
  async medidas(ini){return(await pega(`https://dadosabertos.camara.leg.br/api/v2/proposicoes?siglaTipo=MPV&keywords=consignado&dataApresentacaoInicio=${ini}&itens=20&ordem=DESC&ordenarPor=id`)).dados.map(d=>({t:`MP nº ${d.numero.toLocaleString('pt-BR')}/${d.ano}`,c:d.ementa,u:`https://www.camara.leg.br/propostas-legislativas/${d.id}`}))},
  // Normas que alteraram uma lei depois de uma data, no Senado
  async lei(id,ini){const D=[].concat((await pega(`https://legis.senado.leg.br/dadosabertos/legislacao/${id}.json`)).DetalheDocumento.documentos.documento)[0],m={};[].concat(D.vides?.vide||[]).forEach(z=>{if(/^\d\d\/\d\d\/\d{4}$/.test(z.datapub||'')&&/altera/i.test(z.comentario||'')&&/^(Lei|Medida)/.test(z.nomeNormaPosterior||''))m[z.nomeNormaPosterior]=iso(z.datapub)});return Object.entries(m).filter(x=>x[1]>ini).map(([t,data])=>({t,data}))}
};
})();
