/* Campos, reglas y revisión del PERFIL del proyecto (modelo oficial XVIII Convocatoria).
   Sin dependencias del navegador. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./validar'), require('./datos'));
  else root.PERFIL = factory(root.VAL, root.DATOS);
})(this, function (VAL, DATOS) {
  'use strict';

  const palabras = (s) => String(s || '').trim().split(/\s+/).filter(Boolean).length;
  const vacio = (v) => v === undefined || v === null || String(v).trim() === '';

  // Campo de texto largo: obligatorio, con máximo de palabras opcional y sin enlaces cuando se pide.
  function largo(k, label, ayuda, o) {
    o = o || {};
    return {
      k, label, ayuda, tipo: 'textarea', min: o.min || 0, max: o.max || 0, rows: o.rows,
      fn: (v) => {
        if (vacio(v)) return 'Este campo es obligatorio.';
        if (o.max && palabras(v) > o.max) return 'Máximo ' + o.max + ' palabras (lleva ' + palabras(v) + ').';
        if (o.sinEnlaces) { const e = VAL.sinEnlaces(v); if (e) return e; }
        return '';
      },
    };
  }
  const corto = (k, label, ayuda, ph) => ({ k, label, ayuda, tipo: 'text', ph, val: 'requerido' });
  const sel = (k, label, opciones, ayuda) => ({ k, label, ayuda, tipo: 'select', opciones, req: true });

  const LINEAS = DATOS.lineas; // [dominio, línea, sublínea]
  const uniq = (a) => Array.from(new Set(a));
  const DOMINIOS = uniq(LINEAS.map((x) => x[0]));
  const lineasDe = (dom) => uniq(LINEAS.filter((x) => x[0] === dom).map((x) => x[1]));
  const sublineasDe = (dom, lin) => LINEAS.filter((x) => x[0] === dom && x[1] === lin).map((x) => x[2]);
  const CAMPOS_AMPLIOS = uniq(DATOS.cine.map((x) => x[0]));
  const detalladosDe = (amp) => DATOS.cine.filter((x) => x[0] === amp).map((x) => x[1]);
  const ALCANCES = ['Institucional', 'Parroquial', 'Cantonal', 'Provincial', 'Nacional', 'Internacional'];
  const SI_NO = ['SI', 'NO'];
  const SI_NA = ['SI', 'No aplica'];
  const CUARTILES = ['Q1', 'Q2'];
  const BASES_DATOS = ['Scopus', 'Web of Science (WoS)'];

  const F = {};
  [
    // --- Ficha (paso 9)
    sel('senescyt', 'El director es investigador acreditado por la Senescyt', SI_NO, 'Si responde SI, adjunte el registro Senescyt en PDF con la documentación.'),
    { k: 'carreraResp', label: 'Carrera responsable del proyecto', tipo: 'select', req: true, opcionesFn: (f, S) => (DATOS.facultades[(S && S.proyecto && S.proyecto.unidad) || ''] || []), ayuda: 'Carrera de la unidad académica elegida en el paso 1.' },
    largo('problema', 'Problema declarado en la carrera al que responde la propuesta', 'Copie o resuma el problema que la carrera declaró en su planificación y al que responde su proyecto.', { min: 15 }),
    sel('dominio', 'Dominio académico', DOMINIOS, 'Elija un solo dominio académico 2026; define las líneas disponibles.'),
    { k: 'linea', label: 'Línea de investigación institucional', tipo: 'select', req: true, opcionesFn: (f) => lineasDe(f.dominio), ayuda: 'Se ajusta al dominio elegido.' },
    { k: 'sublinea', label: 'Sublínea principal', tipo: 'select', req: true, opcionesFn: (f) => sublineasDe(f.dominio, f.linea), ayuda: 'Debe ser de la misma línea.' },
    { k: 'otrasDep', opt: true, label: 'Otras dependencias que se anclan al proyecto', tipo: 'text', ayuda: 'Déjelo vacío si no hay: se escribirá «No aplica».' },
    sel('aval', '¿Requiere algún aval especial (Comité de Ética en Seres Humanos CEISH, Ministerio de Salud Pública, Ministerio del Ambiente u otro organismo de control)?', ['Sí', 'No'], 'Si requiere aval del CEISH, la propuesta se envía a la vez a evaluación científica y al CEISH; sin el aval el proyecto no inicia.'),
    largo('avalJust', 'Justificación (máximo 200 palabras)', 'Por qué requiere o no requiere el aval y ante qué organismo.', { max: 200 }),
    sel('ambiental', 'El proyecto está orientado al análisis ambiental', SI_NO),
    largo('ambientalTxt', 'Explique cómo el proyecto aborda el análisis ambiental, o por qué no aplica', '', { min: 8 }),
    sel('creacion', 'El proyecto se relaciona con creación, memoria, conocimiento o diversidad', SI_NO, 'Creación (artes, artesanía, diseño, expresión), memoria (patrimonio, identidad, historia), conocimiento (educación, saberes, información) y diversidad (etnia, comunidad cultural, lengua).'),
    largo('creacionTxt', 'Explique la relación, o por qué no aplica', '', { min: 8 }),
    largo('metas', 'Metas ODS a las que aporta', 'Escriba el número y el nombre de cada meta, por ejemplo: «6.3 Mejorar la calidad del agua…».', { min: 4 }),
    { k: 'cineAmplio', label: 'Campo amplio (CINE-F)', tipo: 'select', req: true, opciones: CAMPOS_AMPLIOS },
    { k: 'cineDetallado', label: 'Campo detallado (CINE-F)', tipo: 'select', req: true, opcionesFn: (f) => detalladosDe(f.cineAmplio), ayuda: 'Se ajusta al campo amplio.' },
    { k: 'cineEsp', opt: true, label: 'Campo específico (CINE-F)', tipo: 'text', ayuda: 'Opcional. Si lo deja vacío se indica que corresponde al campo detallado.' },
    sel('alcance', 'Alcance territorial del proyecto', ALCANCES),
    corto('contraNombre', 'Institución contraparte o universidad socia', 'Nombre oficial completo de la entidad que aporta (A y C) o de la universidad de excelencia con la que coopera (B).'),
    largo('benefDir', 'Beneficiarios directos', 'Quiénes se benefician directamente, cuántos y de qué manera.', { min: 8 }),
    largo('benefInd', 'Beneficiarios indirectos', 'Quiénes se benefician indirectamente y de qué manera.', { min: 8 }),
    largo('actID', 'Descripción de las actividades de I+D de la propuesta', 'Qué se investigará, qué se desarrollará y con qué resultados.', { min: 30 }),
    largo('actIDi', 'Descripción de las actividades de I+D+i', 'Qué es nuevo frente a lo existente, cómo se transferirá y quién lo usará. Si no aplica, indíquelo.', { min: 4 }),
    sel('redNac', 'El proyecto pertenece a una red nacional', SI_NA),
    corto('redNacNombre', 'Nombre de la red nacional', ''),
    corto('redNacDoc', 'Documento de respaldo (afiliación institucional)', 'Nombre del documento que adjuntará.'),
    sel('redInt', 'El proyecto se vincula con redes internacionales', SI_NA),
    corto('redIntNombre', 'Nombre de la red internacional', ''),
    corto('redIntDoc', 'Documento de respaldo', 'Nombre del documento que adjuntará.'),
    { k: 'coopOrg', opt: true, label: 'Organismo de cooperación internacional', tipo: 'text', ayuda: 'Nombre del organismo con cuya cooperación se realiza el proyecto; vacío si no aplica.' },
    { k: 'coopFondos', opt: true, label: 'Fondos recibidos del organismo', tipo: 'text', ayuda: 'Monto o descripción; vacío si no aplica.' },
    // --- Propuesta (paso 10)
    largo('resumen', 'Resumen (máximo 400 palabras, sin enlaces)', 'Problema, objetivo general, metodología, resultados esperados y aporte de la cooperación.', { min: 100, max: 400, sinEnlaces: true, rows: 10 }),
    { k: 'claves', label: 'Palabras clave (de 3 a 6, separadas por comas)', tipo: 'text', ph: 'agua, sensores, modelo predictivo', ayuda: 'Separe con comas, sin punto final.',
      fn: (v) => { if (vacio(v)) return 'Este campo es obligatorio.'; const n = String(v).split(',').map((s) => s.trim()).filter(Boolean).length; return n < 3 || n > 6 ? 'Indique de 3 a 6 palabras clave separadas por comas (tiene ' + n + ').' : ''; } },
    largo('planteamiento', 'Planteamiento del problema', 'Contexto, brecha científico-técnica que se resolverá, evidencia que la sustenta y pregunta de investigación. En categoría C: el reto planteado por la empresa u organización.', { min: 80, rows: 9 }),
    largo('justificacion', 'Justificación', 'Por qué es necesario el proyecto y a qué problema declarado de la carrera responde.', { min: 40 }),
    largo('tecnica', 'Análisis del estado de la técnica', 'Búsqueda en bases de propiedad intelectual (Espacenet, PATENTSCOPE, Google Patents o SENADI): soluciones existentes, cómo se evita duplicarlas y qué protección corresponde.', { min: 40 }),
    largo('objGeneral', 'Objetivo general (máximo 400 palabras)', 'Un solo objetivo: verbo en infinitivo, qué se logrará, en quién o en qué, dónde y mediante qué.', { min: 8, max: 400 }),
    largo('metodologia', 'Marco metodológico: enfoque general', 'Enfoque, tipo y diseño de investigación, caso o población de estudio y muestra. Declare si se usará inteligencia artificial y cómo.', { min: 40, rows: 8 }),
    // --- Impactos y resultados (paso 11)
    largo('impSocial', 'Impacto social', 'A quién beneficia y qué cambia.', { min: 15 }),
    largo('impCientifico', 'Impacto científico', 'Conocimiento que se genera y aporte a la línea de investigación.', { min: 15 }),
    largo('impAmbiental', 'Impacto ambiental', 'O «No aplica» con una breve explicación.', { min: 4 }),
    largo('impEconomico', 'Impacto económico', 'Ahorro, productividad o aplicación en el sector productivo.', { min: 15 }),
    largo('impPolitico', 'Impacto político', 'Aporte a políticas públicas o institucionales.', { min: 15 }),
    largo('impOtro', 'Otro impacto', 'Salud, educación, formación de estudiantes, internacionalización, entre otros.', { min: 10 }),
    largo('etica', 'Consideraciones éticas de la propuesta', 'Participantes, consentimiento informado, protección de datos, riesgos y avales requeridos (CEISH u otros).', { min: 30 }),
    largo('referencias', 'Referencias bibliográficas', 'Actuales, en un solo estilo de citación y con DOI cuando exista; una por línea; incluya todas las citadas en el documento.', { min: 10, rows: 10 }),
  ].forEach((d) => { F[d.k] = d; });

  // Listas de filas
  const LIST = {
    subtema: [corto('titulo', 'Título del subtema', 'Por ejemplo: «Calidad del agua en cuencas altoandinas».'), largo('texto', 'Contenido', 'Fundamentos teóricos y revisión de literatura científica actual, con citas; en el último subtema, estudios previos y vacíos que justifican la propuesta.', { min: 40, rows: 8 })],
    etapa: [corto('nombre', 'Nombre de la etapa', 'Por ejemplo: «Diseño de la red de sensores».'), largo('texto', 'Descripción de la etapa', 'Actividades, técnicas, instrumentos, responsables, resultados y objetivo específico que cumple. Meses 1 a 12: investigación; meses 13 a 24: redacción y gestión editorial.', { min: 30, rows: 6 })],
    variable: [corto('variable', 'Variable'), largo('conceptual', 'Definición conceptual, con cita', '', { min: 4 }), largo('operacional', 'Definición operacional', 'Cómo se medirá.', { min: 4 }), corto('dimensiones', 'Dimensiones'), corto('indicadores', 'Indicadores'), corto('unidad', 'Unidad de análisis')],
    articulo: [corto('titulo', 'Título tentativo del artículo'), sel('base', 'Base de datos', BASES_DATOS), sel('cuartil', 'Cuartil objetivo', CUARTILES, 'Mínimo dos artículos en revistas Q1 o Q2 de Scopus (SJR) o Web of Science (JCR).'), largo('revistas', 'Al menos dos revistas objetivo (Q1 o Q2)', 'Una por línea o separadas por comas.', { min: 2 })],
    divulgacion: [corto('actividad', 'Cantidad y actividad', 'Por ejemplo: «2 charlas públicas».'), largo('descripcion', 'Descripción', '', { min: 4 }), largo('detalle', 'Detalle: público, momento y producto', '', { min: 4 })],
    innovacion: [corto('cantidad', 'Cantidad', '', '1'), largo('descripcion', 'Resultado transferible', 'Al menos uno (tecnología, metodología, prototipo, servicio, proceso, software…).', { min: 4 }), largo('detalle', 'Detalle, usuario potencial y forma de transferencia', '', { min: 4 })],
  };

  let _n = 0;
  const uid = (p) => (p || 'x') + Date.now().toString(36) + (_n++).toString(36) + Math.floor(Math.random() * 1e4).toString(36);
  const fila = (campos) => { const o = { id: uid('r') }; campos.forEach((c) => { o[c.k] = ''; }); return o; };

  function nuevoPerfil() {
    const p = { ods: [], posgrados: [], labs: [], subSec: [] };
    Object.keys(F).forEach((k) => { p[k] = ''; });
    p.subtemas = [fila(LIST.subtema), fila(LIST.subtema)];
    p.etapas = [fila(LIST.etapa), fila(LIST.etapa), fila(LIST.etapa)];
    p.variables = [fila(LIST.variable)];
    p.articulos = [fila(LIST.articulo), fila(LIST.articulo)];
    p.divulgacion = [fila(LIST.divulgacion)];
    p.innovacion = [fila(LIST.innovacion)];
    return p;
  }
  const filaVacia = (nombre) => fila(LIST[nombre]);

  // Revisión del perfil. `S` es el estado completo; `v` valida un campo (inyectado: validarCampo del modelo).
  function revisar(S, validarCampo) {
    const E = [], A = [];
    const P = S.perfil || nuevoPerfil();
    const err = (paso, msg) => E.push({ paso, msg });
    const av = (paso, msg) => A.push({ paso, msg });
    const chk = (paso, k, rotulo) => {
      const d = F[k]; const e = validarCampo(d, P[k], Object.assign({}, S, { __fila: P }));
      if (e) err(paso, (rotulo || d.label) + ' — ' + e);
      else if (d.min && palabras(P[k]) < d.min) av(paso, (rotulo || d.label) + ': es muy breve (menos de ' + d.min + ' palabras); desarróllelo para que el evaluador pueda valorarlo.');
    };
    const cat = S.proyecto.categoria;

    // Paso 8: ficha del proyecto
    ['senescyt', 'carreraResp', 'problema', 'dominio', 'linea', 'sublinea', 'aval', 'avalJust', 'ambiental', 'ambientalTxt', 'creacion', 'creacionTxt',
      'metas', 'cineAmplio', 'cineDetallado', 'alcance', 'contraNombre', 'benefDir', 'benefInd', 'actID', 'actIDi', 'redNac', 'redInt'].forEach((k) => chk(8, k));
    if (!(P.ods || []).length) err(8, 'Objetivos de Desarrollo Sostenible — Marque al menos un ODS al que aporta el proyecto.');
    if (P.redNac === 'SI') { chk(8, 'redNacNombre'); chk(8, 'redNacDoc'); }
    if (P.redInt === 'SI') { chk(8, 'redIntNombre'); chk(8, 'redIntDoc'); }
    if (!(P.posgrados || []).length) av(8, 'No marcó programas de posgrado vinculados: se escribirá «No aplica».');
    if (!(P.labs || []).length) av(8, 'No marcó laboratorios u observatorios del CIITT: se escribirá «No aplica».');

    // Paso 9: propuesta
    ['resumen', 'claves', 'planteamiento', 'justificacion', 'tecnica', 'objGeneral', 'metodologia'].forEach((k) => chk(9, k));
    if (P.subtemas.length < 2) err(9, 'Marco teórico — Registre al menos 2 subtemas (fundamentos y estado del arte).');
    P.subtemas.forEach((x, i) => LIST.subtema.forEach((d) => { const e = validarCampo(d, x[d.k], {}); if (e) err(9, 'Subtema ' + (i + 1) + ': ' + d.label + ' — ' + e); else if (d.min && palabras(x[d.k]) < d.min) av(9, 'Subtema ' + (i + 1) + ': el contenido es muy breve.'); }));
    if (S.objetivos.length < 3) av(9, 'Objetivos específicos: el modelo prevé 3; tome los registrados en el paso 6 (' + S.objetivos.length + ').');
    if (!P.etapas.length) err(9, 'Marco metodológico — Registre al menos una etapa.');
    else if (P.etapas.length < 3) av(9, 'El modelo ejemplifica 3 etapas; revise si su metodología necesita más.');
    P.etapas.forEach((x, i) => LIST.etapa.forEach((d) => { const e = validarCampo(d, x[d.k], {}); if (e) err(9, 'Etapa ' + (i + 1) + ': ' + d.label + ' — ' + e); }));
    if (!P.variables.length) err(9, 'Operacionalización de variables — Registre al menos una variable.');
    P.variables.forEach((x, i) => LIST.variable.forEach((d) => { const e = validarCampo(d, x[d.k], {}); if (e) err(9, 'Variable ' + (i + 1) + ': ' + d.label + ' — ' + e); }));

    // Paso 10: impactos y resultados
    ['impSocial', 'impCientifico', 'impAmbiental', 'impEconomico', 'impPolitico', 'impOtro', 'etica', 'referencias'].forEach((k) => chk(10, k));
    P.articulos.forEach((x, i) => LIST.articulo.forEach((d) => { const e = validarCampo(d, x[d.k], {}); if (e) err(10, 'Artículo ' + (i + 1) + ': ' + d.label + ' — ' + e); }));
    if (P.articulos.length < 2) err(10, 'Artículos planificados — Se requieren al menos 2 artículos en revistas Q1 o Q2 (hay ' + P.articulos.length + ').');
    P.articulos.forEach((x, i) => { if (x.revistas && String(x.revistas).split(/[\n,;]+/).map((s) => s.trim()).filter(Boolean).length < 2) err(10, 'Artículo ' + (i + 1) + ': indique al menos dos revistas objetivo.'); });
    P.divulgacion.forEach((x, i) => LIST.divulgacion.forEach((d) => { const e = validarCampo(d, x[d.k], {}); if (e) err(10, 'Divulgación ' + (i + 1) + ': ' + d.label + ' — ' + e); }));
    if (!P.divulgacion.length) av(10, 'No registró actividades de divulgación científica.');
    const idi = /^I\+D\+i/.test(S.proyecto.tipo || '');
    if (!P.innovacion.length) { if (idi) err(10, 'Innovación y transferencia — El proyecto I+D+i necesita al menos un resultado transferible.'); else av(10, 'No registró componentes de innovación y transferencia.'); }
    P.innovacion.forEach((x, i) => LIST.innovacion.forEach((d) => { const e = validarCampo(d, x[d.k], {}); if (e) err(10, 'Innovación ' + (i + 1) + ': ' + d.label + ' — ' + e); }));
    if (cat === 'C' && !idi) err(10, 'La categoría C solo admite proyectos I+D+i.');
    return { errores: E, avisos: A };
  }

  return { F, LIST, DOMINIOS, CAMPOS_AMPLIOS, ALCANCES, SI_NO, SI_NA, lineasDe, sublineasDe, detalladosDe, nuevoPerfil, filaVacia, revisar, palabras };
});
