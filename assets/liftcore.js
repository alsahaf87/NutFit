/* NutFit — lifting progression logic (pure functions, unit-tested).
   Sources: ACSM Position Stand "Progression models in resistance training for healthy adults" (2009):
   increase load 2–10% when the current load can be done for 1–2 reps over the target;
   double progression within a rep range; Epley 1RM estimate; weekly sets per muscle (Schoenfeld et al., 2017). */
(function(root){
const round=(x,step)=>Math.round(x/step)*step;
const e1rm=(w,r)=>r>0&&w>0?(r===1?w:w*(1+Math.min(r,12)/30)):0;
function best(sets){return (sets||[]).reduce((b,s)=>Math.max(b,e1rm(+s.w,+s.r)),0)}
function topWeight(sets){return (sets||[]).reduce((b,s)=>Math.max(b,+s.w||0),0)}
// working sets = sets done with the session's top weight (warm-ups excluded)
function working(sets){const t=topWeight(sets);return (sets||[]).filter(s=>(+s.w||0)===t&&(+s.r||0)>0)}
/* hist: array of sessions (oldest→newest), each = array of {w,r}; cfg: {lo,hi,lower:boolean,step:number} */
function suggest(hist,cfg){
  const lo=cfg.lo||8,hi=cfg.hi||12,step=cfg.step||2.5;
  const H=(hist||[]).filter(s=>s&&s.length);
  if(!H.length)return {kind:'start',w:null,r:[lo,hi],msg:`اختار وزن تقدر تعمل بيه ${hi} عدة وتحس إن فاضلك ٢–٣ عدات قبل ما تفشل.`};
  const last=working(H[H.length-1]),w=topWeight(H[H.length-1]);
  const reps=last.map(s=>+s.r);
  const allTop=reps.length>0&&reps.every(r=>r>=hi);
  const below=reps.some(r=>r<lo);
  if(w===0){ // body weight
    if(allTop)return {kind:'harder',w:0,r:[lo,hi],msg:`عملت ${hi}+ عدة في كل المجموعات. صعّب الحركة: بطّئ النزول ٣ ثواني، أو ضيف وزن خفيف (شنطة على ضهرك)، أو ضيف مجموعة.`};
    return {kind:'reps',w:0,r:[lo,hi],msg:`حاول تزوّد عدة واحدة في كل مجموعة لحد ما توصل ${hi}.`};
  }
  if(allTop){
    // +2–10% (ACSM), at least one plate step
    let nw=round(w*(cfg.lower?1.05:1.025),step);if(nw<=w)nw=w+step;if(nw>w*1.10&&w*1.10>=w+step)nw=Math.floor(w*1.10/step)*step;
    return {kind:'up',w:nw,r:[lo,hi],msg:`ممتاز! عملت ${hi} عدة أو أكتر في كل مجموعة. زوّد الوزن لـ ${nw} كجم وابدأ من ${lo} عدات.`};
  }
  if(below&&H.length>=2){
    const prev=H[H.length-2],pw=topWeight(prev),prevBelow=working(prev).some(s=>+s.r<lo);
    if(pw===w&&prevBelow){let nw=round(w*0.92,step);if(nw>=w)nw=w-step;nw=Math.max(step,nw);
      return {kind:'down',w:nw,r:[lo,hi],msg:`مرتين ورا بعض العدات أقل من ${lo}. خفّف الوزن لـ ${nw} كجم وركّز على الأداء الصح، وراجع نومك وأكلك.`}}
  }
  const need=reps.filter(r=>r<hi).length;
  return {kind:'keep',w,r:[lo,hi],msg:`خليك على ${w} كجم، وحاول تزوّد عدة واحدة في ${need>1?need+' مجموعات':'المجموعة'} اللي أقل من ${hi}. لما كل المجموعات توصل ${hi} نزوّد الوزن.`};
}
const API={e1rm,best,topWeight,working,suggest,round};
if(typeof module!=='undefined')module.exports=API;else root.NFLIFTCORE=API;
})(this);
