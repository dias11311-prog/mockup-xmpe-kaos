// Ukuran, letak, pemeriksaan, dan ekspor (PNG, PDF, file cetak).
const elW = (e, g) => e.full ? (isSleeve(e.view) ? g.O + 5 : g.W + 1) : e.w;
const elX = e => e.full ? 0 : e.x;
function box(e, g) { const r = refs(g, e.view), w = elW(e, g), x = elX(e); return { x: x - w / 2, y: e.anchor === 'top' ? r.top + e.y : r.bottom - e.y - e.h, w, h: e.h, cx: x }; }

function placements(st, view, g) {
  const out = [];
  for (const e of st.els) {
    if (e.view === view) out.push({ e, m: [1, 0, 0, 1, 0, 0], clip: isSleeve(view) ? view : 'body' });
    else if (!isSleeve(view) && isSleeve(e.view)) {
      const q = sleeveMatrix(g, view, e.view); const m = q.m.slice(), y0 = SHOULDER_Y;
      m[4] -= m[2] * y0; m[5] -= m[3] * y0;
      out.push({ e, m, clip: e.view });
    }
  }
  return out;
}

const cm = v => (Math.round(v * 10) / 10).toString().replace('.', ',');
function sideWord(e) {
  if (e.full || Math.abs(e.x) < .1) return 'pas di tengah';
  const d = cm(Math.abs(e.x)) + ' cm ke ';
  if (e.view === 'front') return d + (e.x > 0 ? 'kiri' : 'kanan') + ' pemakai';
  if (e.view === 'back') return d + (e.x > 0 ? 'kanan' : 'kiri') + ' pemakai';
  return d + ((e.x > 0) === (e.view === 'right') ? 'depan' : 'belakang');
}
const anchorWord = e => e.anchor === 'bottom' ? (isSleeve(e.view) ? 'dari ujung lengan' : 'dari ujung bawah') : (isSleeve(e.view) ? 'dari jahitan bahu' : 'dari kerah');
const posName = e => { const s = slotById[e.slot]; return s && e.anchor === s.anchor && Math.abs(e.x - s.x) < 4 && Math.abs(e.y - s.y) < 6 ? (isSleeve(e.view) ? VIEWS[e.view] + ', ' + s.label.toLowerCase() : VIEWS[e.view] + ', ' + s.label.toLowerCase()) : VIEWS[e.view]; };

// Peringatan produksi untuk satu desain.
function checks(e, st) {
  const out = [];
  if (!e.full) {
    const bad = [], sizes = SIZE_KEYS.filter(k => k === st.size || st.qty[k] > 0 || !Object.values(st.qty).some(Boolean));
    for (const k of sizes) {
      const g = geo(st, k), b = box(e, g), r = refs(g, e.view);
      let lim = isSleeve(e.view) ? g.O / 2 - .5 : b.y < g.ah ? g.sh - 2.2 : g.W / 2 - 1.5;
      if (Math.max(Math.abs(b.x), Math.abs(b.x + b.w)) > lim || b.y < r.top - .05 || b.y + b.h > r.bottom + .05) bad.push(k);
    }
    if (bad.length) out.push('Kena jahitan atau keluar area di ukuran ' + bad.join(', ') + '.');
    if (!isSleeve(e.view) && e.w > 42) out.push('Lebar lebih dari 42 cm. Film DTF dan meja sablon umumnya lebih sempit, tanya vendor dulu.');
  } else out.push('Cetak sampai jahitan. Banyak vendor cuma bisa kalau dicetak sebelum kaos dijahit, tanya dulu.');
  if (e.type === 'image' && !e.vector) { const dpi = Math.round(e.px / (elW(e, geo(st)) / 2.54)); if (dpi < 150) out.push(`Gambar cuma ${dpi} dpi di ukuran ini, hasil cetak bisa pecah. Cari file yang lebih besar atau kecilkan desainnya.`); }
  const bk = BUKAAN[st.buka]; if (st.neck === 'polo' && bk.p && e.view === 'front' && !e.full) { const b = box(e, geo(st)); if (b.x < 1.8 && b.x + b.w > -1.8 && b.y < geo(st).neck + bk.p + .4) out.push('Kena ' + (bk.y || st.buka === 'dalam' ? 'jalur kancing' : bk.warna.toLowerCase()) + ' di tengah dada. Geser ke samping atau turunkan.'); }
  if (e.logo && e.tintMode === 'putih' && !e.tint && lum(isSleeve(e.view) ? st.color.sleeve : st.color.body) > .8) out.push('Tulisan logo putih tidak kelihatan di kaos terang. Centang Ganti warna tulisan putih.');
  const under = isSleeve(e.view) ? st.color.sleeve : st.color.body, c = e.type === 'image' ? e.tint && e.tintMode !== 'putih' && e.tint : e.color;
  if (c && !e.outline && Math.abs(lum(c) - lum(under)) < .12) out.push('Warna desain hampir sama dengan warna kaos, bisa tidak kelihatan.');
  return out;
}

