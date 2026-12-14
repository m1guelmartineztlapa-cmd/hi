// Frase del día y repaso espaciado (fase 1.3).
// Cada sesión Eva enseña 1–2 frases o estructuras útiles, te las hace usar y las guarda con fecha de
// próximo repaso (1, 3, 7 y 14 días). Al abrir una sesión, Eva repasa dentro de la charla las que tocan.
// Todo va dentro de la MISMA petición del turno (campos «frase_nueva» y «uso_frase» del JSON).
// Los datos (db().frases) están pensados para las tarjetas de la fase 2: en, es, explicación, ejemplo,
// historial de usos y fecha de próximo repaso.
import { db, guardar, norm } from './store.js';
import { hoyLocal } from './util.js';

export const INTERVALOS = [1, 3, 7, 14]; // días hasta el siguiente repaso, según cuántas veces salió bien
export const MAX_NUEVAS = 2;
export const MAX_REPASO = 2;

export const lista = () => (db().frases = db().frases || []);

export function sumarDias(fecha, n) {
  const [a, m, d] = fecha.split('-').map(Number);
  return hoyLocal(new Date(a, m - 1, d + n));
}

const buscar = (en) => lista().find((f) => norm(f.en) === norm(en));

/** Frases cuyo repaso toca hoy (o está atrasado), las más atrasadas primero. */
export function pendientes(hoy = hoyLocal(), max = MAX_REPASO) {
  return lista()
    .filter((f) => f.proxima && f.proxima <= hoy)
    .sort((a, b) => (a.proxima < b.proxima ? -1 : 1))
    .slice(0, max);
}

/** Estado de frases de una sesión nueva: qué se repasa hoy y qué se enseña. */
export function iniciarSesion() {
  return {
    repaso: pendientes().map((f) => ({ en: f.en, es: f.es, usada: null })),
    nuevas: [], // {en, es, explicacion, ejemplo, usada, turnoIntroducida}
  };
}

/** Guarda una frase nueva que Eva acaba de enseñar (primer repaso: mañana). */
export function agregar(fr, sesion) {
  if (!fr || !fr.en || !String(fr.en).trim()) return null;
  const hoy = hoyLocal();
  let f = buscar(fr.en);
  if (!f) {
    f = { id: `f${Date.now().toString(36)}`, en: String(fr.en).trim(), es: fr.es || '', explicacion: fr.explicacion || '', ejemplo: fr.ejemplo || '', creada: hoy, proxima: sumarDias(hoy, INTERVALOS[0]), paso: 0, historial: [] };
    lista().push(f);
    guardar();
  }
  const sf = sesion && sesion.frases;
  if (sf && !sf.nuevas.some((x) => norm(x.en) === norm(f.en)) && !sf.repaso.some((x) => norm(x.en) === norm(f.en))) {
    sf.nuevas.push({ en: f.en, es: f.es, explicacion: f.explicacion, ejemplo: f.ejemplo, usada: null, turnoIntroducida: turnosAlumno(sesion) });
  }
  return f;
}

/**
 * El alumno usó una frase objetivo (bien o mal). En el repaso: bien → el siguiente intervalo;
 * mal → vuelve a 1 día. Una frase nueva usada el mismo día no adelanta su primer repaso (mañana).
 */
export function registrarUso(en, bien, sesion) {
  const f = buscar(en);
  const sf = sesion && sesion.frases;
  const enSesion = sf && [...sf.repaso, ...sf.nuevas].find((x) => norm(x.en) === norm(en));
  if (!f && !enSesion) return null;
  const hoy = hoyLocal();
  const esRepaso = !!(sf && sf.repaso.some((x) => norm(x.en) === norm(en)));
  if (enSesion) enSesion.usada = enSesion.usada === true ? true : !!bien; // una vez bien en la sesión, cuenta como bien
  if (f) {
    f.historial.push({ fecha: hoy, bien: !!bien, tipo: esRepaso ? 'repaso' : 'nueva' });
    if (esRepaso) {
      const yaHoy = f.historial.filter((h) => h.fecha === hoy && h.tipo === 'repaso').length > 1;
      if (bien && !yaHoy) {
        f.paso = Math.min((f.paso || 0) + 1, INTERVALOS.length - 1);
        f.proxima = sumarDias(hoy, INTERVALOS[f.paso]);
      } else if (!bien) {
        f.paso = 0;
        f.proxima = sumarDias(hoy, INTERVALOS[0]);
      }
    }
    guardar();
  }
  return { frase: f, esRepaso };
}

export const turnosAlumno = (sesion) => sesion.turnos.filter((t) => t.quien === 'yo').length;

