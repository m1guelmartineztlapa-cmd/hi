// Fase 7B: ¿qué forma de practicar te hace recordar más? Cuando un ejercicio vuelve un día o más después, se apunta si lo
// recordaste según cómo lo practicaste la última vez. No pinta nada. Lo guardado:
// db().formas = {
//   ultima: { 'a2-04.f1': [forma, fecha, 1 si estaba en la comparación] },
//   cuenta: { elegir|fichas|escribir|decir: {bien, total} },    // todo lo que volvió
//   igual: { fichas: {bien, total}, escribir: {bien, total} },  // la comparación justa (abajo)
//   explica: { ejemplo|regla|repetir: {bien, total} }           // lo que la tutora te explicó en una charla y volvió otro día
// }
// La comparación justa: comparar «elegir» con «escribir» sin más engaña, porque lo fácil se practica eligiendo. Por eso la
// segunda vuelta de cada frase alterna fichas y escribir, y la siguiente vez se pide escrita a las dos por igual.
import { db, guardar } from './store.js';
import { hoyLocal } from './util.js';

export const DATOS_MIN = 20;
export const DIFERENCIA = 0.15;
export const NOMBRE_FORMA = { elegir: 'eligiendo', fichas: 'armando la frase con fichas', escribir: 'escribiendo de memoria', decir: 'diciéndolo en voz alta' };
const EXPLICA = { ejemplo: 'con un ejemplo', regla: 'con la regla', repetir: 'repitiendo la frase buena' };
const MAX_CLAVES = 1800;

function datos() {
  const d = db();
  const f = (d.formas = d.formas && typeof d.formas === 'object' ? d.formas : {});
  for (const k of ['ultima', 'cuenta', 'igual', 'explica']) f[k] = f[k] || {};
  return f;
}
const suma = (donde, k, bien) => {
  const x = (donde[k] = donde[k] || { bien: 0, total: 0 });
  x.total++;
  if (bien) x.bien++;
};

/** Apunta un ejercicio. compara: true si su forma la eligió el reparto. explica: cómo te lo explicó la tutora, si vino de una charla. */
export function anotarForma(clave, forma, bien, { hoy = hoyLocal(), compara = false, explica = null } = {}) {
  if (typeof bien !== 'boolean' || !NOMBRE_FORMA[forma]) return;
  const f = datos();
  const antes = f.ultima[clave];
  if (antes && antes[1] >= hoy) return; // solo cuenta la primera vez de cada día
  if (antes) {
    suma(f.cuenta, antes[0], bien);
    if (antes[2] && forma === 'escribir') suma(f.igual, antes[0], bien);
  } else if (EXPLICA[explica]) suma(f.explica, explica, bien);
  delete f.ultima[clave]; // al final de la lista: se olvidan las más viejas
  f.ultima[clave] = compara ? [forma, hoy, 1] : [forma, hoy];
  const claves = Object.keys(f.ultima);
  for (const k of claves.slice(0, Math.max(0, claves.length - MAX_CLAVES))) delete f.ultima[k];
  guardar();
}

/** ¿Toca pedirla escrita para cerrar la comparación? */
export const enComparacion = (clave, hoy = hoyLocal()) => {
  const x = datos().ultima[clave];
  return !!(x && x[2] && x[1] < hoy);
};

/** La que gana con DATOS_MIN por opción y DIFERENCIA de ventaja sobre la segunda, o null. */
function ganadora(cuentas, opciones) {
  const xs = opciones.map((k) => ({ k, ...(cuentas[k] || { bien: 0, total: 0 }) })).filter((x) => x.total >= DATOS_MIN).map((x) => ({ ...x, pct: x.bien / x.total }));
  if (xs.length < 2) return null;
  xs.sort((a, b) => b.pct - a.pct);
  return xs[0].pct - xs[1].pct >= DIFERENCIA - 1e-9 ? xs[0] : null;
}
export const mejorForma = () => (ganadora(datos().igual, ['fichas', 'escribir']) || {}).k || null;
/** Con qué explicación recuerdas más días después, o null si aún no se sabe. */
export const mejorExplicado = () => ganadora(datos().explica, Object.keys(EXPLICA));

/** Forma de la segunda vuelta: alterna mitad y mitad; con una ganadora, 60 % para ella. n: posición del ejercicio + día. */
export function formaDeVuelta(n) {
  const mejor = mejorForma();
  if (!mejor) return n % 2 ? 'escribir' : 'fichas';
  return [0, 1, 2, 4, 6, 8].includes(n % 10) ? mejor : mejor === 'escribir' ? 'fichas' : 'escribir';
}

const pct = (x) => Math.round((100 * x.bien) / x.total);
/** Lo que se enseña en «Lo que tu tutora sabe de ti» y en «Tu semana». Siempre con sus datos; null si aún no hay ninguno. */
export function textoFormas() {
  const { igual, cuenta } = datos();
  const a = igual.fichas || { bien: 0, total: 0 };
  const b = igual.escribir || { bien: 0, total: 0 };
  if (!a.total && !b.total) return Object.values(cuenta).some((x) => x.total) ? `Aún no sé qué forma de practicar te hace recordar más: estoy alternando fichas y escribir para compararlas (0 de ${DATOS_MIN} de cada una).` : null;
  const numeros = `con fichas recordaste ${a.bien} de ${a.total}; escribiendo, ${b.bien} de ${b.total}`;
  if (a.total < DATOS_MIN || b.total < DATOS_MIN) return `Aún no sé qué forma de practicar te hace recordar más: ${numeros}. Me hacen falta ${DATOS_MIN} de cada una.`;
  const m = mejorForma();
  if (!m) return `Recuerdas parecido armando con fichas que escribiendo: ${numeros}. Sigo alternando las dos.`;
  const [g, p] = m === 'fichas' ? [a, b] : [b, a];
  return `Recuerdas más ${NOMBRE_FORMA[m]}: ${pct(g)}\u00a0% frente a ${pct(p)}\u00a0% (${numeros}). Por eso sale en 6 de cada 10.`;
}
export function textoExplica() {
  const xs = Object.entries(datos().explica).filter(([, x]) => x.total);
  if (!xs.length) return null;
  const n = xs.map(([k, x]) => `${EXPLICA[k]}, ${x.bien} de ${x.total}`).join('; ');
  const m = mejorExplicado();
  return m ? `Días después recuerdas más lo que te explican ${EXPLICA[m.k]} (${n}). Tu tutora lo usa más.` : `Lo que recordaste días después de que te corrigieran: ${n}. Aún no hay diferencia clara.`;
}
