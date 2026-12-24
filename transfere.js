// Leva as respostas para outro navegador do mesmo aparelho. Elas vão depois do "#" do endereço, parte que o navegador não envia ao servidor, e são apagadas do endereço ao abrir.
self.Transfere=(()=>{
  const campos=()=>[...document.querySelectorAll('input[id],select[id]')].filter(e=>!e.closest('.dvl')),ligado=e=>e.type==='radio'||e.type==='checkbox',$=i=>document.getElementById(i);
  const pega=()=>{const c={};for(const e of campos())if(ligado(e)?e.checked:e.value!=='')c[e.id]=ligado(e)?1:e.value;
    const d=typeof Varias==='undefined'?[]:Varias.crus();
    return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify({c,d})))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
  const recebe=so=>{
    if(!so&&!location.hash.startsWith('#r='))return;const h=so||location.hash.slice(3);if(!so)history.replaceState(null,'',location.pathname);
    try{
      const{c,d}=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(h.replace(/-/g,'+').replace(/_/g,'/')),x=>x.charCodeAt(0))));
      if(d?.length&&typeof Varias!=='undefined')Varias.poe(d.slice(0,60));
      const L=campos();for(const e of L)if(ligado(e))e.checked=!!c[e.id];else if(e.id in c)e.value=String(c[e.id]).slice(0,200);else if(e.tagName==='INPUT')e.value='';
      if($('quiz'))vai('res');else for(const e of L)if(ligado(e)?e.checked:e.id in c){e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}
      if(so)return;
      const b=document.querySelector('[data-pdf=envia]'),p=document.createElement('p');p.className='trf';p.setAttribute('role','status');p.textContent='Seus dados vieram do outro navegador. Toque em "'+b.textContent.trim()+'" para escolher o contato.';b.parentNode.before(p);
      Relatorio.prepara(relatorio);p.scrollIntoView({block:'center'});
    }catch{}
  };
  // Do resultado para a calculadora ou a taxa crítica, na mesma aba. Os dados passam pelo nome da janela, que é apagado ao abrir a página, e nada é gravado.
  const leva=(url,campos,od)=>{window.name='ta:'+JSON.stringify({campos,od,volta:pega()});location.href=url};
  const chega=()=>{
    if(!window.name.startsWith('ta:'))return;const n=window.name.slice(3);window.name='';
    try{
      const{campos:f,od,volta}=JSON.parse(n);
      if($('quiz')){if(volta)recebe(volta);return}
      if(!f)return;
      if(typeof Varias!=='undefined')Varias.poe(od||[]);
      for(const[k,v]of Object.entries(f)){const e=$(k)||document.querySelector(`[name=q][value="${k}"]`);if(!e)continue;if(e.type==='radio')e.checked=true;else e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}
      const p=document.createElement('p');p.className='trf';p.setAttribute('role','status');p.textContent='Os dados vieram do teste. Você pode alterá-los aqui sem mudar o resultado de lá. ';
      const b=document.createElement('button');b.type='button';b.textContent='Voltar ao resultado do teste';b.addEventListener('click',()=>{window.name='ta:'+JSON.stringify({volta});location.href='./'});p.append(b);$('fm').prepend(p);if($('av'))$('av').textContent='';
      document.querySelectorAll('details').forEach(d=>{if([...d.querySelectorAll('input')].some(i=>i.type!=='checkbox'&&i.value))d.open=true});scrollTo(0,0);
    }catch{}
  };
  return{pega,recebe,leva,chega};
})();
Transfere.recebe();
Transfere.chega();
