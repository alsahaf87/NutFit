/* NutFit supplements live sync: renders supplements/study notes added to assets/supps.json after the last build */
(function(){
const EV={4:'دليل قوي',3:'دليل متوسط',2:'دليل محدود',1:'غير مثبت'};
const AD=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const U=u=>/^https:\/\//.test(u||'')?E(u):'#';
const li=a=>(a||[]).map(x=>'<li>'+E(x)+'</li>').join('');
function note(n){return '<li data-u="'+U(n.url)+'"><b>'+E(n.src)+':</b> '+E(n.text)+' <a href="'+U(n.url)+'" target="_blank" rel="noopener">المصدر</a></li>'}
function card(s,cat,notes){const ev=Math.max(1,Math.min(4,+s.ev||1));
 return '<details class="sup" id="s-'+E(s.id)+'" data-c="'+E(s.c)+'" data-s="'+E(s.n+' '+String(s.en||'').toLowerCase()+' '+(s.al||''))+'" data-added="'+E(s.added||'')+'"><summary>'+
 '<span class="simg tile c-'+E(s.c)+'"><b class="tic">'+E(s.ic||'💊')+'</b><i class="ten" dir="ltr">'+E(s.en)+'</i><span class="tshine"></span>'+(ev==1&&s.c=='wl'?'<em class="swarn">⚠️ خد بالك</em>':'')+'</span>'+
 '<span class="sev e'+ev+'">'+EV[ev]+'<i>'+[0,1,2,3].map(k=>k<ev?'●':'○').join('')+'</i></span>'+
 '<span class="stt"><b>'+E(s.n)+'</b><small dir="ltr">'+E(s.en)+'</small></span><span class="scat">'+E(cat||'')+'</span><span class="svd '+(ev>=3?'ok':'no')+'">'+(ev>=3?'✅ مثبت لـ: ':'⚠️ الخلاصة: ')+E(s.vd)+'</span><p>'+E(s.what)+'</p><span class="smore">التفاصيل ↓</span></summary>'+
 '<div class="sbody"><div class="sblk ok"><h4>✅ الاستخدام العلمي</h4><ul>'+li(s.use)+'</ul></div><div class="sblk dose"><h4>💊 الجرعة المعتادة للكبار</h4><p>'+E(s.dose)+'</p></div>'+
 '<div class="sblk side"><h4>⚠️ الآثار الجانبية</h4><ul>'+li(s.side)+'</ul></div><div class="sblk warn"><h4>🛑 احتياطات وتداخلات</h4><ul>'+li(s.caution)+'</ul></div>'+
 (notes&&notes.length?'<div class="sblk snews"><h4>📰 أحدث الدراسات</h4><ul>'+notes.map(note).join('')+'</ul></div>':'')+
 '<div class="sref"><h4>📚 المصادر</h4><ul>'+(s.refs||[]).map(r=>'<li><a href="'+U(r[1])+'" target="_blank" rel="noopener">'+E(r[0])+'</a></li>').join('')+'</ul></div>'+
 '<a class="btn sfull" href="supplement/'+E(s.id)+'">📄 صفحة '+E(s.n)+' الكاملة</a>'+'<a class="btn ghost sask" href="book.html" data-wa="أهلًا د. محمد، عايز أسأل عن مكمل '+E(s.n)+' وهل يناسبني.">اسأل د. محمد إذا كان مناسب ليك</a></div></details>'}
function badges(){const now=Date.now();document.querySelectorAll('.sup[data-added]').forEach(d=>{const a=Date.parse(d.dataset.added);if(a&&now-a<60*864e5&&!d.querySelector('.snew')){const t=d.querySelector('.stt b');if(t)t.insertAdjacentHTML('afterend','<em class="snew">🆕 جديد</em>')}})}
function apply(D){
 const g1=document.querySelector('.sgrp.g1 .supg'),g2=document.querySelector('.sgrp.g2 .supg');if(!g1||!g2)return;
 const cats=D.cats||{},chips=document.getElementById('sch');
 Object.keys(cats).forEach(k=>{if(chips&&!chips.querySelector('[data-c="'+k+'"]'))chips.insertAdjacentHTML('beforeend','<button type="button" data-c="'+E(k)+'" aria-pressed="false">'+E(cats[k])+'</button>')});
 const catName=k=>cats[k]||((chips&&chips.querySelector('[data-c="'+k+'"]'))||{}).textContent||'';
 const NB={};(D.notes||[]).forEach(n=>(NB[n.id]=NB[n.id]||[]).push(n));let added=0;
 (D.items||[]).forEach(s=>{if(!s||!s.id||!/^[a-z0-9-]+$/.test(s.id)||document.getElementById('s-'+s.id))return;(s.ev>=3?g1:g2).insertAdjacentHTML('beforeend',card(s,catName(s.c),NB[s.id]));added++});
 Object.keys(NB).forEach(id=>{const d=document.getElementById('s-'+id);if(!d)return;const fresh=NB[id].filter(n=>!d.querySelector('li[data-u="'+CSS.escape(n.url||'')+'"]'));if(!fresh.length)return;
  let box=d.querySelector('.snews ul');if(!box){d.querySelector('.sref').insertAdjacentHTML('beforebegin','<div class="sblk snews"><h4>📰 أحدث الدراسات</h4><ul></ul></div>');box=d.querySelector('.snews ul')}
  box.insertAdjacentHTML('afterbegin',fresh.map(note).join(''))});
 Object.entries(D.alias||{}).forEach(([id,w])=>{const d=document.getElementById('s-'+id);if(d&&!d.dataset.s.includes(w))d.dataset.s+=' '+w});
 const n=document.querySelectorAll('.sup').length;document.querySelectorAll('.scount').forEach(x=>x.textContent=AD(n));
 if(D.updated){const u=document.getElementById('supd');if(u){u.hidden=false;u.querySelector('b').textContent=AD(D.updated.split('-').reverse().join('/'))}}
 badges();if(window._sreidx)window._sreidx();
 if(added&&location.hash.startsWith('#s-')){const d=document.querySelector(location.hash);if(d){d.open=true;d.scrollIntoView({block:'start'})}}}
function openHash(){if(!location.hash.startsWith('#s-'))return;const d=document.getElementById(decodeURIComponent(location.hash.slice(1)));if(d&&d.classList.contains('sup')){const q=document.getElementById('sq');if(q&&q.value){q.value='';q.dispatchEvent(new Event('input'))}d.hidden=false;d.open=true;setTimeout(()=>d.scrollIntoView({block:'start'}),60)}}
addEventListener('hashchange',openHash);
badges();
fetch('assets/supps.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(D=>{if(D)apply(D)}).catch(()=>{});
})();
