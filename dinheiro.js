// Campos em reais: ponto e vírgula entram sozinhos, e os dois últimos algarismos são os centavos.
(()=>{
const ID=/^(C|enc|E|O|O2|Omin|Omax|fat|minp|piso|marg|renda|ac|ant|p|R|A|Mg|dv-[cep]\d+)$/,meu=e=>e instanceof HTMLInputElement&&ID.test(e.id);
const poe=c=>(c/100).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
// Texto colado pode vir com ou sem centavos: 2000, 2.000, 2.000,00 ou 2000.5
const colado=s=>{s=s.replace(/[^\d.,]/g,'');const m=/[.,](\d{1,2})$/.exec(s),n=m?+s.slice(0,m.index).replace(/\D/g,'')+m[1].padEnd(2,'0')/100:+s.replace(/\D/g,'');return Math.round(n*100)};
addEventListener('input',e=>{
  const c=e.target;if(!meu(c)||!e.isTrusted)return;
  const cola=/Paste|Drop|Replacement/.test(e.inputType||'')||!e.inputType,dg=c.value.replace(/\D/g,'').slice(0,12);
  c.value=!dg||(+dg===0&&/^delete/.test(e.inputType||''))?'':poe(cola?colado(c.value):+dg);
  if(document.activeElement===c)c.setSelectionRange(c.value.length,c.value.length);
},true);
addEventListener('focusin',e=>{
  const c=e.target;if(!meu(c))return;c.inputMode='numeric';
  const p=c.closest('.in')||c.closest('.dvg');if(p&&!p.parentNode.querySelector(':scope>.cts')){const h=document.createElement('p');h.className='h cts';h.textContent='Digite também os centavos. Para 2.000,00, digite 200000.';p.after(h)}
});
})();
