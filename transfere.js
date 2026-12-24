// Leva as respostas para outro navegador do mesmo aparelho. Elas vão depois do "#" do endereço, parte que o navegador não envia ao servidor, e são apagadas do endereço ao abrir.
self.Transfere=(()=>{
  const campos=()=>[...document.querySelectorAll('input[id],select[id]')].filter(e=>!e.closest('.dvl')),ligado=e=>e.type==='radio'||e.type==='checkbox',$=i=>document.getElementById(i);
  const pega=()=>{const c={};for(const e of campos())if(ligado(e)?e.checked:e.value!=='')c[e.id]=ligado(e)?1:e.value;
    const d=[...document.querySelectorAll('.dvl')].map(l=>[...l.querySelectorAll('input,select')].map(e=>e.value));
    return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify({c,d})))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
  const recebe=()=>{
    if(!location.hash.startsWith('#r='))return;const h=location.hash.slice(3);history.replaceState(null,'',location.pathname);
    try{
      const{c,d}=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(h.replace(/-/g,'+').replace(/_/g,'/')),x=>x.charCodeAt(0))));
      if(d?.length&&typeof Varias!=='undefined')Varias.poe(d.map(([data,C,enc,origem])=>({data,C,enc,origem})));
      const L=campos();for(const e of L)if(ligado(e))e.checked=!!c[e.id];else if(e.id in c)e.value=String(c[e.id]).slice(0,200);else if(e.tagName==='INPUT')e.value='';
      if($('quiz'))vai('res');else for(const e of L)if(ligado(e)?e.checked:e.id in c){e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}
      const b=document.querySelector('[data-pdf=envia]'),p=document.createElement('p');p.className='trf';p.setAttribute('role','status');p.textContent='Seus dados vieram do outro navegador. Toque em "'+b.textContent.trim()+'" para escolher o contato.';b.parentNode.before(p);
      Relatorio.prepara(relatorio);p.scrollIntoView({block:'center'});
    }catch{}
  };
  return{pega,recebe};
})();
Transfere.recebe();
