/* NutFit shared UI: floating contact button + social links */
{
const NF=window.NF||{};
/* contact buttons open the details form first (/book); it then opens WhatsApp with one complete message.
   waDirect = straight to WhatsApp, only for account help (lost password). */
NF.waDirect=t=>NF.wa?`https://wa.me/${NF.wa}?text=${encodeURIComponent(t)}`:'';
NF.waLink=t=>NF.wa?'/book'+(t?'#m='+encodeURIComponent(t):''):'';
window.NF=NF;
const ic='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 0 1-11.8 7L4 20l1.1-4A8 8 0 1 1 20 12z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 1c-1-.5-2-1.5-2.5-2.5l1-1-1-2z"/></svg>';
if(!document.body.classList.contains('no-fab')&&!document.getElementById('bf')){
  const a=document.createElement('a');a.className='fab';
  a.href=NF.wa?NF.waLink():'book.html';
  a.innerHTML=ic+'<span>'+(NF.wa?'كلّمنا واتساب':'احجز استشارة')+'</span>';
  a.setAttribute('aria-label',NF.wa?'تواصل على واتساب':'احجز استشارة');
  document.body.appendChild(a);
}
if(NF.wa)document.querySelectorAll('a[data-wa][href^="book"],a[data-wa][href^="/book"]').forEach(a=>{const t=a.dataset.wa;a.href=/باسورد/.test(t)?NF.waDirect(t):NF.waLink(t);a.rel='noopener'});
/* trust strip at the top of the footer (true facts only, no payment logos until payments are live) */
{const ft=document.querySelector('footer');if(ft&&!ft.querySelector('.ftrust')){const T=[['gift','مجاني ١٠٠٪','من غير بطاقة دفع'],['lock','اتصال آمن','مشفّر HTTPS'],['shield-check','بإشراف صيدلي','BCPS · ماجستير تغذية'],['eye-off','بياناتك محفوظة','على جهازك بس'],['books','مصادر علمية','WHO · USDA · ISSN'],['refresh','تحديث علمي','مرتين كل أسبوع']];
const I={gift:'<path d="M3 8h18v4H3zM12 8v13M19 12v9H5v-9M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>','shield-check':'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>','eye-off':'<path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.4 5.2A9 9 0 0 1 12 5c5 0 8.5 4.5 9.5 7a13 13 0 0 1-2.6 3.6M6.4 6.4C4.4 7.8 3 10 2.5 12c1 2.5 4.5 7 9.5 7a9.4 9.4 0 0 0 4.3-1"/>',books:'<path d="M4 4h5v16H4zM9 4h5v16H9zM14.5 4.5l4.8-1.3 3.4 15.4-4.8 1.3z"/>',refresh:'<path d="M20 11a8 8 0 0 0-14.8-4M4 4v4h4M4 13a8 8 0 0 0 14.8 4M20 20v-4h-4"/>'};
const d=document.createElement('div');d.className='ftrust';d.innerHTML='<div class="ftw"><div class="ftg">'+T.map(([k,a,b])=>`<div class="fti"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[k]}</svg><div><b>${a}</b><small>${b}</small></div></div>`).join('')+'</div><p class="ftl">متاح بالعربي · <span lang="en" dir="ltr">English</span> · <span lang="ur">اردو</span> · <span lang="bn">বাংলা</span></p></div>';ft.insertBefore(d,ft.firstChild)}}

/* WhatsApp channel band at the top of every footer */
{const ft=document.querySelector('footer');if(ft&&NF.waChannel&&!ft.querySelector('.wach')){const d=document.createElement('a');d.className='wach';d.href=NF.waChannel;d.target='_blank';d.rel='noopener';d.innerHTML='<span class="wachi"><svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3zm0 16.4a7.4 7.4 0 0 1-3.8-1l-.3-.2-2.7.7.7-2.6-.2-.3A7.4 7.4 0 1 1 12 19.4z"/></svg></span><span class="wacht"><b>معلومة تغذية وتمرين كل يوم على واتساب</b><small>من د. محمد الصحاف · مجانًا</small></span><span class="wachb">تابع القناة</span>';ft.insertBefore(d,ft.firstChild)}}
const soc=document.getElementById('social');
if(soc){const I={
 facebook:'<path d="M13.5 21.9v-7.7h2.6l.4-3h-3V9.3c0-.9.3-1.5 1.6-1.5h1.6V5.1c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.9v3h2.6v7.7z"/>',
 instagram:'<path d="M12 7.3a4.7 4.7 0 1 0 0 9.4 4.7 4.7 0 0 0 0-9.4zm0 7.7a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm6-7.9a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0zM12 4.6c2.4 0 2.7 0 3.7.1 2.4.1 3.5 1.2 3.6 3.6.1.9.1 1.2.1 3.7s0 2.7-.1 3.7c-.1 2.4-1.2 3.5-3.6 3.6-.9.1-1.2.1-3.7.1s-2.7 0-3.7-.1C6 19.2 4.9 18.1 4.8 15.7c-.1-.9-.1-1.2-.1-3.7s0-2.7.1-3.7C4.9 5.9 6 4.8 8.3 4.7c1-.1 1.3-.1 3.7-.1zM12 3c-2.4 0-2.8 0-3.7.1C5 3.2 3.2 5 3.1 8.3 3 9.2 3 9.6 3 12s0 2.8.1 3.7c.1 3.3 1.9 5.1 5.2 5.2.9.1 1.3.1 3.7.1s2.8 0 3.7-.1c3.3-.1 5.1-1.9 5.2-5.2.1-.9.1-1.3.1-3.7s0-2.8-.1-3.7c-.1-3.3-1.9-5.1-5.2-5.2C14.8 3 14.4 3 12 3z"/>',
 tiktok:'<path d="M16.6 5.8A4.3 4.3 0 0 1 15.5 3h-3.1v12.4a2.6 2.6 0 1 1-1.8-2.5V9.7a5.7 5.7 0 1 0 4.9 5.7V9.1a7.3 7.3 0 0 0 4.3 1.4V7.4a4.3 4.3 0 0 1-3.2-1.6z"/>',
 youtube:'<path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4a2.5 2.5 0 0 0-1.8 1.8C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3z"/>',
 snapchat:'<path d="M12 2.6c2.6 0 4.7 2 4.8 4.7v2.3c.4.2.9.1 1.4-.1.4-.2.9.1.9.5 0 .4-.3.6-.7.8-.6.2-1.4.4-1.6.9-.1.3 0 .6.2 1 .8 1.6 2.1 2.9 3.8 3.3.3.1.4.4.2.7-.4.6-1.6.9-2.5 1-.2.3-.2.9-.5 1.1-.4.2-1.2-.1-2 0-1.2.1-2 1.6-4 1.6s-2.8-1.5-4-1.6c-.8-.1-1.6.2-2 0-.3-.2-.3-.8-.5-1.1-.9-.1-2.1-.4-2.5-1-.2-.3-.1-.6.2-.7 1.7-.4 3-1.7 3.8-3.3.2-.4.3-.7.2-1-.2-.5-1-.7-1.6-.9-.4-.2-.7-.4-.7-.8 0-.4.5-.7.9-.5.5.2 1 .3 1.4.1V7.3C7.3 4.6 9.4 2.6 12 2.6z"/>',
 wa:'<path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3zm0 16.4a7.4 7.4 0 0 1-3.8-1l-.3-.2-2.7.7.7-2.6-.2-.3A7.4 7.4 0 1 1 12 19.4zm4.1-5.5c-.2-.1-1.3-.7-1.5-.7-.2-.1-.4-.1-.5.1l-.7.9c-.1.2-.3.2-.5.1a6 6 0 0 1-3-2.6c-.2-.4.2-.4.7-1.3.1-.1 0-.3 0-.4l-.7-1.6c-.2-.4-.4-.4-.5-.4h-.4a.8.8 0 0 0-.6.3 2.5 2.5 0 0 0-.8 1.9 4.4 4.4 0 0 0 .9 2.3 10 10 0 0 0 3.9 3.4c1.4.6 2 .7 2.7.6.4-.1 1.3-.5 1.5-1.1.2-.5.2-1 .1-1.1l-.4-.3z"/>'};
 const L=[['facebook','Facebook'],['instagram','Instagram'],['youtube','YouTube'],['tiktok','TikTok'],['snapchat','Snapchat']].filter(([k])=>NF[k]);
 if(NF.wa)L.push(['wa','WhatsApp']);
 if(L.length){soc.classList.add('fsoc');{const fc=soc.parentNode.firstElementChild;if(fc&&fc!==soc)fc.appendChild(soc)}soc.innerHTML='<h4>تابعنا</h4><p class="fsocp">نصايح يومية وريلز عن الأكل والتمرين</p><div class="fsocr">'+L.map(([k,n])=>`<a class="fs-${k}" href="${k==='wa'?NF.waLink():NF[k]}" target="_blank" rel="noopener me" aria-label="${n}" title="${n}"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="currentColor">${I[k]}</svg></a>`).join('')+'</div>'+(NF.waChannel?`<a class="fwach" href="${NF.waChannel}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">${I.wa}</svg><span>تابع قناتنا على واتساب</span></a>`:'')}else soc.remove()}
}

