// Fase 9B: la prueba de palabras: cuántas de las 2.809 más usadas reconoces. No pinta nada (eso es pantallas/prueba-palabras.js).
// 60 de verdad, repartidas por igual de la más usada a la menos, y 20 inventadas. Si dices que conoces inventadas, también lo dices de
// verdaderas que no conoces: por eso se descuentan. Se guarda en db().pruebas.palabras (explicado en nivel.js). 0 peticiones.
import { db, guardar } from './store.js';
import { hoyLocal } from './util.js';
import { barajar } from './lecciones.js';
import { pruebas, otraDePalabras } from './nivel.js';
import { TODAS, INVENTADAS } from './palabras-todas.js';
import { DE_LECCIONES } from './palabras-ngsl.js';
import { TOTAL } from './lista-palabras.js';

export const REALES = 60;
export const FALSAS = 20;
export const TOPE_FALSAS = 0.35;
const inventada = new Set(INVENTADAS);

/** Las 80 de una prueba, mezcladas. fuera: las que ya salieron en las dos últimas. */
export function elegir(fuera = [], azar = Math.random) {
  const van = new Set(fuera);
  const una = (l) => l[Math.floor(azar() * l.length)];
  const tramo = TODAS.length / REALES;
  const reales = Array.from({ length: REALES }, (_, i) => una(TODAS.slice(Math.floor(i * tramo), Math.floor((i + 1) * tramo)).filter((w) => !van.has(w))));
  const semilla = String(azar());
  return barajar([...reales, ...barajar(INVENTADAS.filter((w) => !van.has(w)), semilla).slice(0, FALSAS)], `${semilla} orden`);
}

/** respuestas: { palabra: true si dices que la conoces }. n es null si marcaste tantas inventadas que la cuenta no vale. */
export function contar(respuestas) {
  const parte = (l) => l.filter(([, si]) => si).length / l.length;
  const todas = Object.entries(respuestas);
  const h = parte(todas.filter(([w]) => !inventada.has(w)));
  const f = parte(todas.filter(([w]) => inventada.has(w)));
  return { h, f, n: f > TOPE_FALSAS ? null : Math.floor(Math.max(0, (h - f) / (1 - f)) * TODAS.length + 1e-6) };
}

/** Empieza una prueba o sigue la que dejaste a medias: { palabras, dichas: ['1', '0', …] }. */
export function empezar(hoy = hoyLocal()) {
  const p = pruebas().palabras;
  if (p.curso) return p.curso;
  if (otraDePalabras(hoy)) return null;
  p.curso = { palabras: elegir(p.hechas.flatMap((x) => x.palabras || [])), dichas: '' };
  guardar();
  return p.curso;
}

/**
 * Cierra la prueba. Las que no conoces y la app enseña pasan al principio de tus palabras nuevas (repaso.js). Las que dices que conoces
 * no se dan por aprendidas. Si no vale, no cambia nada más. Devuelve { fecha, n, h, f, marcadas: [inventadas], nuevas: [reales], pasan, primeras: ¿solo pasan las que están entre las 1.200 primeras? }.
 */
export function cerrar(hoy = hoyLocal()) {
  const p = pruebas().palabras;
  const { palabras, dichas } = p.curso;
  const r = contar(Object.fromEntries(palabras.map((w, i) => [w, dichas[i] === '1'])));
  const nuevas = palabras.filter((w, i) => dichas[i] === '0' && !inventada.has(w));
  if (r.n !== null) {
    // Fase 9C: con A2 comprobado o más, cualquiera de las 2.809. Antes, solo las 1.200 primeras: que no te toque la 2.500 antes que la 700.
    const hasta = ['A2', 'B1', 'B2'].includes((pruebas().comprobado || {}).nivel) ? TODAS.length : TOTAL;
    const deLeccion = new Set(DE_LECCIONES.split(' '));
    p.faltan = nuevas.filter((w) => TODAS.indexOf(w) < hasta && !deLeccion.has(w)).sort((a, b) => TODAS.indexOf(a) - TODAS.indexOf(b));
    for (const w of p.faltan) if (db().dichas) delete db().dichas[w]; // la habías dicho en alguna charla, pero no la reconoces
  }
  const hecha = { fecha: hoy, n: r.n, h: Math.round(r.h * 100) / 100, f: r.f, palabras };
  // De cada prueba queda la cuenta; las palabras, solo de las dos últimas.
  p.hechas = [...p.hechas, hecha].slice(-40).map((x, i, l) => (i < l.length - 2 && x.palabras ? { ...x, palabras: undefined } : x));
  p.dos = 1; // datos de la 4.4.0 en adelante: ver nivel.js
  p.curso = null;
  guardar();
  return { ...hecha, marcadas: palabras.filter((w, i) => dichas[i] === '1' && inventada.has(w)), nuevas, pasan: r.n === null ? [] : p.faltan, primeras: nuevas.some((w) => TODAS.indexOf(w) >= TOTAL && !p.faltan.includes(w)) };
}
