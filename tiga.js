// Kaos 3D dari foto referensi. Siluet foto menentukan bentuk, bayangan kain di foto diproyeksikan ke permukaannya.
// Pola datar (cm) tetap dibungkus memakai panjang busur, jadi desain 9 cm di pola tetap 9 cm di kain.
const Kaos3D = (() => {
  const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = a => Math.hypot(...a);
  const JARAK = 172, W0 = 49, L0 = 71; // jarak kamera foto dan ukuran kaos di foto, cm
  const along = p => { const d = [0]; for (let i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const T = d.at(-1); return t => { const k = clamp(t, 0, 1) * T; let i = 1; while (i < p.length - 1 && d[i] < k) i++; const u = clamp((k - d[i - 1]) / (d[i] - d[i - 1] || 1), 0, 1); return [mix(p[i - 1][0], p[i][0], u), mix(p[i - 1][1], p[i][1], u)]; }; };
  // Tabel nilai kurva per piksel pada satu sumbu, supaya pencarian cepat.
  const table = (p, k, n) => { const q = p.map(v => [v[k], v[1 - k]]).sort((a, b) => a[0] - b[0]), out = new Float32Array(n + 1); let i = 1; for (let x = 0; x <= n; x++) { while (i < q.length - 1 && q[i][0] < x) i++; out[x] = x <= q[0][0] ? q[0][1] : x >= q.at(-1)[0] ? q.at(-1)[1] : mix(q[i - 1][1], q[i][1], clamp((x - q[i - 1][0]) / (q[i][0] - q[i - 1][0] || 1), 0, 1)); } return x => { x = clamp(x, 0, n - .001); const j = Math.floor(x); return mix(out[j], out[j + 1], x - j); }; };
  const cat = (p, n) => new THREE.CatmullRomCurve3(p.map(v => new THREE.Vector3(v[0], v[1], v[2] || 0)), false, 'centripetal').getPoints(n).map(v => v.toArray());

  function model(st) {
    const polo = st.neck === 'polo', src = polo ? FOTO.polo : FOTO.tee, q = src.g, g = geo(st), [cx, cy] = q.c, ppc = q.ppc, H = src.h, WW = src.w;
    const k = [g.W / W0, g.L / L0, g.W / W0];
    const aL = table(q.armL, 1, H), aR = table(q.armR, 1, H), bL = table(q.sideL, 1, H), bR = table(q.sideR, 1, H), yL = q.armL.at(-1)[1], yR = q.armR.at(-1)[1], tip = Math.max(q.armL[0][1], q.armR[0][1]), arm = (yL + yR) / 2, hemRef = q.hem[0][1];
    const xl = y => y < yL ? aL(y) : bL(y), xr = y => y < yR ? aR(y) : bR(y), xc = y => (xl(y) + xr(y)) / 2, hw = y => (xr(y) - xl(y)) / 2;
    // Ketebalan badan dipilih supaya kelilingnya pas dengan lebar kaos rebah.
    const B = [], a0 = hw(arm) / ppc; for (let y = 0; y <= H; y += 10) { const a = hw(Math.max(y, arm)) / ppc; let lo = 5, hi = 17; for (let i = 0; i < 20; i++) { const b = (lo + hi) / 2; PI / 2 * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))) > W0 * (1 + .6 * (a / a0 - 1)) ? hi = b : lo = b; } B.push(lo); }
    const thick = y => { const i = clamp(y / 10, 0, B.length - 1.01), j = Math.floor(i); return mix(B[j], B[j + 1], i - j); };
    const nl = q.shL.at(-1), nr = q.shR.at(-1), nc = (nl[0] + nr[0]) / 2, nh = (nr[0] - nl[0]) / 2, sl = table(q.shL, 0, WW), sr = table(q.shR, 0, WW);
    const ridge = (x, back) => x < nl[0] ? sl(x) : x > nr[0] ? sr(x) : mix(nl[1], nr[1], (x - nl[0]) / (2 * nh)) - (back && polo ? 60 : 0) * Math.max(0, 1 - ((x - nc) / nh) ** 2);
    // Badan orang di dalam kaos: dada dan tulang belikat menonjol, pinggang sedikit masuk.
    const tubuh = (y, f) => { const t = (y - arm) / (hemRef - arm), b = (c, w) => Math.exp(-(((t - c) / w) ** 2)); return f > 0 ? 1.03 + .06 * b(-.05, .3) - .05 * b(.6, .3) : .97 + .1 * b(-.15, .3) - .1 * b(.5, .28); };
    const depth = (x, y, f, rx = x) => {
      const e = clamp((y - ridge(rx, f < 0)) / ppc / 18, 0, 1), c = Math.sqrt(1 - (1 - e) ** 2), rise = f > 0 ? .5 * c + .5 * Math.sin(PI / 2 * e) : c, Y = Math.max(y, tip), u = (x - xc(Y)) / hw(Y);
      const kap = Y >= arm ? 1 : 1 - .36 * Math.pow(1 - (Y - tip) / (arm - tip), .75);
      return f * thick(Y) * tubuh(Y, f) * rise * Math.sqrt(Math.max(0, 1 - (u * kap) ** 2));
    };
    const P = (x, y, z) => { const s = (JARAK - z) / JARAK / ppc; return [(x - cx) * s, (cy - y) * s, z]; };
    const back = polo ? p => { const s = ppc * JARAK / (JARAK + p[2]); return [src.cb[0] - p[0] * s, src.cb[1] - p[1] * s]; } : null;
    const V = (x, y, z, o) => { const p = P(x, y, z); return { p: [p[0] * k[0], p[1] * k[1], p[2] * k[2]], F: [x, y], B: back ? back(p) : [x, y], ...o }; };
    return { st, g, q, src, polo, ppc, cx, cy, k, xl, xr, xc, hw, tip, arm, depth, ridge, V, nl, nr, nc, H };
  }

  // Arah permukaan badan khusus untuk cahaya: dihitung di grid yang jaraknya rata lalu dihaluskan. Lewat jahitan samping dan
  // bahu, grid depan menyambung ke grid belakang, jadi tidak ada garis di sambungan.
  function medan(m) {
    if (m.medan) return m.medan; const NU = 48, st = m.ppc, y0 = Math.min(m.nl[1], m.nr[1], m.tip) - 4 * st, NY = Math.ceil((m.q.hem[0][1] - y0) / st) + 3, rr = [];
    const X = (th, y) => { const Y = Math.max(y, m.tip); return m.xc(Y) + Math.sin(th) * m.hw(Y); }, TH = c => (c / NU - .5) * PI;
    const pos = (th, y, f) => { th = clamp(th, -PI / 2, PI / 2); const x = X(th, y); return m.V(x, y, m.depth(x, y, f)).p; };
    for (let c = 0; c <= NU; c++) { const x = X(TH(c), m.tip); rr.push((m.ridge(x, false) - y0) / st); }
    // Depan dan belakang disimpan berurutan dalam satu larik, dan tetangga tiap titik dicatat sekali supaya penghalusannya cepat.
    const C = NU + 1, n1 = NY * C; let N = new Float32Array(n1 * 6), b = new Float32Array(n1 * 6);
    for (let f = 0; f < 2; f++) for (let r = 0; r < NY; r++) for (let c = 0; c < C; c++) {
      const s = f ? -1 : 1, th = TH(c), y = Math.max(y0 + r * st, m.ridge(X(th, m.tip), !!f) + 1.2 * st), u = sub(pos(th + .05, y, s), pos(th - .05, y, s)), v = sub(pos(th, y - st, s), pos(th, y + st, s)), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) * s || 1; N.set(n.map(q => q / l), (f * n1 + r * C + c) * 3);
    }
    const at = (f, r, c) => { if (c < 0) { c = -c; f = 1 - f; } else if (c > NU) { c = 2 * NU - c; f = 1 - f; } if (r < rr[c]) { r = Math.max(Math.round(2 * rr[c] - r), 0); f = 1 - f; } return (f * n1 + Math.min(r, NY - 1) * C + c) * 3; };
    const tetangga = [[0, 0], [0, -1], [0, 1], [-1, 0], [1, 0]].map(([dr, dc]) => { const t = new Int32Array(n1 * 2); for (let i = 0, f = 0; f < 2; f++) for (let r = 0; r < NY; r++) for (let c = 0; c < C; c++) t[i++] = at(f, r + dr, c + dc); return t; });
    for (let k = 0; k < 40; k++) { const A = tetangga[0], P = tetangga[k % 2 ? 3 : 1], Q = tetangga[k % 2 ? 4 : 2]; for (let i = 0, j = 0; i < n1 * 2; i++) for (let e = 0; e < 3; e++, j++) b[j] = (N[P[i] + e] + 2 * N[A[i] + e] + N[Q[i] + e]) / 4; [N, b] = [b, N]; }
    return m.medan = (x, y, f) => { const Y = Math.max(y, m.tip), c = clamp((Math.asin(clamp((x - m.xc(Y)) / m.hw(Y), -1, 1)) / PI + .5) * NU, 0, NU - .001), r = clamp((y - y0) / st, 0, NY - 1.001), i = Math.floor(c), j = Math.floor(r), o = [0, 0, 0]; f = f > 0 ? 0 : 1;
      for (const [a, b, w] of [[j, i, (1 - r + j) * (1 - c + i)], [j, i + 1, (1 - r + j) * (c - i)], [j + 1, i, (r - j) * (1 - c + i)], [j + 1, i + 1, (r - j) * (c - i)]]) { const p = at(f, a, b); for (const e of [0, 1, 2]) o[e] += N[p + e] * w; } return o.map((v, e) => v / m.k[e]); };
  }

  // Lipatan buatan untuk bagian yang tidak ada di foto: punggung bukit halus dengan lembah di satu sisinya, tinggi dalam cm.
  const bukit = x => x < -3.5 || x > 5 ? 0 : Math.exp(-x * x) - .4 * Math.exp(-(((x - 1.7) / 1.1) ** 2));
  // Badan samping: [jarak dari jahitan, kemiringan, tinggi awal, tinggi akhir, lebar, tebal]
  const LIPAT_BADAN = [[3.4, -.17, 29, 62, 1.7, .22], [-2.2, .12, 33, 72, 2, .3], [-6.5, .2, 27, 55, 1.6, .22], [6.8, -.3, 27, 47, 1.4, .2], [1.2, -.12, 50, 80, 1.9, .16]];
  // Lengan: [posisi keliling, bentang, posisi panjang, kemiringan, lengkung, lebar, tebal]
  const LIPAT_LENGAN = [[.62, .34, .41, .5, .012, 1.15, .3], [.7, .36, .485, .26, .016, 1, .42], [.74, .36, .55, .02, .018, .95, .46], [.72, .34, .615, -.24, .018, 1.05, .4], [.55, .3, .69, -.5, .01, 1.2, .28], [-.45, .34, .53, .42, -.01, 1.5, .26], [-.3, .3, .66, -.35, .01, 1.5, .22], [.1, .4, .8, .3, .012, 1.2, .22], [-.7, .42, .845, -.14, .014, .95, .28], [.35, .46, .885, .12, .014, .85, .28], [-.2, .5, .925, -.08, .012, .75, .24]];
  const lipatLengan = (a, s, S, r, sg) => LIPAT_LENGAN.reduce((h, [a0, wa, s0, k, q, w, t], i) => { const g = sg > 0 ? 0 : 1, da = ((a - a0 - g * (i % 2 ? .1 : -.07) + 5) % 2) - 1, c = da * PI * r; return h + t * (g && i % 3 === 0 ? .75 : 1) * Math.exp(-((da / wa) ** 2)) * bukit((s - (s0 + g * (i % 2 ? .012 : -.01)) * S - k * c - q * c * c) / w); }, 0);

  const panelBox = (g, v) => isSleeve(v) ? { x: -g.O * 1.35, y: SHOULDER_Y - .5, w: g.O * 2.7, h: g.S + 1 } : { x: -g.W / 2 - 1, y: -1, w: g.W + 2, h: g.L + 2.5 };
  function mesh(rows, flip, fix) {
    const R = rows.length, C = rows[0].length, a = { position: [], uv: [], fA: [], bA: [], ao: [], lp: [] }, ix = [];
    for (const r of rows) for (const v of r) { a.position.push(...v.p); a.uv.push(...(v.uv || [0, 0])); a.fA.push(...v.F); a.bA.push(...v.B); a.ao.push(v.ao || 0); a.lp.push(v.lp || 0); }
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < C - 1; j++) { const p = i * C + j, s = p + C; flip ? ix.push(p, p + 1, s, p + 1, s + 1, s) : ix.push(p, s, p + 1, p + 1, s, s + 1); }
    const o = new THREE.BufferGeometry(); for (const n in a) o.setAttribute(n, new THREE.Float32BufferAttribute(a[n], { position: 3, ao: 1, lp: 1 }[n] || 2)); o.setIndex(ix); o.computeVertexNormals();
    const n = o.attributes.normal, set = (i, x, y, z) => { const l = Math.hypot(x, y, z) || 1; n.setXYZ(i, x / l, y / l, z / l); };
    if (fix === 'side') for (let i = 0; i < R; i++) for (const j of [0, C - 1]) { const p = i * C + j; set(p, n.getX(p), n.getY(p), 0); }
    if (fix === 'side') for (let j = 0; j < C; j++) if (j <= 15 || j >= C - 16) set(j, n.getX(j), n.getY(j), 0);
    if (fix === 'wrap' || fix === 'cincin') for (let i = 0; i < R; i++) { const p = i * C, s = p + C - 1, v = [n.getX(p) + n.getX(s), n.getY(p) + n.getY(s), n.getZ(p) + n.getZ(s)]; set(p, ...v); set(s, ...v); }
    // Arah permukaan yang dihaluskan, khusus untuk cahaya, supaya sambungan antar bagian bentuk tidak terlihat sebagai garis.
    let h = Float32Array.from(n.array); if (rows[0][0].nh) rows.flat().forEach((v, i) => h.set(v.nh, i * 3)); else if (fix === 'wrap') for (let k = 0; k < 26; k++) {
      const b = Float32Array.from(h); for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) { const p = (i * C + j) * 3, at = i ? p - C * 3 : p, bw = i < R - 1 ? p + C * 3 : p; for (const a of [0, 1, 2]) b[p + a] = (h[at + a] + 2 * h[p + a] + h[bw + a]) / 4; } h = b;
    }
    for (let p = 0; p < h.length; p += 3) { const l = Math.hypot(h[p], h[p + 1], h[p + 2]) || 1; h[p] /= l; h[p + 1] /= l; h[p + 2] /= l; }
    if (fix === 'wrap') for (let j = 0; j < C; j++) { const w = 1 - sm((Math.abs(j / (C - 1) * 2 - 1) - .1) / .2); for (const i of [0, 1]) for (const a of [0, 1, 2]) { const p = (i * C + j) * 3 + a; h[p] = mix(h[p], h[(2 * C + j) * 3 + a], w); } }
    // Lipatan buatan: permukaan didorong keluar masuk, dan arah cahayanya ikut miring sesuai kelandaian lipatan.
    if (rows.some(r => r.some(v => v.t))) {
      const P = o.attributes.position, A = Float32Array.from(P.array), H = Float32Array.from(h), T = (i, j) => rows[i][j].t || 0, lingkar = fix === 'wrap';
      for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) {
        const p = i * C + j, t = T(i, j), j0 = j ? j - 1 : lingkar ? C - 2 : j, j1 = j < C - 1 ? j + 1 : lingkar ? 1 : j, i0 = Math.max(0, i - 1), i1 = Math.min(R - 1, i + 1);
        const g = rows[i][j].landai; for (const [a, b, dt, ke] of [[i * C + j0, i * C + j1, T(i, j1) - T(i, j0), 0], [i0 * C + j, i1 * C + j, T(i1, j) - T(i0, j), 1]]) { const e = [0, 1, 2].map(q => A[b * 3 + q] - A[a * 3 + q]), l = e[0] ** 2 + e[1] ** 2 + e[2] ** 2; if (l > 1e-4) for (const q of [0, 1, 2]) h[p * 3 + q] -= (g ? g[ke] * Math.sqrt(l) : dt) * e[q] / l; }
        P.setXYZ(p, A[p * 3] + H[p * 3] * t, A[p * 3 + 1] + H[p * 3 + 1] * t, A[p * 3 + 2] + H[p * 3 + 2] * t);
      }
    }
    o.setAttribute('nh', new THREE.BufferAttribute(h, 3));
    return o;
  }

  // Garis V diukur dari foto V-neck referensi; tiap sisi dihaluskan sendiri supaya ujungnya tetap lancip.
  const vee = (l, r) => [...cat(l, 24), ...cat(r, 24).slice(1)];
  const V_OUT = vee([[321, 48], [331, 89], [351, 125], [384, 158], [428, 189], [467, 212]], [[467, 212], [506, 189], [550, 157], [583, 123], [603, 86], [613, 42]]);
  const V_IN = vee([[357, 24], [359, 55], [373, 87], [406, 123], [439, 149], [467, 167]], [[467, 167], [496, 149], [532, 121], [566, 85], [580, 52], [582, 22]]);
  const neckPts = (m, f) => f < 0 ? m.q.rimSeam : m.st.neck === 'v' ? V_OUT : m.q.neck;

  function body(m, f) {
    const { g, q, H } = m, K = 15, N = 44, L = along(q.shL), R = along(q.shR), nk = along(neckPts(m, f)), cols = [], b = panelBox(g, 'front'), low = Math.max(...neckPts(m, f).map(v => v[1])), hi = (m.nl[1] + m.nr[1]) / 2, nd = f > 0 ? g.neck : g.backNeck;
    const sh = (i, c) => { const t = 1 - Math.cos(PI / 2 * i / K); return c(t); };
    for (let i = 0; i < K; i++) cols.push(sh(i, L)); for (let i = 0; i <= N; i++) { cols.push(nk(i / N)); } for (let i = K - 1; i >= 0; i--) cols.push(sh(i, R));
    const hem = table(q.hem, 0, m.src.w), RR = 120, hemS = (q.hem[0][1] + q.hem.at(-1)[1]) / 2, grid = [];
    const tegak = m.st.kerah === 'berdiri', E = m.polo ? (tegak ? alas(m) : tepi(m)).map(p => m.V(...p).p) : null, eb = tegak ? .6 : 1.5;
    // Tinggi di pola dibaca dari profil garis tengah, supaya baris desain tetap lurus mendatar.
    const mid = [], mx = m.xc(hemS), kelim = (x, u) => { const z = m.depth(x, hemS, f), rata = m.cy + (hemS - m.cy) * JARAK / (JARAK - z); return f > 0 ? mix(rata, hem(x), (1 - u * u) * (m.polo ? .4 : 1)) : rata; }, my = kelim(mx, 0); for (let i = 0, d = 0; i <= 160; i++) { const y = mix(low, my, i / 160), p = m.V(m.nc, y, m.depth(m.nc, y, f)).p; if (i) d += len(sub(p, mid[i - 1].p)); mid.push({ p, d }); }
    const flatY = y => { if (y < low) return nd - (low - y) * (low > hi + 4 ? (nd - .4) / (low - hi) : 1 / m.ppc); if (y > my) return g.L + (y - my) / m.ppc * m.k[1]; const i = clamp((y - low) / (my - low) * 160, 0, 159.99), j = Math.floor(i); return mix(nd, g.L, mix(mid[j].d, mid[j + 1].d, i - j) / mid[160].d); };
    cols.forEach(([x0, y0], c) => {
      const Y0 = Math.max(y0, m.tip), u = c === 0 ? -1 : c === cols.length - 1 ? 1 : (x0 - m.xc(Y0)) / m.hw(Y0), col = []; let yb = hemS;
      const xe = m.xc(hemS) + u * m.hw(hemS); yb = kelim(xe, u);
      for (let r = 0; r <= RR; r++) {
        const y = mix(y0, yb, Math.pow(r / RR, 1.15)), Y = Math.max(y, m.tip), x = r ? m.xc(Y) + u * m.hw(Y) : x0, z = (!r && (c <= K || c >= cols.length - 1 - K)) || (Math.abs(u) === 1 && y >= m.arm) ? 0 : m.depth(x, y, f);
        let ao = 0; if (E && y < 300) { const w = m.V(x, y, z).p; let n = 1e9; for (const e of E) n = Math.min(n, len(sub(e, w))); ao = .3 * Math.exp(-((n / eb) ** 2)); }
        const tl = m.st.long ? .75 : .42, h = (y - m.arm) / (hemS - m.arm); if (ao < .01) ao = -.2 * sm((h + .35) / .3) * (1 - sm((h - tl + .3) / .4));
        const v = m.V(x, y, z, { ao }); if (f < 0 && !m.polo) v.B = [2 * m.xc(Y) - x, y]; v.x = x; v.y = y; if (f > 0) v.F = [x, Math.min(y, hem(x) - 3)]; col.push(v);
      }
      for (const v of col) {
        let s = 0, pz = m.depth(m.xc(Math.max(v.y, m.tip)), v.y, f, v.x), x1 = m.xc(Math.max(v.y, m.tip)), n = 22; const w = v.x - x1; for (let i = 1; i <= n; i++) { const z = m.depth(x1 + w * Math.sin(PI / 2 * i / n), v.y, f, v.x), dx = w * (Math.sin(PI / 2 * i / n) - Math.sin(PI / 2 * (i - 1) / n)) / m.ppc; s += Math.hypot(dx * (JARAK - z) / JARAK, z - pz); pz = z; }
        s *= m.k[0] * Math.sign(w) * f; const y = flatY(v.y); v.cm = [s, y]; v.uv = [(s - b.x) / b.w, 1 - (y - b.y) / b.h];
      }
      grid.push(col);
    });
    const arahC = medan(m); grid.forEach((col, c) => col.forEach((v, r) => {
      v.nh = arahC(v.x, v.y, f); const e = (Math.abs(grid[v.cm[0] * f < 0 ? 0 : grid.length - 1][r].cm[0]) - Math.abs(v.cm[0])) * f, y = 25 + (v.y - m.arm) / m.ppc; if (Math.abs(e) > 14 || y < 25) return;
      const kiri = v.x < m.xc(v.y) ? 1 : 0, H = (e, y) => (1 - sm((Math.abs(e) - 7) / 6)) * LIPAT_BADAN.reduce((h, [c0, k, a, b, w, t], i) => y < a || y > b ? h : h + t * (kiri && i % 2 ? .7 : 1) * sm((y - a) / 9) * (1 - sm((y - b + 12) / 12)) * bukit((e - c0 * (kiri ? .8 : 1) - k * (y - a)) / w), 0);
      v.t = H(e, y); v.landai = [(H(e + .05, y) - v.t) * 20 * f * (kiri ? 1 : -1), (H(e, y + .05) - v.t) * 20];
    }));
    (m.hemPts ||= {})[f > 0 ? 'front' : 'back'] = grid.map(c => c.at(-1).cm).sort((a, b) => a[0] - b[0]);
    (m.sudut ||= {})[f] = [0, 1].map(s => [...Array(UJUNG)].map((_, i) => grid[s ? K + N - i : K + i][0]));
    return mesh(grid[0].map((_, r) => grid.map(c => c[r])), f < 0, 'side');
  }

  // Penutup kecil di dua sudut leher: menyambung tepi kain depan dan belakang di bawah rib supaya tidak ada celah di bahu.
  const UJUNG = 2, sudutLeher = m => [0, 1].map(s => mesh([m.sudut[1][s], m.sudut[-1][s]], !s));

  function sleeve(m, sg) { // sg = 1: lengan kiri pemakai, di kanan foto
    const { g, q } = m, s = sg > 0 ? 'R' : 'L', view = sg > 0 ? 'left' : 'right', bx = panelBox(g, view), O = along(q['out' + s]), I = along(q['in' + s]), A = along(q['arm' + s]), C = along(q['cuf' + s]);
    const at = (t, c) => { const o = O(t), i = I(t); return [mix(i[0], o[0], c), mix(i[1], o[1], c)]; }, O1 = O(1), I1 = I(1), ax = Math.hypot(O1[0] - I1[0], O1[1] - I1[1]) / 2 / m.ppc, rh = 7.6;
    const short = (t, ph, f) => {
      const ca = (1 + Math.cos(PI * ph)) / 2, sn = Math.sin(PI * ph), p = at(t, ca), p0 = at(0, ca), a = A(ph), w = (1 - t) ** 2, z0 = 9.4, rz = mix(z0, rh, sm(t * 1.1)); let z = f * rz * sn + .8 * t;
      p[0] += w * (a[0] - p0[0]); p[1] += w * (a[1] - p0[1]); z += w * (m.depth(a[0], a[1], f) * (ph > .999 ? 0 : 1) - f * z0 * sn);
      if (f > 0) { const c = C(1 - ca), h = at(1, ca); p[0] += (c[0] - h[0]) * t * t; p[1] += (c[1] - h[1]) * t * t; }
      return [p[0], p[1], z];
    };
    const S0 = 21.3, ratio = g.S / m.k[1] / S0, mid = t => at(t, .5), m8 = mid(.8), m5 = mid(.45), dl = Math.hypot(m8[0] - m5[0], m8[1] - m5[1]), dir = [(m8[0] - m5[0]) / dl, (m8[1] - m5[1]) / dl], nrm = [dir[1] * sg, -dir[0] * sg], wr = g.O / m.k[0] / PI * 2;
    const P = (t, ph, f) => {
      if (!g.long) { const p = short(t, ph, f), e = (ratio - 1) * S0 * m.ppc * t * t; return [p[0] + dir[0] * e, p[1] + dir[1] * e, p[2]]; }
      const T = t * ratio; if (T <= .7) return short(T, ph, f);
      const h = (T - .7) / (ratio - .7), p7 = short(.7, ph, f), c7 = at(.7, .5), L = (T - .7) * S0 * m.ppc, ram = h * .7 + .3 * sm(h), r7 = Math.hypot(at(.7, 1)[0] - at(.7, 0)[0], at(.7, 1)[1] - at(.7, 0)[1]) / 2, ca = Math.cos(PI * ph), sn = Math.sin(PI * ph);
      const rx = mix(r7, wr / 2 * m.ppc * 1.06, ram), bl = sm(h * 5), cxx = c7[0] + dir[0] * L - sg * 34 * h * h, cyy = c7[1] + dir[1] * L, X = cxx + nrm[0] * rx * ca, Y = cyy + nrm[1] * rx * ca, Z = f * mix(rh + .4, wr / 2 * 1.12, ram) * sn + 5 * h * h;
      return [mix(p7[0] + dir[0] * L, X, bl), mix(p7[1] + dir[1] * L, Y, bl), mix(p7[2], Z, bl)];
    };
    const NR = g.long ? 170 : 54, NC = g.long ? 40 : 34, rows = [], tp = m.V(...O(0), 0).p, turun = p => { const w = m.V(p[0], p[1], p[2]).p; return (w[0] - tp[0]) * dir[0] / m.k[0] * m.k[1] + (tp[1] - w[1]) * dir[1]; }, cuff = m.st.cuff ? 1 - 2.3 / g.S : 9;
    for (let r = 0; r <= NR; r++) {
      const row = [], t = Math.max(0, r - 1) / (NR - 1); for (let c = -NC; c <= NC; c++) {
        const a = c / NC, ph = Math.abs(a), f = a >= 0 ? 1 : -1, p = P(t, ph, f); let ts = t; if (g.long) { const T = t * ratio; ts = T < .55 ? T : .55 + (T - .55) / (ratio - .55) * .45; }
        const l = g.long ? short(ts, ph, f) : p; const cs = .05 * sm((t - cuff) / .035); if (cs) { const o = P(t, 0, 1), i = P(t, 1, 1); p[0] = mix(p[0], (o[0] + i[0]) / 2, cs); p[1] = mix(p[1], (o[1] + i[1]) / 2, cs); p[2] *= 1 - cs; }
        if (!r) { p[0] -= sg * 7; p[1] += 3; p[2] *= .95; } else if (r === 1) { const at = 1 - sm(ph / .1); p[0] -= sg * (1.5 + 3 * at); p[1] -= 1 + 3 * at; }
        const v = m.V(p[0], p[1], p[2]), lv = m.V(l[0], l[1], l[2]); v.F = lv.F; v.B = m.polo ? lv.B : [2 * m.nc - lv.B[0], lv.B[1]]; v.ao = .1 * sm((ph - .75) * 4) * (1 - t);
        const y = SHOULDER_Y + turun(p) + t * t * (g.S - turun(P(1, ph, f))); v.yy = y; if (g.long) { const T = t * ratio; v.lp = sm((T - .5) / .25); v.t = v.lp * lipatLengan(a, t * g.S, g.S, mix(7.4, wr / 2, t), sg) * (1 - sm((t - (g.S - 3) / g.S) * g.S / 2)); } row.push(v);
      }
      // Lebar di pola = jarak sebenarnya di kain, dihitung dari garis tengah lengan ke dua arah.
      row[NC].u = 0; for (const s of [1, -1]) for (let j = 1; j <= NC; j++) { const v = row[NC + s * j], w = row[NC + s * (j - 1)]; v.u = w.u - sg * s * Math.sqrt(Math.max(1e-4, len(sub(v.p, w.p)) ** 2 - (v.yy - w.yy) ** 2)); }
      for (const v of row) v.uv = [(v.u - bx.x) / bx.w, 1 - (v.yy - bx.y) / bx.h]; rows.push(row);
    }
    // Dua baris pangkal terselip di bawah badan. Di puncak bahu, cahayanya disamakan dengan kain di bawahnya supaya tidak jadi celah gelap.
    for (const r of [0, 1]) rows[r].forEach((v, c) => { const w = 1 - sm((Math.abs(c / NC - 1) - .1) / .2), a = rows[3][c]; v.F = [mix(v.F[0], a.F[0], w), mix(v.F[1], a.F[1], w)]; v.B = [mix(v.B[0], a.B[0], w), mix(v.B[1], a.B[1], w)]; });
    return { G: mesh(rows, sg > 0, 'wrap'), view };
  }

  function rib(m) {
    // Satu cincin utuh: garis luar dan garis dalam rib menyambung dari depan ke belakang, lalu dihaluskan melingkar.
    const v = m.st.neck === 'v', N = 96, M2 = 64, T = N + M2, prof = [[-.32, -.2], [-.04, -.02], [.02, .22], [.12, .38], [.5, .46], [.86, .4], [.97, .2], [1, -.1], [.97, -.4], [.7, -.55]];
    const a = along(neckPts(m, 1)), b = along(v ? V_IN : m.q.inner), c = along(m.q.rimSeam), d = along(m.q.rimTop);
    const cincin = (dp, bl, dalam, n = 24) => { let L = []; for (let i = 0; i < N; i++) { const p = dp(i / N), s = a(i / N); L.push([p[0], p[1], m.depth(s[0], s[1], 1) * (dalam ? .81 : 1)]); } for (let i = 0; i < M2; i++) { const p = bl(1 - i / M2), s = c(1 - i / M2); L.push([p[0], p[1], m.depth(s[0], s[1], -1) * (dalam ? .92 : 1)]); }
      // Ujung V tetap lancip: titik di sekitar tengah depan tidak ikut dihaluskan.
      for (let k = 0; k < n; k++) L = L.map((p, i) => { const q = L[(i + T - 1) % T], r = L[(i + 1) % T], w = v ? sm((Math.abs(i - N / 2) - 12) / 14) : 1; return p.map((e, x) => mix(e, (q[x] + 2 * e + r[x]) / 4, w)); }); return L; };
    const A0 = cincin(a, c, false, 0), A = cincin(a, c, false, 6), B = cincin(b, d, true), jarak = [0]; for (let i = 1; i <= T; i++) { const p = A[i - 1], q = A[i % T]; jarak.push(jarak[i - 1] + Math.hypot((q[0] - p[0]) / m.ppc, (q[1] - p[1]) / m.ppc, q[2] - p[2])); }
    const pas = Math.round(jarak[T] / .24) * .24 / jarak[T];
    return [mesh(prof.map(([t, e]) => [...Array(T + 1)].map((_, k) => {
      const i = k % T, p = t < -.1 ? A0[i] : A[i], q = B[i], o = [(p[0] - m.nc) / m.ppc, p[2] + .5], l = Math.hypot(...o) || 1, depan = sm(o[1] / l * 1.4), E = e * mix(.8, 1, depan), tt = t < 0 ? t * mix(1, .4, sm((depan - .6) / .4)) * (1 + .7 * Math.exp(-((o[1] / l / .35) ** 2))) : t;
      const w = m.V(mix(p[0], q[0], tt) + o[0] / l * E * m.ppc, mix(p[1], q[1], tt), mix(p[2], q[2], tt) + o[1] / l * E, { uv: [jarak[k] * pas, t], lp: 1 - depan, ao: v ? (.2 * (t <= 0) + .1 * (t > .96)) * depan : 0 }); return w;
    })), true, 'cincin')];
  }

  // Garis ujung daun kerah di permukaan kain: dari lancip depan, lewat bahu, ke tengkuk.
  function tepi(m) {
    if (m.tepi) return m.tepi; const E = m.q.E, n = 16, zs = { 4: 1.6, 5: -1.2, 6: -4 }, xs = { 4: 297, 5: 301, 6: 317, 7: 352 };
    const pts = [...Array(n + 1)].map((_, i) => {
      const h = Math.min(i, n - i), kan = i > 8, x = xs[h] ? (kan ? 2 * m.nc - xs[h] : xs[h]) : E[i][0];
      if (zs[h] === undefined) { const y = h >= 7 ? 131 : E[i][1]; return [x, y, m.depth(x, y, h >= 7 ? -1 : 1)]; }
      const f = zs[h] < 0 ? -1 : 1; let lo = m.ridge(x, f < 0), hi = lo + 120; for (let j = 0; j < 20; j++) { const c = (lo + hi) / 2; Math.abs(m.depth(x, c, f)) > Math.abs(zs[h]) ? hi = c : lo = c; } return [x, lo, zs[h]];
    });
    return m.tepi = cat(pts, 96);
  }

  // Garis leher penuh satu putaran, dari tengah depan ke kiri, lewat tengkuk, kembali ke tengah depan.
  function alas(m) {
    if (m.alas) return m.alas; const a = along(m.q.neck), b = along(m.q.rimSeam), p = [];
    for (let i = 0; i <= 26; i++) { const [x, y] = a(.5 - .47 * i / 26); p.push([x, y, m.depth(x, y, 1)]); }
    for (let i = 2; i <= 24; i++) { const [x, y] = b(i / 26); p.push([x, y, m.depth(x, y, -1)]); }
    for (let i = 26; i >= 0; i--) { const [x, y] = a(.5 + .47 * i / 26); p.push([x, y, m.depth(x, y, 1)]); }
    const L = cat(p, 180); return m.alas = L.map((q, i) => { const w = Math.min(5, i, 180 - i), o = [0, 0, 0]; let s = 0; for (let j = -w; j <= w; j++) { const g = Math.exp(-((j / (w || 1) * 1.6) ** 2)); s += g; for (const a of [0, 1, 2]) o[a] += L[i + j][a] * g; } return o.map(v => v / s); });
  }
  // Kerah shanghai: pita tegak setinggi 3 cm yang mengikuti garis leher, sedikit condong ke dalam.
  function berdiri(m) {
    const p = alas(m), N = p.length - 1, pc = m.ppc, jarak = [0]; for (let i = 1; i <= N; i++) jarak.push(jarak[i - 1] + Math.hypot((p[i][0] - p[i - 1][0]) / pc, (p[i][1] - p[i - 1][1]) / pc, p[i][2] - p[i - 1][2]));
    const T = jarak[N], celah = { belah: BELAH + .15, polos: -.02 }[m.st.buka] ?? .1, bulat = celah > 0 ? 1 : 0, C = 200;
    const di = s => { let i = 1; while (i < N && jarak[i] < s) i++; const u = clamp((s - jarak[i - 1]) / (jarak[i] - jarak[i - 1] || 1), 0, 1); return [0, 1, 2].map(a => mix(p[i - 1][a], p[i][a], u)); };
    const prof = [[-.24, .3], [-.14, .44], [.03, .38], [.35, .25], [.7, .22], [.95, .17], [1, .08], [1, -.02], [.95, -.09], [.6, -.08], [.2, -.1], [-.05, -.16], [-.22, -.3]], kol = [];
    for (let j = 0; j <= C; j++) {
      // Kolom lebih rapat di dekat bukaan supaya sudut bulatnya halus.
      const v = j / C, w = v - .8 * Math.sin(2 * PI * v) / (2 * PI), s = mix(celah, T - celah, w), q = di(s), d = Math.min(s, T - s) - celah, r = 1.1, sudut = bulat && d < r ? r - Math.sqrt(Math.max(0, r * r - (r - d) ** 2)) : 0;
      const o = [(q[0] - m.nc) / pc, q[2] + .5], l = Math.hypot(...o) || 1, depan = sm((q[2] + 1) / 6), H = 3 - sudut, miring = mix(.12, .3, depan), tipis = bulat ? sm(d / .25) * .85 + .15 : 1;
      kol.push(cat(prof.map(([h, e]) => { const naik = h * H, k = e * tipis - Math.max(0, naik) * miring; return [q[0] + o[0] / l * k * pc, q[1] - naik * pc, q[2] + o[1] / l * k, h]; }).map(a => a.slice(0, 3)), 48));
    }
    return [mesh(kol[0].map((_, r) => kol.map((c, j) => {
      const luar = r <= 26, v = m.V(...c[r], { uv: [j * .2, r * .13], ao: luar ? .16 * (1 - sm((r - 2) / 9)) : .1 + .1 * sm((r - 28) / 16) });
      // Foto referensinya berkerah lipat, jadi cahaya diambil dari bagian daun yang rata.
      v.F = [m.nc - 92, 196 + r * .4]; return v;
    })), false)];
  }

  // Kerah polo: tegak di leher, melipat di puncak, lalu daunnya jatuh ke luar dengan jarak dari badan.
  function collar(m) {
    const { q } = m, n = 16, S = 96, zk = [0, 0, 0, 0, 1.3, -.9, -3.7, -5.5, -6.1], K = [], Nn = [], pc = m.ppc;
    // Arah keluar permukaan kain, satuan cm (y ke bawah seperti foto).
    const arah = ([x, y, z]) => { const f = z < 0 ? -1 : 1, R = m.ridge(x, f < 0), Y = Math.max(y, R + 3), D = (a, b) => Math.abs(m.depth(a, b, f)), gx = (D(x + 3, Y) - D(x - 3, Y)) / 6 * pc, gy = (D(x, Y + 2) - D(x, Y - 2)) / 4 * pc, l = Math.hypot(gx, gy, 1); return [-gx / l, -gy / l, f / l]; };
    const geser = (p, a, c) => [p[0] + a[0] * c * pc, p[1] + a[1] * c * pc, p[2] + a[2] * c];
    const luar = (p, c) => { for (let i = 0; i < 4; i++) { const f = p[2] < 0 ? -1 : 1; if (p[1] <= m.ridge(p[0], f < 0)) break; const a = arah(p), s = (Math.abs(p[2]) - Math.abs(m.depth(p[0], p[1], f))) * Math.abs(a[2]); if (s >= c) break; p = geser(p, a, Math.min(1.5, c - s)); } return p; };
    for (let i = 0; i <= n; i++) {
      const h = Math.min(i, n - i), k = q.K[i], sd = i < 8 ? 1 : -1, zf = h < 4 ? m.depth(k[0], k[1], 1) + [.4, 1, 1.2, 1][h] : zk[h]; K.push([k[0], k[1], zf]);
      Nn.push([[k[0] - 3 * sd, k[1] + 3, zf - .3], [k[0] + 3 * sd, k[1] + 7, zf - .8], [k[0] + 4 * sd, k[1] + 9, zf - 1], [k[0] + 4 * sd, k[1] + 12, zf - .9], [k[0] + 5 * sd, 132, .5], [k[0] + 5 * sd, 138, -1.6], [k[0] + 3 * sd, 141, -3.4], [k[0], 143, -4.8], [k[0], 144, -5.2]][h]);
    }
    const k = cat(K, S), nn = cat(Nn, S), rapi = L => L.map((p, i) => { const w = Math.min(5, i, S - i), o = [0, 0, 0]; let s = 0; for (let j = -w; j <= w; j++) { const g = Math.exp(-((j / (w || 1) * 1.6) ** 2)); s += g; for (const a of [0, 1, 2]) o[a] += L[i + j][a] * g; } return o.map(v => v / s); });
    const N3 = rapi(tepi(m).map(arah)), ujung = rapi(tepi(m).map((p, i) => geser(p, N3[i], mix(.75, 1.15, sm(Math.min(i, S - i) / 26)))));
    const rapat = i => mix(.3, 1, sm(Math.min(i, S - i) / 10)); // di dekat kancing daun kerah merapat ke kakinya
    const lapis = (t, b0) => rapi(k.map((p, i) => { const b = b0 * rapat(i), e = ujung[i], o = [(p[0] - m.nc) / pc, p[2] + .5], l = Math.hypot(...o) || 1; return luar([mix(p[0], e[0], t) + o[0] / l * pc * b, mix(p[1], e[1], t), mix(p[2], e[2], t) + o[1] / l * b], mix(.75 * rapat(i), .75, t)); }));
    const T = [[.05, .3], [.22, .65], [.45, .8], [.7, .55], [.9, .2]].map(q => lapis(...q)), dalam = T[3];
    const cols = k.map((p, i) => {
      const N_ = nn[i], o = [(p[0] - m.nc) / pc, p[2] + .5], l = Math.hypot(...o) || 1, e = ujung[i], a = N3[i], turun = [(e[0] - dalam[i][0]) / pc, (e[1] - dalam[i][1]) / pc, e[2] - dalam[i][2]], d = Math.hypot(...turun) || 1, td = turun.map(v => v / d), tb = sm(Math.min(i, S - i) / 12);
      const tebal = geser(geser(e, td, .1 * tb), a, -.17 * tb), bawah = geser(e, a, -.36 * tb), naik = geser(dalam[i], a, -.45 * tb);
      return cat([N_, [mix(N_[0], p[0], .55), mix(N_[1], p[1], .55), mix(N_[2], p[2], .55)], [p[0] - o[0] / l * pc * .16, p[1] + 3, p[2] - o[1] / l * .16], p, ...T.map(q => q[i]), e, tebal, bawah, naik], 48);
    });
    const daun = mesh(cols[0].map((_, r) => cols.map((c, i) => {
      const v = m.V(c[r][0], c[r][1], c[r][2], { uv: [i * .46, r * .2], ao: (r > 42 ? .3 : r > 38 ? .1 : 0) * sm(Math.min(i, S - i) / 12) });
      // Lipatan mengambil cahaya dari tengah daun, bukan dari celah gelap di dalam leher pada foto.
      if (r >= 12 && r < 24) { const w = .3 * (1 - (r - 12) / 12), a = c[12], b = c[36]; v.F = [v.F[0] + (b[0] - a[0]) * w, v.F[1] + (b[1] - a[1]) * w]; }
      return v;
    })), true);
    // Kaki kerah: pita tipis yang membungkus tepi leher badan, menyambung dua daun di atas kancing.
    const nk = along(q.neck), J = 90, kaki = [[7, .06], [6, .16], [0, .2], [-4, .14], [-5, 0], [-4, -.14], [2, -.3], [12, -.45]];
    // Kalau bukaannya belahan V, pita ini berhenti di tepi belahan.
    const belah = m.st.buka === 'belah', cari = x => { let a = 0, b = 1; for (let i = 0; i < 24; i++) { const c = (a + b) / 2; nk(c)[0] < x ? a = c : b = c; } return a; }, celah = [-1, 1].map(s => cari(m.cx + s * (BELAH + .1) * pc));
    const pita = (belah ? [[0, celah[0]], [celah[1], 1]] : [[0, 1]]).map(([t0, t1]) => mesh(kaki.map(([dy, e]) => [...Array(J + 1)].map((_, j) => { const t = mix(t0, t1, j / J), [x, y] = nk(t), w = sm(Math.min(t, 1 - t) * J / 14), z = m.depth(x, y + Math.max(0, dy), 1); return m.V(x, y + dy * w, z + e * w, { ao: e < 0 ? .03 : 0 }); })), false));
    return [daun, ...pita];
  }

  // ---------- adegan ----------
  let R, scene, cam, root, cv, M = {}, cur, key = '', tex = {}, need = false, stRef, shadow; const light = {};
  const o = { yaw: 0, pitch: .02, zoom: 1, ty: 0, tp: .02, tz: 1, auto: false, pad: 0, shift: .55 };
  const VERT = `attribute vec2 fA, bA; attribute vec3 nh; attribute float ao, lp; uniform bool flat2; varying vec2 vU, vF, vB; varying vec3 vN, vC, vP, vE; varying float vA, vL;
    void main(){ vL = lp; vU = uv; vF = fA; vB = bA; vN = normal; vC = normalMatrix * nh; vP = position; vA = ao; vec4 e = modelViewMatrix * vec4(position, 1.); vE = -e.xyz; gl_Position = flat2 ? vec4(uv * 2. - 1., 0., 1.) : projectionMatrix * e; }`;
  // Lipatan kain berasal dari foto (foto dibagi versi buramnya), sedangkan cahaya besarnya dihitung dari arah lampu yang ikut kamera.
  // Jadi terang-gelapnya berubah waktu kaos diputar. Bagian yang tidak ada di foto (sisi samping, lengan panjang) dilipat lewat bentuknya.
  // Pola datar (flat2) memakai lipatan dan lampu yang sama, dilihat lurus dari depan.
  const FRAG = `precision highp float; varying vec2 vU, vF, vB; varying vec3 vN, vC, vP, vE; varying float vA, vL; uniform sampler2D map, tF, tB, sF, sB; uniform vec4 cF, cB; uniform vec3 color; uniform vec2 cm; uniform bool useMap, flat2, inside, rim; uniform float gain, rusuk;
    float pick(sampler2D t, vec2 p, vec4 c){ vec2 u = (p - c.xy) / c.zw; return texture2D(t, vec2(u.x, 1. - u.y)).r; }
    float lembut(sampler2D t, vec2 p, vec4 c){ return (pick(t, p + vec2(.9, .4), c) + pick(t, p + vec2(-.4, .9), c) + pick(t, p + vec2(-.9, -.4), c) + pick(t, p + vec2(.4, -.9), c)) / 4.; }
    float acak(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float riak(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(acak(i), acak(i + vec2(1., 0.)), f.x), mix(acak(i + vec2(0., 1.)), acak(i + 1.), f.x), f.y); }
    float rajut(vec2 p){ p /= vec2(.11, .09); vec2 w = fwidth(p); float x = abs(fract(p.x) - .5), h = (.5 + .5 * cos(6.2832 * (p.y + x * 1.3))) * (1. - smoothstep(.3, .5, x)); return (h - .42) * (1. - smoothstep(.16, .4, max(w.x, w.y))); }
    float lipatan(vec3 n, float g){ float d = n.z > 0. ? lembut(tF, vF, cF) / max(.05, pick(sF, vF, cF)) : lembut(tB, vB, cB) / max(.05, pick(sB, vB, cB));
      d = rusuk < 0. ? 1. : mix(1., d, smoothstep(.26, .68, abs(n.z)) * (1. - vL)); d = pow(d, 1.25 + .7 * g); return d > 1. ? 1. + (d - 1.) * (.75 - .4 * g) : d; }
    float sinar(vec3 k){ return .3 + .62 * pow(dot(k, normalize(vec3(.34, .5, .8))) * .5 + .5, 1.5) + .05 * max(k.y, -.6); }
    float datar(){ vec3 n = normalize(vN); return mix(1., lipatan(n, 0.), .65 * smoothstep(.5, .85, abs(n.z))) * pow(sinar(normalize(vec3((vU.x - .5) * .8, .12, 1.))) / .87, .7) * (1. - max(vA, 0.)); }
    void main(){
      if (flat2) { gl_FragColor = vec4(1., 0., 0., clamp(1. - datar() / 1.02, 0., 1.)); return; }
      vec4 q = texture2D(map, vU); if (useMap && q.a < .5) discard; vec3 c = useMap ? q.rgb : color; float y = dot(c, vec3(.299, .587, .114)), gelap = 1. - y;
      vec3 n = normalize(vN), k = normalize(vC), v = normalize(vE); float nv0 = dot(n, v); bool balik = rim && dot(k, v) < -.02 - fwidth(nv0) * 1.5, tipis = inside && gain > .9 && abs(nv0) < fwidth(nv0) * 2. + .01; if (balik || (inside && !tipis)) k = -k; if (inside) n = -n;
      float w = smoothstep(.26, .68, abs(n.z)), d = lipatan(n, gelap);
      vec3 l = normalize(vec3(.34, .5, .8)); float e = dot(k, l) * .5 + .5, L = sinar(k);
      bool dalam = (inside && !tipis) || (rim && balik); if (dalam) L *= .66;
      L *= d * (1. + min(vA, 0.) * (1. - w)) * (1. - max(vA, 0.));
      vec2 p = vU * cm; float serat = (riak(p * vec2(5., 3.2)) - .5) * .018 + rajut(p) * .13;
      if (rusuk > 0.) { float f = p.x / .24, a = 1. - smoothstep(.25, .6, fwidth(f)); serat = rusuk * a * (abs(fract(f) - .5) * 2. - .5); }
      L *= 1. + serat; L = pow(max(L, 0.), 1. - .3 * gelap);
      float nv = max(dot(k, v), 0.), halus = pow(1. - nv, 3.) * .11 + pow(max(dot(k, normalize(l + v)), 0.), 10.) * .035;
      gl_FragColor = vec4(c * L * gain + (dalam ? 0. : halus * d * d * (.25 + .75 * gelap) + gelap * .05 * e * d * d), 1.); }`;
  const photos = {};
  function photo(url, pakai = '') {
    const id = pakai + url; if (photos[id]) return photos[id];
    const t = photos[id] = new THREE.Texture(), i = new Image(); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
    t.buram = new THREE.Texture(); t.buram.generateMipmaps = false; t.buram.minFilter = THREE.LinearFilter;
    t.ready = new Promise(ok => { i.onload = () => { t.image = pakai ? ratakan(i, pakai) : i; t.buram.image = buram(t.image); t.buram.needsUpdate = t.needsUpdate = true; need = true; ok(); }; i.src = url; }); return t;
  }
  // Versi buram foto: hanya menyisakan terang-gelap besar, tanpa lipatan.
  function buram(img) {
    const W = img.naturalWidth || img.width, H = img.naturalHeight || img.height, w = 96, h = Math.round(w * H / W), t = mk(W / 4, H / 4), c = mk(w, h), x = c.getContext('2d'); t.getContext('2d').drawImage(img, 0, 0, t.width, t.height); x.imageSmoothingQuality = 'high'; x.drawImage(t, 0, 0, w, h);
    const im = x.getImageData(0, 0, w, h), D = im.data, r = 14, K = [...Array(2 * r + 1)].map((_, i) => Math.exp(-(((i - r) / 7) ** 2))); let a = Float32Array.from({ length: w * h }, (_, i) => D[i * 4]);
    for (const [dx, dy] of [[1, 0], [0, 1]]) { const b = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) { let s = 0, n = 0; for (let j = -r; j <= r; j++) { const X = q + j * dx, Y = y + j * dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; s += a[Y * w + X] * K[j + r]; n += K[j + r]; } b[y * w + q] = s / n; } a = b; }
    a.forEach((v, i) => { D[i * 4] = D[i * 4 + 1] = D[i * 4 + 2] = v; }); x.putImageData(im, 0, 0); return c;
  }
  // Foto polo menyimpan bayangan daun kerah dan bekas jalur kancing. Kalau modelnya tidak memakai bagian itu, areanya diisi halus dari kain di sekelilingnya.
  function ratakan(img, pakai) {
    const w = img.naturalWidth, h = img.naturalHeight, c = mk(w, h), x = c.getContext('2d'); x.drawImage(img, 0, 0);
    for (const [X, Y, W, H] of pakai === 'kerah' ? [[262, 96, 292, 224], [356, 176, 100, 220]] : [[356, 176, 100, 220]]) {
      const im = x.getImageData(X, Y, W, H), D = im.data, k = 4, a = Math.floor(W / k), b = Math.floor(H / k), v = new Float32Array(a * b), tepi = (i, j) => i < 2 || i > a - 3 || j > b - 3 || (pakai !== 'kerah' && j < 2);
      for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { let s = 0; for (let q = 0; q < k; q++) for (let p = 0; p < k; p++) s += D[((j * k + q) * W + i * k + p) * 4]; v[j * a + i] = tepi(i, j) ? s / k / k : -1; }
      for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) if (v[j * a + i] < 0) v[j * a + i] = mix(v[j * a], v[j * a + a - 1], i / (a - 1));
      for (let n = 0; n < 500; n++) for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) if (!tepi(i, j)) v[j * a + i] = (v[j * a + i - 1] + v[j * a + i + 1] + v[Math.max(0, j - 1) * a + i] + v[(j + 1) * a + i]) / 4;
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const u = clamp(i / k - .5, 0, a - 1.01), q = clamp(j / k - .5, 0, b - 1.01), p = Math.floor(u), o = Math.floor(q), z = mix(mix(v[o * a + p], v[o * a + p + 1], u - p), mix(v[(o + 1) * a + p], v[(o + 1) * a + p + 1], u - p), q - o), s = sm(Math.min(i, W - 1 - i, H - 1 - j, pakai === 'kerah' ? 99 : j) / 18), g = (j * W + i) * 4;
        D[g] = D[g + 1] = D[g + 2] = mix(D[g], z, s);
      }
      x.putImageData(im, X, Y);
    }
    return c;
  }
  function init(canvas) {
    cv = canvas; R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(26, 1, 10, 900);
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 4, 128, 128, 126); g.addColorStop(0, 'rgba(28,26,22,.5)'); g.addColorStop(.45, 'rgba(28,26,22,.2)'); g.addColorStop(1, 'rgba(28,26,22,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); shadow.rotation.x = -PI / 2; scene.add(shadow);
    requestAnimationFrame(loop);
  }
  const blankTex = () => M.blank ||= new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  function kain(m, kind, p = {}) {
    const s = m.src, full = [0, 0, s.w, s.h], v = kind === 'rib' && m.st.neck === 'v' ? 'body' : kind, F = s[v] , B = m.polo ? kind === 'rib' ? s.ribb : s.back : s.body, u = { map: { value: blankTex() }, color: { value: new THREE.Vector3(1, 1, 1) }, useMap: { value: false }, tF: { value: photo(F, m.polo && kind === 'body' ? m.st.kerah === 'berdiri' ? 'kerah' : ['zip', 'belah', 'polos'].includes(m.st.buka) ? 'jalur' : '' : '') }, tB: { value: photo(B) }, cF: { value: new THREE.Vector4(...(v === 'body' ? full : s.crop)) }, cB: { value: new THREE.Vector4(...(m.polo ? kind === 'rib' ? s.cropb : [0, 0, s.bw, s.bh] : full)) }, gain: { value: 1 }, flat2: { value: false }, inside: { value: false }, rim: { value: false }, cm: { value: new THREE.Vector2(1, 1) }, rusuk: { value: 0 } };
    u.sF = { value: u.tF.value.buram }; u.sB = { value: u.tB.value.buram };
    for (const n in p.u || {}) u[n].value = p.u[n]; return new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, side: p.side ?? THREE.FrontSide, extensions: { derivatives: true } });
  }
  const setCol = (m, h) => { const [r, g, b] = rgb(h); m.uniforms.color.value.set(r / 255, g / 255, b / 255); };
  function part(G, mat, back) { const a = new THREE.Mesh(G, mat); root.add(a); if (back) root.add(new THREE.Mesh(G, back)); return a; }
  function build(st) {
    stRef = st; const k = JSON.stringify([st.neck, st.kerah, st.buka, st.fit, st.long, st.cuff, st.sizes[st.fit][st.size]]);
    if (k !== key) {
      key = k; if (root) { scene.remove(root); root.traverse(q => { q.geometry?.dispose(); q.material?.dispose(); }); } root = new THREE.Group(); scene.add(root);
      cur = model(st); const g = cur.g; M.panels = {}; for (const t of Object.values(tex)) t.t.dispose(); tex = {};
      M.inB = kain(cur, 'inn', { side: THREE.BackSide, u: { inside: true } }); M.inS = kain(cur, 'inn', { side: THREE.BackSide, u: { inside: true, gain: .82 } }); M.rib = kain(cur, 'rib', { side: THREE.DoubleSide, u: { rim: true, rusuk: cur.polo ? st.kerah === 'berdiri' ? -1 : .07 : .13 } });
      const pola = (mt, v) => { const p = panelBox(g, v); mt.uniforms.cm.value.set(p.w, p.h); }; pola(M.inB, 'front'); pola(M.inS, 'left');
      const add = (G, v, back) => { const mt = kain(cur, 'body', { u: { useMap: true } }); M.panels[v] = mt; pola(mt, v); const q = part(G, mt, back); q.userData.view = v; };
      add(body(cur, 1), 'front', M.inB); add(body(cur, -1), 'back', M.inB); if (!cur.polo) sudutLeher(cur).forEach(G => part(G, M.panels.front, M.inB)); for (const s of [1, -1]) { const { G, view } = sleeve(cur, s); add(G, view, M.inS); }
      if (cur.polo) (st.kerah === 'berdiri' ? berdiri : collar)(cur).forEach(G => part(G, M.rib)); else rib(cur).forEach(G => part(G, M.rib));
      shadow.position.y = -g.L / 2 - 4.5; shadow.scale.set(g.W * .92, g.W * .3, 1); for (const v in light) delete light[v];
    }
    setCol(M.inB, st.color.body); setCol(M.inS, st.color.sleeve); setCol(M.rib, st.color.rib); need = true;
  }

  // Melukis pola datar tiap panel: warna kain, jahitan, desain, lalu penanda pilihan.
  function paint(st, mark, only) {
    if (!cur) return; const g = cur.g, phone = Math.min(screen.width, screen.height) < 700;
    for (const v of only ? [only] : Object.keys(VIEWS)) {
      const b = panelBox(g, v), pp = phone ? 26 : 38, W = Math.round(b.w * pp), H = Math.round(b.h * pp); let T = tex[v];
      if (!T) { const c = mk(W, H), t = new THREE.CanvasTexture(c); t.anisotropy = 8; T = tex[v] = { c, t }; M.panels[v].uniforms.map.value = t; }
      const x = T.c.getContext('2d'), base = isSleeve(v) ? st.color.sleeve : st.color.body, ln = lum(base) < .42 ? shade(base, .28) : shade(base, -.24);
      x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = base; x.fillRect(0, 0, W, H); x.setTransform(pp, 0, 0, pp, -b.x * pp, -b.y * pp);
      for (const e of st.els) {
        if (e.view !== v) continue; const q = box(e, g), w = e.full ? (isSleeve(v) ? g.O * 2.7 : q.w) : q.w, bm = bitmap(w === e.w ? e : { ...e, w });
        if (!bm.ready) { if (!bm.w3 && !bm.error) { bm.w3 = 1; bm.p.then(() => { bm.w3 = 0; paint(stRef, M.mark, v); }); } continue; }
        x.save(); x.translate(q.cx, q.y + q.h / 2); x.rotate((e.rot || 0) * PI / 180); x.imageSmoothingQuality = 'high'; x.drawImage(bm.canvas, -w / 2, -q.h / 2, w, q.h); x.restore();
      }
      const hem = SHOULDER_Y + g.S;
      if (isSleeve(v) && st.cuff) {
        const top = hem - (g.long ? 5 : 2.3), c = warna(st).cuff; x.fillStyle = c; x.fillRect(b.x, top, b.w, 9); x.strokeStyle = shade(c, lum(c) < .42 ? .2 : -.16); x.lineWidth = .09; x.globalAlpha = .55; x.beginPath(); for (let i = b.x; i < b.x + b.w; i += .32) { x.moveTo(i, top + .15); x.lineTo(i, hem + 1); } x.stroke();
        x.globalAlpha = .7; x.strokeStyle = shade(c, -.35); x.lineWidth = .14; x.beginPath(); x.moveTo(b.x, top); x.lineTo(b.x + b.w, top); x.stroke(); x.globalAlpha = 1;
      } else if (g.type === 'polo') { x.strokeStyle = ln; x.globalAlpha = .7; x.lineWidth = .1; x.setLineDash([.4, .2]); x.beginPath(); if (isSleeve(v)) { x.moveTo(b.x, hem - 2.1); x.lineTo(b.x + b.w, hem - 2.1); } else for (const [p, q] of cur.hemPts[v]) x.lineTo(p, q - 2.1); x.stroke(); x.setLineDash([]); x.globalAlpha = 1; }
      if (g.type === 'polo' && v === 'front') {
        for (const q of bukaan(st)) {
          const d = new Path2D(q.d); x.save(); x.lineWidth = q.w || 0; x.setLineDash(q.dash ? q.dash.split(' ').map(Number) : []);
          if (q.lubang) x.globalCompositeOperation = 'destination-out'; if (q.bay) { x.shadowColor = 'rgba(0,0,0,.4)'; x.shadowBlur = .3 * pp; x.shadowOffsetY = .05 * pp; }
          if (q.fill) { x.fillStyle = q.fill; x.fill(d); } x.shadowColor = 'transparent'; if (q.stroke) { x.strokeStyle = q.stroke; x.stroke(d); } x.restore();
        }
      }
      if (mark && mark.view === v) {
        const q = mark.box; x.save(); x.translate(q.cx, q.y + q.h / 2); x.rotate((mark.rot || 0) * PI / 180); if (mark.slot) { x.fillStyle = 'rgba(228,127,47,.16)'; x.fillRect(-q.w / 2, -q.h / 2, q.w, q.h); } x.strokeStyle = '#e47f2f'; x.lineWidth = .28; x.setLineDash([1, .6]); x.strokeRect(-q.w / 2 - .3, -q.h / 2 - .3, q.w + .6, q.h + .6); x.restore(); x.setLineDash([]);
        if (!mark.slot) { const s = `${cm(q.w)} × ${cm(q.h)} cm`, up = q.y + q.h + 4 > (isSleeve(v) ? SHOULDER_Y + g.S : g.L); x.font = '600 2.1px Poppins, Arial, sans-serif'; x.textAlign = 'center'; const tw = x.measureText(s).width + 1.2, ty = up ? q.y - 3.7 : q.y + q.h + .8; x.fillStyle = '#8a3a02'; x.fillRect(q.cx - tw / 2, ty, tw, 2.9); x.fillStyle = '#fff'; x.fillText(s, q.cx, ty + 2.15); }
      }
      T.t.needsUpdate = true;
    }
    M.mark = mark; need = true;
  }

  function frame(yaw, pitch, zoom, asp, pad = 0) {
    const g = cur.g, halfW = g.sh + g.S * (g.long ? .42 : .66) + 5, halfH = g.L / 2 + 8, t = Math.tan(cam.fov * PI / 360), d = Math.max(halfH / (1 - pad) / t, halfW / t / asp) + 14;
    cam.aspect = asp; cam.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(d / zoom); const drop = -halfH * pad * o.shift / zoom; cam.lookAt(0, 0, 0); cam.position.y += drop; cam.updateProjectionMatrix();
  }
  let rec = false, siap = false;
  function loop(t) {
    requestAnimationFrame(loop); if (!cur || rec || cv.hidden || !siap) return; const dt = Math.min(.05, (t - (loop.t || t)) / 1000); loop.t = t;
    if (o.auto) o.ty += dt * .7; const k = 1 - Math.exp(-dt * 9), dy = o.ty - o.yaw, dp = o.tp - o.pitch, dz = o.tz - o.zoom, moving = Math.abs(dy) + Math.abs(dp) + Math.abs(dz) > .0006;
    if (!moving && !need) return; o.yaw += dy * k; o.pitch += dp * k; o.zoom += dz * k; need = false;
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; frame(o.yaw, o.pitch, o.zoom, w / h, o.pad); R.render(scene, cam);
  }
  function size() { if (!R) return; const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setSize(w, h, false); need = true; }
  const YAW = { front: 0, back: PI, right: -PI / 2, left: PI / 2 };
  function face(v, tilt = 0) { const a = YAW[v] + tilt; o.auto = false; o.ty = a + Math.round((o.yaw - a) / (2 * PI)) * 2 * PI; o.tp = isSleeve(v) ? .08 : .02; o.tz = 1; }
  function side() { const a = Math.atan2(Math.sin(o.ty), Math.cos(o.ty)) * 180 / PI; return Math.abs(a) < 52 ? 'front' : Math.abs(a) > 128 ? 'back' : a < 0 ? 'right' : 'left'; }
  const ray = () => new THREE.Raycaster();
  function hit(cx, cy) { const r = cv.getBoundingClientRect(), q = ray(); q.setFromCamera(new THREE.Vector2((cx - r.left) / r.width * 2 - 1, 1 - (cy - r.top) / r.height * 2), cam); const i = q.intersectObjects(root.children, false)[0]; if (!i || !i.object.userData.view || !i.uv) return null; const v = i.object.userData.view, b = panelBox(cur.g, v); return { view: v, x: b.x + i.uv.x * b.w, y: b.y + (1 - i.uv.y) * b.h }; }

  // Foto dari beberapa sudut dalam satu kanvas.
  function shots(angles, w, h, bg) {
    const mark = M.mark; paint(stRef, null); const cols = Math.min(angles.length, 2), rows = Math.ceil(angles.length / cols), c = mk(w * cols, h * rows), x = c.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); }
    const pr = R.getPixelRatio(), ss = Math.min(2, 3600 / Math.max(w, h)); x.imageSmoothingQuality = 'high'; R.setPixelRatio(1); R.setSize(Math.round(w * ss), Math.round(h * ss), false); angles.forEach(([y, p, z], i) => { frame(y, p, z || 1, w / h); R.render(scene, cam); x.drawImage(cv, i % cols * w, Math.floor(i / cols) * h, w, h); }); R.setPixelRatio(pr); size(); paint(stRef, mark); return c;
  }
  async function video(bg, onp, sec = 6) {
    const type = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(q => window.MediaRecorder?.isTypeSupported(q)); if (!type || !cv.captureStream) throw new Error('browser ini belum bisa merekam video');
    const mark = M.mark, W = 1080, H = 1080, old = scene.background; rec = true; paint(stRef, null); scene.background = new THREE.Color(bg || '#ffffff'); R.setPixelRatio(1); R.setSize(W, H, false);
    try {
      frame(0, .08, 1, 1); R.render(scene, cam); const s = cv.captureStream(30), m = new MediaRecorder(s, { mimeType: type, videoBitsPerSecond: 9e6 }), ch = []; m.ondataavailable = e => e.data.size && ch.push(e.data); const done = new Promise((ok, no) => { m.onstop = ok; m.onerror = () => no(new Error('perekaman terhenti')); });
      m.start(); const t0 = performance.now(); await new Promise(ok => { const f = () => { const t = (performance.now() - t0) / 1000 / sec; frame(Math.min(t, 1) * 2 * PI, .08, 1, 1); R.render(scene, cam); onp(Math.min(1, t)); t < 1 ? requestAnimationFrame(f) : ok(); }; requestAnimationFrame(f); }); m.stop(); await done; s.getTracks().forEach(q => q.stop());
      return { blob: new Blob(ch, { type: type.split(';')[0] }), ext: type.includes('mp4') ? 'mp4' : 'webm' };
    } finally { scene.background = old; rec = false; size(); paint(stRef, mark); }
  }
  // Gambar kecil tiap sisi: dirender di pojok kanvas utama lalu disalin, tanpa mengubah ukuran kanvas.
  function thumb(v, out) {
    if (!cur || rec || !siap) return; const pr = R.getPixelRatio(), w = out.width / pr, h = out.height / pr; if (w > cv.clientWidth || h > cv.clientHeight) return;
    R.setViewport(0, 0, w, h); frame(YAW[v] + (v === 'front' ? -.3 : v === 'back' ? .3 : v === 'right' ? .35 : -.35), .1, 1, w / h); shadow.visible = false; R.render(scene, cam); shadow.visible = true;
    const x = out.getContext('2d'); x.clearRect(0, 0, out.width, out.height); x.drawImage(cv, 0, cv.height - out.height, out.width, out.height, 0, 0, out.width, out.height);
    const W = cv.clientWidth, H = cv.clientHeight; R.setViewport(0, 0, W, H); frame(o.yaw, o.pitch, o.zoom, W / H, o.pad); R.render(scene, cam);
  }
  // Bayangan kain dalam bentuk pola datar, dipakai tampilan Ukur cm dan gambar datar.
  function flat(v) {
    if (light[v]) return light[v]; const m = root?.children.find(q => q.userData.view === v); if (!m || rec) return ''; const b = panelBox(cur.g, v), h = 640, w = Math.round(h * b.w / b.h), rt = new THREE.WebGLRenderTarget(w, h), px = new Uint8Array(w * h * 4), u = m.material.uniforms, s = m.material.side, vis = root.children.map(q => q.visible), cc = m.frustumCulled;
    if (!u.tF.value.image || !u.tB.value.image) return ''; root.children.forEach(q => q.visible = q === m); shadow.visible = false; u.flat2.value = true; m.material.side = THREE.DoubleSide; m.frustumCulled = false; const old = R.getClearAlpha(); R.setClearAlpha(0); R.setRenderTarget(rt); R.clear(); R.render(scene, cam); R.readRenderTargetPixels(rt, 0, 0, w, h, px); R.setRenderTarget(null); R.setClearAlpha(old); rt.dispose();
    root.children.forEach((q, i) => q.visible = vis[i]); shadow.visible = true; u.flat2.value = false; m.material.side = s; m.frustumCulled = cc; need = true;
    const c = mk(w, h), x = c.getContext('2d'), im = x.createImageData(w, h); for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); // Tepi yang tidak tertutup jaring diisi dari piksel terdekat di baris yang sama.
    const D = im.data, isi = [], diisi = new Uint8Array(w * h); for (let y = 0; y < h; y++) { const at = i => (y * w + i) * 4; for (const [a, z, s] of [[w >> 1, w, 1], [w >> 1, -1, -1]]) { let q = 0; for (let i = a; i !== z; i += s) { const k = at(i); if (D[k]) q = D[k + 3]; else { D[k + 3] = q; isi.push(k); diisi[k / 4] = 1; } } } for (let i = 0; i < w; i++) D[at(i)] = 0; }
    // Isian itu diratakan ke atas dan bawah supaya tidak jadi garis-garis.
    const asal = D.slice(); for (const k of isi) { let s = 0, c = 0; for (let j = -26; j <= 26; j += 2) { const q = k + j * w * 4 + 3; if (q > 0 && q < asal.length) { s += asal[q]; c++; } } D[k + 3] = s / c; }
    // Batas antara jaring dan isian dibaurkan mendatar supaya tidak terlihat sebagai garis tegak.
    const rapat = D.slice(), bw = Math.round(w * .07); for (let y = 0; y < h; y++) for (const [a, s] of [[0, 1], [w - 1, -1]]) { let e = a; while (diisi[y * w + e]) { e += s; if (e < 0 || e >= w) break; } for (let i = Math.max(0, e - bw); i < Math.min(w, e + bw); i++) { let t = 0, c = 0; for (let q = -bw; q <= bw; q += 3) { const g = clamp(i + q, 0, w - 1); t += rapat[(y * w + g) * 4 + 3]; c++; } const k = (y * w + i) * 4 + 3; D[k] = mix(t / c, rapat[k], sm(Math.abs(i - e) / bw)); } }
    // Punggung kaos berkerah: bayangan di bidang bahu memudar ke atas, bukan putus mendadak.
    if (v === 'back' && cur.polo) for (let y = 0; y < h; y++) { const s = sm((b.y + (y + .5) / h * b.h - 5) / 7); if (s < 1) for (let i = 0; i < w; i++) D[(y * w + i) * 4 + 3] *= s; }
    x.putImageData(im, 0, 0); return light[v] = { url: c.toDataURL('image/png'), ...b };
  }
  const ready = () => Promise.all([FOTO.tee, FOTO.polo].flatMap(f => ['body', 'rib', 'inn', 'back', 'ribb'].filter(k => f[k]).map(k => photo(f[k]).ready)).concat(photo(FOTO.polo.body, 'kerah').ready, photo(FOTO.polo.body, 'jalur').ready)).then(() => { siap = need = true; });
  return { flat, loaded: ready, thumb, init, build, paint, size, face, side, hit, shots, video, o, draw: () => { need = true; }, get ready() { return !!R; } };
})();
