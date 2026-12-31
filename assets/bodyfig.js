/* NutFit — body-shape figures: realistic full-body renders (men in shorts; women in modest sportswear with hijab,
   hair and arms covered). NFBODY.fig(sex, shape, {areas:[...], size}) → HTML string.
   shape: 0..5 = current levels, 't1'..'t4' = targets. Highlights are drawn over the photo in a 100×150 SVG. */
(function () {
'use strict';
const V = '20261231b';
// torso half-widths (viewBox units, measured on each image): [shoulder, waist, belly, hip, thigh-offset]
const W = {
  m0: [15, 9.4, 10, 12.9], m1: [16, 10.4, 11, 13.9], m2: [17, 11.9, 12.8, 14.9], m3: [17.5, 13, 13.8, 15.5], m4: [19, 14.9, 16, 17.4], m5: [20, 19, 22, 19.4],
  mt1: [15, 10.2, 10.8, 13.4], mt2: [16.5, 10.9, 11.1, 13.9], mt3: [19.5, 12.6, 12.5, 15.6], mt4: [16.5, 11.5, 11.9, 14.1],
  f0: [13, 9, 10, 13], f1: [13.5, 9.6, 11, 14], f2: [14.5, 12, 13.5, 16], f3: [15.5, 15, 16, 18.5], f4: [16.5, 17, 18.5, 20.5], f5: [18, 19.5, 21, 23],
  ft1: [13, 9, 10.5, 13], ft2: [14, 10.6, 11.5, 14.6], ft3: [15.5, 12, 13, 16.8]
};
// highlight ellipses: [which width index, x factor (0 = centre), y, rx factor, ry, mirrored]
const AREA = {
  neck: [[0, 0, 26.5, .3, 2.8]], chest: [[0, .42, 40, .34, 5.5, 1]], back: [[0, 0, 47, .62, 7]],
  belly: [[2, 0, 64, .78, 7.5]], flanks: [[1, .95, 60, .26, 7, 1]], hips: [[3, .8, 74, .28, 6, 1]],
  glutes: [[3, .48, 81, .44, 6.5, 1]], thighs: [[3, .47, 101, .36, 9, 1]], arms: [[0, 1.05, 46, .17, 8.5, 1]]
};
function key(sex, shape) {
  const s = sex === 'f' ? 'f' : 'm';
  if (typeof shape === 'string' && shape[0] === 't') {
    if (s === 'f' && shape === 't4') return 'f2';
    return W[s + shape] ? s + shape : s + 't1';
  }
  return s + Math.max(0, Math.min(5, +shape || 0));
}
const ALT = { m: 'رجل', f: 'ست' };
function fig(sex, shape, o) {
  o = o || {};
  const k = key(sex, shape), w = W[k], s = k[0];
  let hl = '';
  (o.areas || []).forEach(a => (AREA[a] || []).forEach(([wi, cx, cy, rx, ry, mir]) => {
    const hw = w[wi];
    const one = x => `<ellipse cx="${x.toFixed(1)}" cy="${cy}" rx="${Math.max(2.2, rx * hw).toFixed(1)}" ry="${ry}" class="hl"/>`;
    hl += mir ? one(50 + cx * hw) + one(50 - cx * hw) : one(50 + cx * hw);
  }));
  const H = o.size || 150, Wd = Math.round(H * 2 / 3);
  return `<span class="nfbody ${s}" style="width:${Wd}px" aria-hidden="true"><img src="/assets/body/${k}.webp?v=${V}" alt="${ALT[s]}" width="400" height="600" loading="lazy" decoding="async" draggable="false">${hl ? `<svg viewBox="0 0 100 150" preserveAspectRatio="xMidYMid meet" focusable="false">${hl}</svg>` : ''}</span>`;
}
window.NFBODY = { fig };
})();