const svgDoc = (defs, body, b, W, H) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${b.x} ${b.y} ${b.w} ${b.h}"><defs>${defs}</defs>${body}</svg>`;
const svgImg = s => loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s));

// Gambar satu tampak ke kanvas; (ox, oy) = letak titik 0,0 cm, s = piksel per cm.
async function drawView(ctx, st, view, ox, oy, s) {
  const p = garment(st, view, 'x', cahaya(view)), b0 = bounds(p.g, view), b = { x: b0.x - 1, y: b0.y - 1, w: b0.w + 2, h: b0.h + 2 }, W = Math.round(b.w * s), H = Math.round(b.h * s);
  const [base, over] = await Promise.all([svgImg(svgDoc(p.defs, p.base, b, W, H)), svgImg(svgDoc(p.defs, p.over, b, W, H))]);
  ctx.drawImage(base, ox + b.x * s, oy + b.y * s, b.w * s, b.h * s);
  for (const { e, m, clip } of placements(st, view, p.g)) {
    let c; try { c = (await renderEl({ ...e, w: elW(e, p.g) }, Math.min(s, 80))).canvas; } catch { continue; }
    const q = box(e, p.g);
    ctx.save(); ctx.translate(ox, oy); ctx.scale(s, s); ctx.clip(new Path2D(p.clips[clip])); ctx.transform(...m);
    ctx.translate(q.cx, q.y + q.h / 2); ctx.rotate((e.rot || 0) * Math.PI / 180);
    ctx.imageSmoothingQuality = 'high'; ctx.drawImage(c, -q.w / 2, -q.h / 2, q.w, q.h); ctx.restore();
  }
  ctx.drawImage(over, ox + b.x * s, oy + b.y * s, b.w * s, b.h * s);
  return p.g;
}

const fnt = (w, s) => `${w} ${s}px Poppins, Arial, sans-serif`;
async function mockupCanvas(st, views, bg) {
  await document.fonts.load(fnt(600, 20));
  const g = geo(st), bs = views.map(v => bounds(g, v)), H = Math.max(...bs.map(b => b.h)), total = bs.reduce((a, b) => a + b.w, 0) + (views.length - 1) * 4;
  const s = Math.min(3600 / (total + 8), 2400 / (H + 8)), c = mk((total + 8) * s, (H + 8) * s), x = c.getContext('2d');
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); }
  let X = 4;
  for (let i = 0; i < views.length; i++) { const b = bs[i]; await drawView(x, st, views[i], (X - b.x) * s, (4 - b.y + (H - b.h) / 2) * s, s); X += b.w + 4; }
  return c;
}

function clipText(x, s, w) { if (x.measureText(s).width <= w) return s; while (s && x.measureText(s + '…').width > w) s = s.slice(0, -1); return s + '…'; }
function wrap(x, s, w, max) { const out = []; let l = ''; for (const t of s.split(/\s+/)) { if (l && x.measureText(l + ' ' + t).width > w) { out.push(l); l = t; } else l = l ? l + ' ' + t : t; } if (l) out.push(l); if (out.length > max) { out.length = max; out[max - 1] = clipText(x, out[max - 1] + ' …', w); } return out; }
// Bayangan kain dari model 3D untuk gambar datar; kosong kalau 3D tidak tersedia.
const cahaya = v => (Kaos3D.ready && Kaos3D.flat(v)) || null;
const describe = e => e.type === 'text' ? '"' + e.text.replace(/\n/g, ' / ') + '"' : e.type === 'motif' ? 'Motif ' + MOTIF[e.motif][0].toLowerCase() : e.name;

