/* Team Manager: legge tabelle sul dispositivo, senza inviarle a nessuno e senza librerie.
   Tabelle.leggi(file) → [{ nome, righe: [[testo]] }]  ·  .xlsx .xlsm .xls (Excel 97-2003) .csv .tsv .txt
   Tabelle.testo(testo) → righe incollate da Excel, Numbers o Fogli Google. Le date diventano aaaa-mm-gg. */
(function (G) {
  'use strict';
  const MAXR = 5000, MAXC = 120, err = m => { const e = new Error(m); e.mio = true; return e; };
  const num = n => Number.isInteger(n) ? String(n) : String(+n.toPrecision(15));
  function data(n, da1904) { if (!(n >= 1) || n > 80000) return num(n); const d = new Date(Date.UTC(1899, 11, 30) + (Math.floor(n) + (da1904 ? 1462 : 0)) * 864e5); return d.toISOString().slice(0, 10); }
  const fmtData = (id, f) => (id >= 14 && id <= 17) || id === 22 || (id >= 27 && id <= 36) || (id >= 50 && id <= 58) || (!!f && /[dgy]|m{3,}/i.test(f.replace(/"[^"]*"|\\.|\[[^\]]*\]/g, '')) && !/general|0|#/i.test(f.replace(/"[^"]*"|\\.|\[[^\]]*\]/g, '')));
  function foglio(nome) { const r = []; return { nome, righe: r, metti(y, x, v) { if (y >= MAXR || x >= MAXC || v == null || v === '') return; while (r.length <= y) r.push([]); r[y][x] = String(v).slice(0, 300); } }; }
  const chiudi = l => l.map(f => ({ nome: f.nome, righe: f.righe.map(r => Array.from(r, v => v == null ? '' : v.trim())) })).filter(f => f.righe.some(r => r.some(Boolean)));

  // ---------- testo, CSV ----------
  function testo(t) {
    t = t.replace(/^﻿/, '').replace(/\r\n?/g, '\n'); const testa = t.split('\n').slice(0, 10).join('\n'), n = c => testa.split(c).length, sep = n('\t') > 1 ? '\t' : n(';') > 1 && n(';') >= n(',') / 2 ? ';' : ',';
    const f = foglio('Tabella'); let y = 0, x = 0, v = '', q = false, inizio = true;
    for (let i = 0; i <= t.length; i++) { const c = t[i]; if (q) { if (c === '"') { if (t[i + 1] === '"') { v += '"'; i++; } else q = false; } else if (c === undefined) q = false, i--; else v += c; } else if (c === '"' && inizio) { q = true; inizio = false; } else if (c === sep || c === '\n' || c === undefined) { f.metti(y, x, v); v = ''; inizio = true; if (c === sep) x++; else { x = 0; y++; } } else { v += c; inizio = false; } }
    return chiudi([f]);
  }
  function decodifica(b) { if (b[0] === 0xFF && b[1] === 0xFE) return new TextDecoder('utf-16le').decode(b); if (b[0] === 0xFE && b[1] === 0xFF) return new TextDecoder('utf-16be').decode(b); try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (e) { return new TextDecoder('windows-1252').decode(b); } }

  // ---------- .xlsx: un archivio zip con dentro dei file XML ----------
  async function xlsx(b) {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength); let e = b.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw err('Il file sembra rovinato.');
    const voci = {}; let p = v.getUint32(e + 16, true); for (let i = v.getUint16(e + 10, true); i > 0 && v.getUint32(p, true) === 0x02014b50; i--) { const nl = v.getUint16(p + 28, true); voci[new TextDecoder().decode(b.subarray(p + 46, p + 46 + nl))] = { m: v.getUint16(p + 10, true), c: v.getUint32(p + 20, true), u: v.getUint32(p + 24, true), o: v.getUint32(p + 42, true) }; p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true); }
    const xml = async n => { const z = voci[n]; if (!z) return null; if (z.u > 60e6) throw err('Il file è troppo grande: copia solo le righe che servono e incollale.'); const s = z.o + 30 + v.getUint16(z.o + 26, true) + v.getUint16(z.o + 28, true); let d = b.subarray(s, s + z.c); if (z.m === 8) { if (!G.DecompressionStream) throw err('Questo browser è troppo vecchio per aprire i file Excel: copia le righe e incollale qui sotto.'); d = new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); } return new DOMParser().parseFromString(new TextDecoder().decode(d), 'application/xml'); };
    const T = (n, t) => n ? [...n.getElementsByTagNameNS('*', t)] : [], wb = await xml('xl/workbook.xml'); if (!wb) throw err('Non è un file Excel che so leggere.');
    const rel = {}; T(await xml('xl/_rels/workbook.xml.rels'), 'Relationship').forEach(r => { rel[r.getAttribute('Id')] = r.getAttribute('Target'); });
    const str = T(await xml('xl/sharedStrings.xml'), 'si').map(s => T(s, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('')), st = await xml('xl/styles.xml'), fm = {}; T(st, 'numFmt').forEach(f => { fm[f.getAttribute('numFmtId')] = f.getAttribute('formatCode'); });
    const xf = T(T(st, 'cellXfs')[0], 'xf').map(x => { const i = +x.getAttribute('numFmtId'); return fmtData(i, fm[i]); }), d04 = /^(1|true)$/.test((T(wb, 'workbookPr')[0] || { getAttribute() { return ''; } }).getAttribute('date1904') || ''), out = [];
    for (const s of T(wb, 'sheet')) { const id = [...s.attributes].find(a => a.localName === 'id' && a.name.includes(':')), t = id && rel[id.value]; if (!t) continue; const x = await xml(t[0] === '/' ? t.slice(1) : 'xl/' + t.replace(/^\.\//, '')); if (!x) continue; const f = foglio(s.getAttribute('name')); let y = -1;
      for (const r of T(x, 'row')) { y = r.getAttribute('r') ? +r.getAttribute('r') - 1 : y + 1; if (y >= MAXR) break; let c = -1; for (const k of T(r, 'c')) { const a = /^[A-Z]+/.exec(k.getAttribute('r') || ''); c = a ? [...a[0]].reduce((n, l) => n * 26 + l.charCodeAt(0) - 64, 0) - 1 : c + 1; const ty = k.getAttribute('t'), w = T(k, 'v')[0], q = w ? w.textContent : ''; f.metti(y, c, ty === 's' ? str[+q] : ty === 'inlineStr' ? T(k, 't').map(z => z.textContent).join('') : ty === 'e' ? '' : ty === 'str' || ty === 'd' ? q.replace(/^(\d{4}-\d\d-\d\d)T.*/, '$1') : ty === 'b' || q === '' ? '' : xf[+k.getAttribute('s')] ? data(+q, d04) : num(+q)); } } out.push(f); }
    return chiudi(out);
  }

  // ---------- .xls (Excel 97-2003): contenitore OLE con record BIFF8 ----------
  function xls(b) {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength), u16 = o => v.getUint16(o, true), u32 = o => v.getUint32(o, true), SS = 1 << u16(30), MS = 1 << u16(32), pos = s => (s + 1) * SS, N = Math.ceil(b.length / SS), dif = []; for (let i = 0; i < 109; i++) dif.push(u32(76 + i * 4)); for (let s = u32(68), g = 0; s < 0xFFFFFFFA && g < N; g++) { for (let i = 0; i < SS / 4 - 1; i++) dif.push(u32(pos(s) + i * 4)); s = u32(pos(s) + SS - 4); }
    const fat = []; dif.filter(s => s < 0xFFFFFFFA).forEach(s => { for (let i = 0; i < SS / 4; i++) fat.push(pos(s) + i * 4 + 4 <= b.length ? u32(pos(s) + i * 4) : 0xFFFFFFFE); });
    const catena = (s, t, sz, src, off) => { const o = []; for (let g = 0; s < 0xFFFFFFFA && g <= t.length; g++) { o.push(src.subarray(off(s), off(s) + sz)); s = t[s] === undefined ? 0xFFFFFFFE : t[s]; } const r = new Uint8Array(o.reduce((a, c) => a + c.length, 0)); let p = 0; o.forEach(c => { r.set(c, p); p += c.length; }); return r; }, flusso = s => catena(s, fat, SS, b, pos);
    const dir = flusso(u32(48)), dv = new DataView(dir.buffer); let wb = null, root = null; for (let p = 0; p + 128 <= dir.length; p += 128) { const n = new TextDecoder('utf-16le').decode(dir.subarray(p, p + Math.max(0, dv.getUint16(p + 64, true) - 2))), z = { t: dir[p + 66], s: dv.getUint32(p + 116, true), l: dv.getUint32(p + 120, true) }; if (z.t === 5) root = z; else if (/^(workbook|book)$/i.test(n) && (!wb || /workbook/i.test(n))) wb = z; } if (!wb) throw err('Non è un file Excel che so leggere.');
    let d; if (wb.l < u32(56) && root) { const mf = flusso(u32(60)), mv = new DataView(mf.buffer), m = []; for (let i = 0; i + 4 <= mf.length; i += 4) m.push(mv.getUint32(i, true)); d = catena(wb.s, m, MS, flusso(root.s), s => s * MS); } else d = flusso(wb.s); d = d.subarray(0, wb.l); const D = new DataView(d.buffer, d.byteOffset, d.byteLength), R16 = o => D.getUint16(o, true), R32 = o => D.getUint32(o, true);
    if (R16(0) !== 0x809 || R16(4) !== 0x600) throw err('È un formato Excel troppo vecchio: riaprilo e salvalo come .xlsx.');
    const car = (o, n, alto) => { let s = ''; for (let i = 0; i < n; i++) s += String.fromCharCode(alto ? R16(o + i * 2) : d[o + i]); return s; }, rk = o => { const n = R32(o); let x; if (n & 2) x = D.getInt32(o, true) >> 2; else { const t = new DataView(new ArrayBuffer(8)); t.setUint32(4, n & 0xFFFFFFFC, true); x = t.getFloat64(0, true); } return n & 1 ? x / 100 : x; };
    const fogli = [], xf = [], fm = {}, str = []; let d04 = false;
    // le stringhe possono continuare in un record successivo, anche a metà parola
    function sst(p) { const seg = []; let q = p; do { seg.push([q + 4, q + 4 + R16(q + 2)]); q += 4 + R16(q + 2); } while (q + 4 <= d.length && R16(q) === 0x3C); let k = 0, o = seg[0][0] + 8; const tot = R32(seg[0][0] + 4), av = () => { if (o >= seg[k][1] && k + 1 < seg.length) o = seg[++k][0]; }, salta = n => { while (n > 0 && k < seg.length) { const l = Math.min(n, seg[k][1] - o); o += l; n -= l; if (n > 0) { if (k + 1 >= seg.length) return; o = seg[++k][0]; } } };
      for (let i = 0; i < tot; i++) { av(); if (o + 3 > seg[k][1]) break; let n = R16(o), f = d[o + 2]; o += 3; let ru = 0, ex = 0; if (f & 8) { ru = R16(o); o += 2; } if (f & 4) { ex = R32(o); o += 4; } let alto = f & 1, s = ''; while (n > 0) { if (o >= seg[k][1]) { if (k + 1 >= seg.length) break; o = seg[++k][0]; alto = d[o++] & 1; } const l = Math.min(n, alto ? (seg[k][1] - o) >> 1 : seg[k][1] - o); if (l <= 0) break; s += car(o, l, alto); o += alto ? l * 2 : l; n -= l; } salta(ru * 4 + ex); str.push(s); } }
    for (let p = 0; p + 4 <= d.length; p += 4 + R16(p + 2)) { const t = R16(p), o = p + 4; if (t === 0x0A) break; if (t === 0x2F) throw err('Il file è protetto da password: toglila e riprova.'); if (t === 0x85) { if (d[o + 5] === 0) fogli.push([R32(o), car(o + 8, d[o + 6], d[o + 7] & 1)]); } else if (t === 0xFC) sst(p); else if (t === 0xE0) xf.push(R16(o + 2)); else if (t === 0x41E) fm[R16(o)] = car(o + 5, R16(o + 2), d[o + 4] & 1); else if (t === 0x22) d04 = R16(o) === 1; }
    const vn = (n, x) => fmtData(xf[x], fm[xf[x]]) ? data(n, d04) : num(n);
    return chiudi(fogli.map(([s, n]) => { const f = foglio(n); let liv = 0, att = null; for (let p = s; p + 4 <= d.length; p += 4 + R16(p + 2)) { const t = R16(p), o = p + 4; if (t === 0x809) { liv++; continue; } if (t === 0x0A) { if (--liv <= 0) break; continue; } if (liv !== 1) continue; const y = R16(o), x = R16(o + 2);
      if (t === 0xFD) f.metti(y, x, str[R32(o + 6)]); else if (t === 0x203) f.metti(y, x, vn(D.getFloat64(o + 6, true), R16(o + 4))); else if (t === 0x27E) f.metti(y, x, vn(rk(o + 6), R16(o + 4))); else if (t === 0xBD) { for (let i = 0, c = (R16(p + 2) - 6) / 6; i < c; i++) f.metti(y, x + i, vn(rk(o + 6 + i * 6), R16(o + 4 + i * 6))); } else if (t === 0x204) f.metti(y, x, car(o + 9, R16(o + 6), d[o + 8] & 1)); else if (t === 0x06) { if (R16(o + 12) === 0xFFFF) att = d[o + 6] === 0 ? [y, x] : null; else f.metti(y, x, vn(D.getFloat64(o + 6, true), R16(o + 4))); } else if (t === 0x207 && att) { f.metti(att[0], att[1], car(o + 3, R16(o), d[o + 2] & 1)); att = null; } } return f; }));
  }
  async function leggi(file) {
    if (file.size > 25e6) throw err('Il file è troppo grande: copia solo le righe che servono e incollale.'); const b = new Uint8Array(await file.arrayBuffer()), n = (file.name || '').toLowerCase(); let r;
    try { if (b[0] === 0xD0 && b[1] === 0xCF) r = xls(b); else if (b[0] === 0x50 && b[1] === 0x4B) { if (/\.(numbers|ods|docx|pages)$/.test(n)) throw err('Questo formato non si può leggere: esportalo in Excel o CSV, oppure copia le righe e incollale.'); r = await xlsx(b); } else if (/\.(pdf|jpe?g|png|heic|docx?)$/.test(n) || b.subarray(0, 4000).includes(0) && b[0] < 0xFE) throw err('Serve una tabella: un file Excel o CSV, oppure righe copiate e incollate.'); else r = testo(decodifica(b)); }
    catch (e) { if (e.mio) throw e; console.error(e); throw err('Non riesco a leggere questo file. Prova a copiare le righe e a incollarle.'); }
    if (!r.length) throw err('La tabella è vuota.'); return r;
  }
  G.Tabelle = { leggi, testo, _xls: xls };
})(typeof window === 'undefined' ? globalThis : window);
