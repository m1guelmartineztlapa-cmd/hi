// Fase 9A: tus lecciones, la parte ligera (se carga con la app). Qué lecciones hechas para ti hay guardadas, cuál toca hoy y cuándo
// vuelve cada estructura. Quien las arma es taller.js, que solo se carga al preparar una.
// db().taller = {
//   listas: [lección, …],                       // listas para abrir; caducan a los 14 días. banco: con los ejercicios de siempre · crudo:
//                                               // escritos por Gemini y sin revisar · probada: ya se intentó mejorar
//   hechas: [{id, tema, meta, titulo, fecha, pct}],
//   agenda: { 'a2-04': {paso, mal, vuelve, metas} }, // cuándo vuelve cada estructura y qué diálogos suyos ya oíste, en orden
//   malas: [frase], conv: ['viajar'], mia: '',  // lo que quitaste con «Esta está mal» y lo que quieres dominar
//   clase: {fecha, tipo, previa: {fecha, tipo}}, // qué tocó el último día y el anterior: 'nueva', 'repaso' o 'practica'
// }
import { db, guardar } from './store.js';
import { sumarDias } from './racha.js';
import { leccion } from './lecciones-datos.js';

/** Niveles con sus diálogos escritos y leídos (dialogos-a1.js, dialogos-a2.js). B1 aún no los tiene: ahí siguen las lecciones fijas. */
export const ENCENDIDO = { A1: true, A2: true, B1: false };
/**
 * Niveles en los que Gemini escribe las frases y los huecos. Hacen falta 95 de 100 piezas bien en dos lecturas. El 24-dic-2026 la primera
 * dio 90 en A1 y 91 en A2 (plan/capturas-hi/fase-9/), así que los dos usan el banco y no se le pide nada.
 */
export const DE_GEMINI = { A1: false, A2: false, B1: false };
/** ¿Le faltan los ejercicios de Gemini? */
export const porMejorar = (l) => !!l.banco && !l.probada && !!DE_GEMINI[(leccion(l.tema) || {}).nivel];
/** ¿Faltan los ejercicios de hoy sobre tus fallos (tanda, en generador.js)? Se mira aquí para no cargarlo si ya están o no puede pedir más. */
export function faltaTanda(hoy) {
  const g = db().generador || {};
  const f = db().ajustes.fondo || {};
  return (g.dia !== hoy || !!g.crudos) && !(f.dia === hoy && f.mias >= 2); // las dos de una tanda
}
export const VUELVE = [3, 10, 30];
export const APRUEBA = 0.7;

const entero = (t) => {
  for (const k of ['listas', 'hechas', 'malas', 'conv']) if (!Array.isArray(t[k])) t[k] = [];
  if (!t.agenda || typeof t.agenda !== 'object') t.agenda = {};
  return t;
};
const hay = () => (db().taller && typeof db().taller === 'object' ? db().taller : {});
/** Para mirar: una copia con todas sus partes. Tus datos no cambian con solo abrir la app. */
export const verTaller = () => entero({ ...hay() });
/** Para escribir. */
export const taller = () => entero((db().taller = hay()));
export const encendida = (id) => !!ENCENDIDO[(leccion(id) || {}).nivel];
export const hayNiveles = () => Object.values(ENCENDIDO).some(Boolean);
const aMedias = () => ((db().lecciones || {}).enCurso || {}).id;
/** ¿Se arma al tocarla? Sí, si su nivel tiene diálogos y no la dejaste a medias en su versión fija. */
export const seArma = (id) => encendida(id) && aMedias() !== id;
/** Las que se pueden abrir hoy. La que tienes a medias no caduca. */
export const listas = (hoy) => verTaller().listas.filter((l) => encendida(l.tema) && (l.vence >= hoy || l.id === aMedias()));
export const tuya = (id) => verTaller().listas.find((l) => l.id === id) || null;
/** Estructuras a las que ya les toca volver, primero las que fallaste y después las más atrasadas. */
export const queVuelven = (hoy) => Object.entries(verTaller().agenda).filter(([id, a]) => a.vuelve && a.vuelve <= hoy && encendida(id)).map(([id, a]) => ({ id, ...a })).sort((a, b) => !!b.mal - !!a.mal || (a.vuelve < b.vuelve ? -1 : 1));

/**
 * Qué toca hoy: { tipo: 'nueva' | 'repaso' | 'practica', tema, tuya: la lección ya armada o null }. Si no está armada, se arma al abrirla
 * (alMomento, en taller.js). En los niveles sin diálogos propios tuya es siempre null y sale la lección fija.
 * Lo que fallaste ayer va primero (tres días seguidos como mucho). Si la del foco está sin hacer, toca esa, alternada con lo que vuelve.
 * Si ya la hiciste, un día lección y otro práctica en silencio.
 */
export function tocaHoy(foco, hoy) {
  const t = verTaller();
  const c = t.clase && (t.clase.fecha === hoy ? t.clase.previa : t.clase);
  // Una lección que tocaba y no hiciste no cuenta: vuelve a tocar.
  const hiciste = (f) => t.hechas.some((x) => x.fecha === f) || Object.values((db().lecciones || {}).hechas || {}).some((x) => x.fecha === f);
  // Sin nada apuntado (la primera vez con esta versión), una lección de hoy o de ayer también cuenta.
  const antes = c ? (c.tipo === 'practica' || hiciste(c.fecha) ? c.tipo : null) : hiciste(hoy) || hiciste(sumarDias(hoy, -1)) ? 'nueva' : null;
  const van = listas(hoy);
  const sale = (tipo, tema) => ({ tipo, tema, tuya: van.find((l) => l.tema === tema) || null });
  const vuelven = queVuelven(hoy);
  const mal = vuelven.find((x) => x.mal && x.mal < 3);
  if (mal) return sale('repaso', mal.id);
  const [rep] = vuelven;
  if (!((db().lecciones || {}).hechas || {})[foco]) return rep && antes === 'nueva' ? sale('repaso', rep.id) : sale('nueva', foco);
  const una = rep ? rep.id : encendida(foco) && foco;
  return una && antes !== 'nueva' && antes !== 'repaso' ? sale('repaso', una) : { tipo: 'practica', tema: foco, tuya: null };
}
export function apuntarClase(tipo, hoy) {
  const t = taller();
  const { fecha, tipo: antes, previa } = t.clase || {};
  t.clase = { fecha: hoy, tipo, previa: fecha === hoy ? previa : fecha ? { fecha, tipo: antes } : null };
}

/** Terminaste una lección de esta estructura: con menos del 70 % vuelve mañana; con más, a los 3, 10 y 30 días. */
export function programar(tema, pct, hoy) {
  if (!encendida(tema) || !(pct >= 0)) return;
  const a = (taller().agenda[tema] = { paso: 0, mal: 0, metas: [], ...taller().agenda[tema] });
  if (pct < APRUEBA) Object.assign(a, { mal: a.mal + 1, vuelve: sumarDias(hoy, 1) });
  else Object.assign(a, { mal: 0, vuelve: a.paso < VUELVE.length ? sumarDias(hoy, VUELVE[a.paso]) : null, paso: a.paso + 1 });
  guardar();
}
