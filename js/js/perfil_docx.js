/* Genera el PERFIL (Word) llenando el modelo oficial de la convocatoria.
   Trabaja sobre el XML del propio .docx para conservar portada, estilos, encabezados y tablas. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PerfilDocx = factory();
})(this, function () {
  'use strict';
  const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const XMLNS = 'http://www.w3.org/XML/1998/namespace';

  // ---------- Utilidades DOM ----------
  const els = (n) => Array.prototype.filter.call(n.childNodes, (c) => c.nodeType === 1);
  const kids = (n, name) => els(n).filter((c) => c.localName === name);
  const kid = (n, name) => kids(n, name)[0] || null;
  const textOf = (n) => Array.prototype.map.call(n.getElementsByTagNameNS(W, 't'), (t) => t.textContent).join('');
  const mk = (doc, name) => doc.createElementNS(W, 'w:' + name);
  const clone = (n) => n.cloneNode(true);
  const quitar = (n) => { if (n && n.parentNode) n.parentNode.removeChild(n); };
  const despues = (ref, nuevo) => { if (ref.nextSibling) ref.parentNode.insertBefore(nuevo, ref.nextSibling); else ref.parentNode.appendChild(nuevo); };

  function verificar(el, fragmento) {
    if (!el || textOf(el).replace(/\s+/g, ' ').indexOf(fragmento) < 0) {
      throw new Error('El modelo de perfil no coincide con lo esperado (' + fragmento + '). Avise a la Dirección.');
    }
  }

  // Reemplaza el contenido de un párrafo conservando su formato (el del primer texto).
  function fijarParrafo(p, texto, o) {
    o = o || {};
    const doc = p.ownerDocument;
    const runs = kids(p, 'r');
    const pPr = kid(p, 'pPr');
    let rPr = runs.length ? kid(runs[0], 'rPr') : (pPr ? kid(pPr, 'rPr') : null);
    rPr = rPr ? clone(rPr) : null;
    if (rPr) {
      kids(rPr, 'highlight').forEach(quitar);
      kids(rPr, 'shd').forEach(quitar);
      kids(rPr, 'color').forEach((c) => { if (/^(EE0000|FF0000|C00000)$/i.test(c.getAttributeNS(W, 'val') || '')) quitar(c); });
      if (o.sinNegrita) { kids(rPr, 'b').concat(kids(rPr, 'bCs')).forEach(quitar); }
    }
    els(p).forEach((c) => { if (c.localName !== 'pPr') quitar(c); });
    if (o.izquierda && pPr) kids(pPr, 'jc').forEach((j) => j.setAttributeNS(W, 'w:val', 'left'));
    const agregarRun = (txt, negrita) => {
      const r = mk(doc, 'r');
      if (rPr) { const rp = clone(rPr); if (!negrita && o.rotulo) kids(rp, 'b').concat(kids(rp, 'bCs')).forEach(quitar); if (negrita && !kid(rp, 'b')) rp.insertBefore(mk(doc, 'b'), rp.firstChild && rp.firstChild.localName === 'rFonts' ? rp.firstChild.nextSibling : rp.firstChild); r.appendChild(rp); }
      String(txt).split('\n').forEach((linea, i) => {
        if (i > 0) r.appendChild(mk(doc, 'br'));
        const t = mk(doc, 't'); t.setAttributeNS(XMLNS, 'xml:space', 'preserve'); t.appendChild(doc.createTextNode(linea)); r.appendChild(t);
      });
      p.appendChild(r);
    };
    if (o.rotulo) agregarRun(o.rotulo, true);
    agregarRun(texto === undefined || texto === null ? '' : texto, false);
  }
  // Un párrafo por cada línea no vacía; devuelve los párrafos creados.
  function fijarParrafos(p, texto, o) {
    const lineas = String(texto || '').split(/\r?\n+/).map((s) => s.trim()).filter(Boolean);
    if (!lineas.length) lineas.push('');
    fijarParrafo(p, lineas[0], o);
    const out = [p]; let ult = p;
    for (let i = 1; i < lineas.length; i++) { const c = clone(p); fijarParrafo(c, lineas[i], o); despues(ult, c); ult = c; out.push(c); }
    return out;
  }
  // Fija el texto de una celda (deja un solo párrafo base y lo reparte en líneas).
  function fijarCelda(tc, texto, o) {
    const ps = kids(tc, 'p');
    ps.slice(1).forEach(quitar);
    fijarParrafos(ps[0], texto, o);
  }
  // Celda con varios párrafos rotulados: [{rotulo, texto}]
  function fijarCeldaRotulada(tc, items) {
    const ps = kids(tc, 'p'); ps.slice(1).forEach(quitar);
    let ult = ps[0];
    items.forEach((it, i) => {
      const p = i === 0 ? ps[0] : clone(ps[0]);
      fijarParrafo(p, it.texto, { rotulo: it.rotulo });
      if (i > 0) { despues(ult, p); ult = p; }
    });
  }

  // Llena una tabla anidada: la fila 1 es la plantilla; una fila nueva por cada registro.
  function llenarLista(tbl, filas) {
    const trs = kids(tbl, 'tr');
    const plantilla = trs[1];
    const ncol = kids(plantilla, 'tc').length;
    const datos = filas.length ? filas : [['No aplica'].concat(new Array(ncol - 1).fill('—'))];
    let ref = plantilla;
    datos.forEach((fila) => {
      const tr = clone(plantilla);
      kids(tr, 'tc').forEach((tc, i) => fijarCelda(tc, fila[i] === undefined || fila[i] === null || fila[i] === '' ? '—' : String(fila[i]), { sinNegrita: true }));
      despues(ref, tr); ref = tr;
    });
    quitar(plantilla);
  }
  const tablaAnidada = (tc) => tc.getElementsByTagNameNS(W, 'tbl')[0];

  // ---------- Formatos ----------
  const dinero = (n) => {
    const v = Math.round(Number(n || 0) * 100) / 100;
    const [e, d] = v.toFixed(2).split('.');
    return 'USD ' + e.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + d;
  };
  const fecha = (iso) => (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.slice(8) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : '');
  const lista = (a, vacio) => (a && a.length ? a.join('; ') : vacio);
  const CAT = { A: 'A (alianzas estratégicas público/privadas)', B: 'B (cooperación con universidad de excelencia mundial)', C: 'C (retos empresariales)' };

  // ---------- Construcción ----------
  function llenar(doc, S, M) {
    const P = S.perfil, PR = S.proyecto, cat = PR.categoria;
    const body = doc.getElementsByTagNameNS(W, 'body')[0];
    const B = els(body);
    const T = kids(body, 'tbl');
    const fila = (t, r) => kids(T[t], 'tr')[r];
    const celda = (t, r, c) => kids(fila(t, r), 'tc')[c];
    const cel = (t, r, c, texto, o) => fijarCelda(celda(t, r, c), texto, o);
    const calc = M.calcPres(S);
    const dir = S.equipoUC.find((p) => p.tipo === 'Director') || {};
    const colabs = S.equipoUC.filter((p) => p.tipo !== 'Director');
    const nombre = (p) => M.personaNombre(p);
    const persona = (id) => M.buscarPersona(S, id) || {};
    const codigo = 'ECG-__';

    // Portada
    verificar(B[31], 'Título del proyecto'); fijarParrafo(B[31], PR.titulo.trim());
    verificar(B[33], 'CÓDIGO'); fijarParrafo(B[33], 'CÓDIGO: ECG-__');
    verificar(B[40], 'nombre completo'); fijarParrafo(B[40], nombre(dir));
    verificar(B[41], 'correo'); fijarParrafo(B[41], (dir.correo || '').trim().toLowerCase());

    // 1. Información general
    verificar(celda(0, 0, 0), 'CÓDIGO DEL PROYECTO'); cel(0, 0, 1, codigo);
    cel(0, 2, 0, PR.titulo.trim());
    fijarCeldaRotulada(celda(0, 6, 0), [{ rotulo: 'Categoría: ', texto: CAT[cat] || cat }, { rotulo: 'Tipo de proyecto: ', texto: PR.tipo }]);
    cel(0, 8, 0, P.carreraResp);
    cel(0, 10, 0, P.problema);
    cel(0, 12, 0, P.dominio);
    cel(0, 14, 0, lista(P.posgrados, 'No aplica'));
    cel(0, 16, 0, lista(P.labs, 'No aplica'));
    cel(0, 18, 0, (P.otrasDep || '').trim() || 'No aplica');
    cel(0, 20, 0, P.linea);
    cel(0, 22, 0, P.sublinea);
    cel(0, 24, 0, lista(P.subSec, 'No aplica'));
    cel(0, 26, 0, P.aval === 'Sí' ? 'Sí. Se requiere aval; la propuesta se envía a la vez a evaluación científica y al CEISH, y sin el aval el proyecto no inicia.' : 'No');
    cel(0, 27, 0, P.avalJust);
    cel(0, 30, 0, '24 meses: fase de investigación (meses 1 a 12) y fase de redacción y gestión editorial (meses 13 a 24, sin ejecución presupuestaria).');

    // 2. Director
    cel(1, 3, 0, dir.cedula); cel(1, 3, 1, nombre(dir)); cel(1, 3, 2, (dir.correo || '').trim().toLowerCase());
    cel(1, 5, 0, String(dir.telefono || '').replace(/[\s-]/g, '')); cel(1, 5, 1, P.senescyt);
    cel(1, 5, 2, P.senescyt === 'SI' ? 'Se adjunta el registro Senescyt en PDF.' : 'No aplica');
    cel(1, 7, 0, dir.sede); cel(1, 7, 1, dir.unidad);
    const nivs = M.ESQ.niveles.filter(([k]) => dir[k]).map(([, t]) => t.toLowerCase());
    const mods = M.ESQ.modalidades.filter(([k]) => dir[k]).map(([, t]) => t.toLowerCase());
    cel(1, 9, 0, dir.dedicacion + '. Docente activo de la UCACUE. Niveles en que imparte docencia: ' + (nivs.join(', ') || 'no indicado') + '. Modalidades: ' + (mods.join(', ') || 'no indicado') + '.');
    cel(1, 11, 0, dir.grupo || 'No aplica');
    cel(1, 13, 0, 'Se adjunta la producción científica del director, descargada del ERP institucional.');
    const esUC = (x) => /ucacue|cat[óo]lica de cuenca|universidad cat[óo]lica/i.test(x.institucion || '');
    const proyDir = S.partUC.filter((x) => x.personaId === dir.id);
    const filaProy = (x) => [x.proyecto, x.institucion, dinero(x.monto), fecha(x.inicio), fecha(x.fin), x.tipo];
    llenarLista(tablaAnidada(celda(1, 16, 0)), proyDir.filter(esUC).map(filaProy));
    llenarLista(tablaAnidada(celda(1, 19, 0)), proyDir.filter((x) => !esUC(x)).map(filaProy));

    // 3. Docentes colaboradores UC
    llenarLista(tablaAnidada(celda(2, 1, 0)), colabs.map((p) => [p.apellidos, p.nombres, p.sede, p.unidad, p.cargo, p.dedicacion]));
    cel(2, 4, 0, colabs.length ? 'Se adjunta la producción científica de cada colaborador, validada en el sistema ERP.' : 'No aplica');
    llenarLista(tablaAnidada(celda(2, 6, 0)), S.partUC.filter((x) => x.personaId !== dir.id).map((x) => { const p = persona(x.personaId); return [p.apellidos, p.nombres, x.proyecto, x.institucion, dinero(x.monto), fecha(x.inicio), fecha(x.fin), x.tipo]; }));

    // 4. Colaboradores externos
    llenarLista(tablaAnidada(celda(3, 2, 0)), S.externos.map((p) => [p.apellidos, p.nombres, p.tipo, p.institucion + (p.pais ? ' (' + p.pais + ')' : '')]));
    llenarLista(tablaAnidada(celda(3, 5, 0)), S.pubExt.map((x) => { const p = persona(x.personaId); return [p.apellidos, p.nombres, x.titulo, x.revista, x.issn, x.volumen, x.anio, x.doi, x.cuartil]; }));
    llenarLista(tablaAnidada(celda(3, 8, 0)), S.libros.map((x) => { const p = persona(x.personaId); return [p.apellidos, p.nombres, x.titulo, x.editorial, x.isbn, x.numero, x.anio, x.pares]; }));
    llenarLista(tablaAnidada(celda(3, 11, 0)), S.proyExt.map((x) => { const p = persona(x.personaId); return [p.apellidos, p.nombres, x.proyecto, x.institucion, dinero(x.monto), fecha(x.inicio), fecha(x.fin)]; }));
    const texto3 = cat === 'B'
      ? 'Se adjunta el documento legal habilitante (carta compromiso o acuerdo de colaboración) y la evidencia de la posición de la universidad socia en el ranking vigente (QS, THE o ARWU).'
      : cat === 'C'
        ? 'Se adjunta la carta firmada por el representante legal de la empresa u organización (Anexo 3), que describe el reto y detalla y valora los aportes monetarios y valorados; esta carta cumple también la función de carta de intención.'
        : 'Se adjunta la carta compromiso de la entidad aportante, firmada por la máxima autoridad, o la certificación presupuestaria (Anexo 3).';
    cel(3, 14, 0, texto3);

    // 5. Estudiantes
    const est = (n) => S.estudiantes.filter((p) => p.nivel === n).map((p) => [p.apellidos, p.nombres, p.sede, p.unidad, p.carrera, p.participacion]);
    const tblEst = tablaAnidada(celda(4, 2, 0));
    const copiaPos = clone(tblEst);
    llenarLista(tblEst, est('PREGRADO'));
    const tcPos = celda(4, 5, 0), pPos = kids(tcPos, 'p')[0];
    const filasPos = est('POSGRADO');
    if (filasPos.length) {
      llenarLista(copiaPos, filasPos);
      tcPos.insertBefore(copiaPos, pPos); fijarParrafo(pPos, '');
    } else fijarParrafo(pPos, 'No aplica');

    // 6. Características
    cel(5, 1, 0, P.ambiental); cel(5, 2, 0, P.ambientalTxt);
    cel(5, 4, 0, P.creacion); cel(5, 5, 0, P.creacionTxt);
    cel(5, 7, 1, (P.ods || []).join('\n')); cel(5, 7, 3, P.metas);
    cel(5, 9, 1, P.cineAmplio); cel(5, 9, 3, (P.cineEsp || '').trim() || 'Corresponde al campo detallado'); cel(5, 9, 5, P.cineDetallado);
    cel(5, 10, 1, P.alcance);
    cel(5, 12, 1, dinero(calc.uc));
    cel(5, 13, 1, cat === 'B' ? 'No se exige contraparte económica en la categoría B.' : dinero(calc.contraEfectiva) + ' (aporte monetario ' + dinero(calc.cpMon) + ' y aporte valorado ' + dinero(calc.valorado) + ')');
    cel(5, 14, 1, P.contraNombre);
    cel(5, 15, 1, cat === 'C' ? 'Se adjunta la carta del representante legal (Anexo 3), que describe el reto, detalla y valora los aportes y cumple también la función de carta de intención.' : cat === 'B' ? 'Se adjunta el documento legal habilitante y la evidencia del ranking (Anexo 3).' : 'Se adjunta la carta compromiso o certificación presupuestaria (Anexo 3).');
    fijarCeldaRotulada(celda(5, 18, 0), [{ rotulo: 'DIRECTOS: ', texto: P.benefDir }, { rotulo: 'INDIRECTOS: ', texto: P.benefInd }]);
    cel(5, 20, 0, P.actID); cel(5, 22, 0, P.actIDi);

    // 7. Internacionalización
    cel(6, 0, 1, P.redNac);
    cel(6, 2, 0, P.redNac === 'SI' ? P.redNacNombre : 'No aplica'); cel(6, 2, 1, P.redNac === 'SI' ? P.redNacDoc : 'No aplica');
    cel(6, 3, 1, P.redInt);
    cel(6, 5, 0, P.redInt === 'SI' ? P.redIntNombre : 'No aplica'); cel(6, 6, 1, P.redInt === 'SI' ? P.redIntDoc : 'No aplica');
    cel(6, 9, 0, (P.coopOrg || '').trim() || 'No aplica'); cel(6, 9, 1, (P.coopFondos || '').trim() || 'No aplica');

    // 8. Propuesta en extenso
    verificar(B[97], 'Resumen'); fijarParrafos(B[97], P.resumen);
    fijarParrafo(B[99], P.claves.split(',').map((s) => s.trim()).filter(Boolean).join(', '));
    verificar(B[101], 'Planteamiento'); fijarParrafos(B[101], P.planteamiento);
    verificar(B[102], 'Justificación'); fijarParrafos(B[102], P.justificacion);
    // Marco teórico: pares título/contenido
    const tTit = B[104], tTxt = B[105], ancla1 = B[108];
    verificar(tTit, 'SUBTEMA'); verificar(ancla1, 'ESTADO DE LA TÉCNICA');
    [104, 105, 106, 107].forEach((i) => quitar(B[i]));
    P.subtemas.forEach((s, i) => {
      const a = clone(tTit), b = clone(tTxt);
      ancla1.parentNode.insertBefore(a, ancla1); ancla1.parentNode.insertBefore(b, ancla1);
      fijarParrafo(a, (i + 1) + '. ' + s.titulo.trim().toUpperCase());
      fijarParrafos(b, s.texto);
    });
    verificar(B[109], 'Búsqueda'); fijarParrafos(B[109], P.tecnica);
    verificar(B[111], 'objetivo general'); fijarParrafos(B[111], P.objGeneral);
    const oeBase = B[113], ancla2 = B[116];
    verificar(oeBase, 'Objetivo específico');
    [113, 114, 115].forEach((i) => { if (B[i] !== oeBase) quitar(B[i]); });
    S.objetivos.forEach((o, i) => {
      const c = clone(oeBase); fijarParrafo(c, 'Objetivo específico ' + (i + 1) + ': ' + o.nombre.trim());
      ancla2.parentNode.insertBefore(c, ancla2);
    });
    quitar(oeBase);
    verificar(B[118], 'Enfoque'); fijarParrafos(B[118], P.metodologia);
    // Etapas: [título, contenido, separador]
    const eTit = B[120], eTxt = B[121], eSep = B[122], ancla3 = B[128];
    verificar(eTit, 'ETAPA 1');
    [120, 121, 122, 123, 124, 125, 126, 127].forEach((i) => quitar(B[i]));
    P.etapas.forEach((e, i) => {
      const a = clone(eTit), b = clone(eTxt), s = clone(eSep);
      ancla3.parentNode.insertBefore(a, ancla3); ancla3.parentNode.insertBefore(b, ancla3); ancla3.parentNode.insertBefore(s, ancla3);
      fijarParrafo(a, 'ETAPA ' + (i + 1) + ': ' + e.nombre.trim().toUpperCase());
      fijarParrafos(b, e.texto);
    });
    // Variables
    const trVar = fila(7, 2);
    P.variables.forEach((v) => {
      const tr = clone(trVar);
      [v.variable, v.conceptual, v.operacional, v.dimensiones, v.indicadores, v.unidad].forEach((x, i) => fijarCelda(kids(tr, 'tc')[i], String(x).trim(), { sinNegrita: true }));
      trVar.parentNode.insertBefore(tr, trVar);
    });
    quitar(trVar);

    // 9. Impactos
    [[137, 'impSocial'], [139, 'impCientifico'], [141, 'impAmbiental'], [143, 'impEconomico'], [145, 'impPolitico'], [147, 'impOtro']].forEach(([i, k]) => fijarParrafos(B[i], P[k]));

    // 10. Resultados esperados
    const trArt = fila(8, 2), trArt2 = fila(8, 3);
    P.articulos.forEach((a) => {
      const tr = clone(trArt); const cs = kids(tr, 'tc');
      fijarCelda(cs[0], '1', { sinNegrita: true }); fijarCelda(cs[1], a.base, { sinNegrita: true });
      fijarCelda(cs[2], a.cuartil === 'Q1' ? 'X' : '', { sinNegrita: true }); fijarCelda(cs[3], a.cuartil === 'Q2' ? 'X' : '', { sinNegrita: true });
      trArt.parentNode.insertBefore(tr, trArt);
    });
    quitar(trArt); quitar(trArt2);
    verificar(B[157], 'Para cada artículo');
    fijarParrafos(B[157], P.articulos.map((a, i) => 'Artículo ' + (i + 1) + ': ' + a.titulo.trim() + '. Revistas objetivo: ' + String(a.revistas).split(/[\n;]+/).map((s) => s.trim()).filter(Boolean).join('; ') + '.').join('\n') +
      '\nEnvío al mes 18; carta de aceptación de uno al cierre (mes 24) y del segundo hasta 6 meses después.', { sinNegrita: true, izquierda: true });
    const trDiv = fila(9, 2);
    const divul = P.divulgacion.length ? P.divulgacion : [{ actividad: 'No aplica', descripcion: '—', detalle: '—' }];
    divul.forEach((d) => {
      const tr = clone(trDiv); const cs = kids(tr, 'tc');
      [d.actividad, d.descripcion, d.detalle].forEach((x, i) => fijarCelda(cs[i], String(x).trim(), { sinNegrita: true }));
      trDiv.parentNode.insertBefore(tr, trDiv);
    });
    quitar(trDiv);
    const trInn = fila(10, 1);
    const inn = P.innovacion.length ? P.innovacion : [{ cantidad: '—', descripcion: 'No aplica', detalle: '—' }];
    inn.forEach((d) => {
      const tr = clone(trInn); const cs = kids(tr, 'tc');
      [d.cantidad, d.descripcion, d.detalle].forEach((x, i) => fijarCelda(cs[i], String(x).trim(), { sinNegrita: true }));
      trInn.parentNode.insertBefore(tr, trInn);
    });
    quitar(trInn);

    // 11. Cierre
    verificar(B[178], 'Consideraciones éticas'); fijarParrafos(B[178], P.etica);
    verificar(B[180], 'Referencias'); fijarParrafos(B[180], P.referencias);
    // Firma del director
    const tcFirma = celda(11, 0, 0);
    kids(tcFirma, 'p').forEach((p) => { if (textOf(p).indexOf('[Nombres y apellidos]') >= 0) fijarParrafo(p, nombre(dir)); });

    // Anexos
    verificar(B[209], 'Anexo 3'); fijarParrafos(B[209], texto3);
    const co = M.coordinadorDe(PR.unidad);
    verificar(B[211], 'Anexo 4');
    fijarParrafos(B[211], 'Se adjunta el oficio de viabilidad y pertinencia, firmado por el Coordinador del Departamento de Investigación' + (co ? ' (' + co.responsable + ')' : '') + ', con la certificación expresa de viabilidad y pertinencia.');
  }

  // ---------- Empaquetado ----------
  async function construir(S, M, opts) {
    opts = opts || {};
    const JSZipLib = opts.JSZip || (typeof JSZip !== 'undefined' ? JSZip : null);
    const Parser = opts.DOMParser || (typeof DOMParser !== 'undefined' ? DOMParser : null);
    const Serial = opts.XMLSerializer || (typeof XMLSerializer !== 'undefined' ? XMLSerializer : null);
    const b64 = opts.plantilla || (typeof PLANTILLA_PERFIL_B64 !== 'undefined' ? PLANTILLA_PERFIL_B64 : null);
    if (!JSZipLib || !Parser || !Serial || !b64) throw new Error('Faltan componentes para generar el perfil.');
    const zip = await JSZipLib.loadAsync(b64, { base64: true });
    const xml = await zip.file('word/document.xml').async('string');
    const doc = new Parser().parseFromString(xml, 'application/xml');
    llenar(doc, S, M);
    const salida = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + new Serial().serializeToString(doc).replace(/^<\?xml[^>]*\?>\s*/, '');
    zip.file('word/document.xml', salida.replace(/(<w:trHeight [^>]*?)w:hRule="exact"/g, '$1w:hRule="atLeast"'));
    return zip.generateAsync({ type: opts.tipo || 'uint8array', compression: 'DEFLATE' });
  }

  // ---------- Código (lo estampa la Dirección al recibir el perfil) ----------
  function ubicarCodigo(doc) {
    const body = doc.getElementsByTagNameNS(W, 'body')[0];
    const portada = kids(body, 'p').find((p) => /^\s*CÓDIGO\s*:/.test(textOf(p)));
    let celdaTabla = null, celdaControl = null;
    kids(body, 'tbl').forEach((tb) => kids(tb, 'tr').forEach((tr) => {
      const cs = kids(tr, 'tc'); if (cs.length < 2) return;
      const t = textOf(cs[0]).replace(/\s+/g, ' ').trim();
      if (/^CÓDIGO DEL PROYECTO:?$/.test(t)) { if (!celdaTabla) celdaTabla = cs[1]; else celdaControl = cs[1]; }
    }));
    return { portada, celdaTabla, celdaControl };
  }
  async function abrir(bytes, JSZipLib, Parser) {
    const zip = await JSZipLib.loadAsync(bytes);
    const f = zip.file('word/document.xml'); if (!f) throw new Error('No es un documento Word válido.');
    const doc = new Parser().parseFromString(await f.async('string'), 'application/xml');
    return { zip, doc };
  }
  function entorno(opts) {
    opts = opts || {};
    return { J: opts.JSZip || (typeof JSZip !== 'undefined' ? JSZip : null), Pa: opts.DOMParser || (typeof DOMParser !== 'undefined' ? DOMParser : null), Se: opts.XMLSerializer || (typeof XMLSerializer !== 'undefined' ? XMLSerializer : null) };
  }
  async function leerCodigo(bytes, opts) {
    const { J, Pa } = entorno(opts); const { doc } = await abrir(bytes, J, Pa);
    const u = ubicarCodigo(doc); if (!u.portada) throw new Error('No parece un perfil de esta convocatoria.');
    const m = textOf(u.portada).match(/ECG-(\d+)/i);
    const tit = kids(doc.getElementsByTagNameNS(W, 'body')[0], 'p').find((p) => textOf(p).indexOf('Título del Proyecto') >= 0);
    return { codigo: m ? 'ECG-' + m[1] : '' };
  }
  // Escribe el código en la portada, en la ficha 1.1 y en el control de versión.
  async function sellarCodigo(bytes, codigo, opts) {
    const { J, Pa, Se } = entorno(opts); const { zip, doc } = await abrir(bytes, J, Pa);
    const u = ubicarCodigo(doc);
    if (!u.portada || !u.celdaTabla) throw new Error('No parece un perfil de esta convocatoria.');
    fijarParrafo(u.portada, 'CÓDIGO: ' + codigo);
    fijarCelda(u.celdaTabla, codigo);
    if (u.celdaControl) fijarCelda(u.celdaControl, codigo, { sinNegrita: true });
    zip.file('word/document.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + new Se().serializeToString(doc).replace(/^<\?xml[^>]*\?>\s*/, ''));
    return zip.generateAsync({ type: (opts && opts.tipo) || 'uint8array', compression: 'DEFLATE' });
  }

  return { construir, llenar, dinero, fecha, sellarCodigo, leerCodigo };
});
