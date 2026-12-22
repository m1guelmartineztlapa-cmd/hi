// Fase 2A: Progreso. Anillo de hoy, racha actual y récord, el año en puntos y la fila de la semana.
import { h } from '../util.js';
import { rachaActual, recordRacha } from '../store.js';
import { anilloMeta, anioEnPuntos, filaSemana, hoyEnMeta } from '../componentes.js';
import { ir } from '../app.js';
import { tarjetaTuNivel } from '../tunivel.js';
import { resumenPalabras } from './palabras.js';
import { icono } from '../iconos.js';
import { tarjetaPalabrasHoy } from '../curva-palabras.js';

export function progreso() {
  const racha = rachaActual();
  const record = recordRacha();
  const { min, meta } = hoyEnMeta();
  return h(
    'section',
    { class: 'pantalla pantalla-progreso' },
    h('header', { class: 'cabecera' }, h('h1', { class: 'titulo-grande' }, 'Progreso')),
    h(
      'div',
      { class: 'tarjeta hoy-progreso' },
      anilloMeta({ id: 'anillo-progreso', alCambiar: () => ir('#/progreso') }),
      h(
        'div',
        { class: 'hoy-texto' },
        h('h2', {}, 'Hoy'),
        h('p', { class: 'suave' }, min >= meta ? '¡Meta cumplida! Lo que sumes ahora también cuenta.' : `Te faltan ${meta - min} min para tu meta.`),
        h('small', { class: 'suave' }, 'Toca el anillo para cambiar tu meta.')
      )
    ),
    h(
      'div',
      { class: 'fila-tarjetas' },
      h('div', { class: 'tarjeta dato', id: 'racha-progreso' }, h('span', { class: 'dato-num' }, icono('racha'), ` ${racha}`), h('span', { class: 'suave' }, racha === 1 ? 'día seguido' : 'días seguidos')),
      h('div', { class: 'tarjeta dato', id: 'record-progreso' }, h('span', { class: 'dato-num' }, icono('medalla'), ` ${record}`), h('span', { class: 'suave' }, 'tu récord'))
    ),
    tarjetaTuNivel(), // fase 2B
    tarjetaPalabrasHoy(), // fase 3C
    tarjetaMisPalabras(), // fase 3A
    anioEnPuntos(),
    filaSemana(),
    h('p', { class: 'suave pequeno centrado' }, 'La racha cuenta los días seguidos que cumples tu meta. Hoy no la rompe hasta que acabe el día.')
  );
}

/** Fase 3A: acceso a «Mis palabras» con sus números. */
function tarjetaMisPalabras() {
  const n = resumenPalabras();
  return h(
    'button',
    { type: 'button', class: 'tarjeta tarjeta-enlace', id: 'mis-palabras', onclick: () => ir('#/palabras') },
    h('span', { class: 'enlace-texto' }, h('strong', {}, icono('libros'), 'Mis palabras'), h('small', { class: 'suave' }, n.total ? `${n.total} ${n.total === 1 ? 'palabra' : 'palabras'} · ${n.dominada} dominadas · ${n.nueva} nuevas` : 'Aquí aparecen las palabras nuevas de tus charlas')),
    icono('flecha', 'ico-flecha')
  );
}
