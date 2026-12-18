// Fase 2A: Progreso. Anillo de hoy, racha actual y récord, el año en puntos y la fila de la semana.
import { h } from '../util.js';
import { rachaActual, recordRacha } from '../store.js';
import { anilloMeta, anioEnPuntos, filaSemana, hoyEnMeta } from '../componentes.js';
import { ir } from '../app.js';
import { tarjetaTuNivel } from '../tunivel.js';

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
      h('div', { class: 'tarjeta dato', id: 'racha-progreso' }, h('span', { class: 'dato-num' }, `🔥 ${racha}`), h('span', { class: 'suave' }, racha === 1 ? 'día seguido' : 'días seguidos')),
      h('div', { class: 'tarjeta dato', id: 'record-progreso' }, h('span', { class: 'dato-num' }, `🏆 ${record}`), h('span', { class: 'suave' }, 'tu récord'))
    ),
    tarjetaTuNivel(), // fase 2B
    anioEnPuntos(),
    filaSemana(),
    h('p', { class: 'suave pequeno centrado' }, 'La racha cuenta los días seguidos que cumples tu meta. Hoy no la rompe hasta que acabe el día.')
  );
}
