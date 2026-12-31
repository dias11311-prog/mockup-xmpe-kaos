{
const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const uid = () => Math.random().toString(36).slice(2, 9), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r1 = v => Math.round(v * 10) / 10;
const COLORS = [['Putih', '#ffffff'], ['Putih tulang', '#efe9dc'], ['Abu misty', '#b9bcbd'], ['Abu tua', '#55595c'], ['Hitam', '#17181a'], ['Navy', '#1b2a49'], ['Biru logo', '#169ebb'], ['Benhur', '#1d56b0'],
  ['Turkis', '#2fb5ac'], ['Hijau botol', '#0f4a38'], ['Army', '#59603c'], ['Kuning kunyit', '#e9a820'], ['Oren logo', '#e47f2f'], ['Merah cabai', '#c8202c'], ['Maroon', '#66182a'], ['Khaki', '#b79f7b']];
const TEKNIK = ['', 'DTF', 'Plastisol', 'Rubber', 'Polyflex', 'Bordir', 'Sublimasi'];

const logoEl = (s = st) => ({ type: 'image', name: 'Logo XMPE', src: LOGO_XMPE, sid: 'xmpe', px: 1400, logo: true, nobg: false, tint: lum(s.color.body) > .55 ? '#17252b' : '', tintMode: 'putih', ar: 1400 / 648 });
const blank = () => ({ v: 1, name: '', neck: 'o', kerah: 'lipat', buka: 'kancing2', fit: 'slim', long: false, cuff: false, color: { body: '#ffffff', sleeve: '#ffffff', rib: '#ffffff', cuff: '', plak: '' }, size: 'L', sizes: structuredClone(SIZE_DEFAULT), qty: {}, bahan: '', note: '', els: [] });
let st = blank(), view = 'front', sel = null, slot = 'dada-tengah', tab = '', leher = 'o', karet = { kaos: false, polo: true }, target = 'all', zoom = 1, pan = [0, 0], adding = '';
let past = [], future = [], last, mode = '3d', has3d = true;
const stage = $('#stage');

function put(slotId, props, ke = st) {
  const s = slotById[slotId], e = { id: uid(), slot: s.id, view: s.view, anchor: s.anchor, x: s.x, y: s.y, rot: 0, teknik: '', ...props };
  fit(e, s); ke.els.push(e); return e;
}
function fit(e, s) {
  e.slot = s.id; e.view = s.view; e.anchor = s.anchor; e.x = s.x; e.y = s.y;
  if (e.type === 'motif') { e.full = !!s.full; e.w = s.w; e.h = s.h; return; }
  e.full = false; const w = s.full ? 28 : s.w, k = Math.min(w / e.ar, s.h); if (s.full) e.y = 4;
  e.h = k; e.w = k * e.ar; if (e.type === 'text') e.fs = e.w / e.emw;
}
async function textEl(p, s = st) { const e = { type: 'text', text: 'TEKS', font: 'Poppins', color: lum(s.color.body) > .55 ? '#17252b' : '#ffffff', color2: '#e47f2f', outline: 0, curve: 0, fs: 4, ...p }; const b = await bitmap(e).p; e.ar = b.ratio; e.emw = b.emw; return e; }
const motifEl = p => ({ type: 'motif', motif: 'atap', color: '#e47f2f', color2: '#169ebb', ...p });

// Tiap contoh mengisi proyek kosong: [nama, isi, sudut foto di galeri, pengisi].
const satu = [[-.3, .06, 1]], dua = [[-.22, .06, 1], [Math.PI + .22, .06, 1]], warnai = (body, lain = body, cuff = '', plak = '') => ({ body, sleeve: lain, rib: lain, cuff, plak });
const TPL = {
  kantor: ['Kaos kantor', 'Logo di dada kiri, logo besar di punggung, tulisan di lengan', dua, async s => { s.color = warnai('#1b2a49'); put('dada-kiri', logoEl(s), s); put('punggung-atas', logoEl(s), s); put('left-tengah', await textEl({ text: 'PREMIER\nEAST' }, s), s); }],
  polo: ['Polo tiga warna', 'Badan oranye, lengan dan kerah hitam', satu, async s => { Object.assign(s, { neck: 'polo', cuff: true, color: warnai('#ee9a2b', '#1f2023', '#ee9a2b', '#1f2023') }); put('dada-kiri', logoEl(s), s); }],
  lapangan: ['Seragam lapangan', 'Lengan panjang, kerah shanghai, resleting', satu, async s => { Object.assign(s, { neck: 'polo', kerah: 'berdiri', buka: 'zip', long: true, color: warnai('#0f4a38') }); put('dada-kiri', logoEl(s), s); }],
  minimal: ['Logo saja', 'Logo kecil di dada kiri dan tengkuk', satu, async s => { put('dada-kiri', logoEl(s), s); put('tengkuk', logoEl(s), s); }],
  acara: ['Kaos acara', 'Tulisan besar di depan, tulisan panitia di punggung', dua, async s => { s.color = warnai('#66182a'); put('depan-tengah', await textEl({ text: 'FAMILY\nGATHERING', font: 'Anton' }, s), s); put('depan-bawah', await textEl({ text: 'XMPE 2027', font: 'Oswald', color: '#e9a820' }, s), s); put('punggung-atas', await textEl({ text: 'PANITIA', font: 'Anton' }, s), s); put('right-tengah', logoEl(s), s); }],
  polos: ['Kaos polos', 'Mulai dari kosong', satu, async () => { }]
};
async function isiContoh(t, dasar = {}) { const { neck, kerah, buka, long, cuff, color } = blank(), s = { ...blank(), ...dasar, neck, kerah, buka, long, cuff, color, els: [] }; await TPL[t][3](s); return s; }
async function pakaiContoh(t) { st = await isiContoh(t, st); sel = null; adding = ''; target = 'all'; slot = 'dada-tengah'; tab = t === 'polos' ? 'desain' : ''; setView('front'); commit(); all(); if (t !== 'polos') toast('Klik desain di kaos untuk mengubahnya.'); }

// Foto galeri diambil dari kaos 3D yang sama, sekali saja per kunjungan.
const foto = {};
async function fotoContoh() {
  for (const t in TPL) {
    const at = $(`[data-t=${t}] .foto`); if (!at) return; if (foto[t]) { at.replaceChildren(foto[t]); continue; }
    try {
      const s = await isiContoh(t); await Promise.all(s.els.map(e => bitmap(e).p)); if (has3d) await Kaos3D.loaded(); await new Promise(requestAnimationFrame);
      if (has3d) { Kaos3D.build(s); foto[t] = Kaos3D.shots(TPL[t][2], 440, 480, ''); Kaos3D.build(st); Kaos3D.paint(st, mark()); }
      else foto[t] = await mockupCanvas(s, TPL[t][2].length > 1 ? ['front', 'back'] : ['front'], '');
      $(`[data-t=${t}] .foto`)?.replaceChildren(foto[t]);
    } catch { at.textContent = 'Gambar contoh gagal dimuat'; }
  }
  base(); thumbs();
}
function galeri() {
  dlg.className = 'gal';
  dlg.innerHTML = `<div class="kepala"><h2 id="dlgT">Mau bikin kaos apa?</h2><button data-x="close">Tutup</button></div><p class="hint">Pilih yang paling mirip, lalu ganti warna, logo, dan tulisannya.${st.els.length ? ' Desain sekarang diganti, tapi bisa dikembalikan lewat Urungkan.' : ''}</p>
    <div class="kartu">${Object.entries(TPL).map(([k, t]) => `<button data-t="${k}"${t[2].length > 1 ? ' class="lebar"' : ''}><span class="foto" aria-hidden="true">Memuat...</span><span class="ket">${t[0]}<small>${t[1]}</small></span></button>`).join('')}</div>`;
  if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; $('.kartu button').focus(); fotoContoh();
}

// ---------- riwayat dan penyimpanan ----------
const snap = () => ({ ...st, color: { ...st.color }, sizes: structuredClone(st.sizes), qty: { ...st.qty }, els: st.els.map(e => ({ ...e })) });
const sig = s => JSON.stringify(s, (k, v) => k === 'src' ? undefined : v);
function commit() { const s = snap(), k = sig(s); if (last && k === last.k) return; if (last) { past.push(last); if (past.length > 80) past.shift(); } future = []; last = { s, k }; btns(); saveSoon(); }
function travel(from, to) { if (!from.length) return; to.push(last); last = from.pop(); st = last.s; st = snap(); if (!st.els.some(e => e.id === sel)) sel = null; $('#name').value = st.name; btns(); saveSoon(); all(); }
function btns() { $('#undo').disabled = !past.length; $('#redo').disabled = !future.length; }
const idb = () => new Promise((ok, no) => { const r = indexedDB.open('mockup-xmpe', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function store(val) { const d = await idb(); return new Promise((ok, no) => { const t = d.transaction('kv', val ? 'readwrite' : 'readonly'), q = val ? t.objectStore('kv').put(val, 'proyek') : t.objectStore('kv').get('proyek'); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); }
let saveT, warned; function saveSoon() { clearTimeout(saveT); saveT = setTimeout(save, 500); }
const save = () => store(snap()).catch(() => { if (!warned) { warned = 1; toast('Browser ini tidak bisa menyimpan otomatis. Pakai Proyek, Simpan file proyek.'); } });
addEventListener('visibilitychange', () => { if (document.hidden && last) { clearTimeout(saveT); save(); } });

// Membersihkan data dari file atau penyimpanan lama sebelum dipakai.
function clean(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.els)) throw new Error('Bukan file proyek Mockup XMPE');
  const b = blank(), hex = (v, f) => /^#[0-9a-f]{6}$/i.test(v) ? v : f, num = (v, f) => Number.isFinite(+v) && v !== '' && v !== null ? +v : f, str = (v, m) => String(v ?? '').slice(0, m);
  const o = { ...b, name: str(d.name, 60), neck: ['o', 'v', 'polo'].includes(d.neck) ? d.neck : 'o', kerah: Object.hasOwn(KERAH, d.kerah) ? d.kerah : 'lipat', buka: Object.hasOwn(BUKAAN, d.buka) ? d.buka : 'kancing2', fit: Object.hasOwn(SIZE_DEFAULT, d.fit) ? d.fit : 'reguler', long: !!d.long, cuff: d.cuff === undefined ? d.neck === 'polo' : !!d.cuff, size: SIZE_KEYS.includes(d.size) ? d.size : 'L', bahan: str(d.bahan, 120), note: str(d.note, 600) };
  for (const k in b.color) o.color[k] = hex(d.color?.[k], b.color[k]);
  for (const f in b.sizes) for (const k of SIZE_KEYS) for (const q in b.sizes[f][k]) o.sizes[f][k][q] = clamp(num(d.sizes?.[f]?.[k]?.[q], b.sizes[f][k][q]), 5, 130);
  for (const k of SIZE_KEYS) { const q = Math.floor(num(d.qty?.[k], 0)); if (q > 0) o.qty[k] = q; }
  o.els = d.els.filter(e => e && VIEWS[e.view] && ['image', 'text', 'motif'].includes(e.type)).map(e => {
    const x = { id: uid(), type: e.type, view: e.view, slot: slotById[e.slot]?.view === e.view ? e.slot : '', anchor: e.anchor === 'bottom' ? 'bottom' : 'top', x: num(e.x, 0), y: num(e.y, 5), w: clamp(num(e.w, 10), .5, 120), h: clamp(num(e.h, 10), .5, 120), rot: num(e.rot, 0), full: !!e.full, teknik: TEKNIK.includes(e.teknik) ? e.teknik : '', ar: num(e.ar, 1) };
    if (e.type === 'image') { const src = e.logo ? LOGO_XMPE : String(e.src || ''); if (!/^data:image\/(png|jpeg|webp|gif|svg\+xml)[;,]/.test(src)) return null; Object.assign(x, { src, logo: !!e.logo, sid: e.logo ? 'xmpe' : uid(), name: str(e.name, 80), px: num(e.px, 1000), vector: !!e.vector, nobg: !!e.nobg, tint: hex(e.tint, ''), tintMode: e.tintMode === 'putih' ? 'putih' : 'semua' }); }
    else { x.color = hex(e.color, '#ffffff'); x.color2 = hex(e.color2, '#169ebb'); }
    if (e.type === 'motif') x.motif = Object.hasOwn(MOTIF, e.motif) ? e.motif : 'garis';
    if (e.type === 'text') Object.assign(x, { text: str(e.text, 200), font: FONTS.some(f => f[0] === e.font) ? e.font : 'Poppins', outline: clamp(num(e.outline, 0), 0, 12), curve: clamp(num(e.curve, 0), -100, 100), fs: clamp(num(e.fs, 3), .3, 60), emw: num(e.emw, 1) });
    return x;
  }).filter(Boolean);
  return o;
}

// ---------- kanvas ----------
const cv = $('#cv'); let S = 10, vb = [0, 0, 1, 1], G = geo(st);
const cur = () => st.els.find(e => e.id === sel);
function layout() {
  const r = cv.getBoundingClientRect(), small = innerWidth <= 860, b = bounds(G, view), R = 24, padB = 14, padT = 64, w = Math.max(50, r.width - R - (small ? 160 : 210)), h = Math.max(50, r.height - R - padB - padT);
  S = Math.min(w / b.w, h / b.h) * zoom;
  const cx = b.x + b.w / 2 + pan[0], cy = b.y + b.h / 2 + pan[1];
  vb = [cx - (r.width + R - (small ? 76 : 0)) / 2 / S, cy - (R + padT + h / 2) / S, r.width / S, r.height / S];
  cv.setAttribute('viewBox', vb.map(n).join(' '));
}
const artSvg = (v, id, g) => placements(st, v, g).map(({ e, m, clip }) => {
  const b = bitmap(elW(e, g) === e.w ? e : { ...e, w: elW(e, g) }), q = box(e, g), at = `transform="matrix(${m.map(n).join(' ')})"`, own = e.view === v;
  if (!b.ready) { if (!b.wait && !b.error) { b.wait = 1; b.p.then(() => { b.wait = 0; art(); thumbs(); }); } }
  const rot = e.rot ? ` transform="rotate(${n(e.rot)} ${n(q.cx)} ${n(q.y + q.h / 2)})"` : '', c = clip === 'body' ? 'bodyc' : isSleeve(v) ? 'sleeve' : (v === 'front') === (clip === 'right') ? 'sl' : 'sr';
  const cp = isSleeve(v) && v === 'left' ? id + 'flip' : id + c;
  return `<g clip-path="url(#${cp})"><g ${at}><g${rot}>${b.ready ? `<image href="${b.url}" x="${n(q.x)}" y="${n(q.y)}" width="${n(q.w)}" height="${n(q.h)}" preserveAspectRatio="none"${own ? ` data-el="${e.id}"` : ` data-jump="${e.view}" style="cursor:pointer"`}/>` : `<rect x="${n(q.x)}" y="${n(q.y)}" width="${n(q.w)}" height="${n(q.h)}" fill="#fff" opacity=".35"${own ? ` data-el="${e.id}"` : ''}/>`}</g></g></g>`;
}).join('');
const flipClip = (p, v, id) => v === 'left' ? `<clipPath id="${id}flip"><path d="${p.clips.left}" transform="scale(-1 1)"/></clipPath>` : '';

function base() { G = geo(st); if (has3d) Kaos3D.build(st); const p = garment(st, view, 'm', cahaya(view)); $('#gBase').innerHTML = `<defs>${p.defs}${flipClip(p, view, 'm')}</defs>${p.base}`; $('#gOver').innerHTML = `<g pointer-events="none">${p.over}</g>`; layout(); art(); }
function art() { if (mode === '2d') $('#gArt').innerHTML = artSvg(view, 'm', G); ui(true); }
// Penanda di kaos 3D: desain terpilih, atau posisi yang akan diisi.
function mark() { const e = cur(), s = slotById[slot]; return e ? { view: e.view, box: box(e, G), rot: e.rot } : tab === 'desain' && s && !st.els.some(q => q.slot === s.id) ? { view: s.view, box: box({ ...s, type: 'motif' }, G), slot: true } : null; }
let p3 = 0; function paint3() { if (!has3d || p3) return; p3 = requestAnimationFrame(() => { p3 = 0; if (mode === '3d') Kaos3D.paint(st, mark()); }); }

let guide = [];
function ui() {
  if (mode === '3d') return paint3();
  const px = 1 / S, e = cur(), [vx, vy, vw, vh] = vb, r = refs(G, view), out = [], T = (s, x, y, o = '') => `<text x="${n(x)}" y="${n(y)}" font-size="${n(13 * px)}" ${o}>${esc(s)}</text>`;
  const L = (x1, y1, x2, y2, c = '#b04c04', w = 1.4, d = '') => `<path d="M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}" stroke="${c}" stroke-width="${n(w * px)}" fill="none"${d ? ` stroke-dasharray="${n(d * px)}"` : ''}/>`;
  const tag = (s, x, y) => { const w = (s.length * 7.6 + 12) * px, h = 20 * px; x = clamp(x, vx + 26 * px + w / 2, vx + vw - w / 2 - 4 * px); y = clamp(y, vy + 36 * px, vy + vh - 12 * px); return `<rect x="${n(x - w / 2)}" y="${n(y - h / 2)}" width="${n(w)}" height="${n(h)}" rx="${n(3 * px)}" fill="#fff"/>` + T(s, x, y + 4.6 * px, 'text-anchor="middle" fill="#8a3a02"'); };
  if (isSleeve(view)) out.push(T(view === 'right' ? 'sisi depan →' : '← sisi depan', (view === 'right' ? 1 : -1) * 19, vy + 44 * px, 'text-anchor="middle" fill="#3b4a50"'));
  $('#gSlot').innerHTML = '';
  if (!e && slot && tab === 'desain') {
    const s = slotById[slot]; if (s.view === view && !st.els.some(q => q.slot === s.id)) { const b = box({ ...s, type: 'motif' }, G); $('#gSlot').innerHTML = `<rect data-slot="1" style="cursor:pointer" x="${n(b.x)}" y="${n(b.y)}" width="${n(b.w)}" height="${n(b.h)}" fill="#e47f2f" fill-opacity=".14" stroke="#e47f2f" stroke-width="${n(2 * px)}" stroke-dasharray="${n(6 * px)} ${n(4 * px)}"/>`; }
  }
  for (const v of guide) out.push(v === 'c' ? L(0, r.top - 4, 0, r.bottom + 1, '#0e6e87', 1.5, 5) : L(v, vy, v, vy + vh, '#0e6e87', 1.5, 5));
  if (e && e.view === view) {
    const b = box(e, G), cy = b.y + b.h / 2, o = 9 * px, bx = b.x + b.w, by = b.y + b.h;
    const line = e.anchor === 'top' ? r.top : r.bottom, edge = e.anchor === 'top' ? b.y : by;
    if (e.y > .2) { out.push(L(b.cx, line, b.cx, edge), L(b.cx - o, line, b.cx + o, line), L(b.cx - o, edge, b.cx + o, edge)); }
    if (Math.abs(b.cx) > .3 && !e.full) { const y = e.anchor === 'top' ? by + 20 * px : b.y - 20 * px; out.push(L(0, y, b.cx, y), L(0, y - o, 0, y + o), L(b.cx, y - o / 2, b.cx, y + o / 2)); }
    const pad = Math.min(b.w, b.h) * S < 50 ? 13 * px : 0;
    out.push(`<g transform="rotate(${n(e.rot)} ${n(b.cx)} ${n(cy)})"><rect x="${n(b.x)}" y="${n(b.y)}" width="${n(b.w)}" height="${n(b.h)}" fill="none" stroke="#e47f2f" stroke-width="${n(2 * px)}" pointer-events="none"/>`);
    const H = (h, x, y, l) => `<g data-h="${h}"><title>${l}</title><circle cx="${n(x)}" cy="${n(y)}" r="${n(18 * px)}" fill="transparent"/><circle cx="${n(x)}" cy="${n(y)}" r="${n(6.5 * px)}" fill="${h === 'r' ? '#e47f2f' : '#fff'}" stroke="#b04c04" stroke-width="${n(2 * px)}"/></g>`;
    if (!e.full) { out.push([[b.x - pad, b.y - pad], [bx + pad, b.y - pad], [b.x - pad, by + pad], [bx + pad, by + pad]].map(([x, y]) => H('s', x, y, 'Ubah ukuran')).join('')); out.push(L(bx + 4 * px, cy, bx + 34 * px, cy) + H('r', bx + 38 * px, cy, 'Putar')); }
    if (e.type === 'motif') { if (!e.full) out.push(H('x', b.x, cy, 'Ubah lebar')); out.push(H('y', b.cx, e.anchor === 'top' ? by : b.y, 'Ubah tinggi')); }
    out.push('</g>');
    out.push(tag(`${cm(b.w)} × ${cm(b.h)} cm`, b.cx, e.anchor === 'top' ? by + (Math.abs(b.cx) > .3 && !e.full ? 42 : 24) * px : b.y - (Math.abs(b.cx) > .3 && !e.full ? 42 : 24) * px));
    if (e.y > .2) out.push(tag(cm(e.y) + ' cm', b.cx, (line + edge) / 2));
    if (Math.abs(b.cx) * S > 62 && !e.full) out.push(tag(cm(Math.abs(b.cx)) + ' cm', b.cx / 2, e.anchor === 'top' ? by + 20 * px : b.y - 20 * px));
  }
  // Pita ukur: nol di garis tengah dan di garis kerah atau jahitan bahu.
  const Rw = 24 * px, step = S > 26 ? 1 : S > 9 ? 5 : 10, sub = S > 26 ? .5 : S > 5 ? 1 : 5; let tk = '', nums = '';
  for (let x = Math.ceil(vx / sub) * sub; x < vx + vw; x += sub) { const big = Math.abs(x / step - Math.round(x / step)) < 1e-6; tk += `M${n(x)} ${n(vy + Rw)}V${n(vy + Rw - (big ? 9 : 5) * px)}`; if (big && x > vx + Rw * 1.6) nums += `<text x="${n(x)}" y="${n(vy + 12 * px)}" font-size="${n(11 * px)}" text-anchor="middle" fill="#14252b">${Math.abs(Math.round(x))}</text>`; }
  for (let y = Math.ceil((vy - r.top) / sub) * sub; y + r.top < vy + vh; y += sub) { const big = Math.abs(y / step - Math.round(y / step)) < 1e-6, Y = y + r.top; tk += `M${n(vx + Rw)} ${n(Y)}H${n(vx + Rw - (big ? 9 : 5) * px)}`; if (big && Y > vy + Rw * 1.6) nums += `<text transform="translate(${n(vx + 11 * px)} ${n(Y)}) rotate(-90)" font-size="${n(11 * px)}" text-anchor="middle" fill="#14252b">${Math.round(y)}</text>`; }
  out.push(`<g pointer-events="none"><path d="M${n(vx)} ${n(vy)}h${n(vw)}v${n(Rw)}H${n(vx + Rw)}V${n(vy + vh)}H${n(vx)}Z" fill="#f6c453"/><path d="${tk}" stroke="#14252b" stroke-width="${n(px)}"/>${nums}<rect x="${n(vx)}" y="${n(vy)}" width="${n(Rw)}" height="${n(Rw)}" fill="#f6c453"/><text x="${n(vx + Rw / 2)}" y="${n(vy + 15 * px)}" font-size="${n(11 * px)}" text-anchor="middle" fill="#14252b">cm</text></g>`);
  $('#gUi').innerHTML = out.join('');
}
let thT; function thumbs() { clearTimeout(thT); thT = setTimeout(() => { $('#views').innerHTML = Object.entries(VIEWS).map(([v, l]) => { const p = garment(st, v, 't' + v, mode === '2d' && cahaya(v)), b = bounds(p.g, v), pendek = l.replace('Lengan k', 'K'); return `<button data-v="${v}" aria-label="${l}" aria-pressed="${v === view}">${has3d && mode === '3d' ? '<canvas width="192" height="120" aria-hidden="true"></canvas>' + pendek + '</button>' : `<svg aria-hidden="true" viewBox="${n(b.x)} ${n(b.y)} ${n(b.w)} ${n(b.h)}"><defs>${p.defs}${flipClip(p, v, 't' + v)}</defs>${p.base}${artSvg(v, 't' + v, p.g)}${p.over}</svg>${pendek}</button>`}`; }).join(''); document.querySelectorAll('#views canvas').forEach(c => c.offsetParent && Kaos3D.thumb(c.parentElement.dataset.v, c)); }, mode === '3d' ? 300 : 90); }
function setView(v, still) { if (mode === '3d' && !still) Kaos3D.face(v, 0); if (v !== view) { view = v; zoom = 1; pan = [0, 0]; } if (cur()?.view !== v) sel = null; if (slotById[slot]?.view !== v) slot = SLOTS.find(s => s.view === v).id; adding = ''; base(); thumbs(); panel(); }

// ---------- geser, ukur, putar ----------
const pt = ev => { const r = cv.getBoundingClientRect(); return [vb[0] + (ev.clientX - r.left) / S, vb[1] + (ev.clientY - r.top) / S]; };
let drag = null; const ptrs = new Map(); let pinch = null;
cv.addEventListener('pointerdown', ev => {
  if (ev.button) return;
  ptrs.set(ev.pointerId, [ev.clientX, ev.clientY]); cv.setPointerCapture(ev.pointerId);
  if (ptrs.size === 2) { drag = null; guide = []; const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: zoom }; return; }
  const t = ev.target, h = t.closest('[data-h]')?.dataset.h, id = t.dataset.el, p = pt(ev);
  if (h) drag = { k: h, p, o: { ...cur() }, b: box(cur(), G) };
  else if (id) { if (sel !== id) { sel = id; if (tab) tab = 'desain'; adding = ''; panel(); } drag = { k: 'm', p, o: { ...cur() } }; ui(); }
  else if (t.dataset.jump) { setView(t.dataset.jump); return; }
  else if (t.dataset.slot) { pick('image'); return; }
  else { drag = { k: 'pan', c: [ev.clientX, ev.clientY], pan: [...pan], moved: 0 }; }
});
cv.addEventListener('pointermove', ev => {
  if (!ptrs.has(ev.pointerId)) return; ptrs.set(ev.pointerId, [ev.clientX, ev.clientY]);
  if (pinch && ptrs.size === 2) { const [a, b] = [...ptrs.values()]; setZoom(pinch.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d); return; }
  if (!drag) return;
  if (drag.k === 'pan') { const dx = ev.clientX - drag.c[0], dy = ev.clientY - drag.c[1]; if (Math.hypot(dx, dy) > 5) drag.moved = 1; if (drag.moved && zoom > 1) { pan = [drag.pan[0] - dx / S, drag.pan[1] - dy / S]; layout(); ui(); } return; }
  const e = cur(), p = pt(ev), { o, b } = drag, dx = p[0] - drag.p[0], dy = p[1] - drag.p[1]; if (!e) return;
  if (drag.k === 'm') {
    if (!drag.go && Math.hypot(dx, dy) * S < 4) return; drag.go = 1; guide = [];
    if (!e.full) {
      e.x = r1(o.x + dx);
      if (!ev.altKey) { const tol = 8 / S, others = [0, ...st.els.filter(q => q !== e && q.view === view && !q.full).flatMap(q => [q.x, -q.x])]; const hit = others.find(x => Math.abs(e.x - x) < tol); if (hit !== undefined) { e.x = hit; guide = [hit === 0 ? 'c' : hit]; } }
      e.x = clamp(e.x, -45, 45);
    }
    e.y = clamp(r1(o.y + (e.anchor === 'top' ? dy : -dy)), -8, 90); if (e.full && !ev.altKey && Math.abs(e.y) < .8) e.y = 0;
  } else if (drag.k === 'r') { let a = Math.atan2(p[1] - b.y - b.h / 2, p[0] - b.cx) * 180 / Math.PI; if (!ev.altKey) { const q = Math.round(a / 45) * 45; if (Math.abs(a - q) < 4) a = q; } e.rot = Math.round(a); }
  else {
    const c = [b.cx, b.y + b.h / 2];
    if (drag.k === 's') { const k = clamp(Math.hypot(p[0] - c[0], p[1] - c[1]) / Math.max(.1, Math.hypot(drag.p[0] - c[0], drag.p[1] - c[1])), .02, 60); resize(e, o, o.w * k); }
    if (drag.k === 'x') e.w = clamp(r1(2 * Math.abs(p[0] - c[0])), 1, 100);
    if (drag.k === 'y') e.h = clamp(r1(o.h + (e.anchor === 'top' ? dy : -dy)), 1, 90);
  }
  art(); fill();
});
function resize(e, o, w) { w = clamp(r1(w), 1, 100); const k = w / o.w; e.w = w; e.h = o.h * k; e.y = r1(o.y + (o.h - e.h) / 2); if (e.type === 'text') e.fs = o.fs * k; }
const end = ev => {
  ptrs.delete(ev.pointerId); if (ptrs.size < 2) pinch = null; if (!drag) return; const d = drag; drag = null; guide = [];
  if (d.k === 'pan') { if (!d.moved && ev.type === 'pointerup' && sel) { sel = null; panel(); } ui(); return; }
  if (d.k === 'm' && !d.go) { if (tab !== 'desain') { tab = 'desain'; panel(); } return; } art(); thumbs(); commit(); warnBox(); list();
};
cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
function setZoom(z) { if (mode === '3d') { Kaos3D.o.tz = clamp(z, .7, 3.2); zoom = Kaos3D.o.tz; return; } zoom = clamp(z, 1, 6); if (zoom === 1) pan = [0, 0]; layout(); ui(); }
cv.addEventListener('wheel', ev => { ev.preventDefault(); setZoom(zoom * (ev.deltaY < 0 ? 1.12 : 1 / 1.12)); }, { passive: false });
$('#zi').onclick = () => { const e = cur(); if (mode === '2d' && e && zoom === 1) { const b = box(e, G), q = bounds(G, view); pan = [(b.cx - q.x - q.w / 2) * .8, (b.y + b.h / 2 - q.y - q.h / 2) * .8]; } setZoom(zoom * 1.4); };
$('#zo').onclick = () => setZoom(zoom / 1.4); $('#zf').onclick = () => { if (mode === '3d') Kaos3D.face(view); pan = [0, 0]; setZoom(1); };
let keyT;
addEventListener('keydown', ev => {
  const typing = ev.target.matches('input,textarea,select'), mod = ev.ctrlKey || ev.metaKey, k = ev.key.toLowerCase();
  if ($('#dlg').open) return;
  if (mod && !typing && k === 'z') { ev.preventDefault(); ev.shiftKey ? travel(future, past) : travel(past, future); return; }
  if (mod && !typing && k === 'y') { ev.preventDefault(); travel(future, past); return; }
  if (k === 'escape' && tab && !cur()) { tutup(); return; }
  const e = cur(); if (!e || typing) return;
  if (mod && k === 'd') { ev.preventDefault(); dup(e); }
  else if (k === 'delete' || k === 'backspace') { ev.preventDefault(); del(e.id); }
  else if (k === 'escape') { sel = null; ui(); panel(); }
  else if (k.startsWith('arrow') && (ev.target === cv || ev.target === c3)) {
    ev.preventDefault(); const q = ev.shiftKey ? 1 : .1, up = e.anchor === 'top' ? 1 : -1;
    if (k === 'arrowleft' && !e.full) e.x = r1(e.x - q); if (k === 'arrowright' && !e.full) e.x = r1(e.x + q); if (k === 'arrowup') e.y = r1(e.y - q * up); if (k === 'arrowdown') e.y = r1(e.y + q * up);
    art(); fill(); clearTimeout(keyT); keyT = setTimeout(() => { commit(); thumbs(); warnBox(); }, 350);
  }
});
function del(id) { st.els = st.els.filter(e => e.id !== id); if (sel === id) sel = null; commit(); art(); thumbs(); panel(); toast('Desain dihapus. Bisa dikembalikan lewat Urungkan.'); }
function dup(e) { const c = { ...e, id: uid(), slot: '' }; c.y = r1(c.y + 2); st.els.push(c); sel = c.id; commit(); art(); thumbs(); panel(); }

// ---------- panel ----------
const TABS = { warna: 'Warna', kaos: 'Model', desain: 'Desain', ukuran: 'Ukuran' };
const num = (k, l, u = 'cm', step = .5, extra = '') => `<label class="f"><span>${l}</span><span class="unit"><input type="number" id="i-${k}" data-k="${k}" step="${step}" inputmode="decimal" ${extra}><i>${u}</i></span></label>`;
const seg = (k, v, o) => `<div class="row seg">${o.map(([a, l]) => `<button data-set="${k}" data-val="${a}" aria-pressed="${String(v) === String(a)}">${l}</button>`).join('')}</div>`;
const swatch = (attr, v) => `<div class="sw">${COLORS.map(([l, h]) => `<button ${attr} data-hex="${h}" style="background:${h}" title="${l}" aria-label="${l}" aria-pressed="${h === v}"></button>`).join('')}</div>`;

function warnaHtml() {
  const bagian = [['all', 'Semua'], ['body', 'Badan'], ['sleeve', 'Lengan'], ['rib', st.neck === 'polo' ? 'Kerah' : 'Leher'], ...(st.cuff ? [['cuff', 'Karet']] : []), ...(st.neck === 'polo' && BUKAAN[st.buka].warna ? [['plak', BUKAAN[st.buka].warna]] : [])];
  if (!bagian.some(b => b[0] === target)) target = 'all'; const col = target === 'all' ? st.color.body : warna(st)[target];
  return `<div class="row seg${bagian.length > 4 ? ' tiga' : ''}">${bagian.map(([a, l]) => `<button data-target="${a}" aria-pressed="${target === a}">${l}</button>`).join('')}</div>
      <p id="colname">${COLORS.find(c => c[1] === col)?.[0] || col}</p>${swatch('data-col', col)}
      <label class="f" style="margin-top:18px"><span>Warna lain</span><input type="color" id="i-col" value="${col}"></label>`;
}
function modelHtml() {
  const polo = st.neck === 'polo', segs = (k, o, kls) => seg(k, st[k], o).replace('row seg', 'row seg ' + kls); if (!polo) leher = st.neck;
  return `<h2>${polo ? 'Kerah' : 'Leher'}</h2>
      ${polo ? segs('kerah', Object.entries(KERAH).map(([k, l]) => [k, bukaIcon({ kerah: k }) + l]), 'dua') : seg('neck', st.neck, [['o', neckIcon('o') + 'O-neck'], ['v', neckIcon('v') + 'V-neck']])}
      <button class="tgl" role="switch" aria-checked="${polo}" data-kerah="1">${neckIcon('polo')}<span>Kaos berkerah<small>${polo ? namaKerah(st) : 'Polo atau shanghai'}</small></span><i aria-hidden="true"></i></button>
      ${polo ? `<h2>Bukaan depan</h2>${segs('buka', Object.entries(BUKAAN).map(([k, b]) => [k, bukaIcon({ buka: k }) + b.nama]), 'tiga')}` : ''}
      <h2>Lengan</h2>${seg('long', st.long, [['false', 'Pendek'], ['true', 'Panjang']])}
      <button class="tgl" role="switch" aria-checked="${st.cuff}" data-karet="1">${karetIcon}<span>Karet lengan<small>${st.cuff ? 'Ujungnya pakai rib' : 'Ujungnya jahit biasa'}</small></span><i aria-hidden="true"></i></button>
      <h2>Potongan</h2>${seg('fit', st.fit, [['slim', 'Slim'], ['reguler', 'Reguler'], ['oversize', 'Oversize']])}
      <h2>Ukuran di layar</h2>${seg('size', st.size, SIZE_KEYS.map(k => [k, k]))}<p class="hint" style="margin-top:10px">${sizeLine()}</p>`;
}

// Bar alat: tiap tombol menunjukkan keadaan kaos sekarang (warna, model, jumlah desain, ukuran).
const warnaIcon = () => { const c = warna(st); return `<svg viewBox="-26 -4 52 34" aria-hidden="true"><path d="M-26 0H0V30H-26Z" fill="${c.body}"/><path d="M0 0H26V30H0Z" fill="${c.sleeve}"/></svg>`; };
function bar() {
  const isi = { warna: warnaIcon(), kaos: neckIcon(st.neck), desain: `<b>${st.els.length || '+'}</b>`, ukuran: `<b>${st.size}</b>` };
  if (!$('#bar').children.length) $('#bar').innerHTML = Object.entries(TABS).map(([k, l]) => `<button data-tab="${k}" id="t-${k}" aria-controls="sheet"><span class="kini" aria-hidden="true"></span>${l}</button>`).join('');
  for (const k in TABS) { const b = $('#t-' + k); b.setAttribute('aria-expanded', k === tab); b.firstChild.innerHTML = isi[k]; }
}
function tutup() { const t = tab; tab = ''; sel = null; adding = ''; panel(); ui(); $('#t-' + t)?.focus({ preventScroll: true }); }

function panel() {
  bar(); $('#sheet').hidden = !tab; stage.classList.toggle('buka', !!tab);
  const P = $('#panel'), e = cur(); if (!tab) { P.innerHTML = ''; return; }
  $('#ptitle').textContent = tab === 'desain' ? e ? 'Ubah desain' : 'Tambah desain' : TABS[tab];
  if (tab === 'warna') P.innerHTML = warnaHtml();
  else if (tab === 'kaos') {
    P.innerHTML = modelHtml();
  } else if (tab === 'ukuran') {
    const L = st.long, F = [['w', 'Lebar'], ['l', 'Panjang'], [L ? 'ls' : 's', 'Lengan'], [L ? 'lo' : 'o', 'Bukaan']];
    P.innerHTML = `<h2>Ukuran kaos dan jumlah pesanan</h2><p class="hint">Angka awal adalah perkiraan rata-rata, bukan standar resmi. Ganti sesuai size chart vendor. Lebar diukur ketiak ke ketiak, panjang dari bahu sampai bawah, semuanya cm.</p>
      <table><thead><tr><th scope="col">Lihat</th>${F.map(f => `<th scope="col">${f[1]}</th>`).join('')}<th scope="col">Jumlah</th></tr></thead><tbody>${SIZE_KEYS.map(k => `<tr><td><button data-set="size" data-val="${k}" aria-pressed="${k === st.size}">${k}</button></td>${F.map(([q, l]) => `<td><input type="number" step=".5" min="5" max="130" id="z-${k}-${q}" data-z="${k}.${q}" value="${st.sizes[st.fit][k][q]}" aria-label="${l} ukuran ${k}"></td>`).join('')}<td><input type="number" min="0" step="1" id="q-${k}" data-q="${k}" value="${st.qty[k] || ''}" placeholder="0" aria-label="Jumlah ukuran ${k}"></td></tr>`).join('')}</tbody><tfoot><tr><td colspan="5">Total</td><td id="tot">${total()}</td></tr></tfoot></table>
      <button id="zreset" style="margin-top:12px">Kembalikan ukuran awal</button>
      <h2>Untuk vendor</h2><label class="f"><span>Bahan</span><input type="text" id="i-bahan" list="bh" maxlength="120" value="${esc(st.bahan)}" placeholder="Contoh: Cotton combed 24s"></label><datalist id="bh"><option>Cotton combed 24s<option>Cotton combed 30s<option>Cotton bamboo 30s<option>Lacoste CVC<option>Dry fit</datalist>
      <label class="f"><span>Catatan</span><textarea id="i-note" maxlength="600">${esc(st.note)}</textarea></label>`;
  } else if (e) {
    P.innerHTML = `<div class="row" style="margin-bottom:16px"><button data-a="back">Selesai</button><button data-a="dup">Gandakan</button><button data-a="del">Hapus</button></div><div id="warn"></div>
      <h2 id="judul">${esc(describe(e))}</h2>${content(e)}
      <h2>Ukuran dan letak</h2>
      ${e.type === 'motif' ? `<label class="chk"><input type="checkbox" id="i-full" ${e.full ? 'checked' : ''}> Selebar ${isSleeve(e.view) ? 'lengan' : 'kaos'}</label>` : ''}
      ${e.full ? '' : '<label class="f"><span>Besar kecil</span><input type="range" id="i-size" min="2" max="45" step=".5"></label>'}
      <div class="g2">${num('w', 'Lebar', 'cm', .5, `min="1" max="100"${e.full ? ' disabled' : ''}`)}${num('h', 'Tinggi', 'cm', .5, 'min="1" max="90"')}${num('y', 'Jarak ' + anchorWord(e))}${num('x', 'Geser dari tengah', 'cm', .5, e.full ? 'disabled' : '')}</div>
      <p class="hint" id="side"></p>
      <div class="row"><button data-a="mid" ${e.full ? 'disabled' : ''}>Ke tengah</button><button data-a="flip" ${e.full ? 'disabled' : ''}>Pindah sisi</button><button data-a="anchor">Ukur dari ${e.anchor === 'top' ? 'bawah' : 'atas'}</button></div>
      <label class="f" style="margin-top:14px"><span>Pindah ke posisi lain</span><select id="i-slot"><option value="">Posisi bebas</option>${Object.entries(VIEWS).map(([v, l]) => `<optgroup label="${l}">${SLOTS.filter(s => s.view === v).map(s => `<option value="${s.id}" ${s.id === e.slot ? 'selected' : ''}>${s.label}</option>`).join('')}</optgroup>`).join('')}</select></label>
      <div class="g2">${num('rot', 'Putar', '°', 1, e.full ? 'disabled' : '')}<label class="f"><span>Teknik cetak</span><select id="i-teknik">${TEKNIK.map(t => `<option value="${t}" ${t === e.teknik ? 'selected' : ''}>${t || 'Belum dipilih'}</option>`).join('')}</select></label></div>
      <div class="row"><button data-a="up">Ke depan</button><button data-a="down">Ke belakang</button><button data-a="print">Unduh file cetak (PNG 300 dpi)</button></div>`;
    fill(); warnBox();
  } else {
    P.innerHTML = `<h2>${VIEWS[view]}: pilih posisi</h2><div class="slots">${SLOTS.filter(s => s.view === view).map(s => `<button data-s="${s.id}" aria-pressed="${s.id === slot}">${mini(s)}<span>${s.label}<small>${s.full ? 'tinggi ' + s.h : s.w + ' × ' + s.h} cm</small></span></button>`).join('')}</div>
      <h2>Isi dengan</h2><div class="isi"><button class="pri" data-add="image">Gambar dari perangkat</button><button data-add="logo">Logo XMPE</button><button data-add="text">Teks</button><button data-add="motif" aria-expanded="${adding === 'motif'}">Motif</button></div>
      ${adding === 'motif' ? `<div class="mot" style="margin-top:12px">${motifs()}</div>` : ''}
      <h2>Desain yang terpasang</h2><div id="list"></div>`;
    drawMotifs('#e47f2f', '#169ebb'); list();
  }
}
const mini = s => {
  const b = box({ ...s, type: 'motif' }, G), sl = isSleeve(s.view), p = sl ? [sidePath(G).body, sidePath(G).sleeve] : [sleevePath(G, -1).d, sleevePath(G, 1).d, bodyPath(G, s.view === 'back')], q = bounds(G, s.view);
  return `<svg viewBox="${n(q.x)} ${n(q.y)} ${n(q.w)} ${n(q.h)}" aria-hidden="true">${p.map(d => `<path d="${d}"${sl && s.view === 'left' ? ' transform="scale(-1 1)"' : ''} class="ms"/>`).join('')}<rect x="${n(b.x)}" y="${n(b.y)}" width="${n(b.w)}" height="${n(b.h)}" rx="1" class="mr"/></svg>`;
};
const karetIcon = '<svg viewBox="-24 -4 48 34" aria-hidden="true"><path class="ms" d="M-13 0Q8 -2 15 23L-8 28Q-10 12 -13 10Z"/><path class="mc" d="M14 18L15 23L-8 28L-9 23Z"/></svg>';
const neckIcon = k => `<svg viewBox="-24 -4 48 34" aria-hidden="true"><path class="ms" d="${bodyPath(geo({ ...st, neck: k, long: false }), false)}"/>${k === 'polo' ? '<path class="mc" d="M-9 -1Q-7 5 0 9L-5 15Q-12 9 -12 1ZM9 -1Q7 5 0 9L5 15Q12 9 12 1ZM0 9V24"/>' : ''}</svg>`;
const bukaIcon = p => { const s = { ...st, ...p, neck: 'polo', long: false, color: { ...st.color, body: '#ffffff', plak: '#b4c3c8' } }; return `<svg class="bk" viewBox="-17 -4 34 30" aria-hidden="true"><path class="ms" d="${bodyPath(geo(s), false)}"/>${bukaanSvg(s)}<path class="mc" d="${s.kerah === 'berdiri' ? 'M-10.4 .4C-10 6.3 -5.6 9 -.6 9V6.6Q-.6 5.9 -1.4 5.9C-5 5.6 -8.2 3.4 -8.6 -2.7ZM10.4 .4C10 6.3 5.6 9 .6 9V6.6Q.6 5.9 1.4 5.9C5 5.6 8.2 3.4 8.6 -2.7Z' : 'M-8.8 -1.5Q-7 5 -.5 9.4L-6 14.2Q-11.2 8.4 -11.8 1.4ZM8.8 -1.5Q7 5 .5 9.4L6 14.2Q11.2 8.4 11.8 1.4Z'}"/></svg>`; };
const motifs = v => Object.entries(MOTIF).map(([k, m]) => `<button data-m="${k}" aria-pressed="${k === v}"><canvas width="280" height="68" aria-hidden="true"></canvas>${m[0]}</button>`).join('');
const drawMotifs = (a, b) => document.querySelectorAll('.mot button').forEach(q => { const c = q.querySelector('canvas'); MOTIF[q.dataset.m][1](c.getContext('2d'), 280, 68, a, b); });
const sizeLine = () => { const z = st.sizes[st.fit][st.size]; return `Lebar ${cm(z.w)} cm, panjang ${cm(z.l)} cm, lengan ${cm(st.long ? z.ls : z.s)} cm. Angkanya bisa diubah di menu Ukuran.`; };
const total = () => SIZE_KEYS.reduce((a, k) => a + (st.qty[k] || 0), 0) || '0';
function list() {
  const L = $('#list'); if (!L) return;
  L.innerHTML = st.els.length ? `<ul class="list">${st.els.map(e => `<li><button class="go" data-sel="${e.id}"><span class="th"></span><span><b>${esc(describe(e))}</b><small>${posName(e)}, ${cm(elW(e, G))} × ${cm(e.h)} cm</small></span></button><button class="del" data-del="${e.id}" aria-label="Hapus ${esc(describe(e))}">Hapus</button></li>`).join('')}</ul><button data-clear="1" style="margin-top:12px">Hapus semua desain</button>` : '<p class="hint">Kaos masih polos. Isi posisi di atas, atau mulai dari contoh.</p><button data-galeri="1">Lihat contoh desain</button>';
  L.querySelectorAll('.th').forEach((t, i) => { const e = st.els[i], b = bitmap(e.full ? { ...e, w: elW(e, G) } : e), f = () => b.url && (t.style.backgroundImage = `url(${b.url})`); b.ready ? f() : b.p.then(f); });
}
function content(e) {
  if (e.type === 'image') return `${e.logo ? '' : '<div class="row" style="margin-bottom:8px"><button data-a="swap">Ganti gambar</button></div>'}
    ${e.logo ? '' : `<label class="chk"><input type="checkbox" id="i-nobg" ${e.nobg ? 'checked' : ''}> Hapus latar polos</label>`}
    <label class="chk"><input type="checkbox" id="i-tint" ${e.tint ? 'checked' : ''}> ${e.logo ? 'Ganti warna tulisan putih' : 'Jadikan satu warna'}</label>
    ${e.logo && e.tint ? `<label class="chk"><input type="checkbox" id="i-mono" ${e.tintMode === 'semua' ? 'checked' : ''}> Seluruh logo satu warna</label>` : ''}
    ${e.tint ? `<label class="f"><span>Warna</span><input type="color" data-c="tint" id="i-tintc" value="${e.tint}"></label>` : ''}`;
  if (e.type === 'motif') return `<div class="mot" style="margin-bottom:12px">${motifs(e.motif)}</div><div class="g2"><label class="f"><span>Warna utama</span><input type="color" id="i-c1" data-c="color" value="${e.color}"></label><label class="f"><span>Warna kedua</span><input type="color" id="i-c2" data-c="color2" value="${e.color2}"></label></div>`;
  return `<label class="f"><span>Tulisan</span><textarea id="i-text" maxlength="200">${esc(e.text)}</textarea></label>
    <label class="f"><span>Jenis huruf</span><select id="i-font">${FONTS.map(([f, w]) => `<option style="font-family:'${f}';font-weight:${w}" ${f === e.font ? 'selected' : ''}>${f}</option>`).join('')}</select></label>
    <div class="g2"><label class="f"><span>Warna huruf</span><input type="color" id="i-c1" data-c="color" value="${e.color}"></label><label class="f"><span>Warna garis tepi</span><input type="color" id="i-c2" data-c="color2" value="${e.color2}"></label>
    <label class="f"><span>Tebal garis tepi</span><input type="range" id="i-outline" data-r="outline" min="0" max="12" value="${e.outline}"></label><label class="f"><span>Lengkung</span><input type="range" id="i-curve" data-r="curve" min="-100" max="100" step="5" value="${e.curve}"></label></div>`;
}
function fill() { const e = cur(); if (!e || tab !== 'desain') return; const v = { w: elW(e, G), h: e.h, x: elX(e), y: e.y, rot: e.rot }; for (const k in v) { const i = $('#i-' + k); if (i && i !== document.activeElement) i.value = r1(v[k]); } const z = $('#i-size'); if (z && z !== document.activeElement) z.value = e.w; const s = $('#side'); if (s) s.textContent = e.full ? 'Lebar mengikuti ukuran kaos.' : 'Letak: ' + sideWord(e) + '.'; }
function warnBox() { const w = $('#warn'), e = cur(); if (w && e) { const c = checks(e, st); w.className = c.length ? 'warn' : ''; w.innerHTML = c.map(t => `<p>${esc(t)}</p>`).join(''); } }
function all() { base(); thumbs(); panel(); }

let txt = 0;
async function retext(e, ch) { Object.assign(e, ch); if ($('#judul')) $('#judul').textContent = describe(e); const k = ++txt, b = await bitmap(e).p; if (k !== txt && !ch.font) return; if (!b.ready) return; const cy = e.y + e.h / 2; e.ar = b.ratio; e.emw = b.emw; const max = Math.max(e.w, slotById[e.slot]?.w || 0); e.fs = Math.min(e.fs, max / b.emw); e.w = e.fs * b.emw; e.h = e.w / b.ratio; e.y = r1(cy - e.h / 2); art(); thumbs(); fill(); warnBox(); }
function added(e) { sel = e.id; tab = 'desain'; adding = ''; if (e.view !== view) { setView(e.view); sel = e.id; } commit(); art(); thumbs(); panel(); if (innerWidth > 860) (mode === '3d' ? c3 : cv).focus({ preventScroll: true }); }
async function pick(kind) {
  if (kind === 'image') { swap = null; $('#fImg').click(); }
  if (kind === 'logo') added(put(slot, logoEl()));
  if (kind === 'text') { added(put(slot, await textEl())); const t = $('#i-text'); t?.focus(); t?.select(); }
  if (kind === 'motif') { adding = adding ? '' : 'motif'; panel(); }
}

// Gambar besar dikecilkan ke sisi terpanjang 4000 px supaya penyimpanan tidak penuh.
let swap = null;
async function readImage(f) {
  if (!/^image\/(png|jpeg|webp|gif|svg\+xml)$/.test(f.type)) throw new Error('Format ini belum didukung. Pakai PNG, JPG, WEBP, atau SVG.');
  let src = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(new Error('File gagal dibaca')); r.readAsDataURL(f); });
  const im = await loadImg(src), vector = f.type === 'image/svg+xml', ar = im.naturalWidth && im.naturalHeight ? im.naturalWidth / im.naturalHeight : 1, long = Math.max(im.naturalWidth, im.naturalHeight);
  let px = im.naturalWidth;
  if (vector || long > 4000) { const m = vector ? 3000 : 4000; px = Math.round(ar >= 1 ? m : m * ar); const c = mk(px, px / ar); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); src = c.toDataURL(f.type === 'image/jpeg' ? 'image/jpeg' : 'image/png', .92); }
  return { type: 'image', name: f.name.slice(0, 80), src, sid: uid(), px, vector, ar, nobg: false, tint: '', tintMode: 'semua' };
}
async function useImage(f) {
  try { toast('Memuat gambar...'); const i = await readImage(f), e = swap && st.els.find(q => q.id === swap); if (e) { Object.assign(e, i); e.h = e.w / e.ar; commit(); art(); thumbs(); panel(); } else added(put(slot, i)); toast('Gambar terpasang. Geser langsung di kaos.'); } catch (x) { toast(x.message); }
  swap = null;
}
$('#fImg').onchange = ev => { const f = ev.target.files[0]; ev.target.value = ''; if (f) useImage(f); };
stage.addEventListener('dragover', ev => ev.preventDefault());
stage.addEventListener('drop', async ev => {
  ev.preventDefault(); const f = ev.dataTransfer.files[0]; if (!f) return; const h = mode === '3d' ? Kaos3D.hit(ev.clientX, ev.clientY) : { view, x: pt(ev)[0], y: pt(ev)[1] };
  swap = null; sel = null; if (h && h.view !== view) setView(h.view, true); const nb = st.els.length; await useImage(f);
  if (h && st.els.length > nb) { const e = cur(); e.slot = ''; e.anchor = 'top'; e.x = r1(h.x); e.y = r1(h.y - refs(G, e.view).top - e.h / 2); last = past.pop() || last; commit(); art(); thumbs(); panel(); }
});
addEventListener('paste', ev => { const f = [...(ev.clipboardData?.files || [])][0]; if (f && !ev.target.matches('input,textarea')) { swap = null; useImage(f); } });

