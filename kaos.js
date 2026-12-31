// Geometri kaos. Semua angka dalam sentimeter; x = 0 garis tengah badan, y = 0 titik bahu tertinggi.
const VIEWS = { front: 'Depan', back: 'Belakang', right: 'Lengan kanan', left: 'Lengan kiri' };
const SIZE_KEYS = ['S', 'M', 'L', 'XL', 'XXL', '3XL'];
// w lebar dada (ketiak ke ketiak), l panjang badan, s panjang lengan pendek, o bukaan lengan pendek (rebah),
// ls panjang lengan panjang, lo bukaan manset
const SIZE_DEFAULT = {
  slim: {
    S: { w: 43, l: 65, s: 19, o: 15, ls: 56, lo: 8.5 }, M: { w: 46, l: 68, s: 20, o: 16, ls: 57, lo: 8.5 },
    L: { w: 49, l: 71, s: 21, o: 16.5, ls: 58, lo: 9 }, XL: { w: 52, l: 73, s: 22, o: 17.5, ls: 59, lo: 9.5 },
    XXL: { w: 55, l: 75, s: 23, o: 18.5, ls: 60, lo: 9.5 }, '3XL': { w: 58, l: 78, s: 24, o: 19.5, ls: 61, lo: 10 }
  },
  reguler: {
    S: { w: 47, l: 66, s: 20, o: 16, ls: 56, lo: 9 }, M: { w: 50, l: 69, s: 21, o: 17, ls: 57, lo: 9 },
    L: { w: 53, l: 72, s: 22, o: 18, ls: 58, lo: 9.5 }, XL: { w: 56, l: 74, s: 23, o: 19, ls: 59, lo: 10 },
    XXL: { w: 59, l: 76, s: 24, o: 20, ls: 60, lo: 10 }, '3XL': { w: 62, l: 79, s: 25, o: 21, ls: 61, lo: 10.5 }
  },
  oversize: {
    S: { w: 54, l: 67, s: 22, o: 20, ls: 54, lo: 10 }, M: { w: 57, l: 70, s: 23, o: 21, ls: 55, lo: 10 },
    L: { w: 60, l: 73, s: 24, o: 22, ls: 56, lo: 10.5 }, XL: { w: 63, l: 75, s: 25, o: 23, ls: 57, lo: 11 },
    XXL: { w: 66, l: 77, s: 26, o: 24, ls: 58, lo: 11 }, '3XL': { w: 69, l: 79, s: 27, o: 25, ls: 59, lo: 11.5 }
  }
};
const SHOULDER_Y = 4.5;

function geo(st, size = st.size) {
  const z = st.sizes[st.fit][size], over = st.fit === 'oversize';
  const W = z.w, L = z.l, S = st.long ? z.ls : z.s, O = st.long ? z.lo : z.o;
  const sh = W * (over ? .97 : st.fit === 'slim' ? .89 : .87) / 2, ah = SHOULDER_Y + W * .39;
  const a = (st.long ? 66 : over ? 47 : 42) * Math.PI / 180;
  const neck = st.neck === 'v' ? 14.4 : st.neck === 'polo' ? 9 : 10.5;
  return { W, L, S, O, sh, ah, cos: Math.cos(a), sin: Math.sin(a), neck, backNeck: st.neck === 'polo' ? 4 : 3, long: st.long, type: st.neck };
}

// Garis acuan jarak: 'top' = kerah atau jahitan bahu, 'bottom' = jahitan bawah.
const isSleeve = v => v === 'right' || v === 'left';
function refs(g, view) {
  if (isSleeve(view)) return { top: SHOULDER_Y, bottom: SHOULDER_Y + g.S };
  return { top: view === 'front' ? g.neck : g.backNeck, bottom: g.L };
}

const n = v => +v.toFixed(3);
const P = (s, ...v) => s.raw.reduce((a, b, i) => a + b + (i < v.length ? n(v[i]) : ''), '');

