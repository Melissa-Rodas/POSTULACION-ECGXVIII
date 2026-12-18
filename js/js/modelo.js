/* Modelo de datos, reglas de las bases vigentes (XVIII Convocatoria) y revisión.
   No depende del navegador: se prueba en Node. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./validar'), require('./datos'), require('./perfil_modelo'));
  else root.MOD = factory(root.VAL, root.DATOS, root.PERFIL);
})(this, function (VAL, DATOS, PERFIL) {
  'use strict';

  // ---- Reglas de las bases (una sola vez, para no repetirlas en el código) ----
  const REGLAS = {
    cierre: '2027-01-11', cierreTexto: '11 de enero de 2027 a las 23h59',
    montoMax: 20000, minPrimerSemestre: 0.7, contraparteMin: 0.5, maxDocentes: 6, minAyudantes: 2, minTesistas: 1,
    topes: { talento: 0.30, pasajes: 0.20, capacitaciones: 0.10, subcontratos: 0.25, otros: 0.10 },
    duracionMeses: 24, mesesInvestigacion: 12, inicioSugerido: '2027-03-01',
  };
  const CATEGORIAS = {
    A: 'Categoría A: cooperación con alianzas estratégicas público/privadas (contraparte de al menos 50 %)',
    B: 'Categoría B: cooperación con universidad de excelencia mundial (sin contraparte económica)',
    C: 'Categoría C: retos empresariales (solo I+D+i, contraparte de al menos 50 %)',
  };
  const TIPOS = ['I+D (Investigación y Desarrollo)', 'I+D+i (Investigación, Desarrollo e Innovación)', 'I+V (Investigación con componente de Vinculación con la Sociedad)'];
  const SEDES = DATOS.sedes;
  const FACULTADES = Object.keys(DATOS.facultades);
  const coordinadorDe = (unidad) => DATOS.departamentos.find((d) => d.unidad === unidad) || null;
  const GRUPOS = DATOS.grupos;
  const CARGOS = ['Docente', 'Técnico de laboratorio', 'Técnico docente'];
  const DEDICACIONES = ['Tiempo completo', 'Medio tiempo'];
  const PARTICIPACIONES = ['Ayudante de investigación e innovación', 'Investigación formativa', 'Titulación'];
  const MESES = [['3', 'Trimestre 1 (meses 1 a 3)'], ['6', 'Trimestre 2 (meses 4 a 6)'], ['9', 'Trimestre 3 (meses 7 a 9)'], ['12', 'Trimestre 4 (meses 10 a 12)']];

  function paises() {
    try {
      const dn = new Intl.DisplayNames(['es'], { type: 'region' });
      const out = [];
      for (let a = 65; a <= 90; a++) for (let b = 65; b <= 90; b++) {
        const code = String.fromCharCode(a, b); const n = dn.of(code);
        if (n && n !== code) out.push(n);
      }
      const set = Array.from(new Set(out)).sort((x, y) => x.localeCompare(y, 'es'));
      return ['Ecuador'].concat(set.filter((p) => p !== 'Ecuador'));
    } catch (e) { return ['Ecuador', 'Argentina', 'Brasil', 'Chile', 'Colombia', 'España', 'Estados Unidos', 'México', 'Perú', 'Otro']; }
  }
  const PAISES = paises();

  // ---- Esquemas de campos (los usa la pantalla y la revisión) ----
  const sn = ['Sí', 'No'];
  const ESQ = {
    equipo: [
      { k: 'cedula', label: 'Cédula', tipo: 'text', val: 'cedula', ayuda: '10 dígitos, sin guiones ni espacios.', ph: '0102030405', max: 10, num: true },
      { k: 'apellidos', label: 'Apellidos', tipo: 'upper', val: 'nombre', ayuda: 'Ambos apellidos, como constan en la cédula. Se escriben en mayúsculas.' },
      { k: 'nombres', label: 'Nombres', tipo: 'upper', val: 'nombre', ayuda: 'Ambos nombres, como constan en la cédula.' },
      { k: 'correo', label: 'Correo institucional', tipo: 'text', val: 'correoInst', ayuda: 'Debe terminar en @ucacue.edu.ec.', ph: 'usuario@ucacue.edu.ec' },
      { k: 'telefono', label: 'Teléfono', tipo: 'text', val: 'telefono', ayuda: 'Celular (09XXXXXXXX) o fijo con código de área, sin espacios.', ph: '0987654321', max: 10, num: true },
      { k: 'sede', label: 'Matriz, sede o extensión', tipo: 'select', opciones: SEDES, req: true },
      { k: 'unidad', label: 'Unidad académica', tipo: 'select', opciones: FACULTADES, req: true, ayuda: 'Facultad o unidad a la que pertenece.' },
      { k: 'cargo', label: 'Cargo en el proyecto', tipo: 'select', opciones: CARGOS, req: true, ayuda: 'Los técnicos docentes no cuentan en el máximo de 6 docentes colaboradores.' },
      { k: 'dedicacion', label: 'Dedicación', tipo: 'select', opciones: DEDICACIONES, req: true },
      { k: 'grupo', label: 'Grupo de investigación', tipo: 'select', opciones: GRUPOS, req: true, ayuda: 'Elija su grupo de investigación; si no pertenece a ninguno, elija «NO APLICA».' },
    ],
    niveles: [['niv_tt', 'Técnico / tecnológico'], ['niv_grado', 'Grado'], ['niv_posgrado', 'Posgrado']],
    modalidades: [['mod_presencial', 'Presencial'], ['mod_semipresencial', 'Semipresencial'], ['mod_hibrida', 'Híbrida'], ['mod_dual', 'Dual'], ['mod_linea', 'En línea']],
    partUC: [
      { k: 'proyecto', label: 'Nombre del proyecto', tipo: 'text', val: 'requerido' },
      { k: 'institucion', label: 'Institución que lo financió', tipo: 'text', val: 'requerido' },
      { k: 'monto', label: 'Monto financiado (USD)', tipo: 'number', val: 'monto' },
      { k: 'inicio', label: 'Fecha de inicio', tipo: 'date', val: 'fecha' },
      { k: 'fin', label: 'Fecha de culminación', tipo: 'date', val: 'fecha' },
      { k: 'tipo', label: 'Su participación en ese proyecto', tipo: 'select', opciones: ['Director', 'Colaborador'], req: true },
    ],
    externo: [
      { k: 'cedula', label: 'Cédula o pasaporte', tipo: 'text', val: 'idExterno', ayuda: 'Solo letras y números, sin guiones ni espacios.' },
      { k: 'apellidos', label: 'Apellidos', tipo: 'upper', val: 'nombre' },
      { k: 'nombres', label: 'Nombres', tipo: 'upper', val: 'nombre' },
      { k: 'tipo', label: 'Tipo de colaborador', tipo: 'select', opciones: ['Investigador', 'Docente', 'Administrativo', 'Otro'], req: true },
      { k: 'institucion', label: 'Institución', tipo: 'text', val: 'requerido', ayuda: 'Nombre oficial completo, sin siglas.' },
      { k: 'pais', label: 'País de la institución', tipo: 'select', opciones: PAISES, req: true },
    ],
    pubExt: [
      { k: 'titulo', label: 'Título del artículo', tipo: 'text', val: 'requerido' },
      { k: 'revista', label: 'Revista', tipo: 'text', val: 'requerido' },
      { k: 'issn', label: 'ISSN', tipo: 'text', val: 'issn', ph: '1234-5678', ayuda: 'Formato 1234-5678.' },
      { k: 'volumen', label: 'Volumen', tipo: 'text', val: 'requerido' },
      { k: 'anio', label: 'Año', tipo: 'text', val: 'anio', ph: '2024', max: 4, num: true, ayuda: 'Últimos 5 años.' },
      { k: 'doi', label: 'DOI', tipo: 'text', val: 'doi', ph: '10.1016/j.xxxx.2023.01.001', ayuda: 'Sin https://doi.org/.' },
      { k: 'cuartil', label: 'Cuartil', tipo: 'select', opciones: ['Q1', 'Q2', 'Q3', 'Q4'], req: true },
    ],
    libro: [
      { k: 'titulo', label: 'Título del libro o capítulo', tipo: 'text', val: 'requerido' },
      { k: 'editorial', label: 'Editorial', tipo: 'text', val: 'requerido' },
      { k: 'isbn', label: 'ISBN', tipo: 'text', val: 'isbn', ayuda: '10 o 13 dígitos.' },
      { k: 'numero', label: 'Número de edición o capítulo', tipo: 'text', val: 'requerido' },
      { k: 'anio', label: 'Año', tipo: 'text', val: 'anio', max: 4, num: true, ayuda: 'Últimos 5 años.' },
      { k: 'pares', label: 'Revisión de pares', tipo: 'select', opciones: sn, req: true },
    ],
    proyExt: [
      { k: 'proyecto', label: 'Nombre del proyecto', tipo: 'text', val: 'requerido' },
      { k: 'institucion', label: 'Institución', tipo: 'text', val: 'requerido' },
      { k: 'monto', label: 'Monto financiado (USD)', tipo: 'number', val: 'monto' },
      { k: 'inicio', label: 'Fecha de inicio', tipo: 'date', val: 'fecha' },
      { k: 'fin', label: 'Fecha de culminación', tipo: 'date', val: 'fecha' },
    ],
    estudiante: [
      { k: 'cedula', label: 'Cédula', tipo: 'text', val: 'cedula', max: 10, num: true, ayuda: '10 dígitos, sin guiones.' },
      { k: 'apellidos', label: 'Apellidos', tipo: 'upper', val: 'nombre' },
      { k: 'nombres', label: 'Nombres', tipo: 'upper', val: 'nombre' },
      { k: 'correo', label: 'Correo institucional', tipo: 'text', val: 'correoInst', ph: 'usuario@ucacue.edu.ec' },
      { k: 'telefono', label: 'Teléfono', tipo: 'text', val: 'telefono', max: 10, num: true },
      { k: 'sede', label: 'Matriz, sede o extensión', tipo: 'select', opciones: SEDES, req: true },
      { k: 'unidad', label: 'Unidad académica', tipo: 'select', opciones: FACULTADES, req: true },
      { k: 'nivel', label: 'Pregrado o posgrado', tipo: 'select', opciones: ['PREGRADO', 'POSGRADO'], req: true },
      { k: 'carrera', label: 'Carrera o programa', tipo: 'select', req: true, opcionesFn: (f) => (f.nivel === 'POSGRADO' ? (DATOS.posgrados[f.unidad] || []) : (DATOS.facultades[f.unidad] || [])), ayuda: 'Primero elija la unidad académica y si es pregrado o posgrado; la lista se ajusta sola.' },
      { k: 'participacion', label: 'Tipo de participación', tipo: 'select', opciones: PARTICIPACIONES, req: true, ayuda: 'Los ayudantes de investigación deben ser de grado. «Investigación formativa» no cuenta para los mínimos.' },
    ],
  };

  // Rubros del presupuesto (Anexo 1-B). Las ayudas resumen las restricciones de la sección 8 de las bases.
  const act = { k: 'actividad', label: 'Actividad (del paso 6)', tipo: 'actividad', req: true };
  const mes = { k: 'mes', label: 'Trimestre en que se ejecuta', tipo: 'select', opcionesPares: MESES, req: true, ayuda: 'Define en qué trimestre del Año 1 se planifica el gasto. Se llena solo el presupuesto condensado (Anexo 1-C).' };
  const RUB = [
    { k: 'externos', num: 1, nombre: 'Fondos externos', ayuda: 'Aporte monetario de la contraparte. Se usa según lo declarado en la carta compromiso o el convenio. Solo para categorías A y C.', soloCat: ['A', 'C'], precio: 'valor',
      campos: [act, { k: 'descripcion', label: 'Descripción', tipo: 'text', val: 'requerido' }, { k: 'valor', label: 'Valor (USD)', tipo: 'number', val: 'montoPositivo' }, mes] },
    { k: 'talento', num: 2, nombre: 'Talento humano', ayuda: 'Honorarios de técnicos de laboratorio o de campo que no estén disponibles en la institución. No se paga bonificaciones o semejantes. Tope: 30 % del monto total efectivo.', precio: 'precio',
      campos: [act, { k: 'descripcion', label: 'Descripción', tipo: 'text', val: 'requerido' }, { k: 'tipo', label: 'Tipo', tipo: 'text', val: 'requerido', ph: 'Honorarios' }, { k: 'precio', label: 'Precio (USD)', tipo: 'number', val: 'montoPositivo' }, mes] },
    { k: 'pasajes', num: 3, nombre: 'Pasajes y subsistencias', ayuda: 'Viáticos y movilización de miembros de la UC para actividades del proyecto. No se aplica a congresos ni simposios; sí a estancias de investigación necesarias. Tope: 20 %.', precio: 'costo',
      campos: [act, { k: 'personas', label: 'Nombre de las personas (miembros UC)', tipo: 'personaUC', req: true }, { k: 'dias', label: 'Duración (días)', tipo: 'number', val: 'entero' }, { k: 'lugar', label: 'Lugar', tipo: 'text', val: 'requerido' }, { k: 'costo', label: 'Costo (USD)', tipo: 'number', val: 'montoPositivo' }, mes] },
    { k: 'capacitaciones', num: 4, nombre: 'Capacitaciones', ayuda: 'Capacitaciones de alto nivel, en instituciones de excelencia y con relación estrecha con el proyecto. Solo para participantes del equipo que son miembros de la UC. Tope: 10 %.', precio: 'costo',
      campos: [{ k: 'capacitacion', label: 'Capacitación', tipo: 'text', val: 'requerido' }, { k: 'asistente', label: 'Asistente (miembro UC)', tipo: 'personaUC', req: true }, { k: 'duracion', label: 'Duración', tipo: 'text', val: 'requerido', ph: '40 horas' }, { k: 'lugar', label: 'Lugar', tipo: 'text', val: 'requerido' }, { k: 'costo', label: 'Costo (USD)', tipo: 'number', val: 'montoPositivo' }, mes] },
    { k: 'equipos', num: 5, nombre: 'Equipos', ayuda: 'Equipos e instrumentos necesarios para actividades fundamentales y que no existan en el CIITT u otras dependencias universitarias. Ingrese el precio total (cantidad × precio unitario).', precio: 'precio',
      campos: [{ k: 'equipo', label: 'Equipo', tipo: 'text', val: 'requerido' }, { k: 'descripcion', label: 'Descripción', tipo: 'text', val: 'requerido' }, { k: 'cantidad', label: 'Cantidad', tipo: 'number', val: 'entero' }, { k: 'precio', label: 'Precio total (USD)', tipo: 'number', val: 'montoPositivo' }, mes] },
    { k: 'bibliografia', num: 6, nombre: 'Recursos bibliográficos y software', ayuda: 'Bibliografía especializada, software y licencias indispensables. No debe repetir existencias institucionales.', precio: 'precio',
      campos: [{ k: 'item', label: 'Libro, revista, base de datos o software', tipo: 'text', val: 'requerido' }, { k: 'descripcion', label: 'Descripción', tipo: 'text', val: 'requerido' }, { k: 'cantidad', label: 'Cantidad', tipo: 'number', val: 'entero' }, { k: 'precio', label: 'Precio total (USD)', tipo: 'number', val: 'montoPositivo' }, mes] },
    { k: 'materiales', num: 7, nombre: 'Materiales y suministros', ayuda: 'Reactivos, materiales y suministros necesarios para la ejecución del proyecto.', precio: 'precio',
      campos: [{ k: 'material', label: 'Material o suministro', tipo: 'text', val: 'requerido' }, { k: 'cantidad', label: 'Cantidad', tipo: 'number', val: 'entero' }, { k: 'precio', label: 'Precio total (USD)', tipo: 'number', val: 'montoPositivo' }, mes] },
    { k: 'subcontratos', num: 8, nombre: 'Subcontratos y servicios', ayuda: 'Comités de ética, avales ministeriales, análisis y pruebas especializadas, asesoría, estudios y diseño, apoyo no especializado temporal. Tope: 25 %.', precio: 'precio',
      campos: [act, { k: 'descripcion', label: 'Descripción', tipo: 'text', val: 'requerido' }, { k: 'tipo', label: 'Tipo', tipo: 'text', val: 'requerido', ph: 'Servicio de laboratorio' }, { k: 'precio', label: 'Precio (USD)', tipo: 'number', val: 'montoPositivo' }, mes] },
    { k: 'otros', num: 9, nombre: 'Otro tipo de gastos', ayuda: 'Componentes no especificados antes, absolutamente necesarios y que no existan en la institución; también variaciones de precios. Tope: 10 %. No se financian gastos suntuarios, multas, intereses ni costos sin respaldo técnico.', precio: 'precio',
      campos: [act, { k: 'descripcion', label: 'Descripción', tipo: 'text', val: 'requerido' }, { k: 'precio', label: 'Precio (USD)', tipo: 'number', val: 'montoPositivo' }, mes] },
  ];

  let _id = 0;
  const uid = (p) => (p || 'x') + Date.now().toString(36) + (_id++).toString(36) + Math.floor(Math.random() * 1e4).toString(36);

  function nuevoEstado() {
    return {
      v: 1,
      proyecto: { titulo: '', categoria: '', tipo: '', unidad: '', inicio: REGLAS.inicioSugerido },
      equipoUC: [{ id: uid('p'), tipo: 'Director', cargo: 'Docente' }],
      partUC: [], externos: [], pubExt: [], libros: [], proyExt: [], estudiantes: [],
      objetivos: [{ id: uid('o'), nombre: '', actividades: [{ id: uid('a'), nombre: '', ini1: '', fin1: '', resp: [], entregable: '' }] }],
      pres: {}, contraparte: { rubros: {}, valorado: '' }, confirma: false,
      perfil: PERFIL.nuevoPerfil(),
    };
  }

  // ---- Utilidades ----
  const num = (x) => { const n = Number(x); return isFinite(n) ? n : 0; };
  const personaNombre = (p) => [p.apellidos, p.nombres].filter(Boolean).join(' ').trim();
  function buscarPersona(S, id) {
    return S.equipoUC.concat(S.externos, S.estudiantes).find((p) => p.id === id);
  }
  function etiquetaActividades(S) {
    const m = {}; const lista = [];
    S.objetivos.forEach((o, i) => o.actividades.forEach((a, j) => {
      const e = 'Actividad ' + (i + 1) + '.' + (j + 1) + ' ' + (a.nombre || '').trim();
      m[a.id] = e.trim(); lista.push([a.id, e.trim()]);
    }));
    return { mapa: m, lista };
  }
  const aFecha = (s) => (s ? new Date(s + 'T12:00:00') : '');
  function sumarMeses(iso, n) { const d = new Date(iso + 'T12:00:00'); d.setMonth(d.getMonth() + n); return d; }
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

  // ---- Presupuesto ----
  function calcPres(S) {
    const r = { sub: {}, total: 0, uc: 0, porMes: { 3: 0, 6: 0, 9: 0, 12: 0 }, cpMon: 0, efectivo: 0, pct: {}, pct6: 0 };
    RUB.forEach((R) => {
      const lineas = (S.pres[R.k] || []);
      r.sub[R.k] = lineas.reduce((s, l) => s + num(l[R.precio]), 0);
      if (R.k !== 'externos') {
        lineas.forEach((l) => { const m = String(l.mes || ''); if (r.porMes[m] !== undefined) r.porMes[m] += num(l[R.precio]); });
        r.uc += r.sub[R.k];
      }
    });
    const cpRub = Object.keys(S.contraparte.rubros || {}).reduce((s, k) => s + num(S.contraparte.rubros[k]), 0);
    r.cpRub = cpRub;
    r.cpMon = r.sub.externos + cpRub;
    r.efectivo = r.uc + r.cpMon;
    r.pct6 = r.uc ? (r.porMes[3] + r.porMes[6]) / r.uc : 0;
    Object.keys(REGLAS.topes).forEach((k) => { r.pct[k] = r.efectivo ? (r.sub[k] + num((S.contraparte.rubros || {})[k])) / r.efectivo : 0; });
    r.valorado = num(S.contraparte.valorado);
    r.contraEfectiva = r.cpMon + r.valorado;
    r.ratioContra = r.uc ? r.contraEfectiva / r.uc : 0;
    return r;
  }

  // ---- Validación de un campo según su esquema ----
  function validarCampo(def, valor, S) {
    if (def.tipo === 'select' || def.tipo === 'actividad' || def.tipo === 'personaUC') {
      const vac = valor === undefined || valor === null || String(valor).trim() === '';
      if (def.req && vac) return 'Seleccione una opción.';
      if (!vac && def.tipo === 'select') {
        const ops = def.opcionesFn ? def.opcionesFn(S && S.__fila || {}, S) : def.opciones;
        const val = ops ? ops : (def.opcionesPares ? def.opcionesPares.map((p) => p[0]) : null);
        if (val && val.indexOf(String(valor)) < 0) return 'Elija una opción de la lista.';
      }
    }
    if (def.fn) { const e = def.fn(valor, S); if (e) return e; }
    if (def.val && VAL[def.val]) { const e = VAL[def.val](valor); if (e) return e; }
    return '';
  }
  function validarFila(esq, fila, S) {
    const errs = {};
    const ctx = Object.assign({}, S || {}, { __fila: fila });
    esq.forEach((d) => { const e = validarCampo(d, fila[d.k], ctx); if (e) errs[d.k] = e; });
    return errs;
  }

  // ---- Revisión integral: bloqueantes y avisos ----
  function revisar(S) {
    const E = [], A = [];
    const err = (paso, msg) => E.push({ paso, msg });
    const av = (paso, msg) => A.push({ paso, msg });
    const P = S.proyecto;
    const hoy = new Date();

    // Paso 1: proyecto
    if (!P.titulo || P.titulo.trim().length < 15) err(1, 'Escriba el título del proyecto (claro y específico).');
    if (!P.categoria) err(1, 'Elija la categoría del proyecto (A, B o C).');
    if (!P.tipo) err(1, 'Elija el tipo de proyecto.');
    else if (P.categoria === 'C' && !/^I\+D\+i/.test(P.tipo)) err(1, 'En la categoría C solo se admite I+D+i.');
    if (!P.unidad) err(1, 'Seleccione la facultad o unidad académica a la que se ancla el proyecto.');
    if (!P.inicio || VAL.fecha(P.inicio)) err(1, 'Indique la fecha estimada de inicio del proyecto.');

    // Paso 2: equipo UC
    const dir = S.equipoUC.filter((p) => p.tipo === 'Director');
    if (dir.length !== 1) err(2, 'Debe haber exactamente un director del proyecto.');
    S.equipoUC.forEach((p, i) => {
      const etq = p.tipo === 'Director' ? 'Director' : 'Integrante ' + i + ' del equipo UC';
      const ee = validarFila(ESQ.equipo, p, S);
      Object.keys(ee).forEach((k) => err(2, etq + ': ' + ESQ.equipo.find((d) => d.k === k).label + ' — ' + ee[k]));
      if (p.tipo === 'Director' && p.dedicacion && p.dedicacion !== 'Tiempo completo') err(2, 'Director: debe ser docente a tiempo completo (requisito del reglamento).');
      if (p.cargo === 'Docente') {
        if (!ESQ.niveles.some(([k]) => p[k])) err(2, etq + ': marque al menos un nivel en que imparte docencia.');
        if (!ESQ.modalidades.some(([k]) => p[k])) err(2, etq + ': marque al menos una modalidad de estudio.');
      }
      if (!p.grupo) av(2, etq + ': no indicó grupo de investigación.');
    });
    const ced = S.equipoUC.map((p) => p.cedula).filter(Boolean);
    if (new Set(ced).size !== ced.length) err(2, 'Hay una cédula repetida en el equipo UC.');
    const docColab = S.equipoUC.filter((p) => p.tipo === 'Colaborador' && p.cargo === 'Docente').length;
    if (docColab > REGLAS.maxDocentes) err(2, 'Máximo ' + REGLAS.maxDocentes + ' docentes colaboradores (hay ' + docColab + ').');
    if (dir[0] && dir[0].cargo !== 'Docente') err(2, 'El director del proyecto debe ser docente de la Universidad.');

    // Paso 3: participación previa
    S.partUC.forEach((x, i) => {
      if (!x.personaId) err(3, 'Proyecto previo ' + (i + 1) + ': seleccione la persona.');
      const ee = validarFila(ESQ.partUC, x, S);
      Object.keys(ee).forEach((k) => err(3, 'Proyecto previo ' + (i + 1) + ': ' + ESQ.partUC.find((d) => d.k === k).label + ' — ' + ee[k]));
      if (x.inicio && x.fin && x.fin < x.inicio) err(3, 'Proyecto previo ' + (i + 1) + ': la fecha de culminación es anterior a la de inicio.');
      if (x.fin && Date.parse(x.fin) < Date.UTC(hoy.getFullYear() - 5, hoy.getMonth(), hoy.getDate())) err(3, 'Proyecto previo ' + (i + 1) + ': solo se declaran los últimos 5 años.');
    });
    if (S.equipoUC.length && !S.partUC.some((x) => dir[0] && x.personaId === dir[0].id)) av(3, 'No registró proyectos previos del director (se solicita incluirlo, solo de los últimos 5 años). Si no tiene, déjelo así.');

    // Paso 4: externos
    S.externos.forEach((p, i) => {
      const ee = validarFila(ESQ.externo, p, S);
      Object.keys(ee).forEach((k) => err(4, 'Colaborador externo ' + (i + 1) + ': ' + ESQ.externo.find((d) => d.k === k).label + ' — ' + ee[k]));
    });
    const refs = [['pubExt', 'pubExt', 'Publicación'], ['libros', 'libro', 'Libro'], ['proyExt', 'proyExt', 'Proyecto externo']];
    refs.forEach(([lst, esq, nom]) => S[lst].forEach((x, i) => {
      if (!x.personaId) err(4, nom + ' ' + (i + 1) + ': seleccione al colaborador externo.');
      const ee = validarFila(ESQ[esq], x, S);
      Object.keys(ee).forEach((k) => err(4, nom + ' ' + (i + 1) + ': ' + ESQ[esq].find((d) => d.k === k).label + ' — ' + ee[k]));
      if (lst === 'proyExt' && x.inicio && x.fin && x.fin < x.inicio) err(4, nom + ' ' + (i + 1) + ': la fecha de culminación es anterior a la de inicio.');
    }));
    if (P.categoria === 'B' && S.externos.length === 0) av(4, 'En la categoría B conviene registrar al investigador de la universidad socia como colaborador externo.');

    // Paso 5: estudiantes
    S.estudiantes.forEach((p, i) => {
      const ee = validarFila(ESQ.estudiante, p, S);
      Object.keys(ee).forEach((k) => err(5, 'Estudiante ' + (i + 1) + ': ' + ESQ.estudiante.find((d) => d.k === k).label + ' — ' + ee[k]));
      if (/^Ayudante/.test(p.participacion || '') && p.nivel === 'POSGRADO') err(5, 'Estudiante ' + (i + 1) + ': los ayudantes de investigación deben ser de grado.');
    });
    const ayud = S.estudiantes.filter((p) => /^Ayudante/.test(p.participacion || '') && p.nivel === 'PREGRADO').length;
    const tes = S.estudiantes.filter((p) => p.participacion === 'Titulación').length;
    if (ayud < REGLAS.minAyudantes) err(5, 'Se requieren al menos ' + REGLAS.minAyudantes + ' ayudantes de investigación de grado (registrados: ' + ayud + ').');
    if (tes < REGLAS.minTesistas) err(5, 'Se requiere al menos ' + REGLAS.minTesistas + ' tesista de grado o posgrado (registrados: ' + tes + ').');
    const ced2 = S.estudiantes.map((p) => p.cedula).filter(Boolean);
    if (new Set(ced2).size !== ced2.length) err(5, 'Hay una cédula repetida entre los estudiantes.');

    // Paso 6: actividades
    const ini = P.inicio && !VAL.fecha(P.inicio) ? P.inicio : null;
    const fin12 = ini ? iso(sumarMeses(ini, REGLAS.mesesInvestigacion)) : null;
    if (S.objetivos.length < 3) av(6, 'El modelo del perfil usa 3 objetivos específicos. Considere registrar al menos 3.');
    const resp = new Set();
    S.objetivos.forEach((o, i) => {
      if (!o.nombre || o.nombre.trim().length < 10) err(6, 'Objetivo específico ' + (i + 1) + ': redáctelo (verbo en infinitivo, medible).');
      if (!o.actividades.length) err(6, 'Objetivo específico ' + (i + 1) + ': registre al menos una actividad.');
      o.actividades.forEach((a, j) => {
        const e = 'Actividad ' + (i + 1) + '.' + (j + 1);
        if (!a.nombre || a.nombre.trim().length < 5) err(6, e + ': describa la actividad.');
        if (VAL.fecha(a.ini1) || VAL.fecha(a.fin1)) err(6, e + ': indique fecha de inicio y de fin.');
        else {
          if (a.fin1 < a.ini1) err(6, e + ': la fecha de fin es anterior a la de inicio.');
          if (ini && (a.ini1 < ini || a.fin1 >= fin12)) err(6, e + ': las actividades del Año 1 deben estar entre ' + ini + ' y ' + iso(new Date(new Date(fin12 + 'T12:00:00').getTime() - 86400000)) + ' (12 meses desde el inicio).');
        }
        if (!(a.resp || []).length) err(6, e + ': asigne al menos un encargado.');
        (a.resp || []).forEach((r) => resp.add(r));
        if (!a.entregable || a.entregable.trim().length < 3) err(6, e + ': toda actividad debe tener al menos un entregable.');
      });
    });
    S.equipoUC.concat(S.externos).forEach((p) => { if (!resp.has(p.id) && personaNombre(p)) av(6, personaNombre(p) + ' no está a cargo de ninguna actividad (cada miembro debería encargarse de al menos una).'); });

    // Paso 7: presupuesto
    const lab = etiquetaActividades(S);
    RUB.forEach((R) => {
      (S.pres[R.k] || []).forEach((l, i) => {
        const e = R.nombre + ', renglón ' + (i + 1);
        const ee = validarFila(R.campos, l, S);
        Object.keys(ee).forEach((k) => err(7, e + ': ' + R.campos.find((d) => d.k === k).label + ' — ' + ee[k]));
        if (l.actividad && !lab.mapa[l.actividad]) err(7, e + ': la actividad elegida ya no existe; vuelva a elegirla.');
      });
    });
    const c = calcPres(S);
    if (c.uc > REGLAS.montoMax) err(7, 'El monto solicitado a la UCACUE (USD ' + c.uc.toFixed(2) + ') supera el máximo de USD ' + REGLAS.montoMax.toLocaleString('es-EC') + '.');
    if (c.uc === 0) err(7, 'Aún no hay presupuesto solicitado a la UCACUE.');
    else if (c.pct6 < REGLAS.minPrimerSemestre) err(7, 'Al menos el 70 % del presupuesto debe planificarse en los primeros 6 meses (hoy: ' + (c.pct6 * 100).toFixed(1) + ' %).');
    Object.keys(REGLAS.topes).forEach((k) => {
      if (c.efectivo && c.pct[k] > REGLAS.topes[k] + 1e-9) {
        const nombre = RUB.find((r) => r.k === k).nombre;
        err(7, nombre + ' excede el tope de ' + (REGLAS.topes[k] * 100) + ' % del monto total efectivo (hoy: ' + (c.pct[k] * 100).toFixed(1) + ' %).');
      }
    });
    if (P.categoria === 'A' || P.categoria === 'C') {
      if (c.uc && c.ratioContra < REGLAS.contraparteMin) err(7, 'La contraparte efectiva (monetaria + valorada) debe ser al menos el 50 % del monto solicitado a la UCACUE (hoy: ' + (c.ratioContra * 100).toFixed(1) + ' %).');
    }
    if (P.categoria === 'B' && (c.cpMon > 0 || c.valorado > 0)) av(7, 'En la categoría B no se exige contraparte económica; revise si los valores de contraparte corresponden.');
    if (P.categoria === 'B' && (S.pres.externos || []).length) err(7, 'La categoría B no usa fondos externos: elimine ese rubro.');

    // Pasos 9 a 11: perfil del proyecto
    if (S.perfil) { const pr = PERFIL.revisar(S, validarCampo); pr.errores.forEach((x) => E.push(x)); pr.avisos.forEach((x) => A.push(x)); }

    // Borde: fecha de cierre
    if (hoy > new Date(REGLAS.cierre + 'T23:59:00')) av(0, 'La convocatoria cerró el ' + REGLAS.cierreTexto + '.');
    return { errores: E, avisos: A, calc: c, etiquetas: lab };
  }

  // ---- Conversión al modelo que usan los generadores de Excel ----
  function aDatosAnexos(S) {
    const lab = etiquetaActividades(S);
    const orden = S.equipoUC.slice().sort((a, b) => (a.tipo === 'Director' ? -1 : 0) - (b.tipo === 'Director' ? -1 : 0));
    const persona = (id) => buscarPersona(S, id) || {};
    const ref = (x) => { const p = persona(x.personaId); return { cedula: p.cedula, apellidos: p.apellidos, nombres: p.nombres }; };
    const d = {
      titulo: S.proyecto.titulo.trim(), categoria: S.proyecto.categoria,
      director: { cedula: (orden[0] || {}).cedula, apellidos: (orden[0] || {}).apellidos, nombres: (orden[0] || {}).nombres },
      equipoUC: orden.map((p) => ({ cedula: p.cedula, apellidos: p.apellidos, nombres: p.nombres, correo: (p.correo || '').trim().toLowerCase(), telefono: String(p.telefono || '').replace(/[\s-]/g, ''), tipo: p.tipo, sede: p.sede, unidad: p.unidad, cargo: p.cargo, dedicacion: p.dedicacion, grupo: p.grupo || '',
        niveles: { tt: !!p.niv_tt, grado: !!p.niv_grado, posgrado: !!p.niv_posgrado },
        modalidades: { presencial: !!p.mod_presencial, semipresencial: !!p.mod_semipresencial, hibrida: !!p.mod_hibrida, dual: !!p.mod_dual, linea: !!p.mod_linea } })),
      partUC: S.partUC.map((x) => Object.assign(ref(x), { proyecto: x.proyecto, institucion: x.institucion, monto: x.monto, inicio: aFecha(x.inicio), fin: aFecha(x.fin), tipo: x.tipo })),
      externos: S.externos.map((p) => ({ cedula: p.cedula, apellidos: p.apellidos, nombres: p.nombres, tipo: p.tipo, institucion: p.institucion, pais: p.pais })),
      pubExt: S.pubExt.map((x) => Object.assign(ref(x), { titulo: x.titulo, revista: x.revista, issn: x.issn, volumen: x.volumen, anio: Number(x.anio), doi: x.doi, cuartil: x.cuartil })),
      libros: S.libros.map((x) => Object.assign(ref(x), { titulo: x.titulo, editorial: x.editorial, isbn: x.isbn, numero: x.numero, anio: Number(x.anio), pares: x.pares })),
      proyExt: S.proyExt.map((x) => Object.assign(ref(x), { proyecto: x.proyecto, institucion: x.institucion, monto: x.monto, inicio: aFecha(x.inicio), fin: aFecha(x.fin) })),
      estudiantes: S.estudiantes.map((p) => ({ cedula: p.cedula, apellidos: p.apellidos, nombres: p.nombres, correo: (p.correo || '').trim().toLowerCase(), telefono: String(p.telefono || '').replace(/[\s-]/g, ''), sede: p.sede, unidad: p.unidad, carrera: p.carrera, nivel: p.nivel, participacion: p.participacion })),
      objetivos: S.objetivos.map((o) => ({ nombre: o.nombre.trim(), actividades: o.actividades.map((a) => ({ nombre: a.nombre.trim(), ini1: aFecha(a.ini1), fin1: aFecha(a.fin1), responsables: (a.resp || []).map((id) => personaNombre(persona(id))).filter(Boolean).join('; '), entregable: a.entregable.trim() })) })),
      presupuesto: {}, contraparteRubros: {}, aporteValorado: num(S.contraparte.valorado),
    };
    RUB.forEach((R) => {
      d.presupuesto[R.k] = (S.pres[R.k] || []).map((l) => {
        const o = {};
        R.campos.forEach((c) => {
          let v = l[c.k];
          if (c.tipo === 'actividad') v = lab.mapa[v] || '';
          else if (c.tipo === 'personaUC') v = personaNombre(persona(v));
          else if (c.tipo === 'number') v = v === '' || v === undefined ? '' : Number(v);
          else if (c.k === 'mes') v = Number(v);
          o[c.k] = v;
        });
        return o;
      });
    });
    Object.keys(S.contraparte.rubros || {}).forEach((k) => (d.contraparteRubros[k] = num(S.contraparte.rubros[k])));
    return d;
  }

  function nombreBase(S) {
    const dir = S.equipoUC.find((p) => p.tipo === 'Director') || {};
    const ap = (dir.apellidos || 'Director').split(' ')[0];
    return ('ECG_' + ap).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9_-]/g, '');
  }

  return { PERFIL, REGLAS, CATEGORIAS, TIPOS, ESQ, RUB, MESES, PAISES, SEDES, FACULTADES, GRUPOS, CARGOS, DEDICACIONES, PARTICIPACIONES, coordinadorDe,
    nuevoEstado, uid, calcPres, validarCampo, validarFila, revisar, aDatosAnexos, etiquetaActividades, buscarPersona, personaNombre, nombreBase, iso, sumarMeses, num };
});
