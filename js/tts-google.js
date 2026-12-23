// Voz de Eva con Google Cloud Text-to-Speech, voces «Chirp 3 HD» (fase 1.3, alternativa A elegida por Miguel).
// - 1 petición por frase a texttospeech.googleapis.com (no es Gemini: no gasta el límite de Gemini).
// - La clave va aparte, en "hi.claveTts": viaja en tu respaldo, nunca en la copia para compartir ni en Diagnóstico.
// - Audio MP3 (el formato que todos los iPhone reproducen y decodifican para mover los labios).
// - Si falta la clave, Google tarda más de 6 s o responde con error, voz.js usa la voz del sistema
//   para esa frase y el turno sigue. Tras un fallo, el motor «descansa» un rato para no hacer esperar
//   cada frase (clave mala: hasta que se cambie la clave).
import { db } from './store.js';

const LLAVE = 'hi.claveTts';
const URL_TTS = 'https://texttospeech.googleapis.com/v1/text:synthesize';
const ESPERA_MAX = 6000;

export const VOZ_POR_DEFECTO = 'en-US-Chirp3-HD-Sulafat';
// Voces femeninas en-US de Chirp 3 HD (documentación de Google, consultada el 12-dic-2026).
export const VOCES = [
  ['en-US-Chirp3-HD-Sulafat', 'Sulafat · cálida (recomendada)'],
  ['en-US-Chirp3-HD-Achernar', 'Achernar · suave'],
  ['en-US-Chirp3-HD-Aoede', 'Aoede · ligera'],
  ['en-US-Chirp3-HD-Kore', 'Kore · firme'],
  ['en-US-Chirp3-HD-Leda', 'Leda · juvenil'],
  ['en-US-Chirp3-HD-Zephyr', 'Zephyr · brillante'],
  ['en-US-Chirp3-HD-Autonoe', 'Autonoe'],
  ['en-US-Chirp3-HD-Callirrhoe', 'Callirrhoe'],
  ['en-US-Chirp3-HD-Despina', 'Despina'],
  ['en-US-Chirp3-HD-Erinome', 'Erinome'],
  ['en-US-Chirp3-HD-Gacrux', 'Gacrux'],
  ['en-US-Chirp3-HD-Laomedeia', 'Laomedeia'],
  ['en-US-Chirp3-HD-Pulcherrima', 'Pulcherrima'],
  ['en-US-Chirp3-HD-Vindemiatrix', 'Vindemiatrix'],
];

export const leerClaveTts = () => localStorage.getItem(LLAVE) || '';
export const guardarClaveTts = (c) => {
  localStorage.setItem(LLAVE, String(c || '').trim());
  caido = null;
};
export const borrarClaveTts = () => {
  localStorage.removeItem(LLAVE);
  caido = null;
};

export const vozElegida = () => {
  const v = db().ajustes.vozGoogle;
  return VOCES.some(([id]) => id === v) ? v : VOZ_POR_DEFECTO;
};

export class ErrorTts extends Error {
  constructor(tipo, mensaje) {
    super(mensaje);
    this.name = 'ErrorTts';
    this.tipo = tipo; // 'sin-clave' | 'clave' | 'limite' | 'red' | 'tiempo' | 'servicio' | 'descanso'
  }
}

const MENSAJES = {
  'sin-clave': 'No hay clave de la voz de Google.',
  clave: 'La clave de la voz de Google no es válida o no tiene activada la API «Cloud Text-to-Speech».',
  limite: 'La voz de Google llegó a su límite por ahora.',
  red: 'Sin conexión con la voz de Google.',
  tiempo: 'La voz de Google tardó más de 6 s.',
  servicio: 'La voz de Google respondió con un error.',
};

// Tras un fallo no se reintenta en cada frase: {tipo, hasta}. Clave mala = hasta que se cambie la clave.
let caido = null;
const DESCANSO = { limite: 60000, red: 20000, tiempo: 20000, servicio: 20000 };
export const estadoMotor = () => (caido && (caido.hasta === Infinity || caido.hasta > Date.now()) ? caido.tipo : 'ok');

// Frases repetidas (p. ej. «Probar voz»): se guardan las últimas para no pedirlas otra vez.
const recientes = new Map();
export const vaciarRecientes = () => recientes.clear();

/** Convierte una frase en MP3 con la voz elegida. Lanza ErrorTts si no se puede. */
export async function sintetizar(texto, { voz = vozElegida(), forzar = false } = {}) {
  const clave = leerClaveTts();
  if (!clave) throw new ErrorTts('sin-clave', MENSAJES['sin-clave']);
  if (!forzar && estadoMotor() !== 'ok') throw new ErrorTts('descanso', `${MENSAJES[caido.tipo] || 'La voz de Google falló hace poco.'} (en pausa)`);
  const k = `${voz}|${texto}`;
  if (recientes.has(k)) return recientes.get(k);

  const ctrl = new AbortController();
  const reloj = setTimeout(() => ctrl.abort(), ESPERA_MAX);
  let resp;
  try {
    resp = await fetch(URL_TTS, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': clave },
      body: JSON.stringify({
        input: { text: texto },
        voice: { languageCode: 'en-US', name: voz },
        audioConfig: { audioEncoding: 'MP3' },
      }),
      signal: ctrl.signal,
    });
  } catch (e) {
    clearTimeout(reloj);
    throw fallo(e && e.name === 'AbortError' ? 'tiempo' : 'red');
  }
  let cuerpo = null;
  try {
    cuerpo = await resp.json();
  } catch {}
  clearTimeout(reloj);
  if (!resp.ok) {
    const msg = (cuerpo && cuerpo.error && cuerpo.error.message) || '';
    if (resp.status === 429) throw fallo('limite');
    if (resp.status === 401 || resp.status === 403 || /api key|API_KEY|permission|has not been used|disabled/i.test(msg)) throw fallo('clave');
    throw fallo('servicio', msg);
  }
  if (!cuerpo || !cuerpo.audioContent) throw fallo('servicio', 'respuesta sin audio');
  const bin = atob(cuerpo.audioContent);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const blob = new Blob([bytes], { type: 'audio/mpeg' });
  caido = null;
  recientes.set(k, blob);
  if (recientes.size > 20) recientes.delete(recientes.keys().next().value);
  return blob;
}

function fallo(tipo, detalle = '') {
  caido = { tipo, hasta: tipo === 'clave' ? Infinity : Date.now() + (DESCANSO[tipo] || 20000) };
  return new ErrorTts(tipo, detalle ? `${MENSAJES[tipo]} (${String(detalle).slice(0, 120)})` : MENSAJES[tipo]);
}

/** Mensaje para el aviso cuando Eva tiene que usar la voz del sistema. */
export function avisoRespaldo(e) {
  const motivo = (e && e.message) || 'La voz de Google falló.';
  return `${motivo.replace(/ \(en pausa\)$/, '')} La tutora usa por ahora la voz del teléfono (con el iPhone en silencio no se oye).`;
}
