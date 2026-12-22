// Progreso (fase 5): lo que dice Zuri de tu racha, los últimos 7 días, tu nivel en cuatro medidas y tus palabras.
import { h } from '../util.js';
import { rachaActual, recordRacha } from '../store.js';
import { tiraDias, hoyEnMeta } from '../componentes.js';
import { ir } from '../app.js';
import { tarjetaTuNivel } from '../tunivel.js';
import { resumenPalabras } from './palabras.js';
import { icono, macizo } from '../iconos.js';
import { tarjetaPalabrasHoy } from '../curva-palabras.js';
import { comenta, fraseRacha } from '../anfitriona.js';

export function progreso() {
  const racha = rachaActual();
  const record = Math.max(recordRacha(), racha);
  const { min, meta } = hoyEnMeta();
  return h(
    'section',
    { class: 'pantalla pantalla-progreso' },
    h('header', { class: 'cabecera' }, h('h1', { class: 'titulo-grande' }, 'Progreso')),
    comenta(fraseRacha(racha, record), { id: 'zuri-progreso', emocion: racha > 2 ? 'feliz' : 'neutral' }),
    h(
      'div',
      { class: 'ficha tarjeta-racha' },
      h(
        'div',
        { class: 'tr-datos' },
        h('div', { id: 'racha-progreso' }, h('span', { class: 'dato-num' }, macizo('racha'), String(racha)), h('small', {}, racha === 1 ? 'día seguido' : 'días seguidos')),
        h('div', { id: 'record-progreso' }, h('span', { class: 'dato-num' }, String(record)), h('small', {}, 'tu récord'))
      ),
      tiraDias(),
      h('p', { class: 'tr-pie' }, min >= meta ? 'Hoy ya cuenta.' : `Te faltan ${meta - min} min para que hoy cuente.`)
    ),
    tarjetaTuNivel(), // fase 2B
    tarjetaPalabrasHoy(tarjetaMisPalabras()) // fases 3C y 3A
  );
}

/** Fase 3A: acceso a «Mis palabras» con sus números (va dentro de la tarjeta de la curva). */
function tarjetaMisPalabras() {
  const n = resumenPalabras();
  return h(
    'button',
    { type: 'button', class: 'tarjeta-enlace', id: 'mis-palabras', onclick: () => ir('#/palabras') },
    h('span', { class: 'enlace-texto' }, h('strong', {}, 'Mis palabras'), h('small', { class: 'suave' }, n.total ? `${n.total} ${n.total === 1 ? 'palabra' : 'palabras'} · ${n.dominada} dominadas · ${n.nueva} nuevas` : 'Aquí aparecen las palabras nuevas de tus charlas')),
    icono('flecha', 'ico-flecha')
  );
}
