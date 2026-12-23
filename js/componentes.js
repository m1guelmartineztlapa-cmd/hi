// Piezas que comparten las pantallas: listas agrupadas (como Ajustes del iPhone), la cabecera de una subpantalla, la barra de la
// meta de hoy, la hoja para cambiarla, los segmentos de avance
// y la tira de los últimos 7 días. Todo se dibuja con los datos del teléfono (0 peticiones).
import { h, hoyLocal } from './util.js';
import { db } from './store.js';
import { METAS, metaMinutos, cambiarMeta } from './rutina.js';
import { cumplida, sumarDias } from './racha.js';
import { icono, macizo } from './iconos.js';

/** Minutos y meta de hoy (la meta guardada en el día manda; si no hay día, la meta elegida). */
export function hoyEnMeta() {
  const reg = (db().diario || {})[hoyLocal()];
  const meta = (reg && reg.meta) || metaMinutos();
  return { min: Math.floor(((reg && reg.segundos) || 0) / 60), meta };
}

/** Un grupo de filas con su título. Las filas vacías (false/null) se saltan. */
export const grupo = (titulo, filas, extra = {}) =>
  h('section', { class: 'grupo', ...extra }, titulo && h('h2', { class: 'grupo-titulo' }, titulo), h('ul', { class: 'filas' }, filas.filter(Boolean).map((f) => h('li', {}, f))));

/** Una fila: icono de color, título, detalle, valor de ahora y flecha. Con `alTocar` es un botón. */
export function fila({ id, ico, tono, titulo, detalle, valor, alTocar, flecha = true, datos }) {
  const b = h(
    alTocar ? 'button' : 'div',
    { class: 'fila-lista', ...(alTocar ? { type: 'button', onclick: alTocar } : {}), ...(id ? { id } : {}), ...(datos ? { dataset: datos } : {}) },
    ico && macizo(ico),
    h('span', { class: 'fila-info' }, h('strong', {}, titulo), detalle && h('small', {}, detalle)),
    valor != null && valor !== '' && h('span', { class: 'fila-valor' }, valor),
    alTocar && flecha && icono('flecha', 'ico-flecha')
  );
  if (tono) b.style.setProperty('--tono', `var(--t-${tono})`);
  return b;
}

/** Cabecera de una subpantalla: volver y título grande. */
export const cabezaSub = (titulo, volverA, nombreVolver, id = 'volver') =>
  h('header', { class: 'cabeza-sub' }, h('button', { type: 'button', class: 'btn-redondo', id, 'aria-label': `Volver a ${nombreVolver}`, onclick: () => (location.hash = volverA) }, icono('atras')), h('h1', { class: 'titulo-grande' }, titulo));

/** Avance en segmentos (como en Disciplinas): `llenos` de `total`, el último puede ir a medias. */
export function segmentos(frac, total = 10) {
  const x = Math.max(0, Math.min(1, frac || 0)) * total;
  return h('span', { class: 'segmentos', 'aria-hidden': 'true' }, Array.from({ length: total }, (_, i) => h('i', { style: `--f:${Math.round(Math.max(0, Math.min(1, x - i)) * 100)}%` })));
}

/** «12/20 min» con su barra. Tocarla abre la hoja para cambiar la meta. */
export function barraMeta({ id = 'minutos', alCambiar } = {}) {
  const { min, meta } = hoyEnMeta();
  return h(
    'button',
    { type: 'button', class: `barra-meta${min >= meta ? ' logrado' : ''}`, id, 'aria-label': `${min} de ${meta} minutos hoy. Toca para cambiar tu meta diaria`, onclick: () => abrirHojaMeta(alCambiar) },
    h('span', { class: 'bm-num' }, h('strong', {}, String(min)), h('span', {}, `/${meta} min`)),
    segmentos(min / meta, 10)
  );
}

/** Hoja de abajo con las metas de 5 a 60. Al elegir una se guarda y se cierra. */
export function abrirHojaMeta(alCambiar) {
  document.querySelector('.hoja-fondo')?.remove();
  const actual = metaMinutos();
  const cerrar = () => {
    fondo.classList.add('saliendo');
    setTimeout(() => fondo.remove(), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 160);
  };
  const fondo = h(
    'div',
    { class: 'hoja-fondo', onclick: (e) => e.target === fondo && cerrar() },
    h(
      'div',
      { class: 'hoja', id: 'hoja-meta', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'hoja-meta-titulo' },
      h('div', { class: 'hoja-asa', 'aria-hidden': 'true' }),
      h('h2', { id: 'hoja-meta-titulo' }, 'Tu meta diaria'),
      h('p', { class: 'suave' }, 'Cuenta todo lo que practicas con la app abierta: charlas, lecciones, repaso, reto y en silencio. El cambio vale desde hoy.'),
      h('p', { class: 'suave pequeno', id: 'hoja-dia' }, 'Tu día termina a las 3 a. m.'),
      h(
        'div',
        { class: 'rejilla-metas' },
        METAS.map((n) =>
          h(
            'button',
            {
              type: 'button',
              class: `meta-op${n === actual ? ' elegida' : ''}`,
              dataset: { min: String(n) },
              'aria-pressed': n === actual ? 'true' : 'false',
              onclick: () => {
                cambiarMeta(n);
                cerrar();
                alCambiar && alCambiar(n);
              },
            },
            h('strong', {}, String(n)),
            h('small', {}, 'min')
          )
        )
      ),
      h('button', { type: 'button', class: 'btn btn-secundario btn-ancho', onclick: cerrar }, 'Cerrar')
    )
  );
  document.body.append(fondo);
  fondo.querySelector('.meta-op.elegida')?.focus({ preventScroll: true });
  return fondo;
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS_SEM = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export function fechaLarga(f) {
  const d = new Date(`${f}T12:00:00`);
  return `${DIAS_SEM[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`;
}

/** Siete días hasta `ultimo` (hoy si no se dice): llena la ficha del día que cumpliste tu meta. */
export function tiraDias(ultimo = hoyLocal()) {
  const diario = db().diario || {};
  const hoy = hoyLocal();
  return h(
    'ol',
    { class: 'tira-dias', id: 'tira-dias' },
    Array.from({ length: 7 }, (_, i) => {
      const f = sumarDias(ultimo, i - 6);
      const reg = diario[f];
      const ok = cumplida(reg);
      const min = Math.floor(((reg && reg.segundos) || 0) / 60);
      const dia = new Date(`${f}T12:00:00`);
      return h(
        'li',
        { class: `${ok ? 'logrado' : min ? 'algo' : ''}${f === hoy ? ' hoy' : ''}`.trim(), dataset: { fecha: f, min: String(min) }, 'aria-label': `${dia.toLocaleDateString('es-MX', { weekday: 'long' })}: ${min} min${ok ? ', meta cumplida' : ''}` },
        h('span', { class: 'td-ficha' }, ok ? icono('hecho') : min ? String(min) : ''),
        h('small', {}, 'DLMMJVS'[dia.getDay()])
      );
    })
  );
}
