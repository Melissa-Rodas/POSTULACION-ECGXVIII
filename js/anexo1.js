/* Generador del Anexo 1 (Planificación de actividades y presupuestación): hojas 1-A, 1-B, 1-C y 1-D del modelo oficial.
   Las filas se amplían según lo que ingresa el postulante; los subtotales, el presupuesto condensado y las verificaciones son fórmulas. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('exceljs'), require('./plantillas'), require('./logo'));
  else root.Anexo1 = factory(root.ExcelJS, root.PLANT, root.LOGO_B64);
})(this, function (ExcelJS, PLANT, LOGO) {
  'use strict';
  const T = PLANT.a1;
  const GRIS = 'FFD9D9D9', GRIS2 = 'FFBFBFBF', ROJO = 'FFC00000', OSCURO = 'FF7F7F7F', CELESTE = 'FFDDEBF7';
  const borde = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
  const USD = '"$"#,##0.00';
  const rel = (c) => ({ type: 'pattern', pattern: 'solid', fgColor: { argb: c } });
  const MESES = [3, 6, 9, 12];

  function celda(ws, ref, valor, o) {
    o = o || {};
    const c = ws.getCell(ref);
    if (valor !== undefined && valor !== null && valor !== '') c.value = valor;
    c.font = { name: o.fuente || 'Calibri', size: o.tam || 10, bold: !!o.negrita, color: o.color ? { argb: o.color } : undefined };
    c.alignment = { wrapText: true, vertical: 'middle', horizontal: o.h || 'center' };
    if (o.fondo) c.fill = rel(o.fondo);
    if (o.borde !== false) c.border = borde;
    if (o.fmt) c.numFmt = o.fmt;
    return c;
  }
  function unir(ws, r1, c1, r2, c2, valor, o) {
    if (r1 !== r2 || c1 !== c2) ws.mergeCells(r1, c1, r2, c2);
    for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) ws.getCell(r, c).border = borde;
    return celda(ws, ws.getCell(r1, c1).address, valor, o);
  }
  function alto(texto, anchoCar) { const l = Math.max(1, Math.ceil(String(texto || '').length / anchoCar)); return Math.max(15, 13.5 * l + 3); }
  function encabezado(wb, ws, ultimaCol, anexo, subtitulo) {
    // Fila 1 con logo y nombre de la dirección; fila 3 en rojo con el nombre del anexo
    ws.mergeCells(1, 1, 1, ultimaCol);
    celda(ws, 'A1', 'Dirección de Investigación y Desarrollo', { tam: 12, borde: true });
    ws.getRow(1).height = 62;
    if (LOGO) {
      const id = wb.addImage({ base64: LOGO, extension: 'png' });
      ws.addImage(id, { tl: { col: 0.05, row: 0.08 }, ext: { width: 190, height: 78 } });
    }
  }

  function hoja1A(wb, d) {
    const ws = wb.addWorksheet('ANEXO 1-A', { pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
    const anchos = [5, 40, 7, 7, 7, 7, 7, 7, 7, 7, 12, 12, 12, 12, 22, 22];
    anchos.forEach((w, i) => (ws.getColumn(i + 1).width = w));
    encabezado(wb, ws, 16, 'ANEXO 1-A');
    unir(ws, 2, 1, 2, 2, T['ANEXO 1-A!A2'], { negrita: true, tam: 12 });
    unir(ws, 2, 3, 2, 16, d.titulo || '', { negrita: true, tam: 11 });
    ws.getRow(2).height = Math.max(40, alto(d.titulo, 110));
    unir(ws, 3, 1, 3, 16, 'ANEXO 1-A', { negrita: true, fondo: ROJO, color: 'FFFFFFFF', tam: 11 });
    // Encabezados (filas 5 a 7)
    unir(ws, 5, 1, 7, 1, 'No.', { negrita: true, fondo: GRIS });
    unir(ws, 5, 2, 7, 2, 'ACTIVIDADES', { negrita: true, fondo: GRIS });
    unir(ws, 5, 3, 6, 6, T['ANEXO 1-A!C5'], { negrita: true, fondo: GRIS });
    unir(ws, 5, 7, 6, 10, T['ANEXO 1-A!G5'], { negrita: true, fondo: GRIS });
    unir(ws, 7, 3, 7, 4, 'FECHA INICIO', { negrita: true, fondo: GRIS });
    unir(ws, 7, 5, 7, 6, 'FECHA FIN', { negrita: true, fondo: GRIS });
    unir(ws, 7, 7, 7, 8, 'FECHA INICIO', { negrita: true, fondo: GRIS });
    unir(ws, 7, 9, 7, 10, 'FECHA FIN', { negrita: true, fondo: GRIS });
    unir(ws, 5, 11, 7, 14, T['ANEXO 1-A!K5'], { negrita: true, fondo: GRIS });
    unir(ws, 5, 15, 7, 16, T['ANEXO 1-A!O5'], { negrita: true, fondo: GRIS });
    ws.getRow(5).height = 30; ws.getRow(6).height = 30; ws.getRow(7).height = 28;
    let fila = 8, n = 1;
    const acts = [];
    (d.objetivos || []).forEach((o, i) => {
      unir(ws, fila, 1, fila, 16, 'Objetivo específico ' + (i + 1) + ': ' + (o.nombre || ''), { h: 'left', fondo: GRIS2 });
      ws.getRow(fila).height = alto(o.nombre, 150);
      fila++;
      const primera = fila;
      (o.actividades || []).forEach((a, j) => {
        celda(ws, 'A' + fila, n);
        celda(ws, 'B' + fila, 'Actividad ' + (i + 1) + '.' + (j + 1) + ' ' + (a.nombre || ''), { h: 'left' });
        unir(ws, fila, 3, fila, 4, a.ini1 || '', { fmt: 'dd/mm/yyyy' });
        unir(ws, fila, 5, fila, 6, a.fin1 || '', { fmt: 'dd/mm/yyyy' });
        unir(ws, fila, 11, fila, 14, a.responsables || '', { h: 'left' });
        unir(ws, fila, 15, fila, 16, a.entregable || '', { h: 'left' });
        ws.getRow(fila).height = Math.max(alto(a.nombre, 44), alto(a.responsables, 50), alto(a.entregable, 44));
        acts.push('Actividad ' + (i + 1) + '.' + (j + 1) + ' ' + (a.nombre || ''));
        n++; fila++;
      });
      // Año 2 (redacción y gestión editorial): bloque sombreado por objetivo, como en el modelo
      const ultima = fila - 1;
      if (ultima >= primera) unir(ws, primera, 7, ultima, 10, '', { fondo: OSCURO });
    });
    fila++;
    ws.mergeCells(fila, 2, fila + 1, 16);
    celda(ws, 'A' + fila, '*', { borde: false });
    celda(ws, 'B' + fila, T['ANEXO 1-A!B18'], { borde: false, h: 'left' });
    return acts;
  }

  const RUBROS = [
    { k: 'externos', num: 1, titulo: 'A5', desc: null, cols: [['ACTIVIDAD (declarada en el Anexo 1-A)', 'actividad', 2, 2], ['DESCRIPCIÓN', 'descripcion', 3, 5], ['VALOR (USD)', 'valor', 6, 6]], precio: 'valor' },
    { k: 'talento', num: 2, titulo: 'A14', desc: 'A15', cols: [['ACTIVIDAD', 'actividad', 2, 2], ['DESCRIPCIÓN', 'descripcion', 3, 4], ['TIPO', 'tipo', 5, 5], ['PRECIO (USD)', 'precio', 6, 6]], precio: 'precio' },
    { k: 'pasajes', num: 3, titulo: 'A23', desc: 'A24', cols: [['ACTIVIDAD', 'actividad', 2, 2], ['NOMBRE DE LAS PERSONAS', 'personas', 3, 3], ['DURACIÓN(DÍAS)', 'dias', 4, 4], ['LUGAR', 'lugar', 5, 5], ['COSTO (USD)', 'costo', 6, 6]], precio: 'costo' },
    { k: 'capacitaciones', num: 4, titulo: 'A32', desc: 'A33', cols: [['CAPACITACIÓN', 'capacitacion', 2, 2], ['NOMBRE COMPLETO DEL ASISTENTE', 'asistente', 3, 3], ['DURACIÓN', 'duracion', 4, 4], ['LUGAR', 'lugar', 5, 5], ['COSTO (USD)', 'costo', 6, 6]], precio: 'costo' },
    { k: 'equipos', num: 5, titulo: 'A41', desc: 'A42', cols: [['EQUIPOS', 'equipo', 2, 2], ['DESCRIPCIÓN', 'descripcion', 3, 4], ['CANTIDAD', 'cantidad', 5, 5], ['PRECIO (USD)', 'precio', 6, 6]], precio: 'precio' },
    { k: 'bibliografia', num: 6, titulo: 'A50', desc: 'A51', cols: [['LIBROS / REVISTAS / BASES DE DATOS-SOFTWARE', 'item', 2, 2], ['DESCRIPCIÓN', 'descripcion', 3, 4], ['CANTIDAD', 'cantidad', 5, 5], ['PRECIO (USD)', 'precio', 6, 6]], precio: 'precio' },
    { k: 'materiales', num: 7, titulo: 'A59', desc: 'A60', cols: [['MATERIAL / SUMINISTRO', 'material', 2, 2], ['CANTIDAD', 'cantidad', 3, 5], ['PRECIO (USD)', 'precio', 6, 6]], precio: 'precio' },
    { k: 'subcontratos', num: 8, titulo: 'A68', desc: 'A69', cols: [['ACTIVIDAD', 'actividad', 2, 2], ['DESCRIPCIÓN', 'descripcion', 3, 4], ['TIPO', 'tipo', 5, 5], ['PRECIO (USD)', 'precio', 6, 6]], precio: 'precio' },
    { k: 'otros', num: 9, titulo: 'A77', desc: 'A78', cols: [['ACTIVIDAD', 'actividad', 2, 2], ['DESCRIPCIÓN', 'descripcion', 3, 5], ['PRECIO (USD)', 'precio', 6, 6]], precio: 'precio' },
  ];

  function hoja1B(wb, d) {
    const ws = wb.addWorksheet('ANEXO1-B', { pageSetup: { orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
    [6, 42, 36, 16, 20, 22, 16].forEach((w, i) => (ws.getColumn(i + 1).width = w));
    encabezado(wb, ws, 6, 'ANEXO 1-B');
    unir(ws, 2, 1, 2, 6, 'ANEXO 1-B', { negrita: true, tam: 12, fondo: ROJO, color: 'FFFFFFFF' });
    unir(ws, 3, 1, 3, 6, T['ANEXO1-B!A3'], { negrita: true, tam: 11, fondo: GRIS });
    let fila = 5;
    const pos = {};
    const P = d.presupuesto || {};
    RUBROS.forEach((R) => {
      if (R.k === 'externos') {
        unir(ws, fila, 1, fila + 1, 6, T['ANEXO1-B!' + R.titulo], { negrita: true, h: 'left', fondo: GRIS, tam: 11 });
        fila += 2;
      } else {
        unir(ws, fila, 1, fila, 6, T['ANEXO1-B!' + R.titulo], { negrita: true, fondo: GRIS, tam: 11 });
        fila++;
        unir(ws, fila, 1, fila, 6, T['ANEXO1-B!' + R.desc], { h: 'left', fondo: GRIS, tam: 10 });
        ws.getRow(fila).height = alto(T['ANEXO1-B!' + R.desc], 150);
        fila++;
      }
      // encabezado de columnas
      celda(ws, 'A' + fila, 'No.', { negrita: true, tam: 11 });
      R.cols.forEach(([h, , c1, c2]) => unir(ws, fila, c1, fila, c2, h, { negrita: true, tam: 11 }));
      celda(ws, 'G' + fila, 'MES DE EJECUCIÓN (3, 6, 9 o 12)', { negrita: true, tam: 10, fondo: CELESTE });
      ws.getRow(fila).height = 32;
      fila++;
      const lineas = (P[R.k] || []).slice();
      while (lineas.length < 3) lineas.push({});
      const primera = fila;
      lineas.forEach((ln, i) => {
        celda(ws, 'A' + fila, i + 1, { tam: 11 });
        R.cols.forEach(([, k, c1, c2]) => {
          let val = ln[k];
          const esPrecio = k === R.precio;
          unir(ws, fila, c1, fila, c2, val === undefined ? '' : val, { tam: 11, fmt: esPrecio ? USD : undefined, h: esPrecio ? 'right' : 'center' });
        });
        celda(ws, 'G' + fila, ln.mes || '', { tam: 11 });
        if (ln.mes || true) ws.getCell('G' + fila).dataValidation = { type: 'list', allowBlank: true, formulae: ['"3,6,9,12"'], showErrorMessage: true, errorTitle: 'Mes no válido', error: 'Use 3, 6, 9 o 12 (fin de cada trimestre del Año 1).' };
        ws.getRow(fila).height = Math.max(alto(ln.descripcion || ln.actividad || ln.equipo || ln.item || ln.material, 36), 16);
        fila++;
      });
      const ultima = fila - 1;
      unir(ws, fila, 1, fila, 5, 'SUBTOTAL', { negrita: true, tam: 11, fondo: GRIS });
      const c = celda(ws, 'F' + fila, { formula: 'SUM(F' + primera + ':F' + ultima + ')' }, { negrita: true, tam: 11, fondo: GRIS, fmt: USD, h: 'right' });
      pos[R.k] = { primera, ultima, subtotal: fila };
      fila += 3;
    });
    return pos;
  }

  function hoja1C(wb, d, pos) {
    const ws = wb.addWorksheet('ANEXO1-C', { pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
    [5, 46, 12, 12, 12, 12, 12, 12, 12, 12, 16, 16, 14].forEach((w, i) => (ws.getColumn(i + 1).width = w));
    encabezado(wb, ws, 12, 'ANEXO 1-C');
    unir(ws, 2, 1, 2, 12, 'ANEXO 1-C', { negrita: true, tam: 12, fondo: ROJO, color: 'FFFFFFFF' });
    unir(ws, 3, 1, 3, 12, T['ANEXO1-C!A3'], { negrita: true, tam: 11, fondo: GRIS });
    unir(ws, 5, 1, 7, 1, 'No', { negrita: true, fondo: GRIS });
    unir(ws, 5, 2, 7, 2, 'ACTIVIDADES', { negrita: true, fondo: GRIS });
    unir(ws, 5, 3, 5, 10, '', { negrita: true, fondo: GRIS });
    unir(ws, 6, 3, 6, 6, 'AÑO 1 (meses)', { negrita: true, fondo: GRIS });
    unir(ws, 6, 7, 6, 10, 'AÑO 2 (sin presupuesto)', { negrita: true, fondo: GRIS });
    [3, 6, 9, 12, 3, 6, 9, 12].forEach((m, i) => celda(ws, ws.getCell(7, 3 + i).address, m, { negrita: true, fondo: GRIS }));
    unir(ws, 5, 11, 7, 11, 'TOTAL CALCULADO', { negrita: true, fondo: GRIS });
    unir(ws, 5, 12, 7, 12, 'TOTAL DETALLE (Anexo 1-B)', { negrita: true, fondo: GRIS });
    unir(ws, 5, 13, 7, 13, 'DIFERENCIA\n(K − L)', { negrita: true, fondo: GRIS });
    const nombres = ['Fondos externos (aporte monetario de la contraparte)', 'Talento Humano', 'Pasajes y subsistencias', 'Capacitaciones', 'Equipos', 'Recursos Bibliograficos - Software', 'Materiales y Suministos', 'Subcontratos y Servicios', 'Otros Gastos'];
    const letras = 'CDEF';
    RUBROS.forEach((R, i) => {
      const f = 8 + i, p = pos[R.k];
      celda(ws, 'A' + f, i + 1);
      celda(ws, 'B' + f, nombres[i], { h: 'left' });
      for (let m = 0; m < 4; m++) {
        const rng = "'ANEXO1-B'!$G$" + p.primera + ":$G$" + p.ultima, val = "'ANEXO1-B'!$F$" + p.primera + ":$F$" + p.ultima;
        celda(ws, letras[m] + f, { formula: 'SUMIF(' + rng + ',' + MESES[m] + ',' + val + ')' }, { fmt: USD, h: 'right' });
      }
      'GHIJ'.split('').forEach((c) => celda(ws, c + f, 0, { fmt: USD, h: 'right' }));
      celda(ws, 'K' + f, { formula: 'SUM(C' + f + ':J' + f + ')' }, { fmt: USD, h: 'right' });
      celda(ws, 'L' + f, { formula: "'ANEXO1-B'!F" + p.subtotal }, { fmt: USD, h: 'right', fondo: GRIS });
      celda(ws, 'M' + f, { formula: 'K' + f + '-L' + f }, { fmt: '#,##0.00', h: 'right', fondo: GRIS });
    });
    unir(ws, 17, 1, 17, 2, 'TOTALES', { negrita: true, fondo: GRIS });
    'CDEFGHIJKL'.split('').forEach((c) => celda(ws, c + '17', { formula: 'SUM(' + c + '8:' + c + '16)' }, { negrita: true, fondo: GRIS, fmt: USD, h: 'right' }));
    celda(ws, 'M17', { formula: 'K17-L17' }, { negrita: true, fondo: GRIS, fmt: '#,##0.00', h: 'right' });
    unir(ws, 18, 2, 18, 10, 'VERIFICACIONES (se calculan solas)', { negrita: true, fondo: GRIS });
    const ver = [
      [19, T['ANEXO1-C!B19'], 'SUM(K9:K16)', '#,##0.00'],
      [20, T['ANEXO1-C!B20'], 'SUM(C9:D16)', '#,##0.00'],
      [21, T['ANEXO1-C!B21'], 'IFERROR(K20/K19,0)', '0.0%'],
      [22, T['ANEXO1-C!B22'], 'IF(K19<=20000,"Cumple","No cumple")', 'General'],
      [23, T['ANEXO1-C!B23'], 'IF(K19=0,"—",IF(K21>=0.7,"Cumple","No cumple"))', 'General'],
    ];
    ver.forEach(([f, txt, fx, fmt]) => { unir(ws, f, 2, f, 10, txt, { h: 'left' }); celda(ws, 'K' + f, { formula: fx }, { fmt, h: 'right' }); });
    unir(ws, 25, 2, 26, 13, T['ANEXO1-C!B25'], { borde: false, h: 'left' });
    return ws;
  }

  function hoja1D(wb, d, pos) {
    const ws = wb.addWorksheet('ANEXO 1 -D', { pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
    [14, 5, 46, 14, 8, 8, 14, 8, 8, 10, 8, 8, 16, 11, 16].forEach((w, i) => (ws.getColumn(i + 1).width = w));
    encabezado(wb, ws, 13, 'ANEXO 1-D');
    unir(ws, 2, 1, 2, 13, 'ANEXO 1-D', { negrita: true, tam: 12, fondo: ROJO, color: 'FFFFFFFF' });
    unir(ws, 3, 1, 3, 13, T['ANEXO 1 -D!A3'], { negrita: true, tam: 11, fondo: GRIS });
    unir(ws, 5, 1, 6, 1, 'FUENTE', { negrita: true, fondo: GRIS });
    unir(ws, 5, 2, 6, 2, 'No.', { negrita: true, fondo: GRIS });
    unir(ws, 5, 3, 6, 3, 'RUBROS', { negrita: true, fondo: GRIS });
    unir(ws, 5, 4, 5, 12, 'APORTES', { negrita: true, fondo: GRIS });
    unir(ws, 6, 4, 6, 6, 'APORTE EFECTIVO UC', { negrita: true, fondo: GRIS });
    unir(ws, 6, 7, 6, 9, 'APORTE EFECTIVO CONTRAPARTE ', { negrita: true, fondo: GRIS });
    unir(ws, 6, 10, 6, 12, '% DEL MONTO TOTAL EFECTIVO', { negrita: true, fondo: GRIS });
    unir(ws, 5, 13, 6, 13, 'TOTAL EFECTIVO', { negrita: true, fondo: GRIS });
    unir(ws, 5, 14, 6, 14, 'TOPE\n(sec. 8)', { negrita: true, fondo: GRIS });
    unir(ws, 5, 15, 6, 15, 'VERIFICACIÓN', { negrita: true, fondo: GRIS });
    const nombres = ['Fondos externos (aporte monetario de la contraparte)', 'Talento Humano', 'Pasajes y subsistencias', 'Capacitaciones', 'Equipos', 'Recursos Bibliograficos - Software', 'Materiales y Suministos', 'Subcontratos y Servicios', 'Otros Gastos'];
    const topes = ['Sin tope', 0.3, 0.2, 0.1, 'Sin tope', 'Sin tope', 'Sin tope', 0.25, 0.1];
    const cp = d.contraparteRubros || {};
    unir(ws, 7, 1, 7, 1, 'APORTE EXTERNO', { fondo: GRIS });
    unir(ws, 8, 1, 15, 1, 'UC', { fondo: GRIS });
    RUBROS.forEach((R, i) => {
      const f = 7 + i, p = pos[R.k];
      celda(ws, 'B' + f, i + 1);
      celda(ws, 'C' + f, nombres[i], { h: 'left' });
      // UC: toma el subtotal del Anexo 1-B (los fondos externos no son aporte UC)
      unir(ws, f, 4, f, 6, i === 0 ? 0 : { formula: "'ANEXO1-B'!F" + p.subtotal }, { fmt: USD, h: 'right' });
      // Contraparte monetaria: fondos externos del Anexo 1-B más lo que la contraparte financia en cada rubro
      const base = i === 0 ? { formula: "'ANEXO1-B'!F" + p.subtotal } : Number(cp[R.k] || 0);
      unir(ws, f, 7, f, 9, base, { fmt: USD, h: 'right', fondo: i === 0 ? undefined : CELESTE });
      unir(ws, f, 10, f, 12, { formula: 'IFERROR((D' + f + '+G' + f + ')/$M$16,"%")' }, { fmt: '0.0%', h: 'right' });
      celda(ws, 'M' + f, { formula: 'SUM(D' + f + ':I' + f + ')' }, { fmt: USD, h: 'right' });
      celda(ws, 'N' + f, topes[i], { fmt: '0%', fondo: GRIS });
      celda(ws, 'O' + f, typeof topes[i] === 'number' ? { formula: 'IF(M' + f + '=0,"—",IF(J' + f + '<=N' + f + ',"Cumple","Excede"))' } : '—', { fondo: GRIS });
    });
    unir(ws, 16, 1, 16, 3, 'Total', { negrita: true, fondo: GRIS });
    unir(ws, 16, 4, 16, 6, { formula: 'SUM(D7:F15)' }, { negrita: true, fondo: GRIS, fmt: USD, h: 'right' });
    unir(ws, 16, 7, 16, 9, { formula: 'SUM(G7:I15)' }, { negrita: true, fondo: GRIS, fmt: USD, h: 'right' });
    unir(ws, 16, 10, 16, 12, { formula: 'SUM(J7:L15)' }, { negrita: true, fondo: GRIS, fmt: '0.0%', h: 'right' });
    celda(ws, 'M16', { formula: 'SUM(M7:M15)' }, { negrita: true, fondo: GRIS, fmt: USD, h: 'right' });
    unir(ws, 18, 2, 18, 12, T['ANEXO 1 -D!B18'], { negrita: true, fondo: GRIS });
    const filas = [
      [19, T['ANEXO 1 -D!B19'], 'G16', '#,##0.00'],
      [20, T['ANEXO 1 -D!B20'], Number(d.aporteValorado || 0), '#,##0.00'],
      [21, T['ANEXO 1 -D!B21'], 'D19+D20', '#,##0.00'],
      [22, T['ANEXO 1 -D!B22'], 'SUM(D8:D15)', '#,##0.00'],
      [23, T['ANEXO 1 -D!B23'], 'IFERROR(D21/D22,0)', '0.0%'],
      [24, T['ANEXO 1 -D!B24'], 'IF(D22=0,"—",IF(D23>=0.5,"Cumple","No cumple"))', 'General'],
    ];
    filas.forEach(([f, txt, v, fmt]) => {
      unir(ws, f, 2, f, 3, txt, { h: 'left' });
      celda(ws, 'D' + f, typeof v === 'string' ? { formula: v } : v, { fmt, h: 'right', fondo: f === 20 ? CELESTE : undefined });
    });
    ws.getRow(20).height = 30;
    unir(ws, 26, 2, 27, 13, T['ANEXO 1 -D!B26'], { borde: false, h: 'left' });
    ws.getRow(26).height = 30; ws.getRow(27).height = 30;
    // Firma del director
    ws.mergeCells('E29:H31');
    unir(ws, 32, 5, 32, 8, T['ANEXO 1 -D!E32'], { negrita: true, borde: false });
    const dir = d.director || {};
    unir(ws, 33, 5, 33, 8, 'CI: ' + (dir.cedula || ''), { borde: false });
    unir(ws, 34, 5, 34, 8, [dir.apellidos, dir.nombres].filter(Boolean).join(' '), { borde: false });
    return ws;
  }

  async function construir(d) {
    const wb = new ExcelJS.Workbook();
    wb.creator = 'Dirección de Investigación y Desarrollo'; wb.created = new Date();
    const acts = hoja1A(wb, d);
    const pos = hoja1B(wb, d);
    hoja1C(wb, d, pos);
    hoja1D(wb, d, pos);
    wb.calcProperties.fullCalcOnLoad = true;
    return wb.xlsx.writeBuffer();
  }
  return { construir, RUBROS, MESES };
});
