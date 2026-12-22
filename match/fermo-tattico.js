/* ══════════════════════════════════════════════════════════════════════════
   FERMO TATTICO — dal video fermo al campo visto dall'alto.
   Si toccano i piedi dei giocatori e la forma della squadra compare subito.
   I metri sono facoltativi: 4 spigoli dell'area, poi l'app si aggancia alle righe.
   Tutto resta sul dispositivo. Le misure sono stime: dipendono dai tocchi.
   ══════════════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';

  // ───────── MATEMATICA (senza pagina, così si può controllare da sola) ─────────
  // campo in metri, origine in alto a sinistra, y verso il basso (vista dall'alto)
  function puntiCampo(L, W) {
    const p = [], a = (id, nome, x, y) => p.push({ id, nome, x, y }), c = W / 2;
    a('as', 'Angolo in alto a sinistra', 0, 0); a('bs', 'Angolo in basso a sinistra', 0, W);
    a('ad', 'Angolo in alto a destra', L, 0); a('bd', 'Angolo in basso a destra', L, W);
    a('ma', 'Metà campo, linea in alto', L / 2, 0); a('mb', 'Metà campo, linea in basso', L / 2, W);
    a('cc', 'Centro del campo', L / 2, c);
    if (L >= 90 && W >= 45) {   // misure fisse del campo a 11
      a('ca', 'Cerchio e metà campo, in alto', L / 2, c - 9.15); a('cb', 'Cerchio e metà campo, in basso', L / 2, c + 9.15);
      const d = Math.sqrt(9.15 * 9.15 - 5.5 * 5.5);
      [['s', 'a sinistra', 0, 1], ['d', 'a destra', L, -1]].forEach(([k, lato, x0, s]) => {
        a('A' + k + '1', 'Area grande ' + lato + ', fondo in alto', x0, c - 20.16); a('A' + k + '2', 'Area grande ' + lato + ', fondo in basso', x0, c + 20.16);
        a('A' + k + '3', 'Area grande ' + lato + ', spigolo in alto', x0 + s * 16.5, c - 20.16); a('A' + k + '4', 'Area grande ' + lato + ', spigolo in basso', x0 + s * 16.5, c + 20.16);
        a('P' + k + '1', 'Area piccola ' + lato + ', fondo in alto', x0, c - 9.16); a('P' + k + '2', 'Area piccola ' + lato + ', fondo in basso', x0, c + 9.16);
        a('P' + k + '3', 'Area piccola ' + lato + ', spigolo in alto', x0 + s * 5.5, c - 9.16); a('P' + k + '4', 'Area piccola ' + lato + ', spigolo in basso', x0 + s * 5.5, c + 9.16);
        a('R' + k, 'Dischetto del rigore ' + lato, x0 + s * 11, c);
        a('L' + k + '1', 'Lunetta ' + lato + ', in alto', x0 + s * 16.5, c - d); a('L' + k + '2', 'Lunetta ' + lato + ', in basso', x0 + s * 16.5, c + d);
      });
    }
    return p;
  }
  function risolvi(A, b) {   // Gauss con scelta del perno
    const n = b.length, M = A.map((r, i) => r.concat(b[i]));
    for (let i = 0; i < n; i++) {
      let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r;
      if (Math.abs(M[p][i]) < 1e-10) return null;
      [M[i], M[p]] = [M[p], M[i]];
      for (let r = i + 1; r < n; r++) { const f = M[r][i] / M[i][i]; for (let k = i; k <= n; k++) M[r][k] -= f * M[i][k]; }
    }
    const x = Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) { let s = M[i][n]; for (let k = i + 1; k < n; k++) s -= M[i][k] * x[k]; x[i] = s / M[i][i]; }
    return x;
  }
  const mul = (a, b) => { const r = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]); return r; };
  function inversa(m) {
    const [a, b, c, d, e, f, g, h, i] = m, D = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
    if (!isFinite(D) || Math.abs(D) < 1e-14) return null;
    return [e * i - f * h, c * h - b * i, b * f - c * e, f * g - d * i, a * i - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d].map(v => v / D);
  }
  const appl = (m, x, y) => { const w = m[6] * x + m[7] * y + m[8]; return { x: (m[0] * x + m[1] * y + m[2]) / w, y: (m[3] * x + m[4] * y + m[5]) / w, w }; };
  function norma(pts) {
    const n = pts.length, mx = pts.reduce((s, p) => s + p.x, 0) / n, my = pts.reduce((s, p) => s + p.y, 0) / n;
    const d = pts.reduce((s, p) => s + Math.hypot(p.x - mx, p.y - my), 0) / n || 1, k = Math.SQRT2 / d;
    return { T: [k, 0, -k * mx, 0, k, -k * my, 0, 0, 1], I: [1 / k, 0, mx, 0, 1 / k, my, 0, 0, 1] };
  }
  // coppie [{X,Y metri, x,y pixel}] → matrice campo→immagine
  function adatta(cp) {
    if (cp.length < 4) return null;
    const nc = norma(cp.map(p => ({ x: p.X, y: p.Y }))), ni = norma(cp);
    const q = cp.map(p => { const a = appl(nc.T, p.X, p.Y), b = appl(ni.T, p.x, p.y); return [a.x, a.y, b.x, b.y]; });
    let h = null, pesi = q.map(() => 1);
    for (let giro = 0; giro < 6; giro++) {   // i pesi avvicinano l'errore vero sull'immagine
      const N = Array.from({ length: 8 }, () => Array(8).fill(0)), v = Array(8).fill(0);
      q.forEach(([X, Y, x, y], i) => {
        [[[X, Y, 1, 0, 0, 0, -x * X, -x * Y], x], [[0, 0, 0, X, Y, 1, -y * X, -y * Y], y]].forEach(([r, t]) => {
          for (let a = 0; a < 8; a++) { v[a] += pesi[i] * r[a] * t; for (let b = 0; b < 8; b++) N[a][b] += pesi[i] * r[a] * r[b]; }
        });
      });
      h = risolvi(N, v); if (!h) return null;
      pesi = q.map(([X, Y]) => { const w = h[6] * X + h[7] * Y + 1; return 1 / Math.max(1e-4, w * w); });
    }
    return mul(mul(ni.I, h.concat(1)), nc.T);
  }
  const area = (a, b, c) => Math.abs((b.X - a.X) * (c.Y - a.Y) - (c.X - a.X) * (b.Y - a.Y)) / 2;
  function quattroBuoni(cp) {   // servono 4 punti senza 3 in fila
    const n = cp.length;
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) for (let d = c + 1; d < n; d++) {
      const p = [cp[a], cp[b], cp[c], cp[d]];
      if (area(p[0], p[1], p[2]) > 4 && area(p[0], p[1], p[3]) > 4 && area(p[0], p[2], p[3]) > 4 && area(p[1], p[2], p[3]) > 4) return true;
    }
    return false;
  }
  // → { H, inv, errore (metri, null se non si può sapere) } oppure { perche }
  function calibra(cp) {
    if (cp.length < 4) return { perche: 'pochi' };
    if (!quattroBuoni(cp)) return { perche: 'fila' };
    const H = adatta(cp), inv = H && inversa(H);
    if (!inv) return { perche: 'male' };
    for (const p of cp) {
      const r = appl(H, p.X, p.Y); if (!(r.w > 0)) return { perche: 'male' };
      // visto da sopra il campo il verso non si ribalta mai: se succede, i punti sono scambiati
      const u = appl(H, p.X + .5, p.Y), v = appl(H, p.X, p.Y + .5);
      if ((u.x - r.x) * (v.y - r.y) - (u.y - r.y) * (v.x - r.x) <= 0) return { perche: 'scambiati' };
    }
    let errore = null;
    if (cp.length >= 5) {   // ogni punto previsto dagli altri: è la prova più onesta
      const e = [];
      cp.forEach((p, i) => {
        const altri = cp.filter((_, j) => j !== i); if (!quattroBuoni(altri)) return;
        const h = adatta(altri), k = h && inversa(h); if (!k) return;
        const r = appl(k, p.x, p.y); e.push(Math.hypot(r.x - p.X, r.y - p.Y));
      });
      if (e.length) errore = Math.sqrt(e.reduce((s, x) => s + x * x, 0) / e.length);
    }
    return { H, inv, errore };
  }
  const davanti = (k, p) => appl(k.H, p.x, p.y).w > 0;
  function inCampo(k, x, y) { const p = appl(k.inv, x, y); return isFinite(p.x) && isFinite(p.y) && davanti(k, p) ? { x: p.x, y: p.y } : null; }
  function involucro(pts) {
    const p = pts.slice().sort((a, b) => a.x - b.x || a.y - b.y); if (p.length < 3) return p;
    const cr = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x), giro = l => { const r = []; for (const q of l) { while (r.length > 1 && cr(r[r.length - 2], r[r.length - 1], q) <= 0) r.pop(); r.push(q); } r.pop(); return r; };
    return giro(p).concat(giro(p.slice().reverse()));
  }
  // giocatori di movimento di una squadra; verso: 1 attacca a destra, -1 a sinistra
  function squadra(gioc, verso, L) {
    const m = gioc.filter(g => !g.portiere); if (m.length < 2) return { n: m.length };
    const xs = m.map(g => g.x), ys = m.map(g => g.y), x = verso > 0 ? Math.min(...xs) : Math.max(...xs);
    return { n: m.length, lung: Math.max(...xs) - Math.min(...xs), larg: Math.max(...ys) - Math.min(...ys), linea: verso ? x : undefined, altezza: verso ? (verso > 0 ? x : L - x) : undefined, forma: involucro(m) };
  }
  function zone(k, A, B, L, W, vw, vh, passo) {   // ogni quadratino va al giocatore più vicino, solo dove si vede
    const celle = []; let a = 0, b = 0;
    for (let x = 0; x < L; x += passo) for (let y = 0; y < W; y += passo) {
      const cx = Math.min(L, x + passo / 2), cy = Math.min(W, y + passo / 2), i = appl(k.H, cx, cy);
      if (!(i.w > 0) || i.x < 0 || i.y < 0 || i.x > vw || i.y > vh) continue;
      const d = l => Math.min(...l.map(g => (g.x - cx) ** 2 + (g.y - cy) ** 2)), da = d(A), db = d(B); if (da === db) continue;
      celle.push({ x, y, w: Math.min(passo, L - x), h: Math.min(passo, W - y), t: da < db ? 'A' : 'B' }); da < db ? a++ : b++;
    }
    return { celle, A: a + b ? a / (a + b) : 0 };
  }
  // righe dell'area: le uniche con misure fisse su ogni campo a 11
  function righeArea(lato, L, W) {
    const c = W / 2, x = lato === 's' ? 0 : L, s = lato === 's' ? 1 : -1, p = [], seg = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / .7); for (let i = 0; i < n; i++) { const t = (i + .5) / n; p.push({ X: a[0] + (b[0] - a[0]) * t, Y: a[1] + (b[1] - a[1]) * t, dx: (b[0] - a[0]) / d, dy: (b[1] - a[1]) / d }); } };
    seg([x, c - 20.16], [x + s * 16.5, c - 20.16]); seg([x + s * 16.5, c - 20.16], [x + s * 16.5, c + 20.16]); seg([x + s * 16.5, c + 20.16], [x, c + 20.16]); seg([x, c - 20.16], [x, c + 20.16]);
    seg([x, c - 9.16], [x + s * 5.5, c - 9.16]); seg([x + s * 5.5, c - 9.16], [x + s * 5.5, c + 9.16]); seg([x + s * 5.5, c + 9.16], [x, c + 9.16]);
    const k = Math.acos(5.5 / 9.15); for (let i = 0; i < 22; i++) { const t = -k + 2 * k * (i + .5) / 22; p.push({ X: x + s * (11 + 9.15 * Math.cos(t)), Y: c + 9.15 * Math.sin(t), dx: -s * Math.sin(t), dy: Math.cos(t) }); }
    return p;
  }
  // i tocchi sono approssimativi: sposta il campo finché le sue righe cadono su quelle bianche
  function aggancia(im, cp, lato, L, W) {
    const { data: d, width: w, height: h } = im, u = w / 1280, N = righeArea(lato, L, W), base = calibra(cp); if (!base.H) return null;
    const B = (x, y) => { const i = (Math.round(y) * w + Math.round(x)) * 4; return Math.min(d[i], d[i + 1], d[i + 2]); };
    const ni = norma(cp), nc = norma(cp.map(p => ({ x: p.X, y: p.Y }))), esci = v => mul(mul(ni.I, v.concat(1)), nc.T), m0 = mul(mul(ni.T, base.H), nc.I); let v = m0.slice(0, 8).map(z => z / m0[8]), buoni = 0, visti = 0, err = 0;
    for (const raggio of [16, 16, 12, 10, 8, 6, 5, 4, 4, 4]) {
      const H = esci(v), R = raggio * u, oss = []; visti = 0;
      for (const n of N) {
        const q = appl(H, n.X, n.Y), z = appl(H, n.X + n.dx * .2, n.Y + n.dy * .2); if (!(q.w > 0) || q.x < 4 || q.y < 4 || q.x > w - 5 || q.y > h - 5) continue; visti++;
        const l = Math.hypot(z.x - q.x, z.y - q.y); if (l < 1e-6) continue; const nx = -(z.y - q.y) / l, ny = (z.x - q.x) / l, val = []; let top = 0, tt = 0;
        for (let t = -R - 6 * u; t <= R + 6 * u; t += .5 * u) { const X = q.x + nx * t, Y = q.y + ny * t; val.push(X < 1 || Y < 1 || X > w - 2 || Y > h - 2 ? 0 : B(X, Y)); }
        const g = 10; for (let i = g; i < val.length - g; i++) { const t = -R - 6 * u + i * .5 * u; if (Math.abs(t) > R) continue; const e = (val[i - 1] + val[i] + val[i + 1]) / 3 - Math.max(val[i - g], val[i + g]), p = e - 14 * Math.abs(t) / R; if (e > 16 && p > top) { top = p; tt = t; } }
        if (top) oss.push({ n, x: q.x + nx * tt, y: q.y + ny * tt, nx, ny });
      }
      buoni = oss.length; if (buoni < 25 || buoni < visti * .4) return null;
      const res = a => { const M = esci(a), o = oss.map(k => { const q = appl(M, k.n.X, k.n.Y); return (q.x - k.x) * k.nx + (q.y - k.y) * k.ny; }); cp.forEach(p => { const q = appl(M, p.X, p.Y); o.push((q.x - p.x) * .04, (q.y - p.y) * .04); }); return o; };
      const r0 = res(v), k = Math.max(1.2 * u, R * .35), pe = r0.map(e => { const t = e / (3 * k); return Math.abs(t) < 1 ? (1 - t * t) ** 2 : 0; }), J = v.map((z, i) => { const a = v.slice(), e = 1e-5; a[i] += e; return res(a).map((q, j) => (q - r0[j]) / e); });
      const A = J.map((a, i) => J.map((b, j) => { let t = i === j ? 1e-6 : 0; for (let q = 0; q < r0.length; q++) t += pe[q] * a[q] * b[q]; return t; })), g = J.map(a => -a.reduce((t, z, q) => t + pe[q] * z * r0[q], 0)), dv = risolvi(A, g); if (!dv) return null;
      v = v.map((z, i) => z + dv[i]); const f = res(v).slice(0, oss.length).map(Math.abs).sort((a, b) => a - b); err = f[f.length >> 1];
    }
    const H = esci(v), punti = cp.map(p => appl(H, p.X, p.Y)), salto = Math.max(...punti.map((q, i) => Math.hypot(q.x - cp[i].x, q.y - cp[i].y)));
    return buoni >= visti * .5 && err < 1.6 * u && salto < 45 * u && punti.every(q => q.w > 0) ? { punti, err, parte: buoni / visti } : null;
  }
  // ───────── TROVA GIOCATORI: macchie diverse dall'erba intorno, dentro il campo ─────────
  function trova(im) {
    const { data: d, width: w, height: h } = im, n = w * h, verde = new Uint8Array(n), u = w / 1280;
    for (let i = 0, j = 0; i < n; i++, j += 4) { const r = d[j], g = d[j + 1], b = d[j + 2]; verde[i] = g > 38 && g >= r * 1.04 && g > b * 1.08 ? 1 : 0; }
    // quanto verde c'è intorno: somme cumulate
    const somma = m => { const S = new Float64Array((w + 1) * (h + 1)); for (let y = 0; y < h; y++) { let a = 0; for (let x = 0; x < w; x++) { a += m(y * w + x); S[(y + 1) * (w + 1) + x + 1] = S[y * (w + 1) + x + 1] + a; } } return S; };
    const box = (S, x0, y0, x1, y1) => { x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(w, x1); y1 = Math.min(h, y1); return [S[y1 * (w + 1) + x1] - S[y0 * (w + 1) + x1] - S[y1 * (w + 1) + x0] + S[y0 * (w + 1) + x0], (x1 - x0) * (y1 - y0)]; };
    const SV = somma(i => verde[i]), R = Math.round(14 * u) || 1, prato = new Uint8Array(n);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [s, a] = box(SV, x - R, y - R, x + R + 1, y + R + 1); prato[y * w + x] = s > a * .6 ? 1 : 0; }
    // la zona verde più grande è il campo
    const lab = new Int32Array(n), pila = []; let best = 0, bn = 0, k = 0;
    for (let s = 0; s < n; s++) if (prato[s] && !lab[s]) { k++; let c = 0; pila.push(s); lab[s] = k; while (pila.length) { const i = pila.pop(); c++; const x = i % w; for (const q of [x && i - 1, x < w - 1 && i + 1, i - w, i + w]) if (q && q > 0 && q < n && prato[q] && !lab[q]) { lab[q] = k; pila.push(q); } } if (c > bn) { bn = c; best = k; } }
    if (bn < n * .12) return { campo: null, l: [] };
    const campo = new Uint8Array(n); for (let x = 0; x < w; x++) { let a = -1, b = -1; for (let y = 0; y < h; y++) if (lab[y * w + x] === best) { if (a < 0) a = y; b = y; } if (a >= 0) for (let y = a; y <= b; y++) campo[y * w + x] = 1; }
    // colore dell'erba vicino (media dei soli pixel verdi)
    const C = [0, 1, 2].map(c => somma(i => verde[i] ? d[i * 4 + c] : 0)), Q = Math.round(26 * u) || 1, F = new Uint8Array(n), riga = new Uint8Array(n);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (!campo[i]) continue; const a = [x - Q, y - Q, x + Q + 1, y + Q + 1], g = box(SV, ...a)[0]; if (g < 30) continue;
      const m = C.map(s => box(s, ...a)[0] / g), e = [0, 1, 2].map(c => d[i * 4 + c] - m[c]), v = m.map(q => 250 - q), t = (e[0] * v[0] + e[1] * v[1] + e[2] * v[2]) / (v[0] ** 2 + v[1] ** 2 + v[2] ** 2), f = Math.hypot(...e.map((q, c) => q - t * v[c])), L = Math.hypot(...m), o = -(e[0] * m[0] + e[1] * m[1] + e[2] * m[2]) / (L * L), fo = Math.hypot(...e.map((q, c) => q + o * m[c]));
      if (Math.hypot(...e) < 40) continue;
      if (o > 0 && o < .5 && fo < 16) continue;   // ombra: erba più scura
      if (t > .12 && f < 26 + 14 * t) riga[i] = 1; F[i] = 1;   // erba mischiata a bianco: riga, oppure maglia bianca
    }
    // le righe del campo sono sottili, una maglia no
    const T = Math.max(3, Math.round(7 * u)), via = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!riga[i]) continue; const corsa = (dx, dy) => { let c = 1; for (const s of [1, -1]) for (let k = 1; k <= T; k++) { const X = x + dx * k * s, Y = y + dy * k * s; if (X < 0 || Y < 0 || X >= w || Y >= h || !riga[Y * w + X]) break; c++; } return c; }; if (Math.min(corsa(1, 0), corsa(0, 1), corsa(1, 1), corsa(1, -1)) <= T) via.push(i); }
    via.forEach(i => { F[i] = 0; });
    // macchie
    const L = new Int32Array(n), m = []; k = 0; const gy = Math.max(1, Math.round(2 * u));
    for (let s = 0; s < n; s++) if (F[s] && !L[s]) { k++; const c = { x0: w, x1: 0, y0: h, y1: 0, n: 0, px: [] }; pila.push(s); L[s] = k; while (pila.length) { const i = pila.pop(), x = i % w, y = (i - x) / w; c.n++; c.px.push(i); if (x < c.x0) c.x0 = x; if (x > c.x1) c.x1 = x; if (y < c.y0) c.y0 = y; if (y > c.y1) c.y1 = y; for (let dy = -gy - 1; dy <= gy + 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy, q = Y * w + X; if (X >= 0 && X < w && Y >= 0 && Y < h && F[q] && !L[q]) { L[q] = k; pila.push(q); } } } c.w = c.x1 - c.x0 + 1; c.h = c.y1 - c.y0 + 1; m.push(c); }
    let g = m.filter(c => c.h >= 11 * u && c.h < h * .5 && c.n > 45 * u * u && c.h / c.w > .9 && c.h / c.w < 5 && c.n / (c.w * c.h) > .25 && c.x0 > 0 && c.x1 < w - 1);
    if (!g.length) return { campo, l: [] };
    const med = a => a.slice().sort((p, q) => p - q)[a.length >> 1], H = med(g.map(c => c.h));
    // l'altezza cresce verso il basso dell'immagine: retta robusta, poi si scarta ciò che è fuori misura
    const att = c => { const v = g.filter(q => Math.abs(q.y1 - c.y1) < h * .15 && q !== c).map(q => q.h); return v.length > 2 ? med(v) : H; };
    g = g.filter(c => { const a = att(c); return c.h > a * .5 && c.h < a * 2.2; });
    const tutto = m.filter(c => !g.includes(c) && c.h >= H * .6 && c.h < H * 2.2 && c.w > c.h * .9 && c.w < H * 3 && c.n / (c.w * c.h) > .3);   // due o tre attaccati
    const uno = (px, x0, x1, y0, y1) => { const hh = y1 - y0 + 1, s = [], col = i => [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]]; px.forEach(i => { const y = Math.floor(i / w), f = (y - y0) / hh; if (f > .18 && f < .55) s.push(col(i)); }); if (!s.length) px.forEach(i => s.push(col(i))); return { x: (x0 + x1 + 1) / 2 / w, y: (y1 + 1) / h, h: hh / h, c: [0, 1, 2].map(j => med(s.map(v => v[j]))) }; };
    const out = g.map(c => uno(c.px, c.x0, c.x1, c.y0, c.y1));
    tutto.forEach(c => { const q = Math.max(2, Math.min(3, Math.round(c.w / (H * .5)))), p = c.w / q; for (let z = 0; z < q; z++) { const a = c.x0 + z * p, b = a + p, px = c.px.filter(i => i % w >= a && i % w < b); if (px.length > 25 * u * u) { let y0 = h, y1 = 0; px.forEach(i => { const y = Math.floor(i / w); if (y < y0) y0 = y; if (y > y1) y1 = y; }); out.push(uno(px, a, b - 1, y0, y1)); } } });
    return { campo, l: out };
  }
  const lab = c => { const f = c.map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }), X = (f[0] * .4124 + f[1] * .3576 + f[2] * .1805) / .9505, Y = f[0] * .2126 + f[1] * .7152 + f[2] * .0722, Z = (f[0] * .0193 + f[1] * .1192 + f[2] * .9505) / 1.089, t = v => v > .008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116; return [116 * t(Y) - 16, 500 * (t(X) - t(Y)), 200 * (t(Y) - t(Z))]; };
  function squadre(l) {   // colori simili insieme; le due più numerose sono le squadre
    let g = l.map((p, i) => ({ c: lab(p.c), s: [i] })); const dd = (a, b) => Math.hypot((a[0] - b[0]) * .5, a[1] - b[1], a[2] - b[2]);
    for (;;) { let m = 24, A, B; for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) { const v = dd(g[i].c, g[j].c); if (v < m) { m = v; A = i; B = j; } } if (A === undefined) break; const a = g[A], b = g[B], na = a.s.length, nb = b.s.length; g[A] = { c: a.c.map((v, i) => (v * na + b.c[i] * nb) / (na + nb)), s: a.s.concat(b.s) }; g.splice(B, 1); }
    const peso = q => q.s.length * (.6 + Math.min(50, Math.hypot(q.c[1], q.c[2])) / 50); g.sort((a, b) => peso(b) - peso(a)); l.forEach(p => p.t = 'X'); ['A', 'B'].forEach((t, i) => g[i] && g[i].s.length > 1 && g[i].s.forEach(j => l[j].t = t));
    return { l, gruppi: g.map(q => ({ c: q.c, n: q.s.length, certi: q.s.filter(i => !l[i].macchia).length, rgb: [0, 1, 2].map(j => { const v = q.s.map(i => l[i].c[j]).sort((a, b) => a - b); return v[v.length >> 1]; }) })), col: g.slice(0, 2).map(q => [0, 1, 2].map(j => { const v = q.s.map(i => l[i].c[j]).sort((a, b) => a - b); return v[v.length >> 1]; })) };
  }
  function maglie(im, campo, l) {   // ricontrolla guardando le maglie: divide i gruppi, toglie i doppioni, aggiunge chi manca
    const { width: W, height: H, data: d } = im; const med = a => a.slice().sort((p, r) => p - r)[a.length >> 1], dl = (a, b) => Math.hypot((a[0] - b[0]) * .6, a[1] - b[1], a[2] - b[2]), px = i => [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]], mediana = v => [0, 1, 2].map(j => med(v.map(k => k[j])));
    const buoni = l.filter(p => p.t !== 'X'); if (!campo || buoni.length < 4) return l;
    const mh = med(buoni.map(p => p.h * H)), alta = y => { let a = 0, b = 0; buoni.forEach(p => { const k = Math.exp(-(((p.y - y) * 6) ** 2)); a += k * Math.max(mh * .6, Math.min(mh * 1.6, p.h * H)); b += k; }); return b > .5 ? a / b : mh; };
    const erba = []; for (let i = 0; i < W * H; i += 97) if (campo[i]) { const c = px(i); if (c[1] > c[0] && c[1] > c[2]) erba.push(c); } if (erba.length < 50) return l; const mE = mediana(erba), G = lab(mE), erbaR = mE[0] / mE[1];
    const tinta = p => {   // il colore vero della maglia: i punti più diversi dal verde
      const h = alta(p.y), X = p.x * W, Y = p.y * H, q = []; let tot = 0; for (let y = Y - h * .9; y < Y - h * .35; y++) for (let x = X - h * .18; x < X + h * .18; x++) { if (x < 0 || y < 0 || x >= W || y >= H) continue; tot++; const c = px((y | 0) * W + (x | 0)), k = lab(c), v = Math.hypot(k[1] - G[1], k[2] - G[2]); if (v > 20) q.push([v, c]); }
      if (q.length < tot * .12) return null; q.sort((a, b) => b[0] - a[0]); const u = q.slice(0, Math.ceil(q.length * .4)); return [med(u.map(k => k[0])), mediana(u.map(k => k[1]))];
    };
    const isolato = c => { let no = 0; for (const a of [-1.1, -.6, 0, .6, 1.1]) for (const b of [-.5, 0, .5, 1]) { const x = Math.round(c.x + a * c.h), y = Math.round(c.y0 + b * c.h); if (x < 0 || x >= W || y >= H) continue; if (y < 0 || !campo[y * W + x]) return false; const q = px(y * W + x); if (!(q[1] > q[0] && q[1] > q[2])) no++; } return no < 8; };   // solo ben dentro il campo: niente striscioni
    const punti = []; for (let i = 0; i < W * H; i++) if (campo[i]) { const q = px(i); if (q[1] > q[0] * 1.15 && q[1] > q[2] * 1.5 && Math.abs(q[0] / q[1] - erbaR) < .1) continue; const c = lab(q); if (Math.hypot(c[1] - G[1], c[2] - G[2]) > 14) punti.push([i, c]); }   // tutto ciò che non è erba
    const persone = (Lt, o) => {   // quante maglie di questo colore, e dove
      const D = [Lt[1] - G[1], Lt[2] - G[2]], D2 = D[0] ** 2 + D[1] ** 2, tn = (a, b) => Math.hypot((a[0] - b[0]) * .25, a[1] - b[1], a[2] - b[2]), M = new Uint8Array(W * H);
      punti.forEach(([i, c]) => { const e = c[1] - G[1], f = c[2] - G[2], k = (e * D[0] + f * D[1]) / D2; if (k > .55 && Math.hypot(e - k * D[0], f - k * D[1]) < 20 && Math.hypot(c[1], c[2]) > 14 && Math.abs(c[0] - Lt[0]) < 38 && (!o || tn(c, Lt) < tn(c, o))) M[i] = 1; });
      const pezzi = [], pila = []; for (let i = 0; i < M.length; i++) if (M[i] === 1) { const c = []; M[i] = 2; pila.push(i); while (pila.length) { const k = pila.pop(), x = k % W, y = k / W | 0; c.push(k); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < W && Y < H && M[Y * W + X] === 1) { M[Y * W + X] = 2; pila.push(Y * W + X); } } } pezzi.push(c); }
      const corpi = [], misure = pezzi.map(c => { let y0 = H, y1 = 0; c.forEach(k => { const y = k / W | 0; if (y < y0) y0 = y; if (y > y1) y1 = y; }); return c.length / alta(y1 / H) ** 2; }).filter(v => v > .055), tipo = misure.length > 3 ? med(misure) : 0; pezzi.forEach(c => {
        const xs = c.map(k => k % W), ys = c.map(k => k / W | 0), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), h = alta(y1 / H), w = x1 - x0 + 1, al = y1 - y0 + 1;
        if (c.length < .055 * h * h || al < .2 * h || c.length < w * al * .3) return; const n = Math.max(1, Math.min(4, Math.round(w / (.62 * h))), al > 1.35 * h ? 2 : 1, tipo && (w > .5 * h || al > 1.15 * h) ? Math.min(3, Math.round(c.length / (h * h) / tipo)) : 1);
        if (n === 1) return corpi.push({ x: med(xs), y0, y1, n: c.length, h });
        const vert = al > 1.15 * h, K = vert ? ys : xs, a0 = vert ? y0 : x0, pas = (vert ? al : w) / n; for (let j = 0; j < n; j++) { const q = c.filter((_, i) => K[i] >= a0 + j * pas && K[i] < a0 + (j + 1) * pas); if (q.length > .05 * h * h) corpi.push({ x: med(q.map(k => k % W)), y0: q.reduce((m, k) => Math.min(m, k / W | 0), H), y1: q.reduce((m, k) => Math.max(m, k / W | 0), 0), n: q.length, h, gruppo: c }); }
      });
      corpi.sort((a, b) => b.n - a.n); const uno = []; corpi.forEach(c => { if (!uno.some(u => !(c.gruppo && c.gruppo === u.gruppo) && Math.abs(u.x - c.x) < c.h * .28 && c.y0 < u.y0 + c.h * .95 && c.y1 > u.y0 - c.h * .3)) uno.push(c); });   // maglia e calzoncini della stessa persona
      return uno;
    };
    const colori = l.map(tinta), veri = l.map((p, i) => i).filter(i => colori[i]), prova = veri.map(i => ({ ...l[i], c: colori[i][1] })), tono = c => Math.atan2(c[2], c[1]) * 180 / Math.PI, vivace = c => { const v = tono(c) - tono(G); return Math.hypot(c[1], c[2]) > 24 && Math.hypot(c[1] - G[1], c[2] - G[2]) > 24 && (v < -9 || v > 30); };   // righe e ombre hanno la tinta dell'erba
    if (prova.length > 3) {
      const g = squadre(prova).gruppi.map(q => ({ ...q, v: vivace(q.c) ? Math.min(persone(q.c).filter(isolato).length, q.certi * 3) + Math.min(q.certi, 5) * .5 : q.certi > 3 ? q.certi * .8 : 0 })).sort((a, b) => b.v - a.v), uno = g[0], due = g.find(q => q !== uno && dl(q.c, uno.c) > 30);
      if (uno && due && due.v > 1) { l = l.map((p, i) => { if (!colori[i]) return { ...p, t: 'X' }; const c = lab(colori[i][1]), a = dl(c, uno.c), b = dl(c, due.c); return { ...p, c: colori[i][1], t: Math.min(a, b) > (p.macchia ? 30 : 38) ? 'X' : a < b ? 'A' : 'B' }; }); }
    }
    const puro = t => { const v = l.filter(p => p.t === t).map(tinta).filter(Boolean); if (!v.length) return null; const m = med(v.map(k => k[0])); return mediana(v.filter(k => k[0] >= m * .9).map(k => k[1])); };
    const col = { A: puro('A'), B: puro('B') }, L = { A: col.A && lab(col.A), B: col.B && lab(col.B) }, forte = t => L[t] && Math.hypot(L[t][1], L[t][2]) > 28 && dl(L[t], G) > 32; l.col = [col.A, col.B];
    if (L.A && L.B && dl(L.A, L.B) < 28) return l;
    let out = l.map(p => p.macchia && p.t !== 'X' && !isolato({ x: p.x * W, y0: p.y * H - alta(p.y) * .85, h: alta(p.y) }) ? { ...p, t: 'X' } : p); out.col = l.col;
    ['A', 'B'].filter(forte).forEach(t => {
      const uno = persone(L[t], t === 'A' ? L.B : L.A);
      const presi = new Set(), coppie = []; uno.forEach((c, i) => out.forEach((p, j) => { const X = Math.abs(p.x * W - c.x) / c.h, Y = (p.y * H - c.y0) / c.h - .85; if (X < .4 && Math.abs(Y) < .55) coppie.push([X + Math.abs(Y) * .6 + (p.t === t ? 0 : .25), i, j]); })); coppie.sort((a, b) => a[0] - b[0]);
      const fatto = new Set(); coppie.forEach(([, i, j]) => { if (fatto.has(i) || presi.has(j) || (out[j].t !== t && (out[j].sicuro || !isolato(uno[i])))) return; fatto.add(i); presi.add(j); out[j] = { ...out[j], t, sicuro: true }; });
      out = out.filter((p, j) => p.t !== t || presi.has(j) || !uno.some(c => Math.abs(p.x * W - c.x) < c.h * .5 && Math.abs(p.y * H - c.y0 - c.h * .85) < c.h * .7));
      uno.forEach((c, i) => { if (!fatto.has(i) && isolato(c)) out.push({ x: c.x / W, y: Math.min(H, Math.max(c.y1, c.y0 + c.h * .85)) / H, h: c.h / H, w: c.h * .4 / W, c: col[t], t, sicuro: true, nuovo: true }); });
    });
    ['A', 'B'].forEach(t => { const q = out.filter(p => p.t === t); if (q.length > 11) q.sort((a, b) => (b.nuovo ? 99 : 0) - (a.nuovo ? 99 : 0) + dl(lab(b.c), L[t]) - dl(lab(a.c), L[t])).slice(0, q.length - 11).forEach(p => { p.t = 'X'; }); });   // in campo sono al massimo 11
    out.col = l.col; return out;
  }
  const mate = { trova, maglie, squadre, lab, aggancia, righeArea, puntiCampo, adatta, calibra, inCampo, appl, involucro, squadra, zone };
  if (typeof module !== 'undefined' && module.exports) { module.exports = mate; return; }

  // ───────── PAROLE ─────────
  const EN = {
    'Analisi tattica': 'Tactical analysis', 'Analisi salvate': 'Saved analyses', 'Nuova analisi': 'New analysis', 'Elimina analisi': 'Delete analysis', 'Eliminare questa analisi?': 'Delete this analysis?', 'Usa i metri di un\'altra analisi': 'Use the metres of another analysis',
    'Metri ripresi dal momento': 'Metres taken from the moment', 'Se le righe gialle non combaciano con il campo, tocca «Rifai i metri».': 'If the yellow lines do not match the pitch, tap “Redo metres”.', 'Righe del campo': 'Pitch lines',
    'Ora tocca il secondo punto.': 'Now tap the second point.', 'Tocca due o più giocatori o punti del campo, uno dopo l\'altro.': 'Tap two or more players or points on the pitch, one after the other.', 'Tocca un altro punto per continuare, o uno già scelto per toglierlo.': 'Tap another point to continue, or a chosen one to remove it.',
    'Tocca il portiere:': 'Tap the goalkeeper:', 'Se è già in una squadra, resta in quella.': 'If they are already in a team, they stay in it.', 'Portiere segnato:': 'Goalkeeper marked:', 'Se è dell\'altra, cambiala sotto il video.': 'If they play for the other team, change it below the video.', 'Non è il portiere': 'Not the goalkeeper', 'Difesa': 'Defence', 'Mostra': 'Show', 'Tutte e due': 'Both teams', 'Solo': 'Only', 'Qui c\'è un giocatore nascosto: scegli Tutte e due per vederlo.': 'There is a hidden player here: choose Both teams to see them.', 'Trova giocatori': 'Find players', 'Non ne trovo altri: segna chi manca toccando i piedi.': 'No others found: tap the feet of anyone missing.', 'Cerco i giocatori…': 'Looking for players…', 'Trovati:': 'Found:', 'Controlla: tocca per aggiungere chi manca, o un segno grigio per metterlo nella squadra scelta.': 'Check them: tap to add anyone missing, or a grey mark to put it in the chosen team.', 'Non ne trovo: segnali toccando i piedi.': 'None found: mark them by tapping their feet.', 'Non riesco a caricare il riconoscimento: controlla la connessione.': 'The recognition could not load: check your connection.',
    'Aggiungi i metri': 'Add metres', 'Rifai i metri': 'Redo metres', 'facoltativo: distanze e misure in metri': 'optional: distances and measures in metres', 'Quale area si vede bene?': 'Which penalty area is clearly visible?', 'Area a sinistra': 'Left penalty area', 'Area a destra': 'Right penalty area', 'Altri punti': 'Other points', 'Annulla ultimo': 'Undo last', 'Indietro': 'Back', 'Fatto': 'Done', 'Grandezza segni': 'Marker size',
    'Tocca i piedi dei giocatori. Con tre o più compare la forma della squadra.': 'Tap the players\' feet. With three or more the team shape appears.', 'Tocca due o più giocatori, uno dopo l\'altro: vale anche la palla.': 'Tap two or more players, one after the other: the ball counts too.', 'Ora tocca il secondo giocatore.': 'Now tap the second player.', 'Tocca un altro per continuare, o uno già scelto per toglierlo.': 'Tap another to continue, or a chosen one to remove it.', 'Nuova misura': 'New measurement', 'Per le distanze servono i metri: bastano 4 tocchi.': 'Distances need metres: 4 taps are enough.', 'Campo agganciato alle righe.': 'Pitch locked onto the lines.', 'Non trovo bene le righe: controlla che quelle gialle combacino, se no trascina gli spigoli.': 'I cannot find the lines well: check that the yellow ones match, otherwise drag the corners.',
    'spigolo in alto, verso il campo': 'top corner, towards the pitch', 'spigolo in basso, verso il campo': 'bottom corner, towards the pitch', 'angolo in basso, sulla linea di fondo': 'bottom corner, on the goal line', 'angolo in alto, sulla linea di fondo': 'top corner, on the goal line', 'Tocca nell\'immagine:': 'Tap in the picture:',
    'Fermo tattico': 'Tactical freeze', 'Fermo tattico: il campo visto dall\'alto': 'Tactical freeze: the pitch from above', 'Campo': 'Pitch', 'Giocatori': 'Players', 'Misure': 'Measures', 'Chiudi': 'Close', 'Avanti': 'Next', 'Salva immagine': 'Save image', 'Salvataggio…': 'Saving…', 'Nuovo fermo': 'New freeze',
    'Carica prima il video': 'Load the video first', 'Fai partire il video un attimo, poi riprova': 'Play the video for a moment, then try again',
    'Tocca un punto sul campo disegnato, poi lo stesso punto nell\'immagine.': 'Tap a point on the drawn pitch, then the same point in the picture.', 'Ora tocca nell\'immagine:': 'Now tap in the picture:',
    'Ne servono almeno 4, ben distanti e non in fila: con 6 è molto più preciso.': 'You need at least 4, far apart and not in a line: 6 is much more accurate.', 'I punti sono troppo in fila: aggiungine uno più lontano.': 'The points are too much in a line: add one further away.',
    'Destra e sinistra, o alto e basso, sembrano scambiati: controlla i punti.': 'Left and right, or top and bottom, look swapped: check the points.', 'I punti non tornano: controllali o toglili.': 'The points do not match: check or remove them.',
    'Controlla che le linee gialle seguano quelle vere. Con un quinto punto ti dico anche quanto è preciso.': 'Check that the yellow lines follow the real ones. With a fifth point I can also tell you how accurate it is.',
    'Le linee gialle devono seguire quelle vere. Errore medio:': 'The yellow lines must follow the real ones. Average error:', 'Troppo alto: correggi i punti.': 'Too high: fix the points.',
    'Scegli la squadra e tocca i piedi dei giocatori nell\'immagine.': 'Choose the team and tap the players\' feet in the picture.', 'Tocca un giocatore per cambiarlo, trascinalo per spostarlo.': 'Tap a player to change them, drag to move them.', 'Questo punto è fuori dal campo': 'This point is off the pitch', 'Palla': 'Ball', 'Portiere': 'Goalkeeper', 'Numero': 'Number', 'Togli': 'Remove', 'Togli punto': 'Remove point', 'Svuota': 'Clear',
    'Squadra A': 'Team A', 'Squadra B': 'Team B', 'Forma': 'Shape', 'Zone': 'Zones', 'Numeri': 'Numbers', 'Colore': 'Colour',
    'Lunghezza': 'Length', 'Larghezza': 'Width', 'Dalla propria porta': 'From own goal', 'Zone più vicine': 'Nearest zones', 'Giocatori di movimento': 'Outfield players', 'Ingrandisci': 'Zoom in', 'Immagine intera': 'Full picture', 'Tocca nell\'immagine la parte da ingrandire.': 'Tap the part of the picture to enlarge.', 'Distanza': 'Distance', 'Per una distanza tocca due giocatori.': 'Tap two players for a distance.',
    'Segna almeno due giocatori.': 'Mark at least two players.', 'Misure stimate: contano solo i giocatori segnati e la parte di campo inquadrata.': 'Estimated measures: only marked players and the visible part of the pitch count.', 'Precisione non verificata: aggiungi un quinto punto del campo.': 'Accuracy not checked: add a fifth pitch point.', 'Errore medio del campo:': 'Average pitch error:',
    'Campo in metri': 'Pitch in metres', 'Usa il campo dell\'ultimo fermo': 'Use the pitch from the last freeze', 'solo se l\'inquadratura non si è mossa': 'only if the camera has not moved', 'Fermi salvati': 'Saved freezes', 'Elimina fermo': 'Delete freeze', 'Eliminare questo fermo?': 'Delete this freeze?', 'Immagine salvata': 'Image saved', 'Immagine non salvata': 'Image not saved', 'Prima completa il campo': 'Complete the pitch first',
    'Angolo in alto a sinistra': 'Top left corner', 'Angolo in basso a sinistra': 'Bottom left corner', 'Angolo in alto a destra': 'Top right corner', 'Angolo in basso a destra': 'Bottom right corner', 'Metà campo, linea in alto': 'Halfway line, top', 'Metà campo, linea in basso': 'Halfway line, bottom', 'Centro del campo': 'Centre spot', 'Cerchio e metà campo, in alto': 'Circle and halfway line, top', 'Cerchio e metà campo, in basso': 'Circle and halfway line, bottom'
  };
  [['a sinistra', 'left'], ['a destra', 'right']].forEach(([i, e]) => {
    [['Area grande', 'penalty area'], ['Area piccola', 'goal area']].forEach(([a, b]) => { EN[`${a} ${i}, fondo in alto`] = `${e} ${b}, goal line top`; EN[`${a} ${i}, fondo in basso`] = `${e} ${b}, goal line bottom`; EN[`${a} ${i}, spigolo in alto`] = `${e} ${b}, top corner`; EN[`${a} ${i}, spigolo in basso`] = `${e} ${b}, bottom corner`; });
    EN[`Dischetto del rigore ${i}`] = `${e} penalty spot`; EN[`Lunetta ${i}, in alto`] = `${e} arc, top`; EN[`Lunetta ${i}, in basso`] = `${e} arc, bottom`;
  });
  const en = () => root.MT_LANG === 'en', T = s => en() && EN[s] || s;
  const num = (v, d = 1) => v.toFixed(d).replace('.', en() ? '.' : ','), metri = v => num(v, v < 10 ? 1 : 0) + ' m';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const orario = t => { const m = Math.floor(t / 60), s = Math.floor(t % 60); return m + ':' + String(s).padStart(2, '0'); };

  // ───────── STATO ─────────
  let S = null, el = null, foto = null, K = null, passo = 1, scelto = null, sel = null, chi = 'A', misura = [], fatti = [], mostra = { sq: '', righe: false, forma: true, zone: false, numeri: true }, presa = null, lente = null, msg = '', vista = null, mira = false, guida = null, prec = null, dopo = false, sqK = 'A';
  let predef = { r: 6, L: 105, W: 68, cA: '#e53935', cB: '#1e88e5' };
  try { predef = { ...predef, ...JSON.parse(localStorage.getItem('matchFermoDefault') || '{}') }; } catch (_) {}
  const video = () => document.getElementById('reviewVideo');
  const chiave = () => { try { return reviewTextKey ? reviewTextKey.replace('matchTexts:', 'matchFermi:') : null; } catch (_) { return null; } };
  const leggi = () => { try { const v = JSON.parse(localStorage.getItem(chiave()) || '[]'); return Array.isArray(v) ? v : []; } catch (_) { return []; } };
  const scrivi = l => { try { const k = chiave(); if (k) localStorage.setItem(k, JSON.stringify(l)); } catch (_) {} };
  const nuovo = t => ({ id: Date.now().toString(36), t, L: predef.L, W: predef.W, cA: predef.cA, cB: predef.cB, punti: [], gioc: [], palla: null });
  function salva() {
    if (S.gioc.length || S.segni && S.segni.length || S.punti.length > 3) { const l = leggi().filter(x => x.id !== S.id); l.push(S); l.sort((a, b) => a.t - b.t); scrivi(l); clearTimeout(salva.k); salva.k = setTimeout(elenco, 300); }
    predef.cA = S.cA; predef.cB = S.cB;
    try { localStorage.setItem('matchFermoDefault', JSON.stringify({ r: predef.r, L: S.L, W: S.W, cA: S.cA, cB: S.cB })); } catch (_) {}
  }
  const marchi = () => puntiCampo(S.L, S.W);
  function ricalcola() {
    const m = new Map(marchi().map(p => [p.id, p]));
    S.punti = S.punti.filter(p => m.has(p.id));
    K = calibra(S.punti.map(p => ({ X: m.get(p.id).x, Y: m.get(p.id).y, x: p.x * foto.width, y: p.y * foto.height })));
  }
  const pos = g => K && K.H ? inCampo(K, g.x * foto.width, g.y * foto.height) : null;
  function dati() {   // posizioni in metri e misure
    const g = S.gioc.map(x => ({ ...x, m: pos(x) })).filter(x => x.m).map(x => ({ id: x.id, t: x.t, n: x.n, portiere: x.portiere, x: x.m.x, y: x.m.y }));
    const A = g.filter(x => x.t === 'A'), B = g.filter(x => x.t === 'B');
    const pa = A.find(x => x.portiere), pb = B.find(x => x.portiere), v = pa ? (pa.x < S.L / 2 ? 1 : -1) : pb ? (pb.x > S.L / 2 ? 1 : -1) : 0;   // da che parte attacca A: lo dice il portiere
    if (!K.H) return null;
    return { g, A, B, v, a: squadra(A, v, S.L), b: squadra(B, -v, S.L), z: A.length > 1 && B.length > 1 ? zone(K, A, B, S.L, S.W, foto.width, foto.height, 1) : null };
  }
  const vede = t => !mostra.sq || mostra.sq === t;   // «solo la mia»: l'altra squadra e i segni grigi spariscono
  const visibili = () => S.gioc.filter(g => vede(g.t)).concat(S.palla ? [S.palla] : []);
  const daId = i => i === 'palla' ? S.palla : S.gioc.find(g => g.id === i) || S.segni.find(g => g.id === i);
  function tratti() {   // distanze in fila: primo–secondo, secondo–terzo…
    if (!K.H) return []; const l = misura.map(i => (g => g && pos(g))(daId(i))).filter(Boolean);
    return l.slice(1).map((b, i) => ({ a: l[i], b, d: Math.hypot(b.x - l[i].x, b.y - l[i].y) }));
  }
  const nome = t => { let m = {}; try { m = matchInfo; } catch (_) {} return (t === 'A' ? m.home : m.away) || T(t === 'A' ? 'Squadra A' : 'Squadra B'); };

  // ───────── DISEGNO ─────────
  const rgba = (h, a) => `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${a})`;
  const chiaro = h => parseInt(h.slice(1, 3), 16) * .3 + parseInt(h.slice(3, 5), 16) * .59 + parseInt(h.slice(5, 7), 16) * .11 > 150;
  function linee(L, W) {   // linee del campo come spezzate, in metri
    const c = W / 2, o = [[[0, 0], [L, 0], [L, W], [0, W], [0, 0]], [[L / 2, 0], [L / 2, W]]];
    if (L >= 90 && W >= 45) {
      const arco = (x, y, r, a, b) => { const p = []; for (let i = 0; i <= 40; i++) { const t = a + (b - a) * i / 40; p.push([x + r * Math.cos(t), y + r * Math.sin(t)]); } return p; }, k = Math.acos(5.5 / 9.15);
      o.push(arco(L / 2, c, 9.15, 0, Math.PI * 2));
      [[0, 1], [L, -1]].forEach(([x, s]) => { o.push([[x, c - 20.16], [x + s * 16.5, c - 20.16], [x + s * 16.5, c + 20.16], [x, c + 20.16]], [[x, c - 9.16], [x + s * 5.5, c - 9.16], [x + s * 5.5, c + 9.16], [x, c + 9.16]], arco(x + s * 11, c, 9.15, (s > 0 ? 0 : Math.PI) - k, (s > 0 ? 0 : Math.PI) + k)); });
    }
    return o;
  }
  function traccia(x, pts, P, chiuso) {   // spezzata che salta i tratti dietro la telecamera
    const dens = []; const l = chiuso ? pts.concat([pts[0]]) : pts;
    for (let i = 0; i < l.length; i++) { if (i) for (let j = 1; j < 12; j++) dens.push([l[i - 1][0] + (l[i][0] - l[i - 1][0]) * j / 12, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * j / 12]); dens.push(l[i]); }
    x.beginPath(); let su = true;
    dens.forEach(p => { const q = P(p[0], p[1]); if (!q) { su = true; return; } su ? x.moveTo(q.x, q.y) : x.lineTo(q.x, q.y); su = false; });
  }
  function figure(x, P, D, u, scala) {   // zone, forme e linee: uguali sull'immagine e sul campo
    if (mostra.zone && D.z) for (const t of ['A', 'B'].filter(vede)) { x.beginPath(); for (const c of D.z.celle) if (c.t === t) {
      const q = [P(c.x, c.y), P(c.x + c.w, c.y), P(c.x + c.w, c.y + c.h), P(c.x, c.y + c.h)]; if (q.some(v => !v)) continue;
      q.forEach((v, i) => i ? x.lineTo(v.x, v.y) : x.moveTo(v.x, v.y)); x.closePath();
    } x.fillStyle = rgba(t === 'A' ? S.cA : S.cB, .2); x.fill(); }
    [['A', D.a, S.cA], ['B', D.b, S.cB]].filter(([t]) => vede(t)).forEach(([, s, col]) => {
      if (mostra.forma && s.forma && s.forma.length > 2) { traccia(x, s.forma.map(p => [p.x, p.y]), P, true); x.fillStyle = rgba(col, .14); x.fill(); x.strokeStyle = rgba(col, .8); x.lineWidth = 1.5 * u; x.stroke(); }
    });
    const tr = tratti(); tr.forEach(({ a, b }) => { const p = P(a.x, a.y), q = P(b.x, b.y); if (!p || !q) return; x.lineCap = 'round'; x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = 4.5 * u; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(q.x, q.y); x.stroke(); x.strokeStyle = '#ffe14d'; x.lineWidth = 2.2 * u; x.stroke(); x.lineCap = 'butt'; });
    tr.forEach(({ a, b, d }) => { const p = P(a.x, a.y), q = P(b.x, b.y); if (!p || !q) return; let X = (p.x + q.x) / 2, Y = (p.y + q.y) / 2 - 13 * u; for (let k = 0; k < 8 && scala.some(o => Math.abs(o[0] - X) < 50 * u && Math.abs(o[1] - Y) < 19 * u); k++) Y -= 20 * u; scala.push([X, Y, num(d) + ' m']); });
  }
  function scritta(x, px, py, t, u) {
    x.font = `700 ${12 * u}px system-ui,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; const w = x.measureText(t).width + 12 * u;
    x.fillStyle = 'rgba(0,0,0,.8)'; x.fillRect(px - w / 2, py - 11 * u, w, 22 * u); x.fillStyle = '#ffe14d'; x.fillText(t, px, py);
  }
  function pedina(x, p, g, u, r, attivo) {   // anello sottile ai piedi, il giocatore resta visibile
    const col = g.t === 'X' ? '#e0e0e0' : g.t === 'A' ? S.cA : S.cB; x.beginPath(); x.ellipse(p.x, p.y, r * 1.25, r * .8, 0, 0, 7); x.fillStyle = rgba(col, .28); x.fill();
    x.lineWidth = 2.6 * u; x.strokeStyle = 'rgba(0,0,0,.28)'; x.stroke(); x.lineWidth = 1.5 * u; x.strokeStyle = attivo ? '#ffe14d' : rgba(col, .9); x.stroke();
    if (g.portiere) { x.setLineDash([2 * u, 2 * u]); x.beginPath(); x.ellipse(p.x, p.y, r * 1.25 + 3 * u, r * .8 + 3 * u, 0, 0, 7); x.lineWidth = 1.2 * u; x.strokeStyle = 'rgba(255,255,255,.85)'; x.stroke(); x.setLineDash([]); }
    if (g.n && mostra.numeri) { x.font = `700 ${11 * u}px system-ui,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'top'; x.lineWidth = 2.5 * u; x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineJoin = 'round'; x.strokeText(g.n, p.x, p.y + r * .8 + 2 * u); x.fillStyle = '#fff'; x.fillText(g.n, p.x, p.y + r * .8 + 2 * u); }
  }
  function palla(x, p, u) { x.beginPath(); x.arc(p.x, p.y, 4 * u, 0, 7); x.lineWidth = 2.6 * u; x.strokeStyle = 'rgba(0,0,0,.45)'; x.stroke(); x.lineWidth = 1.4 * u; x.strokeStyle = '#fff'; x.stroke(); }
  // immagine: ox,oy,w,h = riquadro in cui sta il fotogramma
  function disImmagine(x, o, u, D) {
    x.save(); x.beginPath(); x.rect(o.x, o.y, o.w, o.h); x.clip(); x.drawImage(foto, o.x, o.y, o.w, o.h);
    const kx = o.w / foto.width, ky = o.h / foto.height, P = (X, Y) => { const q = appl(K.H, X, Y); return q.w > 0 ? { x: o.x + q.x * kx, y: o.y + q.y * ky } : null; }, qui = p => ({ x: o.x + p.x * o.w, y: o.y + p.y * o.h }), et = [];
    if (passo === 1) {
      if (K.H) { x.strokeStyle = 'rgba(0,0,0,.5)'; linee(S.L, S.W).forEach(l => { traccia(x, l, P); x.lineWidth = 4 * u; x.strokeStyle = 'rgba(0,0,0,.45)'; x.stroke(); x.lineWidth = 2 * u; x.strokeStyle = '#ffe14d'; x.stroke(); }); }
      S.punti.forEach(p => { const q = qui(p), a = p.id === scelto, c = 9 * u; [['rgba(0,0,0,.6)', 3.5], [a ? '#ffe14d' : '#fff', 1.5]].forEach(([k, l]) => { x.strokeStyle = k; x.lineWidth = l * u; x.beginPath(); x.moveTo(q.x - c, q.y); x.lineTo(q.x - 3 * u, q.y); x.moveTo(q.x + 3 * u, q.y); x.lineTo(q.x + c, q.y); x.moveTo(q.x, q.y - c); x.lineTo(q.x, q.y - 3 * u); x.moveTo(q.x, q.y + 3 * u); x.lineTo(q.x, q.y + c); x.stroke(); }); });
    } else {
      if (K.H && mostra.righe) linee(S.L, S.W).forEach(l => { traccia(x, l, P); x.lineWidth = 1.6 * u; x.strokeStyle = 'rgba(255,225,77,.8)'; x.stroke(); });
      if (D) figure(x, P, D, u, et);
      else if (mostra.forma) ['A', 'B'].filter(vede).forEach(t => {   // senza metri: la forma si vede lo stesso, in prospettiva
        const f = involucro(S.gioc.filter(g => g.t === t && !g.portiere).map(qui)); if (f.length < 3) return; const col = t === 'A' ? S.cA : S.cB;
        x.beginPath(); f.forEach((p, i) => i ? x.lineTo(p.x, p.y) : x.moveTo(p.x, p.y)); x.closePath(); x.fillStyle = rgba(col, .14); x.fill(); x.strokeStyle = rgba(col, .8); x.lineWidth = 1.5 * u; x.stroke();
      });
      S.gioc.forEach(g => vede(g.t) && (g.t !== 'X' || u === 1) && pedina(x, qui(g), g, u, predef.r * u, g.id === sel || misura.includes(g.id)));
      if (S.palla) palla(x, qui(S.palla), u);
      S.segni.forEach(q => { const c = qui(q), k = 6 * u; x.lineCap = 'round'; [['rgba(0,0,0,.65)', 4], ['#ffe14d', 2]].forEach(([s, w]) => { x.strokeStyle = s; x.lineWidth = w * u; x.beginPath(); x.moveTo(c.x - k, c.y - k); x.lineTo(c.x + k, c.y + k); x.moveTo(c.x + k, c.y - k); x.lineTo(c.x - k, c.y + k); x.stroke(); }); x.lineCap = 'butt'; });
    }
    et.forEach(e => scritta(x, e[0], e[1] - 14 * u, e[2], u)); x.restore();
  }
  function disCampo(x, o, u) {
    const k = o.w / (S.L + 8), P = (X, Y) => ({ x: o.x + (X + 4) * k, y: o.y + (Y + 4) * k });
    x.save(); x.beginPath(); x.rect(o.x, o.y, o.w, o.h); x.clip(); x.fillStyle = '#2e7d46'; x.fillRect(o.x, o.y, o.w, o.h);
    for (let i = 0; i < 10; i += 2) { const a = P(S.L * i / 10, 0), b = P(S.L * (i + 1) / 10, S.W); x.fillStyle = 'rgba(255,255,255,.05)'; x.fillRect(a.x, a.y, b.x - a.x, b.y - a.y); }
    x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = 1.5 * u; linee(S.L, S.W).forEach(l => { traccia(x, l, P); x.stroke(); });
    if (S.L >= 90 && S.W >= 45) [11, S.L - 11].forEach(v => { const q = P(v, S.W / 2); x.fillStyle = '#fff'; x.beginPath(); x.arc(q.x, q.y, 2 * u, 0, 7); x.fill(); });
    [[-2, 0], [S.L, 2]].forEach(([v]) => { const a = P(v < 0 ? -2 : S.L, S.W / 2 - 3.66); x.strokeRect(a.x, a.y, 2 * k, 7.32 * k); });
    marchi().forEach(p => {
      const q = P(p.x, p.y), f = S.punti.some(v => v.id === p.id), a = p.id === scelto; x.beginPath(); x.arc(q.x, q.y, (a ? 9 : 6) * u, 0, 7); x.fillStyle = a ? '#ffe14d' : f ? '#fff' : 'rgba(0,0,0,.45)'; x.fill(); x.lineWidth = 2 * u; x.strokeStyle = a ? '#111' : '#fff'; x.stroke();
    });
    x.restore();
  }
  function tela(c, rapporto) {
    const w = c.clientWidth, h = w / rapporto, d = Math.min(2, root.devicePixelRatio || 1); c.style.height = h + 'px';
    if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
    const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); return { x, w, h };
  }
  function ridisegna() {
    if (!S) return; const D = passo > 1 && K.H ? dati() : null, solo = passo > 1 || !!guida || !!S.lato;
    const im = document.getElementById('ftImg'), ca = el.querySelector('#ftCampo'), v = vista || { x: 0, y: 0, z: 1 }, a = tela(im, foto.width / foto.height), b = solo ? null : tela(ca, (S.L + 8) / (S.W + 8));
    disImmagine(a.x, { x: -v.x * v.z * a.w, y: -v.y * v.z * a.h, w: a.w * v.z, h: a.h * v.z }, 1, D); if (b) disCampo(b.x, { x: 0, y: 0, w: b.w, h: b.h }, 1);
    if (lente) {   // ingrandimento del punto sotto il dito
      const r = 62, z = 3, lx = (lente.x - v.x) * v.z < .5 ? a.w - r - 10 : r + 10, ly = r + 10, x = a.x, s = foto.width / a.w / v.z, q = 2 * r / z * s;
      x.save(); x.beginPath(); x.arc(lx, ly, r, 0, 7); x.fillStyle = '#000'; x.fill(); x.clip(); x.drawImage(foto, lente.x * foto.width - q / 2, lente.y * foto.height - q / 2, q, q, lx - r, ly - r, 2 * r, 2 * r); x.restore();
      x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.arc(lx, ly, r, 0, 7); x.stroke(); x.strokeStyle = '#ffe14d'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(lx - 14, ly); x.lineTo(lx + 14, ly); x.moveTo(lx, ly - 14); x.lineTo(lx, ly + 14); x.stroke();
    }
    return D;
  }

  // ───────── RICERCA AUTOMATICA ─────────
  let occhio = null, cerco = false;
  function carica() {   // si scarica solo alla prima ricerca, dalla stessa suite; il video non esce dal dispositivo
    if (!occhio) { const b = new URL('../vendor/', document.baseURI).href; occhio = (async () => { const m = await import(b + 'mediapipe-0.10.14/vision_bundle.mjs'), v = await m.FilesetResolver.forVisionTasks(b + 'mediapipe-0.10.14/wasm'); return m.ObjectDetector.createFromOptions(v, { baseOptions: { modelAssetPath: b + 'mediapipe-models/efficientdet_lite2.tflite', delegate: 'CPU' }, runningMode: 'IMAGE', scoreThreshold: .28, maxResults: 40, categoryAllowlist: ['person'] }); })(); occhio.catch(() => { occhio = null; }); }
    return occhio;
  }
  async function cerca(avanza) {   // → [{x,y (piedi, 0-1), h, c colore}]
    const W = 1280, H = Math.round(W * foto.height / foto.width), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(foto, 0, 0, W, H);
    const im = x.getImageData(0, 0, W, H), d = im.data, f0 = foto, { campo, l: macchie } = trova(im); await avanza(.05);
    const suCampo = (X, Y) => { if (!campo) return true; for (let k = -4; k <= 6; k += 2) { const y = Math.round(Y) + k; if (y >= 0 && y < H && campo[y * W + Math.max(0, Math.min(W - 1, Math.round(X)))]) return true; } return Y >= H - 4; };
    let det = null, errore = null; try { det = await carica(); } catch (e) { errore = e; console.error(e); }
    const tr = [], q = document.createElement('canvas'); q.width = q.height = 448; const z = q.getContext('2d'); z.imageSmoothingQuality = 'high';
    const giro = async (N, da, a) => {
      N = Math.min(N, H); const pos = (L, p) => { const r = []; for (let v = 0; ; v += p) { r.push(Math.min(v, L - N)); if (v + N >= L) return r; } }, cel = []; for (const Y of pos(H, N * .7)) for (const X of pos(W, N * .7)) { let k = 0; if (campo) for (let y = Y | 0; y < Y + N; y += 12) for (let j = X | 0; j < X + N; j += 12) if (campo[y * W + j]) k++; if (!campo || k > 8) cel.push([X, Y]); }
      for (let i = 0; i < cel.length; i++) {
        const [X, Y] = cel[i], s = foto.width / W, m = N / 448; z.drawImage(f0, X * s, Y * s, N * s, N * s, 0, 0, 448, 448);
        det.detect(q).detections.forEach(o => { const b = o.boundingBox, e = 3; if ((b.originX < e && X > 0) || (b.originX + b.width > 448 - e && X + N < W) || (b.originY < e && Y > 0) || (b.originY + b.height > 448 - e && Y + N < H) || b.height > 448 * .85 || b.height < b.width * .7) return; tr.push({ x: X + b.originX * m, y: Y + b.originY * m, w: b.width * m, h: b.height * m, s: o.categories[0].score }); });
        await avanza(da + (a - da) * (i + 1) / cel.length);
      }
    };
    const puliti = () => { tr.sort((a, b) => b.s - a.s); const g = []; for (const a of tr) if (suCampo(a.x + a.w / 2, a.y + a.h) && !g.some(b => { const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y); return w > 0 && h > 0 && w * h > .45 * Math.min(a.w * a.h, b.w * b.h); })) g.push(a); return g; }, med = a => a.slice().sort((p, r) => p - r)[a.length >> 1];
    let g = [], alto = 0;
    if (det) { await giro(450, .1, .4); g = puliti(); alto = g.length > 3 ? med(g.map(a => a.h)) : 0; if (alto < 80) { await giro(300, .4, .95); g = puliti(); alto = g.length > 3 ? med(g.map(a => a.h)) : 0; } }
    if (alto) g = g.filter(a => a.h < alto * 1.9);
    const out = g.map(a => {   // colore della maglia
      const v = [], tutti = []; for (let y = a.y + a.h * .18; y < a.y + a.h * .5; y++) for (let X = a.x + a.w * .28; X < a.x + a.w * .72; X++) { const i = ((y | 0) * W + (X | 0)) * 4, k = [d[i], d[i + 1], d[i + 2]]; if (k[0] === undefined) continue; tutti.push(k); if (!(k[1] > k[0] * 1.06 && k[1] > k[2] * 1.1)) v.push(k); }
      const u = v.length > tutti.length * .2 ? v : tutti; return { x: (a.x + a.w / 2) / W, y: (a.y + a.h * .98) / H, h: a.h / H, w: a.w / W, c: [0, 1, 2].map(j => med(u.map(k => k[j])) || 0) };
    });
    if (alto < 62) macchie.forEach(m => { if (!out.some(o => Math.abs(o.x - m.x) * W < Math.max(8, o.h * H * .35) && Math.abs(o.y - m.y) * H < Math.max(10, o.h * H * .6))) out.push({ ...m, macchia: true }); });   // da lontano serve anche il colore
    if (errore && !out.length) throw errore; out.im = im; out.campo = campo; return out;
  }
  const vivo = c => { const k = lab(c), f = Math.hypot(k[1], k[2]) > 25 ? 1.35 : 1, m = (c[0] + c[1] + c[2]) / 3, a = f > 1 ? Math.min(1.35, 225 / Math.max(...c)) : 1; return '#' + c.map(v => Math.max(0, Math.min(255, Math.round((m + (v - m) * f) * a))).toString(16).padStart(2, '0')).join(''); };
  async function trovaGiocatori() {
    if (cerco) return; cerco = true; const mio = S, dice = async v => { if (S === mio) el.querySelector('#ftAiuto').textContent = `${T('Cerco i giocatori…')} ${Math.round(v * 100)}%`; await new Promise(r => setTimeout(r, 0)); };
    el.querySelectorAll('button:not([data-f=chiudi]),select').forEach(b => { b.disabled = true; }); let l = null; await dice(0); try { l = await cerca(dice); } catch (e) { console.error(e); } cerco = false;
    if (S !== mio || !el.classList.contains('on')) return;
    if (!l) { msg = T('Non riesco a caricare il riconoscimento: controlla la connessione.'); return aggiorna(); }
    const { im, campo } = l, q = squadre(l); l = maglie(im, campo, l); if (l.col) l.col.forEach((c, i) => { if (c) q.col[i] = c; });
    if (K.H) l = l.filter(p => { const m = pos(p); return m && m.x > -3 && m.y > -3 && m.x < S.L + 3 && m.y < S.W + 3; });
    if (q.col[1] && dist(q.col[0], rgb(S.cA)) + dist(q.col[1], rgb(S.cB)) > dist(q.col[0], rgb(S.cB)) + dist(q.col[1], rgb(S.cA))) { l.forEach(p => { p.t = p.t === 'A' ? 'B' : p.t === 'B' ? 'A' : 'X'; }); q.col.reverse(); }   // la squadra A resta la stessa da un fermo all'altro
    if (!S.gioc.length) { if (q.col[0]) S.cA = vivo(q.col[0]); if (q.col[1]) S.cB = vivo(q.col[1]); }
    const t0 = Date.now().toString(36), nuovi = l.filter(p => !S.gioc.some(g => Math.abs(g.x - p.x) < Math.max(.008, p.h * .3) && Math.abs(g.y - p.y) < Math.max(.016, p.h * .4))).map((p, i) => ({ id: 'a' + t0 + i, t: p.t, x: Math.min(1, p.x), y: Math.min(1, p.y), n: '', portiere: false, c: (p.t !== 'X' && q.col[p.t === 'A' ? 0 : 1] || p.c).map(Math.round) }));
    S.gioc.push(...nuovi); if (nuovi.length) fatti.push(nuovi.map(p => p.id)); sel = null;
    msg = nuovi.length ? `${T('Trovati:')} <b>${nuovi.length}</b>. ${T('Controlla: tocca per aggiungere chi manca, o un segno grigio per metterlo nella squadra scelta.')}` : T(S.gioc.length ? 'Non ne trovo altri: segna chi manca toccando i piedi.' : 'Non ne trovo: segnali toccando i piedi.'); salva(); aggiorna();
  }

  // ───────── FINESTRA ─────────
  const CSS = `
#analisiTattica .ft-barra label{display:inline-flex;align-items:center;gap:8px}
#analisiTattica #ftSopra{margin:0 0 10px}
#analisiTattica input[type=range]{width:110px;accent-color:var(--accent,#8B0000);min-height:40px}
#analisiTattica button,#analisiTattica select{font:inherit;font-size:.88rem;font-weight:600;min-height:40px;padding:6px 14px;border-radius:20px;border:1px solid #c4c4c4;background:#fff;color:#1a1a1a;cursor:pointer}
#analisiTattica button.on{background:var(--accent,#8B0000);border-color:var(--accent,#8B0000);color:#fff}
#analisiTattica button.pieno{background:var(--accent,#8B0000);border-color:var(--accent,#8B0000);color:#fff}
#analisiTattica button:disabled{opacity:.4;cursor:default}
#analisiTattica button:focus-visible,#analisiTattica input:focus-visible,#analisiTattica select:focus-visible{outline:3px solid #1e88e5;outline-offset:2px}
#analisiTattica .ft-aiuto{padding:10px 16px;font-size:.95rem;min-height:24px;background:#fffbe6;border-bottom:1px solid #eee2a8}
#analisiTattica #ftCampo{display:block;width:100%;border-radius:10px;touch-action:none;cursor:crosshair;-webkit-user-select:none;user-select:none}
#analisiTattica .ft-barra{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:10px;font-size:.88rem}
#analisiTattica .ft-barra input[type=text],#analisiTattica .ft-barra input[type=number]{font:inherit;font-size:16px;width:74px;min-height:40px;box-sizing:border-box;padding:4px 8px;border:1px solid #c4c4c4;border-radius:10px;background:#fff;color:#1a1a1a}
#analisiTattica .ft-barra input[type=color]{width:40px;height:40px;padding:2px;border:1px solid #c4c4c4;border-radius:10px;background:#fff}
#analisiTattica .ft-dot{display:inline-block;width:13px;height:13px;border-radius:50%;margin-right:7px;vertical-align:-1px;border:1px solid rgba(0,0,0,.25)}
#analisiTattica table{width:100%;border-collapse:collapse;margin-top:12px;font-size:.95rem;background:#fff;border-radius:10px;overflow:hidden}
#analisiTattica th,#analisiTattica td{padding:9px 10px;text-align:right;border-bottom:1px solid #eee;font-variant-numeric:tabular-nums}
#analisiTattica th:first-child,#analisiTattica td:first-child{text-align:left;font-weight:500;color:#555}
#analisiTattica .ft-nota{font-size:.82rem;color:#666;margin:10px 2px 0;line-height:1.45}
#analisiTattica{display:none;margin:10px 0 0;background:#fff;color:#1a1a1a;border:1px solid #e0e0e0;border-radius:12px;overflow:hidden;font-family:'Segoe UI',Roboto,system-ui,-apple-system,sans-serif}
#analisiTattica.on{display:block}
#analisiTattica .ft-testa{display:flex;flex-wrap:wrap;gap:8px 10px;align-items:center;padding:8px 12px;border-bottom:1px solid #eee}
#analisiTattica .ft-testa b{font-size:1rem;color:var(--accent,#8B0000)}
#analisiTattica .ft-corpo{padding:4px 12px 12px}
#analisiTattica #ftCampo{max-width:620px;margin-top:10px}
#analisiTattica #ftCampo.via{display:none}
#ftImg{position:absolute;left:0;top:0;width:100%;z-index:9;display:none;touch-action:none;cursor:crosshair;-webkit-user-select:none;user-select:none}
#ftImg.on{display:block}
.ta-marca{position:absolute;top:50%;width:10px;height:10px;transform:translate(-50%,-50%) rotate(45deg);background:#ffd21f;border:1px solid #111;cursor:pointer;pointer-events:all;z-index:2}
.review-evento-item.ta-voce .review-evento-icon{background:#ffd21f;color:#111}`;
  function crea() {
    const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    el = document.createElement('div'); el.id = 'analisiTattica'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', T('Analisi tattica'));
    el.innerHTML = `<div class="ft-testa"><b>${T('Analisi tattica')}</b><span id="ftOra"></span><span id="ftLista"></span><span style="flex:1"></span><button type="button" data-f="chiudi">${T('Chiudi')}</button></div>
<div class="ft-aiuto" id="ftAiuto" aria-live="polite"></div><div class="ft-corpo"><div class="ft-barra" id="ftSopra"></div><div class="ft-barra" id="ftSotto"></div><div class="ft-barra" id="ftVista"></div><canvas id="ftCampo" class="via"></canvas><div id="ftLato"></div></div>`;
    const ctr = document.getElementById('reviewVideoControls'); ctr.parentNode.insertBefore(el, ctr.nextSibling);
    const tl = document.createElement('canvas'); tl.id = 'ftImg'; document.getElementById('reviewVideoWrap').appendChild(tl);
    el.addEventListener('click', tasto); el.addEventListener('change', campoCambiato); el.addEventListener('input', campoScritto);
    const im = document.getElementById('ftImg'), ca = el.querySelector('#ftCampo');
    im.addEventListener('pointerdown', giu); im.addEventListener('pointermove', muovi); im.addEventListener('pointerup', su); im.addEventListener('pointercancel', annulla);
    ca.addEventListener('pointerdown', toccoCampo);
    root.addEventListener('resize', () => { if (el.classList.contains('on')) ridisegna(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && el.classList.contains('on')) { e.stopPropagation(); chiudi(); } });
  }
  const GUIDA = { s: ['As3', 'As4', 'As2', 'As1'], d: ['Ad3', 'Ad4', 'Ad2', 'Ad1'] }, DETTO = ['spigolo in alto, verso il campo', 'spigolo in basso, verso il campo', 'angolo in basso, sulla linea di fondo', 'angolo in alto, sulla linea di fondo'];
  function aiuto() {
    if (msg) return msg; if (mira) return T('Tocca nell\'immagine la parte da ingrandire.');
    if (passo === 1) {
      if (guida === 'scegli') return T('Quale area si vede bene?');
      if (guida) return `${guida.i + 1}/4 · ${T('Tocca nell\'immagine:')} <b>${T(DETTO[guida.i])}</b>`;
      if (scelto && !S.punti.some(p => p.id === scelto)) return `${T('Ora tocca nell\'immagine:')} <b>${T(marchi().find(p => p.id === scelto).nome)}</b>`;
      if (K.H) return S.agg ? '✓ ' + T('Campo agganciato alle righe.') : S.agg === false ? T('Non trovo bene le righe: controlla che quelle gialle combacino, se no trascina gli spigoli.') : K.errore == null ? T('Controlla che le linee gialle seguano quelle vere. Con un quinto punto ti dico anche quanto è preciso.') : `${T('Le linee gialle devono seguire quelle vere. Errore medio:')} <b>${metri(K.errore)}</b>${K.errore > 3 ? ' — ' + T('Troppo alto: correggi i punti.') : ''}`;
      const b = `${S.punti.length}/4 · `; return K.perche === 'pochi' ? b + T('Tocca un punto sul campo disegnato, poi lo stesso punto nell\'immagine.') + ' ' + T('Ne servono almeno 4, ben distanti e non in fila: con 6 è molto più preciso.') : K.perche === 'fila' ? T('I punti sono troppo in fila: aggiungine uno più lontano.') : K.perche === 'scambiati' ? T('Destra e sinistra, o alto e basso, sembrano scambiati: controlla i punti.') : T('I punti non tornano: controllali o toglili.');
    }
    if (chi === 'K') return `${T('Tocca il portiere:')} <b>${esc(nome(sqK))}</b>. ${T('Se è già in una squadra, resta in quella.')}`;
    if (chi === 'D') {
      const tr = tratti(); if (!tr.length) return T(misura.length ? 'Ora tocca il secondo punto.' : 'Tocca due o più giocatori o punti del campo, uno dopo l\'altro.');
      return `${T('Distanza')}: <b>${tr.map(t => num(t.d) + ' m').join(' + ')}${tr.length > 1 ? ' = ' + num(tr.reduce((s, t) => s + +t.d.toFixed(1), 0)) + ' m' : ''}</b>. ${T('Tocca un altro punto per continuare, o uno già scelto per toglierlo.')}`;
    }
    return sel ? T('Tocca un giocatore per cambiarlo, trascinalo per spostarlo.') : T('Tocca i piedi dei giocatori. Con tre o più compare la forma della squadra.');
  }
  const bot = (f, t, on, altro = '') => `<button type="button" data-f="${f}" class="${on ? 'on' : ''}" ${altro}>${t}</button>`, dot = c => `<i class="ft-dot" style="background:${c}"></i>`;
  function aggiorna() {   // ridisegna comandi e tele
    ricalcola(); if (chi === 'D' && !K.H) chi = 'A'; const l = leggi(), $ = q => el.querySelector(q), c = l.some(x => x.id === S.id);
    $('#ftCampo').classList.toggle('via', passo > 1 || !!guida || !!S.lato);   // il campo disegnato serve solo per scegliere «altri punti»
    $('#ftOra').textContent = orario(S.t); $('#ftAiuto').innerHTML = aiuto();
    $('#ftLista').innerHTML = l.length ? `<select data-c="lista" aria-label="${T('Analisi salvate')}">${c ? '' : `<option value="" selected>${T('Nuova analisi')}</option>`}${l.map(x => `<option value="${esc(x.id)}" ${x.id === S.id ? 'selected' : ''}>${T('Analisi tattica')} ${orario(x.t)}</option>`).join('')}</select>${c ? ' ' + bot('elimina', T('Elimina analisi')) : ''}` : '';
    const zoom = bot('mira', T('Ingrandisci'), mira, `aria-pressed="${mira}"`) + (vista ? bot('intera', T('Immagine intera')) : ''), spazio = '<span style="flex:1"></span>', so = $('#ftSotto'), su = $('#ftSopra'), la = $('#ftLato'), vi = $('#ftVista'); let D = null;
    if (passo === 1) {
      const u = ultimo(), A11 = S.L >= 90 && S.W >= 45; vi.innerHTML = '';
      if (guida) {
        su.innerHTML = guida === 'scegli' ? (A11 ? bot('area_s', T('Area a sinistra')) + bot('area_d', T('Area a destra')) : '') + bot('altri', T('Altri punti')) + (u ? bot('riusa', T('Usa i metri di un\'altra analisi')) : '') + spazio + bot('indietro', T('Indietro')) : spazio + bot('indietro', T('Indietro'));
        so.innerHTML = guida === 'scegli' ? '' : zoom;
        la.innerHTML = '';
      } else {
        su.innerHTML = bot('metri', T('Rifai i metri')) + spazio + `<button type="button" class="pieno" data-f="fatto" ${K.H ? '' : 'disabled'}>${T('Fatto')}</button>`;
        so.innerHTML = zoom + (scelto && S.punti.some(p => p.id === scelto) ? bot('viaPunto', T('Togli punto')) : '');
      }
      if (!guida || guida === 'scegli') la.innerHTML = `<div class="ft-barra"><span>${T('Campo in metri')}</span><input type="number" data-c="L" aria-label="${T('Lunghezza')}" min="40" max="120" value="${S.L}"> × <input type="number" data-c="W" aria-label="${T('Larghezza')}" min="20" max="90" value="${S.W}"></div>`;
    } else {
      D = dati(); const g = S.gioc.find(x => x.id === sel), q = t => `<button type="button" data-f="chi${t}" class="${chi === t ? 'on' : ''}" aria-pressed="${chi === t}">${dot(t === 'A' ? S.cA : S.cB)}${esc(nome(t))} · ${S.gioc.filter(x => x.t === t).length}</button><input type="color" data-c="c${t}" value="${t === 'A' ? S.cA : S.cB}" aria-label="${T('Colore')} ${esc(nome(t))}">`;
      su.innerHTML = `<button type="button" class="${S.gioc.length ? '' : 'pieno'}" data-f="trova">${T('Trova giocatori')}</button>` + q('A') + q('B') + bot('chiK', T('Portiere'), chi === 'K', `aria-pressed="${chi === 'K'}"`) + bot('chiP', T('Palla'), chi === 'P', `aria-pressed="${chi === 'P'}"`) + bot('chiD', T('Distanza'), chi === 'D', `aria-pressed="${chi === 'D'}"`) + (misura.length ? bot('nuovaD', T('Nuova misura')) : '') + spazio + (fatti.length ? bot('disfa', T('Annulla ultimo')) : '') + zoom;
      so.innerHTML = g ? bot('cambiaT', dot(g.t === 'A' ? S.cB : S.cA) + esc(nome(g.t === 'A' ? 'B' : 'A'))) + `<label>${T('Numero')} <input type="text" data-c="n" inputmode="numeric" maxlength="3" value="${esc(g.n || '')}"></label>` + (g.portiere ? bot('portiere', T('Non è il portiere')) : '') + bot('viaG', T('Togli')) : sel === 'palla' ? bot('viaG', T('Togli')) : '';
      vi.innerHTML = `<label>${T('Mostra')} <select data-c="sq">${[['', T('Tutte e due')], ['A', T('Solo') + ' ' + nome('A')], ['B', T('Solo') + ' ' + nome('B')]].map(([v, t]) => `<option value="${v}" ${mostra.sq === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>` + (K.H ? [['forma', 'Forma'], ['zone', 'Zone'], ['numeri', 'Numeri'], ['righe', 'Righe del campo']] : [['forma', 'Forma'], ['numeri', 'Numeri']]).map(([k, t]) => bot('v_' + k, T(t), mostra[k], `aria-pressed="${mostra[k]}" ${k === 'zone' && !(D && D.z) ? 'disabled' : ''}`)).join('') + `<label>${T('Grandezza segni')} <input type="range" data-c="r" min="3" max="12" step="1" value="${predef.r}"></label>` + spazio + bot('metri', T(K.H ? 'Rifai i metri' : 'Aggiungi i metri'), false, `title="${T('facoltativo: distanze e misure in metri')}"`) + (S.gioc.length ? `<button type="button" class="pieno" data-f="png">${T('Salva immagine')}</button>` : '');
      const sq = ['A', 'B'].filter(vede), rr = D ? righe(D) : [], testa = t => dot(t === 'A' ? S.cA : S.cB) + esc(nome(t)), val = (v, t) => v[t === 'A' ? 1 : 2];
      const tab = root.innerWidth > 820 ? `<tr><th></th>${rr.map(v => `<th>${v[0]}</th>`).join('')}</tr>${sq.map(t => `<tr><td>${testa(t)}</td>${rr.map(v => `<td>${val(v, t)}</td>`).join('')}</tr>`).join('')}` : `<tr><th></th>${sq.map(t => `<th>${testa(t)}</th>`).join('')}</tr>${rr.map(v => `<tr><td>${v[0]}</td>${sq.map(t => `<td>${val(v, t)}</td>`).join('')}</tr>`).join('')}`;
      la.innerHTML = D ? `<table>${tab}</table><p class="ft-nota">${note()}</p>` : '';
    }
    ridisegna();
  }
  const ultimo = () => leggi().filter(x => x.id !== S.id && x.punti.length > 3).sort((a, b) => Math.abs(a.t - S.t) - Math.abs(b.t - S.t))[0];
  function allinea(lato) {   // i 4 spigoli toccati si spostano sulle righe vere
    const m = new Map(marchi().map(p => [p.id, p])), cp = S.punti.map(p => ({ id: p.id, X: m.get(p.id).x, Y: m.get(p.id).y, x: p.x * foto.width, y: p.y * foto.height }));
    let a = null; try { a = aggancia(foto.getContext('2d').getImageData(0, 0, foto.width, foto.height), cp, lato, S.L, S.W); } catch (e) { console.error(e); }
    if (a) cp.forEach((p, i) => { const q = S.punti.find(v => v.id === p.id); q.x = a.punti[i].x / foto.width; q.y = a.punti[i].y / foto.height; }); S.agg = !!a; S.lato = lato;
  }
  const note = () => `${S.agg ? T('Campo agganciato alle righe.') : K.errore == null ? T('Precisione non verificata: aggiungi un quinto punto del campo.') : T('Errore medio del campo:') + ' ' + metri(K.errore) + '.'} ${T('Misure stimate: contano solo i giocatori segnati e la parte di campo inquadrata.')}`;
  function righe(D) {
    const v = (s, k) => s[k] === undefined ? '–' : metri(s[k]), r = [[T('Giocatori di movimento'), D.a.n, D.b.n], [T('Larghezza'), v(D.a, 'larg'), v(D.b, 'larg')], [T('Lunghezza'), v(D.a, 'lung'), v(D.b, 'lung')]];
    if (D.v) r.push([T('Difesa') + ' · ' + T('Dalla propria porta').toLowerCase(), v(D.a, 'altezza'), v(D.b, 'altezza')]);
    r.push([T('Zone più vicine'), D.z ? Math.round(D.z.A * 100) + '%' : '–', D.z ? (100 - Math.round(D.z.A * 100)) + '%' : '–']); return r;
  }

  // ───────── TOCCHI ─────────
  const dove = e => { const r = e.currentTarget.getBoundingClientRect(), v = e.currentTarget.id === 'ftImg' && vista || { x: 0, y: 0, z: 1 }, f = (a, o, l) => Math.max(0, Math.min(1, (a - o) / l)) / v.z; return { x: v.x + f(e.clientX, r.left, r.width), y: v.y + f(e.clientY, r.top, r.height), w: r.width * v.z, h: r.height * v.z }; };
  function vicino(l, p, R) { let m = null, d = R; l.forEach(q => { const k = Math.hypot((q.x - p.x) * p.w, (q.y - p.y) * p.h); if (k < d) { d = k; m = q; } }); return m; }
  const unPortiere = g => { S.gioc.forEach(x => { if (x.t === g.t) x.portiere = x === g; }); };   // uno per squadra
  function giu(e) {
    if (cerco || presa || e.button > 0) return; e.preventDefault(); msg = ''; const p = dove(e), R = e.pointerType === 'touch' ? 15 : 10;
    if (mira) { const z = 3, c = a => Math.max(0, Math.min(1 - 1 / z, a - .5 / z)); vista = { z, x: c(p.x), y: c(p.y) }; mira = false; return aggiorna(); }
    if (guida === 'scegli') return;
    if (passo === 2 && chi === 'D') {   // giocatori, palla o un punto qualsiasi del campo
      const g = vicino(visibili().concat(S.segni), p, 26); if (g) return misuraCon(g === S.palla ? 'palla' : g.id);
      const q = { id: 'p' + Date.now().toString(36), x: p.x, y: p.y }; S.segni.push(q); misura = misura.concat(q.id); salva(); return aggiorna();
    }
    if (passo === 2 && chi === 'K') {
      let g = vicino(S.gioc.filter(x => vede(x.t) || x.t === 'X'), p, 18); if (!g) { g = { id: 'g' + Date.now().toString(36) + S.gioc.length, t: 'X', x: p.x, y: p.y, n: '', portiere: false }; S.gioc.push(g); fatti.push(g.id); }
      if (g.t === 'X') g.t = sqK; unPortiere(g); sel = g.id; const o = g.t === 'A' ? 'B' : 'A'; if (!mostra.sq && !S.gioc.some(x => x.t === o && x.portiere)) sqK = o;
      msg = `${T('Portiere segnato:')} <b>${esc(nome(g.t))}</b>. ${T('Se è dell\'altra, cambiala sotto il video.')}`; salva(); return aggiorna();
    }
    if (guida) { const q = { id: GUIDA[guida.lato][guida.i], x: p.x, y: p.y }; S.punti.push(q); presa = { q, creato: true }; }
    else if (passo === 1) {
      const nuovoP = scelto && !S.punti.some(q => q.id === scelto); let q = nuovoP ? null : vicino(S.punti, p, R);
      if (!q) { if (!scelto) return; q = S.punti.find(v => v.id === scelto); if (q) return; q = { id: scelto, x: p.x, y: p.y }; S.punti.push(q); presa = { q, creato: true }; }
      else { scelto = q.id; presa = { q, da: { x: q.x, y: q.y }, dx: q.x - p.x, dy: q.y - p.y }; }
    } else {
      let q = vicino(visibili(), p, R); if (!q && vicino(S.gioc, p, R)) { msg = T('Qui c\'è un giocatore nascosto: scegli Tutte e due per vederlo.'); return aggiorna(); }
      if (q && q.t === 'X') { if (chi === 'A' || chi === 'B') q.t = chi; sel = q.id; return salva(), aggiorna(); }
      if (q) { sel = q === S.palla ? 'palla' : q.id; presa = { q, da: { x: q.x, y: q.y }, dx: q.x - p.x, dy: q.y - p.y }; }
      else if (chi === 'P') { const prima = S.palla; S.palla = q = { x: p.x, y: p.y }; sel = null; presa = { q, creato: true, prima }; }
      else { q = { id: 'g' + Date.now().toString(36) + S.gioc.length, t: chi, x: p.x, y: p.y, n: '', portiere: false }; S.gioc.push(q); sel = null; presa = { q, creato: true }; }
    }
    presa.pid = e.pointerId; presa.x0 = e.clientX; presa.y0 = e.clientY; presa.mosso = presa.creato;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch (_) {}
    lente = { x: presa.q.x, y: presa.q.y }; ricalcola(); ridisegna();
  }
  function muovi(e) {
    if (!presa || e.pointerId !== presa.pid) return; if (!presa.mosso && Math.hypot(e.clientX - presa.x0, e.clientY - presa.y0) < 5) return; presa.mosso = true;
    const p = dove(e); presa.q.x = Math.max(0, Math.min(1, p.x + (presa.dx || 0))); presa.q.y = Math.max(0, Math.min(1, p.y + (presa.dy || 0))); lente = { x: presa.q.x, y: presa.q.y }; ricalcola(); ridisegna();
  }
  function disfa(p) { if (!p.creato) { p.q.x = p.da.x; p.q.y = p.da.y; } else if (passo === 1) S.punti = S.punti.filter(q => q !== p.q); else if (S.palla === p.q) S.palla = p.prima; else S.gioc = S.gioc.filter(q => q !== p.q); }
  function su(e) {
    if (!presa || e.pointerId !== presa.pid) return; const p = presa; presa = null; lente = null;
    if (passo === 2) { const m = pos(p.q); if (K.H && (!m || m.x < -4 || m.y < -4 || m.x > S.L + 4 || m.y > S.W + 4)) { disfa(p); msg = T('Questo punto è fuori dal campo'); } else if (p.creato && p.q !== S.palla) fatti.push(p.q.id); }
    else if (guida) { if (++guida.i > 3) { const l = guida.lato; guida = null; vista = null; ricalcola(); if (K.H) allinea(l); } }
    else { if (p.creato) scelto = null; if (p.mosso) S.agg = undefined; }
    salva(); aggiorna();
  }
  function annulla(e) { if (!presa || e.pointerId !== presa.pid) return; const p = presa; presa = null; lente = null; disfa(p); aggiorna(); }
  function misuraCon(id) { if (misura.includes(id)) { misura = misura.filter(x => x !== id); S.segni = S.segni.filter(q => q.id !== id); } else misura = misura.concat(id); salva(); aggiorna(); }
  function toccoCampo(e) {
    e.preventDefault(); msg = ''; const p = dove(e), k = p.w / (S.L + 8), q = vicino(marchi().map(v => ({ id: v.id, x: (v.x + 4) * k / p.w, y: (v.y + 4) * k / p.h })), p, 24);
    if (passo === 1 && q) { scelto = q.id; aggiorna(); }
  }
  async function tasto(e) {
    const b = e.target.closest('button'); if (!b || b.disabled) return; msg = '';
    const f = b.dataset.f, g = S.gioc.find(x => x.id === sel);
    if (f === 'chiudi') return chiudi(); if (f === 'png') return salvaImmagine(b);
    if (f === 'mira' || f === 'intera') { mira = f === 'mira' && !mira; if (f === 'intera') vista = null; return aggiorna(); }
    if (f === 'chiD' && !K.H) { dopo = true; passo = 1; guida = 'scegli'; sel = scelto = null; misura = []; aggiorna(); el.querySelector('#ftAiuto').innerHTML = `${T('Per le distanze servono i metri: bastano 4 tocchi.')} <b>${T('Quale area si vede bene?')}</b>`; return; }
    if (f === 'nuovaD') { misura = []; S.segni = []; salva(); return aggiorna(); }
    if (f === 'metri') { dopo = false; passo = 1; guida = 'scegli'; sel = scelto = null; misura = []; return aggiorna(); }
    if (f === 'indietro') { if (guida === 'scegli') { guida = null; passo = 2; } else { guida = 'scegli'; if (prec) { S.punti = prec.punti; S.agg = prec.agg; S.lato = prec.lato; } } return aggiorna(); }
    if (f === 'fatto') { passo = 2; if (dopo && K.H) chi = 'D'; dopo = false; return aggiorna(); }
    if (f === 'area_s' || f === 'area_d') { prec = { punti: S.punti, agg: S.agg, lato: S.lato }; S.punti = []; S.agg = undefined; S.lato = f.slice(5); guida = { lato: f.slice(5), i: 0 }; return aggiorna(); }
    if (f === 'altri') { guida = null; if (S.agg !== undefined || S.lato) { S.punti = []; S.agg = undefined; S.lato = null; } return aggiorna(); }
    if (f === 'viaPunto') { S.punti = S.punti.filter(p => p.id !== scelto); scelto = null; S.agg = undefined; }
    else if (f === 'riusa') { const u = ultimo(); if (u) { S.punti = u.punti.map(p => ({ ...p })); S.L = u.L; S.W = u.W; S.agg = undefined; S.lato = u.lato || null; guida = null; ricalcola(); if (K.H && u.lato) allinea(u.lato); } }
    else if (f === 'trova') return trovaGiocatori();
    else if (f === 'disfa') { const i = [].concat(fatti.pop()); S.gioc = S.gioc.filter(x => !i.includes(x.id)); sel = null; }
    else if (/^chi[ABPDK]$/.test(f)) { if (f === 'chiK') sqK = mostra.sq || (chi === 'B' ? 'B' : 'A'); chi = f.slice(3); sel = null; misura = []; if ((chi === 'A' || chi === 'B') && !vede(chi)) mostra.sq = ''; }
    else if (f === 'cambiaT' && g) { g.t = g.t === 'A' ? 'B' : 'A'; if (g.portiere) { unPortiere(g); sqK = g.t === 'A' ? 'B' : 'A'; } }
    else if (f === 'portiere' && g) { const v = !g.portiere; S.gioc.forEach(x => { if (x.t === g.t) x.portiere = false; }); g.portiere = v; }
    else if (f === 'viaG') { if (sel === 'palla') S.palla = null; else S.gioc = S.gioc.filter(x => x.id !== sel); sel = null; }
    else if (f && f.startsWith('v_')) mostra[f.slice(2)] = !mostra[f.slice(2)];
    else if (f === 'elimina') { if (!confirm(T('Eliminare questa analisi?'))) return; scrivi(leggi().filter(x => x.id !== S.id)); S = nuovo(S.t); passo = 2; fatti = []; sel = scelto = null; misura = []; return aggiorna(); }
    salva(); aggiorna();
  }
  function campoScritto(e) {
    const c = e.target.dataset.c;
    if (c === 'n') { const g = S.gioc.find(x => x.id === sel); if (g) { g.n = e.target.value.trim().slice(0, 3); salva(); ridisegna(); } }
    if (c === 'cA' || c === 'cB') { S[c] = e.target.value; ridisegna(); }
    if (c === 'r') { predef.r = +e.target.value; salva(); ridisegna(); }
  }
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), dist = (a, b) => { const p = lab(a), r = lab(b); return Math.hypot(p[0] - r[0], p[1] - r[1], p[2] - r[2]); };
  function scambia(c) {   // ha dato alla squadra il colore dell'altra: i giocatori seguono la maglia
    const t = c[1], o = t === 'A' ? 'B' : 'A', m = k => { const q = S.gioc.filter(g => g.t === k && g.c).map(g => g.c); return q.length > 1 ? [0, 1, 2].map(j => q.map(v => v[j]).sort((a, b) => a - b)[q.length >> 1]) : null; }, a = m(t), b = m(o), n = rgb(S[c]);
    if (!a || !b || dist(n, b) > dist(n, a) * .7) return; S.gioc.forEach(g => { g.t = g.t === 'A' ? 'B' : g.t === 'B' ? 'A' : 'X'; }); if (dist(rgb(S['c' + o]), a) > 30) S['c' + o] = vivo(a);
  }
  async function campoCambiato(e) {
    const c = e.target.dataset.c, v = parseFloat(e.target.value);
    if (c === 'L' || c === 'W') { const [a, b] = c === 'L' ? [40, 120] : [20, 90]; if (isFinite(v)) S[c] = Math.max(a, Math.min(b, v)); scelto = null; salva(); aggiorna(); }
    if (c === 'cA' || c === 'cB') { scambia(c); salva(); aggiorna(); }
    if (c === 'sq') { mostra.sq = e.target.value; sel = null; misura = misura.filter(i => i === 'palla' || S.gioc.some(g => g.id === i && vede(g.t))); if (mostra.sq && (chi === 'A' || chi === 'B')) chi = mostra.sq; aggiorna(); }
    if (c === 'lista' && e.target.value) { const x = leggi().find(q => q.id === e.target.value); if (x) { await vai(x.t); if (!cattura()) return; apriCon(x); } }
  }

  // ───────── APERTURA E SALVATAGGIO ─────────
  function vai(t) { const v = video(); return new Promise(r => { if (Math.abs(v.currentTime - t) < .001) return r(); const f = () => { v.removeEventListener('seeked', f); clearTimeout(k); r(); }, k = setTimeout(f, 4000); v.addEventListener('seeked', f); v.currentTime = t; }); }
  function cattura() {
    const v = video(); if (!v || v.readyState < 2 || !v.videoWidth) return false;
    const k = Math.min(1, 1920 / v.videoWidth), c = document.createElement('canvas'); c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
    try { c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); } catch (_) { return false; } foto = c; return true;
  }
  function apriCon(x) {
    S = x; S.segni ||= []; vista = null; mira = false; sel = scelto = null; misura = []; msg = ''; presa = lente = null; guida = prec = null; fatti = []; chi = 'A'; passo = 2;
    const u = S.punti.length < 4 && ultimo(); if (u) { S.punti = u.punti.map(p => ({ ...p })); S.L = u.L; S.W = u.W; S.agg = undefined; S.lato = u.lato || null; ricalcola(); if (K.H && u.lato) allinea(u.lato); mostra.righe = true; msg = `${T('Metri ripresi dal momento')} ${orario(u.t)}. ${T('Se le righe gialle non combaciano con il campo, tocca «Rifai i metri».')}`; }
    aggiorna();
  }
  function spegniAltri() {   // zoom, laser e testo del player si spengono: lo strumento disegna da solo sul fotogramma
    try { if (reviewZoomActive) reviewToggleZoom(); if (reviewLaserActive) reviewToggleLaser(); rtOff(); reviewZoomReset(); reviewUpdateToolUI(); } catch (_) {}
  }
  function apri() {
    if (el && el.classList.contains('on')) return chiudi();
    const v = video(); if (!v || !v.src || v.src === location.href) { alert(T('Carica prima il video')); return; }
    v.pause(); const pb = document.getElementById('reviewPlayBtn'); if (pb) pb.innerHTML = '<i class="fas fa-play"></i>';
    if (!cattura()) { alert(T('Fai partire il video un attimo, poi riprova')); return; }
    if (!el) crea(); spegniAltri(); el.classList.add('on'); document.getElementById('ftImg').classList.add('on'); bottone(true);
    apriCon(trovaQui(v.currentTime) || nuovo(v.currentTime));
    const w = document.getElementById('reviewVideoWrap').getBoundingClientRect(); if (w.top < 0 || w.top > innerHeight * .4) scrollBy({ top: w.top - 70, behavior: 'smooth' });
  }
  function chiudi() {
    if (presa) { disfa(presa); presa = lente = null; } if (guida && guida !== 'scegli' && prec) { S.punti = prec.punti; S.agg = prec.agg; S.lato = prec.lato; salva(); }
    guida = null; if (!el) return; el.classList.remove('on'); document.getElementById('ftImg').classList.remove('on'); bottone(false); elenco();
  }
  const bottone = on => { const b = document.getElementById('reviewFermoBtn'); if (b) { b.style.borderColor = on ? 'var(--accent,#8B0000)' : ''; b.style.color = on ? 'var(--accent,#8B0000)' : ''; b.setAttribute('aria-pressed', on); } };
  const trovaQui = t => leggi().find(x => Math.abs(x.t - t) < .05);
  async function seguito() {   // video spostato (frame avanti/indietro, elenco): con lo strumento aperto si lavora sul nuovo fotogramma; da chiuso, un'analisi salvata ricompare
    const v = video(); if (!v.paused || cerco) return;
    if (el && el.classList.contains('on')) { if (Math.abs(v.currentTime - S.t) < .02) return; if (presa) return; if (cattura()) apriCon(trovaQui(v.currentTime) || nuovo(v.currentTime)); return; }
    if (trovaQui(v.currentTime) && v.readyState >= 2) apri();
  }
  async function salvaImmagine(b) {
    const pronta = await HomeSuite.pronta(); if (pronta === false) return;   // va chiesto subito, dentro il tocco
    b.disabled = true; b.textContent = T('Salvataggio…'); let ok = false;
    try {
      const D = dati(), M = 32, iw = 1800, ih = Math.round(iw * foto.height / foto.width), r = D ? righe(D) : [], sq = ['A', 'B'].filter(vede), top = 92, H = top + ih + (D ? 100 + sq.length * 48 + 56 : 32);
      const c = document.createElement('canvas'); c.width = M * 2 + iw; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, H);
      const acc = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#8B0000'; x.textBaseline = 'middle'; x.fillStyle = acc; x.font = '800 34px system-ui,sans-serif'; x.fillText(sq.map(nome).join(' – '), M, 46, iw - 320); x.fillStyle = '#555'; x.font = '500 24px system-ui,sans-serif'; x.textAlign = 'right'; x.fillText(`${T('Analisi tattica')} · ${orario(S.t)}`, c.width - M, 46);
      disImmagine(x, { x: M, y: top, w: iw, h: ih }, 1.8, D);
      if (D) {
        const y0 = top + ih + 54, larg = (iw - 330) / r.length, X = i => M + 330 + larg * (i + 1); x.textBaseline = 'middle'; x.textAlign = 'right'; x.fillStyle = '#555'; x.font = '500 22px system-ui,sans-serif';
        r.forEach((v, i) => { const [a, b] = v[0].split(' · '); x.fillText(a, X(i), b ? y0 - 13 : y0, larg - 16); if (b) x.fillText(b, X(i), y0 + 14, larg - 16); });
        sq.forEach((t, k) => { const y = y0 + 52 + k * 48; x.textAlign = 'left'; x.fillStyle = t === 'A' ? S.cA : S.cB; x.beginPath(); x.arc(M + 10, y, 9, 0, 7); x.fill(); x.lineWidth = 1.5; x.strokeStyle = 'rgba(0,0,0,.3)'; x.stroke(); x.fillStyle = '#111'; x.font = '700 26px system-ui,sans-serif'; x.fillText(nome(t), M + 30, y, 290); x.textAlign = 'right'; r.forEach((v, i) => x.fillText(String(v[t === 'A' ? 1 : 2]), X(i), y)); });
        x.textAlign = 'left'; x.fillStyle = '#666'; x.font = '400 20px system-ui,sans-serif'; x.fillText(note(), M, H - 30, iw);
      }
      const blob = await new Promise(k => c.toBlob(k, 'image/png')); let m = {}; try { m = matchInfo; } catch (_) {}
      const n = SuiteFile.fileName('analisi_tattica', [m.home, m.away].filter(Boolean).join('_vs_'), m.date).replace('.json', '') + '_' + orario(S.t).replace(':', 'm') + 's.png';
      ok = await SuiteFile.saveBlob(blob, n, pronta);
    } catch (e) { console.error(e); }
    msg = T(ok ? 'Immagine salvata' : 'Immagine non salvata'); aggiorna();
  }
  // ───────── ELENCO: le analisi salvate stanno tra gli eventi e sulla barra del video ─────────
  function elenco() {
    const v = video(), l = v && v.src && v.src !== location.href ? leggi() : [], lista = document.getElementById('reviewEventiList'), barra = document.getElementById('reviewProgressContainer');
    if (!lista || !barra) return; lista.querySelectorAll('.ta-voce').forEach(e => e.remove()); let m = document.getElementById('taMarche');
    if (!m) { m = document.createElement('div'); m.id = 'taMarche'; m.className = 'video-markers'; barra.appendChild(m); } m.innerHTML = '';
    if (!l.length) return; if (!lista.querySelector('.review-evento-item')) lista.innerHTML = '';
    const d = v.duration || 0, vai_ = t => { vai(t).then(() => { if (!el || !el.classList.contains('on')) apri(); }); };
    l.forEach(x => {
      const a = x.gioc.filter(g => g.t === 'A').length, b = x.gioc.filter(g => g.t === 'B').length, i = document.createElement('div'); i.className = 'review-evento-item ta-voce'; i.dataset.time = x.t;
      i.innerHTML = `<div class="review-evento-icon"><i class="fas fa-chess-board"></i></div><div class="review-evento-info"><div class="review-evento-tipo">${T('Analisi tattica')}</div><div class="review-evento-meta">${esc(nome('A'))} ${a} · ${esc(nome('B'))} ${b}</div></div><div class="review-evento-time">${orario(x.t)}</div>`;
      i.onclick = () => { v.pause(); vai_(x.t); }; const dopoDi = [...lista.querySelectorAll('.review-evento-item:not(.ta-voce)')].find(e => +e.dataset.time > x.t); lista.insertBefore(i, dopoDi || null);
      if (d) { const k = document.createElement('div'); k.className = 'ta-marca'; k.style.left = x.t / d * 100 + '%'; k.title = `${T('Analisi tattica')} ${orario(x.t)}`; k.onclick = e => { e.stopPropagation(); v.pause(); vai_(x.t); }; m.appendChild(k); }
    });
  }
  if (typeof document !== 'undefined') {
    const ag = () => setTimeout(elenco, 0);
    if (typeof root.reviewRenderEventiList === 'function') { const o = root.reviewRenderEventiList; root.reviewRenderEventiList = function () { const r = o.apply(this, arguments); ag(); return r; }; }
    const v = video(); if (v) { v.addEventListener('loadedmetadata', () => setTimeout(elenco, 50)); v.addEventListener('play', () => { if (el && el.classList.contains('on')) chiudi(); }); v.addEventListener('seeked', seguito); }   // si riparte: i segni spariscono; si torna su un'analisi: ricompare
  }
  root.FermoTattico = { apri, mate, chiudi };
})(typeof window !== 'undefined' ? window : globalThis);
