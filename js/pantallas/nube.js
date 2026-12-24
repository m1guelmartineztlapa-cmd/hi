// Pantallas del respaldo automático: la tarjeta de Perfil, la hoja con tu código y la de recuperar. Se cargan al usarlas.
import { h, aviso, hoyLocal } from '../util.js';
import { db, leerNube, ponerNube } from '../store.js';
import { hayAlgoQueGuardar } from '../respaldo.js';
import * as nube from '../nube.js';
import { ir } from '../app.js';

const diaLargo = (f) => new Date(`${f}T12:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' });

/** «hoy, 9:14», «ayer, 21:03» o «12 de diciembre». */
function cuandoFue(iso) {
  const d = new Date(iso);
  const dias = Math.round((new Date().setHours(12, 0, 0, 0) - new Date(d).setHours(12, 0, 0, 0)) / 864e5);
  const hora = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  return dias <= 0 ? `hoy, ${hora}` : dias === 1 ? `ayer, ${hora}` : diaLargo(hoyLocal(d));
}

function textoEstado(n) {
  if (!n || !n.confirmado) return 'Apagado. Al encenderlo te doy un código para recuperar tus datos.';
  if (!n.activo) return 'Apagado. Lo que ya subió sigue guardado en internet.';
  const base = n.cuando ? `Última copia: ${cuandoFue(n.cuando)}.` : hayAlgoQueGuardar() ? 'Aún no hay ninguna copia.' : 'Subirá después de tu primera práctica.';
  if (n.fallo === 'grande') return `${base} Tus datos ya no caben en la copia.`;
  if (n.fallo === 'lleno') return `${base} El servicio no tiene sitio para una copia nueva.`;
  return n.fallo ? `${base} El último intento no pudo subir: lo intentará más tarde.` : base;
}

/** Hoja de abajo (como la de la meta). Devuelve la función que la cierra. */
function hoja(id, titulo, ...hijos) {
  document.querySelector('.hoja-fondo')?.remove();
  const cerrar = () => {
    fondo.classList.add('saliendo');
    setTimeout(() => fondo.remove(), 160);
  };
  const fondo = h(
    'div',
    { class: 'hoja-fondo', onclick: (e) => e.target === fondo && cerrar() },
    h(
      'div',
      { class: 'hoja', id, role: 'dialog', 'aria-modal': 'true', 'aria-label': titulo, style: 'max-height:calc(100dvh - 24px);overflow-y:auto;overscroll-behavior:contain' },
      h('div', { class: 'hoja-asa', 'aria-hidden': 'true' }),
      h('h2', {}, titulo),
      ...hijos,
      h('button', { type: 'button', class: 'btn btn-texto btn-ancho', id: `${id}-cerrar`, onclick: cerrar }, 'Cerrar')
    )
  );
  document.body.append(fondo);
  return cerrar;
}

/** «Guardar en…»: la hoja de compartir del iPhone; donde no se pueda, se descarga. */
async function compartir(nombre, texto) {
  const archivo = new File([texto], nombre, { type: 'text/plain' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [archivo] })) {
    try {
      return await navigator.share({ files: [archivo] });
    } catch (e) {
      if (e && e.name === 'AbortError') return; // cerraste la hoja
    }
  }
  const enlace = h('a', { href: URL.createObjectURL(archivo), download: nombre });
  document.body.append(enlace);
  enlace.click();
  setTimeout(() => (URL.revokeObjectURL(enlace.href), enlace.remove()), 1000);
}

/** Tu código. Con `alConfirmar`, pide los 4 últimos caracteres para comprobar que lo guardaste. */
function hojaCodigo(codigo, alConfirmar) {
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(codigo);
      aviso('Código copiado.');
    } catch {
      aviso('Mantén el dedo sobre el código para copiarlo.', 5000);
    }
  };
  const archivo = () => compartir('hi-codigo-de-respaldo.txt', `hi · código de respaldo automático\n\n${codigo}\n\nPara recuperar: abre hi y toca «Tengo un código de respaldo». Si ya la usas: Perfil, Respaldo y datos, «Recuperar con un código».\nQuien tenga este código puede abrir tus datos: no lo compartas.\n`);
  let confirmar = null;
  if (alConfirmar) {
    const campo = h('input', { class: 'campo', id: 'confirmar-codigo', type: 'text', maxlength: '4', autocapitalize: 'characters', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', 'aria-label': 'Los 4 últimos caracteres de tu código' });
    const error = h('p', { class: 'suave pequeno', id: 'confirmar-error', 'aria-live': 'polite' });
    confirmar = h(
      'form',
      {
        onsubmit: (e) => {
          e.preventDefault();
          if (nube.limpiarCodigo(campo.value) !== nube.limpiarCodigo(codigo).slice(-4)) return (error.textContent = 'No coinciden. Mira los 4 últimos del código que guardaste.');
          cerrar();
          alConfirmar();
        },
      },
      h('label', { class: 'etiqueta-campo' }, 'Para comprobar que lo guardaste, escribe los 4 últimos', campo),
      error,
      h('button', { type: 'submit', class: 'btn btn-principal btn-ancho', id: 'activar-nube' }, 'Encender el respaldo')
    );
  }
  const cerrar = hoja(
    'hoja-codigo',
    'Tu código de respaldo',
    h('p', { class: 'suave' }, 'Guárdalo fuera de este teléfono (en tu correo, en un papel o en otro aparato). Sin él nadie puede abrir tus copias, ni tú.'),
    h('p', { id: 'codigo-nube', style: 'font:600 1.3rem/1.8 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.05em;text-align:center;user-select:all;-webkit-user-select:all' }, codigo),
    h('div', { class: 'fila', style: 'justify-content:center' }, h('button', { type: 'button', class: 'btn btn-secundario', id: 'copiar-codigo', onclick: copiar }, 'Copiar'), h('button', { type: 'button', class: 'btn btn-secundario', id: 'guardar-codigo', onclick: archivo }, 'Guardar en…')),
    confirmar
  );
}

/** Enciende el respaldo automático. La primera vez crea el código y pide confirmar que lo guardaste. */
export function encender(alCambiar = () => {}) {
  let n = leerNube();
  const activar = () => {
    ponerNube({ ...leerNube(), activo: true, confirmado: true, desde: hoyLocal(), fallo: null });
    alCambiar();
    nube.subir().then((r) => {
      if (r === 'ok') aviso('Copia guardada en internet.');
      alCambiar();
    });
  };
  if (n && n.confirmado) return activar();
  // El código a medio confirmar se guarda ya: si el iPhone cierra la app mientras lo pegas en otra, sigue siendo el mismo.
  if (!n) ponerNube((n = { codigo: nube.nuevoCodigo(), activo: false, confirmado: false }));
  hojaCodigo(n.codigo, activar);
}

/** La tarjeta de Perfil › Respaldo y datos. */
export function panel() {
  const caja = h('div', { class: 'tarjeta interruptores', id: 'respaldo-auto' });
  const pintar = () => {
    const n = leerNube();
    const listo = !!(n && n.confirmado);
    const llave = h('input', {
      type: 'checkbox',
      switch: true,
      id: 'nube-auto',
      checked: listo && !!n.activo,
      onchange: () => {
        if (llave.checked) return (llave.checked = false), encender(pintar); // no se enciende hasta confirmar el código
        ponerNube({ ...leerNube(), activo: false, fallo: null });
        pintar();
      },
    });
    const borrar = async (e) => {
      if (!confirm('¿Borrar las copias guardadas en internet? El código dejará de servir y el respaldo automático se apaga.')) return;
      e.target.disabled = true;
      try {
        await nube.borrarCopiasNube();
        aviso('Copias de internet borradas.');
      } catch (error) {
        aviso(error.message, 5000);
      }
      pintar();
    };
    caja.replaceChildren(
      h('label', { class: 'interruptor' }, llave, h('span', { class: 'inter-texto' }, 'Respaldo automático', h('small', {}, 'Una copia al día en internet, cifrada en tu teléfono: nadie más puede leerla.'))),
      h('p', { class: 'suave pequeno', id: 'estado-nube', 'aria-live': 'polite' }, textoEstado(n)),
      listo ? h('button', { type: 'button', class: 'btn btn-secundario btn-ancho', id: 'ver-codigo', onclick: () => hojaCodigo(leerNube().codigo) }, 'Ver mi código') : '',
      h('button', { type: 'button', class: 'btn btn-secundario btn-ancho', id: 'recuperar-perfil', onclick: () => hojaRecuperar({ reemplaza: true, codigo: listo ? leerNube().codigo : '' }) }, 'Recuperar con un código'),
      listo ? h('button', { type: 'button', class: 'btn btn-texto btn-ancho', id: 'borrar-nube', onclick: borrar }, 'Borrar copias de internet') : ''
    );
  };
  pintar();
  return caja;
}

/** «31 prácticas, la última hoy»: para comparar lo del teléfono con lo de la copia. */
function cuantas({ sesiones }) {
  const u = sesiones.at(-1);
  const f = u && (u.fecha || hoyLocal(new Date(u.inicio)));
  return `${sesiones.length} ${sesiones.length === 1 ? 'práctica' : 'prácticas'}${f ? `, la última ${f === hoyLocal() ? 'hoy' : `el ${diaLargo(f)}`}` : ''}`;
}

/**
 * Pega tu código, mira qué trae y recupéralo. En la bienvenida no hay nada que perder. Desde Perfil (reemplaza: true) la copia
 * sustituye lo de este teléfono: antes se confirma, con las prácticas de cada lado. codigo: el tuyo, ya puesto.
 */
export function hojaRecuperar({ reemplaza = false, codigo: mio = '' } = {}) {
  const campo = h('textarea', { class: 'campo', id: 'entrada-codigo', rows: '2', style: 'font:inherit;letter-spacing:.03em', autocapitalize: 'characters', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', placeholder: 'XXXX-XXXX-…', 'aria-label': 'Tu código de respaldo' });
  campo.value = mio;
  const resultado = h('div', { id: 'resultado-nube', 'aria-live': 'polite' });
  const buscar = h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'buscar-nube' }, 'Buscar mis datos');
  const decir = (texto) => resultado.replaceChildren(h('p', { class: 'suave' }, texto));

  async function mostrar(secretos, copias, codigo, dia) {
    decir('Abriendo…');
    const otra = h('select', { class: 'campo', id: 'otra-fecha' }, copias.map((c) => h('option', { value: c.dia, selected: c.dia === dia }, diaLargo(c.dia))));
    otra.addEventListener('change', () => mostrar(secretos, copias, codigo, otra.value));
    const elegir = copias.length > 1 ? h('label', { class: 'etiqueta-campo' }, 'Elegir otra fecha', otra) : '';
    let datos;
    try {
      datos = await nube.abrirCopia(secretos, dia);
    } catch (e) {
      // Si una copia no abre, se puede probar con la de otro día.
      return resultado.replaceChildren(h('p', { class: 'suave' }, e.message), elegir);
    }
    const practicas = datos.sesiones.length;
    buscar.className = 'btn btn-secundario btn-ancho'; // ahora el botón importante es «Recuperar»
    resultado.replaceChildren(
      h('p', { id: 'resumen-nube' }, h('strong', {}, `Copia del ${diaLargo(dia)}`), h('br'), `Nivel ${(datos.perfil && datos.perfil.nivel) || 'A1'} · ${practicas} ${practicas === 1 ? 'práctica' : 'prácticas'}`),
      elegir,
      h(
        'button',
        {
          type: 'button',
          class: 'btn btn-principal btn-ancho',
          id: 'recuperar-nube',
          onclick: () => {
            const n = leerNube();
            const otro = n && n.confirmado && n.activo && nube.limpiarCodigo(n.codigo) !== nube.limpiarCodigo(codigo);
            if (reemplaza && !confirm(`¿Cambiar todo lo de este teléfono por la copia del ${diaLargo(dia)}?\n\nEn este teléfono: ${cuantas(db())}.\nEn la copia: ${cuantas(datos)}.\n\nLo que no esté en la copia se pierde y no se puede deshacer.${otro ? ' Desde ahora el respaldo usará este código, no el que tenías.' : ''}`)) return;
            try {
              nube.recuperar(datos, codigo, dia);
            } catch (e) {
              return aviso(e.message, 5000);
            }
            cerrar();
            aviso('Listo: quedó como antes.', 5000);
            ir(db().perfil && db().perfil.listo ? '#/inicio' : '#/bienvenida');
          },
        },
        'Recuperar'
      )
    );
  }

  buscar.addEventListener('click', async () => {
    const codigo = campo.value;
    buscar.disabled = true;
    decir('Buscando…');
    try {
      const { secretos, copias } = await nube.buscarCopias(codigo);
      await mostrar(secretos, copias, codigo, copias[0].dia);
    } catch (e) {
      decir(e.message);
    }
    buscar.disabled = false;
  });
  const pide = mio ? 'Tu código ya está puesto.' : 'Pega el código que guardaste.';
  const cerrar = hoja('hoja-recuperar', reemplaza ? 'Recuperar con un código' : 'Recuperar con tu código', h('p', { class: 'suave' }, reemplaza ? `${pide} Antes de cambiar nada verás qué trae la copia.` : pide), campo, buscar, resultado);
}
