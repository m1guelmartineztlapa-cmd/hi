// Primer uso: bienvenida → cuestionario (8 pantallas) → «tu plan» → clave de Gemini.
import { h, aviso } from '../util.js';
import { PREGUNTAS, armarPlan } from '../datos.js';
import { db, guardar, guardarPerfil, leerClave, guardarClave } from '../store.js';
import { probarClave } from '../gemini.js';
import { crearAvatar } from '../avatar.js';
import { ir } from '../app.js';
import { cambiarMeta } from '../rutina.js';
import { entradaImportar } from './perfil.js';
import { icono, ICONO_CATEGORIA } from '../iconos.js';
import { botonRecuperar } from '../respaldo.js';

let borrador = {};

export function bienvenida() {
  borrador = { ...(db().perfil || {}) };
  const zuri = crearAvatar('escena', 'zuri');
  setTimeout(() => zuri.gesto('saludar'), 700);
  const archivo = entradaImportar();
  return h(
    'section',
    { class: 'pantalla centrada bienvenida' },
    h('div', { class: 'zuri-saluda' }, zuri.el),
    h(
      'div',
      { class: 'bienvenida-texto' },
      h('h1', {}, 'Aprende inglés hablando conmigo'),
      h('p', { class: 'suave' }, 'Soy Zuri. De noche trabajo en la radio y de día te corrijo sin prisa. Tú hablas, yo escucho; todo se queda en este teléfono.'),
      h('button', { class: 'btn btn-principal btn-ancho', onclick: () => ir('#/cuestionario/1') }, 'Empezar'),
      botonRecuperar(() => ir('#/inicio')),
      archivo,
      h('button', { class: 'btn btn-texto btn-ancho', id: 'codigo-inicio', onclick: () => import('./nube.js').then((m) => m.hojaRecuperar()).catch(() => aviso('No se pudo abrir. Revisa tu internet.')) }, 'Tengo un código de respaldo'),
      h('button', { class: 'btn btn-texto btn-ancho', id: 'importar-inicio', onclick: () => archivo.click() }, 'Ya tengo un respaldo: importarlo')
    )
  );
}

export function cuestionario(num) {
  const i = Math.max(1, Math.min(PREGUNTAS.length, Number(num) || 1)) - 1;
  const p = PREGUNTAS[i];
  const total = PREGUNTAS.length;
  let valor = borrador[p.id] ?? (p.multiple ? [] : undefined);

  const siguiente = () => {
    if (i + 1 < total) return ir(`#/cuestionario/${i + 2}`);
    guardarPerfil({ ...borrador, listo: false });
    if (borrador.minutos) cambiarMeta(borrador.minutos); // antes se quedaba en 20 aunque eligieras otra
    ir('#/plan');
  };

  const btnSeguir = h('button', { class: 'btn btn-principal btn-ancho', disabled: true, onclick: siguiente }, i + 1 < total ? 'Continuar' : 'Ver mi plan');
  const actualizarBoton = () => {
    btnSeguir.disabled = p.texto ? !String(valor || '').trim() : p.multiple ? !valor.length : valor === undefined;
  };
  if (p.texto) {
    const campo = h('input', { class: 'campo', type: 'text', id: 'campo-' + p.id, placeholder: p.placeholder || '', maxlength: '30', autocomplete: 'given-name', value: valor || '' });
    campo.addEventListener('input', () => {
      valor = campo.value.trim();
      borrador[p.id] = valor;
      actualizarBoton();
    });
    const form = h('form', { class: 'opciones', onsubmit: (e) => (e.preventDefault(), !btnSeguir.disabled && siguiente()) }, campo, btnSeguir);
    actualizarBoton();
    setTimeout(() => campo.focus(), 50);
    return h(
      'section',
      { class: 'pantalla cuestionario' },
      barraCuestionario(i, total),
      preguntaZuri(p.titulo),
      p.ayuda && h('p', { class: 'suave' }, p.ayuda),
      form
    );
  }

  const opciones = (p.opciones || []).map((o) => {
    const elegida = p.multiple ? valor.includes(o.v) : valor === o.v;
    const b = h(
      'button',
      { class: `opcion${elegida ? ' elegida' : ''}`, 'aria-pressed': String(elegida), dataset: { valor: o.v } },
      h('span', { class: 'opcion-titulo' }, o.t),
      o.d && h('span', { class: 'opcion-detalle' }, o.d)
    );
    b.addEventListener('click', () => {
      if (p.multiple) {
        valor = valor.includes(o.v) ? valor.filter((x) => x !== o.v) : [...valor, o.v];
        b.classList.toggle('elegida');
        b.setAttribute('aria-pressed', String(valor.includes(o.v)));
        borrador[p.id] = valor;
        actualizarBoton();
      } else {
        valor = o.v;
        borrador[p.id] = valor;
        siguiente(); // una sola opción: avanza al tocar
      }
    });
    return b;
  });
  actualizarBoton();

  return h(
    'section',
    { class: 'pantalla cuestionario' },
    barraCuestionario(i, total),
    preguntaZuri(p.titulo),
    p.ayuda && h('p', { class: 'suave' }, p.ayuda),
    h('div', { class: `opciones${p.multiple ? ' rejilla' : ''}` }, opciones),
    p.multiple && h('div', { class: 'pie-fijo' }, btnSeguir)
  );
}

/** Las preguntas las hace Zuri. */
const preguntaZuri = (t) => h('div', { class: 'comenta pregunta' }, crearAvatar('chico', 'zuri').el, h('h1', {}, t));

