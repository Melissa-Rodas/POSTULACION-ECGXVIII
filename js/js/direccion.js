(function () {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const CL = 'ecg18_siguiente';
  if (window.LOGO_B64) $('#logo').src = 'data:image/png;base64,' + window.LOGO_B64;
  try { const v = localStorage.getItem(CL); if (v) $('#sig').value = v; } catch (e) {}
  let items = [];
  const cod = (n) => 'ECG-' + String(n).padStart(2, '0');
  async function cargar() {
    items = [];
    for (const f of Array.from($('#arch').files)) {
      const it = { f, buf: await f.arrayBuffer(), previo: '', error: '' };
      try { it.previo = (await window.PerfilDocx.leerCodigo(it.buf)).codigo; } catch (e) { it.error = e.message || String(e); }
      items.push(it);
    }
    pintar();
  }
  function pintar() {
    const ini = Math.max(1, parseInt($('#sig').value, 10) || 1);
    let n = ini; let h = '<table><tr><th>#</th><th>Archivo</th><th>Código actual</th><th>Código nuevo</th></tr>';
    items.forEach((it, i) => { h += '<tr><td>' + (i + 1) + '</td><td>' + esc(it.f.name) + '</td><td>' + (it.error ? '<span style="color:#b00020">' + esc(it.error) + '</span>' : esc(it.previo || '—')) + '</td><td>' + (it.error ? '' : '<b>' + cod(n++) + '</b>') + '</td></tr>'; });
    $('#lista').innerHTML = items.length ? h + '</table>' : '';
    $('#go').disabled = !items.some((x) => !x.error);
  }
  $('#arch').onchange = cargar; $('#sig').oninput = pintar;
  $('#go').onclick = async () => {
    const res = $('#res'); res.innerHTML = '<div class="caja info">Procesando…</div>';
    try {
      let n = Math.max(1, parseInt($('#sig').value, 10) || 1); const zip = new JSZip(); const filas = [];
      for (const it of items) {
        if (it.error) continue;
        const c = cod(n++); const out = await window.PerfilDocx.sellarCodigo(it.buf, c);
        zip.file(c + '_' + it.f.name.replace(/^ECG-\d+_/, ''), out); filas.push([c, it.f.name]);
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'Perfiles_numerados_' + filas[0][0] + '_a_' + filas[filas.length - 1][0] + '.zip'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
      try { localStorage.setItem(CL, String(n)); } catch (e) {}
      $('#sig').value = n; items = []; $('#arch').value = ''; $('#lista').innerHTML = ''; $('#go').disabled = true;
      res.innerHTML = '<div class="caja ok"><b>Listo.</b> Siguiente número: <b>' + cod(n) + '</b>. Códigos asignados (cópielos al registro de recepción):<table>' + filas.map((x) => '<tr><td><b>' + x[0] + '</b></td><td>' + esc(x[1]) + '</td></tr>').join('') + '</table></div>';
    } catch (e) { res.innerHTML = '<div class="caja err">No se pudo numerar: ' + esc(e.message || e) + '</div>'; }
  };
})();