function sleevePath(g, m) {
  const { sh, ah, S, O, cos, sin, W } = g;
  const ex = sh + S * cos, ey = SHOULDER_Y + S * sin;
  const fx = ex - O * sin, fy = ey + O * cos;
  const X = v => m * v;
  const elbow = g.long ? 1.6 : .7;
  return {
    d: P`M${X(sh)} ${SHOULDER_Y}C${X(sh + S * cos * .3 + sin * 1.1)} ${SHOULDER_Y + S * sin * .26} ${X(sh + S * cos * .7 + sin * elbow)} ${SHOULDER_Y + S * sin * .68} ${X(ex)} ${ey}Q${X((ex + fx) / 2 + cos * .6)} ${(ey + fy) / 2 + sin * .6} ${X(fx)} ${fy}Q${X((fx + W / 2) / 2 + (g.long ? -.6 : .3))} ${(fy + ah) / 2 - (g.long ? 0 : .5)} ${X(W / 2)} ${ah}C${X(sh - 1.6)} ${ah - 5} ${X(sh - 2.2)} ${ah - 13} ${X(sh)} ${SHOULDER_Y}Z`,
    hem: [ex, ey, fx, fy], seam: P`M${X(sh)} ${SHOULDER_Y}C${X(sh - 2.2)} ${ah - 13} ${X(sh - 1.6)} ${ah - 5} ${X(W / 2)} ${ah}`
  };
}

function bodyPath(g, back) {
  const { W, L, sh, ah } = g, h = W / 2, nw = 10.4, d = back ? g.backNeck : g.neck;
  let nk;
  if (back) nk = P`C${-7.5} ${d * .85} ${-4} ${d} 0 ${d}C${4} ${d} ${7.5} ${d * .85} ${nw} .4`;
  else if (g.type === 'v') nk = P`C${-9} 5 ${-4.5} ${d - 4.5} 0 ${d}C${4.5} ${d - 4.5} 9 5 ${nw} .4`;
  else nk = P`C${-10} ${d * .7} ${-5.6} ${d} 0 ${d}C${5.6} ${d} 10 ${d * .7} ${nw} .4`;
  return P`M${-nw} .4` + nk + P`Q${(nw + sh) / 2} 1.9 ${sh} ${SHOULDER_Y}C${sh - 2.2} ${ah - 13} ${sh - 1.6} ${ah - 5} ${h} ${ah}C${h - .9} ${ah + 12} ${h - .7} ${L - 18} ${h - .1} ${L - .9}Q0 ${L + .9} ${-h + .1} ${L - .9}C${-h + .7} ${L - 18} ${-h + .9} ${ah + 12} ${-h} ${ah}C${-sh + 1.6} ${ah - 5} ${-sh + 2.2} ${ah - 13} ${-sh} ${SHOULDER_Y}Q${-(nw + sh) / 2} 1.9 ${-nw} .4Z`;
}

function sidePath(g) {
  const { S, O, ah, W, L } = g, y0 = SHOULDER_Y, b = W * .27, u = O / 2 + (g.long ? 3.4 : 1.2), e = y0 + S;
  return {
    sleeve: P`M0 ${y0}C${u * .75} ${y0} ${u * .95} ${y0 + 6} ${u} ${Math.min(ah - 3, e - 4)}Q${O / 2 + (g.long ? 1.8 : .5)} ${(e + ah) / 2} ${O / 2} ${e}Q0 ${e + .9} ${-O / 2} ${e}Q${-O / 2 - (g.long ? 1.8 : .5)} ${(e + ah) / 2} ${-u} ${Math.min(ah - 3, e - 4)}C${-u * .95} ${y0 + 6} ${-u * .75} ${y0} 0 ${y0}Z`,
    body: P`M${-6.5} .3Q0 2.4 ${6} ${3.4}C${11} 4.6 ${b} ${ah - 14} ${b} ${ah}C${b - .6} ${ah + 15} ${b - 1} ${L - 15} ${b - .4} ${L - .6}Q0 ${L + .6} ${-b + .4} ${L - .6}C${-b + .8} ${L - 15} ${-b - .6} ${ah + 10} ${-b} ${ah}C${-b} ${ah - 14} ${-11} 2 ${-6.5} .3Z`,
    collar: P`M-7.3 -1.6Q0 .3 7 2.3L6 3.9Q0 2.6 -6.5 .6Z`
  };
}