$('#views').onclick = ev => { const b = ev.target.closest('[data-v]'); if (b) { const v = b.dataset.v; setView(v); setTimeout(() => $(`[data-v=${v}]`)?.focus({ preventScroll: true }), 80); } };
$('#bar').onclick = ev => { const b = ev.target.closest('[data-tab]'); if (!b) return; if (b.dataset.tab === tab) return tutup(); tab = b.dataset.tab; if (tab !== 'desain') sel = null; panel(); ui(); $('#panel').scrollTop = 0; };
$('#tutup').onclick = tutup;
// Tulisan dan logo yang masih memakai warna bawaan ikut berganti gelap atau terang mengikuti kain di bawahnya.
const setCol = h => {
  if (target === 'all') st.color = { body: h, sleeve: h, rib: h, cuff: '', plak: '' }; else st.color[target] = h;
  for (const e of st.els) {
    const light = lum(isSleeve(e.view) ? st.color.sleeve : st.color.body) > .55;
    if (e.logo && e.tintMode === 'putih' && ['', '#17252b'].includes(e.tint)) e.tint = light ? '#17252b' : '';
    if (e.type === 'text' && ['#ffffff', '#17252b'].includes(e.color)) e.color = light ? '#17252b' : '#ffffff';
  }
};
const main = stage;
main.addEventListener('click', async ev => {
  if (!ev.target.closest('.panel')) return;
  const b = ev.target.closest('button'); if (!b) return; const d = b.dataset, e = cur();
  if (d.target) { target = d.target; panel(); }
  else if ('col' in d) { setCol(d.hex); commit(); all(); }
  else if (d.karet) { st.cuff = !st.cuff; if (st.cuff) target = 'cuff'; commit(); all(); $('[data-karet]').focus(); }
  else if (d.kerah) { const k = st.neck === 'polo'; karet[k ? 'polo' : 'kaos'] = st.cuff; st.neck = k ? leher : 'polo'; st.cuff = karet[k ? 'kaos' : 'polo']; commit(); all(); $('[data-kerah]').focus(); }
  else if (d.set) { st[d.set] = d.set === 'long' ? d.val === 'true' : d.val; commit(); all(); $(`[data-set="${d.set}"][data-val="${d.val}"]`)?.focus(); }
  else if (d.s) { slot = d.s; panel(); ui(); $(`[data-s="${d.s}"]`).focus(); }
  else if (d.add) pick(d.add);
  else if (d.m) { if (e) { e.motif = d.m; commit(); art(); thumbs(); panel(); } else added(put(slot, motifEl({ motif: d.m }))); }
  else if (d.sel) { const q = st.els.find(x => x.id === d.sel); if (q.view !== view) setView(q.view); sel = q.id; ui(); panel(); $('#panel').scrollTop = 0; }
  else if (d.galeri) galeri();
  else if (d.del) del(d.del);
  else if (d.clear) { st.els = []; sel = null; commit(); all(); toast('Semua desain dihapus. Bisa dikembalikan lewat Urungkan.'); }
  else if (b.id === 'zreset') { st.sizes[st.fit] = structuredClone(SIZE_DEFAULT[st.fit]); commit(); all(); toast('Ukuran kembali ke angka awal.'); }
  else if (e && d.a) {
    const i = st.els.indexOf(e);
    if (d.a === 'back') return tutup();
    if (d.a === 'del') return del(e.id); if (d.a === 'dup') return dup(e); if (d.a === 'swap') { swap = e.id; $('#fImg').click(); return; }
    if (d.a === 'print') return busy(b, async () => offer(`${fname()}-cetak-${i + 1}.png`, await printPng(e, st)));
    if (d.a === 'mid') e.x = 0; if (d.a === 'flip') { e.x = r1(-e.x); e.slot = ''; }
    if (d.a === 'anchor') { const r = refs(G, e.view), q = box(e, G); e.anchor = e.anchor === 'top' ? 'bottom' : 'top'; e.y = r1(e.anchor === 'top' ? q.y - r.top : r.bottom - q.y - q.h); }
    if (d.a === 'up' && i < st.els.length - 1) [st.els[i], st.els[i + 1]] = [st.els[i + 1], e]; if (d.a === 'down' && i) [st.els[i], st.els[i - 1]] = [st.els[i - 1], e];
    commit(); art(); thumbs(); panel(); $(`[data-a="${d.a}"]`)?.focus();
  }
});
main.addEventListener('input', ev => {
  const i = ev.target, d = i.dataset, e = cur(), v = parseFloat(i.value);
  if (i.id === 'i-col') { setCol(i.value); $('#colname').textContent = i.value; base(); thumbs(); }
  else if (d.z) { const [k, q] = d.z.split('.'); if (v >= 5 && v <= 130) { st.sizes[st.fit][k][q] = v; if (k === st.size) base(); thumbs(); } }
  else if (d.q) { st.qty[d.q] = Math.max(0, Math.floor(v) || 0); $('#tot').textContent = total(); }
  else if (i.id === 'i-bahan') st.bahan = i.value; else if (i.id === 'i-note') st.note = i.value;
  else if (!e) return;
  else if (d.k) {
    if (!Number.isFinite(v)) return; const lock = e.type !== 'motif';
    if (d.k === 'w' || d.k === 'h') { if (v < 1 || v > 100) return; if (lock) { const w = d.k === 'w' ? v : v * e.w / e.h, k = w / e.w; e.h *= k; e.w = w; if (e.type === 'text') e.fs *= k; } else e[d.k] = v; }
    else e[d.k] = d.k === 'rot' ? v : clamp(v, d.k === 'x' ? -45 : -8, 90);
    art(); thumbs(); fill(); warnBox();
  }
  else if (i.id === 'i-size') { const k = v / e.w; e.y = r1(e.y + e.h * (1 - k) / 2); e.h *= k; e.w = v; if (e.type === 'text') e.fs *= k; art(); thumbs(); fill(); warnBox(); }
  else if (d.c) { e[d.c] = i.value; art(); thumbs(); warnBox(); }
  else if (d.r) retext(e, { [d.r]: v }); else if (i.id === 'i-text') retext(e, { text: i.value });
});
main.addEventListener('change', async ev => {
  const i = ev.target, e = cur(), re = () => { art(); thumbs(); panel(); $('#' + i.id)?.focus(); };
  if (i.dataset.z) i.value = st.sizes[st.fit][i.dataset.z.split('.')[0]][i.dataset.z.split('.')[1]];
  if (e) {
    if (i.id === 'i-font') await retext(e, { font: i.value }); if (i.id === 'i-teknik') e.teknik = i.value;
    if (i.id === 'i-text' || i.dataset.r) await bitmap(e).p;
    if (i.id === 'i-full') { e.full = i.checked; re(); } if (i.id === 'i-nobg') { e.nobg = i.checked; re(); }
    if (i.id === 'i-tint') { e.tint = i.checked ? (lum(st.color.body) > .55 ? '#17252b' : '#ffffff') : ''; re(); } if (i.id === 'i-mono') { e.tintMode = i.checked ? 'semua' : 'putih'; re(); }
    if (i.id === 'i-slot' && i.value) { const s = slotById[i.value]; fit(e, s); if (s.view !== view) { const id = e.id; setView(s.view); sel = id; } re(); }
    if (i.dataset.k) { document.activeElement === i && i.blur(); fill(); }
  }
  commit();
});
$('#name').oninput = ev => { st.name = ev.target.value; }; $('#name').onchange = commit;
$('#undo').onclick = () => travel(past, future); $('#redo').onclick = () => travel(future, past);

