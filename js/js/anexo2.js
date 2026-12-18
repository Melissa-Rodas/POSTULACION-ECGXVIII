/* Generador del Anexo 2 (Participantes). Reproduce las hojas, columnas, listas y el resumen automático del modelo oficial.
   Funciona en el navegador (ExcelJS global) y en Node. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('exceljs'), require('./plantillas'), require('./datos'));
  else root.Anexo2 = factory(root.ExcelJS, root.PLANT, root.DATOS);
})(this, function (ExcelJS, PLANT, DATOS) {
  'use strict';
  const GRIS = 'FFD9D9D9';
  const borde = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
  const CARGOS = ['Docente', 'Técnico de laboratorio', 'Técnico docente'];
  const DEDICACION = ['Tiempo completo', 'Medio tiempo'];
  const PARTICIPACION = ['Ayudante de investigación e innovación', 'Investigación formativa', 'Titulación'];
  const SINO = ['Sí', 'No'];
  const TIPO_EQ = ['Director', 'Colaborador'];

  function colLetra(n) { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }

  function hojaTabla(wb, nombre, filas, opts) {
    const meta = PLANT.a2[nombre];
    const ws = wb.addWorksheet(nombre, { views: [{ state: 'frozen', ySplit: 2 }] });
    const n = meta.headers.length;
    ws.mergeCells(1, 1, 1, Math.max(n, 6));
    const t = ws.getCell(1, 1);
    t.value = meta.A1; t.font = { name: 'Calibri', bold: true, size: 11 };
    t.alignment = { wrapText: true, vertical: 'middle' };
    ws.getRow(1).height = 48;
    meta.headers.forEach((h, i) => {
      const c = ws.getCell(2, i + 1);
      c.value = h; c.font = { name: 'Calibri', bold: true, size: 10 };
      c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: GRIS } };
      c.alignment = { wrapText: true, horizontal: 'center', vertical: 'middle' }; c.border = borde;
    });
    ws.getRow(2).height = 56;
    for (let i = 0; i < n; i++) ws.getColumn(i + 1).width = (opts && opts.anchos && opts.anchos[i]) || 18;
    ws.getColumn(1).width = 14;
    filas.forEach((f, r) => {
      f.forEach((v, i) => {
        const c = ws.getCell(3 + r, i + 1);
        if (v !== undefined && v !== null && v !== '') c.value = v;
        c.border = borde; c.alignment = { wrapText: true, vertical: 'middle' };
        c.font = { name: 'Calibri', size: 10 };
        if (v instanceof Date) c.numFmt = 'dd/mm/yyyy';
        if (opts && opts.moneda && opts.moneda.includes(i)) c.numFmt = '#,##0.00';
      });
    });
    return ws;
  }

  function lista(ws, rango, formula, msg) {
    const [a, b] = rango.split(':');
    const ini = parseInt(a.replace(/\D/g, ''), 10), fin = parseInt(b.replace(/\D/g, ''), 10);
    const col = a.replace(/\d/g, '');
    for (let r = ini; r <= fin; r++) {
      ws.getCell(col + r).dataValidation = { type: 'list', allowBlank: true, formulae: [formula], showErrorMessage: true, errorTitle: 'Valor no válido', error: msg || 'Elija un valor de la lista.' };
    }
  }

  const v = (x) => (x === undefined || x === null ? '' : x);
  const sn = (b) => (b ? 'Sí' : 'No');

  async function construir(d) {
    const wb = new ExcelJS.Workbook();
    wb.creator = 'Dirección de Investigación y Desarrollo'; wb.created = new Date();
    const titulo = d.titulo || '';

    // INT 2-A: equipo UC
    const eq = (d.equipoUC || []).map((p) => [
      '', titulo, p.cedula, p.apellidos, p.nombres, p.correo, p.telefono, p.tipo, p.sede, p.unidad, p.cargo, p.dedicacion, p.grupo,
      sn(p.niveles && p.niveles.tt), sn(p.niveles && p.niveles.grado), sn(p.niveles && p.niveles.posgrado),
      sn(p.modalidades && p.modalidades.presencial), sn(p.modalidades && p.modalidades.semipresencial), sn(p.modalidades && p.modalidades.hibrida),
      sn(p.modalidades && p.modalidades.dual), sn(p.modalidades && p.modalidades.linea)]);
    const wsA = hojaTabla(wb, 'INT 2-A', eq, { anchos: [14, 34, 14, 20, 20, 28, 14, 16, 16, 30, 20, 16, 34, 12, 12, 12, 12, 12, 12, 12, 12] });
    // INT 2-B
    hojaTabla(wb, 'INT 2-B', (d.partUC || []).map((p) => ['', p.cedula, p.apellidos, p.nombres, p.proyecto, p.institucion, p.monto === '' ? '' : Number(p.monto), p.inicio, p.fin, p.tipo]),
      { anchos: [14, 14, 20, 20, 40, 30, 16, 14, 14, 18], moneda: [6] });
    // EXT
    hojaTabla(wb, 'EXT 2-A', (d.externos || []).map((p) => ['', titulo, p.cedula, p.apellidos, p.nombres, p.tipo, p.institucion, p.pais]), { anchos: [14, 34, 14, 20, 20, 22, 34, 18] });
    hojaTabla(wb, 'EXT 2-B', (d.pubExt || []).map((p) => ['', p.cedula, p.apellidos, p.nombres, p.titulo, p.revista, p.issn, p.volumen, p.anio, p.doi, p.cuartil]), { anchos: [14, 14, 18, 18, 44, 28, 12, 10, 8, 26, 10] });
    hojaTabla(wb, 'EXT 2-C', (d.libros || []).map((p) => ['', p.cedula, p.apellidos, p.nombres, p.titulo, p.editorial, p.isbn, p.numero, p.anio, p.pares]), { anchos: [14, 14, 18, 18, 44, 24, 18, 10, 8, 14] });
    hojaTabla(wb, 'EXT 2-D', (d.proyExt || []).map((p) => ['', p.cedula, p.apellidos, p.nombres, p.proyecto, p.institucion, p.monto === '' ? '' : Number(p.monto), p.inicio, p.fin]), { anchos: [14, 14, 18, 18, 44, 28, 16, 14, 14], moneda: [6] });
    // EST 2-A
    const wsE = hojaTabla(wb, 'EST 2-A', (d.estudiantes || []).map((p) => ['', titulo, p.cedula, p.apellidos, p.nombres, p.correo, p.telefono, p.sede, p.unidad, p.carrera, p.nivel, p.participacion]),
      { anchos: [14, 34, 14, 20, 20, 28, 14, 16, 28, 30, 14, 34] });

    // Hoja1 (listas, oculta), en las mismas posiciones del modelo
    const h1 = wb.addWorksheet('Hoja1', { state: 'hidden' });
    h1.getCell('A1').value = 'tipo de participante'; CARGOS.forEach((x, i) => (h1.getCell(2 + i, 1).value = x));
    DEDICACION.forEach((x, i) => (h1.getCell(2 + i, 2).value = x));
    PARTICIPACION.forEach((x, i) => (h1.getCell(2 + i, 3).value = x));
    DATOS.grupos.forEach((g, i) => { h1.getCell(1 + i, 7).value = g; });
    h1.getCell('I1').value = 'Sí/No'; SINO.forEach((x, i) => (h1.getCell(2 + i, 9).value = x));
    h1.getCell('J1').value = 'Tipo en el equipo'; TIPO_EQ.forEach((x, i) => (h1.getCell(2 + i, 10).value = x));
    const nG = DATOS.grupos.length;
    h1.getColumn(1).width = 30; h1.getColumn(7).width = 60;

    // Listas desplegables, igual que el modelo (filas 3 a 200)
    lista(wsA, 'K3:K200', 'Hoja1!$A$2:$A$4');
    lista(wsA, 'L3:L200', 'Hoja1!$B$2:$B$3');
    lista(wsA, 'H3:H200', 'Hoja1!$J$2:$J$3');
    lista(wsA, 'M3:M200', 'Hoja1!$G$1:$G$' + nG);
    for (let c = 14; c <= 21; c++) lista(wsA, colLetra(c) + '3:' + colLetra(c) + '200', 'Hoja1!$I$2:$I$3', 'Responda Sí o No.');
    lista(wsE, 'L3:L200', 'Hoja1!$C$2:$C$4');

    // RESUMEN (fórmulas del modelo, tal cual)
    const rs = wb.addWorksheet('RESUMEN');
    rs.getColumn(1).width = 92; rs.getColumn(2).width = 14; rs.getColumn(3).width = 14;
    const R = PLANT.resumen;
    Object.keys(R).forEach((k) => {
      const c = rs.getCell(k); const val = R[k];
      c.value = typeof val === 'string' && val.startsWith('=') ? { formula: val.slice(1) } : val;
      c.font = { name: 'Calibri', size: 11 }; c.alignment = { wrapText: true, vertical: 'middle' };
      if (/^A(1|3|6|12)$/.test(k)) { c.font = { name: 'Calibri', size: 11, bold: true }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: GRIS } }; }
    });
    rs.getCell('A1').font = { name: 'Calibri', size: 12, bold: true };
    rs.getRow(17).height = 48;
    rs.mergeCells('A17:C17');
    wb.calcProperties.fullCalcOnLoad = true;
    return wb.xlsx.writeBuffer();
  }
  return { construir, CARGOS, DEDICACION, PARTICIPACION };
});
