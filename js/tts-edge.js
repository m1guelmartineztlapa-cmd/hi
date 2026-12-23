// Voz de Eva con las voces neuronales de Microsoft Edge (fase 1.4), a través del Worker «hi-voz» de Cloudflare.
// - 1 petición al Worker por frase (no es Gemini: no gasta el límite de Gemini).
// - El Worker solo acepta peticiones de la app publicada y de localhost, y tiene tope diario.
// - Audio MP3: sale por el <audio> único de voz.js, así suena con el iPhone en silencio.
// - Si el Worker tarda más de 4 s o falla, voz.js usa la voz del teléfono para esa frase y el turno sigue.
//   Tras un fallo el motor «descansa» un rato para no hacer esperar cada frase.
import { db } from './store.js';

// Dirección del Worker publicado (no es secreta: solo responde al sitio de la app).
export const URL_WORKER = 'https://hi-voz.hi-voz.workers.dev/';
// Para pruebas locales (wrangler dev) se puede cambiar sin tocar el código: localStorage «hi.urlVozEdge».
export const urlWorker = () => localStorage.getItem('hi.urlVozEdge') || (URL_WORKER.includes('PENDIENTE') ? '' : URL_WORKER);

const ESPERA_MAX = 4000;

// Elegida por Miguel en la audición (13-dic-2026).
export const VOZ_POR_DEFECTO = 'en-US-EmmaMultilingualNeural';
// 6 voces femeninas en inglés (EE. UU.) para la audición.
export const VOCES = [
  ['en-US-EmmaMultilingualNeural', 'Emma (multilingüe) · alegre (elegida)'],
  ['en-US-AvaMultilingualNeural', 'Ava (multilingüe) · cálida'],
  ['en-US-AvaNeural', 'Ava · clara'],
  ['en-US-JennyNeural', 'Jenny · amable'],
  ['en-US-AriaNeural', 'Aria · segura'],
  ['en-US-MichelleNeural', 'Michelle · tranquila'],
];

export const vozElegida = () => {
  const v = db().ajustes.vozEdge;
  return VOCES.some(([id]) => id === v) ? v : VOZ_POR_DEFECTO;
};

export class ErrorTts extends Error {
  constructor(tipo, mensaje) {
    super(mensaje);
    this.name = 'ErrorTts';
    this.tipo = tipo; // 'sin-url' | 'limite' | 'red' | 'tiempo' | 'servicio' | 'origen' | 'descanso'
  }
}

const MENSAJES = {
  'sin-url': 'La voz de Edge no está configurada.',
  origen: 'El servicio de voz no acepta este sitio.',
  limite: 'La voz de Edge llegó a su tope de hoy.',
  red: 'Sin conexión con la voz de Edge.',
  tiempo: 'La voz de Edge tardó más de 4 s.',
  servicio: 'La voz de Edge respondió con un error.',
};

let caido = null;
const DESCANSO = { limite: 3600000, origen: Infinity, red: 20000, tiempo: 20000, servicio: 30000 };
export const estadoMotor = () => (caido && caido.hasta > Date.now() ? caido.tipo : 'ok');
export const reiniciar = () => (caido = null);

// Frases que la tutora repite siempre («So close!», «Perfect!»…): su audio se guarda en el teléfono y suena al instante,
// sin esperar al servicio de voz (que tarda entre 1 y 6 s según el momento, medido el 22-dic-2026).
const CAJON = 'hi-voz-fija'; // sw.js no lo borra al actualizar
const fijas = new Set();
const cajon = () => (typeof caches === 'undefined' ? Promise.resolve(null) : caches.open(CAJON).catch(() => null));
const direccion = (k) => `https://voz.local/${encodeURIComponent(k)}`;
const aBlob = (j) => {
  const bin = atob(j.audio || '');
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const b = new Blob([bytes], { type: 'audio/mpeg' });
  b.palabras = Array.isArray(j.palabras) ? j.palabras : null;
  return b;
};

/** Baja (de una en una y sin prisa) las frases fijas que falten. `seguir()` false = parar. */
export async function precargar(lista, { velocidad = 1, idioma = 'en', maximo = 6, seguir = () => true } = {}) {
  const c = await cajon();
  for (const f of lista) fijas.add(f);
  if (!c) return 0;
  let n = 0;
  for (const f of lista) {
    if (n >= maximo || !seguir() || estadoMotor() !== 'ok') break;
    const voz = vozPara(vozElegida(), idioma);
    if (await c.match(direccion(`${voz}|${velocidad}|${idioma}|${f}`))) continue;
    try {
      await sintetizar(f, { velocidad, idioma, fondo: true });
      n++;
    } catch {
      break;
    }
  }
  return n;
}

const recientes = new Map();
export const vaciarRecientes = () => recientes.clear();
const recordar = (k, b) => {
  recientes.set(k, b);
  if (recientes.size > 20) recientes.delete(recientes.keys().next().value);
  return b;
};

/** Fase 2B: voz para una frase en español: la elegida si es multilingüe (habla español); si no, una voz mexicana. */
export const VOZ_ESPANOL = 'es-MX-DaliaNeural';
export const vozPara = (voz, idioma) => (idioma === 'es' && !/Multilingual/i.test(voz) ? VOZ_ESPANOL : voz);

