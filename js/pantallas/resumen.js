// Resumen al cerrar la sesión: logros, errores (con Quick Fix si eligió «al final») y palabras nuevas.
import { h } from '../util.js';
import { rachaActual, progresoNivel } from '../store.js';
import { Avatar } from '../avatar.js';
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
    // Fase 1.5: repeticiones acertadas en el bucle «dilo».
    r.corregidasVivo > 0 && h('div', { class: 'tarjeta en-vivo', id: 'en-vivo' }, h('strong', {}, `✅ Corregiste ${r.corregidasVivo} ${r.corregidasVivo === 1 ? 'error' : 'errores'} en vivo`), h('p', { class: 'suave pequeno' }, 'Los repetiste bien en el momento. Así se quedan.')),
    res.animo && h('p', { class: 'animo' }, res.animo),
    res.nivel_sesion && h('div', { class: 'tarjeta', id: 'nivel-sesion' }, h('h3', {}, `Nivel de hoy: ${res.nivel_sesion}`), res.motivo && h('p', { class: 'suave pequeno' }, res.motivo), lineaProgreso()),
    seccion('Lo que hiciste bien', (res.logros || []).map((l) => h('li', {}, l))),
    seccion(
      'Para mejorar',
      (res.errores || []).map((e) =>
        h('li', { class: 'error-resumen' }, h('div', { class: 'tachado' }, e.dijiste), h('div', { class: 'bien' }, e.mejor), h('small', { class: 'suave' }, e.por_que))
      )
    ),
    seccionFrases(r.frases),
    seccion('Palabras nuevas', (res.palabras || []).map((p) => h('li', {}, h('strong', {}, p.en), ` — ${p.es}`))),
    h('button', { class: 'btn btn-principal btn-ancho', onclick: () => ir('#/inicio') }, 'Volver al inicio')
  );
}

/** «Nivel A1 · hacia A2: 2/3 sesiones» */
export function lineaProgreso() {
  const p = progresoNivel();
  return h('p', { class: 'progreso-nivel' }, p.siguiente ? `Nivel ${p.nivel} · hacia ${p.siguiente}: ${p.n}/${p.meta} sesiones` : `Nivel ${p.nivel} · nivel máximo de la app`);
}

/** Pantalla de celebración al subir de nivel. */
export function nivelSubido() {
  const r = ultimoResumen;
  if (!r || !r.subida) return ir('#/inicio');
  const eva = new Avatar('grande');
  eva.emocion('celebrando');
  setTimeout(() => eva.estado('hablando'), 300);
  setTimeout(() => eva.estado('reposo'), 1800);
  return h(
    'section',
    { class: 'pantalla centrada celebracion', id: 'celebracion' },
    h('div', { class: 'confeti', 'aria-hidden': 'true' }, '🎉'),
    eva.el,
    h('h1', {}, `¡Subiste a ${r.subida.a}!`),
    h('p', { class: 'suave' }, `Tres sesiones seguidas hablando a nivel ${r.subida.a}. Desde ahora Eva te hablará un poco más avanzado.`),
    r.subida.motivo && h('p', { class: 'nota' }, r.subida.motivo),
    h('button', { class: 'btn btn-principal btn-ancho', onclick: () => ir('#/resumen') }, 'Ver el resumen')
  );
}

/** Fase 1.3: frases nuevas y repasadas, y cuáles salieron bien. */
function seccionFrases(fr) {
  if (!fr || (!fr.nuevas.length && !fr.repasadas.length)) return null;
  const marca = (x) => (x.bien ? '✅ la usaste bien' : x.usada ? '🟡 la intentaste: repásala' : '⏳ aún no la usaste');
  const item = (x) => h('li', {}, h('strong', {}, x.en), x.es ? ` — ${x.es}` : '', h('br'), h('small', { class: 'suave' }, marca(x)));
  return h(
    'div',
    { class: 'tarjeta', id: 'frases-resumen' },
    h('h3', {}, 'Frases'),
    fr.nuevas.length ? h('p', { class: 'suave pequeno' }, `Nuevas hoy (${fr.nuevas.length}). Eva te las repasará mañana.`) : null,
    fr.nuevas.length ? h('ul', { class: 'lista-frases' }, fr.nuevas.map(item)) : null,
    fr.repasadas.length ? h('p', { class: 'suave pequeno' }, `Repasadas (${fr.repasadas.length})`) : null,
    fr.repasadas.length ? h('ul', { class: 'lista-frases' }, fr.repasadas.map(item)) : null
  );
}

function seccion(titulo, items) {
  if (!items.length) return null;
  return h('div', { class: 'tarjeta' }, h('h3', {}, titulo), h('ul', { class: 'lista-simple' }, items));
}
