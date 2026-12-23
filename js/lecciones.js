// Fase 3A: progreso de la ruta de lecciones (todo en el teléfono, 0 peticiones).
// db().lecciones = { hechas: {id: {fecha, frasesBien, huecosBien, huecosTotal, turnos}}, enCurso: {id, paso, ...} | null }.
// Fase 7B: ya no hay que hacerlas en orden. Están abiertas las de tu nivel y las anteriores; las del nivel siguiente, cuando
// tienes el 60 % del tuyo en camino o dominado; y la del foco del día, sea del nivel que sea. Lo de la lección a medias se
// guarda en cada paso, así que cerrar la app a mitad y volver sigue donde ibas.
import { db, guardar, NIVELES } from './store.js';
import { hoyLocal } from './util.js';
import { ficha, mapa, foco, nivelListo, nivelNum, prioridad, porqueDe } from './alumno.js';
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

/** Lo que decide qué está abierto, calculado una vez para toda la pantalla: {tope (nivel más alto abierto), listo, sueltas, recomendada}. */
export function apertura(hoy = hoyLocal()) {
  const m = mapa(hoy);
  const listo = nivelListo(m);
  const f = foco(hoy);
  const curso = estadoLecciones().enCurso;
  const sueltas = new Set([f.id, curso && curso.id, ...(ficha().abiertas || [])].filter(Boolean));
  const a = { tope: nivelNum() + (listo ? 1 : 0), listo, sueltas, recomendada: null };
  if (!hecha(f.id)) a.recomendada = leccion(f.id);
  else {
    const x = prioridad(hoy, m).find((p) => !hecha(p.id) && abierta(p.id, a));
    a.recomendada = x ? leccion(x.id) : null;
  }
  return a;
}
const abierta = (id, a) => a.sueltas.has(id) || NIVELES.indexOf(leccion(id).nivel) <= a.tope;

/** 'hecha' | 'actual' (la recomendada de hoy) | 'abierta' | 'bloqueada' (de un nivel que aún no se abre). */
export function estado(id, a = apertura()) {
  if (hecha(id)) return 'hecha';
  if (a.recomendada && a.recomendada.id === id) return 'actual';
  return abierta(id, a) ? 'abierta' : 'bloqueada';
}

/** La lección recomendada hoy: la del foco del día; si ya la hiciste, la abierta que más falta te hace. null si no queda ninguna abierta. */
export const siguiente = () => apertura().recomendada;
/** Por qué se recomienda, en una frase corta. */
export const porqueSiguiente = (l = siguiente()) => (l ? porqueDe(l.id) : '');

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

/** Marca la lección como hecha y borra el avance a medias. Devuelve la recomendada ahora. */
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

/**
 * «Ya me lo sé»: las 5 preguntas de una lección. Cada intento empieza por otras (la lección tiene 5 huecos y 4 frases) y
 * ninguna frase sale dos veces: si saliera como hueco y como traducción, la primera daría la respuesta de la segunda.
 */
export function preguntasDe(l, intento = 0) {
  const gira = (lista, n) => [...lista.slice(n % lista.length), ...lista.slice(0, n % lista.length)];
  const plana = (t) => t.toLowerCase().replace(/[^a-z' ]/g, '').trim();
  // Primero las frases más cortas: tienen menos maneras de decirse.
  const frases = gira(l.frases.map((x, i) => ({ id: `${l.id}:f${i}`, tema: l.id, tipo: 'frase', es: x.es, en: [x.en] })).sort((a, b) => a.en[0].length - b.en[0].length), intento * 2);
  const todos = gira(l.huecos.map((x, i) => ({ id: `${l.id}:h${i}`, tema: l.id, tipo: 'hueco', t: x.t, opciones: x.opciones, pista: x.pista, completa: rellenar(x.t, x.opciones[0]) })), intento * 3);
  const pares = frases.flatMap((a, i) => frases.slice(i + 1).map((b) => [a, b]));
  const libres = (par) => todos.filter((x) => !par.some((f) => plana(f.en[0]) === plana(x.completa)));
  const par = pares.find((p) => libres(p).length >= 3) || pares[0];
  return [...[...libres(par), ...todos].slice(0, 3), ...par];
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
