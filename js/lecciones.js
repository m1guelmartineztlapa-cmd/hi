// Fase 3A: progreso de la ruta de lecciones (todo en el teléfono, 0 peticiones).
// db().lecciones = { hechas: {id: {fecha, frasesBien, huecosBien, huecosTotal, turnos}}, enCurso: {id, paso, ...} | null }.
// Se desbloquean en orden: una lección se abre cuando la anterior está hecha. Lo de la lección a medias se guarda
// en cada paso, así que cerrar la app a mitad y volver sigue donde ibas.
import { db, guardar } from './store.js';
import { hoyLocal } from './util.js';
import { LECCIONES, leccion, NADA } from './lecciones-datos.js';
import { tutora } from './tutoras.js';

export const PASOS = ['explicacion', 'frases', 'huecos', 'charla'];
export const TURNOS_CHARLA = 3; // turnos tuyos en la mini charla (la primera pregunta de la tutora es local: 0 peticiones)

export function estadoLecciones() {
  const d = db();
  if (!d.lecciones || typeof d.lecciones !== 'object') d.lecciones = { hechas: {}, enCurso: null };
  if (!d.lecciones.hechas) d.lecciones.hechas = {};
  if (d.lecciones.enCurso === undefined) d.lecciones.enCurso = null;
  return d.lecciones;
}

export const hecha = (id) => !!estadoLecciones().hechas[id];
export const indice = (id) => LECCIONES.findIndex((l) => l.id === id);

/** 'hecha' | 'actual' (la siguiente por hacer) | 'abierta' (no debería pasar) | 'bloqueada'. */
export function estado(id) {
  if (hecha(id)) return 'hecha';
  const i = indice(id);
  if (i <= 0 || hecha(LECCIONES[i - 1].id)) return 'actual';
  return 'bloqueada';
}

/** La siguiente lección por hacer (la primera no hecha), o null si las hiciste todas. */
export function siguiente() {
  return LECCIONES.find((l) => !hecha(l.id)) || null;
}

export function resumenRuta() {
  const n = Object.keys(estadoLecciones().hechas).filter((id) => leccion(id)).length;
  return { hechas: n, total: LECCIONES.length, siguiente: siguiente() };
}

// ---------- Lección a medias ----------
export function enCurso(id) {
  const e = estadoLecciones().enCurso;
  return e && (!id || e.id === id) ? e : null;
}

export function empezar(id, deNuevo = false) {
  const st = estadoLecciones();
  if (!deNuevo && st.enCurso && st.enCurso.id === id) return st.enCurso;
  st.enCurso = { id, paso: 0, frase: 0, frasesBien: 0, hueco: 0, huecosBien: 0, huecosFallados: [], turnos: [], empezada: new Date().toISOString(), segundos: 0 };
  guardar();
  return st.enCurso;
}

export function guardarAvance(cambios) {
  const st = estadoLecciones();
  if (!st.enCurso) return null;
  Object.assign(st.enCurso, cambios);
  guardar();
  return st.enCurso;
}

/** Marca la lección como hecha (desbloquea la siguiente) y borra el avance a medias. */
export function terminar(id, datos = {}) {
  const st = estadoLecciones();
  st.hechas[id] = { fecha: hoyLocal(), ...datos };
  if (st.enCurso && st.enCurso.id === id) st.enCurso = null;
  guardar();
  return siguiente();
}

// ---------- Textos ----------
/** Frase del hueco con una opción puesta («(nada)» deja el hueco vacío; «'m» se pega a la palabra anterior). */
export function rellenar(t, opcion) {
  if (opcion === NADA) return t.replace(/\s*___\s*/, ' ').replace(/\s+([.,!?])/g, '$1').replace(/\s{2,}/g, ' ').trim();
  if (/^'/.test(opcion)) return t.replace(/\s*___/, opcion);
  return t.replace('___', opcion);
}

/** Baraja las 3 opciones con una semilla fija (la misma lección sale igual si la retomas). */
export function barajar(opciones, semilla) {
  // Mezcla fija por semilla (Fisher-Yates con un generador mulberry32): misma lección → mismo orden.
  let h = 2166136261;
  for (const c of String(semilla)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const azar = () => {
    h = (h + 0x6d2b79f5) >>> 0;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const r = opciones.slice();
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

export const inicioCharla = (l, idTutora) => ({
  en: l.charla.inicio_en.replace(/\{T\}/g, tutora(idTutora).NOMBRE),
  es: l.charla.inicio_es.replace(/\{T\}/g, tutora(idTutora).NOMBRE),
});

/** Bloque del prompt para la mini charla (va en la MISMA petición del turno). */
export function bloquePrompt(l, turnoN) {
  const ultimo = turnoN >= TURNOS_CHARLA;
  return [
    `LESSON PRACTICE (a short guided chat after a grammar lesson). Lesson: "${l.titulo}" (${l.nivel}). Target structure: ${l.estructura}. Topic: ${l.charla.tema}.`,
    `Your job: ${l.charla.pide}`,
    'Every question you ask must invite the student to USE the target structure in their answer. Keep it short and friendly. If the student uses the structure correctly, praise that specific use in a few words. If they make a mistake with the target structure, it is the most important mistake: fill "correccion" with it.',
    `This chat has ${TURNOS_CHARLA} student turns. ${ultimo ? 'This is the LAST turn: react to their answer, say one warm sentence to close the practice and do NOT ask another question ("siguiente" must follow the same rule).' : `This is student turn ${turnoN} of ${TURNOS_CHARLA}.`}`,
  ].join(' ');
}
