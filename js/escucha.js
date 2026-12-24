// Fase 8C: el cerebro de «Escucha». No pinta nada: dice qué audio toca, a qué velocidad, con qué voces, y apunta cómo te fue.
// La pantalla es pantallas/escucha.js. El examen usa las mismas voces. Cuándo toca en la rutina lo decide rutina.js. 0 peticiones a Gemini.
import { db, guardar } from './store.js';
import { hoyLocal } from './util.js';
import { nivelActual, masDias, RUTA } from './nivel.js';
import { ultimaVez, VUELVE_DIAS } from './rutina.js';
import * as voz from './voz.js';
import { CAJA_ESCUCHA, enElTelefono, estadoMotor } from './tts-edge.js';
export { reiniciar as probarOtraVez } from './tts-edge.js'; // tras un fallo el servicio descansa unos minutos; «Volver a intentar» lo prueba ya
import { AUDIOS, VOCES } from './audios.js';

// ---------- A qué velocidad ----------
export const PASOS = [0.7, 0.78, 0.85, 0.92, 1, 1.1];
export const INICIAL = { A1: 0.85, A2: 0.92, B1: 1, B2: 1 };
/** «Más despacio»: una frase suelta, al 70 % de como la oíste. */
export const despacio = (v) => Math.max(0.55, Math.round(v * 70) / 100);

/**
 * La velocidad que te toca. No se guarda: sale de tus resultados en tu nivel de ahora, y así un respaldo la conserva sin más.
 * Tres audios seguidos con 80 % o más y una repetición como mucho: un paso más. Menos del 50 % en el último: un paso menos.
 */
export function velocidad(nivel = nivelActual(), lista = db().escucha || []) {
  const suyos = lista.filter((x) => x.nivel === nivel);
  const ult = suyos.at(-1);
  if (!ult || !PASOS.includes(ult.velocidad)) return INICIAL[nivel];
  const tres = suyos.slice(-3);
  const sube = tres.length === 3 && tres.every((x) => x.velocidad === ult.velocidad && x.aciertos >= 80 && x.repeticiones <= 1);
  const i = PASOS.indexOf(ult.velocidad) + (ult.aciertos < 50 ? -1 : sube ? 1 : 0);
  return PASOS[Math.max(0, Math.min(PASOS.length - 1, i))];
}

// ---------- Qué audio toca ----------
/** Los de tu nivel primero; después los más fáciles y al final los más difíciles. Se alternan diálogos y personas solas. */
function enOrden() {
  const mio = RUTA.indexOf(nivelActual());
  const lejos = (a) => { const d = mio - RUTA.indexOf(a.nivel); return d >= 0 ? d : 10 - d; };
  const turno = (a) => { const n = Number(a.id.split('-').pop()) - 1; return (n % 6) * 2 + Math.floor(n / 6); };
  return AUDIOS.slice().sort((a, b) => lejos(a) - lejos(b) || turno(a) - turno(b));
}

/** El audio de ahora: uno que no hayas oído o, cuando se acaban, el que hace más de 60 días que no oyes. null = todavía no toca ninguno. */
export function siguiente(hoy = hoyLocal()) {
  const oidos = ultimaVez();
  const orden = enOrden();
  const viejos = orden.filter((a) => oidos.has(a.id) && masDias(oidos.get(a.id), VUELVE_DIAS) < hoy).sort((a, b) => (oidos.get(a.id) < oidos.get(b.id) ? -1 : 1));
  return orden.find((a) => !oidos.has(a.id)) || viejos[0] || null;
}
/** El día en que vuelve el primero, cuando ya los oíste todos. */
export const cuandoVuelve = () => masDias([...ultimaVez().values()].sort()[0] || hoyLocal(), VUELVE_DIAS + 1);

/** Guarda un resultado: aciertos de 0 a 100 en las preguntas (el dictado va aparte: se hace con el texto ya visto). */
export function apuntar({ id, aciertos, repeticiones, velocidad: v }, hoy = hoyLocal()) {
  db().escucha = [...(db().escucha || []), { id, fecha: hoy, aciertos, repeticiones, velocidad: v, nivel: nivelActual() }].slice(-120);
  guardar();
}

