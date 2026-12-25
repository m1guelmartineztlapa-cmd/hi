// Fase 9A: tus lecciones, la parte ligera (se carga con la app). Qué lecciones hechas para ti hay guardadas, cuál toca hoy y cuándo
// vuelve cada estructura. Quien las escribe es taller.js, que solo se carga al preparar una.
// db().taller = {
//   listas: [lección, …],                       // listas para abrir, 2 como mucho; caducan a los 14 días
//   crudo,                                      // escrita y sin revisar (te fuiste a practicar o Google estaba saturado)
//   hechas: [{id, tema, titulo, fecha, pct, huella}],
//   agenda: { 'a2-04': {paso, mal, vuelve, metas} }, // cuándo vuelve cada estructura y qué metas ya salieron
//   tiradas: {id: fecha},                       // estructuras cuya última lección no pasó los filtros: esperan unos días
//   malas: [frase], conv: ['viajar'], mia: '',  // lo que quitaste con «Esta está mal» y lo que quieres dominar
//   clase: {fecha, tipo, previa: {fecha, tipo}}, // qué tocó el último día y el anterior: 'nueva', 'repaso' o 'practica'
// }
import { db, guardar } from './store.js';
import { sumarDias } from './racha.js';
import { leccion } from './lecciones-datos.js';

/** Niveles encendidos: 100 piezas leídas a mano y 95 bien (plan/capturas-hi/fase-9/). B1 está escrito pero sin medir a 100: apagado. */
export const ENCENDIDO = { A1: true, A2: true, B1: false };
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
/** Las que se pueden abrir hoy. La que tienes a medias no caduca. */
export const listas = (hoy) => verTaller().listas.filter((l) => encendida(l.tema) && (l.vence >= hoy || l.id === aMedias()));
export const tuya = (id) => verTaller().listas.find((l) => l.id === id) || null;
/** Estructuras a las que ya les toca volver, primero las que fallaste y después las más atrasadas. */
export const queVuelven = (hoy) => Object.entries(verTaller().agenda).filter(([id, a]) => a.vuelve && a.vuelve <= hoy && encendida(id)).map(([id, a]) => ({ id, ...a })).sort((a, b) => !!b.mal - !!a.mal || (a.vuelve < b.vuelve ? -1 : 1));

/**
 * Qué toca hoy: { tipo: 'nueva' | 'repaso' | 'practica', tuya: la lección hecha para ti o null }. Sin una lista sale la fija (tuya: null).
 * Lo que fallaste ayer va primero (tres días seguidos como mucho). Si la del foco está sin hacer, toca esa, alternada con lo que
 * vuelve (y si aún no está escrita, primero lo que vuelve). Si ya la hiciste, un día lección y otro práctica en silencio.
 */
export function tocaHoy(foco, hoy) {
  const t = verTaller();
  const c = t.clase && (t.clase.fecha === hoy ? t.clase.previa : t.clase);
  // Una lección que tocaba y no hiciste no cuenta: vuelve a tocar.
  const hiciste = (f) => t.hechas.some((x) => x.fecha === f) || Object.values((db().lecciones || {}).hechas || {}).some((x) => x.fecha === f);
  const antes = c && (c.tipo === 'practica' || hiciste(c.fecha)) ? c.tipo : null;
  const van = listas(hoy);
  const de = (id) => van.find((l) => l.tema === id);
  const vuelven = queVuelven(hoy);
  const mal = vuelven.find((x) => x.mal && x.mal < 3 && de(x.id));
  if (mal) return { tipo: 'repaso', tuya: de(mal.id) };
  const rep = vuelven.find((x) => de(x.id));
  if (!((db().lecciones || {}).hechas || {})[foco]) return rep && (antes === 'nueva' || !de(foco)) ? { tipo: 'repaso', tuya: de(rep.id) } : { tipo: 'nueva', tuya: de(foco) || null };
  const una = (rep && de(rep.id)) || de(foco) || van[0];
  return una && antes !== 'nueva' && antes !== 'repaso' ? { tipo: 'repaso', tuya: una } : { tipo: 'practica', tuya: null };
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
