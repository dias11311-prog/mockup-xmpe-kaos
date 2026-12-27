// Isi desain: posisi bawaan, motif, teks, dan pengolahan gambar menjadi bitmap.

// x = geser dari garis tengah (positif = kanan layar), y = jarak dari acuan (kerah/bahu atau jahitan bawah).
// Di tampak depan, kiri pemakai ada di KANAN layar.
const SLOTS = [
  { id: 'dada-kiri', view: 'front', label: 'Dada kiri', x: 10, y: 6, anchor: 'top', w: 9, h: 9 },
  { id: 'dada-kanan', view: 'front', label: 'Dada kanan', x: -10, y: 6, anchor: 'top', w: 9, h: 9 },
  { id: 'dada-tengah', view: 'front', label: 'Dada tengah', x: 0, y: 7, anchor: 'top', w: 24, h: 10 },
  { id: 'depan-tengah', view: 'front', label: 'Tengah besar', x: 0, y: 7.5, anchor: 'top', w: 28, h: 36 },
  { id: 'depan-bawah', view: 'front', label: 'Bawah tengah', x: 0, y: 6, anchor: 'bottom', w: 25, h: 10 },
  { id: 'depan-bawah-kiri', view: 'front', label: 'Bawah kiri', x: 17, y: 6, anchor: 'bottom', w: 9, h: 9 },
  { id: 'depan-bawah-kanan', view: 'front', label: 'Bawah kanan', x: -17, y: 6, anchor: 'bottom', w: 9, h: 9 },
  { id: 'depan-penuh', view: 'front', label: 'Bawah selebar kaos', x: 0, y: 0, anchor: 'bottom', w: 40, h: 14, full: true },
  { id: 'tengkuk', view: 'back', label: 'Tengkuk', x: 0, y: 3, anchor: 'top', w: 8, h: 5 },
  { id: 'punggung-atas', view: 'back', label: 'Punggung atas', x: 0, y: 9, anchor: 'top', w: 30, h: 12 },
  { id: 'punggung-tengah', view: 'back', label: 'Punggung besar', x: 0, y: 10, anchor: 'top', w: 30, h: 40 },
  { id: 'belakang-bawah', view: 'back', label: 'Bawah tengah', x: 0, y: 6, anchor: 'bottom', w: 25, h: 10 },
  { id: 'belakang-bawah-kiri', view: 'back', label: 'Bawah kiri', x: -17, y: 6, anchor: 'bottom', w: 9, h: 9 },
  { id: 'belakang-bawah-kanan', view: 'back', label: 'Bawah kanan', x: 17, y: 6, anchor: 'bottom', w: 9, h: 9 },
  { id: 'belakang-penuh', view: 'back', label: 'Bawah selebar kaos', x: 0, y: 0, anchor: 'bottom', w: 40, h: 14, full: true },
  ...['right', 'left'].flatMap(v => [
    { id: v + '-tengah', view: v, label: 'Tengah lengan', x: 0, y: 7, anchor: 'top', w: 8, h: 8 },
    { id: v + '-ujung', view: v, label: 'Dekat ujung lengan', x: 0, y: 3.5, anchor: 'bottom', w: 8, h: 5 },
    { id: v + '-penuh', view: v, label: 'Keliling ujung lengan', x: 0, y: 0, anchor: 'bottom', w: 18, h: 6, full: true }
  ])
];
const slotById = Object.fromEntries(SLOTS.map(s => [s.id, s]));

const FONTS = [['Poppins', 800], ['Montserrat', 700], ['Oswald', 600], ['Anton', 400], ['Bebas Neue', 400], ['Archivo Black', 400], ['Graduate', 400], ['Playfair Display', 700], ['Lobster', 400], ['Permanent Marker', 400], ['Caveat', 700]];
const fontWeight = f => (FONTS.find(x => x[0] === f) || [0, 700])[1];

