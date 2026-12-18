/* NutFit supplements live sync (guide v2): adds supplements added to assets/supps.json after the last build,
   extra search aliases, the "updated" date and "new" badges. Study notes live on each supplement's own page. */
(function(){
const EV={4:'دليل قوي',3:'دليل متوسط',2:'دليل محدود',1:'غير مثبت'};
const AD=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dots=e=>[0,1,2,3].map(k=>k<e?'●':'○').join('');
function card(s,cat){const ev=Math.max(1,Math.min(4,+s.ev||1));
 return '<a class="gcard sup" id="s-'+E(s.id)+'" href="supplement/'+E(s.id)+'" data-c="'+E(s.c)+'" data-ev="'+ev+'" data-n="'+E(s.n)+'" data-s="'+E(s.n+' '+String(s.en||'').toLowerCase()+' '+(s.al||''))+'" data-added="'+E(s.added||'')+'">'+
 '<span class="gimg"><span class="gti c-'+E(s.c)+'"><b>'+E(s.ic||'💊')+'</b><i dir="ltr">'+E(s.en)+'</i></span><span class="sev e'+ev+'">'+EV[ev]+'<i>'+dots(ev)+'</i></span></span>'+
 '<span class="gtx"><span class="gcat">'+E(cat||'')+'</span><b class="gn">'+E(s.n)+'</b><small class="gen" dir="ltr">'+E(s.en)+'</small>'+
 '<span class="gvd '+(ev>=3?'ok':'no')+'">'+(ev>=3?'✅ مثبت لـ: ':'⚠️ الخلاصة: ')+E(s.vd)+'</span><span class="gmore">اقرأ الملخص العلمي ←</span></span></a>'}
function badges(){const now=Date.now();document.querySelectorAll('.gcard[data-added]').forEach(d=>{const a=Date.parse(d.dataset.added);if(a&&now-a<60*864e5&&!d.querySelector('.snew')){const t=d.querySelector('.gn');if(t)t.insertAdjacentHTML('afterend','<em class="snew">🆕 جديد</em>')}})}
function apply(D){
 const g=document.getElementById('sgrid');if(!g)return;
 const cats=D.cats||{},chips=document.getElementById('sch');
 Object.keys(cats).forEach(k=>{if(chips&&!chips.querySelector('[data-c="'+k+'"]'))chips.insertAdjacentHTML('beforeend','<button type="button" data-c="'+E(k)+'" aria-pressed="false">'+E(cats[k])+'</button>')});
 const catName=k=>cats[k]||((chips&&chips.querySelector('[data-c="'+k+'"]'))||{}).textContent||'';
 const rec=document.getElementById('grecs');
 (D.items||[]).forEach(s=>{if(!s||!s.id||!/^[a-z0-9-]+$/.test(s.id)||document.getElementById('s-'+s.id))return;g.insertAdjacentHTML('beforeend',card(s,catName(s.c)));
  if(rec&&s.added){const d=s.added;rec.insertAdjacentHTML('afterbegin','<a class="grec" href="supplement/'+E(s.id)+'"><span class="gti c-'+E(s.c)+'"><b>'+E(s.ic||'💊')+'</b></span><span><em>🆕 '+AD(+d.slice(8,10))+'/'+AD(+d.slice(5,7))+'</em><b>'+E(s.n)+'</b><small class="sev e'+(+s.ev||1)+'">'+EV[+s.ev||1]+'</small></span></a>')}});
 Object.entries(D.alias||{}).forEach(([id,w])=>{const d=document.getElementById('s-'+id);if(d&&!d.dataset.s.includes(w))d.dataset.s+=' '+w});
 const n=document.querySelectorAll('.gcard').length;document.querySelectorAll('.scount').forEach(x=>x.textContent=AD(n));
 if(D.updated){const u=document.getElementById('supd');if(u){u.hidden=false;u.querySelector('b').textContent=AD(D.updated.split('-').reverse().join('/'))}}
 badges();if(window._suppPhotos)photos(window._suppPhotos);if(window._sreidx)window._sreidx()}
function photos(P){const ids=new Set(((P&&P.ids)||[]).filter(x=>/^[a-z0-9-]+$/.test(x)));
 const put=(box,id,alt)=>{if(!box)return;const cur=box.querySelector('img');const src='assets/supp/p/'+id+'-s.webp';if(cur&&cur.getAttribute('src')===src)return;
  const g=box.querySelector('.gti');const im=document.createElement('img');im.src=src;im.alt=alt||'';im.loading='lazy';im.width=640;im.height=400;
  if(cur)cur.replaceWith(im);else if(g)g.replaceWith(im);else box.prepend(im)};
 ids.forEach(id=>{const c=document.getElementById('s-'+id);if(c)put(c.querySelector('.gimg'),id,c.dataset.n);
  document.querySelectorAll('.grec[href="supplement/'+id+'"]').forEach(r=>put(r,id,''))})}
badges();
fetch('assets/supp/photos.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(P=>{if(P){photos(P);window._suppPhotos=P}}).catch(()=>{});
fetch('assets/supps.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(D=>{if(D)apply(D)}).catch(()=>{});
})();