// ---------- dialog dan unduhan ----------
let toastT; function toast(s) { const t = $('#toast'); t.textContent = s; t.className = 'on'; clearTimeout(toastT); toastT = setTimeout(() => t.className = '', 4500); }
const fname = () => (st.name || 'mockup-xmpe').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'mockup-xmpe';
const host = window.claude?.use ? window.claude.use('downloads').catch(() => null) : null;
async function offer(filename, data) {
  if (host) {
    const d = await host; if (!d) return toast('Unduhan tidak tersedia di tampilan ini. Buka halaman ini langsung di browser.');
    try { await d.save({ filename, data }); toast(filename + ' tersimpan.'); } catch (x) { toast(x.code === 'declined' ? 'Unduhan dibatalkan.' : 'Gagal mengunduh: ' + (x.message || x.code)); } return;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); toast(filename + ' diunduh.');
}
async function busy(b, f) { const h = b.innerHTML; b.disabled = true; b.textContent = 'Sedang dibuat...'; try { await f(); } catch (x) { toast('Gagal: ' + x.message); } b.disabled = false; b.innerHTML = h; }
const dlg = $('#dlg'); dlg.addEventListener('click', ev => { if (ev.target === dlg) dlg.close(); });
let bg = '#ffffff'; const QUAD = [[-.18, .06], [-.8, .12], [Math.PI + .18, .06], [Math.PI / 2 - .25, .1]];
$('#contoh').onclick = galeri;
$('#dl').onclick = () => { dlg.className = '';
  const bad = st.els.filter(e => checks(e, st).length).length;
  dlg.innerHTML = `<h2 id="dlgT">Unduh</h2>${bad ? `<div class="warn"><p>${bad} desain punya peringatan. Cek dulu di daftar desain sebelum dikirim ke vendor.</p></div>` : ''}
    <button class="opt pri" data-x="pdf">PDF untuk vendor<small>Mockup dan lembar spek: ukuran cm, jarak, warna, jumlah</small></button>
    <button class="opt" data-x="spec">Lembar spek (PNG)<small>Satu halaman, enak dikirim lewat WhatsApp</small></button>
    ${has3d ? `<button class="opt" data-x="p3">Foto 3D sudut sekarang (PNG)<small>Persis seperti yang lagi tampil di layar</small></button>
    <button class="opt" data-x="q3">Foto 3D empat sudut (PNG)<small>Depan, serong, belakang, samping</small></button>
    <button class="opt" data-x="vid">Video putar 360° (6 detik)<small>Buat dikirim ke grup kantor</small></button>` : ''}
    <button class="opt" data-x="fb">Gambar datar depan dan belakang (PNG)<small>Tanpa garis ukuran, untuk ditunjukkan ke kantor</small></button>
    <button class="opt" data-x="four">Gambar datar empat sisi (PNG)<small>Depan, belakang, dan kedua lengan</small></button>
    <label class="f"><span>Latar gambar</span><select id="i-bg"><option value="#ffffff">Putih</option><option value="#d9d9d7">Abu terang</option><option value="">Transparan</option></select></label>
    <button data-x="close">Tutup</button>`;
  $('#i-bg').value = bg; $('#i-bg').onchange = ev => bg = ev.target.value; dlg.showModal();
};
dlg.addEventListener('input', ev => { if (ev.target.id === 'name-m') st.name = $('#name').value = ev.target.value; });
dlg.addEventListener('change', ev => { if (ev.target.id === 'name-m') commit(); });
$('#menu').onclick = () => { dlg.className = '';
  dlg.innerHTML = `<h2 id="dlgT">Proyek</h2><p class="hint">Pekerjaan tersimpan otomatis di browser ini saja. Simpan file proyek kalau mau pindah perangkat atau punya beberapa desain.</p>
    <label class="f file-m"><span>Nama desain</span><input type="text" id="name-m" maxlength="60" value="${esc(st.name)}" autocomplete="off"></label>
    <button class="opt" data-x="save">Simpan file proyek</button><button class="opt" data-x="open">Buka file proyek</button>
    <button class="opt" data-x="galeri">Mulai ulang dari contoh</button><button data-x="close">Tutup</button>`; dlg.showModal();
};
dlg.addEventListener('click', async ev => {
  const b = ev.target.closest('button'); if (!b) return; const { x, t } = b.dataset, f = fname(); if (b.id === 'x') return;
  if (x === 'close') dlg.close(); if (x === 'galeri') return galeri();
  if (x === 'save') { await offer(f + '.json', new Blob([JSON.stringify(snap(), (k, v) => k === 'src' && v === LOGO_XMPE ? undefined : v)], { type: 'application/json' })); dlg.close(); }
  if (x === 'open') { dlg.close(); $('#fPrj').click(); }
  if (t) { dlg.close(); await pakaiContoh(t); }
  const png = async (v, s) => offer(`${f}-${s}.png`, await toBlob(await mockupCanvas(st, v, bg), 'image/png')), close = () => dlg.close();
  if (x === 'fb') { await busy(b, () => png(['front', 'back'], 'mockup')); close(); } if (x === 'four') { await busy(b, () => png(['front', 'back', 'right', 'left'], 'mockup-4-sisi')); close(); }
  if (x === 'p3') { await busy(b, async () => offer(f + '-3d.png', await toBlob(Kaos3D.shots([[Kaos3D.o.yaw, Kaos3D.o.pitch, 1]], 2000, 2000, bg), 'image/png'))); close(); }
  if (x === 'q3') { await busy(b, async () => offer(f + '-3d-4-sudut.png', await toBlob(Kaos3D.shots(QUAD, 1400, 1400, bg), 'image/png'))); close(); }
  if (x === 'vid') { await busy(b, async () => { const v = await Kaos3D.video(bg, p => b.textContent = `Merekam ${Math.round(p * 100)}%`); await offer(`${f}-360.${v.ext}`, v.blob); }); close(); }
  if (x === 'spec') { await busy(b, async () => offer(f + '-spek.png', await toBlob(await specCanvas(st), 'image/png'))); close(); }
  if (x === 'pdf') { await busy(b, async () => offer(f + '-vendor.pdf', await pdf([has3d ? Kaos3D.shots([QUAD[0], QUAD[2]], 1700, 2400, '#ffffff') : await mockupCanvas(st, ['front', 'back'], '#ffffff'), await specCanvas(st)]))); close(); }
});
$('#fPrj').onchange = async ev => { const f = ev.target.files[0]; ev.target.value = ''; if (!f) return; try { st = clean(JSON.parse(await f.text())); sel = null; tab = ''; view = 'front'; $('#name').value = st.name; commit(); all(); toast('Proyek dibuka.'); } catch (x) { toast(x instanceof SyntaxError ? 'File ini bukan proyek Mockup XMPE.' : x.message); } };