// Bidang lengan pada tampak depan/belakang: matriks dari koordinat lengan ke badan.
function sleeveMatrix(g, view, side) {
  const viewerLeft = (view === 'front') === (side === 'right');
  const { sin, cos, sh, O } = g, m = viewerLeft ? -1 : 1, k = .56, c = O * .37;
  const p = viewerLeft ? [sin, cos] : [sin, -cos];
  const low = viewerLeft ? [sin, cos] : [-sin, cos];
  return { m: [p[0] * k, p[1] * k, m * cos, sin, m * sh + low[0] * c, SHOULDER_Y + low[1] * c], sideSign: m };
}

function bounds(g, view) {
  if (isSleeve(view)) {
    const half = g.long ? 24 : 21;
    return { x: -half, y: -5, w: half * 2, h: (g.long ? g.L : SHOULDER_Y + g.S + 15) + 9 };
  }
  const r = Math.max(g.sh + g.S * g.cos, g.W / 2) + 3;
  return { x: -r, y: -5, w: r * 2, h: g.L + 9 };
}

// Karet lengan dan jalur kancing ikut warna lengan dan badan sampai diberi warna sendiri.
const warna = st => ({ ...st.color, cuff: st.color.cuff || st.color.sleeve, plak: st.color.plak || st.color.body });
// Pilihan kerah dan bukaan depan untuk kaos berkerah. p = panjang bukaan dari leher (cm), warna = nama bagian di pilihan warna.
const KERAH = { lipat: 'Kerah polo', berdiri: 'Kerah shanghai' };
const BUKAAN = {
  kancing2: { nama: '2 kancing', p: 14.6, warna: 'Kancing', y: [1.5, 7.6] }, kancing3: { nama: '3 kancing', p: 14.6, warna: 'Kancing', y: [1.5, 6, 10.5] },
  dalam: { nama: 'Kancing dalam', p: 14.6, warna: 'Bukaan' }, zip: { nama: 'Resleting', p: 15, warna: 'Resleting' },
  belah: { nama: 'Belahan V', p: 9.6, warna: 'Belahan' }, polos: { nama: 'Tanpa bukaan', p: 0 }
};
const BELAH = 1.05; // setengah lebar belahan V di garis leher, cm
const namaKerah = st => st.neck === 'polo' ? `${KERAH[st.kerah]}, ${BUKAAN[st.buka].nama.toLowerCase()}` : { o: 'O-neck', v: 'V-neck' }[st.neck];
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lum = h => { const [r, g, b] = rgb(h); return (r * .299 + g * .587 + b * .114) / 255; };
const shade = (h, k) => '#' + rgb(h).map(v => Math.round(Math.max(0, Math.min(255, k < 0 ? v * (1 + k) : v + (255 - v) * k))).toString(16).padStart(2, '0')).join('');