/* ---- discount code block ---- */
(function(){const p=document.querySelectorAll('.promo');if(!p.length)return;const P=(window.NF&&NF.promo)||{};
if(P.active===false){p.forEach(x=>x.remove());return}
const A=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
p.forEach(sec=>{const l=sec.querySelector('#pleft');if(l&&typeof P.left==='number'){l.hidden=false;l.innerHTML=P.left>0?`<i></i> فاضل <b>${A(P.left)}</b> مكان بس`:'خلص العرض — تابعنا للعروض الجاية';l.style.setProperty('--w',Math.max(4,Math.min(100,P.left))+'%')}
const b=sec.querySelector('.pcode'),t=sec.querySelector('.ptoast');if(!b)return;
b.addEventListener('click',async()=>{const code=P.code||'NUTFIT15';try{await navigator.clipboard.writeText(code)}catch(e){const r=document.createRange();r.selectNodeContents(b.querySelector('b'));const s=getSelection();s.removeAllRanges();s.addRange(r);try{document.execCommand('copy')}catch(_){}}
b.classList.add('done');b.querySelector('.pcopy').textContent='✓ اتنسخ';if(t){t.textContent=(location.pathname.includes('pricing')?'اتنسخ الكود '+code+' — اختار باقتك واحجز 🎉':'اتنسخ الكود '+code+' 🎉 — بنوديك على الباقات…');t.classList.add('on');setTimeout(()=>t.classList.remove('on'),2600)}
for(let i=0;i<18;i++){const c=document.createElement('i');c.className='pconf';c.style.setProperty('--x',(Math.random()*240-120)+'px');c.style.setProperty('--y',(-60-Math.random()*120)+'px');c.style.setProperty('--r',(Math.random()*540)+'deg');c.style.background=['#259D4E','#ffd23f','#ff5a1f','#fff'][i%4];b.appendChild(c);setTimeout(()=>c.remove(),1000)}
if(!location.pathname.includes('pricing'))setTimeout(()=>{location.href='pricing.html#plans'},1100);
setTimeout(()=>{b.classList.remove('done');b.querySelector('.pcopy').textContent='انسخ الكود'},3000)})})})();

/* reveal tips on scroll */
(function(){const t=document.querySelectorAll('.tip');if(!t.length)return;if(!('IntersectionObserver' in window)){t.forEach(x=>x.classList.add('in'));return}
const io=new IntersectionObserver(es=>es.forEach((e,i)=>{if(e.isIntersecting){setTimeout(()=>e.target.classList.add('in'),(i%4)*90);io.unobserve(e.target)}}),{threshold:.15});t.forEach(x=>io.observe(x))})();