// ---------- kaos 3D: putar, zoom, dan geser desain langsung di permukaan ----------
const c3 = $('#c3'), pts = new Map(); let g3 = null;
function setMode(m) {
  mode = has3d ? m : '2d'; cv.style.display = mode === '2d' ? '' : 'none'; c3.hidden = mode !== '3d'; $('#tip').hidden = mode !== '3d'; $('#spin').hidden = mode !== '3d'; $('#mode').hidden = !has3d;
  document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === mode)); zoom = 1; pan = [0, 0]; stage.classList.toggle('flat', mode === '2d');
  if (mode === '3d') { spin(false); Kaos3D.size(); Kaos3D.face(view); } base(); thumbs();
}
function spin(on) { Kaos3D.o.auto = on; $('#spin').setAttribute('aria-pressed', on); }
$('#mode').onclick = ev => { const b = ev.target.closest('[data-mode]'); if (b) setMode(b.dataset.mode); };
$('#spin').onclick = () => spin(!Kaos3D.o.auto);
const inside = (e, h) => { const b = box(e, G), a = -(e.rot || 0) * Math.PI / 180, dx = h.x - b.cx, dy = h.y - b.y - b.h / 2, p = .8; return Math.abs(dx * Math.cos(a) - dy * Math.sin(a)) < b.w / 2 + p && Math.abs(dx * Math.sin(a) + dy * Math.cos(a)) < b.h / 2 + p; };
c3.addEventListener('pointerdown', ev => {
  if (ev.button) return; pts.set(ev.pointerId, [ev.clientX, ev.clientY]); c3.setPointerCapture(ev.pointerId); $('#tip').classList.add('off'); spin(false);
  if (pts.size === 2) { const [a, b] = [...pts.values()]; g3 = { k: 'pinch', d: Math.hypot(a[0] - b[0], a[1] - b[1]), z: Kaos3D.o.tz }; return; }
  const h = Kaos3D.hit(ev.clientX, ev.clientY), e = h && [...st.els].reverse().find(q => q.view === h.view && inside(q, h));
  g3 = e ? { k: 'el', e, h, o: { ...e }, c: [ev.clientX, ev.clientY] } : { k: 'turn', c: [ev.clientX, ev.clientY], y: Kaos3D.o.ty, p: Kaos3D.o.tp, h };
});
c3.addEventListener('pointermove', ev => {
  if (!pts.has(ev.pointerId)) { const h = ev.pointerType === 'mouse' && Kaos3D.hit(ev.clientX, ev.clientY); c3.style.cursor = h && st.els.some(q => q.view === h.view && inside(q, h)) ? 'move' : 'grab'; return; }
  pts.set(ev.pointerId, [ev.clientX, ev.clientY]); if (!g3) return; const dx = ev.clientX - (g3.c?.[0] || 0), dy = ev.clientY - (g3.c?.[1] || 0);
  if (g3.k === 'pinch') { if (pts.size === 2) { const [a, b] = [...pts.values()]; setZoom(g3.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / g3.d); } return; }
  if (Math.hypot(dx, dy) > 5) g3.go = 1; if (!g3.go) return;
  if (g3.k === 'turn') { c3.style.cursor = 'grabbing'; Kaos3D.o.ty = g3.y - dx * .0085; Kaos3D.o.tp = clamp(g3.p + dy * .006, -.35, .58); return; }
  const { e, o, h } = g3, q = Kaos3D.hit(ev.clientX, ev.clientY); if (sel !== e.id) { sel = e.id; if (tab) tab = 'desain'; adding = ''; if (e.view !== view) setView(e.view, true); sel = e.id; panel(); }
  if (!q || q.view !== e.view) return;
  if (!e.full) { e.x = clamp(r1(o.x + q.x - h.x), -45, 45); if (Math.abs(e.x) < .7) e.x = 0; } e.y = clamp(r1(o.y + (q.y - h.y) * (e.anchor === 'top' ? 1 : -1)), -8, 90); if (e.full && Math.abs(e.y) < .8) e.y = 0; paint3(); fill();
});
const end3 = ev => {
  pts.delete(ev.pointerId); const g = g3; if (!g || pts.size) { if (pts.size < 2) g3 = null; return; } g3 = null;
  if (g.k === 'el') { if (g.go) { commit(); thumbs(); warnBox(); } else { sel = g.e.id; tab = 'desain'; adding = ''; if (g.e.view !== view) { setView(g.e.view, true); sel = g.e.id; } panel(); paint3(); } }
  if (g.k === 'turn') { c3.style.cursor = 'grab'; if (!g.go && ev.type === 'pointerup') { const s = slotById[slot], b = s && box({ ...s, type: 'motif' }, G); if (sel) { sel = null; panel(); paint3(); } else if (g.h && s && tab === 'desain' && g.h.view === s.view && g.h.x > b.x && g.h.x < b.x + b.w && g.h.y > b.y && g.h.y < b.y + b.h) pick('image'); } else if (g.go && !sel) { const v = Kaos3D.side(); if (v !== view) setView(v, true); } }
};
c3.addEventListener('pointerup', end3); c3.addEventListener('pointercancel', end3);
c3.addEventListener('wheel', ev => { ev.preventDefault(); setZoom(Kaos3D.o.tz * (ev.deltaY < 0 ? 1.1 : 1 / 1.1)); }, { passive: false });
c3.addEventListener('keydown', ev => { if (cur()) return; const d = { ArrowLeft: -.3, ArrowRight: .3 }[ev.key]; if (d) { ev.preventDefault(); spin(false); Kaos3D.o.ty += d; } });
try { Kaos3D.init(c3); new ResizeObserver(() => { const small = innerWidth <= 860 || innerHeight <= 500; Kaos3D.o.pad = small ? .2 : .17; Kaos3D.o.shift = -.35; Kaos3D.size(); }).observe(c3); } catch { has3d = false; toast('Perangkat ini tidak mendukung tampilan 3D, jadi memakai tampilan datar.'); }
$('#load').remove(); setMode('3d');
new ResizeObserver(() => { layout(); ui(); }).observe(cv);
base(); thumbs(); panel(); btns();
if (has3d) Kaos3D.loaded().then(() => { base(); thumbs(); });
(async () => {
  let d = null; try { d = await store(); } catch { /* mulai dari contoh */ }
  try { if (d) st = clean(d); } catch { d = null; }
  // Contoh bawaan versi lama (motif rumah) dikosongkan; aslinya tetap bisa diambil lewat Urungkan.
  const old = 'dada-kiri,depan-penuh,belakang-penuh,punggung-atas,left-tengah';
  if (st.name === 'Contoh kaos kantor' && st.els.map(e => e.slot).join() === old) { commit(); st = blank(); }
  if (d && !d.sizes?.slim && !st.els.length && st.fit === 'reguler') st.fit = 'slim';
  $('#name').value = st.name; const baru = sig(st) === sig(blank()); commit(); all(); if (baru) galeri();
})();
}