// Lembar spek produksi A4 mendatar, 1754 x 1240 satuan digambar 2x (sekitar 300 dpi).
async function specCanvas(st) {
  await Promise.all([document.fonts.load(fnt(500, 20)), document.fonts.load(fnt(700, 20))]);
  const c = mk(3508, 2480), x = c.getContext('2d'); x.scale(2, 2);
  const ink = '#14252b', soft = '#51646b', blue = '#0e6e87', orange = '#c85a08', rule = '#c9d2d5';
  const T = (s, X, Y, w = 500, z = 15, col = ink, al = 'left') => { x.font = fnt(w, z); x.fillStyle = col; x.textAlign = al; x.textBaseline = 'alphabetic'; x.fillText(s, X, Y); };
  const LN = (a, b, d, e, col = rule, w = 1) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.lineTo(d, e); x.stroke(); };
  x.fillStyle = '#fff'; x.fillRect(0, 0, 1754, 1240);
  x.fillStyle = blue; x.fillRect(0, 0, 1754, 92);
  T(clipText((x.font = fnt(700, 32), x), st.name || 'Kaos tanpa nama', 760), 48, 58, 700, 32, '#fff');
  const g = geo(st), kerah = namaKerah(st);
  T(`${kerah}, lengan ${st.long ? 'panjang' : 'pendek'}, potongan ${st.fit}`, 1390, 40, 500, 16, '#fff', 'right');
  T(`Gambar memakai ukuran ${st.size}. ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}`, 1390, 64, 500, 16, '#fff', 'right');
  const lg = await loadImg(LOGO_XMPE); x.drawImage(lg, 1550, 12, 148, 148 * lg.naturalHeight / lg.naturalWidth);

  const cols = [{ v: 'front', X: 40, w: 560 }, { v: 'back', X: 610, w: 560 }, { v: 'right', X: 1190, w: 255 }, { v: 'left', X: 1460, w: 255 }];
  const top = 150, vh = 560, bf = bounds(g, 'front'), bs = bounds(g, 'right');
  const s1 = Math.min(560 / bf.w, vh / bf.h), s2 = Math.min(255 / bs.w, vh / bs.h);
  const num = new Map(st.els.map((e, i) => [e.id, i + 1]));
  for (const { v, X, w } of cols) {
    const s = isSleeve(v) ? s2 : s1, b = isSleeve(v) ? bs : bf, ox = X + w / 2, oy = top + (vh - b.h * s) / 2 - b.y * s;
    T(VIEWS[v], X + w / 2, 128, 700, 18, ink, 'center');
    await drawView(x, st, v, ox, oy, s);
    const r = refs(g, v);
    for (const e of st.els.filter(e => e.view === v)) {
      const q = box(e, g), L = ox + q.x * s, R = L + q.w * s, U = oy + q.y * s, D = U + q.h * s, M = (L + R) / 2;
      x.save(); x.setLineDash([5, 3]); x.strokeStyle = orange; x.lineWidth = 1.3; x.strokeRect(L, U, R - L, D - U); x.restore();
      const ry = oy + (e.anchor === 'top' ? r.top : r.bottom) * s, ey = e.anchor === 'top' ? U : D;
      if (e.y > .3) LN(M, ry, M, ey, orange, 1.3);
      const tag = (s1, cx, cy, fill, col, z = 13) => { x.font = fnt(700, z); const tw = x.measureText(s1).width + 10; x.fillStyle = fill; x.fillRect(cx - tw / 2, cy - z * .75, tw, z * 1.5); T(s1, cx, cy + z * .36, 700, z, col, 'center'); };
      if (e.y > 2.6) tag(cm(e.y), M, (ry + ey) / 2, '#fff', orange, 12);
      tag(`${num.get(e.id)}`, L, U, orange, '#fff', 15);
      tag(`${cm(q.w)} × ${cm(q.h)}`, M, e.anchor === 'top' ? D + 11 : U - 11, '#fff', ink, 12);
    }
  }
  T('Kiri dan kanan mengikuti badan pemakai. Semua angka dalam cm.', 40, 736, 500, 15, soft);

  let y = 772; const tw = 1130;
  const C = [40, 80, 330, 600, 740, 975];
  ['No', 'Posisi', 'Desain', 'Lebar × tinggi', 'Jarak', 'Teknik'].forEach((h, i) => T(h, C[i], y, 700, 15, blue));
  LN(40, y + 10, 40 + tw, y + 10, blue, 2);
  const rh = Math.min(44, 400 / Math.max(1, st.els.length)), fz = Math.min(15, rh * .42); y += 10;
  if (!st.els.length) T('Belum ada desain, kaos polos.', 40, y + 30, 500, 15, soft);
  st.els.forEach((e, i) => {
    const Y = y + rh * i, q = box(e, g), m = Y + rh / 2, cell = (s, k, w, dy = 0, wt = 500, col = ink) => { x.font = fnt(wt, fz); T(clipText(x, s, w), C[k], m + fz * .36 + dy, wt, fz, col); };
    cell(String(i + 1), 0, 30, 0, 700, orange); cell(posName(e), 1, 240); cell(describe(e), 2, 260);
    cell(`${cm(q.w)} × ${cm(q.h)}`, 3, 130, 0, 700);
    cell(`${cm(e.y)} ${anchorWord(e)}`, 4, 228, -fz * .6); cell(sideWord(e), 4, 228, fz * .62, 500, soft);
    cell((e.teknik || 'Belum dipilih') + (e.rot ? `, putar ${Math.round(e.rot)}°` : ''), 5, 195);
    LN(40, Y + rh, 40 + tw, Y + rh);
  });

  const sx = 1210; y = 772;
  const K = [['Ukuran', 0], ['Lebar', 90], ['Panjang', 175], ['Lengan', 270], ['Bukaan', 360], ['Jumlah', 500]];
  K.forEach(([h, d], i) => T(h, sx + d, y, 700, 15, blue, i === 5 ? 'right' : 'left')); LN(sx, y + 10, sx + 504, y + 10, blue, 2);
  let sum = 0; y += 10;
  SIZE_KEYS.forEach((k, i) => {
    const z = st.sizes[st.fit][k], Y = y + 25 + i * 27, q = +st.qty[k] || 0; sum += q; const w = k === st.size ? 700 : 500;
    [k, cm(z.w), cm(z.l), cm(st.long ? z.ls : z.s), cm(st.long ? z.lo : z.o)].forEach((s, j) => T(s, sx + K[j][1], Y - 5, w, 15));
    T(q ? String(q) : '-', sx + 500, Y - 5, w, 15, ink, 'right'); LN(sx, Y + 3, sx + 504, Y + 3);
  });
  y += 25 + 6 * 27; T('Total', sx, y, 700, 16); T(sum ? sum + ' pcs' : 'belum diisi', sx + 500, y, 700, 16, ink, 'right');
  y += 42; T('Warna', sx, y, 700, 15, blue);
  const wr = warna(st), daftar = [['Badan', wr.body], ['Lengan', wr.sleeve], ['Kerah', wr.rib], ...(st.cuff ? [['Karet', wr.cuff]] : []), ...(st.neck === 'polo' && BUKAAN[st.buka].warna ? [[BUKAAN[st.buka].warna, wr.plak]] : [])], rapat = daftar.length > 3, lb = rapat ? 504 / daftar.length : 170, kt = rapat ? 24 : 38, fs = rapat ? 12.5 : 14; daftar.forEach(([t, h], i) => { const X = sx + i * lb; x.fillStyle = h; x.fillRect(X, y + 12, kt, 38); x.strokeStyle = '#8b999e'; x.lineWidth = 1; x.strokeRect(X, y + 12, kt, 38); T(t, X + kt + 8, y + 28, 700, fs); T(h.toUpperCase(), X + kt + 8, y + 47, 500, fs, soft); });
  y += 88; T('Bahan', sx, y, 700, 15, blue); x.font = fnt(500, 15); T(clipText(x, st.bahan || 'belum diisi', 410), sx + 84, y);
  y += 28; T('Catatan', sx, y, 700, 15, blue); x.font = fnt(500, 15);
  wrap(x, (st.note || '-').replace(/\n/g, ' '), 415, 3).forEach((l, i) => T(l, sx + 84, y + i * 21));
  T('Ukuran kaos jadi biasanya meleset 1 sampai 2 cm. Warna di layar bisa beda dengan kain, minta contoh kain atau kode warna dari vendor.', 40, 1212, 500, 14, soft);
  return c;
}