/**
 * Convierte una frase en MP3 con la voz elegida. Lanza ErrorTts si no se puede.
 * `fondo`: es una precarga. Si falla no pone el motor a descansar, porque la siguiente frase de verdad saldría con la voz del teléfono.
 */
export async function sintetizar(texto, { voz = vozElegida(), velocidad = 1, forzar = false, idioma = 'en', fondo = false } = {}) {
  const fallo = (tipo, detalle) => anotarFallo(tipo, detalle, fondo);
  idioma = idioma === 'es' ? 'es' : 'en';
  voz = vozPara(voz, idioma);
  const url = urlWorker();
  if (!url) throw new ErrorTts('sin-url', MENSAJES['sin-url']);
  if (!forzar && estadoMotor() !== 'ok') throw new ErrorTts('descanso', `${MENSAJES[caido.tipo] || 'La voz de Edge falló hace poco.'} (en pausa)`);
  const frase = String(texto || '').slice(0, 300);
  const k = `${voz}|${velocidad}|${idioma}|${frase}`;
  if (recientes.has(k)) return recientes.get(k);
  const fija = fijas.has(frase) ? await cajon() : null;
  if (fija) {
    try {
      const g = await fija.match(direccion(k));
      if (g) {
        const b = aBlob(await g.json());
        if (b.size) return recordar(k, b);
      }
    } catch {}
  }

  const ctrl = new AbortController();
  const reloj = setTimeout(() => ctrl.abort(), ESPERA_MAX);
  let blob;
  try {
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ texto: frase, voz, velocidad, tiempos: true, ...(idioma === 'es' ? { idioma } : {}) }),
      signal: ctrl.signal,
    });
    if (!resp.ok) {
      clearTimeout(reloj);
      if (resp.status === 429) throw fallo('limite');
      if (resp.status === 403) throw fallo('origen');
      let msg = '';
      try {
        msg = (await resp.json()).error || '';
      } catch {}
      throw fallo('servicio', `${resp.status} ${msg}`.trim());
    }
    // Fase 1.5: el Worker devuelve JSON {audio (MP3 en base64), palabras: [{t, d, p}]}; uno viejo, el MP3 directo.
    if (/json/.test(resp.headers.get('content-type') || '')) {
      const j = await resp.json();
      blob = aBlob(j);
      if (fija && blob.size) fija.put(direccion(k), new Response(JSON.stringify(j))).catch(() => {});
    } else blob = await resp.blob();
  } catch (e) {
    clearTimeout(reloj);
    if (e instanceof ErrorTts) throw e;
    throw fallo(e && e.name === 'AbortError' ? 'tiempo' : 'red');
  }
  clearTimeout(reloj);
  if (!blob || !blob.size) throw fallo('servicio', 'respuesta sin audio');
  if (blob.type !== 'audio/mpeg') {
    const pal = blob.palabras;
    blob = new Blob([blob], { type: 'audio/mpeg' });
    blob.palabras = pal;
  }
  caido = null;
  return recordar(k, blob);
}

function anotarFallo(tipo, detalle = '', fondo = false) {
  // El tope diario y el origen no se arreglan esperando: esos sí valen aunque los descubra la precarga.
  if (!fondo || tipo === 'limite' || tipo === 'origen') caido = { tipo, hasta: Date.now() + (DESCANSO[tipo] || 20000) };
  return new ErrorTts(tipo, detalle ? `${MENSAJES[tipo]} (${String(detalle).slice(0, 120)})` : MENSAJES[tipo]);
}

/** Mensaje para el aviso cuando Eva tiene que usar la voz del teléfono. */
export function avisoRespaldo(e) {
  const motivo = ((e && e.message) || 'La voz de Edge falló.').replace(/ \(en pausa\)$/, '');
  return `${motivo} La tutora usa por ahora la voz del teléfono (con el iPhone en silencio no se oye).`;
}

// ---------- Fase 1.5: texto al ritmo de la voz ----------
const limpia = (w) => String(w || '').toLowerCase().replace(/[^a-z0-9áéíóúñü]/g, '');
/**
 * Da a cada palabra escrita de la frase el momento (ms) en que la voz la dice, con los tiempos de Edge.
 * Edge no incluye la puntuación y a veces junta o separa palabras: se empareja en orden y, si una no aparece,
 * hereda el tiempo de la anterior (nunca se adelanta).
 */
export function asignarTiempos(escritas, palabras) {
  const out = [];
  let j = 0;
  let previo = 0;
  for (const w of escritas) {
    const n = limpia(w);
    let t = previo;
    if (n && j < palabras.length) {
      let k = -1;
      for (let x = j; x < Math.min(palabras.length, j + 4); x++) {
        const p = limpia(palabras[x].p);
        if (p && (p === n || n.startsWith(p) || p.startsWith(n))) {
          k = x;
          break;
        }
      }
      if (k < 0) k = j;
      t = Math.max(previo, palabras[k].t);
      j = k + 1;
    }
    out.push(t);
    previo = t;
  }
  return out;
}
