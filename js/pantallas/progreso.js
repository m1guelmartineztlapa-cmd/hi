// Progreso: tu racha, tu nivel en cuatro medidas, lo que te cuesta, el resumen del mapa y tus palabras. El mapa entero: #/progreso/mapa.
import { h } from '../util.js';
import { rachaActual, recordRacha } from '../store.js';
import { tiraDias, hoyEnMeta, fila, cabezaSub } from '../componentes.js';
import { mapa, prioridad } from '../silencio.js';
import { ir } from '../app.js';
import { tarjetaTuNivel } from '../tunivel.js';
import { resumenPalabras } from './palabras.js';
import { icono, macizo } from '../iconos.js';
import { tarjetaPalabrasHoy } from '../curva-palabras.js';
import { comenta, fraseRacha } from '../anfitriona.js';

export function progreso(sub) {
  if (sub === 'mapa') return pantallaMapa();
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
    h('ul', { class: 'filas' }, h('li', {}, fila({ id: 'ver-semana', ico: 'objetivo', tono: 'azul', titulo: 'Tu semana', detalle: 'Minutos, avances y cuándo terminas tu nivel', alTocar: () => ir('#/semana') }))),
    teCuesta(),
    resumenMapa(),
    tarjetaPalabrasHoy(tarjetaMisPalabras()) // fases 3C y 3A
  );
}

const NIVELES = { A1: 'Lo básico', A2: 'Me defiendo', B1: 'Converso', B2: 'Con soltura' };
const ESTADOS = [['dominada', 'La dominas'], ['camino', 'En camino'], ['cuesta', 'Te cuesta'], ['nueva', 'Por ver']];

const cuantas = (de, estado) => de.filter((x) => x.estado === estado).length;

/** Las tres estructuras que más fallas y por qué. Tocar una abre su práctica en silencio. */
function teCuesta() {
  const cuestan = prioridad().filter((x) => x.estado === 'cuesta').slice(0, 3);
  if (!cuestan.length) return null;
  return h(
    'section',
    { class: 'mapa' },
    h('div', { class: 'mapa-cabeza' }, h('h2', {}, 'Lo que más te cuesta'), h('p', { class: 'suave' }, 'Toca una para practicarla 5 minutos sin hablar.')),
    h('ul', { class: 'filas', id: 'te-cuesta' }, cuestan.map((x) => h('li', {}, fila({ ico: 'repaso', tono: 'rojo', titulo: x.titulo, detalle: x.porque, alTocar: () => ir(`#/silencio/${x.id}`), datos: { id: x.id } }))))
  );
}

/** Una barra por nivel; tocarla abre el mapa entero. */
function resumenMapa() {
  const m = mapa();
  return h(
    'button',
    { type: 'button', class: 'tarjeta resumen-mapa', id: 'ver-mapa', onclick: () => ir('#/progreso/mapa') },
    h('span', { class: 'rm-cabeza' }, h('strong', {}, 'Tu mapa'), h('small', {}, `${cuantas(m, 'dominada')} de ${m.length} dominadas`), icono('flecha', 'ico-flecha')),
    h(
      'span',
      { class: 'rm-niveles' },
      Object.keys(NIVELES).map((nivel) => {
        const de = m.filter((x) => x.nivel === nivel);
        let hasta = 0;
        const corte = (e) => `${Math.round((hasta += (cuantas(de, e) / de.length) * 100))}%`;
        return h('span', {}, nivel, h('i', { style: `--d:${corte('dominada')};--c:${corte('camino')};--x:${corte('cuesta')}` }));
      })
    )
  );
}

/** Un cuadro por estructura, de A1 a B2, según lo que has hecho de verdad. */
function pantallaMapa() {
  const m = mapa();
  const n = (e, de = m) => cuantas(de, e);
  return h(
    'section',
    { class: 'pantalla mapa', id: 'mapa' },
    cabezaSub('Tu mapa', '#/progreso', 'Progreso'),
    h('p', { class: 'suave mapa-lema' }, `${n('dominada')} de ${m.length} estructuras dominadas, de A1 a B2. Se llena solo con lo que practicas.`),
    h(
      'div',
      { class: 'tarjeta' },
      Object.entries(NIVELES).map(([nivel, nombre]) => {
        const de = m.filter((x) => x.nivel === nivel);
        return h(
          'div',
          { class: 'mapa-nivel', dataset: { nivel } },
          h('p', {}, h('strong', {}, nivel), h('span', {}, nombre), h('small', {}, `${n('dominada', de)} de ${de.length}`)),
          h('div', { class: 'mapa-cuadros', role: 'img', 'aria-label': `${nivel}: ${ESTADOS.map(([e, t]) => `${n(e, de)} ${t.toLowerCase()}`).join(', ')}` }, de.map((x) => h('i', { class: x.estado })))
        );
      }),
      h('ul', { class: 'mapa-leyenda' }, ESTADOS.map(([e, t]) => h('li', {}, h('i', { class: e }), t)))
    ),
    h('p', { class: 'suave pequeno mapa-pie' }, 'hi te lleva hasta B2: conversar con soltura. Sonar como nativo viene después y sale de muchas horas de inglés real.')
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
