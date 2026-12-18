/* Validaciones de formato. Cada función devuelve '' si el valor es correcto o el mensaje de error. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.VAL = factory();
})(this, function () {
  'use strict';
  const vacio = (v) => v === undefined || v === null || String(v).trim() === '';

  function cedulaValida(c) {
    if (!/^\d{10}$/.test(c)) return false;
    const prov = parseInt(c.slice(0, 2), 10);
    if (!((prov >= 1 && prov <= 24) || prov === 30)) return false;
    const t = parseInt(c[2], 10);
    if (t > 5) return false;
    let suma = 0;
    for (let i = 0; i < 9; i++) {
      let x = parseInt(c[i], 10) * (i % 2 === 0 ? 2 : 1);
      if (x > 9) x -= 9;
      suma += x;
    }
    const dv = (10 - (suma % 10)) % 10;
    return dv === parseInt(c[9], 10);
  }

  const V = {
    requerido: (v) => (vacio(v) ? 'Este campo es obligatorio.' : ''),
    cedula: (v) => {
      if (vacio(v)) return 'Ingrese la cédula (10 dígitos, sin guiones ni espacios).';
      const s = String(v).trim();
      if (!/^\d+$/.test(s)) return 'Solo números, sin guiones ni espacios.';
      if (s.length !== 10) return 'La cédula debe tener 10 dígitos.';
      return cedulaValida(s) ? '' : 'La cédula no es válida. Revise los dígitos.';
    },
    idExterno: (v) => {
      if (vacio(v)) return 'Ingrese la cédula o el número de pasaporte.';
      const s = String(v).trim();
      if (!/^[A-Za-z0-9]{5,20}$/.test(s)) return 'Use solo letras y números (de 5 a 20 caracteres), sin guiones ni espacios.';
      if (/^\d{10}$/.test(s) && !cedulaValida(s)) return 'Si es una cédula ecuatoriana, no es válida. Revise los dígitos.';
      return '';
    },
    nombre: (v) => {
      if (vacio(v)) return 'Este campo es obligatorio.';
      if (!/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' .-]{2,60}$/.test(String(v).trim())) return 'Use solo letras (sin números ni símbolos).';
      return '';
    },
    correoInst: (v) => {
      if (vacio(v)) return 'Ingrese el correo institucional.';
      return /^[A-Za-z0-9._-]+@ucacue\.edu\.ec$/i.test(String(v).trim()) ? '' : 'Debe ser un correo institucional terminado en @ucacue.edu.ec.';
    },
    telefono: (v) => {
      if (vacio(v)) return 'Ingrese un teléfono de contacto.';
      const s = String(v).replace(/[\s-]/g, '');
      return /^(09\d{8}|0[2-7]\d{7})$/.test(s) ? '' : 'Celular de 10 dígitos (09XXXXXXXX) o fijo de 9 dígitos con código de área, sin espacios.';
    },
    fecha: (v) => {
      if (vacio(v)) return 'Seleccione una fecha.';
      return /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v)) ? '' : 'Fecha no válida.';
    },
    monto: (v) => {
      if (vacio(v)) return 'Ingrese el valor en dólares.';
      const n = Number(v);
      if (!isFinite(n) || n < 0) return 'Ingrese un valor numérico mayor o igual a 0.';
      if (Math.round(n * 100) !== n * 100 && Math.abs(Math.round(n * 100) - n * 100) > 1e-6) return 'Use máximo 2 decimales.';
      return '';
    },
    montoOpc: (v) => (vacio(v) ? '' : V.monto(v)),
    montoPositivo: (v) => {
      const e = V.monto(v); if (e) return e;
      return Number(v) > 0 ? '' : 'El valor debe ser mayor a 0.';
    },
    entero: (v) => (vacio(v) ? 'Ingrese un número entero.' : /^\d+$/.test(String(v).trim()) && Number(v) > 0 ? '' : 'Ingrese un número entero mayor a 0.'),
    anio: (v, ref) => {
      if (vacio(v)) return 'Ingrese el año (4 dígitos).';
      const n = Number(v), act = (ref || new Date()).getFullYear();
      if (!/^\d{4}$/.test(String(v))) return 'Use 4 dígitos, por ejemplo 2024.';
      return n >= act - 5 && n <= act ? '' : 'Debe estar entre ' + (act - 5) + ' y ' + act + ' (últimos 5 años).';
    },
    issn: (v) => (vacio(v) ? 'Ingrese el ISSN (formato 1234-5678).' : /^\d{4}-\d{3}[\dXx]$/.test(String(v).trim()) ? '' : 'Formato ISSN: 1234-5678.'),
    isbn: (v) => {
      if (vacio(v)) return 'Ingrese el ISBN.';
      const s = String(v).replace(/[\s-]/g, '');
      return /^(\d{9}[\dXx]|\d{13})$/.test(s) ? '' : 'El ISBN debe tener 10 o 13 dígitos.';
    },
    doi: (v) => (vacio(v) ? 'Ingrese el DOI (por ejemplo 10.1016/j.xxxx.2023.01.001).' : /^10\.\d{4,9}\/\S+$/.test(String(v).trim()) ? '' : 'El DOI debe empezar con 10. y tener la forma 10.xxxx/xxxxx (sin https://doi.org/).'),
    sinEnlaces: (v) => (/https?:\/\/|www\./i.test(String(v || '')) ? 'No pegue enlaces: redacte el texto.' : ''),
    palabras: (max) => (v) => {
      const n = String(v || '').trim().split(/\s+/).filter(Boolean).length;
      return n > max ? 'Máximo ' + max + ' palabras (lleva ' + n + ').' : '';
    },
  };
  V.cedulaValida = cedulaValida;
  return V;
});