function barraCuestionario(i, total) {
  return h(
    'div',
    { class: 'barra-sup' },
    h('button', { class: 'btn-icono', 'aria-label': 'Volver', onclick: () => (i === 0 ? ir('#/bienvenida') : ir(`#/cuestionario/${i}`)) }, '←'),
    h('div', { class: 'progreso', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': total, 'aria-valuenow': i + 1 }, h('div', { class: 'progreso-lleno', style: `width:${((i + 1) / total) * 100}%` })),
    h('span', { class: 'paso' }, `${i + 1}/${total}`)
  );
}

export function plan() {
  const perfil = db().perfil;
  if (!perfil) return ir('#/bienvenida');
  const pl = armarPlan(perfil);
  return h(
    'section',
    { class: 'pantalla plan' },
    h('div', { class: 'barra-sup' }, h('button', { class: 'btn-icono', 'aria-label': 'Volver', onclick: () => ir(`#/cuestionario/${PREGUNTAS.length}`) }, '←')),
    h('h1', {}, 'Tu plan'),
    h('p', { class: 'suave' }, 'Lo armamos con tus respuestas. Lo puedes cambiar cuando quieras en Perfil.'),
    h('div', { class: 'tarjeta' }, h('h3', {}, 'Nivel de partida'), h('p', {}, pl.nivel)),
    h('div', { class: 'tarjeta' }, h('h3', {}, 'Meta diaria'), h('p', {}, `${pl.minutos} minutos de conversación al día.`)),
    h(
      'div',
      { class: 'tarjeta' },
      h('h3', {}, 'Para empezar'),
      h('ul', { class: 'lista-escenarios' }, pl.escenarios.map((e) => h('li', {}, h('span', { class: 'emoji' }, icono(ICONO_CATEGORIA[e.categoria] || 'hablar')), h('span', {}, h('strong', {}, e.nombre), h('br'), h('small', { class: 'suave' }, e.objetivo)))))
    ),
    h('div', { class: 'tarjeta' }, h('h3', {}, 'Cuándo practicar'), h('p', {}, `Te conviene ${pl.cuando}.`)),
    h('button', { class: 'btn btn-principal btn-ancho', onclick: () => ir('#/clave') }, 'Continuar')
  );
}

/** Bloque reutilizable (primer uso y Ajustes): campo de clave + probar. */
export function bloqueClave({ alGuardar } = {}) {
  const entrada = h('input', { type: 'password', class: 'campo', placeholder: 'Pega aquí tu clave', autocomplete: 'off', spellcheck: 'false', value: leerClave() });
  const estado = h('p', { class: 'estado-clave suave', 'aria-live': 'polite' });
  const probar = h('button', { class: 'btn btn-secundario' }, 'Probar');
  probar.addEventListener('click', async () => {
    if (!entrada.value.trim()) return (estado.textContent = 'Primero pega la clave.');
    guardarClave(entrada.value);
    probar.disabled = true;
    estado.textContent = 'Probando…';
    try {
      await probarClave();
      estado.textContent = 'La clave funciona.';
      db().ajustes.demo = false;
      guardar();
      alGuardar && alGuardar();
    } catch (e) {
      estado.textContent = `${e.message}`;
    } finally {
      probar.disabled = false;
    }
  });
  return h('div', { class: 'bloque-clave' }, entrada, h('div', { class: 'fila' }, probar), estado);
}

export function clave() {
  const perfil = db().perfil;
  if (!perfil) return ir('#/bienvenida');
  const terminar = (demo) => {
    db().ajustes.demo = demo;
    perfil.listo = true;
    guardarPerfil(perfil);
    ir('#/inicio');
  };
  const btnEmpezar = h('button', { class: 'btn btn-principal btn-ancho' }, 'Guardar y empezar');
  btnEmpezar.addEventListener('click', () => {
    if (!leerClave()) {
      const campo = document.querySelector('.bloque-clave input');
      if (campo && campo.value.trim()) guardarClave(campo.value);
    }
    if (!leerClave()) return aviso('Pega tu clave o elige el modo demo.');
    terminar(false);
  });
  return h(
    'section',
    { class: 'pantalla clave' },
    h('div', { class: 'barra-sup' }, h('button', { class: 'btn-icono', 'aria-label': 'Volver', onclick: () => ir('#/plan') }, '←')),
    h('h1', {}, 'Conecta a tu tutora'),
    h('p', { class: 'suave' }, 'Tu tutora usa Gemini, la IA de Google. Necesitas una clave gratis (2 minutos):'),
    h(
      'ol',
      { class: 'pasos' },
      h('li', {}, 'Entra a ', h('a', { href: 'https://aistudio.google.com/apikey', target: '_blank', rel: 'noopener' }, 'aistudio.google.com/apikey'), ' con tu cuenta de Google.'),
      h('li', {}, 'Toca «Create API key» (Crear clave).'),
      h('li', {}, 'Copia la clave y pégala aquí abajo.'),
      h('li', {}, 'Toca «Probar». Usa 1 petición de tu límite gratis.')
    ),
    bloqueClave(),
    h('div', { class: 'nota' }, h('strong', {}, 'Privacidad: '), 'en el nivel gratuito, Google puede usar tus audios y textos para mejorar sus productos. No digas datos personales al practicar. La clave se guarda solo en este dispositivo.'),
    btnEmpezar,
    h('button', { class: 'btn btn-texto btn-ancho', onclick: () => terminar(true) }, 'Probar en modo demo (sin clave)'),
    h('p', { class: 'suave pequeno centrado' }, 'El modo demo usa respuestas de ejemplo: sirve para conocer la app, no para practicar de verdad.')
  );
}
