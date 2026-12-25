// Fase 9B: la prueba de palabras (#/palabras/prueba), unos 3 minutos y sin internet. Sale una palabra cada vez y dices si la conoces; al
// final ves cuántas reconoces y cuáles eran inventadas. Se guarda en cada toque. Las cuentas están en prueba-palabras.js.
import { h } from '../util.js';
import { guardar, guardarSesion } from '../store.js';
import { segundosContados } from '../practica.js';
import { pruebas, nivelActual, sabePalabras, de50, mil, PALABRAS, otraDePalabras, confirmarPalabras } from '../nivel.js';
import { empezar, cerrar, REALES, FALSAS } from '../prueba-palabras.js';
import { TODAS } from '../palabras-todas.js';
import { segmentos, fechaLarga } from '../componentes.js';
import { quieto, SUAVE } from '../movimiento.js';
import { marco, boton, pie } from './marco.js';
import { ir } from '../app.js';

/** Sus estilos no se cargan al abrir la app. */
export const estilos = new Promise((ok) => {
  const l = h('link', { rel: 'stylesheet', href: new URL('../../css/nivel.css', import.meta.url).href });
  l.onload = l.onerror = ok;
  document.head.append(l);
});

const TOTAL = REALES + FALSAS;
const SEGUNDO_TOQUE = 180; // ms: un toque doble no contesta dos palabras

export function pruebaPalabras() {
  const caja = h('div', { class: 'pr-caja' });
  const pintar = (tipo, ...hijos) => ((caja.dataset.tipo = tipo), caja.replaceChildren(...hijos.filter(Boolean)), window.scrollTo(0, 0));
  const volver = (tipo) => boton('palabras-volver', 'Volver al progreso', () => ir('#/progreso'), tipo);
  const inicio = new Date().toISOString();
  const t0 = segundosContados();

  function pregunta() {
    const c = pruebas().palabras.curso;
    const i = c.dichas.length;
    if (i >= c.palabras.length) return resultado(cerrar());
    const sale = performance.now();
    const contesta = (si) => () => {
      if (performance.now() - sale < SEGUNDO_TOQUE || c.dichas.length !== i) return;
      c.dichas += si;
      guardar();
      pregunta();
    };
    const palabra = h('strong', { lang: 'en', id: 'pp-palabra' }, c.palabras[i]);
    pintar('palabra', h('p', { class: 'pr-cuenta', id: 'pr-cuenta' }, `Palabra ${i + 1} de ${TOTAL}`), segmentos(i / TOTAL, 10), h('div', { class: 'tarjeta pp-tarjeta' }, palabra),
      h('div', { class: 'pr-pie pp-dos' }, boton('no-la-conozco', 'No la conozco', contesta('0'), 'secundario'), boton('la-conozco', 'La conozco', contesta('1'), 'secundario')));
    if (!quieto() && palabra.animate) palabra.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: SUAVE });
  }

  function resultado(r) {
    const segundos = segundosContados() - t0;
    if (segundos >= 5) guardarSesion({ inicio, tipo: 'examen', escenario: 'palabras', segundos, minutos: Math.round(segundos / 60), turnos: 0, categorias: {}, resumen: { temas: [] } });
    const nivel = nivelActual();
    const vale = r.n !== null;
    const inventadas = r.marcadas.length ? `Marcaste como conocidas ${r.marcadas.length} de las ${FALSAS} inventadas: ` : `No marcaste ninguna de las ${FALSAS} inventadas.`;
    pintar('final',
      h('div', { class: 'tarjeta pr-final', id: 'final-palabras', dataset: { n: vale ? r.n : '' } },
        h('h2', {}, vale ? `Reconoces unas ${mil(de50(r.n))} de las ${mil(TODAS.length)} más usadas` : 'Esta vez no cuenta'),
        h('p', { class: 'suave' }, vale ? confirmarPalabras() ? `Llegaste a las ${mil(PALABRAS[nivel])} que pide el examen de ${nivel}. Una sola prueba puede salir alta por suerte: confírmalo con otra desde mañana, con palabras distintas.` : `Es aproximado: otro día puede salir algo distinto. El examen de ${nivel} pide ${mil(PALABRAS[nivel])}.` : `Dijiste que conocías ${r.marcadas.length} palabras inventadas de ${FALSAS}. Con tantas, la cuenta no es fiable. Puedes repetirla mañana, con otras palabras.`)),
      h('div', { class: 'tarjeta', id: 'pp-inventadas' }, h('h3', {}, 'Las inventadas'), h('p', { class: 'pp-lista' }, inventadas, r.marcadas.length > 0 && h('span', { lang: 'en' }, `${r.marcadas.join(', ')}.`))),
      r.nuevas.length > 0 && h('div', { class: 'tarjeta', id: 'pp-nuevas' }, h('h3', {}, 'Las que no conocías'), h('p', { class: 'pp-lista', lang: 'en' }, `${r.nuevas.join(', ')}.`), r.pasan.length > 0 && h('p', { class: 'suave', id: 'pp-pasan', dataset: { n: r.pasan.length } }, r.pasan.length === 1 ? `Una${r.primeras ? ' está entre las 1,200 más usadas:' : ''} será la primera de tus palabras nuevas.` : `${r.pasan.length}${r.primeras ? ' están entre las 1,200 más usadas:' : ''} serán las primeras de tus palabras nuevas.`)),
      pie(volver('principal'), boton('pp-calculo', 'Cómo se calcula', () => ir('#/calculo'), 'texto')));
  }

  const van = (pruebas().palabras.curso || { dichas: '' }).dichas.length;
  const espera = !van && otraDePalabras();
  if (espera) {
    const n = sabePalabras();
    pintar('espera', h('h1', { class: 'titulo-grande' }, n === null ? 'Mejor mañana' : `Unas ${mil(de50(n))} palabras`), h('p', { class: 'pr-lema', id: 'pp-espera' }, `Podrás ${confirmarPalabras() ? 'confirmarlas' : 'medirlas otra vez'} desde el ${fechaLarga(espera)}, con palabras distintas.`), pie(volver('principal'), boton('pp-calculo', 'Cómo se calcula', () => ir('#/calculo'), 'texto')));
  } else
    pintar('portada',
      h('h1', { class: 'titulo-grande' }, '¿Cuántas palabras conoces?'),
      h('p', { class: 'pr-lema' }, `Verás ${TOTAL} palabras en inglés, de una en una. Di si conoces cada una. Son unos 3 minutos.`),
      h('ul', { class: 'pr-reglas' }, h('li', {}, 'Conocerla es saber qué significa, aunque nunca la uses.'), h('li', { id: 'pp-aviso' }, 'Algunas son inventadas. Si dices que las conoces, la cuenta baja.'), h('li', {}, 'Al final verás cuáles eran inventadas y cuáles no conocías.')),
      pie(boton('empezar-palabras', van ? `Seguir (llevas ${van})` : 'Empezar', () => (empezar(), pregunta())), boton('luego-palabras', 'Ahora no', () => ir('#/progreso'), 'texto')));
  return marco('Prueba de palabras', caja, { salir: '#/progreso', clase: 'prueba-palabras' });
}