/** Todas las frases que la sesión quiere que el alumno use. */
export const objetivos = (sesion) => (sesion.frases ? [...sesion.frases.repaso, ...sesion.frases.nuevas] : []);

/**
 * Instrucción de enseñanza para ESTE turno (se añade al mensaje del alumno, sin petición extra).
 * turnoN = número del turno del alumno que se está respondiendo (0 = apertura).
 */
export function instruccion(sesion, turnoN) {
  const sf = sesion.frases;
  if (!sf) return '';
  const partes = [];
  const sinUsarRepaso = sf.repaso.filter((x) => x.usada !== true);
  const sinUsarNuevas = sf.nuevas.filter((x) => x.usada !== true);
  if (turnoN === 0) {
    if (sinUsarRepaso.length) {
      const f = sinUsarRepaso[0];
      partes.push(`REVIEW: the student learned the phrase "${f.en}" (${f.es}) in a past session and it is due for review today. In your opening, remind it in a few simple words and ask ONE question that invites them to use "${f.en}". "frase_nueva" must be null.`);
    } else partes.push('"frase_nueva" must be null in the opening.');
    return partes.join(' ');
  }
  // ¿Toca enseñar una frase nueva?
  const nuevasHoy = sf.nuevas.length;
  // La primera frase nueva llega tras un par de turnos de charla (o después del repaso).
  const primeraLista = nuevasHoy === 0 && (sinUsarRepaso.length === 0 ? turnoN >= 2 : turnoN >= 3);
  const segundaLista = nuevasHoy === 1 && sf.nuevas[0].usada === true && turnoN >= sf.nuevas[0].turnoIntroducida + 2;
  if (primeraLista || segundaLista) {
    const ya = lista().map((f) => f.en);
    partes.push(
      `TEACH NOW: choose ONE useful English phrase or structure for this student's level and interests (e.g. a phrasal verb, a polite request, a connector, "I'm looking forward to…"), related to what you are talking about, and put the WHOLE teaching inside "frase_nueva" (NOT in "respuesta_en"): en (the phrase), es (Spanish meaning), explicacion (ONE short line in Spanish on when to use it), ejemplo (one short English example), ensenanza_en (what you say out loud to teach it, 2-3 very short sentences: the phrase, its meaning in very simple English, the example, and ask them to make their own sentence with it), ensenanza_es (its Spanish translation). Fill "frase_nueva" even if you also fill "correccion": the app plays the teaching right after "respuesta_en" only when there is no correction, otherwise it keeps it for a later turn. "respuesta_en" only reacts to the student with its usual rules (corrections go in "correccion").${ya.length ? ` Do NOT repeat phrases they already know: ${ya.slice(-25).join(' | ')}.` : ''}`
    );
  } else partes.push('"frase_nueva" must be null in this turn.');
  const objetivo = objetivos(sesion);
  if (objetivo.length) {
    partes.push(
      `TARGET PHRASES of this session: ${objetivo.map((x) => `"${x.en}"`).join(', ')}. "uso_frase": if the student's message in THIS turn uses one of them (even with small changes in person/tense), set {"en": the target phrase exactly as written here, "bien": true if they used it correctly with the right meaning, false otherwise}; else null. If "bien" is true, celebrate it briefly and specifically ("You used 'give up' perfectly!") and set "emocion" to "celebrando". If false, gently show the right way in "correccion".`
    );
    const olvidadas = [...sinUsarRepaso, ...sinUsarNuevas].filter((x) => x.usada === false || turnoN - (x.turnoIntroducida || 0) >= 2);
    if (olvidadas.length && !(primeraLista || segundaLista)) partes.push(`If it fits naturally, give the student another easy chance to use "${olvidadas[0].en}" (do not force it every turn).`);
  } else partes.push('"uso_frase" must be null.');
  return partes.join(' ');
}

/** Resumen de frases de la sesión, para la pantalla final y el registro. */
export function resumenSesion(sesion) {
  const sf = sesion.frases || { repaso: [], nuevas: [] };
  return {
    nuevas: sf.nuevas.map((x) => ({ en: x.en, es: x.es, explicacion: x.explicacion, bien: x.usada === true, usada: x.usada !== null })),
    repasadas: sf.repaso.map((x) => ({ en: x.en, es: x.es, bien: x.usada === true, usada: x.usada !== null })),
  };
}

/** Frases para mostrar en Inicio: cuántas guardadas y cuántas tocan hoy. */
export function estadoHoy() {
  return { total: lista().length, hoy: pendientes(hoyLocal(), 99).length };
}