// Palabras que se pierden al oír pero que no ayuda señalar: las dice cualquier frase.
const RELLENO = new Set('a an the i you he she it we they me him her us them my your his its our their this that these those there here to of in on at by for with from up out into and or but so if than then as is am are was were be been do does did have has had will would can could just also very not no yes oh well'.split(' '));
/** Fase 8D: cómo fue el dictado del audio que acabas de oír. frases: [{ bien, faltan: [palabras] }]. Se guarda en cada frase, por si sales antes. */
export function apuntarDictado(id, frases) {
  const u = (db().escucha || []).at(-1);
  if (!u || u.id !== id) return;
  const palabras = [...new Set(frases.flatMap((f) => f.faltan))].filter((w) => !RELLENO.has(w.toLowerCase().replace(/'(?:s|m|re|ve|ll|d)$/, '')));
  u.dictado = { bien: frases.filter((f) => f.bien).length, total: frases.length, palabras };
  guardar();
}

// ---------- Voces ----------
const MUJER = [/\b(ava|zoe|samantha|allison|susan|joelle|noelle|nicky)\b/i, /\b(jenny|aria|michelle|zira)\b/i, /\b(karen|serena|kate|martha|moira|tessa|hazel)\b/i, /female/i];
const HOMBRE = [/\b(nathan|evan|tom|aaron)\b/i, /\b(andrew|brian|guy|christopher|eric|david|mark)\b/i, /\b(daniel|arthur|oliver|gordon|george|rishi)\b/i, /\bmale\b/i];
/** Una voz de mujer y otra de hombre entre las del teléfono, para el respaldo. Si falta una, la misma voz en otro tono. */
export function vocesTelefono(voces = voz.vocesIngles()) {
  const us = voces.filter((v) => /^en[-_]US/i.test(v.lang));
  const busca = (listas) => {
    for (const re of listas) {
      const v = us.find((x) => re.test(x.name)) || voces.find((x) => re.test(x.name));
      if (v) return v;
    }
    return null;
  };
  const f = busca(MUJER);
  const m = busca(HOMBRE);
  const una = f || m || voces[0] || null;
  return { f: { telefono: f || una, tono: f ? 1 : 1.2 }, m: { telefono: m || una, tono: m ? 1 : 0.75 } };
}

/**
 * Dice las frases seguidas, cada una con la voz de quien habla: con el servicio o, si falla, con la voz del teléfono.
 * onFrase(i): la frase i empieza a oírse de verdad · onFin: sonó entero · onSinVoz: no hay con qué decirlo.
 * Si lo callas tú (o sales), no avisa.
 */
export function sonar(frases, { velocidad: v, onInicio, onFrase, onFin, onSinVoz }) {
  voz.callar();
  voz.desbloquear(false); // dentro del toque: si no, el iPhone no deja sonar
  const tel = vocesTelefono();
  let entero = false;
  const c = new voz.Cola({
    guardar: CAJA_ESCUCHA,
    velocidad: v,
    exacta: true,
    motor: voz.motorActivo() === 'sistema' ? 'sistema' : 'edge',
    onInicio,
    onFrase: ({ indice }) => onFrase && onFrase(indice),
    onFraseFin: (i) => (entero = i === frases.length - 1),
    onFin: () => entero && onFin && onFin(),
    onBloqueada: onSinVoz,
  });
  for (const f of frases) c.agregar(f.t, 'en', { edge: VOCES[f.voz][0], ...tel[VOCES[f.voz][1]] });
  c.cerrar();
  return c;
}

const paraPedir = (frases, v) => frases.map((f) => ({ texto: f.t, voz: VOCES[f.voz][0], velocidad: v, idioma: 'en', caja: CAJA_ESCUCHA }));
/** Baja un audio en segundo plano: al tocar suena ya, y mañana suena sin internet. */
export const preparar = (a, v = velocidad()) => a && voz.prepararFrases(paraPedir(a.frases, v));
/** ¿Se puede oír ahora? Hay internet, la voz elegida es la del teléfono, o el audio ya está bajado. */
export const sePuedeOir = async (a, v = velocidad()) => navigator.onLine !== false || voz.motorActivo() === 'sistema' || (await enElTelefono(paraPedir(a.frases, v)));
/** Por qué no suena, para decirlo en la pantalla. */
export const motivoSinVoz = () => ({ red: 'No hay internet y este teléfono no tiene una voz en inglés.', limite: 'El servicio de voz llegó a su tope de hoy y la del teléfono no arrancó.' })[navigator.onLine === false ? 'red' : estadoMotor()] || 'Ni el servicio de voz ni la voz del teléfono arrancaron.';