// Bukaan depan sebagai daftar bentuk dalam cm. Dipakai bersama oleh model 3D, gambar datar, dan ikon pilihan.
// lubang = bagian yang bolong; bay = bayangan lembut di bawah bentuk.
function bukaan(st) {
  const b = BUKAAN[st.buka], out = []; if (st.neck !== 'polo' || !b.p) return out;
  const c = warna(st).plak, dk = lum(c) < .42, y0 = geo(st).neck, y1 = y0 + b.p, a = y0 - 6, garis = shade(c, dk ? .24 : -.16), tepi = shade(c, dk ? .14 : -.3), lapis = `M-1.65 ${a}H1.65V${n(y1)}H-1.65Z`;
  const jahit = d => out.push({ d, stroke: garis, w: .1, dash: '.36 .18' }), bulat = (y, r, x = 0) => P`M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  if (st.buka === 'belah') {
    const yb = y0 + 8.5, s = y => BELAH * (yb - y) / 8.5, v = P`M${-s(a)} ${a}L0 ${yb}L${s(a)} ${a}`;
    out.push({ d: P`M${-s(a) - 1.1} ${a}L-1.1 ${yb}V${y1}H1.1V${yb}L${s(a) + 1.1} ${a}Z`, fill: c, stroke: tepi, w: .08, bay: 1 });
    jahit(P`M${-s(a) - .85} ${a}L-.85 ${yb}V${y1 - .25}H.85V${yb}L${s(a) + .85} ${a}`); jahit(P`M-.85 ${yb + .25}H.85`);
    out.push({ d: v + 'Z', fill: shade(st.color.body, -.45), lubang: 1 }, { d: v, stroke: tepi, w: .16 }); return out;
  }
  if (st.buka === 'zip') {
    const lg = '#c3c7ca', gl = '#7c8388', ys = y0 + 1.2;
    jahit(P`M-1.5 ${a}V${y1}H1.5V${a}`); out.push({ d: P`M-.8 ${a}H.8V${y1 - .7}H-.8Z`, fill: c, stroke: tepi, w: .08, bay: 1 }, { d: P`M0 ${a}V${y1 - 1.1}`, stroke: gl, w: .52 }, { d: P`M0 ${a}V${y1 - 1.1}`, stroke: lg, w: .46, dash: '.14 .1' }, { d: P`M0 ${a}V${y1 - 1.1}`, stroke: gl, w: .05 });
    out.push({ d: P`M-.32 ${y1 - 1.3}H.32V${y1 - .95}H-.32Z`, fill: lg, stroke: gl, w: .06 }, { d: P`M-.42 ${ys}Q0 ${ys - .3} .42 ${ys}L.34 ${ys + 1}Q0 ${ys + 1.2} -.34 ${ys + 1}Z`, fill: lg, stroke: gl, w: .07, bay: 1 }, { d: P`M-.2 ${ys + .5}H.2L.27 ${ys + 2.3}Q0 ${ys + 2.65} -.27 ${ys + 2.3}Z`, fill: '#d9dcde', stroke: gl, w: .07, bay: 1 }); return out;
  }
  out.push({ d: lapis, fill: c, bay: 1 }, { d: lapis, stroke: tepi, w: .07 });
  if (st.buka === 'dalam') { jahit(P`M-1.1 ${a}V${y1 - 1.9}H1.65`); jahit(P`M-1.4 ${y1 - .3}H1.4`); out.push({ d: P`M1.65 ${a}V${y1 - 1.9}`, stroke: tepi, w: .16 }); return out; }
  jahit(P`M-1.4 ${a}V${y1 - .3}H1.4V${a}`); jahit(P`M-1.4 ${y1 - 1.9}H1.4`);
  for (const q of b.y) { const y = y0 + q; out.push({ d: bulat(y, .56), fill: dk ? shade(c, .16) : '#fbfaf7', bay: 1 }, { d: bulat(y, .4), stroke: 'rgba(0,0,0,.28)', w: .08 }); for (const [i, j] of [[-.13, -.13], [.13, -.13], [-.13, .13], [.13, .13]]) out.push({ d: bulat(y + j, .06, i), fill: 'rgba(0,0,0,.55)' }); }
  return out;
}
const bukaanSvg = st => bukaan(st).map(q => `<path d="${q.d}" fill="${q.fill || 'none'}"${q.stroke ? ` stroke="${q.stroke}" stroke-width="${q.w}"` : ''}${q.dash ? ` stroke-dasharray="${q.dash}"` : ''}/>`).join('');

// Mengembalikan lapisan SVG: base (di bawah desain) dan over (bayangan, kerah, jahitan; di atas desain).
// cahaya: bayangan kain dari foto dalam bentuk pola datar {url, x, y, w, h}; tanpa itu dipakai lipatan gambar.
function garment(st, view, uid, cahaya) {
  const g = geo(st), { body, sleeve, rib, cuff } = warna(st), tegak = st.neck === 'polo' && st.kerah === 'berdiri';
  const L = g.L, h = g.W / 2, back = view === 'back';
  const dark = c => lum(c) < .42;
  const line = c => dark(c) ? shade(c, .22) : shade(c, -.3);
  const sOp = c => dark(c) ? .5 : lum(c) > .85 ? .15 : .26, hOp = c => dark(c) ? .13 : lum(c) > .85 ? .3 : .26;
  const id = s => uid + s, url = s => `url(#${uid + s})`;
  const blur = (s, d) => `<filter id="${id(s)}" filterUnits="userSpaceOnUse" x="-80" y="-20" width="160" height="170"><feGaussianBlur stdDeviation="${d}"/></filter>`;
  const clip = (s, d) => `<clipPath id="${id(s)}"><path d="${d}"/></clipPath>`;
  let defs = blur('b1', .7) + blur('b2', 1.7) + blur('b3', 3.4), base = '', over = '';
  const folds = (list, c, k = 1) => list.map(([d, w, t, o, f]) => `<path d="${d}" fill="none" stroke="${t ? '#fff' : '#000'}" stroke-width="${w}" stroke-linecap="round" opacity="${n((t ? hOp(c) : sOp(c)) * o * k)}" filter="${url(f)}"/>`).join('');
  const stitch = (d, c, o = .7) => `<path d="${d}" fill="none" stroke="${line(c)}" stroke-width=".13" stroke-dasharray=".42 .2" opacity="${o}"/>`;
  const kain = q => `<image href="${q.url}" x="${n(q.x)}" y="${n(q.y)}" width="${n(q.w)}" height="${n(q.h)}" preserveAspectRatio="none"/>`;
  const karet = (d, w, clipId) => st.cuff ? `<g clip-path="${url(clipId)}"><path d="${d(w / 2)}" fill="none" stroke="${cuff}" stroke-width="${n(w)}"/><path d="${d(w)}" fill="none" stroke="${line(cuff)}" stroke-width=".18"/></g>` : '';
  const edge = (d, c) => `<path d="${d}" fill="none" stroke="${shade(c, dark(c) ? .16 : -.38)}" stroke-width=".16" opacity=".75"/>`;

  if (isSleeve(view)) {
    const s = sidePath(g); if (tegak) s.collar = 'M-7.8 -3.9Q-.6 -2.6 6 -.9L6.6 3.7Q0 2.7 -7 .5Z'; const y0 = SHOULDER_Y, e = y0 + g.S, u = g.O / 2, flip = view === 'left' ? ' transform="scale(-1 1)"' : '';
    const end = g.long ? L + 5 : e + 14;
    defs += clip('body', s.body) + clip('sleeve', s.sleeve) +
      `<linearGradient id="${id('fd')}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${n(e + 1)}" y2="${n(end)}"><stop stop-color="#fff"/><stop offset="1" stop-color="${g.long ? '#fff' : '#000'}"/></linearGradient><mask id="${id('mk')}" maskUnits="userSpaceOnUse" x="-60" y="-10" width="120" height="${n(L + 30)}"><rect x="-60" y="-10" width="120" height="${n(L + 30)}" fill="${url('fd')}"/></mask>`;
    base = `<g${flip}><g mask="${url('mk')}"><path d="${s.body}" fill="${body}"/><g clip-path="${url('body')}">${folds([
      [P`M${u + 1} ${y0 + 5}Q${u + 3.5} ${(y0 + e) / 2} ${u + 1.4} ${e + 1}Q0 ${e + 3} ${-u - 1.4} ${e + 1}Q${-u - 3.5} ${(y0 + e) / 2} ${-u - 1} ${y0 + 5}`, 2.4, 0, 1.2, 'b2'],
      [P`M${g.W * .27} ${y0}V${L}`, 4, 0, .8, 'b2'], [P`M${-g.W * .27} ${y0}V${L}`, 4, 0, .8, 'b2'],
      [P`M0 ${e + 5}Q-4 ${e + 18} 1 ${L}`, 3, 0, .6, 'b2'], [P`M6 ${e + 6}Q4 ${e + 18} 8 ${L}`, 2, 1, .8, 'b2']], body)}</g>${edge(s.body, body)}</g><path d="${s.collar}" fill="${rib}"/>${edge(s.collar, rib)}<path d="${s.sleeve}" fill="${sleeve}"/></g>`;
    const hem = P`M${-u - .1} ${e - 2.3}Q0 ${e - 1.4} ${u + .1} ${e - 2.3}`;
    over = `<g${flip}>${karet(k => P`M${-u - 2} ${e - k}Q0 ${e + .9 - k} ${u + 2} ${e - k}`, g.long ? 5.2 : 2.5, 'sleeve')}<g clip-path="${url('sleeve')}">${folds([
      [P`M${-u - 1.6} ${y0 + 3}Q${-u - 2} ${(y0 + e) / 2} ${-u} ${e}`, 3.4, 0, 1, 'b2'], [P`M${u + 1.6} ${y0 + 3}Q${u + 2} ${(y0 + e) / 2} ${u} ${e}`, 3, 0, .8, 'b2'],
      [P`M${-1} ${y0 + 3}Q${2} ${(y0 + e) / 2} ${1} ${e - 3}`, 5, 1, 1.1, 'b2'],
      [P`M${-u + 1} ${y0 + 9}Q${-3} ${y0 + 12} ${-2} ${y0 + 16}`, 1.1, 0, .5, 'b1'], [P`M${u - 1} ${y0 + 8}Q${u - 4} ${y0 + 12} ${u - 4} ${y0 + 17}`, 1.1, 0, .5, 'b1'],
      ...(g.long ? [[28, .1, .45], [32, -.35, .55], [36, .15, .45], [50, -.1, .35]].map(([k, x, o]) => [P`M${u + 1} ${y0 + k}Q${u * .6} ${y0 + k + .6} ${u * x} ${y0 + k - 2}`, 1.3, 0, o, 'b1']) : [])], sleeve)}</g>${st.cuff ? '' : stitch(hem, sleeve)}${st.cuff ? '' : g.long ? `<path d="${hem}" fill="none" stroke="${line(sleeve)}" stroke-width=".16"/>` : stitch(P`M${-u - .1} ${e - 1.9}Q0 ${e - 1} ${u + .1} ${e - 1.9}`, sleeve)}${edge(s.sleeve, sleeve)}</g>`;
    return { g, defs, base, over, clips: { [view]: s.sleeve } };
  }

  const sl = sleevePath(g, -1), sr = sleevePath(g, 1), bd = bodyPath(g, back);
  defs += clip('bodyc', bd) + clip('sl', sl.d) + clip('sr', sr.d);
  const inner = g.type === 'v' ? P`M-8.4 -.6C-7.4 3.4 -3.6 ${g.neck - 6.6} 0 ${g.neck - 2.6}C3.6 ${g.neck - 6.6} 7.4 3.4 8.4 -.6` : P`M-8.4 -.6C-8 ${g.neck * .52} -4.6 ${g.neck - 2.1} 0 ${g.neck - 2.1}C4.6 ${g.neck - 2.1} 8 ${g.neck * .52} 8.4 -.6`;
  base = `<path d="${sl.d}" fill="${sleeve}"/><path d="${sr.d}" fill="${sleeve}"/>`;
  if (!back) base += `<path d="M-10.4 .4Q0 3.4 10.4 .4L9 ${g.neck}H-9Z" fill="${shade(body, -.32)}"/><path d="${tegak ? 'M-8.6 -2.7Q0 -1.2 8.6 -2.7' : 'M-8.4 -.6Q0 2 8.4 -.6'}L10.4 .4Q0 4.6 -10.4 .4Z" fill="${shade(rib, -.22)}"/><rect x="-1.5" y="3.6" width="3" height="2" rx=".2" fill="${dark(body) ? '#c9c9c6' : '#fff'}" opacity=".85"/>`;
  base += `<path d="${bd}" fill="${body}"/>`;

  const ah = g.ah;
  const sf = (m, s) => {
    const [ex, ey, fx, fy] = s.hem, mx = v => m * v, sx = g.sh, sy = SHOULDER_Y;
    const at = (t, k) => [sx + g.S * g.cos * t - g.O * g.sin * k, sy + g.S * g.sin * t + g.O * g.cos * k];
    const q = (a, b, c) => P`M${mx(a[0])} ${a[1]}Q${mx(b[0])} ${b[1]} ${mx(c[0])} ${c[1]}`;
    const list = [[q([h, ah], at(.55, 1.05), [fx, fy]), 5, 0, 1.15, 'b2'], [s.seam, 2.6, 0, .9, 'b2'], [q(at(.05, .28), at(.5, .3), at(.95, .3)), 4, 1, .75, 'b2'],
      [q(at(.12, .95), at(.35, .62), at(.62, .5)), 1.1, 0, .75, 'b1'], [q(at(.18, 1.1), at(.5, .85), at(.8, .74)), 1, 0, .6, 'b1']];
    if (g.long) for (const [t, k, o] of [[.44, .5, .5], [.51, .34, .6], [.575, .55, .5], [.84, .5, .4]]) list.push([q(at(t, 1.08), at(t + .005, .8), at(t - .035, k)), 1.3, 0, o, 'b1']); // lipatan siku mulai dari sisi dalam dan hilang di tengah, supaya tidak terbaca sebagai motif garis
    const hem = off => { const k = off; return P`M${mx(ex - g.cos * k)} ${ey - g.sin * k}Q${mx((ex + fx) / 2 + g.cos * (.6 - k))} ${(ey + fy) / 2 + g.sin * (.6 - k)} ${mx(fx - g.cos * k)} ${fy - g.sin * k}`; };
    const cid = m < 0 ? 'sl' : 'sr', manset = g.long;
    return `${karet(hem, g.long ? 5.2 : 2.5, cid)}<g clip-path="${url(cid)}">${folds(list, sleeve)}${st.cuff ? '' : manset ? `<path d="${hem(g.long ? 5 : 2.4)}" fill="none" stroke="${line(sleeve)}" stroke-width=".2"/>` : stitch(hem(2), sleeve) + stitch(hem(2.4), sleeve)}</g>${edge(s.d, sleeve)}`;
  };
  over = sf(-1, sl) + sf(1, sr);
  const bf = [
    [P`M${-h} ${ah - 2}V${L}`, 6, 0, 1, 'b3'], [P`M${h} ${ah - 2}V${L}`, 6, 0, 1.15, 'b3'], [P`M${-h * .45} ${ah - 6}Q${-h * .55} ${L * .6} ${-h * .4} ${L}`, 8, 1, .5, 'b3'],
    [P`M${-h + .5} ${ah + 1}Q${-h * .7} ${ah + 1} ${-h * .42} ${ah - 5}`, 1.6, 0, .9, 'b1'], [P`M${h - .5} ${ah + 1}Q${h * .7} ${ah + 1} ${h * .42} ${ah - 5}`, 1.6, 0, .9, 'b1'],
    [P`M${-h + .5} ${ah + 3}Q${-h * .65} ${ah + 7} ${-h * .3} ${ah + 6}`, 1.4, 0, .55, 'b1'], [P`M${h - .5} ${ah + 3}Q${h * .65} ${ah + 8} ${h * .34} ${ah + 8}`, 1.4, 0, .55, 'b1'],
    [P`M${-h + .5} ${ah + 2.2}Q${-h * .68} ${ah + 4} ${-h * .36} ${ah + .5}`, 1, 1, .9, 'b1'], [P`M${h - .5} ${ah + 2.2}Q${h * .68} ${ah + 4} ${h * .36} ${ah + .5}`, 1, 1, .9, 'b1'],
    [P`M${-h * .62} ${L}Q${-h * .5} ${L - 14} ${-h * .66} ${L - 27}`, 2.4, 0, .7, 'b2'], [P`M${h * .58} ${L}Q${h * .74} ${L - 12} ${h * .56} ${L - 30}`, 2.4, 0, .75, 'b2'],
    [P`M${-h * .1} ${L}Q${h * .04} ${L - 9} ${-h * .06} ${L - 20}`, 2.2, 0, .45, 'b2'], [P`M${h * .3} ${L}Q${h * .4} ${L - 12} ${h * .28} ${L - 26}`, 2.4, 1, .7, 'b2'],
    [P`M${-h} ${L * .7}Q${-h * .6} ${L * .72} ${-h * .4} ${L * .66}`, 1.6, 0, .5, 'b2'], [P`M${h} ${L * .64}Q${h * .6} ${L * .69} ${h * .3} ${L * .66}`, 1.6, 0, .5, 'b2'],
    ...(back ? [[P`M${-h * .6} 9Q0 13 ${h * .6} 9`, 2.4, 0, .45, 'b2'], [P`M${-h * .4} 14Q0 18 ${h * .4} 14`, 2.4, 1, .5, 'b2']] : [[P`M-7 ${g.neck + 1}Q0 ${g.neck + 3.4} 7 ${g.neck + 1}`, 1.6, 0, .6, 'b1']])];
  const hemY = k => P`M${-h} ${L - .9 - k}Q0 ${L + .9 - k} ${h} ${L - .9 - k}`;
  over += `<g clip-path="${url('bodyc')}">${cahaya ? kain(cahaya) : folds(bf, body)}${stitch(hemY(2), body)}${stitch(hemY(2.5), body)}</g>${edge(bd, body)}`;
  const nk = bd.slice(0, bd.indexOf('Q'));
  if (g.type === 'polo') {
    if (!back) over += `<g clip-path="${url('bodyc')}">${bukaanSvg(st)}</g>`;
    if (tegak) {
      const e = { belah: BELAH + .15, polos: 0 }[st.buka] ?? .12, r = e ? .9 : 0;
      const pita = back ? ['M-10.4 .4C-7.5 3.4 -4 4 0 4C4 4 7.5 3.4 10.4 .4L8.6 -2.7Q0 -.7 -8.6 -2.7Z'] : !e ? [P`M-10.4 .4C-10 ${g.neck * .7} -5.6 ${g.neck} 0 ${g.neck}C5.6 ${g.neck} 10 ${g.neck * .7} 10.4 .4L8.6 -2.7C8.2 ${g.neck * .4} 5 ${g.neck - 3.2} 0 ${g.neck - 3}C-5 ${g.neck - 3.2} -8.2 ${g.neck * .4} -8.6 -2.7Z`] : [-1, 1].map(m => P`M${m * 10.4} .4C${m * 10} ${g.neck * .7} ${m * 5.6} ${g.neck} ${m * e} ${g.neck}L${m * e} ${g.neck - 3 + r}Q${m * e} ${g.neck - 3} ${m * (e + r)} ${g.neck - 3}C${m * 5} ${g.neck - 3.2} ${m * 8.2} ${g.neck * .4} ${m * 8.6} -2.7Z`);
      over += pita.map(c => `<path d="${c}" fill="none" stroke="#000" stroke-width=".8" opacity="${sOp(body)}" filter="${url('b1')}"/><path d="${c}" fill="${rib}"/>${edge(c, rib)}`).join('');
    } else if (back) {
      const c = 'M-9 -1.4Q0 -2.6 9 -1.4Q11.6 1.6 11.9 5.4Q0 8.2 -11.9 5.4Q-11.6 1.6 -9 -1.4Z';
      over += `<path d="${c}" fill="none" stroke="#000" stroke-width="1" opacity="${sOp(body)}" filter="${url('b1')}"/><path d="${c}" fill="${rib}"/>${edge(c, rib)}${stitch('M-11.3 4.9Q0 7.6 11.3 4.9', rib)}`;
    } else {
      const c = m => `M${m * 8.8} -1.5Q${m * 7} 5 ${m * .5} 9.4L${m * 6} 14.2Q${m * 11.2} 8.4 ${m * 11.8} 1.4Q${m * 10.6} -.8 ${m * 8.8} -1.5Z`;
      over += [-1, 1].map(m => `<path d="${c(m)}" fill="none" stroke="#000" stroke-width="1" opacity="${sOp(body)}" filter="${url('b1')}"/><path d="${c(m)}" fill="${rib}"/>${edge(c(m), rib)}`).join('');
    }
  } else {
    const ribD = back ? 'M-10.4 .4C-7.5 2.6 -4 3 0 3C4 3 7.5 2.6 10.4 .4L8.4 -.9Q0 .9 -8.4 -.9Z' : nk + inner.replace('M-8.4 -.6', 'L8.4 -.6').replace(/L8.4 -.6C([^C]+)C([^C]+)$/, (_, a, b) => {
      const A = a.trim().split(/ /).map(Number), B = b.trim().split(/ /).map(Number);
      return `L8.4 -.6C${B[2]} ${B[3]} ${B[0]} ${B[1]} ${A[4]} ${A[5]}C${A[2]} ${A[3]} ${A[0]} ${A[1]} -8.4 -.6Z`;
    });
    defs += clip('rib', ribD);
    const mid = back ? 'M-9.4 -.2Q0 3.2 9.4 -.2' : nk;
    over += `<path d="${ribD}" fill="${rib}"/><g clip-path="${url('rib')}">${folds([[back ? 'M-10.4 .4C-7.5 2.6 -4 3 0 3C4 3 7.5 2.6 10.4 .4' : nk, .9, 0, 1, 'b1']], rib)}</g>${edge(ribD, rib)}`;
    over += back ? stitch('M-10.6 1C-7.6 3.2 -4 3.6 0 3.6C4 3.6 7.6 3.2 10.6 1', body) : `<g transform="translate(0 .55)">${stitch(nk, body)}</g>`;
  }
  return { g, defs, base, over, clips: { body: bd, right: back ? sr.d : sl.d, left: back ? sl.d : sr.d } };
}
