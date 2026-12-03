/* NutFit — WHO growth z-scores for children 0–19 y (pure functions; works in browser and Node).
   0–60 months: WHO Child Growth Standards 2006 (age in days, LMS by day).
   61–228 months: WHO Growth Reference 2007 (age in months, LMS linearly interpolated between months).
   Algorithms reproduce WHO's official R packages "anthro" and "anthroplus". */
(function (root) {
  'use strict';
  const DPM = 30.4375; // days per month (WHO)
  const get = () => root.NFWHO;
  function lms(tab, sex, idx) { const t = get()[tab][sex]; const i = idx - t.a0; if (i < 0 || (i + 1) * 3 > t.v.length) return null; return [t.v[i * 3], t.v[i * 3 + 1], t.v[i * 3 + 2]]; }
  function lmsMonths(tab, sex, ageMo) { // anthroplus: interpolate between trunc(age) and trunc(age)+1
    const lo = Math.trunc(ageMo), hi = lo + 1, f = ageMo - lo; const a = lms(tab, sex, lo); if (!a) return null; if (f <= 0) return a;
    const b = lms(tab, sex, hi); if (!b) return null; return [a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1]), a[2] + f * (b[2] - a[2])]; }
  const zRaw = (y, L, M, S) => L === 0 ? Math.log(y / M) / S : (Math.pow(y / M, L) - 1) / (S * L);
  function zAdj(y, L, M, S) { // WHO restricted application of LMS beyond ±3 SD (weight-based indicators)
    const sd = k => M * Math.pow(1 + L * S * k, 1 / L); let z = zRaw(y, L, M, S);
    if (z > 3) { const p3 = sd(3), p23 = p3 - sd(2); z = 3 + (y - p3) / p23; }
    else if (z < -3) { const n3 = sd(-3), n23 = sd(-2) - n3; z = -3 + (y - n3) / n23; }
    return z; }
  const valueAt = (L, M, S, z) => M * Math.pow(1 + L * S * z, 1 / L);
  // standard normal CDF (Abramowitz–Stegun 7.1.26 via erf; |err| < 1.5e-7)
  function pct(z) { const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2); const e = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-z * z / 2); const c = 0.5 * (1 + (z >= 0 ? e : -e)); return c * 100; }
  const daysBetween = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
  /* main: sex 1=boy 2=girl; ageDays integer; weight kg; height cm; method 'L' lying / 'H' standing / '' (default by age) */
  function assess(sex, ageDays, weight, height, method) {
    const out = { ageDays, ageMo: ageDays / DPM, sex };
    if (!(sex === 1 || sex === 2) || !(ageDays >= 0) || !(weight > 0) || !(height > 0)) return { error: 'input' };
    if (ageDays / DPM >= 229) return { error: 'adult', ...out };
    let h = height;
    if (ageDays <= 1826) {
      // WHO: <731 days measured recumbent (length); ≥731 days standing (height). Convert if measured the other way.
      if (method === 'H' && ageDays < 731) h += 0.7; else if (method === 'L' && ageDays >= 731) h -= 0.7;
    }
    out.hAdj = h; out.bmi = weight / Math.pow(h / 100, 2);
    if (ageDays <= 1826) { // 0–5 y standards by day
      const b = lms('b05', sex, ageDays), l = lms('l05', sex, ageDays);
      out.ref = 'WHO 2006'; out.zBMI = zAdj(out.bmi, b[0], b[1], b[2]); out.zHFA = zRaw(h, l[0], l[1], l[2]); out.lmsB = b; out.lmsH = l;
    } else { // 5–19 y reference by month
      const mo = ageDays / DPM, b = lmsMonths('b07', sex, mo), l = lmsMonths('h07', sex, mo);
      if (!b || !l) return { error: 'adult', ...out };
      out.ref = 'WHO 2007'; out.zBMI = zAdj(out.bmi, b[0], b[1], b[2]); out.zHFA = zRaw(h, l[0], l[1], l[2]); out.lmsB = b; out.lmsH = l;
    }
    out.zBMI = Math.round(out.zBMI * 100) / 100; out.zHFA = Math.round(out.zHFA * 100) / 100;
    out.pBMI = pct(out.zBMI); out.pHFA = pct(out.zHFA);
    out.flag = Math.abs(out.zBMI) > 5 || Math.abs(out.zHFA) > 6; // WHO implausible-value flags
    out.bmiCat = catBMI(out.zBMI, out.ageMo); out.hCat = catH(out.zHFA);
    // healthy BMI band & weight range for current height (−2 … +1 SD; under 5: −2 … +2)
    const hi = out.ageMo < 61 ? 2 : 1, L = out.lmsB; out.bmiLo = valueAt(L[0], L[1], L[2], -2); out.bmiHi = valueAt(L[0], L[1], L[2], hi);
    out.wLo = out.bmiLo * Math.pow(h / 100, 2); out.wHi = out.bmiHi * Math.pow(h / 100, 2);
    out.hMed = out.lmsH[1];
    return out;
  }
  // WHO cut-offs. Under 5 (WHO 2006): >+3 obesity, >+2 overweight, >+1 possible risk; <−2 wasted, <−3 severely wasted.
  // 5–19 (WHO 2007): >+2 obesity, >+1 overweight; <−2 thinness, <−3 severe thinness.
  function catBMI(z, mo) {
    if (mo < 61) return z > 3 ? ['bad', 'سمنة', 'high'] : z > 2 ? ['warn', 'زيادة وزن', 'high'] : z > 1 ? ['watch', 'معرّض لزيادة الوزن', 'high'] : z < -3 ? ['bad', 'نحافة شديدة', 'low'] : z < -2 ? ['warn', 'نحافة', 'low'] : ['ok', 'وزن طبيعي لطوله وسنه', 'ok'];
    return z > 2 ? ['bad', 'سمنة', 'high'] : z > 1 ? ['warn', 'زيادة وزن', 'high'] : z < -3 ? ['bad', 'نحافة شديدة', 'low'] : z < -2 ? ['warn', 'نحافة', 'low'] : ['ok', 'وزن طبيعي لطوله وسنه', 'ok'];
  }
  function catH(z) { return z < -3 ? ['bad', 'قِصر شديد في الطول', 'low'] : z < -2 ? ['warn', 'قِصر في الطول (تأخر نمو)', 'low'] : z > 3 ? ['watch', 'طول أعلى من المعتاد جدًا', 'high'] : ['ok', 'طول طبيعي لسنه', 'ok']; }
  const API = { DPM, assess, zRaw, zAdj, valueAt, pct, lms, lmsMonths, daysBetween, catBMI, catH };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.NFKID = API;
})(typeof window !== 'undefined' ? window : globalThis);