const toBlob = (c, t, q) => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('Kanvas terlalu besar untuk browser ini')), t, q));

// PDF minimal: satu JPEG per halaman A4 mendatar.
async function pdf(pages) {
  const enc = new TextEncoder(), parts = []; let len = 0; const off = [];
  const put = d => { const b = typeof d === 'string' ? enc.encode(d) : d; parts.push(b); len += b.length; }, obj = (i, f) => { off[i] = len; put(i + ' 0 obj\n'); f(); put('\nendobj\n'); };
  const N = pages.length, PW = 841.89, PH = 595.28;
  put('%PDF-1.4\n');
  obj(1, () => put('<</Type/Catalog/Pages 2 0 R>>'));
  obj(2, () => put(`<</Type/Pages/Count ${N}/Kids[${pages.map((_, i) => 3 + i * 3 + ' 0 R').join(' ')}]>>`));
  for (let i = 0; i < N; i++) {
    const c = pages[i], j = new Uint8Array(await (await toBlob(c, 'image/jpeg', .93)).arrayBuffer()), k = Math.min(PW / c.width, PH / c.height), w = c.width * k, h = c.height * k;
    const s = `q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${((PW - w) / 2).toFixed(2)} ${((PH - h) / 2).toFixed(2)} cm /I Do Q`, a = 3 + i * 3;
    obj(a, () => put(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${PW} ${PH}]/Resources<</XObject<</I ${a + 2} 0 R>>>>/Contents ${a + 1} 0 R>>`));
    obj(a + 1, () => put(`<</Length ${s.length}>>stream\n${s}\nendstream`));
    obj(a + 2, () => { put(`<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.length}>>stream\n`); put(j); put('\nendstream'); });
  }
  const at = len, tot = 3 + N * 3;
  put(`xref\n0 ${tot}\n0000000000 65535 f \n` + off.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + `trailer<</Size ${tot}/Root 1 0 R>>\nstartxref\n${at}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}

// PNG transparan dengan penanda resolusi (pHYs), jadi terbuka pas ukuran cm-nya di aplikasi desain.
async function printPng(e, st) {
  const w = elW(e, geo(st)), { canvas: src } = await renderEl({ ...e, w }, 300 / 2.54);
  const W = Math.min(7000, Math.round(w / 2.54 * 300)), c = mk(W, W * e.h / w), x = c.getContext('2d');
  x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height);
  const a = new Uint8Array(await (await toBlob(c, 'image/png')).arrayBuffer()), ppm = Math.round(W / (w / 100));
  const k = new Uint8Array(21), v = new DataView(k.buffer); v.setUint32(0, 9); k.set([112, 72, 89, 115], 4); v.setUint32(8, ppm); v.setUint32(12, ppm); k[16] = 1;
  let crc = -1; for (let i = 4; i < 17; i++) { crc ^= k[i]; for (let j = 0; j < 8; j++) crc = crc >>> 1 ^ (crc & 1 ? 0xEDB88320 : 0); } v.setUint32(17, ~crc >>> 0);
  return new Blob([a.slice(0, 33), k, a.slice(33)], { type: 'image/png' });
}
