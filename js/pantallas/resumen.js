// Resumen al cerrar la sesión: logros, errores (con Quick Fix si eligió «al final») y palabras nuevas.
import { h } from '../util.js';
import { rachaActual } from '../store.js';
import { escenario } from '../datos.js';
import { ultimoResumen } from './charla.js';
import { ir } from '../app.js';

export function resumen() {
  const r = ultimoResumen;
  if (!r) return ir('#/inicio');
  const res = r.resumen || {};
  const esc = escenario(r.escenario);
  const min = Math.floor(r.segundos / 60);
  const seg = r.segundos % 60;
  return h(
    'section',
    { class: 'pantalla resumen' },
    h('h1', {}, '¡Sesión terminada!'),
    h('p', { class: 'suave' }, `${esc.icono} ${esc.nombre} · ${min} min ${seg} s · ${r.turnos} turnos`),
    h(
      'div',
      { class: 'fila-tarjetas' },
      h('div', { class: 'tarjeta dato', id: 'racha-resumen' }, h('span', { class: 'dato-num' }, `🔥 ${rachaActual()}`), h('span', { class: 'suave' }, 'racha')),
      r.segundos < 60 && h('div', { class: 'tarjeta dato' }, h('small', { class: 'suave' }, 'La racha cuenta con sesiones de 1 minuto o más.'))
    ),
    res.animo && h('p', { class: 'animo' }, res.animo),
    seccion('Lo que hiciste bien', (res.logros || []).map((l) => h('li', {}, l))),
    seccion(
      'Para mejorar',
      (res.errores || []).map((e) =>
        h('li', { class: 'error-resumen' }, h('div', { class: 'tachado' }, e.dijiste), h('div', { class: 'bien' }, e.mejor), h('small', { class: 'suave' }, e.por_que))
      )
    ),
    seccion('Palabras nuevas', (res.palabras || []).map((p) => h('li', {}, h('strong', {}, p.en), ` — ${p.es}`))),
    h('button', { class: 'btn btn-principal btn-ancho', onclick: () => ir('#/inicio') }, 'Volver al inicio')
  );
}

function seccion(titulo, items) {
  if (!items.length) return null;
  return h('div', { class: 'tarjeta' }, h('h3', {}, titulo), h('ul', { class: 'lista-simple' }, items));
}
