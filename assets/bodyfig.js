/* NutFit — body-shape figures (tailor's-mannequin style SVG: no face, hair or arms).
   NFBODY.fig(sex, shape, {areas:[...], size}) → SVG string. shape: 0..5 = current levels, 't1'..'t4' = targets. */
(function () {
'use strict';
// half-widths at: neck, shoulder, chest, underbust, waist, belly, hip, thigh-top
const Y = [12, 24, 40, 52, 64, 74, 90, 108];
const M = [ // men, level 0 (very lean) → 5 (obese)
  [7, 30, 25, 21, 17, 18, 20, 18], [7, 31, 26, 22, 19, 19.5, 21, 19], [7.5, 30, 26, 23.5, 21.5, 22.5, 22.5, 20],
  [8, 30, 27.5, 26, 24.5, 26.5, 24.5, 22], [8.5, 31, 29.5, 28.5, 28, 30.5, 27, 24], [9, 32, 31.5, 31, 31.5, 34.5, 30, 26.5]];
const F = [ // women
  [6.5, 23, 21, 16.5, 14, 15.5, 23, 21], [6.5, 23.5, 22, 17, 15, 16.5, 24, 22], [7, 24, 23, 18.5, 17, 19, 26, 23.5],
  [7, 24.5, 24.5, 21, 20, 22.5, 28, 25.5], [7.5, 25.5, 26.5, 24, 24, 26.5, 31, 28], [8, 27, 29, 27.5, 28, 30.5, 34, 30.5]];
const T = { // targets
  m: { t1: [7, 30, 25.5, 21.5, 18, 18.5, 20.5, 18.5], t2: [7.5, 33, 28, 23, 19, 19.5, 21.5, 20], t3: [8.5, 36, 31, 26, 21.5, 22, 23.5, 22.5], t4: [7.5, 30.5, 26, 23, 21, 22, 22.5, 20] },
  f: { t1: [6.5, 23, 21.5, 16.5, 14.5, 16, 23.5, 21.5], t2: [6.5, 24.5, 22.5, 17.5, 15, 16.5, 25, 23], t3: [7, 26, 24, 19, 16, 17, 27, 25], t4: [7, 24, 23, 18.5, 17, 18.5, 26, 23.5] }
};
const AREA = { // highlight ellipses (cx offset, cy, rx, ry) — mirrored when side=1
  belly: [[0, 72, .62, 9]], flanks: [[.82, 66, .22, 9, 1]], chest: [[.42, 40, .32, 8, 1]], back: [[0, 48, .7, 10]],
  hips: [[.6, 90, .34, 8, 1]], glutes: [[.5, 94, .42, 9, 1]], thighs: [[.55, 106, .36, 6, 1]], arms: [[1.04, 34, .12, 10, 1]], neck: [[0, 14, 1.3, 5]]
};
let uid = 0;
function pts(w) {
  const R = [], L = [];
  for (let i = 0; i < Y.length; i++) { R.push([50 + w[i], Y[i]]); L.push([50 - w[i], Y[i]]); }
  return { R, L };
}
function smooth(p) { // Catmull-Rom → cubic Bézier through points
  let d = '';
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(2)},${c1[1].toFixed(2)} ${c2[0].toFixed(2)},${c2[1].toFixed(2)} ${p2[0].toFixed(2)},${p2[1].toFixed(2)}`;
  }
  return d;
}
function fig(sex, shape, o) {
  o = o || {};
  const s = sex === 'f' ? 'f' : 'm';
  const w = (typeof shape === 'string' && shape[0] === 't') ? T[s][shape] : (s === 'f' ? F : M)[Math.max(0, Math.min(5, +shape || 0))];
  const id = 'nfb' + (++uid);
  const { R, L } = pts(w);
  // body outline: neck top-right → down right side → bottom → up left side
  const top = 6, neckR = [50 + w[0], top], neckL = [50 - w[0], top];
  const Rp = [neckR, ...R.slice(0)], Lp = [...L.slice(0)].reverse().concat([neckL]);
  const bottomY = Y[Y.length - 1];
  const d = `M${neckL[0]},${top} L${neckR[0]},${top}` + smooth(Rp.map((p, i) => i === 1 ? [p[0], p[1]] : p)).replace(/^ C/, ' C') +
    ` Q50,${bottomY + 7} ${50 - w[7]},${bottomY}` + smooth(Lp) + ' Z';
  const muscular = shape === 't2' || shape === 't3';
  const defs = s === 'f' ? '' : (muscular ? `<path d="M50,${Y[2] - 6} V${Y[5] + 4} M${50 - w[2] * .55},${Y[2] + 4} Q50,${Y[2] + 10} ${50 + w[2] * .55},${Y[2] + 4} M${50 - w[4] * .45},${Y[4] - 4} H${50 + w[4] * .45} M${50 - w[4] * .42},${Y[4] + 5} H${50 + w[4] * .42}" class="mdef"/>` : '');
  const fdef = s === 'f' && muscular ? `<path d="M50,${Y[3]} V${Y[5] + 2} M${50 - w[4] * .4},${Y[4] + 2} Q50,${Y[4] + 6} ${50 + w[4] * .4},${Y[4] + 2}" class="mdef"/>` : '';
  const bust = s === 'f' ? `<path d="M${50 - w[2] * .78},${Y[2] + 2} Q${50 - w[2] * .4},${Y[2] + 11} 50,${Y[2] + 3} Q${50 + w[2] * .4},${Y[2] + 11} ${50 + w[2] * .78},${Y[2] + 2}" class="mdef soft"/>` : '';
  let hl = '';
  (o.areas || []).forEach(a => (AREA[a] || []).forEach(([cx, cy, rx, ry, mir]) => {
    const yi = Y.reduce((b, y, i) => Math.abs(y - cy) < Math.abs(Y[b] - cy) ? i : b, 0), hw = w[yi];
    const one = x => `<ellipse cx="${x.toFixed(1)}" cy="${cy}" rx="${(rx * hw).toFixed(1)}" ry="${ry}" class="hl"/>`;
    hl += mir ? one(50 + cx * hw) + one(50 - cx * hw) : one(50 + cx * hw);
  }));
  const H = o.size || 150;
  return `<svg viewBox="0 0 100 150" width="${H * 100 / 150}" height="${H}" class="nfbody ${s}" aria-hidden="true" focusable="false">
<defs><linearGradient id="${id}g" x1="0" x2="1"><stop offset="0" stop-color="var(--bf1,#d9b48f)"/><stop offset=".45" stop-color="var(--bf2,#f1d6b8)"/><stop offset="1" stop-color="var(--bf3,#c99c74)"/></linearGradient></defs>
<ellipse cx="50" cy="145" rx="20" ry="3" class="shadow"/>
<path d="M50,${bottomY + 3} V140 M40,141 H60" class="stand"/>
<rect x="${50 - w[0] - 1.5}" y="2" width="${(w[0] + 1.5) * 2}" height="5" rx="2.5" class="cap"/>
<path d="${d}" fill="url(#${id}g)" class="torso"/>
${bust}${defs}${fdef}${hl}
</svg>`;
}
window.NFBODY = { fig };
})();
