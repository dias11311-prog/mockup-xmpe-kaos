// Kaos 3D. Pola datar (cm) dibungkus ke badan memakai panjang busur, jadi desain 9 cm di pola tetap 9 cm di permukaan 3D.
const Kaos3D = (() => {
  const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, sm = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const bez = (a, b, c, d, t) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };
  const lookup = pts => y => { if (y <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (y <= pts[i][0]) { const [a, p] = pts[i - 1], [b, q] = pts[i]; return b === a ? q : mix(p, q, (y - a) / (b - a)); } return pts.at(-1)[1]; };

  // Profil bahu: mendatar di puncak bahu lalu melengkung halus ke dada, jadi depan dan belakang menyambung tanpa sudut.
  // Kemiringan awal (rad) membuat leher depan lebih rendah daripada leher belakang.
  const curve = (tilt, pw = 3) => { const N = 200, z = [0], d = [0]; for (let i = 1; i <= N; i++) { const g = tilt + (PI / 2 - tilt) * (1 - Math.pow(1 - (i - .5) / N, pw)); z.push(z[i - 1] + Math.cos(g) / N); d.push(d[i - 1] + Math.sin(g) / N); } return { z, d, N, I: z[N] }; }, PROF = curve(0), SIDE = { 1: curve(.46, 4.2), '-1': curve(-.2, 3.4) };
  const prof = (k, q, PROF_ = PROF) => { q = clamp(q, 0, 1) * PROF.N; const i = Math.min(PROF.N - 1, Math.floor(q)); return mix(PROF_[k][i], PROF_[k][i + 1], q - i); };

  function model(st) {
    const g = geo(st), { W, L, sh, ah } = g, NK = 10.4, h = W / 2, over = st.fit === 'oversize';
    const arm = lookup([...Array(41)].map((_, i) => { const t = i / 40; return [bez(SHOULDER_Y, ah - 13, ah - 5, ah, t), bez(sh, sh - 2.2, sh - 1.6, h, t)]; }));
    const side = lookup([...Array(31)].map((_, i) => { const t = i / 30; return [bez(ah, ah + 12, L - 18, L + 1, t), bez(h, h - .9, h - .7, h - .1, t)]; }));
    const w = y => y <= SHOULDER_Y ? sh : y < ah ? arm(y) : side(y);
    const Q = y => y <= SHOULDER_Y ? sh / .6 : y < ah ? h + (sh / .6 - h) * Math.pow(1 - (y - SHOULDER_Y) / (ah - SHOULDER_Y), 1.5) : side(y);
    const ridge = s => s > NK ? .4 + (s - NK) / (sh - NK) * (SHOULDER_Y - .4) : .4 - 2.2 * (1 - (s / NK) ** 2);
    const B = { 1: W * (over ? .275 : .285), '-1': W * (over ? .24 : .25) };
    // Ketebalan badan per ketinggian: dada menonjol sedikit, pinggang belakang masuk.
    const depth = (y, f) => f > 0 ? 1 + .07 * Math.exp(-(((y - ah + 1) / 9) ** 2)) - .13 * sm((y - ah) / 34) : 1 + .05 * Math.exp(-(((y - ah + 5) / 9) ** 2)) - .1 * Math.exp(-(((y - L * .62) / 15) ** 2)) - .07 * sm((y - ah) / 34);
    const A = lookup([...Array(170)].map((_, i) => {
      const y = i * (L + 4) / 169, LB = (B[1] + B[-1]) / 2 / PROF.I, b = LB * (depth(y, 1) + depth(y, -1)) / 2 * prof('z', Math.max(0, y - 2) / LB), q = Q(y);
      let lo = 0, hi = q; for (let k = 0; k < 24; k++) { const a = (lo + hi) / 2, p = PI / 4 * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))); p / 1 > q ? hi = a : lo = a; }
      return [y, Math.max(lo, q * .62)];
    }));
    const segs = [[h + 1, ah - 1, h * .3, ah - 7, 2.4, .42], [h + 1, ah + 2, h * .32, ah + 9, 2.8, .46], [h, ah + 5, h * .5, ah + 24, 3, .44], [h + 1, L * .8, h * .3, L * .86, 2.6, .46], [h + 1, L * .7, h * .42, L * .76, 3, .32]];
    const fold = (s, y, T, f) => {
      const k = sm((y - ah - 4) / (L - ah)), a = Math.abs(s); let d = k * Math.cos(T) ** 2 * (.8 * Math.sin(5 * T + .6 + y * .012) + .34 * Math.sin(9 * T + 2 + y * .03));
      segs.forEach(([x1, y1, x2, y2, wd, am], i) => {
        const yy = y + (s > 0 ? 1.4 : -.6) * (i % 2 ? 1 : -1), dx = x2 - x1, dy = y2 - y1, t = ((a - x1) * dx + (yy - y1) * dy) / (dx * dx + dy * dy); if (t <= 0 || t >= 1) return;
        const e = (a - x1 - t * dx) * dy - (yy - y1 - t * dy) * dx, q = e / Math.hypot(dx, dy) / wd; d += am * Math.sin(PI * Math.sqrt(t)) * sm((1 - t) * 3) * (Math.exp(-q * q) - .6 * Math.exp(-((q - 1.7) ** 2)));
      });
      return d;
    };
    const elev = L / 2;
    // s = posisi datar dengan arah X dunia, f = 1 depan / -1 belakang.
    function F(s, y, f, lift = 0) {
      const as = Math.abs(s), q = Q(y), a = A(y), l = Math.max(0, y - ridge(Math.min(as, sh))), Bf = B[f], SP = SIDE[f], LR = Bf / SP.I, z0 = LR * prof('z', l / LR, SP), LM = (B[1] + B[-1]) / 2 / PROF.I, d0 = l < LM ? LM * prof('d', l / LM) : LM * PROF.d[PROF.N] + l - LM, dr = d0 + (LR * prof('d', l / LR, SP) - d0) * (1 - sm((l - 5) / 18));
      const fr = clamp(as / q, 0, 1), bm = Math.max(.01, z0), N = 20; let len = 0, tot = 0; const c = [0];
      for (let i = 1; i <= N; i++) { const t = (i - .5) / N * PI / 2; tot += Math.hypot(a * Math.cos(t), bm * Math.sin(t)); c.push(tot); }
      len = fr * tot; let i = 1; while (i < N && c[i] < len) i++; const th = (i - 1 + (len - c[i - 1]) / (c[i] - c[i - 1])) / N * PI / 2;
      const sg = s < 0 ? -1 : 1, X = a * Math.sin(th), z = z0 * Math.cos(th) * depth(y, f), T = f > 0 ? sg * th : PI - sg * th;
      let nx = Math.sin(th) / Math.max(a, 1), nz = Math.cos(th) / Math.max(bm, 1); const nl = Math.hypot(nx, nz) || 1; nx /= nl; nz /= nl;
      const e = fold(s, y, T, f) * sm(l / 8) + lift;
      return [sg * (X + nx * e), elev - (Math.min(ridge(Math.min(as, sh)), y) + dr) + 3, f * (z + nz * e) - 1 + (y / L) * 1.2];
    }
    return { g, W, L, sh, ah, NK, w, Q, F, st, ridge };
  }

  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  function normalF(m, s, y, f) { const e = .35, q = m.Q(y) - .4, s0 = clamp(s, -q, q); y = Math.max(y, m.ridge(Math.min(Math.abs(s0) + e, m.sh)) + e); return unit(cross(sub(m.F(s0, y + e, f), m.F(s0, y - e, f)), sub(m.F(s0 + e, y, f), m.F(s0 - e, y, f)))).map(v => v * f); }

  // grid: rows x cols titik [p, n?, uv]; flip membalik arah muka.
  function mesh(rows, flip) {
    const R = rows.length, C = rows[0].length, pos = [], uv = [], nor = [], col = [], ix = [], hasN = !!rows[0][0].n;
    for (const r of rows) for (const v of r) { pos.push(...v.p); uv.push(...(v.uv || [0, 0])); if (hasN) nor.push(...v.n); const c = 1 - (v.ao || 0); col.push(c, c, c); }
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < C - 1; j++) { const a = i * C + j, b = a + 1, c = a + C, d = c + 1; flip ? ix.push(a, b, c, b, d, c) : ix.push(a, c, b, b, c, d); }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); o.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); o.setIndex(ix);
    if (hasN) o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); else o.computeVertexNormals(); return o;
  }

  function neckCurve(m, f) { // titik datar dari kanan dunia (+) ke kiri (-)
    const d = f > 0 ? m.g.neck : m.g.backNeck, NK = m.NK, v = m.g.type === 'v' && f > 0, out = [], N = 26;
    for (let i = 0; i <= N; i++) { const t = i / N; out.push(f < 0 ? [bez(NK, 10.4, 6.4, 0, t), bez(.4, d * .92, d, d, t)] : v ? [bez(NK, 9, 4.5, 0, t), bez(.4, 5, d - 4.5, d, t)] : [bez(NK, 10, 5.6, 0, t), bez(.4, d * .7, d, d, t)]); }
    return [...out, ...out.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
  }
  const panelBox = (g, v) => isSleeve(v) ? { x: -g.O * 1.35, y: SHOULDER_Y - .5, w: g.O * 2.7, h: g.S + 1 } : { x: -g.W / 2 - 1, y: -1, w: g.W + 2, h: g.L + 2.5 };

  function body(m, f) {
    const nk = neckCurve(m, f), K = 14, L_ = m.L, cols = [], b = panelBox(m.g, 'front');
    for (let i = 0; i < K; i++) cols.push([mix(m.sh, m.NK, i / K), null]); cols.push(...nk); for (let i = 1; i <= K; i++) cols.push([-mix(m.NK, m.sh, i / K), null]);
    const R = 110, rows = [];
    for (let r = 0; r <= R; r++) rows.push(cols.map(([s0, yt]) => {
      const as = Math.abs(s0), top = yt ?? .4 + (as - m.NK) / (m.sh - m.NK) * (SHOULDER_Y - .4), t = Math.pow(r / R, 1.12), y = mix(top, m.L - .9 * (as / m.sh) ** 2, t), s = s0 / m.sh * m.w(y), x = f > 0 ? s : -s;
      const edge = m.w(y) - Math.abs(s), nd = m.g.type === 'polo' && r < 24 ? .34 * Math.exp(-(((y - top) / (f > 0 && as < 9 ? 7.5 : 4)) ** 2)) : .1 * Math.exp(-(((y - top) / 1.4) ** 2)), ao = (as < m.NK + 4 ? nd : 0) + .42 * Math.exp(-((edge / 5.5) ** 2)) * sm((y - m.ah + 13) / 10) * (1 - sm((y - m.ah - 6) / 20)) + .08 * Math.exp(-(((L_ - y) / 1.2 - 2.4) ** 2) * 3);
      return { ao, p: m.F(s, y, f), n: normalF(m, s, y, f), uv: [(x - b.x) / b.w, 1 - (y - b.y) / b.h] };
    }));
    return mesh(rows, f > 0);
  }

  function sleeve(m, sg) { // sg = 1 sisi +X (lengan kiri pemakai)
    const { S, O, long } = m.g, view = sg > 0 ? 'left' : 'right', bx = panelBox(m.g, view), T = m.F(sg * m.sh, SHOULDER_Y, 1), ang = (long ? 69 : m.st.fit === 'oversize' ? 60 : 62) * PI / 180;
    const dir = [sg * Math.cos(ang), -Math.sin(ang), 0], up = [sg * Math.sin(ang), Math.cos(ang), 0], per = O / PI, r1 = per * 1.06, r2 = per * .93;
    const C = add(add(T, dir, S), up, -r1); if (long) C[2] += 7;
    const cap = clamp(S - (long ? 45 : 9), 8, 16), root = O * 1.22, fw = long ? unit([dir[0], dir[1], .28]) : dir;
    // Titik lubang lengan disebar rata menurut panjang busur supaya desain di lengan tidak tertarik.
    const hole = [[0, SHOULDER_Y]]; for (let i = 1, a = m.F(sg * m.sh, SHOULDER_Y, 1); i <= 120; i++) { const y = mix(SHOULDER_Y, m.ah, 1 - (1 - i / 120) ** 2), b = m.F(sg * m.w(y), y, 1); hole.push([hole[i - 1][0] + Math.hypot(...sub(a, b)), y]); a = b; }
    const total = hole.at(-1)[0], holeY = lookup(hole);
    const P = (t, ph, f) => {
      const y = holeY(ph * total), R = m.F(sg * m.w(y), y, f), rg = add(add(C, up, r1 * Math.cos(PI * ph)), [0, 0, 1], f * r2 * Math.sin(PI * ph));
      const len = Math.hypot(...sub(rg, R)), k = (1 + Math.cos(PI * ph)) / 2, d0 = unit([sg * mix(.62, .9, k), mix(-.78, -.43, k), f * -.12 * Math.sin(PI * ph)]), t2 = t * t, t3 = t2 * t, h1 = 2 * t3 - 3 * t2 + 1, h2 = t3 - 2 * t2 + t, h3 = -2 * t3 + 3 * t2, h4 = t3 - t2;
      const p = [0, 1, 2].map(i => h1 * R[i] + h2 * d0[i] * len * .95 + h3 * rg[i] + h4 * fw[i] * len * .95);
      const v = t * S, q = Math.sin(PI * ph) * f, e = sm(t * 5) * (1 - .5 * sm(t * 6 - 5)) * (long ? .3 * Math.sin(v * .75 + q * 2.4) * sm((v - 14) / 12) + .24 * Math.sin(v * 1.3 + q * 3) * sm((v - 38) / 8) : .22 * Math.cos(ph * 9) * Math.sin(v * .22 + q + 1) * t + .16 * Math.sin(v * .4 + q * 3));
      const rad = unit(add([up[0] * Math.cos(PI * ph), up[1] * Math.cos(PI * ph), 0], [0, 0, 1], f * Math.sin(PI * ph))); return add(p, rad, e + sm(t * 2.4) * sm((1 - t) * 1.8) * .75);
    };
    const NR = long ? 90 : 44, NC = 30, rows = [], full = a => { const ph = Math.abs(a), f = a >= 0 ? 1 : -1; return [ph, f]; };
    for (let r = 0; r <= NR; r++) { const row = []; for (let c = -NC; c <= NC; c++) { const a = c / NC, [ph, f] = full(a), t = r / NR, y = SHOULDER_Y + mix(cap * (1 - Math.cos(PI * ph)) / 2, S, t), u = a * mix(root, O, sm(t * 1.1)) * -sg; row.push({ ao: .46 * sm((ph - .4) / .5) * (1 - .4 * t), p: P(t, ph, f), uv: [(u - bx.x) / bx.w, 1 - (y - bx.y) / bx.h] }); } rows.push(row); }
    const G = mesh(rows, sg > 0), n = G.attributes.normal, w = 2 * NC + 1;
    for (let r = 0; r <= NR; r++) { const a = r * w, b = a + w - 1, v = unit([n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)]); n.setXYZ(a, ...v); n.setXYZ(b, ...v); }
    return { G, view };
  }

  function rib(m) {
    const prof = [[0, -.1], [0, .2], [.12, .34], [.5, .4], [.86, .34], [1, .12], [1.02, -.2], [.8, -.35]], out = [], v = m.g.type === 'v';
    const inner = f => { const y0 = -.42, d = (f > 0 ? m.g.neck - (v ? 2.6 : 2.1) : m.g.backNeck - 2.1), N = 26, o = []; for (let i = 0; i <= N; i++) { const t = i / N; o.push(f < 0 ? [bez(8.4, 8.4, 5.2, 0, t), bez(y0, d * .9, d, d, t)] : v ? [bez(8.4, 7.4, 3.6, 0, t), bez(y0, 3.4, d - 4, d, t)] : [bez(8.4, 8, 4.6, 0, t), bez(y0, m.g.neck * .52, d, d, t)]); } return [...o, ...o.slice(0, -1).reverse().map(([x, y]) => [-x, y])]; };
    for (const f of [1, -1]) {
      const a = neckCurve(m, f), b = inner(f); let len = 0, last;
      const rows = a.map((p, i) => { const q = b[i], P0 = m.F(p[0], p[1], f), P1 = m.F(q[0], q[1], f), k = i === 0 || i === a.length - 1, n0 = k ? [Math.sign(p[0]) * .35, .94, 0] : normalF(m, p[0], p[1] + .6, f); if (last) len += Math.hypot(...sub(P0, last)); last = P0; return prof.map(([t, e], j) => ({ p: add([0, 1, 2].map(z => mix(P0[z], P1[z], t)), unit(n0), e), uv: [len / 1.1, j / 7] })); });
      out.push(mesh(rows, f > 0));
    }
    return out;
  }

  function polo(m) {
    const out = [];
    for (const sg of [1, -1]) {
      const fr = neckCurve(m, 1), bk = neckCurve(m, -1), H = 26, pts = [];
      for (let i = H; i >= 0; i--) pts.push([fr[i][0], fr[i][1], 1, i / H]); for (let i = 1; i <= H; i++) pts.push([bk[i][0], bk[i][1], -1, i / H]);
      let len = 0, last; const rows = pts.map(([s, y, f, t], i) => {
        const front = f > 0 ? t : 0, tip = front ** 6;
        const base = m.F(sg * s, y, f), n = normalF(m, sg * s, y + .8, f), ln = f > 0 ? mix(2.7, 5.6, front ** 2) : 2.7;
        const a = f > 0 ? PI / 2 * front ** 1.3 : PI / 2 * t, ox = f > 0 ? Math.cos(a) * ln + tip * 3.4 : Math.cos(a) * ln, oy = f > 0 ? Math.sin(a) * ln * .9 + Math.cos(a) * 1.9 : Math.sin(a) * ln + Math.cos(a) * 1.9;
        const end = m.F(sg * (s + ox), y + oy, f, .75), c = [0, base[1], -1.5], inw = unit([c[0] - base[0], 0, c[2] - base[2]]), up = mix(3.5, .9, front ** 2.4), top = add(add(base, [0, 1, 0], up), inw, mix(.5, .1, front));
        const mid = add([0, 1, 2].map(z => mix(top[z], end[z], .45)), n, .75), pr = [add(base, inw, .25), [0, 1, 2].map(z => mix(base[z] + inw[z] * .5, top[z], .6)), add(top, inw, .25), add(top, [0, 1, 0], .28), add(top, inw, -.45), mid, [0, 1, 2].map(z => mix(mid[z], end[z], .62)), end, add(end, n, -.35)], sweep = new THREE.CatmullRomCurve3(pr.map(q => new THREE.Vector3(...q)), false, 'centripetal').getPoints(24).map(q => q.toArray());
        if (last) len += Math.hypot(...sub(base, last)); last = base; return sweep.map((p, q) => ({ p, uv: [len / 3, q / 8] }));
      });
      out.push(mesh(rows, sg > 0));
    }
    return out;
  }

  // ---------- adegan ----------
  let R, scene, cam, rig, root, cv, M = {}, cur, key = '', tex = {}, need = false, stRef, shadow;
  const o = { yaw: -.45, pitch: .1, zoom: 1, ty: -.45, tp: .1, tz: 1, auto: false, pad: 0, shift: .55 };
  function bump(draw, n = 128) { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
  function init(canvas) {
    cv = canvas; R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: false });
    scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(26, 1, 10, 900); rig = new THREE.Group(); scene.add(rig);
    const key = new THREE.DirectionalLight('#fffdfa', 1.95); key.position.set(-62, 74, 92);
    const fill = new THREE.DirectionalLight('#eef4ff', .4); fill.position.set(90, 10, 60); const rim = new THREE.DirectionalLight('#ffffff', .9); rim.position.set(50, 60, -90); rig.add(key, fill, rim, key.target, fill.target, rim.target);
    scene.add(new THREE.HemisphereLight('#ffffff', '#8f8a84', 1.25));
    M.knit = bump((x, n) => { x.fillStyle = '#808080'; x.fillRect(0, 0, n, n); for (let i = 0; i < n; i += 8) for (let j = 0; j < n; j += 8) { x.strokeStyle = `rgba(255,255,255,${.4 + Math.random() * .3})`; x.lineWidth = 2; x.beginPath(); x.moveTo(i + 1, j); x.lineTo(i + 4, j + 6); x.lineTo(i + 7, j); x.stroke(); } });
    M.ribs = bump((x, n) => { for (let i = 0; i < 4; i++) { const g = x.createLinearGradient(i * n / 4, 0, (i + 1) * n / 4, 0); g.addColorStop(0, '#222'); g.addColorStop(.5, '#fff'); g.addColorStop(1, '#222'); x.fillStyle = g; x.fillRect(i * n / 4, 0, n / 4, n); } });
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 4, 128, 128, 126); g.addColorStop(0, 'rgba(20,26,30,.42)'); g.addColorStop(.5, 'rgba(20,26,30,.16)'); g.addColorStop(1, 'rgba(20,26,30,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); shadow.rotation.x = -PI / 2; scene.add(shadow);
    requestAnimationFrame(loop);
  }
  const cloth = p => new THREE.MeshStandardMaterial({ roughness: .92, metalness: 0, vertexColors: true, ...p });
  function part(G, mat, back) { const a = new THREE.Mesh(G, mat); root.add(a); if (back) { const b = new THREE.Mesh(G, back); root.add(b); } return a; }
  function build(st) {
    stRef = st; const k = JSON.stringify([st.neck, st.fit, st.long, st.sizes[st.fit][st.size]]);
    if (k !== key) {
      key = k; if (root) { scene.remove(root); root.traverse(q => { q.geometry?.dispose(); q.material?.dispose(); }); } root = new THREE.Group(); scene.add(root);
      cur = model(st); const g = cur.g; M.panels = {}; for (const t of Object.values(tex)) t.t.dispose(); tex = {};
      M.inB = cloth({ side: THREE.BackSide }); M.inS = cloth({ side: THREE.BackSide }); M.rib = cloth({ side: THREE.DoubleSide, bumpMap: g.type === 'polo' ? M.knit : M.ribs, bumpScale: g.type === 'polo' ? .5 : .9 });
      const add1 = (G, v, back) => { const b = panelBox(g, v), kn = M.knit.clone(); kn.repeat.set(b.w / 3, b.h / 3); kn.needsUpdate = true; const mt = cloth({ bumpMap: kn, bumpScale: .5 }); M.panels[v] = mt; const q = part(G, mt, back); q.userData.view = v; };
      add1(body(cur, 1), 'front', M.inB); add1(body(cur, -1), 'back', M.inB); for (const s of [1, -1]) { const { G, view } = sleeve(cur, s); add1(G, view, M.inS); }
      if (g.type === 'polo') { polo(cur).forEach(G => part(G, M.rib)); const bm = cloth({ color: '#f4f2ec', roughness: .4, vertexColors: false }), bg = new THREE.CylinderGeometry(.58, .58, .28, 24); for (const y of [15, 20.2]) { const b = part(bg, bm), p = cur.F(0, y, 1, .2), n = normalF(cur, 0, y, 1); b.position.set(...p); b.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...n)); } } else rib(cur).forEach(G => part(G, M.rib));
      const lb = [4.6, 6.6].map(y => [1.6, -1.6].map(s => ({ p: cur.F(s, y, -1, -.35) }))); part(mesh(lb), cloth({ color: '#f3f1ec', side: THREE.DoubleSide }));
      shadow.position.y = -g.L / 2 - 5; shadow.scale.set(g.W * 1.35, g.W * .85, 1);
    }
    const col = (m, c, f) => m.color.set(c).multiplyScalar(f); col(M.inB, st.color.body, .62); col(M.inS, st.color.sleeve, .55); M.rib.color.set(st.color.rib);
    need = true;
  }

  // Melukis pola datar tiap panel: warna kain, jahitan, desain, lalu penanda pilihan.
  function paint(st, mark, only) {
    if (!cur) return; const g = cur.g, phone = Math.min(screen.width, screen.height) < 700;
    for (const v of only ? [only] : Object.keys(VIEWS)) {
      const b = panelBox(g, v), pp = phone ? 26 : 38, W = Math.round(b.w * pp), H = Math.round(b.h * pp); let T = tex[v];
      if (!T) { const c = mk(W, H), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; T = tex[v] = { c, t }; M.panels[v].map = t; M.panels[v].needsUpdate = true; }
      const x = T.c.getContext('2d'), base = isSleeve(v) ? st.color.sleeve : st.color.body, ln = lum(base) < .42 ? shade(base, .28) : shade(base, -.24);
      x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = base; x.fillRect(0, 0, W, H); x.setTransform(pp, 0, 0, pp, -b.x * pp, -b.y * pp);
      for (const e of st.els) {
        if (e.view !== v) continue; const q = box(e, g), w = e.full ? (isSleeve(v) ? g.O * 2 + 2 : q.w) : q.w, bm = bitmap(w === e.w ? e : { ...e, w });
        if (!bm.ready) { if (!bm.w3 && !bm.error) { bm.w3 = 1; bm.p.then(() => { bm.w3 = 0; paint(stRef, M.mark, v); }); } continue; }
        x.save(); x.translate(q.cx, q.y + q.h / 2); x.rotate((e.rot || 0) * PI / 180); x.imageSmoothingQuality = 'high'; x.drawImage(bm.canvas, -w / 2, -q.h / 2, w, q.h); x.restore();
      }
      x.strokeStyle = ln; x.lineWidth = .11; x.setLineDash([.4, .2]);
      const hem = isSleeve(v) ? SHOULDER_Y + g.S : g.L; x.save(); x.setLineDash([]); x.lineWidth = .22; x.globalAlpha = .3; x.beginPath(); for (let i = -20; i <= 20; i++) x.lineTo(i / 20 * b.w / 2, hem - 2.35 - (isSleeve(v) ? 0 : .9 * (i / 20) ** 2)); x.stroke(); x.restore(); for (const d of [2.1]) { x.beginPath(); for (let i = -20; i <= 20; i++) x.lineTo(i / 20 * b.w / 2, hem - d - (isSleeve(v) ? 0 : .9 * (i / 20) ** 2)); x.stroke(); }
      if (g.type === 'polo' && v === 'front') { x.setLineDash([]); x.lineWidth = .16; x.strokeRect(-1.6, 6, 3.2, 18); x.setLineDash([.4, .2]); x.lineWidth = .1; x.strokeRect(-1.25, 6, 2.5, 17.6); }
      x.setLineDash([]);
      if (mark && mark.view === v) {
        const q = mark.box; x.save(); x.translate(q.cx, q.y + q.h / 2); x.rotate((mark.rot || 0) * PI / 180); if (mark.slot) { x.fillStyle = 'rgba(228,127,47,.16)'; x.fillRect(-q.w / 2, -q.h / 2, q.w, q.h); } x.strokeStyle = '#e47f2f'; x.lineWidth = .28; x.setLineDash([1, .6]); x.strokeRect(-q.w / 2 - .3, -q.h / 2 - .3, q.w + .6, q.h + .6); x.restore(); x.setLineDash([]);
        if (!mark.slot) { const s = `${cm(q.w)} × ${cm(q.h)} cm`, up = q.y + q.h + 4 > (isSleeve(v) ? SHOULDER_Y + g.S : g.L); x.font = '600 2.1px Poppins, Arial, sans-serif'; x.textAlign = 'center'; const tw = x.measureText(s).width + 1.2, ty = up ? q.y - 3.7 : q.y + q.h + .8; x.fillStyle = '#8a3a02'; x.fillRect(q.cx - tw / 2, ty, tw, 2.9); x.fillStyle = '#fff'; x.fillText(s, q.cx, ty + 2.15); }
      }
      T.t.needsUpdate = true;
    }
    M.mark = mark; need = true;
  }

  function frame(yaw, pitch, zoom, asp, pad = 0) {
    const g = cur.g, halfW = g.sh + g.S * (g.long ? .42 : .66) + 5, halfH = g.L / 2 + 6, t = Math.tan(cam.fov * PI / 360), d = Math.max(halfH / (1 - pad) / t, halfW / t / asp) + 14;
    cam.aspect = asp; cam.position.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(d / zoom); const drop = -halfH * pad * o.shift / zoom; cam.lookAt(0, 0, 0); cam.position.y += drop; cam.updateProjectionMatrix(); rig.rotation.y = yaw;
  }
  let rec = false;
  function loop(t) {
    requestAnimationFrame(loop); if (!cur || rec || cv.hidden) return; const dt = Math.min(.05, (t - (loop.t || t)) / 1000); loop.t = t;
    if (o.auto) o.ty += dt * .7; const k = 1 - Math.exp(-dt * 9), dy = o.ty - o.yaw, dp = o.tp - o.pitch, dz = o.tz - o.zoom, moving = Math.abs(dy) + Math.abs(dp) + Math.abs(dz) > .0006;
    if (!moving && !need) return; o.yaw += dy * k; o.pitch += dp * k; o.zoom += dz * k; need = false;
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; frame(o.yaw, o.pitch, o.zoom, w / h, o.pad); R.render(scene, cam);
  }
  function size() { if (!R) return; const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setSize(w, h, false); need = true; }
  const YAW = { front: 0, back: PI, right: -PI / 2, left: PI / 2 };
  function face(v, tilt = 0) { const a = YAW[v] + tilt; o.auto = false; o.ty = a + Math.round((o.yaw - a) / (2 * PI)) * 2 * PI; o.tp = isSleeve(v) ? .12 : .06; o.tz = 1; }
  function side() { const a = Math.atan2(Math.sin(o.ty), Math.cos(o.ty)) * 180 / PI; return Math.abs(a) < 52 ? 'front' : Math.abs(a) > 128 ? 'back' : a < 0 ? 'right' : 'left'; }
  const ray = () => new THREE.Raycaster();
  function hit(cx, cy) { const r = cv.getBoundingClientRect(), q = ray(); q.setFromCamera(new THREE.Vector2((cx - r.left) / r.width * 2 - 1, 1 - (cy - r.top) / r.height * 2), cam); const i = q.intersectObjects(root.children, false)[0]; if (!i || !i.object.userData.view || !i.uv) return null; const v = i.object.userData.view, b = panelBox(cur.g, v); return { view: v, x: b.x + i.uv.x * b.w, y: b.y + (1 - i.uv.y) * b.h }; }

  // Foto dari beberapa sudut dalam satu kanvas.
  function shots(angles, w, h, bg) {
    const mark = M.mark; paint(stRef, null); const cols = Math.min(angles.length, 2), rows = Math.ceil(angles.length / cols), c = mk(w * cols, h * rows), x = c.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); }
    const pr = R.getPixelRatio(); R.setPixelRatio(1); R.setSize(w, h, false); angles.forEach(([y, p, z], i) => { frame(y, p, z || 1, w / h); R.render(scene, cam); x.drawImage(cv, i % cols * w, Math.floor(i / cols) * h); }); R.setPixelRatio(pr); size(); paint(stRef, mark); return c;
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
    if (!cur || rec) return; const pr = R.getPixelRatio(), w = out.width / pr, h = out.height / pr; if (w > cv.clientWidth || h > cv.clientHeight) return;
    R.setViewport(0, 0, w, h); frame(YAW[v] + (v === 'front' ? -.3 : v === 'back' ? .3 : v === 'right' ? .35 : -.35), .1, 1, w / h); shadow.visible = false; R.render(scene, cam); shadow.visible = true;
    const x = out.getContext('2d'); x.clearRect(0, 0, out.width, out.height); x.drawImage(cv, 0, cv.height - out.height, out.width, out.height, 0, 0, out.width, out.height);
    const W = cv.clientWidth, H = cv.clientHeight; R.setViewport(0, 0, W, H); frame(o.yaw, o.pitch, o.zoom, W / H, o.pad); R.render(scene, cam);
  }
  return { thumb, init, build, paint, size, face, side, hit, shots, video, o, draw: () => { need = true; }, get ready() { return !!R; } };
})();
