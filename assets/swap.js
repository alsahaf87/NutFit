/* NutFit — «بدّل دي بدي»: filter, search, add the alternative to the diary, share */
(function(){
const $=i=>document.getElementById(i),C=[...document.querySelectorAll('.swc')];let cat='';
const N=s=>String(s||'').toLowerCase().replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/دجاج/g,'فراخ').trim();
C.forEach(c=>c._t=N(c.querySelector('.swf b').textContent+' '+c.querySelector('.swt b').textContent));
function go(){const q=N($('swQ').value).split(/\s+/).filter(Boolean);let n=0;C.forEach(c=>{const tx=c._t+' '+N(c.querySelector('.swf b').textContent+' '+c.querySelector('.swt b').textContent);const ok=(!cat||c.dataset.c===cat)&&q.every(w=>tx.includes(w));c.hidden=!ok;n+=ok});$('swN').hidden=n>0}
$('swQ').addEventListener('input',go);
$('swC').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;cat=b.dataset.c;$('swC').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));go()});
function toast(t){const el=$('dyToast');el.textContent=t;el.hidden=false;clearTimeout(el._t);el._t=setTimeout(()=>el.hidden=true,2200)}
$('swL').addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.add){const x=JSON.parse(b.dataset.add),h=new Date().getHours();NFD.addFood(h<11?'b':h<17?'l':'d',Object.assign({g:0,src:'swap'},x));toast('✅ اتضاف ليومياتك');return}
  if(b.dataset.sh){const c=b.closest('.swc'),l=document.documentElement.lang,u=location.origin+'/swap'+(l&&l!=='ar'?'?lang='+l:'')+'#s-'+b.dataset.sh,tr=s=>window.NFI18N?NFI18N.tr(s)||s:s;
    const t=tr('بدّل الأكلة دي بالبديل ده 👇')+'\n❌ '+c.querySelector('.swf b').textContent+'\n✅ '+c.querySelector('.swt b').textContent+'\n'+[...c.querySelectorAll('.swg span')].map(x=>x.textContent).join(' · ');
    try{window.NFT&&NFT('share')}catch(x){}
    if(navigator.share){try{await navigator.share({text:t+'\n'+u});return}catch(x){if(x&&x.name==='AbortError')return}}
    try{await navigator.clipboard.writeText(t+'\n'+u);toast('✅ اللينك اتنسخ')}catch(x){}}});
})();