const MOTIF = {
  garis: ['Garis tiga', (c, w, h, a, b) => { c.fillStyle = a; c.fillRect(0, h * .46, w, h * .54); c.fillStyle = b; c.fillRect(0, h * .2, w, h * .16); c.fillRect(0, 0, w, h * .07); }],
  atap: ['Atap rumah', (c, w, h, a, b) => {
    const N = Math.max(3, Math.round(w / h * 2.1)), u = w / N;
    for (let i = -1; i <= N; i++) { const x = (i + .5) * u, t = h * [.04, .24, .13][(i + 3) % 3]; c.fillStyle = b; c.beginPath(); c.moveTo(x, h); c.lineTo(x, t + u * .42); c.lineTo(x + u * .5, t); c.lineTo(x + u, t + u * .42); c.lineTo(x + u, h); c.fill(); }
    for (let i = 0; i < N; i++) {
      const x = i * u, t = h * [.36, .5, .42][i % 3], r = u * .4;
      c.fillStyle = a; c.beginPath(); c.moveTo(x - u * .04, t + r); c.lineTo(x + u * .5, t); c.lineTo(x + u * 1.04, t + r); c.lineTo(x + u * 1.04, h); c.lineTo(x - u * .04, h); c.fill();
      c.globalCompositeOperation = 'destination-out'; const s = u * .13, y = t + r + u * .08;
      c.fillRect(x + u * .5 - s - u * .025, y, s, s); c.fillRect(x + u * .5 + u * .025, y, s, s); c.fillRect(x + u * .5 - s - u * .025, y + s + u * .05, s, s); c.fillRect(x + u * .5 + u * .025, y + s + u * .05, s, s);
      c.globalCompositeOperation = 'source-over';
    }
  }],
  kota: ['Gedung kota', (c, w, h, a, b) => {
    const H = [.55, .8, .42, .95, .62, .74, .5, .88, .36, .68], N = Math.max(6, Math.round(w / h * 3.4)), u = w / N;
    c.fillStyle = b; for (let i = 0; i < N; i++) { const k = H[(i * 3 + 4) % 10]; c.fillRect(i * u - u * .4, h * (1 - k), u * .8, h * k); }
    for (let i = 0; i < N; i++) { const k = H[i % 10] * .72; c.fillStyle = a; c.fillRect(i * u, h * (1 - k), u * .86, h * k); c.globalCompositeOperation = 'destination-out'; for (let y = h * (1 - k) + u * .2; y < h - u * .3; y += u * .42) for (const q of [.16, .5]) c.fillRect(i * u + u * q, y, u * .2, u * .2); c.globalCompositeOperation = 'source-over'; }
  }],
  ombak: ['Ombak', (c, w, h, a, b) => {
    const wave = (y, amp, ph, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, h); for (let i = 0; i <= 200; i++) { const x = w * i / 200; c.lineTo(x, h * y + Math.sin(x / h * 1.5 + ph) * h * amp); } c.lineTo(w, h); c.fill(); };
    wave(.2, .17, 0, b); c.globalCompositeOperation = 'destination-out'; wave(.38, .17, .7, '#000'); c.globalCompositeOperation = 'source-over'; wave(.46, .17, .7, a);
  }],
  segitiga: ['Segitiga', (c, w, h, a, b) => {
    const R = 3, u = h / R, N = Math.ceil(w / u) + 1; let k = 7;
    for (let y = 0; y < R; y++) for (let x = -1; x < N * 2; x++) { k = (k * 73 + 41) % 101; if (k > 34 + y * 30) continue; const up = (x + y) % 2 === 0, X = x * u / 2, Y = y * u; c.fillStyle = k % 2 ? a : b; c.beginPath(); up ? (c.moveTo(X, Y + u), c.lineTo(X + u / 2, Y), c.lineTo(X + u, Y + u)) : (c.moveTo(X, Y), c.lineTo(X + u / 2, Y + u), c.lineTo(X + u, Y)); c.fill(); }
  }],
  miring: ['Garis miring', (c, w, h, a, b) => { const u = h * .32, sk = h * .7; for (let i = -4, x; (x = i * u * 1.6) < w; i++) { c.fillStyle = i & 1 ? a : b; c.beginPath(); c.moveTo(x, h); c.lineTo(x + sk, 0); c.lineTo(x + sk + u, 0); c.lineTo(x + u, h); c.fill(); } }],
  titik: ['Titik raster', (c, w, h, a, b) => { const R = 9, u = h / R; for (let y = 0; y < R; y++) for (let x = -1; x * u < w + u; x++) { c.fillStyle = y > 5 ? a : b; c.beginPath(); c.arc((x + (y % 2 ? .5 : 0)) * u + u / 4, (y + .5) * u, u * .54 * (y + 1.4) / R, 0, 7); c.fill(); } }],
  blok: ['Blok warna', (c, w, h, a) => { c.fillStyle = a; c.fillRect(0, 0, w, h); }]
};

const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Gambar tidak terbaca')); i.src = src; });

function trim(c) {
  const x = c.getContext('2d'), { width: w, height: h } = c, d = x.getImageData(0, 0, w, h).data;
  let l = w, r = -1, t = h, b = -1;
  for (let y = 0, i = 3; y < h; y++) for (let X = 0; X < w; X++, i += 4) if (d[i] > 8) { if (X < l) l = X; if (X > r) r = X; if (y < t) t = y; if (y > b) b = y; }
  if (r < 0) return mk(10, 10);
  const o = mk(r - l + 1, b - t + 1); o.getContext('2d').drawImage(c, -l, -t); return o;
}

