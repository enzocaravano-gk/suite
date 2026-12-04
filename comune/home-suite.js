/* Home Suite: la cartella comune di tutte le app.

   <posto scelto dall'utente>/Home Suite/
       Scouting/   Team Manager/   Match/        un archivio per app
       Report/  Posizionamenti/  Lavagna/  Postura/  Movimento/   un file per ogni lavoro
       Società/    logo, colore, firme, rosa: valgono per tutte le app

   Ogni app deposita i suoi file nel database del browser «homeSuite». Da lì:
   - Chrome ed Edge: la cartella vera si aggiorna da sola;
   - iPad, iPhone, Safari, Firefox: un tocco consegna «Home Suite» già pronta in un solo file.
   Le cartelle di tutte le app nascono insieme a «Home Suite». Per aggiungere un'app: il nome in APP,
   poi HomeSuite.archivio(...) oppure HomeSuite.schede(...).
   PDF, foto, clip e tabelle passano da HomeSuite.salvaFile: finiscono nella cartella dell'app, mai sparsi.
   Regola: un file cambiato da un altro dispositivo non viene mai sovrascritto. */
(function () {
  'use strict';
  const RADICE = 'Home Suite', SOC = 'Società', PICK = 'showDirectoryPicker' in window, TOCCO = 'ontouchend' in document;
  // nome nella cartella, nome dentro i file, dove l'app teneva i dati prima della cartella comune
  const APP = { Scouting: ['scouting', 'db:suiteScouting'], 'Team Manager': ['team', 'db:suiteTeam'], Match: ['match', 'db:MatchDB'], Report: ['report', 'reportNuovoState'], Posizionamenti: ['posizionamenti', 'posizionamentiState'], Lavagna: ['lavagna', 'esercitazione_auto'], Postura: ['postura', 'posturaBozza'], Movimento: ['movimento', 'movimentoBozza'] };
  const ARCHIVI = ['Scouting', 'Team Manager', 'Match'];
  const CHIAVI = ['clubLogoData', 'clubAccentColor', 'posizionamentiCoach', 'teamManagerFirma', 'posizionamentiRoster', 'reportGaraCustomFormations', 'match_eventi_personalizzati'];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const due = n => String(n).padStart(2, '0'), giorno = d => d.getFullYear() + '-' + due(d.getMonth() + 1) + '-' + due(d.getDate());
  const nuovoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const quandoIt = t => { const d = new Date(t), g = d.toDateString() === new Date().toDateString(); return (g ? 'oggi alle ' : d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long' }) + ' alle ') + d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }); };
  const pulito = s => String(s || '').normalize('NFC').replace(/[\u0000-\u001f\\/:*?"<>|#%]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^\.+|\.+$/g, '').slice(0, 80).trim();
  const byte = d => typeof d === 'string' ? new TextEncoder().encode(d) : d;
  async function impronta(d) { const h = new Uint8Array(await crypto.subtle.digest('SHA-256', byte(d))); return Array.from(h.subarray(0, 12), x => due(x.toString(16))).join(''); }

  // ---------- zip senza librerie ----------
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function creaZip(file) {   // [[percorso, testo o byte], …] → Uint8Array
    const pezzi = [], indice = [], d = new Date(), ora = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, gg = (d.getFullYear() - 1980) << 9 | (d.getMonth() + 1) << 5 | d.getDate(); let pos = 0, dim = 0;
    const testa = c => { const u = new Uint8Array(c.reduce((a, x) => a + x[0], 0)), v = new DataView(u.buffer); let p = 0; c.forEach(([n, x]) => { if (n === 4) v.setUint32(p, x, true); else v.setUint16(p, x, true); p += n; }); return u; };
    file.forEach(([nome, dati]) => { const n = byte(nome), b = byte(dati), com = [[2, 20], [2, 0x0800], [2, 0], [2, ora], [2, gg], [4, crc(b)], [4, b.length], [4, b.length], [2, n.length], [2, 0]];
      const l = testa([[4, 0x04034b50], ...com]), c = testa([[4, 0x02014b50], [2, 20], ...com, [2, 0], [2, 0], [2, 0], [4, 0], [4, pos]]);
      pezzi.push(l, n, b); indice.push(c, n); pos += l.length + n.length + b.length; dim += c.length + n.length; });
    const tutti = [...pezzi, ...indice, testa([[4, 0x06054b50], [2, 0], [2, 0], [2, file.length], [2, file.length], [4, dim], [4, pos], [2, 0]])], out = new Uint8Array(tutti.reduce((a, b) => a + b.length, 0)); let q = 0;
    tutti.forEach(b => { out.set(b, q); q += b.length; }); return out;
  }
  async function leggiZip(file, vuole) {   // → [[percorso, testo], …] dei file che interessano
    const b = new Uint8Array(await file.arrayBuffer()), v = new DataView(b.buffer), out = []; let i = b.length - 22; while (i >= 0 && v.getUint32(i, true) !== 0x06054b50) i--; if (i < 0) throw new Error('zip');
    let p = v.getUint32(i + 16, true);
    for (let k = v.getUint16(i + 10, true); k; k--) {
      const met = v.getUint16(p + 10, true), dim = v.getUint32(p + 20, true), ln = v.getUint16(p + 28, true), nome = new TextDecoder().decode(b.subarray(p + 46, p + 46 + ln)), off = v.getUint32(p + 42, true);
      if (!/(^|\/)(__MACOSX|\._)/.test(nome) && vuole(nome)) { const da = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true), d = new Blob([b.subarray(da, da + dim)]), x = met === 0 ? d : new Response(d.stream().pipeThrough(new DecompressionStream('deflate-raw'))); out.push([nome, /\.(json|txt)$/i.test(nome) ? await x.text() : new Uint8Array(await x.arrayBuffer())]); }
      p += 46 + ln + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    return out;
  }

  // ---------- deposito nel browser ----------
  let db = null;
  function apriDb() { return new Promise((ok, no) => { if (db) return ok(db); const r = indexedDB.open('homeSuite', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('file', { keyPath: 'p' }); r.result.createObjectStore('info', { keyPath: 'k' }); };
    r.onsuccess = () => { db = r.result; db.onversionchange = () => { db.close(); db = null; }; db.onclose = () => { db = null; }; ok(db); }; r.onerror = () => no(r.error); r.onblocked = () => no(new Error('Database occupato')); }); }
  async function usa(scrive, fn) { const d = await apriDb(); return new Promise((ok, no) => { const t = d.transaction(['file', 'info'], scrive ? 'readwrite' : 'readonly'); let r; const q = fn(t.objectStore('file'), t.objectStore('info')); if (q) q.onsuccess = () => { r = q.result; }; t.oncomplete = () => ok(r); t.onerror = t.onabort = () => no(t.error || new Error('Scrittura interrotta')); }); }
  const tutti = () => usa(0, f => f.getAll()), uno = p => usa(0, f => f.get(p)), metti = r => usa(1, f => f.put(r)), togli = p => usa(1, f => f.delete(p));
  const info = k => usa(0, (f, i) => i.get(k)), mettiInfo = x => usa(1, (f, i) => i.put(x)), togliInfo = k => usa(1, (f, i) => i.delete(k));
  // cambia un file del deposito solo se nel frattempo nessuno l'ha cambiato
  const ritocca = (p, mod, fn) => usa(1, f => { const q = f.get(p); q.addEventListener('success', () => { const r = q.result; if (r && (mod == null || r.mod === mod)) { fn(r); f.put(r); } }); });
  let fila = Promise.resolve(); const inFila = fn => { const p = fila.then(fn); fila = p.catch(e => console.warn('Home Suite', e)); return p; };

  // ---------- stato ----------
  const S = { cart: null, copia: 0, cloud: null, stato: '', altro: '', sporchi: 0, daCopiare: 0, file: [], entrate: [], ultimo: 0, pronto: false };
  let C = null, tipo = '', breve = false;   // l'app di questa pagina
  async function rileggi() {
    const [l, i] = await Promise.all([tutti(), usa(0, (f, x) => x.getAll())]), g = k => i.find(x => x.k === k);
    S.cart = g('cartella') || null; S.copia = (g('copia') || {}).t || 0; S.cloud = (g('cloud') || {}).v || null; S.ultimo = (g('ultimo') || {}).t || 0; S.entrate = i.filter(x => x.k.startsWith('entrata:')).map(x => x.k.slice(8)); S.viste = i.filter(x => x.k.startsWith('vista:')).map(x => x.k.slice(6));
    S.file = l.filter(r => !r.via).map(r => ({ p: r.p, app: r.app, nome: r.nome, id: r.id, tit: r.tit, data: r.data, mod: r.mod, libero: r.libero, doc: r.doc, sz: r.sz, sporco: r.sporco })); S.sporchi = l.filter(r => r.sporco).length; S.daCopiare = l.filter(r => r.daCopiare && !r.via && !r.libero).length; S.pronto = true;
  }
  const libero = (l, app, base, id, est = '.json') => { const occ = new Set(l.filter(r => r.app === app && (!id || r.id !== id)).map(r => r.nome.toLowerCase())); let n = base + est, k = 2; while (occ.has(n.toLowerCase())) n = base + ' (' + k++ + ')' + est; return n; };
  const estDi = n => (/\.[a-z0-9]{2,5}$/i.exec(n) || [''])[0], MAX = 25e6;   // oltre, un video resta fuori dal deposito e dalla copia

  // ---------- depositi ----------
  async function depositaArchivio() {
    if (!C || tipo !== 'archivio') return; const x = await C.leggi(); if (!x) return;
    const base = await impronta(JSON.stringify(x.dati)), nome = C.nome + ' - archivio.json', p = C.nome + '/' + nome, r = await uno(p);
    if (r && r.base === base) return;
    const t = Date.now(), l = [{ p, app: C.nome, nome, dati: JSON.stringify(Object.assign({ app: APP[C.nome][0], salvatoIl: new Date(t).toISOString() }, x.dati), null, 1), base, impr: r ? r.impr : '' }];
    (x.altri ? x.altri() : []).forEach(([n, d]) => l.push({ p: C.nome + '/' + n, app: C.nome, nome: n, dati: d, libero: true }));
    await usa(1, f => { l.forEach(y => f.put(Object.assign(y, { mod: t, sporco: true, daCopiare: true }))); }); await dopo();
  }
  const K = () => 'homeSuite:' + C.nome, attuale = () => { try { return localStorage.getItem(K()) || ''; } catch (e) { return ''; } }, segnaId = id => { try { id ? localStorage.setItem(K(), id) : localStorage.removeItem(K()); } catch (e) {} };
  let ultimaS = '', titV = null, titT = 0, gen = 0;
  // fotografia del lavoro aperto, presa subito (prima che l'app lo svuoti o lo sostituisca)
  function foto() { if (!C || tipo !== 'schede') return null; try { if (C.vuota()) return null; const o = C.leggi(); if (!o) return null; const s = JSON.stringify(o), t = pulito(C.titolo()), d = /^20\d\d-\d\d-\d\d$/.test(C.data() || '') ? C.data() : ''; return { s, t, d, id: attuale(), gen }; } catch (e) { console.warn('Home Suite', e); return null; } }
  const dist = (a, b) => { let r = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(r[j] + 1, n[j - 1] + 1, r[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); r = n; } return r[b.length]; };
  // stesso lavoro con il titolo corretto o completato, oppure un lavoro nuovo?
  function stesso(r, t, d) {
    const eta = Date.now() - r.creato; if (d && r.data && d !== r.data && eta > 1800000) return false;
    const a = (r.tit || '').toLowerCase(), b = t.toLowerCase(); if (!a || !b || a === b) return true;
    const [c, l] = a.length < b.length ? [a, b] : [b, a]; if (l.startsWith(c) && !(/\d$/.test(c) && /^\d/.test(l.slice(c.length)) && eta > 600000)) return true;
    return eta < 600000 && dist(a, b) <= 2 && a.replace(/\D/g, '') === b.replace(/\D/g, '');
  }
  async function depositaScheda(f, forza, staccata) {
    if (!f || (f.s === ultimaS && !staccata)) return;
    if (f.t !== titV) { titV = f.t; titT = Date.now(); } if (!forza && Date.now() - titT < 4000) { programma(4100); return; }   // sta ancora scrivendo il titolo
    const l = await tutti(), base = await impronta(f.s), t = Date.now(); let id = f.id || (staccata ? '' : attuale()), r = id && l.find(x => x.app === C.nome && x.id === id && !x.via);
    if (r && r.base === base) { if (!staccata && f.gen === gen) ultimaS = f.s; return; }
    if (r && !stesso(r, f.t, f.d)) r = null;
    const ancora = !staccata && f.gen === gen;
    if (!r) { const g = l.find(x => x.app === C.nome && x.base === base && !x.via); if (g) { if (ancora) { segnaId(g.id); ultimaS = f.s; } return; } id = nuovoId(); if (ancora) segnaId(id); }
    const tit = f.t || (r && r.tit) || '', nome = libero(l, C.nome, pulito([f.d || (r ? r.data : giorno(new Date())), tit || C.uno].filter(Boolean).join(' ')), id), p = C.nome + '/' + nome, o = JSON.parse(f.s);
    const n = { p, app: C.nome, nome, id, tit, data: f.d, creato: r ? r.creato : t, mod: t, base, impr: r && r.p === p ? r.impr : '', sporco: true, daCopiare: true, dati: JSON.stringify(Object.assign({}, o, { app: APP[C.nome][0], id, salvatoIl: new Date(t).toISOString() }), null, 1) };
    await usa(1, s => { if (r && r.p !== p) { if (r.impr) s.put({ p: r.p, app: r.app, nome: r.nome, via: true, impr: r.impr, sporco: true, mod: t }); else s.delete(r.p); } s.put(n); });
    if (ancora) ultimaS = f.s; await dopo();
  }
  function societa() { const d = {}; CHIAVI.forEach(k => { try { const v = localStorage.getItem(k); if (v && v !== '[]') d[k] = v; } catch (e) {} }); return d; }
  let ultimaSoc = null;
  async function depositaSocieta() {
    const d = societa(), s = JSON.stringify(d); if (s === ultimaSoc) return; const p = SOC + '/' + SOC + '.json', r = await uno(p); if (!r && s === '{}') return;
    const base = await impronta(s); ultimaSoc = s; if (r && r.base === base) return; const t = Date.now();
    await metti({ p, app: SOC, nome: SOC + '.json', base, impr: r ? r.impr : '', mod: t, sporco: true, daCopiare: true, dati: JSON.stringify({ app: 'societa', versione: 1, salvatoIl: new Date(t).toISOString(), dati: d }, null, 1) }); await dopo();
  }
  // riempie solo quello che qui manca
  function prendiSocieta(f) { let n = 0; const d = f && f.dati || {}; CHIAVI.forEach(k => { try { const v = localStorage.getItem(k); if (typeof d[k] === 'string' && (!v || v === '[]') && (k !== 'clubLogoData' || d[k].startsWith('data:image/'))) { localStorage.setItem(k, d[k]); n++; } } catch (e) {} }); return n; }
  function deposita(forza) { const f = foto(); return inFila(async () => { if (tipo === 'archivio') await depositaArchivio(); else if (tipo === 'schede') await depositaScheda(f, forza); await depositaSocieta(); }); }
  let tp = null; function programma(ms) { clearTimeout(tp); tp = setTimeout(() => { tp = null; deposita(); }, ms || 1500); }
  async function dopo() { await rileggi(); disegna(); clearTimeout(ts); ts = setTimeout(sincronizza, 300); }

  // ---------- la cartella vera (Chrome, Edge) ----------
  let ts = null, gira = null;
  const permesso = async (h, chiedi) => { const o = { mode: 'readwrite' }; return !h.queryPermission || await h.queryPermission(o) === 'granted' || (!!chiedi && await h.requestPermission(o) === 'granted'); };
  const prendi = async (dir, n) => { try { return await (await dir.getFileHandle(n)).getFile(); } catch (e) { if (e && e.name === 'NotFoundError') return null; throw e; } };
  const scriviIn = async (dir, n, dati) => { const w = await (await dir.getFileHandle(n, { create: true })).createWritable(); try { await w.write(dati); await w.close(); } catch (e) { try { await w.abort(); } catch (x) {} throw e; } };
  const improntaFile = async f => impronta(new Uint8Array(await f.arrayBuffer()));
  const blocco = fn => navigator.locks && navigator.locks.request ? navigator.locks.request('homeSuite', fn) : fn();
  function sincronizza(chiedi) { if (gira) return gira.then(() => sincronizza(chiedi)); gira = blocco(() => _sincronizza(chiedi === true)).finally(() => { gira = null; }); return gira; }
  async function _sincronizza(chiedi) {
    const c = (await info('cartella')) || null; if (!c) { await rileggi(); disegna(); return false; }
    let stato = '', altro = '', fatti = 0;
    try {
      if (!await permesso(c.dir, chiedi)) stato = 'permesso';
      else {
        for await (const x of c.dir.keys()) break;   // la cartella c'è ancora?
        if (!await prendi(c.dir, 'Leggimi.txt')) await scriviIn(c.dir, 'Leggimi.txt', LEGGIMI);
        for (const a of [...Object.keys(APP), SOC]) await c.dir.getDirectoryHandle(a, { create: true });   // ogni app ha la sua, anche vuota
        for (const r of (await tutti()).filter(x => x.sporco)) {
          try { const e = await scriviUno(c.dir, r); if (e === 'altro') { stato = 'altro'; altro = r.app; } else if (e) fatti++; }
          catch (e) { if (e && e.name === 'NotAllowedError') throw e; if (r.libero) { stato = stato || 'tabella'; altro = altro || r.app; } else throw e; }
        }
        if (C && tipo === 'archivio' && !stato) { const e = await controllaArchivio(c.dir); if (e) { stato = e; altro = C.nome; } }
        if (fatti) await mettiInfo({ k: 'ultimo', t: Date.now() });
      }
    } catch (e) { console.warn('Home Suite', e); stato = e && e.name === 'NotFoundError' ? 'manca' : e && e.name === 'NotAllowedError' ? 'permesso' : 'errore'; }
    S.stato = stato; S.altro = altro; await rileggi(); disegna(); return !stato;
  }
  async function scriviUno(rad, r) {
    const dir = await rad.getDirectoryHandle(r.app, { create: true }), f = await prendi(dir, r.nome), cera = f && f.size ? await improntaFile(f) : '';
    if (r.via) { if (cera && cera === r.impr) await dir.removeEntry(r.nome); await togli(r.p); return true; }
    const mia = await impronta(r.dati); let nome = r.nome;
    if (cera && !r.libero && cera !== r.impr && cera !== mia) {   // l'ha cambiato qualcun altro
      if (r.app === SOC) await scriviIn(dir, SOC + ' - precedente.json', await f.text());
      else if (!r.id && !r.doc) return 'altro';
      else { const l = await tutti(), nomi = []; for await (const k of dir.keys()) nomi.push({ app: r.app, nome: k }); const est = estDi(r.nome); nome = libero([...l.filter(x => x.p !== r.p), ...nomi], r.app, r.nome.slice(0, r.nome.length - est.length).replace(/ \(\d+\)$/, ''), '', est); if (!r.doc) avviso('«' + r.nome.replace(/\.json$/, '') + '» era cambiata su un altro dispositivo: tengo tutte e due'); }
    }
    if (cera !== mia || nome !== r.nome) await scriviIn(dir, nome, r.dati);
    const g = await prendi(dir, nome), dopo = x => { x.impr = mia; x.sporco = false; x.lm = g ? g.lastModified : 0; x.sz = g ? g.size : 0; if (x.doc) x.dati = null; };   // il documento sta nella cartella: qui basta sapere che c'è
    if (nome === r.nome) await usa(1, s => { const q = s.get(r.p); q.addEventListener('success', () => { const x = q.result; if (!x) return; if (x.mod === r.mod) dopo(x); else x.impr = mia; s.put(x); }); });
    else await usa(1, s => { const q = s.get(r.p); q.addEventListener('success', () => { const x = q.result; if (!x) return; s.delete(r.p); const fermo = x.mod === r.mod; x.nome = nome; x.p = r.app + '/' + nome; dopo(x); if (!fermo) x.sporco = true; s.put(x); }); });
    return true;
  }
  // nella cartella c'è un archivio che questa app non conosce?
  async function controllaArchivio(rad) {
    let dir; try { dir = await rad.getDirectoryHandle(C.nome); } catch (e) { return ''; }
    const n = C.nome + ' - archivio.json', f = await prendi(dir, n); if (!f || !f.size) return ''; const r = await uno(C.nome + '/' + n), h = await improntaFile(f);
    return r && (h === r.impr || h === await impronta(r.dati)) ? '' : 'altro';
  }
  // porta nel deposito i lavori che stanno solo nella cartella (altro dispositivo, copia rimessa a mano)
  async function leggiCartella(app) {
    const c = S.cart; if (!c || !await permesso(c.dir)) return; let dir; try { dir = await c.dir.getDirectoryHandle(app); } catch (e) { return; }
    const l = await tutti();
    for await (const [n, h] of dir.entries()) { if (h.kind !== 'file' || !/\.json$/i.test(n) || n.startsWith('.')) continue; const f = await h.getFile(), p = app + '/' + n, r = l.find(x => x.p === p); if (!f.size || (r && (r.sporco || (r.lm === f.lastModified && r.sz === f.size)))) continue;
      const t = await f.text(), x = daFile(app, n, t); if (!x) continue; const im = await impronta(t); if (r && r.impr === im) { await ritocca(p, r.mod, y => { y.lm = f.lastModified; y.sz = f.size; }); continue; }
      if (l.some(y => y.app === app && y.id === x.id && y.p !== p)) x.id = nuovoId(); if (r && app === (C && C.nome) && r.id === attuale()) continue;   // quello aperto adesso non si tocca
      await metti(Object.assign(x, { p, nome: n, impr: im, lm: f.lastModified, sz: f.size, sporco: false, daCopiare: false })); l.push(x); }
    await rileggi();
  }
  function daFile(app, nome, t) {
    let o; try { o = JSON.parse(t); } catch (e) { return null; } if (!o || typeof o !== 'object' || appDi(o) !== app) return null; const m = /^(\d{4}-\d\d-\d\d) ?(.*?)( \(\d+\))?\.json$/i.exec(nome), q = Date.parse(o.salvatoIl) || Date.now();
    return { app, id: /^[\w-]{6,40}$/.test(o.id) ? o.id : nuovoId(), tit: m ? m[2] : nome.replace(/\.json$/i, ''), data: m ? m[1] : '', creato: 0, mod: q, base: '', dati: t };
  }
  const appDi = o => { if (!o) return ''; if (!o.app && o.meta && Array.isArray(o.exercises)) return 'Lavagna'; if (o.app === 'societa') return SOC; return Object.keys(APP).find(k => APP[k][0] === o.app) || ''; };

  const leggiDoc = async (r, rad) => { if (r.dati) return r.dati; try { const f = await prendi(await rad.getDirectoryHandle(r.app), r.nome); return f ? new Uint8Array(await f.arrayBuffer()) : null; } catch (e) { return null; } };
  async function scegli(dopoCloud) {
    let d, posto = '';
    try {
      d = await window.showDirectoryPicker({ id: 'homesuite', mode: 'readwrite', startIn: 'documents' }); if (!await permesso(d, true)) return false;
      if (d.name.toLowerCase() !== RADICE.toLowerCase()) {
        if (APP[d.name]) { let dentro = false; for await (const k of d.keys()) if (k.startsWith(d.name + ' - ')) dentro = true; if (dentro) { alert('Questa è la cartella dell’app «' + d.name + '». Scegli il posto che la contiene: «' + RADICE + '» la creo io.'); return false; } }
        posto = d.name; d = await d.getDirectoryHandle(RADICE, { create: true });
      }
    } catch (e) { if (!e || e.name !== 'AbortError') alert('Il browser non mi lascia scrivere in questo posto. Scegline un altro.'); return false; }
    const prima = await info('cartella'); let uguale = false; try { uguale = !!prima && await prima.dir.isSameEntry(d); } catch (e) {}
    if (prima && !uguale) for (const r of (await tutti()).filter(x => x.doc && !x.via && !x.dati)) { const b = await leggiDoc(r, prima.dir); await ritocca(r.p, r.mod, x => { x.dati = b; x.via = !b; }); }
    await usa(1, (f, i) => { i.put({ k: 'cartella', dir: d, nome: (posto ? posto + ' › ' : '') + RADICE }); if (!uguale) { i.delete('cloud'); const q = f.openCursor(); q.addEventListener('success', () => { const c = q.result; if (!c) return; const r = c.value; if (r.via) c.delete(); else { r.impr = ''; r.lm = 0; r.sporco = true; c.update(r); } c.continue(); }); } });
    await rileggi();
    if (!uguale) {   // una Home Suite già usata: prima si riprende quello che c'è
      try { const f = await prendi(await d.getDirectoryHandle(SOC), SOC + '.json'); if (f) { if (prendiSocieta(JSON.parse(await f.text()))) { ultimaSoc = null; await depositaSocieta(); } } } catch (e) {}
      for (const a of Object.keys(APP)) if (!ARCHIVI.includes(a)) try { await leggiCartella(a); } catch (e) {}
    }
    await deposita(true); await sincronizza(); if (S.stato && S.stato !== 'altro' && S.stato !== 'tabella') { disegna(); return false; }
    if (C && C.collegata) await C.collegata(); avviso('Creata: ' + S.cart.nome); disegna(); if (S.stato === 'altro' && C && S.altro === C.nome) await unisci(); else if (!S.cloud && dopoCloud !== true) await cloud(); return true;
  }
  // un archivio arrivato da un altro dispositivo, dalla cartella o da una copia: lo unisce l'app a cui appartiene
  async function unisci() {
    if (!C || tipo !== 'archivio') return; const n = C.nome + ' - archivio.json', e = await info('entrata:' + C.nome); let t = e && e.t, dalla = false;
    if (!t && S.cart && await permesso(S.cart.dir, true)) try { const f = await prendi(await S.cart.dir.getDirectoryHandle(C.nome), n); if (f) { t = await f.text(); dalla = true; } } catch (x) {}
    if (!t) return sincronizza(); const vuoto = C.vuoto();
    if (!await finestra(vuoto ? 'Ho trovato il tuo archivio' : 'Due archivi da unire', vuoto ? `<p>${e ? 'Nella copia' : 'In «' + esc(S.cart.nome) + '»'} ci sono già i dati di ${esc(C.nome)}. Li recupero e continui da dove eri rimasto.</p>` : `<p>${e ? 'Nella copia che hai aperto' : 'Nella cartella'} ci sono dati di ${esc(C.nome)} che qui non ci sono. Li aggiungo ai tuoi: se una scheda c’è in tutti e due, resta la più recente.</p>`, [['si', vuoto ? 'Recupera' : 'Unisci', 'p'], ['', 'Non ora']])) return;
    let o; try { o = JSON.parse(t); } catch (x) { return alert('L’archivio «' + n + '» è rovinato e non si può leggere. Non l’ho toccato.'); }
    if (!await C.unisci(o, t)) return; if (e) await togliInfo('entrata:' + C.nome);
    if (dalla) { const im = await impronta(t), p = C.nome + '/' + n; await inFila(depositaArchivio); if (await uno(p)) await ritocca(p, null, r => { r.impr = im; r.sporco = true; }); }
    await deposita(true); await sincronizza(); avviso(vuoto ? 'Archivio recuperato' : 'Archivi uniti');
  }

  // ---------- tutto quello che si salva dall'app finisce nella sua cartella ----------
  // true = la cartella è pronta · false = l'utente ha rinunciato · null = qui si consegna il file come prima.
  // Va chiamata subito, dentro il tocco: se il PDF ci mette tanto, dopo il browser non lascia più chiedere niente
  let appena = false;   // la cartella è appena nata: dopo il primo file si propone la seconda copia nel cloud
  async function pronta() {
    if (!PICK || !C || (C.mostra && !C.mostra(S))) return null; if (!S.pronto) await rileggi();
    if (S.cart) try { if (!await permesso(S.cart.dir, true)) { avviso('Per salvare in Home Suite serve il permesso: riprova e scegli «Consenti»'); return false; } for await (const x of S.cart.dir.keys()) break; return true; } catch (e) { if (!e || e.name !== 'NotFoundError') { console.warn('Home Suite', e); return null; } }
    const r = await finestra(S.cart ? 'Non trovo più Home Suite' : 'Dove tengo i tuoi file?', `<p>Scegli il posto${S.cart ? '' : ', una volta sola'}: creo «Home Suite» con <b>una cartella per ogni app</b>. Da lì in poi tutto quello che salvi da ${esc(C.nome)} va nella sua cartella, senza altre domande.</p>`, [['si', 'Scegli dove', 'p'], ['uno', 'Salva solo questo file altrove'], ['', 'Annulla']]);
    if (r === 'si') return appena = await scegli(true); return r === 'uno' ? null : false;
  }
  const dove = () => RADICE + ' › ' + C.nome;
  // PDF, foto, clip, tabelle. Stesso documento dello stesso lavoro: si aggiorna. Immagini e video: sempre uno nuovo
  async function salvaFile(blob, nome, o = {}) {
    if (!C) return null; if (tipo === 'schede' && o.id == null) await deposita(true);   // così il documento sa di quale lavoro è
    const app = C.nome, wid = o.id != null ? String(o.id) : attuale(), ok = o.pronta !== undefined ? o.pronta : await pronta();
    if (ok === false) return false; if (PICK && ok === null) return null; if (!PICK && (blob.size > MAX || (C.mostra && !C.mostra(S)))) return null;
    const dati = new Uint8Array(await blob.arrayBuffer()), base = await impronta(dati), est = estDi(nome), orig = pulito(nome.slice(0, nome.length - est.length)) + est, t = Date.now(); let p = '';
    await inFila(async () => {
      const l = await tutti(), miei = l.filter(r => r.doc && r.app === app && !r.via && r.orig === orig), r = miei.find(x => x.base === base) || (/^(image|video)\//.test(blob.type) ? null : miei.find(x => x.wid === wid));
      const n = r ? r.nome : libero(l, app, orig.slice(0, orig.length - est.length), '', est); p = app + '/' + n;
      await metti({ p, app, nome: n, orig, doc: true, wid, base, impr: r ? r.impr : '', creato: r ? r.creato : t, mod: t, sz: dati.length, sporco: true, daCopiare: true, dati }); await dopo();
    });
    if (!PICK) return null;
    await sincronizza(); const r = (await tutti()).find(x => x.doc && x.app === app && x.orig === orig && x.mod === t);
    if (r && r.sporco) { avviso('Non riesco a scrivere nella cartella: lo tengo qui e riprovo da solo'); return true; }
    avviso('Salvato in ' + dove()); if (appena && !S.cloud) setTimeout(cloud, 1500); appena = false; return true;
  }
  // «Salva file» di una scheda: il lavoro è già un file della cartella, va solo aggiornato adesso
  async function salvaLavoro() {
    if (!C || tipo !== 'schede') return null; if (!foto()) { avviso('Qui non c’è ancora niente da salvare'); return false; }
    if (!PICK) return await salvaTutto() ? true : false;
    const ok = await pronta(); if (ok !== true) return ok; await deposita(true); const r = S.file.find(x => x.app === C.nome && x.id === attuale());
    if (r) try { if (!await prendi(await S.cart.dir.getDirectoryHandle(C.nome, { create: true }), r.nome)) await ritocca(r.p, null, x => { x.sporco = true; }); } catch (e) {}
    await sincronizza(); const q = r && await uno(r.p); if (q && q.sporco) { avviso('Non riesco a scrivere nella cartella: i dati restano nel browser'); return true; }
    avviso('Salvato in ' + dove()); if (appena && !S.cloud) setTimeout(cloud, 1500); appena = false; return true;
  }
  // consegna un file da mandare a qualcuno: foglio di condivisione, oppure Download
  async function consegna(f) {
    if (TOCCO && navigator.canShare && navigator.canShare({ files: [f] })) try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e && e.name === 'AbortError') return false; }
    const u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000); return true;
  }
  async function invia(p) {
    const r = await uno(p); if (!r) return; const d = r.dati || (S.cart && await permesso(S.cart.dir, true) && await leggiDoc(r, S.cart.dir)); if (!d) return avviso('Questo file non è più nella cartella');
    const e = estDi(r.nome).toLowerCase(), m = { '.pdf': 'application/pdf', '.png': 'image/png', '.json': 'application/json', '.csv': 'text/csv', '.mp4': 'video/mp4', '.webm': 'video/webm' }[e] || ''; await consegna(new File([d], r.nome, { type: m }));
  }
  const cancella = p => inFila(async () => { const q = await uno(p); if (!q) return; if (q.impr) await metti({ p: q.p, app: q.app, nome: q.nome, via: true, impr: q.impr, sporco: true, mod: Date.now() }); else await togli(q.p); if (C && q.id && q.app === C.nome && q.id === attuale()) { gen++; segnaId(''); const f = foto(); ultimaS = f ? f.s : ''; } await dopo(); });
  const misura = n => n > 999999 ? (n / 1e6).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round((n || 0) / 1000)) + ' KB', docDi = a => S.file.filter(r => r.doc && r.app === a);
  async function documenti(a) {
    if (S.cart) try { if (await permesso(S.cart.dir)) { const d = await S.cart.dir.getDirectoryHandle(a, { create: true }); for (const r of docDi(a)) if (!r.sporco && !await prendi(d, r.nome)) await togli(r.p); await rileggi(); } } catch (e) { console.warn(e); }   // tolti a mano dalla cartella
    const righe = () => docDi(a).sort((x, y) => y.mod - x.mod).map(r => `<div class="hs-r"><span class="hs-apri"><b>${esc(r.nome)}</b><small>${quandoIt(r.mod)} · ${misura(r.sz)}</small></span><button type="button" class="hs-x hs-i" data-inv="${esc(r.p)}" aria-label="Invia ${esc(r.nome)}">Invia</button><button type="button" class="hs-x" data-via="${esc(r.p)}" aria-label="Elimina ${esc(r.nome)}">Elimina</button></div>`).join('') || '<p class="hs-p">Nessun documento.</p>';
    if (await finestra(a + ' · documenti', `<div class="hs-el">${righe()}</div>`, [['su', 'Indietro'], ['', 'Chiudi']], async (e, fine, v) => { const i = e.target.closest('[data-inv]'), d = e.target.closest('[data-via]'); if (i) return invia(i.dataset.inv); if (!d || !confirm(`Eliminare «${d.dataset.via.split('/').pop()}»${S.cart ? ', anche dalla cartella' : ''}? Non si può annullare.`)) return; await cancella(d.dataset.via); v.querySelector('.hs-el').innerHTML = righe(); }) === 'su') return pannello();
  }

  // ---------- un PDF vero, senza passare dalla stampa ----------
  // pagina isolata con i suoi stili; i blocchi si impilano su fogli A4 e non si spezzano, se non sono più alti di un foglio
  async function creaPdf({ testa, corpo, blocchi, piede }) {
    const lib = new URL('../vendor/html2pdf-0.10.1/html2pdf.bundle.min.js', document.baseURI).href, q = document.createElement('iframe'), LX = 190, LY = 275, PX = 718; q.setAttribute('aria-hidden', 'true'); q.tabIndex = -1; q.style.cssText = `position:fixed;left:-3000px;top:0;width:${PX}px;height:1040px;border:0;visibility:hidden`;
    try {
      await new Promise((ok, no) => { q.onload = ok; q.onerror = no; q.srcdoc = `<!DOCTYPE html><html><head><meta charset="utf-8"><base href="${esc(document.baseURI)}">${testa}<style>html,body{background:#fff!important;margin:0!important;padding:0!important;width:${PX}px}</style><script src="${lib}"><\/script></head><body>${corpo}</body></html>`; document.body.appendChild(q); });
      const w = q.contentWindow, d = q.contentDocument; if (!w.html2pdf) throw new Error('Libreria PDF non caricata'); if (d.fonts) await d.fonts.ready; await Promise.all([...d.images].map(i => i.complete || new Promise(ok => { i.onload = i.onerror = ok; })));
      // i disegni vanno misurati e trasformati in immagini: la libreria da sola li rimpicciolisce o li taglia
      for (const v of [...d.querySelectorAll('svg')].filter(v => !v.parentElement.closest('svg'))) { const m = v.getBoundingClientRect(), st = w.getComputedStyle(v); if (!m.width || !m.height) continue; const c = v.cloneNode(true); c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); if (!c.getAttribute('viewBox')) c.setAttribute('viewBox', `0 0 ${m.width} ${m.height}`); c.setAttribute('width', m.width * 3); c.setAttribute('height', m.height * 3); c.style.cssText = `font-family:${st.fontFamily};color:${st.color}`;
        const i = new Image(); try { await new Promise((ok, no) => { i.onload = ok; i.onerror = no; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c)); }); } catch (e) { continue; }
        const g = d.createElement('img'), k = document.createElement('canvas'); k.width = m.width * 3; k.height = m.height * 3; k.getContext('2d').drawImage(i, 0, 0, k.width, k.height); g.style.cssText = `position:${st.position};left:${st.left};top:${st.top};width:${m.width}px;height:${m.height}px;margin:${st.margin};display:${st.display};z-index:${st.zIndex};opacity:${st.opacity}`; const pronto = new Promise(ok => { g.onload = g.onerror = ok; }); g.src = k.toDataURL('image/png'); await pronto; v.replaceWith(g); }
      const pdf = await w.html2pdf().set({ jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' } }).from('<p></p>').toPdf().get('pdf'); let y = 10, pag = 1; const giu = () => { pdf.addPage('a4', 'portrait'); pag++; y = 10; };
      pdf.setFillColor(255, 255, 255); pdf.rect(0, 0, 210, 297, 'F');
      for (const b of blocchi(d)) {
        if (!b || !b.getBoundingClientRect().height) continue; const cv = await w.html2pdf().set({ margin: 0, jsPDF: { unit: 'mm', format: [LX, 400] }, html2canvas: { scale: 2.5, logging: false, backgroundColor: '#ffffff', scrollX: 0, scrollY: 0 } }).from(b).toCanvas().get('canvas'), k = LX / cv.width; let da = 0;
        if (y > 10 && y + cv.height * k > 10 + LY) giu();
        while (da < cv.height) {
          let h = Math.min(cv.height - da, Math.floor((10 + LY - y) / k)); if (da + h < cv.height) { const x = cv.getContext('2d'); for (let z = h; z > h * .7; z -= 2) { const g = x.getImageData(0, da + z, cv.width, 1).data; let vuota = true; for (let i = 4; i < g.length; i += 4) if (Math.abs(g[i] - g[i - 4]) > 24 && i > g.length * .03 && i < g.length * .97) { vuota = false; break; } if (vuota) { h = z; break; } } }
          const c = document.createElement('canvas'); c.width = cv.width; c.height = h; c.getContext('2d').drawImage(cv, 0, da, cv.width, h, 0, 0, cv.width, h); pdf.addImage(c.toDataURL('image/jpeg', .9), 'JPEG', 10, y, LX, h * k); c.width = c.height = 0; da += h; y += h * k + 3; if (da < cv.height) giu();
        } cv.width = cv.height = 0;
      }
      for (let i = 1; i <= pag; i++) { pdf.setPage(i); pdf.setFontSize(8); pdf.setTextColor(150); if (piede) pdf.text(piede, 200, 292, { align: 'right' }); if (pag > 1) pdf.text(i + ' / ' + pag, 10, 292); }
      return new Blob([pdf.output('arraybuffer')], { type: 'application/pdf' });   // fatto qui: un Blob nato nella pagina a parte muore con lei
    } finally { q.remove(); }
  }

  // ---------- la copia in un solo file (iPad, iPhone, Safari, Firefox) ----------
  async function salvaTutto() {
    await deposita(true); const l = [], fuori = []; for (const r of (await tutti()).filter(x => !x.via)) { if (r.doc && !r.dati) { const d = r.sz <= MAX && S.cart && await permesso(S.cart.dir) ? await leggiDoc(r, S.cart.dir) : null; if (!d) { fuori.push(r); continue; } r.dati = d; } l.push(r); } if (!l.length) { avviso('Non c’è ancora niente da salvare'); return false; }
    const d = new Date(), f = new File([creaZip([[RADICE + '/Leggimi.txt', LEGGIMI], ...[...Object.keys(APP), SOC].map(a => [RADICE + '/' + a + '/', '']), ...l.map(r => [RADICE + '/' + r.p, r.dati])])], RADICE + ' ' + giorno(d) + ' ' + due(d.getHours()) + '.' + due(d.getMinutes()) + '.zip', { type: 'application/zip' }); let dato = false;
    if (TOCCO && navigator.canShare && navigator.canShare({ files: [f] })) for (let k = 0; k < 2 && !dato; k++) try { await navigator.share({ files: [f] }); dato = true; } catch (e) { if (e && e.name === 'AbortError') return false; if (!e || e.name !== 'NotAllowedError' || k) break; if (!await finestra('La copia è pronta', '<p>Tocca «Salva», poi «Salva su File», e scegli il posto.</p>', [['si', 'Salva', 'p'], ['', 'Annulla']])) return false; }
    if (!dato) { const u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000); }
    const m = new Map(l.map(r => [r.p, r.mod])); await usa(1, (s, i) => { i.put({ k: 'copia', t: Date.now() }); const q = s.openCursor(); q.addEventListener('success', () => { const c = q.result; if (!c) return; if (m.get(c.value.p) === c.value.mod) { c.value.daCopiare = false; c.update(c.value); } c.continue(); }); });
    await rileggi(); disegna(); avviso((dato ? 'Home Suite salvata' : 'Home Suite salvata nei Download') + (fuori.some(r => r.sz > MAX) ? ' (i video grandi restano nella cartella)' : '')); if (!S.cloud && !PICK) await cloud(); return true;
  }
  function apriFile(accetta) { return new Promise(ok => { const i = document.createElement('input'); i.type = 'file'; i.accept = accetta; i.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.appendChild(i); i.addEventListener('change', () => { ok(i.files[0] || null); setTimeout(() => i.remove(), 0); }); i.addEventListener('cancel', () => { ok(null); i.remove(); }); i.click(); }); }
  async function recupera(file) {
    file = file || await apriFile('.zip,.json,application/zip,application/json'); if (!file) return; let l;
    try { l = /\.zip$/i.test(file.name) || file.type === 'application/zip' ? await leggiZip(file, n => /\.(json|pdf|png|csv|mp4|webm)$/i.test(n)) : [[file.name, await file.text()]]; } catch (e) { return alert('Non riesco ad aprire questo file. Scegli la copia «' + RADICE + '».'); }
    const ent = [], rec = await tutti(); let n = 0, gia = 0, soc = 0, nd = 0; const c = { app: {} };
    const doc = async (p, t) => { const [nome, a] = p.split('/').reverse(), b = byte(t); if (!APP[a] || rec.some(r => r.p === a + '/' + nome)) return; const x = { p: a + '/' + nome, app: a, nome, orig: nome.replace(/ \(\d+\)(?=\.\w+$)/, ''), doc: true, wid: '', base: await impronta(b), impr: '', creato: Date.now(), mod: Date.now(), sz: b.length, sporco: true, daCopiare: false, dati: b }; await metti(x); rec.push(x); nd++; };
    for (const [p, t] of l) { if (!/\.json$/i.test(p)) { await doc(p, t); continue; } let o; try { o = JSON.parse(t); } catch (e) { continue; } const a = appDi(o), nome = pulito(p.split('/').pop().replace(/\.json$/i, '')) + '.json';
      if (a === SOC) { if (!/precedente/.test(nome)) soc += prendiSocieta(o); continue; } if (!a) continue;
      if (ARCHIVI.includes(a)) { if (l.length > 1 && nome !== a + ' - archivio.json') { await doc(p, t); continue; } if (a !== 'Match' || o._match === 'archivio') { ent.push(a); await mettiInfo({ k: 'entrata:' + a, t }); } continue; }
      const x = daFile(a, nome, t), r = rec.find(y => y.app === a && y.id === x.id && !y.via); if (r && r.mod >= x.mod) { gia++; continue; }
      const nn = r ? r.nome : libero(rec, a, nome.replace(/( \(\d+\))?\.json$/i, '')), nuovo = Object.assign(x, { p: a + '/' + nn, nome: nn, impr: r ? r.impr : '', sporco: true, daCopiare: false }); await metti(nuovo); rec.push(nuovo); n++; c.app[a] = 1; }
    if (!n && !gia && !soc && !nd && !ent.length) return alert('In questo file non ci sono dati delle app della suite.');
    ultimaSoc = null; await deposita(); await rileggi(); disegna(); sincronizza();
    if (C && ent.includes(C.nome)) return unisci();
    await finestra('Copia aperta', `<p>${n ? `Lavori recuperati: <b>${n}</b> (${esc(Object.keys(c.app).join(', '))}).` : 'I lavori c’erano già tutti.'}${nd ? ` Documenti: <b>${nd}</b>.` : ''}${soc ? ' Ho ripreso anche i dati della società.' : ''}</p>${ent.length ? `<p>Per finire, apri <b>${esc(ent.join(', '))}</b>: ti chiederà di recuperare l’archivio.</p>` : ''}`, [['ok', 'Ho capito', 'p']]); if (soc) location.reload();
  }
  const LEGGIMI = '﻿HOME SUITE\r\n\r\nQui ci sono i dati delle tue app, una cartella per ogni app: ci trovi i lavori, i PDF, le foto e le clip salvati da quella app.\r\nI file che finiscono con .json si aprono dalle app, non con un doppio clic.\r\nLe tabelle Excel servono solo per leggere: le modifiche fatte lì non tornano nell’app.\r\n\r\nPer recuperare tutto su un altro dispositivo:\r\n- con Chrome o Edge: apri la suite, tocca «Scegli dove» e scegli il posto dove si trova questa cartella;\r\n- con iPad, iPhone o Safari: apri la suite, tocca «Home Suite», poi «Recupera da una copia».\r\n\r\nAttenzione: contiene dati personali, anche di minori. Non metterla in cartelle condivise.\r\n';

  // ---------- quello che si vede ----------
  let tv = null; function avviso(m) { let t = document.getElementById('hsAvviso'); if (!t) { t = document.createElement('div'); t.id = 'hsAvviso'; t.className = 'hs-avv'; t.setAttribute('role', 'status'); document.body.appendChild(t); } t.textContent = m; t.hidden = false; clearTimeout(tv); tv = setTimeout(() => { t.hidden = true; }, 3000); }
  function finestra(tit, corpo, tasti, fare) { return new Promise(ok => { const prima = document.activeElement, v = document.createElement('div'); v.className = 'hs-velo'; v.innerHTML = `<div class="hs-fin" role="dialog" aria-modal="true" aria-label="${esc(tit)}"><h2>${esc(tit)}</h2>${corpo}<div class="hs-bar">${tasti.map(t => `<button type="button" class="hs-b ${t[2] || ''}" data-r="${esc(t[0])}">${esc(t[1])}</button>`).join('')}</div></div>`;
    const fine = r => { v.remove(); if (prima && prima.isConnected) prima.focus({ preventScroll: true }); ok(r); }; v.addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) fine(b.dataset.r); else if (e.target === v) fine(''); else if (fare) fare(e, fine, v); }); v.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') fine(''); });
    document.body.appendChild(v); const b = v.querySelector('.hs-b.p') || v.querySelector('[data-r]'); if (b) b.focus({ preventScroll: true }); }); }
  async function cloud() {
    const ha = S.cart || S.copia, r = await finestra('Tieni una seconda copia', '<p>Un dispositivo si può rompere o perdere, e <b>se i dati sono solo lì nessuno li può recuperare</b>. Tieni «Home Suite» anche nel tuo cloud personale: iCloud Drive, Google Drive o simili.</p><p class="hs-p">Sono dati di persone, spesso minorenni: usa un account solo tuo, mai una cartella condivisa.</p>',
      [...(ha ? [['gia', 'È già nel cloud', 'p']] : []), PICK ? ['sposta', S.cart ? 'Scegli un posto nel cloud' : 'Scegli il cloud', ha ? '' : 'p'] : ['copia', 'Salva nel cloud adesso', ha ? '' : 'p'], ['', 'Ci penso dopo']]);
    if (r === 'gia') await mettiInfo({ k: 'cloud', v: 'si' }); else if (r === 'sposta') { await mettiInfo({ k: 'cloud', v: 'si' }); const p = S.cart && S.cart.nome; if (!await scegli() || (S.cart && S.cart.nome === p)) { if (!S.cart) await togliInfo('cloud'); } else await mettiInfo({ k: 'cloud', v: 'si' }); } else if (r === 'copia') { await mettiInfo({ k: 'cloud', v: 'si' }); if (!await salvaTutto()) await togliInfo('cloud'); } else return;
    await rileggi(); disegna();
  }
  // [attenzione, testo, azione, etichetta]
  function situazione() {
    const c = S.cart, n = c ? `«${esc(c.nome + (C && S.file.some(r => r.app === C.nome) ? ' › ' + C.nome : ''))}»` : '', s = c ? S.stato : '', mia = C && S.altro === C.nome;
    if (C && S.entrate.includes(C.nome)) return [1, '<b>C’è un archivio da recuperare</b> dalla copia che hai aperto.', 'unisci', 'Recupera'];
    if (s === 'permesso') return [1, '<b>La cartella Home Suite è in pausa.</b> Il browser chiede di nuovo il permesso: se compare, scegli «Consenti a ogni visita».', 'riattiva', 'Riattiva'];
    if (s === 'altro') return mia ? [1, C.vuoto() ? '<b>Nella cartella c’è già un tuo archivio.</b>' : '<b>La cartella è stata aggiornata da un altro dispositivo.</b> Unisci i dati per continuare.', 'unisci', C.vuoto() ? 'Recupera' : 'Unisci'] : [1, `<b>${esc(S.altro)} è stato aggiornato da un altro dispositivo.</b> Apri l’app per unire i dati.`, '', ''];
    if (s === 'manca') return [1, '<b>Non trovo più la cartella Home Suite.</b> Forse è stata spostata o cancellata.', 'scegli', 'Scegli dove'];
    if (s === 'errore') return [1, '<b>Non riesco a scrivere nella cartella Home Suite.</b> I dati restano nel browser.', 'riattiva', 'Riprova'];
    if (s === 'tabella') return [1, '<b>Archivio salvato, tabella no.</b> Se è aperta in Excel, chiudila.', 'riattiva', 'Riprova'];
    if (c) return [0, `Salvato in ${n}${S.ultimo ? ' · ' + quandoIt(S.ultimo) : ''}`, '', ''];
    if (PICK) return [1, (C && C.novita && C.novita()) || '<b>I tuoi dati sono solo in questo browser.</b> Scegli dove salvarli: la cartella «Home Suite» la creo io.', 'scegli', 'Scegli dove'];
    if (!S.copia) return [1, '<b>I tuoi dati sono solo in questo browser.</b> Salva anche la cartella «Home Suite».', 'copia', 'Salva Home Suite'];
    return S.daCopiare ? [1, `<b>${S.daCopiare === 1 ? 'C’è una modifica' : 'Ci sono ' + S.daCopiare + ' file'} da copiare</b> · ultima copia ${quandoIt(S.copia)}`, 'copia', 'Aggiorna copia'] : [0, `Copia aggiornata · ${quandoIt(S.copia)}${TOCCO ? '' : ', nei Download'}`, '', ''];
  }
  const lavori = () => S.file.filter(r => C && r.app === C.nome && r.id);
  function riga() {
    if (!S.pronto || (C && C.mostra && !C.mostra(S))) return ''; const r = situazione(); if (breve && r[0] && r[2]) { r[1] = r[2] === 'copia' && S.copia ? '<b>Copia da aggiornare</b>' : !S.cart ? '<b>Dati solo in questo browser</b>' : (/<b>.*?<\/b>/.exec(r[1]) || [r[1]])[0]; if (r[2] === 'copia') r[3] = 'Salva'; } const L = (a, t) => `<button type="button" class="hs-l" data-hs="${a}">${t}</button>`;
    return `<div class="hs${r[0] ? ' att' : ''}"><span class="hs-t">${r[1]}</span>${r[2] ? `<button type="button" class="hs-b p" data-hs="${r[2]}">${r[3]}</button>` : ''}${tipo === 'schede' ? L('elenco', C.elenco + (lavori().length ? ' (' + lavori().length + ')' : '')) + (C.nuova ? L('nuova', '＋ ' + C.nuovaEt) : '') : ''}${L('pannello', 'Home Suite')}</div>`;
  }
  const CHI = new Set(); function disegna() { document.querySelectorAll('[data-home-suite]').forEach(x => { const h = riga(); if (x._h !== h || !x.firstChild) { x._h = h; x.innerHTML = h; } }); CHI.forEach(f => { try { f(S); } catch (e) {} }); }
  const dataIt = d => d ? new Date(d + 'T12:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  async function elenco() {
    await deposita(true); if (S.cart) try { await leggiCartella(C.nome); } catch (e) { console.warn(e); } disegna();
    const righe = () => lavori().sort((a, b) => (b.data || '').localeCompare(a.data || '') || b.mod - a.mod).map(r => `<div class="hs-r${r.id === attuale() ? ' on' : ''}"><button type="button" class="hs-apri" data-p="${esc(r.p)}"><b>${esc((r.tit || C.uno.charAt(0).toUpperCase() + C.uno.slice(1)) + ((/ \(\d+\)(?=\.json$)/i.exec(r.nome) || [''])[0]))}</b><small>${dataIt(r.data)}${r.id === attuale() ? ' · aperta adesso' : ''}</small></button><button type="button" class="hs-x hs-i" data-inv="${esc(r.p)}" aria-label="Invia ${esc(r.tit || C.uno)}">Invia</button><button type="button" class="hs-x" data-via="${esc(r.p)}" aria-label="Elimina ${esc(r.tit || C.uno)}">Elimina</button></div>`).join('') || `<p class="hs-p">Ancora niente: ${esc(C.uno)} compare qui appena scrivi qualcosa.</p>`;
    let scelto = ''; const x = await finestra(C.elenco, `<div class="hs-el">${righe()}</div>`, [['', 'Chiudi']], async (e, fine, v) => {
      const a = e.target.closest('[data-p]'), d = e.target.closest('[data-via]'), i = e.target.closest('[data-inv]'); if (i) return invia(i.dataset.inv); if (a) { scelto = a.dataset.p; fine('apri'); }
      if (d) { const r = S.file.find(y => y.p === d.dataset.via); if (!r || !confirm(`Eliminare «${r.nome.replace(/\.json$/, '')}»${S.cart ? ', anche dalla cartella' : ''}? Non si può annullare.`)) return; await cancella(r.p); v.querySelector('.hs-el').innerHTML = righe(); } });
    if (x !== 'apri') return; const r = await uno(scelto); if (!r) return; if (r.id === attuale()) return; let o; try { o = JSON.parse(r.dati); } catch (e) { return alert('Questo file è rovinato e non si può aprire.'); }
    await stacca(); segnaId(r.id); try { await C.apri(o); } catch (e) { console.warn(e); return alert('Non riesco ad aprire questo file.'); } if (C.ricarica) { tipo = ''; return location.reload(); } const f = foto(); if (f) { ultimaS = f.s; titV = f.t; titT = 0; } disegna(); avviso('Aperta: ' + (r.tit || C.uno));
  }
  async function pannello() {
    await deposita(true); await rileggi(); let dbs = []; try { dbs = (await indexedDB.databases()).map(x => x.name); } catch (e) {}
    const app = Object.keys(APP), con = app.filter(a => S.file.some(r => r.app === a)), prima = app.filter(a => !con.includes(a) && !S.viste.includes(a) && (APP[a][1].startsWith('db:') ? dbs.includes(APP[a][1].slice(3)) : !!localStorage.getItem(APP[a][1]))), s = situazione();
    const rec = new Set(S.entrate); if (S.cart) try { if (await permesso(S.cart.dir)) for (const a of ARCHIVI) if (!con.includes(a)) try { if (await prendi(await S.cart.dir.getDirectoryHandle(a), a + ' - archivio.json')) rec.add(a); } catch (e) {} } catch (e) {}
    const q = a => { const d = docDi(a).length, n = S.file.filter(r => r.app === a && !r.doc).length; return [n ? ARCHIVI.includes(a) ? 'archivio' : n + (n === 1 ? ' lavoro' : ' lavori') : '', d ? d + (d === 1 ? ' documento' : ' documenti') : ''].filter(Boolean).join(' · ') || 'vuota'; };
    const r = await finestra(RADICE, `<p>${s[1]}</p><div class="hs-el">${app.map(a => `<div class="hs-r"><span class="hs-apri"><b>${esc(a)}</b><small>${q(a)}</small></span>${docDi(a).length ? `<button type="button" class="hs-x hs-i" data-doc="${esc(a)}" aria-label="Documenti di ${esc(a)}">Documenti</button>` : ''}</div>`).join('')}</div>${rec.size ? `<p><b>Da recuperare:</b> ${esc([...rec].join(', '))}. Apri l’app e tocca «Recupera» o «Unisci».</p>` : ''}${prima.length ? `<p><b>Da aprire una volta:</b> ${esc(prima.join(', '))}. I dati che avevi già entrano in Home Suite la prima volta che apri l’app.</p>` : ''}<p class="hs-p">${S.cloud ? 'Hai segnato che Home Suite è nel tuo cloud.' : 'Seconda copia nel cloud: manca.'}</p>`,
      [PICK ? ['scegli', S.cart ? 'Cambia posto' : 'Scegli dove', S.cart ? '' : 'p'] : ['copia', S.copia ? 'Aggiorna copia' : 'Salva Home Suite', 'p'], ...(PICK ? [['copia', 'Copia in un file']] : []), ['recupera', 'Recupera da una copia'], ['cloud', 'Seconda copia'], ['', 'Chiudi']], (e, fine) => { const d = e.target.closest('[data-doc]'); if (d) fine('doc:' + d.dataset.doc); });
    if (r.startsWith('doc:')) return documenti(r.slice(4)); if (r) return AZ[r]();
  }
  const AZ = { scegli: () => scegli(), copia: salvaTutto, recupera: () => recupera(), cloud, unisci, elenco, pannello, async riattiva() { if (await sincronizza(true)) avviso('Cartella aggiornata'); }, async nuova() { if (!foto()) return avviso('Questa è già vuota: comincia pure'); await stacca(); await C.nuova(); const f = foto(); ultimaS = f ? f.s : ''; disegna(); avviso('Pronta: quella di prima è in «' + C.elenco + '»'); } };
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-hs]'); if (b && AZ[b.dataset.hs]) { e.preventDefault(); AZ[b.dataset.hs](); } });
  // mette al sicuro il lavoro aperto e fa cominciare il prossimo come lavoro nuovo: va chiamata PRIMA di svuotare
  function stacca() { const f = foto(); gen++; segnaId(''); ultimaS = ''; return f ? inFila(() => depositaScheda(f, true, true)) : Promise.resolve(); }
  function stile() {
    let a = '#8B0000'; try { const v = JSON.parse(localStorage.getItem('clubAccentColor') || 'null'), c = typeof v === 'string' ? v : v && (v.accent || v.color); if (/^#[0-9a-f]{3,8}$/i.test(c)) a = c; } catch (e) {}
    const s = document.createElement('style'); s.textContent = `[data-home-suite]{--hs:var(--accent,${a});display:block}
.hs{display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px;border:1px solid #e2ded6;background:#fff;color:#1b1b1b;border-radius:14px;padding:6px 14px;min-height:48px;margin:0 0 14px;font:400 14px/1.35 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;text-align:left}
.hs.att{background:#fff7e3;border-color:#ecd9a0}.hs-t{flex:1 1 240px}.hs-t::before{content:"";display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:8px;background:#1f7a4d}.hs.att .hs-t::before{background:#b86a00}
.hs-l{border:0;background:none;color:var(--hs);font:600 14px/1.2 inherit;font-family:inherit;min-height:40px;padding:0 2px;cursor:pointer}
.hs-b{font:600 15px/1.2 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;min-height:44px;padding:8px 16px;border-radius:10px;border:1px solid #cfcac0;background:#fff;color:#1b1b1b;cursor:pointer}.hs-b.p{background:var(--hs,${a});border-color:var(--hs,${a});color:#fff}.hs .hs-b{min-height:38px;font-size:14px;padding:6px 14px}
.hs-velo{--hs:var(--accent,${a});position:fixed;inset:0;z-index:2147483100;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:16px}
.hs-fin{background:#fff;color:#1b1b1b;border-radius:16px;padding:20px;width:100%;max-width:520px;max-height:88vh;overflow:auto;text-align:left;font:400 16px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}.hs-fin h2{margin:0 0 10px;font-size:20px;color:#1b1b1b;text-align:left;text-transform:none;letter-spacing:0}.hs-fin p{margin:0 0 12px;color:inherit}.hs-fin .hs-p{color:#666;font-size:14px}
.hs-bar{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}.hs-el{border-top:1px solid #e8e4dc;margin:0 0 12px}.hs-r{display:flex;align-items:center;gap:8px;border-bottom:1px solid #e8e4dc}.hs-r.on{background:#f6f3ed}
.hs-apri{flex:1;min-width:0;text-align:left;background:none;border:0;padding:9px 6px;font:inherit;color:inherit}button.hs-apri{cursor:pointer}.hs-apri b,.hs-apri small{display:block;overflow-wrap:anywhere}.hs-apri small{color:#666;font-size:13px}.hs-x{border:0;background:none;color:#b3261e;font:500 14px/1 inherit;font-family:inherit;min-height:44px;padding:0 8px;cursor:pointer}
.hs-x.hs-i{color:var(--hs)}
.hs-avv{position:fixed;left:50%;bottom:74px;transform:translateX(-50%);z-index:2147483200;background:#1f1f1f;color:#fff;padding:11px 18px;border-radius:12px;font:600 15px/1.3 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;max-width:86vw;text-align:center}.hs-avv[hidden]{display:none}
.hs button:focus-visible,.hs-fin button:focus-visible{outline:3px solid var(--hs,${a});outline-offset:2px}@media print{[data-home-suite],.hs-velo,.hs-avv{display:none!important}}`; document.head.appendChild(s);
  }
  stile();

  // ---------- avvio ----------
  async function avvia() {
    try { await rileggi(); if (C && !S.viste.includes(C.nome)) await mettiInfo({ k: 'vista:' + C.nome });
      // foto grandi: la memoria breve del browser può averle perse, il deposito no
      if (C && C.daDeposito && attuale()) { const r = S.file.find(x => x.app === C.nome && x.id === attuale()), y = r && await uno(r.p), f = foto(); if (y && (!f || await impronta(f.s) !== y.base)) try { await C.apri(JSON.parse(y.dati)); } catch (e) { console.warn(e); gen++; segnaId(''); } }
      disegna(); await deposita(true); await sincronizza(); if (S.copia || S.file.length) try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {} } catch (e) { console.warn('Home Suite', e); }
    ['input', 'change', 'pointerup', 'keyup'].forEach(t => document.addEventListener(t, () => { if (!tp) programma(); }, true)); setInterval(() => { if (!document.hidden) deposita(); }, 20000);
    document.addEventListener('visibilitychange', () => { if (document.hidden) deposita(true); else rileggi().then(() => { disegna(); if (S.cart) sincronizza(); }).catch(() => {}); }); window.addEventListener('pagehide', () => deposita(true));
  }
  window.HomeSuite = {
    archivio(c) { C = c; tipo = 'archivio'; return avvia(); }, schede(c) { C = c; tipo = 'schede'; return avvia(); }, home() { breve = true; return avvia(); }, ferma() { tipo = ''; },
    cambiato() { programma(800); }, stacca, pronta, salvaFile, salvaLavoro, consegna, creaPdf, scegli: () => scegli(), salvaTutto, recupera, cloud, unisci, pannello, riga, stato: () => S, ascolta: f => CHI.add(f), puoScegliere: PICK, tocco: TOCCO, sincronizza, deposita,
    // toglie i dati di un'app dal browser; i file già nella cartella restano
    async elimina(app) { await inFila(async () => { const l = (await tutti()).filter(r => r.app === app); await usa(1, (f, i) => { l.forEach(r => f.delete(r.p)); i.delete('entrata:' + app); }); await rileggi(); disegna(); }); },
    creaZip, leggiZip
  };
})();
