/* NutFit — plate photo analyzer */
{
const $=id=>document.getElementById(id);
const A=n=>Math.round(n).toLocaleString('ar-EG');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* quick-add foods per 100 g: kcal, protein, carbs, fat, fiber, type */
const ADD={'رز أبيض مطبوخ':[130,2.7,28,.3,.4,'carb'],'عيش بلدي':[250,9,50,1.5,4,'carb'],'مكرونة مطبوخة':[158,5.8,31,.9,1.8,'carb'],'بطاطس مسلوقة':[87,1.9,20,.1,1.8,'carb'],'بطاطس محمرة':[312,3.4,41,15,3.8,'carb'],'صدور فراخ مشوية':[165,31,0,3.6,0,'protein'],'فراخ محمرة':[260,25,8,15,.4,'protein'],'لحمة مشوية':[250,26,0,15,0,'protein'],'سمك مشوي':[128,26,0,2.7,0,'protein'],'بيض مسلوق':[155,13,1.1,11,0,'protein'],'فول مدمس':[110,7.6,19.6,.5,5.4,'protein'],'عدس مطبوخ':[116,9,20,.4,7.9,'protein'],'جبنة قريش':[98,11,3.4,4.3,0,'dairy'],'زبادي':[63,5.3,7,1.6,0,'dairy'],'سلطة خضرا':[20,1,4,.2,1.5,'veg'],'خضار مطبوخ':[45,2.5,8,.3,2.5,'veg'],'طحينة':[595,17,21,54,9,'fat'],'زيت زيتون':[884,0,0,100,0,'fat'],'فاكهة':[55,.6,14,.2,2.2,'fruit']};
let items=[],base=[],conf='medium';
function resize(file){return new Promise((res,rej)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>{const s=Math.min(1,640/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',.82))};im.onerror=rej;im.src=u})}
let tm;function prog(p,t){$('plbar').style.width=p+'%';if(t)$('plmsg').textContent=t}
async function go(e){const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;
  $('plout').hidden=true;$('plwork').hidden=false;const img=await resize(f);$('plprev').src=img;$('plwork').scrollIntoView({behavior:'smooth',block:'start'});
  let p=5;prog(p,'بنتعرف على الأكل اللي في طبقك…');clearInterval(tm);tm=setInterval(()=>{p=Math.min(92,p+(92-p)*.08);prog(p,p>70?'لسه شوية… التحليل بياخد لحد ٣٠ ثانية':p>40?'بنحسب السعرات والبروتين والألياف…':null)},400);
  try{const r=await fetch('/api/plate',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({image:img,lang:(document.documentElement.lang||'ar').slice(0,2)})});
    const j=await r.json();clearInterval(tm);
    if(r.status===429){prog(100,'جربت كتير في وقت قصير. استنى كام دقيقة وجرب تاني.');return}
    if(!r.ok||!j.items){prog(100,'ماقدرناش نحلل الصورة دلوقتي. جرّب صورة أوضح أو بعد شوية.');return}
    if(!j.is_food){prog(100,'الصورة دي مش باين فيها أكل. صوّر طبقك من فوق وفي إضاءة كويسة.');return}
    prog(100,'تم التحليل ✅');conf=j.confidence;items=j.items.map(x=>({...x,g0:x.grams}));render();window.NFJ&&NFJ.award('plate');
  }catch(_){clearInterval(tm);prog(100,'حصلت مشكلة في الاتصال. جرّب تاني.')}}
$('plcam').addEventListener('change',go);$('plgal').addEventListener('change',go);
const val=(it,k)=>it[k]*it.grams/it.g0;
function totals(){const t={kcal:0,protein:0,carbs:0,fat:0,fiber:0,healthyFat:0,grams:0,veg:0,fried:0,sweet:0};
  items.forEach(it=>{['kcal','protein','carbs','fat','fiber'].forEach(k=>t[k]+=val(it,k));t.grams+=it.grams;if(it.fat_quality==='healthy')t.healthyFat+=val(it,'fat');if(it.type==='veg')t.veg+=it.grams;if(it.fried)t.fried++;if(it.type==='sweet'||it.type==='drink')t.sweet+=val(it,'carbs')});return t}
function advice(t){const a=[],pc=t.kcal?t.protein*4/t.kcal*100:0,cc=t.kcal?t.carbs*4/t.kcal*100:0,fc=t.kcal?t.fat*9/t.kcal*100:0,vegShare=t.grams?t.veg/t.grams*100:0;
  if(t.protein<20)a.push(['🍗','البروتين قليل ('+A(t.protein)+' جم)','زوّد مصدر بروتين بحجم كف إيدك: بيضتين، أو ١٠٠–١٥٠ جم فراخ أو سمك أو تونة، أو كوباية عدس. هدفك ٢٥–٤٠ جم في الوجبة.']);
  else a.push(['✅','بروتين كويس ('+A(t.protein)+' جم)','ده بيشبّعك وبيحافظ على عضلك.']);
  if(vegShare<30||t.fiber<5)a.push(['🥗','الخضار والألياف قليلين','خلي نص الطبق خضار أو سلطة، وده بيزوّد الألياف ويقلل السعرات من غير جوع.']);
  if(cc>55)a.push(['🍚','النشويات عالية ('+A(cc)+'٪ من السعرات)','خلي النشويات ربع الطبق بس، يعني حوالي ٣–٤ معالق رز أو نص رغيف، واستبدل جزء منها بخضار.']);
  if(t.fried||fc>40)a.push(['🍳','الدهون عالية'+(t.fried?' والأكل فيه مقلي':''),'جرّب الشوي أو الفرن بدل التحمير، وقيس الزيت بالمعلقة: معلقة صغيرة بتزوّد حوالي ٤٥ سعر.']);
  else if(t.fat>0&&t.healthyFat/t.fat>=.6)a.push(['🫒','دهونك صحية','أغلب الدهون في الطبق من مصادر صحية، كمّل كده.']);
  if(t.sweet>15)a.push(['🍬','فيه سكر مضاف','بدّل العصير أو الحلو بفاكهة كاملة أو مية، أو خليه نص الكمية.']);
  if(t.kcal>900)a.push(['⚖️','الطبق كبير ('+A(t.kcal)+' سعر)','لو بتخس، قسّمه على وجبتين، أو صغّر النشويات للنص.']);
  else if(t.kcal<250)a.push(['🍽️','الوجبة خفيفة','لو دي وجبة رئيسية، ضيف بروتين ونشويات بسيطة عشان ماتجوعش بسرعة.']);
  return a}
function render(){const t=totals();const pc=t.kcal?Math.round(t.protein*4/t.kcal*100):0,cc=t.kcal?Math.round(t.carbs*4/t.kcal*100):0,fc=Math.max(0,100-pc-cc);
  let goal='';try{const c=JSON.parse(localStorage.getItem('nut-calc')||'{}');if(c.kcal)goal=`<small class="plgoal">ده حوالي <b>${A(t.kcal/c.kcal*100)}٪</b> من سعراتك اليومية (${A(c.kcal)} سعر).</small>`}catch(_){}
  const rows=items.map((it,i)=>`<tr><td><b data-noi18n>${esc(it.name)}</b>${it.fried?' <em class="tg fr">مقلي</em>':''}${it.fat_quality==='healthy'&&it.fat>3?' <em class="tg hf">دهون صحية</em>':''}</td>
   <td><div class="gq"><button type="button" data-i="${i}" data-d="-">−</button><input type="number" inputmode="numeric" min="0" step="10" value="${Math.round(it.grams)}" data-i="${i}" aria-label="جرامات ${esc(it.name)}"><button type="button" data-i="${i}" data-d="+">+</button></div></td>
   <td>${A(val(it,'kcal'))}</td><td>${A(val(it,'protein'))}</td><td>${A(val(it,'carbs'))}</td><td>${A(val(it,'fat'))}</td><td>${A(val(it,'fiber'))}</td><td><button type="button" class="rm" data-rm="${i}" aria-label="شيل">×</button></td></tr>`).join('');
  const adv=advice(t).map(([i,h,p])=>`<li><span>${i}</span><div><b>${h}</b><p>${p}</p></div></li>`).join('');
  const msg=`أهلًا د. محمد، حللت طبقي على NutFit:\n${items.map(it=>`- ${it.name}: ${Math.round(it.grams)} جم`).join('\n')}\nالإجمالي: ${Math.round(t.kcal)} سعر، بروتين ${Math.round(t.protein)} جم، كارب ${Math.round(t.carbs)} جم، دهون ${Math.round(t.fat)} جم، ألياف ${Math.round(t.fiber)} جم.`;
  const WL=window.NF&&NF.waLink?NF.waLink(msg):'book.html';
  $('plout').innerHTML=`<div class="plres">
   <div class="plk"><small>إجمالي الطبق</small><b>${A(t.kcal)}</b><span>سعر حراري</span>${goal}${conf==='low'?'<small class="plwarn">الصورة مش واضحة قوي، راجع الأصناف.</small>':''}</div>
   <div class="plmac"><div class="donut" style="--p:${pc};--c:${cc}"><span>${A(pc)}٪<small>بروتين</small></span></div>
    <ul><li class="mp"><i></i>بروتين <b>${A(t.protein)} جم</b><small>${A(pc)}٪ من السعرات</small></li><li class="mc"><i></i>كارب <b>${A(t.carbs)} جم</b><small>${A(cc)}٪</small></li><li class="mf"><i></i>دهون <b>${A(t.fat)} جم</b><small>${A(fc)}٪، منها صحية ${A(t.healthyFat)} جم</small></li><li class="mx"><i></i>ألياف <b>${A(t.fiber)} جم</b><small>${t.fiber>=8?'ممتاز':t.fiber>=5?'كويس':'قليل'}</small></li></ul></div></div>
  <div class="pldiary"><b>📒 سجّل الطبق في يومياتك</b><select id="plMeal" aria-label="الوجبة"><option value="b">الفطار</option><option value="l">الغدا</option><option value="d">العشا</option><option value="s">سناكس</option></select><button type="button" class="btn" id="plToDiary">➕ أضف لليوميات</button></div>
  <h3>اللي في طبقك</h3><p class="note">عدّل الجرامات أو شيل أي صنف غلط، أو ضيف صنف ناقص.</p>
  <div class="pltw"><table class="pltab"><thead><tr><th>الصنف</th><th>جم</th><th>سعر</th><th>بروتين</th><th>كارب</th><th>دهون</th><th>ألياف</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
  <div class="pladd"><select id="pladd"><option value="">+ ضيف صنف ناقص…</option>${Object.keys(ADD).map(k=>`<option>${k}</option>`).join('')}</select></div>
  <div class="pladv"><h3>نصيحة د. محمد لطبقك</h3><ul>${adv}</ul>
   <div class="plplate"><div class="pp"><span class="q v">خضار<br>النص</span><span class="q p">بروتين<br>ربع</span><span class="q c">نشويات<br>ربع</span></div><p><b>الطبق المثالي:</b> نص خضار، وربع بروتين، وربع نشويات، ومعلقة دهون صحية.</p></div></div>
  <div class="ibcta"><div><h3>عايز نظام كامل بدل ما تحسب كل طبق؟</h3><p>ابعت تحليل طبقك لد. محمد، أو اعمل نظام أسبوع مجاني من InBody.</p></div><a class="btn" href="${WL}">ابعت التحليل لد. محمد</a></div>
  <div class="ibact"><label class="btn ghost"><input type="file" accept="image/*" capture="environment" hidden class="again">📷 حلّل طبق تاني</label><a class="btn ghost" href="inbody.html#manual">اعمل نظام أسبوع</a></div>
  <p class="note pldnote">ℹ️ <b>الأرقام دي تقديرية.</b> ممكن تختلف عن الحقيقة حسب طريقة الطبخ، وكمية الزيت أو السمن، والمكونات اللي مش باينة في الصورة. لأدق نتيجة اوزن الأكل وعدّل الجرامات فوق. ولو عندك سكر أو أي مرض مزمن، راجع نظامك مع د. محمد.</p>`;
  $('plout').hidden=false;
  {const h=new Date().getHours(),m=$('plMeal');if(m)m.value=h<11?'b':h<17?'l':'d';
   const b=$('plToDiary');if(b)b.onclick=()=>{try{localStorage.setItem('nf_plate_last',JSON.stringify({t:Date.now(),items:items.map(it=>({n:it.name,g:Math.round(it.grams),k:val(it,'kcal'),p:val(it,'protein'),c:val(it,'carbs'),f:val(it,'fat')}))}))}catch(e){}location.href='diary.html?from=plate&m='+$('plMeal').value}}
  $('plout').querySelectorAll('.gq input').forEach(x=>x.addEventListener('change',e=>{const i=+e.target.dataset.i;items[i].grams=Math.max(0,+e.target.value||0);render()}));
  $('plout').querySelectorAll('.gq button').forEach(b=>b.addEventListener('click',()=>{const i=+b.dataset.i;items[i].grams=Math.max(0,items[i].grams+(b.dataset.d==='+'?10:-10));render()}));
  $('plout').querySelectorAll('.rm').forEach(b=>b.addEventListener('click',()=>{items.splice(+b.dataset.rm,1);render()}));
  $('pladd').addEventListener('change',e=>{const k=e.target.value;if(!k)return;const d=ADD[k];items.push({name:k,grams:100,g0:100,kcal:d[0],protein:d[1],carbs:d[2],fat:d[3],fiber:d[4],type:d[5],fried:k.includes('محمر'),fat_quality:['fat'].includes(d[5])&&k!=='زيت زيتون'&&k!=='طحينة'?'mixed':'healthy'});render()});
  $('plout').querySelector('.again').addEventListener('change',go);
}
}
