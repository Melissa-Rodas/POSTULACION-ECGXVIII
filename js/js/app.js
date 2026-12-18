/* Asistente de postulación: pantallas, validación en pantalla y generación de los Anexos 1 y 2. */
(function () {
  'use strict';
  const M = window.MOD, V = window.VAL, ESQ = M.ESQ, CFG = window.CONFIG || {};
  const DATOS = window.DATOS;
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CLAVE = 'ecg18_borrador_v1';
  const PASOS = ['Proyecto', 'Equipo UC', 'Proyectos previos', 'Colaboradores externos', 'Estudiantes', 'Actividades', 'Presupuesto', 'Ficha del proyecto', 'Propuesta', 'Impactos y resultados', 'Revisión y descarga'];

  let S = cargarLocal() || M.nuevoEstado();
  let paso = 0;
  const visitados = new Set([0]);
  const tocados = {};
  let REG = {}, regN = 0, timerGuardar = null;

  // ---------- Estado ----------
  const partes = (p) => p.split('.');
  function get(path) { return partes(path).reduce((o, k) => (o === undefined || o === null ? undefined : o[k]), S); }
  function set(path, val) {
    const ps = partes(path); let o = S;
    for (let i = 0; i < ps.length - 1; i++) { if (o[ps[i]] === undefined) o[ps[i]] = {}; o = o[ps[i]]; }
    o[ps[ps.length - 1]] = val;
  }
  function cargarLocal() {
    try { const j = localStorage.getItem(CLAVE); if (!j) return null; return fusionar(JSON.parse(j)); } catch (e) { return null; }
  }
  function fusionar(o) {
    const base = M.nuevoEstado();
    if (!o || typeof o !== 'object' || o.v !== 1) throw new Error('Archivo de borrador no válido');
    const r = Object.assign(base, o);
    r.proyecto = Object.assign(base.proyecto, o.proyecto || {});
    r.contraparte = Object.assign(base.contraparte, o.contraparte || {});
    if (!r.equipoUC || !r.equipoUC.length) r.equipoUC = base.equipoUC;
    if (!r.objetivos || !r.objetivos.length) r.objetivos = base.objetivos;
    r.perfil = Object.assign(base.perfil, o.perfil || {});
    return r;
  }
  function guardarLocal() {
    clearTimeout(timerGuardar);
    timerGuardar = setTimeout(() => {
      try { localStorage.setItem(CLAVE, JSON.stringify(S)); const h = new Date(); $('#btnGuardado').textContent = 'Borrador guardado en este navegador a las ' + h.toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' }); } catch (e) { $('#btnGuardado').textContent = 'No se pudo guardar en este navegador: descargue el borrador.'; }
    }, 400);
  }

  // ---------- Controles ----------
  function etiquetaOpcion(o) { return Array.isArray(o) ? o : [o, o]; }
  function listaPersonasUC() {
    return S.equipoUC.concat(S.estudiantes).filter((p) => M.personaNombre(p)).map((p) => [p.id, M.personaNombre(p)]);
  }
  function campo(def, fila, base, extra) {
    extra = extra || {};
    const path = base + '.' + def.k, id = 'f' + (regN++);
    REG[id] = { def, base, path };
    let val = fila[def.k]; if (val === undefined || val === null) val = '';
    const err = tocados[path] ? M.validarCampo(def, val, Object.assign({ __fila: fila }, S)) : '';
    const dis = extra.deshabilitado ? ' disabled' : '';
    const at = ' id="' + id + '" data-id="' + id + '" data-path="' + path + '"' + dis;
    let ctl = '';
    if (def.tipo === 'select' || def.tipo === 'actividad' || def.tipo === 'personaUC') {
      let ops;
      if (def.tipo === 'actividad') ops = M.etiquetaActividades(S).lista;
      else if (def.tipo === 'personaUC') ops = listaPersonasUC();
      else if (def.opcionesPares) ops = def.opcionesPares;
      else ops = (def.opcionesFn ? def.opcionesFn(fila, S) : def.opciones).map((o) => [o, o]);
      ctl = '<select' + at + '><option value="">Seleccione…</option>' + ops.map((o) => '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(val) ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>';
    } else if (def.tipo === 'textarea') {
      const nw = String(val).trim() ? String(val).trim().split(/\s+/).length : 0;
      ctl = '<textarea' + at + ' rows="' + (def.rows || 4) + '">' + esc(val) + '</textarea>' + (def.max || def.min ? '<div class="cont" id="w-' + id + '">' + nw + ' palabras' + (def.max ? ' (máximo ' + def.max + ')' : '') + '</div>' : '');
    } else if (def.tipo === 'date') {
      ctl = '<input type="date"' + at + ' value="' + esc(val) + '"' + (extra.min ? ' min="' + extra.min + '"' : '') + (extra.max ? ' max="' + extra.max + '"' : '') + '>';
    } else if (def.tipo === 'number') {
      const entero = def.val === 'entero';
      ctl = '<input type="number"' + at + ' value="' + esc(val) + '" min="0" step="' + (entero ? '1' : '0.01') + '" inputmode="decimal">';
    } else {
      ctl = '<input type="text"' + at + ' value="' + esc(val) + '"' + (def.max ? ' maxlength="' + def.max + '"' : '') + (def.ph ? ' placeholder="' + esc(def.ph) + '"' : '') + (def.num ? ' inputmode="numeric"' : '') + ' autocomplete="off">';
    }
    return '<div class="campo' + (err ? ' invalido' : '') + (extra.ancho ? ' ancho' : '') + '" id="c-' + id + '"><label for="' + id + '">' + esc(def.label) + (def.opt ? ' <span class="ayuda">(opcional)</span>' : ' <span class="req">*</span>') + '</label>' +
      (def.ayuda ? '<div class="ayuda">' + esc(def.ayuda) + '</div>' : '') + ctl + '<div class="error" id="e-' + id + '">' + esc(err) + '</div></div>';
  }
  function casilla(path, texto, marcado) {
    return '<label><input type="checkbox" data-ck="' + path + '"' + (marcado ? ' checked' : '') + '> ' + esc(texto) + '</label>';
  }
  function marcar(id) {
    const r = REG[id]; if (!r) return;
    const fila = get(r.base) || {};
    const e = M.validarCampo(r.def, get(r.path), Object.assign({ __fila: fila }, S));
    const c = document.getElementById('c-' + id), er = document.getElementById('e-' + id);
    if (!c) return;
    c.classList.toggle('invalido', !!e); er.textContent = e;
  }

  // ---------- Pantallas ----------
  function pantallaProyecto() {
    const P = S.proyecto; const reg = M.REGLAS;
    const coord = M.coordinadorDe(P.unidad);
    const campoTxt = (def, val) => campo(def, { [def.k]: val }, 'proyecto', { ancho: true });
    let h = '<h2>1. Su proyecto</h2><p class="intro">Responda en orden. Cada campo explica qué se espera y le avisa si el formato no es correcto. Al final se generan los Anexos 1 y 2 ya completos.</p>';
    h += '<div class="caja info"><b>Antes de empezar, tenga a mano:</b> cédulas y correos institucionales de todo el equipo UC y de los estudiantes, datos de los colaboradores externos y el presupuesto estimado. Puede cerrar la página y continuar luego: el avance se guarda en este navegador, y en «Revisión y descarga» puede bajar un borrador.</div>';
    h += '<div class="caja aviso"><b>Plazo:</b> la convocatoria cierra el ' + esc(reg.cierreTexto) + '. Este asistente no guarda sus datos en ningún servidor: lo que usted genera se descarga en su equipo y se entrega por el formulario de recepción.</div>';
    h += '<div class="grid">';
    h += campo({ k: 'titulo', label: 'Título del proyecto', tipo: 'textarea', val: 'requerido', max: 300, ayuda: 'Claro y específico: debe reflejar el problema y el resultado esperado. No use siglas sin explicar.' }, P, 'proyecto', { ancho: true });
    h += '</div>';
    h += '<h3 class="sub">Categoría del proyecto</h3><div class="opciones" id="opCat">';
    Object.keys(M.CATEGORIAS).forEach((k) => {
      const det = { A: 'Requiere contraparte efectiva de al menos 50 % del monto que solicita a la UCACUE (en dinero, equipos, insumos o trabajo técnico). Documento: carta compromiso firmada por la máxima autoridad de la institución cooperante, o certificación presupuestaria.',
        B: 'Cooperación con una universidad entre las 500 primeras del mundo o las 50 primeras de América Latina (QS, THE o ARWU). No se exige contraparte económica. Documento: carta compromiso o acuerdo de colaboración y evidencia de la posición en el ranking vigente.',
        C: 'Reto planteado por una empresa u organización del sector productivo; solo I+D+i. Requiere contraparte de al menos 50 % y, como Anexo 3, una carta firmada por el representante legal con el reto y los aportes (hace también de carta de intención).' }[k];
      h += '<label class="opcion' + (P.categoria === k ? ' sel' : '') + '"><input type="radio" name="cat" data-cat="' + k + '"' + (P.categoria === k ? ' checked' : '') + '><b>' + esc(M.CATEGORIAS[k]) + '</b><small>' + esc(det) + '</small></label>';
    });
    h += '</div><div class="grid" style="margin-top:12px">';
    const tiposDisp = P.categoria === 'C' ? M.TIPOS.filter((t) => /^I\+D\+i/.test(t)) : M.TIPOS;
    h += campo({ k: 'tipo', label: 'Tipo de proyecto', tipo: 'select', opciones: tiposDisp, req: true, ayuda: P.categoria === 'C' ? 'En la categoría C solo se admite I+D+i.' : 'Elija el tipo que mejor describe su propuesta.' }, P, 'proyecto');
    h += campo({ k: 'unidad', label: 'Facultad o unidad a la que se ancla el proyecto', tipo: 'select', opciones: M.FACULTADES, req: true, ayuda: 'De esta unidad depende el oficio de viabilidad y pertinencia (Anexo 4).' }, P, 'proyecto');
    h += campo({ k: 'inicio', label: 'Fecha estimada de inicio', tipo: 'date', val: 'fecha', ayuda: 'Referencial: el aval se emite en marzo de 2027 y su fecha define el inicio efectivo. Las actividades del Año 1 se planifican en los 12 meses siguientes.' }, P, 'proyecto', { min: '2027-01-01' });
    h += '</div>';
    if (coord) h += '<div class="caja info">El <b>Anexo 4</b> (oficio de viabilidad y pertinencia) debe ser firmado por: <b>' + esc(coord.responsable) + '</b>, responsable del ' + esc(coord.departamento) + (coord.correo ? ' (' + esc(coord.correo) + ')' : '') + '.</div>';
    return h;
  }

  function tarjetaPersonaUC(p, i) {
    const dir = p.tipo === 'Director'; const base = 'equipoUC.' + i;
    let h = '<div class="tarjeta"><div class="tit"><span>' + (dir ? 'Director del proyecto' : 'Integrante ' + i + ' del equipo UC') + (p.cargo ? '<span class="chip">' + esc(p.cargo) + '</span>' : '') + '</span>' + (dir ? '' : '<button type="button" class="quitar" data-acc="quitar" data-lista="equipoUC" data-i="' + i + '">Quitar</button>') + '</div><div class="grid">';
    ESQ.equipo.forEach((d) => { h += campo(d, p, base, { deshabilitado: dir && d.k === 'cargo' }); });
    h += '</div>';
    if (p.cargo === 'Docente') {
      h += '<div class="caja info" style="margin-top:12px">Estos datos puntúan el criterio «capacidad y diversidad de ejecución del equipo» (hasta 10 puntos). Márquelos según el distributivo docente vigente: la Dirección los verifica al cierre.</div>';
      h += '<div class="campo"><label>¿En qué niveles imparte docencia? <span class="req">*</span></label><div class="checks">' + ESQ.niveles.map(([k, t]) => casilla(base + '.' + k, t, p[k])).join('') + '</div></div>';
      h += '<div class="campo" style="margin-top:8px"><label>¿En qué modalidades de estudio? <span class="req">*</span></label><div class="checks">' + ESQ.modalidades.map(([k, t]) => casilla(base + '.' + k, t, p[k])).join('') + '</div></div>';
    }
    return h + '</div>';
  }
  function pantallaEquipo() {
    const nDoc = S.equipoUC.filter((p) => p.tipo === 'Colaborador' && p.cargo === 'Docente').length;
    let h = '<h2>2. Equipo de investigadores de la UC</h2><p class="intro">Incluya al director y a sus colaboradores. Máximo <b>' + M.REGLAS.maxDocentes + ' docentes colaboradores</b>; los técnicos docentes y de laboratorio no cuentan en ese máximo. Este paso llena la hoja INT 2-A del Anexo 2.</p>';
    S.equipoUC.forEach((p, i) => (h += tarjetaPersonaUC(p, i)));
    h += '<div class="acciones"><button type="button" class="btn sec" data-acc="addUC" data-cargo="Docente"' + (nDoc >= M.REGLAS.maxDocentes ? ' disabled' : '') + '>+ Agregar docente colaborador (' + nDoc + ' de ' + M.REGLAS.maxDocentes + ')</button><button type="button" class="btn sec" data-acc="addUC" data-cargo="Técnico de laboratorio">+ Agregar técnico</button></div>';
    return h;
  }

  function filaSimple(titulo, lista, esq, i, extraSel) {
    const x = S[lista][i], base = lista + '.' + i;
    let h = '<div class="tarjeta"><div class="tit"><span>' + esc(titulo) + ' ' + (i + 1) + '</span><button type="button" class="quitar" data-acc="quitar" data-lista="' + lista + '" data-i="' + i + '">Quitar</button></div><div class="grid">';
    if (extraSel) h += campo(extraSel, x, base);
    esq.forEach((d) => {
      let extra = {};
      if (d.tipo === 'date') extra = { max: M.iso(new Date()) };
      h += campo(d, x, base, extra);
    });
    return h + '</div></div>';
  }
  function pantallaPrevios() {
    let h = '<h2>3. Participación previa en proyectos</h2><p class="intro">Hoja INT 2-B. Registre los proyectos de investigación de los <b>últimos 5 años</b> de los integrantes UC, empezando por el director. Si alguien no tiene, puede dejarlo sin registros.</p>';
    const sel = { k: 'personaId', label: 'Integrante UC', tipo: 'select', opcionesPares: S.equipoUC.filter((p) => M.personaNombre(p)).map((p) => [p.id, M.personaNombre(p)]), req: true, ayuda: 'Aparecen quienes ya registró en el paso 2.' };
    S.partUC.forEach((x, i) => (h += filaSimple('Proyecto previo', 'partUC', ESQ.partUC, i, sel)));
    return h + '<div class="acciones"><button type="button" class="btn sec" data-acc="add" data-lista="partUC">+ Agregar proyecto previo</button></div>';
  }

  function pantallaExternos() {
    let h = '<h2>4. Colaboradores externos</h2><p class="intro">Hojas EXT 2-A a 2-D. Registre a los investigadores o profesionales de la institución cooperante. Para cada uno puede agregar sus publicaciones, libros y proyectos de los últimos 5 años.</p>';
    if (S.proyecto.categoria === 'B') h += '<div class="caja info">En la categoría B conviene registrar al investigador de la universidad socia, para respaldar la cooperación.</div>';
    S.externos.forEach((p, i) => {
      const base = 'externos.' + i;
      h += '<div class="tarjeta"><div class="tit"><span>Colaborador externo ' + (i + 1) + '</span><button type="button" class="quitar" data-acc="quitar" data-lista="externos" data-i="' + i + '">Quitar</button></div><div class="grid">' + ESQ.externo.map((d) => campo(d, p, base)).join('') + '</div></div>';
    });
    h += '<div class="acciones"><button type="button" class="btn sec" data-acc="add" data-lista="externos">+ Agregar colaborador externo</button></div>';
    if (S.externos.some((p) => M.personaNombre(p))) {
      const selE = { k: 'personaId', label: 'Colaborador externo', tipo: 'select', opcionesPares: S.externos.filter((p) => M.personaNombre(p)).map((p) => [p.id, M.personaNombre(p)]), req: true };
      h += '<h3 class="sub">Publicaciones de los últimos 5 años (EXT 2-B)</h3>';
      S.pubExt.forEach((x, i) => (h += filaSimple('Publicación', 'pubExt', ESQ.pubExt, i, selE)));
      h += '<div class="acciones"><button type="button" class="btn sec" data-acc="add" data-lista="pubExt">+ Agregar publicación</button></div>';
      h += '<h3 class="sub">Libros o capítulos de libro (EXT 2-C)</h3>';
      S.libros.forEach((x, i) => (h += filaSimple('Libro o capítulo', 'libros', ESQ.libro, i, selE)));
      h += '<div class="acciones"><button type="button" class="btn sec" data-acc="add" data-lista="libros">+ Agregar libro o capítulo</button></div>';
      h += '<h3 class="sub">Proyectos de los últimos 5 años (EXT 2-D)</h3>';
      S.proyExt.forEach((x, i) => (h += filaSimple('Proyecto', 'proyExt', ESQ.proyExt, i, selE)));
      h += '<div class="acciones"><button type="button" class="btn sec" data-acc="add" data-lista="proyExt">+ Agregar proyecto</button></div>';
    }
    return h;
  }

  function pantallaEstudiantes() {
    const ay = S.estudiantes.filter((p) => /^Ayudante/.test(p.participacion || '') && p.nivel === 'PREGRADO').length;
    const te = S.estudiantes.filter((p) => p.participacion === 'Titulación').length;
    let h = '<h2>5. Estudiantes</h2><p class="intro">Hoja EST 2-A. Mínimo <b>2 ayudantes de investigación de grado</b> y <b>1 tesista</b> de grado o posgrado. «Investigación formativa» se admite, pero no cuenta para esos mínimos.</p>';
    h += '<div class="caja ' + (ay >= 2 && te >= 1 ? 'ok' : 'aviso') + '">Ayudantes de grado: <b>' + ay + '</b> de 2 · Tesistas: <b>' + te + '</b> de 1</div>';
    S.estudiantes.forEach((p, i) => (h += filaSimple('Estudiante', 'estudiantes', ESQ.estudiante, i)));
    return h + '<div class="acciones"><button type="button" class="btn sec" data-acc="add" data-lista="estudiantes">+ Agregar estudiante</button></div>';
  }

  function pantallaActividades() {
    const P = S.proyecto; const ini = P.inicio && !V.fecha(P.inicio) ? P.inicio : null;
    const max = ini ? M.iso(new Date(M.sumarMeses(ini, 12).getTime() - 86400000)) : '';
    const resp = S.equipoUC.concat(S.externos, S.estudiantes).filter((p) => M.personaNombre(p));
    let h = '<h2>6. Actividades (Anexo 1-A)</h2><p class="intro">Defina los objetivos específicos y, para cada uno, sus actividades del <b>Año 1 (investigación)</b>' + (ini ? ', entre el <b>' + esc(ini) + '</b> y el <b>' + esc(max) + '</b>' : '') + '. El Año 2 (meses 13 a 24) es redacción y gestión editorial, sin presupuesto: el anexo lo muestra sombreado, como en el modelo.</p>';
    h += '<div class="caja info">Cada integrante (interno y externo) debería estar a cargo de al menos una actividad y toda actividad necesita al menos un entregable. Estas actividades se declaran luego en el informe cuatrimestral.</div>';
    S.objetivos.forEach((o, i) => {
      const bo = 'objetivos.' + i;
      h += '<div class="tarjeta"><div class="tit"><span>Objetivo específico ' + (i + 1) + '</span>' + (S.objetivos.length > 1 ? '<button type="button" class="quitar" data-acc="quitarObj" data-i="' + i + '">Quitar objetivo</button>' : '') + '</div>';
      h += '<div class="grid">' + campo({ k: 'nombre', label: 'Objetivo', tipo: 'textarea', val: 'requerido', max: 300, ayuda: 'Verbo en infinitivo, medible y vinculado al objetivo general.' }, o, bo, { ancho: true }) + '</div>';
      o.actividades.forEach((a, j) => {
        const ba = bo + '.actividades.' + j;
        h += '<div class="tarjeta" style="background:#fff"><div class="tit"><span>Actividad ' + (i + 1) + '.' + (j + 1) + '</span>' + (o.actividades.length > 1 ? '<button type="button" class="quitar" data-acc="quitarAct" data-i="' + i + '" data-j="' + j + '">Quitar</button>' : '') + '</div><div class="grid">';
        h += campo({ k: 'nombre', label: 'Descripción de la actividad', tipo: 'text', val: 'requerido' }, a, ba, { ancho: true });
        h += campo({ k: 'ini1', label: 'Fecha de inicio', tipo: 'date', val: 'fecha' }, a, ba, { min: ini || '', max: max });
        h += campo({ k: 'fin1', label: 'Fecha de fin', tipo: 'date', val: 'fecha' }, a, ba, { min: a.ini1 || ini || '', max: max });
        h += campo({ k: 'entregable', label: 'Entregable', tipo: 'text', val: 'requerido', ayuda: 'Producto verificable de la actividad (informe, base de datos, prototipo, manuscrito…).' }, a, ba, { ancho: true });
        h += '</div><div class="campo" style="margin-top:8px"><label>Encargados de la actividad <span class="req">*</span></label><div class="checks">' + (resp.length ? resp.map((p) => '<label><input type="checkbox" data-resp="' + ba + '" value="' + p.id + '"' + ((a.resp || []).indexOf(p.id) >= 0 ? ' checked' : '') + '> ' + esc(M.personaNombre(p)) + '</label>').join('') : '<span class="ayuda">Registre primero a las personas en los pasos 2, 4 y 5.</span>') + '</div></div></div>';
      });
      h += '<div class="acciones"><button type="button" class="btn sec peq" data-acc="addAct" data-i="' + i + '">+ Agregar actividad a este objetivo</button></div></div>';
    });
    return h + '<div class="acciones"><button type="button" class="btn sec" data-acc="addObj">+ Agregar objetivo específico</button></div>';
  }

  function pantallaPresupuesto() {
    const c = M.calcPres(S), R = M.REGLAS, cat = S.proyecto.categoria;
    let h = '<h2>7. Presupuesto (Anexos 1-B, 1-C y 1-D)</h2><p class="intro">Registre cada gasto con la actividad a la que corresponde y el trimestre del Año 1 en que se ejecuta. Los anexos 1-C y 1-D se calculan solos, con los topes de las bases. Hasta <b>USD 20.000</b>, con al menos el <b>70 %</b> planificado en los primeros 6 meses.</p>';
    h += '<div id="indPres">' + indicadoresPres(c) + '</div>';
    if (!M.etiquetaActividades(S).lista.length || M.etiquetaActividades(S).lista.every(([, e]) => /^Actividad \d+\.\d+$/.test(e))) h += '<div class="caja aviso">Para elegir la actividad de cada gasto, primero describa las actividades en el paso 6.</div>';
    M.RUB.forEach((Rb) => {
      if (Rb.soloCat && Rb.soloCat.indexOf(cat) < 0) return;
      if (!S.pres[Rb.k]) S.pres[Rb.k] = [];
      h += '<h3 class="sub">' + Rb.num + '. ' + esc(Rb.nombre) + '</h3><div class="ayuda" style="margin-bottom:6px">' + esc(Rb.ayuda) + '</div>';
      S.pres[Rb.k].forEach((l, i) => {
        const base = 'pres.' + Rb.k + '.' + i;
        h += '<div class="tarjeta"><div class="tit"><span>Renglón ' + (i + 1) + '</span><button type="button" class="quitar" data-acc="quitarPres" data-k="' + Rb.k + '" data-i="' + i + '">Quitar</button></div><div class="grid">' + Rb.campos.map((d) => campo(d, l, base)).join('') + '</div></div>';
      });
      h += '<div class="acciones"><button type="button" class="btn sec peq" data-acc="addPres" data-k="' + Rb.k + '">+ Agregar renglón de ' + esc(Rb.nombre.toLowerCase()) + '</button></div>';
    });
    if (cat === 'A' || cat === 'C') {
      h += '<h3 class="sub">Contraparte (Anexo 1-D)</h3><div class="caja info">La contraparte efectiva (aporte monetario + valorado) debe ser al menos el <b>50 %</b> del monto que solicita a la UCACUE. Además de los «fondos externos» del rubro 1, indique aquí lo que la contraparte paga directamente en cada rubro, y el aporte valorado (equipos, insumos, trabajo técnico), respaldado en el Anexo 3.</div><div class="grid">';
      M.RUB.filter((r) => r.k !== 'externos').forEach((r) => { h += campo({ k: r.k, label: 'Contraparte monetaria en «' + r.nombre + '» (USD)', tipo: 'number', val: 'montoOpc', opt: true }, S.contraparte.rubros, 'contraparte.rubros'); });
      h += campo({ k: 'valorado', label: 'Aporte valorado de la contraparte (USD)', tipo: 'number', val: 'montoOpc', opt: true, ayuda: 'Equipos, insumos o trabajo técnico, valorados y respaldados en el Anexo 3.' }, S.contraparte, 'contraparte');
      h += '</div>';
    }
    return h;
  }
  function indicadoresPres(c) {
    const R = M.REGLAS; const cat = S.proyecto.categoria;
    const pc = (x) => (x * 100).toFixed(1) + ' %';
    const topes = [['talento', 'Talento humano'], ['pasajes', 'Pasajes y subsistencias'], ['capacitaciones', 'Capacitaciones'], ['subcontratos', 'Subcontratos y servicios'], ['otros', 'Otros gastos']];
    let h = '<div class="caja ' + (c.uc > R.montoMax ? 'err' : 'info') + '"><b>Solicitado a la UCACUE:</b> USD ' + c.uc.toFixed(2) + ' de ' + R.montoMax.toLocaleString('es-EC') + '<div class="barra' + (c.uc > R.montoMax ? ' mal' : '') + '"><i style="width:' + Math.min(100, (c.uc / R.montoMax) * 100) + '%"></i></div>';
    h += 'Planificado en los primeros 6 meses: <b class="' + (c.uc && c.pct6 < R.minPrimerSemestre ? 'mal' : 'ok') + '">' + pc(c.pct6) + '</b> (mínimo 70 %)';
    if (cat === 'A' || cat === 'C') h += '<br>Contraparte efectiva: <b class="' + (c.uc && c.ratioContra < R.contraparteMin ? 'mal' : 'ok') + '">' + pc(c.ratioContra) + '</b> del monto UCACUE (mínimo 50 %)';
    h += '<br><span class="ayuda">Topes sobre el monto total efectivo (UCACUE + contraparte monetaria = USD ' + c.efectivo.toFixed(2) + '): ' + topes.map(([k, n]) => n + ' ' + pc(c.pct[k]) + ' / ' + (R.topes[k] * 100) + ' %').join(' · ') + '</span></div>';
    return h;
  }

  function pantallaRevision() {
    const r = M.revisar(S); const cat = S.proyecto.categoria;
    let h = '<h2>11. Revisión y descarga</h2>';
    if (!r.errores.length) h += '<div class="caja ok"><b>Todo en orden.</b> Puede generar el Perfil y los Anexos 1 y 2.' + (r.avisos.length ? ' Revise las observaciones.' : '') + '</div>';
    else h += '<div class="caja err"><b>Hay ' + r.errores.length + ' punto(s) por corregir</b> antes de generar los anexos definitivos.</div>';
    if (r.errores.length) {
      const grupos = {}; r.errores.forEach((e) => (grupos[e.paso] = (grupos[e.paso] || []).concat(e.msg)));
      Object.keys(grupos).forEach((p) => { h += '<h3 class="sub">Paso ' + p + ': ' + esc(PASOS[p - 1] || '') + '<button class="ir" data-ir="' + (p - 1) + '">Ir al paso</button></h3><ul class="lista">' + grupos[p].map((m) => '<li>' + esc(m) + '</li>').join('') + '</ul>'; });
    }
    if (r.avisos.length) h += '<h3 class="sub">Observaciones (no impiden generar)</h3><ul class="lista">' + r.avisos.map((a) => '<li>' + esc(a.msg) + (a.paso ? '<button class="ir" data-ir="' + (a.paso - 1) + '">Ir al paso</button>' : '') + '</li>').join('') + '</ul>';
    h += '<h3 class="sub">Genere sus anexos</h3><div class="acciones"><button type="button" class="btn" id="btnGen"' + (r.errores.length ? ' disabled' : '') + '>Generar Perfil y Anexos 1 y 2 (ZIP)</button>';
    if (r.errores.length) h += '<button type="button" class="btn gris" id="btnGenBorr">Generar de todos modos como borrador para revisar</button>';
    h += '</div><div id="resGen"></div>';
    h += '<h3 class="sub">Documentos que debe entregar</h3><div class="caja info">Esta página genera el <b>Perfil</b> y los <b>Anexos 1 y 2</b>. Los <b>Anexos 3 y 4</b> y demás documentos firmados los carga usted en el formulario de recepción. <b>El código del proyecto (ECG-01, ECG-02…) lo asigna la Dirección al recibir la postulación, en orden de llegada.</b>' + (CFG.FORMULARIO_URL ? '<br><br><b>Formulario de recepción:</b> <a href="' + esc(CFG.FORMULARIO_URL) + '" target="_blank" rel="noopener">abrir el formulario para subir sus documentos</a> (ingrese con su cuenta @ucacue.edu.ec).' : '') + '</div><ul class="lista">';
    h += '<li><b>Perfil del proyecto</b> (Word, con el modelo oficial) y <b>Anexos 1 y 2</b> (Excel): los genera esta página.</li>';
    const a3 = cat === 'A' ? 'carta compromiso de la entidad aportante, firmada por la máxima autoridad, o certificación presupuestaria' : cat === 'B' ? 'carta compromiso o acuerdo de colaboración y evidencia de la posición de la universidad socia en el ranking vigente (QS, THE o ARWU)' : cat === 'C' ? 'carta firmada por el representante legal de la empresa u organización, que describa el reto y detalle y valore los aportes monetarios y valorados (esta carta cumple también la función de carta de intención)' : 'según su categoría (elíjala en el paso 1)';
    h += '<li><b>Anexo 3</b> (lo carga usted; esta página no lo genera): ' + a3 + '.</li>';
    const co = M.coordinadorDe(S.proyecto.unidad);
    h += '<li><b>Anexo 4</b> (lo carga usted; esta página no lo genera): oficio de viabilidad y pertinencia firmado por el Coordinador del Departamento de Investigación' + (co ? ' (' + esc(co.responsable) + ')' : '') + '.</li>';
    {
      const P = S.perfil || {}, nCol = S.equipoUC.filter((x) => x.tipo !== 'Director').length;
      h += '<li><b>Producción científica del ERP institucional</b> (PDF): del director' + (nCol ? ' y de cada colaborador del equipo UC (un PDF consolidado)' : '') + '.</li>';
      if (P.senescyt === 'SI') h += '<li><b>Registro Senescyt</b> del director (PDF).</li>';
      if (P.redNac === 'SI') h += '<li><b>Respaldo de la red nacional</b>' + (P.redNacNombre ? ' (' + esc(P.redNacNombre) + ')' : '') + ' (PDF).</li>';
      if (P.redInt === 'SI') h += '<li><b>Respaldo de la red internacional</b>' + (P.redIntNombre ? ' (' + esc(P.redIntNombre) + ')' : '') + ' (PDF).</li>';
      if ((S.pres.equipos || []).length) h += '<li><b>Cotizaciones de los equipos</b> del presupuesto (PDF).</li>';
      h += '<li>' + (P.aval === 'Sí' ? 'Su proyecto requiere aval: ' : 'Si el proyecto trabaja con seres humanos o sus datos: ') + '<b>aval del CEISH</b> u otro organismo de control (la propuesta se envía también para la evaluación del CEISH).</li><li>Documentación adicional en PDF, si agrega valor (por ejemplo, un convenio existente).</li></ul>';
    }
    h += '<div class="caja aviso">Las propuestas incompletas, o en las que lo declarado no coincide con los anexos y cartas, <b>no se validan</b> y quedan excluidas.</div>';
    h += '<h3 class="sub">Borrador</h3><div class="acciones"><button type="button" class="btn sec" id="btnBajarBorr">Descargar borrador (.json)</button><label class="btn sec" style="display:inline-block">Cargar borrador<input type="file" id="fileBorr" accept=".json,application/json" hidden></label><button type="button" class="btn sec" id="btnNuevo">Empezar de nuevo</button></div>';
    return h;
  }


  // ---------- Pasos del perfil (9 a 11) ----------
  const PF = M.PERFIL, FD = PF.F;
  function cp(k, o) { return campo(FD[k], S.perfil, 'perfil', Object.assign({ ancho: true }, o || {})); }
  function cpc(k) { return campo(FD[k], S.perfil, 'perfil'); }
  function multi(path, ops, sel, titulo, ayuda) {
    return '<div class="campo ancho"><label>' + esc(titulo) + '</label>' + (ayuda ? '<div class="ayuda">' + esc(ayuda) + '</div>' : '') + '<div class="checks">' +
      ops.map((o) => '<label><input type="checkbox" data-ml="' + path + '" value="' + esc(o) + '"' + (sel.indexOf(o) >= 0 ? ' checked' : '') + '> ' + esc(o) + '</label>').join('') + '</div></div>';
  }
  function listaPerfil(titulo, ayuda, key, nombre, rotulo, minimo) {
    const L = S.perfil[key]; let h = '<h3 class="sub">' + esc(titulo) + '</h3>' + (ayuda ? '<div class="ayuda" style="margin-bottom:6px">' + esc(ayuda) + '</div>' : '');
    L.forEach((x, i) => {
      h += '<div class="tarjeta"><div class="tit"><span>' + esc(rotulo) + ' ' + (i + 1) + '</span>' + (L.length > (minimo || 0) ? '<button type="button" class="quitar" data-acc="quitarP" data-k="' + key + '" data-i="' + i + '">Quitar</button>' : '') + '</div><div class="grid">' +
        PF.LIST[nombre].map((d) => campo(d, x, 'perfil.' + key + '.' + i, { ancho: d.tipo === 'textarea' })).join('') + '</div></div>';
    });
    return h + '<div class="acciones"><button type="button" class="btn sec peq" data-acc="addP" data-k="' + key + '" data-n="' + nombre + '">+ Agregar ' + esc(rotulo.toLowerCase()) + '</button></div>';
  }
  function pantallaFicha() {
    const P = S.perfil; const cat = S.proyecto.categoria;
    const posg = Array.from(new Set([].concat.apply([], Object.keys(DATOS.posgrados).map((k) => DATOS.posgrados[k]))));
    const sec = PF.sublineasDe(P.dominio, P.linea).filter((x) => x !== P.sublinea);
    let h = '<h2>8. Ficha del proyecto</h2><p class="intro">Completa las secciones 1, 6 y 7 del perfil: datos generales, características, financiamiento e internacionalización. El título, la categoría, el director, el equipo y los montos se toman de los pasos anteriores.</p>';
    h += '<div class="caja info">Datos ya registrados que se copian solos: título, categoría y tipo, director y equipo, estudiantes, monto solicitado a la UCACUE (USD ' + calcTxt() + ') y contraparte.</div>';
    h += '<h3 class="sub">Información general</h3><div class="grid">';
    h += cpc('senescyt') + cpc('carreraResp') + cp('problema');
    h += cpc('dominio') + cpc('linea') + cp('sublinea');
    h += '</div>';
    if (P.linea) h += multi('perfil.subSec', sec, P.subSec || [], 'Sublíneas secundarias (opcional)', 'Marque las sublíneas de la misma línea que también toca el proyecto.');
    h += multi('perfil.posgrados', posg, P.posgrados || [], 'Carreras o programas de posgrado vinculados (opcional)', 'Si no marca ninguno se escribirá «No aplica».');
    h += multi('perfil.labs', DATOS.laboratorios.map((l) => l.laboratorio), P.labs || [], 'Laboratorios u observatorios del CIITT que se anclan al proyecto (opcional)', 'Si no marca ninguno se escribirá «No aplica».');
    h += '<div class="grid">' + cp('otrasDep') + cpc('aval') + cp('avalJust') + '</div>';
    h += '<div class="caja aviso">Tiempo de ejecución: <b>24 meses</b> (investigación: meses 1 a 12; redacción y gestión editorial: meses 13 a 24, sin ejecución presupuestaria). Ya viene en el perfil.</div>';
    h += '<h3 class="sub">Características del proyecto</h3><div class="grid">' + cpc('ambiental') + cp('ambientalTxt') + cpc('creacion') + cp('creacionTxt') + '</div>';
    h += multi('perfil.ods', DATOS.ods, P.ods || [], 'Objetivos de Desarrollo Sostenible (ODS) que impulsa el proyecto *', 'Marque uno o varios.');
    h += '<div class="grid">' + cp('metas') + cpc('cineAmplio') + cpc('cineDetallado') + cpc('cineEsp') + cpc('alcance') + '</div>';
    h += '<h3 class="sub">Financiamiento y beneficiarios</h3><div class="caja info">Monto solicitado a la UCACUE: <b>USD ' + calcTxt() + '</b>. Contraparte: <b>USD ' + (M.calcPres(S).contraEfectiva).toFixed(2) + '</b>' + (cat === 'B' ? ' (en la categoría B no se exige).' : '.') + ' Origen de los fondos: fondos concursables internos IES.</div><div class="grid">';
    h += cp('contraNombre') + cp('benefDir') + cp('benefInd') + cp('actID') + cp('actIDi') + '</div>';
    h += '<h3 class="sub">Internacionalización</h3><div class="grid">' + cpc('redNac');
    if (P.redNac === 'SI') h += cpc('redNacNombre') + cpc('redNacDoc');
    h += cpc('redInt');
    if (P.redInt === 'SI') h += cpc('redIntNombre') + cpc('redIntDoc');
    h += cpc('coopOrg') + cpc('coopFondos') + '</div>';
    return h;
  }
  const calcTxt = () => M.calcPres(S).uc.toFixed(2);
  function pantallaPropuesta() {
    let h = '<h2>9. Propuesta de investigación</h2><p class="intro">Sección 8 del perfil: descripción en extenso. Redáctela aquí; el documento Word conserva el formato oficial.</p><div class="grid">';
    h += cp('resumen') + cp('claves') + cp('planteamiento') + cp('justificacion') + '</div>';
    h += listaPerfil('Marco teórico y estado del arte', 'Al menos 2 subtemas: fundamentos teóricos y estado del arte.', 'subtemas', 'subtema', 'Subtema', 2);
    h += '<div class="grid" style="margin-top:12px">' + cp('tecnica') + cp('objGeneral') + '</div>';
    h += '<h3 class="sub">Objetivos específicos</h3><div class="caja info">Se toman del paso 6:<ol class="mini">' + S.objetivos.map((o) => '<li>' + esc(o.nombre || '(sin redactar)') + '</li>').join('') + '</ol>Para modificarlos, vuelva al paso 6.</div>';
    h += '<div class="grid">' + cp('metodologia') + '</div>';
    h += listaPerfil('Etapas del marco metodológico', 'Meses 1 a 12: investigación; meses 13 a 24: redacción y gestión editorial.', 'etapas', 'etapa', 'Etapa', 1);
    h += listaPerfil('Operacionalización de variables', '', 'variables', 'variable', 'Variable', 1);
    return h;
  }
  function pantallaImpactos() {
    let h = '<h2>10. Impactos y resultados esperados</h2><p class="intro">Secciones 9 a 11 del perfil.</p><div class="grid">';
    ['impSocial', 'impCientifico', 'impAmbiental', 'impEconomico', 'impPolitico', 'impOtro'].forEach((k) => (h += cp(k)));
    h += '</div>' + listaPerfil('Artículos planificados', 'Mínimo dos artículos en revistas Q1 o Q2 de Scopus (SJR) o Web of Science (JCR). Envío al mes 18; carta de aceptación de uno al cierre (mes 24) y del segundo hasta 6 meses después.', 'articulos', 'articulo', 'Artículo', 2);
    h += listaPerfil('Divulgación científica', 'Actividades de divulgación hacia la sociedad.', 'divulgacion', 'divulgacion', 'Actividad de divulgación', 0);
    h += listaPerfil('Componentes de innovación y transferencia tecnológica', 'Prototipos funcionales, servicios validados, procesos optimizados, modelos de negocio, software o diseños industriales. Obligatorio en proyectos I+D+i.', 'innovacion', 'innovacion', 'Resultado transferible', 0);
    h += '<div class="grid" style="margin-top:12px">' + cp('etica') + cp('referencias') + '</div>';
    return h;
  }

  // ---------- Render ----------
  const PANTALLAS = [pantallaProyecto, pantallaEquipo, pantallaPrevios, pantallaExternos, pantallaEstudiantes, pantallaActividades, pantallaPresupuesto, pantallaFicha, pantallaPropuesta, pantallaImpactos, pantallaRevision];
  function render(foco) {
    REG = {}; regN = 0;
    const act = document.activeElement; const prev = foco === undefined && act && act.dataset ? act.dataset.path || act.dataset.ck : foco;
    $('#contenido').innerHTML = PANTALLAS[paso]();
    visitados.add(paso);
    if (prev) { const el = document.querySelector('[data-path="' + prev + '"],[data-ck="' + prev + '"]'); if (el && el.focus) el.focus(); }
    pintarPasos(); pintarPanel();
    $('#btnAnt').disabled = paso === 0;
    $('#btnSig').style.visibility = paso === PASOS.length - 1 ? 'hidden' : 'visible';
    enlazarRevision();
  }
  function pintarPasos() {
    const r = M.revisar(S);
    $('#pasos').innerHTML = PASOS.map((n, i) => {
      const bad = visitados.has(i) && i !== paso && r.errores.some((e) => e.paso === i + 1);
      const good = visitados.has(i) && i !== paso && !bad && i < PASOS.length - 1;
      return '<button type="button" data-ir="' + i + '" class="' + (i === paso ? 'act' : bad ? 'bad' : good ? 'good' : '') + '"><span class="n">' + (i + 1) + '</span>' + esc(n) + '</button>';
    }).join('');
  }
  function pintarPanel() {
    const r = M.revisar(S), c = r.calc, R = M.REGLAS;
    const docs = S.equipoUC.filter((p) => p.tipo === 'Colaborador' && p.cargo === 'Docente').length;
    const ay = S.estudiantes.filter((p) => /^Ayudante/.test(p.participacion || '') && p.nivel === 'PREGRADO').length, te = S.estudiantes.filter((p) => p.participacion === 'Titulación').length;
    const f = (a, b, ok) => '<div class="fila"><span>' + a + '</span><span class="b ' + (ok === true ? 'ok' : ok === false ? 'mal' : '') + '">' + b + '</span></div>';
    $('#panel').innerHTML = '<h3>Resumen de su postulación</h3>' +
      f('Categoría', S.proyecto.categoria || '—') +
      f('Docentes colaboradores', docs + ' / ' + R.maxDocentes, docs <= R.maxDocentes) +
      f('Ayudantes de grado', ay + ' (mín. 2)', ay >= 2) + f('Tesistas', te + ' (mín. 1)', te >= 1) +
      f('Solicitado a la UCACUE', 'USD ' + c.uc.toFixed(2), c.uc <= R.montoMax && c.uc > 0) +
      f('Primeros 6 meses', (c.pct6 * 100).toFixed(0) + ' % (mín. 70)', c.uc ? c.pct6 >= R.minPrimerSemestre : undefined) +
      '<div class="fila"><span>Pendientes</span><span class="b ' + (r.errores.length ? 'mal' : 'ok') + '">' + r.errores.length + '</span></div>' +
      '<div class="fila"><span>Observaciones</span><span class="b av">' + r.avisos.length + '</span></div>' +
      '<p class="ayuda" style="margin:10px 0 0">Dudas: ' + esc(CFG.CORREO_DIRECCION || '') + '</p>';
  }
  function enlazarRevision() {
    const g = $('#btnGen'); if (g) g.onclick = () => generar(false);
    const b = $('#btnGenBorr'); if (b) b.onclick = () => generar(true);
    const d = $('#btnBajarBorr'); if (d) d.onclick = () => descargar('borrador_postulacion_' + M.nombreBase(S) + '.json', new Blob([JSON.stringify(S)], { type: 'application/json' }));
    const f = $('#fileBorr'); if (f) f.onchange = (e) => { const fl = e.target.files[0]; if (!fl) return; const rd = new FileReader(); rd.onload = () => { try { S = fusionar(JSON.parse(rd.result)); guardarLocal(); render(null); alert('Borrador cargado.'); } catch (x) { alert('El archivo no es un borrador válido de este asistente.'); } }; rd.readAsText(fl); };
    const n = $('#btnNuevo'); if (n) n.onclick = () => { if (confirm('Se borrarán todos los datos de este navegador. ¿Empezar de nuevo?')) { S = M.nuevoEstado(); Object.keys(tocados).forEach((k) => delete tocados[k]); try { localStorage.removeItem(CLAVE); } catch (e) {} paso = 0; render(null); } };
  }

  // ---------- Descarga ----------
  function descargar(nombre, blob) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }
  async function generar(borrador) {
    const res = $('#resGen'); res.innerHTML = '<div class="caja info">Generando archivos…</div>';
    try {
      const d = M.aDatosAnexos(S);
      const b1 = await window.Anexo1.construir(d), b2 = await window.Anexo2.construir(d);
      const base = M.nombreBase(S) + (borrador ? '_BORRADOR' : '');
      const n1 = base + '_Anexo_1_Planificacion_y_Presupuestacion.xlsx', n2 = base + '_Anexo_2_Participantes.xlsx';
      const b3 = await window.PerfilDocx.construir(S, M);
      const n3 = base + '_Perfil_del_proyecto.docx';
      const zip = new window.JSZip(); zip.file(n3, b3); zip.file(n1, b1); zip.file(n2, b2);
      const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
      descargar(base + '_Perfil_y_Anexos.zip', blob);
      const url = CFG.FORMULARIO_URL;
      res.innerHTML = '<div class="caja ok"><b>Listo.</b> Se descargó <b>' + esc(base) + '_Perfil_y_Anexos.zip</b> con el perfil y los dos anexos' + (borrador ? ' (borrador con observaciones: no lo presente así)' : '') + '.</div>'
        + (url && !borrador
          ? '<div class="paso-final"><h3>Falta un último paso: su postulación todavía NO está presentada</h3><ol><li><b>Descomprima</b> el ZIP que se descargó.</li><li>Ingrese al formulario de recepción con su cuenta <b>@ucacue.edu.ec</b>.</li><li><b>Cargue cada archivo</b> en su pregunta: el perfil, el Anexo 1, el Anexo 2 y sus documentos firmados (Anexo 3, Anexo 4 y los demás que se indican abajo).</li></ol><a class="btn grande" href="' + esc(url) + '" target="_blank" rel="noopener">Ir al formulario y cargar mis archivos →</a></div>'
          : '<div class="caja info">Siguiente paso: ' + (url ? 'corrija las observaciones y genere el ZIP definitivo antes de presentar.' : 'la Dirección le comunicará el enlace del formulario de recepción para subir los archivos y los documentos firmados.') + '</div>');
      res.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (e) { console.error(e); res.innerHTML = '<div class="caja err">No se pudo generar el archivo: ' + esc(e.message || e) + '. Descargue el borrador y escriba a ' + esc(CFG.CORREO_DIRECCION || '') + '.</div>'; }
  }

  // ---------- Eventos ----------
  function reponerCarrera(fila) {
    const ops = ESQ.estudiante.find((d) => d.k === 'carrera').opcionesFn(fila);
    if (fila.carrera && ops.indexOf(fila.carrera) < 0) fila.carrera = '';
  }
  function cambio(e) {
    const t = e.target;
    if (t.dataset.cat !== undefined) { S.proyecto.categoria = t.dataset.cat; if (t.dataset.cat === 'C' && S.proyecto.tipo && !/^I\+D\+i/.test(S.proyecto.tipo)) S.proyecto.tipo = ''; if (t.dataset.cat === 'B') S.pres.externos = []; guardarLocal(); render(null); return; }
    if (t.dataset.ml) {
      const arr = get(t.dataset.ml) || []; const i = arr.indexOf(t.value);
      if (t.checked && i < 0) arr.push(t.value); if (!t.checked && i >= 0) arr.splice(i, 1);
      set(t.dataset.ml, arr); guardarLocal(); pintarPanel(); pintarPasos(); return;
    }
    if (t.dataset.ck) { set(t.dataset.ck, t.checked); guardarLocal(); pintarPanel(); pintarPasos(); return; }
    if (t.dataset.resp) {
      const a = get(t.dataset.resp); a.resp = a.resp || [];
      const i = a.resp.indexOf(t.value); if (t.checked && i < 0) a.resp.push(t.value); if (!t.checked && i >= 0) a.resp.splice(i, 1);
      guardarLocal(); pintarPanel(); return;
    }
    const id = t.dataset.id; if (!id || !REG[id]) return;
    const r = REG[id]; let v = t.value;
    if (r.def.tipo === 'upper') { const pos = t.selectionStart; v = v.toUpperCase().replace(/\s{2,}/g, ' '); if (t.value !== v) { t.value = v; try { t.setSelectionRange(pos, pos); } catch (x) {} } }
    if (r.def.num) { const nv = v.replace(/\D/g, ''); if (nv !== v) { t.value = nv; v = nv; } }
    set(r.path, v); tocados[r.path] = true; marcar(id);
    if (r.def.tipo === 'textarea') { const w = document.getElementById('w-' + id); if (w) { const n = String(v).trim() ? String(v).trim().split(/\s+/).length : 0; w.textContent = n + ' palabras' + (r.def.max ? ' (máximo ' + r.def.max + ')' : ''); w.classList.toggle('mal', !!(r.def.max && n > r.def.max)); } }
    // dependencias entre campos
    if (r.base === 'perfil' && e.type === 'change') {
      const Pf = S.perfil;
      if (r.def.k === 'dominio') { Pf.linea = ''; Pf.sublinea = ''; Pf.subSec = []; guardarLocal(); render(r.path); return; }
      if (r.def.k === 'linea') { Pf.sublinea = ''; Pf.subSec = []; guardarLocal(); render(r.path); return; }
      if (r.def.k === 'sublinea') { Pf.subSec = (Pf.subSec || []).filter((x) => x !== Pf.sublinea); guardarLocal(); render(r.path); return; }
      if (r.def.k === 'cineAmplio') { Pf.cineDetallado = ''; guardarLocal(); render(r.path); return; }
      if (r.def.k === 'redNac' || r.def.k === 'redInt') { guardarLocal(); render(r.path); return; }
    }
    if (/^estudiantes\.\d+$/.test(r.base) && (r.def.k === 'unidad' || r.def.k === 'nivel')) { reponerCarrera(get(r.base)); guardarLocal(); render(r.path); return; }
    if (r.base === 'proyecto' && r.def.k === 'unidad') { guardarLocal(); render(r.path); return; }
    if (r.base === 'proyecto' && r.def.k === 'inicio' && e.type === 'change') { guardarLocal(); render(r.path); return; }
    if (r.def.tipo === 'select' && /^equipoUC\.\d+$/.test(r.base) && r.def.k === 'cargo') { guardarLocal(); render(r.path); return; }
    if (paso === 6) { const ip = $('#indPres'); if (ip) ip.innerHTML = indicadoresPres(M.calcPres(S)); }
    guardarLocal(); pintarPanel();
    if (e.type === 'change') pintarPasos();
  }
  function clic(e) {
    const t = e.target.closest('[data-acc],[data-ir]'); if (!t) return;
    if (t.dataset.ir !== undefined) { paso = Number(t.dataset.ir); render(null); window.scrollTo(0, 0); return; }
    const a = t.dataset.acc, l = t.dataset.lista, i = Number(t.dataset.i);
    const nuevo = (tipo) => ({ id: M.uid('x') });
    if (a === 'addUC') S.equipoUC.push({ id: M.uid('p'), tipo: 'Colaborador', cargo: t.dataset.cargo });
    else if (a === 'add') S[l].push({ id: M.uid('x') });
    else if (a === 'addP') S.perfil[t.dataset.k].push(PF.filaVacia(t.dataset.n));
    else if (a === 'quitarP') { if (confirm('¿Quitar este registro?')) S.perfil[t.dataset.k].splice(i, 1); else return; }
    else if (a === 'quitar') { if (confirm('¿Quitar este registro?')) S[l].splice(i, 1); else return; }
    else if (a === 'addObj') S.objetivos.push({ id: M.uid('o'), nombre: '', actividades: [{ id: M.uid('a'), nombre: '', ini1: '', fin1: '', resp: [], entregable: '' }] });
    else if (a === 'quitarObj') { if (confirm('¿Quitar este objetivo y sus actividades?')) S.objetivos.splice(i, 1); else return; }
    else if (a === 'addAct') S.objetivos[i].actividades.push({ id: M.uid('a'), nombre: '', ini1: '', fin1: '', resp: [], entregable: '' });
    else if (a === 'quitarAct') { if (confirm('¿Quitar esta actividad?')) S.objetivos[i].actividades.splice(Number(t.dataset.j), 1); else return; }
    else if (a === 'addPres') { (S.pres[t.dataset.k] = S.pres[t.dataset.k] || []).push({ id: M.uid('l') }); }
    else if (a === 'quitarPres') { if (confirm('¿Quitar este renglón?')) S.pres[t.dataset.k].splice(i, 1); else return; }
    guardarLocal(); render(null);
  }

  function init() {
    if (window.LOGO_B64) $('#logo').src = 'data:image/png;base64,' + window.LOGO_B64; else $('#logo').style.display = 'none';
    const main = $('#contenido');
    main.addEventListener('input', cambio); main.addEventListener('change', cambio);
    document.addEventListener('click', clic);
    $('#btnAnt').onclick = () => { if (paso > 0) { paso--; render(null); window.scrollTo(0, 0); } };
    $('#btnSig').onclick = () => { if (paso < PASOS.length - 1) { paso++; render(null); window.scrollTo(0, 0); } };
    window.addEventListener('beforeunload', (e) => { const r = M.revisar(S); if (S.proyecto.titulo && r.errores.length) { /* el avance queda en el navegador */ } });
    render(null);
  }
  window.__APP = { get S() { return S; }, render, M };
  init();
})();
