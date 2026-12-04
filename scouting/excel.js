/* Crea file Excel (.xlsx) senza librerie e senza internet.
   creaXlsx([{ nome, col: [[titolo, larghezza, tipo]], righe: [[...]] }], colore) → byte del file
   tipo: '' testo · 'n' numero · 'd' data (aaaa-mm-gg) · 'w' testo lungo che va a capo */
window.creaXlsx = function (fogli, colore) {
  'use strict';
  var x = function (s) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '').replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '$1').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var T = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', M = 'http://schemas.openxmlformats.org/', S = M + 'spreadsheetml/2006/main', R = M + 'officeDocument/2006/relationships', P = M + 'package/2006/';
  var lett = function (i) { var s = ''; i++; while (i) { s = String.fromCharCode(65 + (i - 1) % 26) + s; i = Math.floor((i - 1) / 26); } return s; };
  var cella = function (v, rif, tipo) {
    if (v == null || v === '') return '';
    if (tipo === 'n' && isFinite(v)) return '<c r="' + rif + '" s="4"><v>' + (+v) + '</v></c>';
    if (tipo === 'd' && /^\d{4}-\d{2}-\d{2}$/.test(v)) { var p = v.split('-'); return '<c r="' + rif + '" s="2"><v>' + (Date.UTC(+p[0], p[1] - 1, +p[2]) / 864e5 + 25569) + '</v></c>'; }
    return '<c r="' + rif + '" s="' + (tipo === 'w' ? 3 : 0) + '" t="inlineStr"><is><t xml:space="preserve">' + x(v) + '</t></is></c>';
  };
  var foglio = function (f) {
    var fine = lett(f.col.length - 1), h = T + '<worksheet xmlns="' + S + '"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>';
    f.col.forEach(function (c, i) { h += '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + c[1] + '" customWidth="1"/>'; });
    h += '</cols><sheetData><row r="1">' + f.col.map(function (c, i) { return '<c r="' + lett(i) + '1" s="1" t="inlineStr"><is><t>' + x(c[0]) + '</t></is></c>'; }).join('') + '</row>';
    f.righe.forEach(function (r, k) { h += '<row r="' + (k + 2) + '">' + f.col.map(function (c, i) { return cella(r[i], lett(i) + (k + 2), c[2]); }).join('') + '</row>'; });
    return h + '</sheetData>' + (f.righe.length ? '<autoFilter ref="A1:' + fine + (f.righe.length + 1) + '"/>' : '') + '</worksheet>';
  };
  var bordo = '<border><left/><right/><top/><bottom/><diagonal/></border>', al = '<alignment vertical="top"/>', rgb = 'FF' + (/^#[0-9a-f]{6}$/i.test(colore || '') ? colore.slice(1).toUpperCase() : '8B0000');
  var stili = T + '<styleSheet xmlns="' + S + '"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd/mm/yyyy"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="' + rgb + '"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1">' + bordo + '</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5">'
    + '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1">' + al + '</xf><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center"/></xf>'
    + '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="left" vertical="top"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  var file = [['[Content_Types].xml', T + '<Types xmlns="' + P + 'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + fogli.map(function (_, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>'],
    ['_rels/.rels', T + '<Relationships xmlns="' + P + 'relationships"><Relationship Id="rId1" Type="' + R + '/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', T + '<workbook xmlns="' + S + '" xmlns:r="' + R + '"><sheets>' + fogli.map(function (f, i) { return '<sheet name="' + x(f.nome.replace(/[\\\/?*\[\]:]/g, ' ').slice(0, 31)) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>'],
    ['xl/_rels/workbook.xml.rels', T + '<Relationships xmlns="' + P + 'relationships">' + fogli.map(function (_, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="' + R + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') + '<Relationship Id="rId' + (fogli.length + 1) + '" Type="' + R + '/styles" Target="styles.xml"/></Relationships>'],
    ['xl/styles.xml', stili]].concat(fogli.map(function (f, i) { return ['xl/worksheets/sheet' + (i + 1) + '.xml', foglio(f)]; }));
  return HomeSuite.creaZip(file);
};
