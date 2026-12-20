/* NutFit home: «شكّل جسمك» teaser — pick sex + current body → continues on body.html */
(function(){
const box=document.getElementById('bdhc');if(!box||!window.NFBODY)return;
const L=['نحيف جدًا','رشيق','طبيعي','زيادة بسيطة','زيادة واضحة','سمنة'];let sex='m';
try{const s=JSON.parse(localStorage.getItem('nf_body')||'{}');if(s.sex==='f'||s.sex==='m')sex=s.sex}catch(e){}
function r(){box.innerHTML=L.map((t,i)=>`<a class="bdc" href="body.html?sex=${sex}&cur=${i}">${NFBODY.fig(sex,i,{size:140})}<b>${t}</b></a>`).join('');
 document.querySelectorAll('[data-hsex]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.hsex===sex))}
document.querySelectorAll('[data-hsex]').forEach(b=>b.addEventListener('click',()=>{sex=b.dataset.hsex;r()}));r();
})();