// fs = tinggi huruf dalam cm (em). Kanvas dipotong pas ke tinta supaya ukuran cm yang tampil = ukuran cetak.
async function renderText(e, F) {
  const font = f => `${fontWeight(e.font)} ${f}px "${e.font}"`;
  try { await document.fonts.load(font(40), e.text || 'A'); } catch { /* pakai font cadangan */ }
  const lines = (e.text || ' ').split('\n'), m = mk(1, 1).getContext('2d');
  m.font = font(F);
  const wmax = Math.max(...lines.map(s => m.measureText(s).width), 1);
  if (wmax > 7000) F *= 7000 / wmax;
  m.font = font(F);
  const W = Math.max(...lines.map(s => m.measureText(s).width)), arc = (e.curve || 0) / 100 * Math.PI;
  let c, x;
  const setup = () => { x.font = font(F); x.fillStyle = e.color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.strokeStyle = e.color2; x.lineWidth = F * (e.outline || 0) / 100 * 2; };
  const put = (s, X, Y) => { if (e.outline) x.strokeText(s, X, Y); x.fillText(s, X, Y); };
  if (Math.abs(arc) < .06) {
    c = mk(W + F, lines.length * F * 1.08 + F * .8); x = c.getContext('2d', { willReadFrequently: true }); setup();
    lines.forEach((s, i) => put(s, c.width / 2, F * .9 + i * F * 1.08));
  } else {
    const s = lines.join(' '), chars = [...s], tw = m.measureText(s).width, R = tw / Math.abs(arc), up = arc > 0 ? 1 : -1;
    c = mk(Math.min(2 * R, tw) + F * 3, R * (1 - Math.cos(arc / 2)) + F * 3.4); x = c.getContext('2d', { willReadFrequently: true }); setup();
    const cx = c.width / 2, cy = up > 0 ? F * 1.5 + R : c.height - F * 1.5 - R; let p = -tw / 2;
    for (const ch of chars) { const cw = m.measureText(ch).width, t = (p + cw / 2) / R; x.save(); x.translate(cx + Math.sin(t) * R, cy - up * Math.cos(t) * R); x.rotate(up * t); put(ch, 0, 0); x.restore(); p += cw; }
  }
  const o = trim(c);
  return { canvas: o, w: o.width / F * e.fs, h: o.height / F * e.fs };
}

// Hapus latar polos: isi banjir dari tepi, hanya warna yang mirip warna pojok.
function dropBg(c) {
  const x = c.getContext('2d'), { width: w, height: h } = c, im = x.getImageData(0, 0, w, h), d = im.data;
  if (d[3] < 20) return c;
  const [r, g, b] = d, near = i => Math.max(Math.abs(d[i] - r), Math.abs(d[i + 1] - g), Math.abs(d[i + 2] - b));
  const seen = new Uint8Array(w * h), st = [];
  const push = p => { if (!seen[p] && near(p * 4) < 46) { seen[p] = 1; st.push(p); } };
  for (let i = 0; i < w; i++) { push(i); push((h - 1) * w + i); }
  for (let i = 0; i < h; i++) { push(i * w); push(i * w + w - 1); }
  while (st.length) { const p = st.pop(), X = p % w; d[p * 4 + 3] = Math.min(d[p * 4 + 3], Math.max(0, (near(p * 4) - 14) * 8)); if (X) push(p - 1); if (X < w - 1) push(p + 1); if (p >= w) push(p - w); if (p < w * (h - 1)) push(p + w); }
  x.putImageData(im, 0, 0); return c;
}

function recolor(c, e) {
  if (!e.tint) return c;
  const x = c.getContext('2d'), im = x.getImageData(0, 0, c.width, c.height), d = im.data, [r, g, b] = rgb(e.tint);
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    if (e.tintMode === 'putih') { const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]); if (mx - mn > 40 || mn < 150) continue; }
    d[i] = r; d[i + 1] = g; d[i + 2] = b;
  }
  x.putImageData(im, 0, 0); return c;
}

// Menggambar satu desain ke kanvas. ppc = piksel per cm yang diinginkan.
async function renderEl(e, ppc) {
  if (e.type === 'text') return (await renderText(e, Math.max(20, e.fs * ppc)));
  if (e.type === 'motif') { const k = Math.min(1, 7000 / (e.w * ppc)), c = mk(e.w * ppc * k, e.h * ppc * k); MOTIF[e.motif][1](c.getContext('2d'), c.width, c.height, e.color, e.color2); return { canvas: c }; }
  const im = await loadImg(e.src), c = mk(im.naturalWidth || e.px, im.naturalHeight || e.px * e.h / e.w);
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
  if (e.nobg) dropBg(c);
  return { canvas: recolor(c, e) };
}

const cache = new Map();
const keyOf = e => e.type === 'text' ? ['t', e.text, e.font, e.color, e.color2, e.outline, e.curve, e.fs > 6 ? 'b' : 's'].join('|')
  : e.type === 'motif' ? ['m', e.motif, e.color, e.color2, (e.w / e.h).toFixed(1)].join('|') : ['i', e.sid, e.nobg, e.tint, e.tintMode].join('|');
function bitmap(e) {
  const k = keyOf(e); let r = cache.get(k);
  if (!r) {
    r = { ready: false }; cache.set(k, r);
    if (cache.size > 120) cache.delete(cache.keys().next().value);
    const ppc = e.type === 'text' ? (e.fs > 6 ? 40 : 90) : Math.min(60, 1800 / e.w);
    r.p = renderEl(e, ppc).then(o => { r.canvas = o.canvas; r.ratio = o.canvas.width / o.canvas.height; r.emw = o.w ? o.w / e.fs : 0; r.url = o.canvas.toDataURL(); r.ready = true; return r; }, err => { r.error = err.message; return r; });
  }
  return r;
}
