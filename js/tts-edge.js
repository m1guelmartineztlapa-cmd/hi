// Voz de Eva con las voces neuronales de Microsoft Edge (fase 1.4), a través del Worker «hi-voz» de Cloudflare.
// - 1 petición al Worker por frase, 2 si la primera se atasca (no es Gemini: no gasta el límite de Gemini).
// - El Worker solo acepta peticiones de la app publicada y de localhost, y tiene tope diario.
// - Audio MP3: sale por el <audio> único de voz.js, así suena con el iPhone en silencio.
// - Si el Worker tarda más de 4 s o falla, voz.js usa la voz del teléfono para esa frase y el turno sigue.
//   Tras un fallo el motor «descansa» un rato para no hacer esperar cada frase.
import { db } from './store.js';

// Dirección del Worker publicado (no es secreta: solo responde al sitio de la app).
export const URL_WORKER = 'https://hi-voz.hi-voz.workers.dev/';
// Para pruebas locales (wrangler dev) se puede cambiar sin tocar el código: localStorage «hi.urlVozEdge».
export const urlWorker = () => localStorage.getItem('hi.urlVozEdge') || (URL_WORKER.includes('PENDIENTE') ? '' : URL_WORKER);

const ESPERA_MAX = 4000; // la frase que estás esperando
const ESPERA_FONDO = 12000; // una que se prepara por adelantado: sin prisa
const SEGUNDA = 1400; // la mitad llega antes de esto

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

// ---------- El cajón de voces ----------
// Todo lo que la app ya sabe que vas a oír (frases del repaso, lecciones, palabras, «So close!»…) se guarda en el teléfono:
// la segunda vez suena al instante y sin internet. Lo que la tutora improvisa en una charla no se guarda.
// Los audios de «Escucha» van en otra caja, para que un audio largo no eche las frases de tus lecciones.
const CAJON = 'hi-voz-fija'; // sw.js no borra ninguna de las dos al actualizar
export const CAJA_ESCUCHA = 'hi-voz-escucha';
const TOPE = { [CAJON]: 600, [CAJA_ESCUCHA]: 400 }; // ≈ 10 MB cada una; al pasarse salen las más viejas
const fijas = new Set();
const cajon = (cual) => (typeof caches === 'undefined' ? Promise.resolve(null) : caches.open(cual).catch(() => null));
const direccion = (k) => `https://voz.local/${encodeURIComponent(k)}`;
const aBlob = (j) => {
  const bin = atob(j.audio || '');
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const b = new Blob([bytes], { type: 'audio/mpeg' });
  b.palabras = Array.isArray(j.palabras) ? j.palabras : null;
  return b;
};
async function sacar(k, cual) {
  try {
    const c = await cajon(cual);
    const g = c && (await c.match(direccion(k)));
    const b = g && aBlob(await g.json());
    return b && b.size ? b : null;
  } catch {
    return null;
  }
}
const metidas = {};
async function meter(k, j, cual) {
  try {
    const c = await cajon(cual);
    if (!c) return;
    await c.put(direccion(k), new Response(JSON.stringify(j)));
    if ((metidas[cual] = (metidas[cual] || 0) + 1) % 25 !== 1) return;
    const todas = await c.keys(); // en el orden en que entraron
    for (const viejo of todas.slice(0, Math.max(0, todas.length - TOPE[cual]))) await c.delete(viejo);
  } catch {}
}
/** «Borrar todo» en Perfil: los audios también son tuyos. */
export const vaciarCajon = () => (typeof caches === 'undefined' ? null : Promise.all(Object.keys(TOPE).map((x) => caches.delete(x))).catch(() => {}));
/** Fase 8C: ¿están ya en el teléfono todas estas frases ({ texto, voz, velocidad })? */
export async function enElTelefono(lista) {
  const c = await cajon(CAJA_ESCUCHA);
  if (!c) return false;
  for (const x of lista) if (!(await c.match(direccion(clave(x.texto, x.voz, x.velocidad))))) return false;
  return true;
}

/** Baja (de una en una y sin prisa) las frases fijas que falten. `seguir()` false = parar. */
export async function precargar(lista, { velocidad = 1, idioma = 'en', maximo = 10, seguir = () => true } = {}) {
  const c = await cajon(CAJON);
  for (const f of lista) fijas.add(f);
  if (!c) return 0;
  let n = 0;
  for (const f of lista) {
    if (n >= maximo || !seguir() || estadoMotor() !== 'ok') break;
    if (await c.match(direccion(clave(f, vozPara(vozElegida(), idioma), velocidad, idioma)))) continue;
    try {
      await sintetizar(f, { velocidad, idioma, fondo: true });
      n++;
    } catch {
      break;
    }
  }
  return n;
}

// ---------- Por adelantado ----------
let fila = [];
let carriles = 0;
/** Prepara en segundo plano lo que quizá toques: [{texto, velocidad, idioma, voz?, caja?}]. Lo último pedido va primero; dos a la vez. `alLlegar(audio)` lo deja listo para sonar. */
let alLlegar = null;
export function preparar(lista, listo) {
  alLlegar = listo;
  if (!sePuedePreparar()) return;
  const nuevas = lista.map((x) => ({ ...x, k: clave(x.texto, vozPara(x.voz || vozElegida(), x.idioma), x.velocidad, x.idioma) })).filter((x) => !recientes.has(x.k) && !enCurso.has(x.k));
  const suyas = new Set(nuevas.map((x) => x.k));
  fila = [...nuevas, ...fila.filter((x) => !suyas.has(x.k))].slice(0, 40);
  // Un número fijo de arranques, nunca «mientras quede fila»: un carril que sale sin trabajar dejaría la app congelada.
  for (let n = carriles; n < 2; n++) carril();
}
const sePuedePreparar = () => estadoMotor() === 'ok' && navigator.onLine !== false;
async function carril() {
  carriles++;
  while (fila.length && sePuedePreparar()) {
    const x = fila.shift();
    try {
      const b = await sintetizar(x.texto, { velocidad: x.velocidad, idioma: x.idioma, voz: x.voz, fondo: true, guardar: x.caja || true });
      if (alLlegar) await alLlegar(b);
    } catch {
      fila = []; // sin red o servicio caído: no se insiste; al tocar se pide como siempre
    }
  }
  carriles--;
}

const recientes = new Map();
export const vaciarRecientes = () => recientes.clear();
const recordar = (k, b) => {
  recientes.delete(k);
  recientes.set(k, b);
  if (recientes.size > 60) recientes.delete(recientes.keys().next().value);
  return b;
};

/** Fase 2B: voz para una frase en español: la elegida si es multilingüe (habla español); si no, una voz mexicana. */
export const VOZ_ESPANOL = 'es-MX-DaliaNeural';
export const vozPara = (voz, idioma) => (idioma === 'es' && !/Multilingual/i.test(voz) ? VOZ_ESPANOL : voz);
const recorte = (texto) => String(texto || '').slice(0, 300);
const clave = (texto, voz, velocidad, idioma) => `${voz}|${velocidad}|${idioma === 'es' ? 'es' : 'en'}|${recorte(texto)}`;

/** Una petición al Worker. Devuelve {blob, j} o lanza ErrorTts (sin apuntar nada: puede haber otra en camino). */
async function pedir(cuerpo, senal) {
  let resp;
  try {
    // text/plain: con «application/json» el navegador manda antes otra petición de permiso, y eso es una ida y vuelta más.
    resp = await fetch(urlWorker(), { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: cuerpo, signal: senal });
    if (resp.ok) {
      // Fase 1.5: el Worker devuelve JSON {audio (MP3 en base64), palabras: [{t, d, p}]}; uno viejo, el MP3 directo.
      const j = /json/.test(resp.headers.get('content-type') || '') ? await resp.json() : null;
      const b = j ? aBlob(j) : new Blob([await resp.blob()], { type: 'audio/mpeg' });
      if (!b.size) throw error('servicio', 'respuesta sin audio');
      return { blob: b, j };
    }
  } catch (e) {
    if (e instanceof ErrorTts) throw e;
    throw error(e && e.name === 'AbortError' ? 'tiempo' : 'red');
  }
  if (resp.status === 429) throw error('limite');
  if (resp.status === 403) throw error('origen');
  let msg = '';
  try {
    msg = (await resp.json()).error || '';
  } catch {}
  throw error('servicio', `${resp.status} ${msg}`.trim());
}

/**
 * Hasta dos peticiones por frase y vale la primera que llegue: la segunda sale si la primera falla, o si tú estás esperando
 * y no llegó en SEGUNDA ms. El servicio contesta en 0,8-2,9 s, con picos de 6 s que casi nunca se repiten seguidos.
 */
function conseguir(cuerpo, fondo, previa) {
  const ctrl = new AbortController();
  return new Promise((bien, mal) => {
    let vivas = 0;
    let lanzadas = 0;
    let acabado = false;
    const fin = (como, v) => {
      if (acabado) return;
      acabado = true;
      clearTimeout(tope);
      clearTimeout(otra);
      como(v);
      ctrl.abort();
    };
    const seguir = (p) => {
      vivas++;
      p.then(
        (v) => fin(bien, v),
        (e) => {
          vivas--;
          if (e.tipo === 'limite' || e.tipo === 'origen') return fin(mal, e);
          if (acabado || vivas) return;
          if (lanzadas < 2) lanzar();
          else fin(mal, e);
        }
      );
    };
    const lanzar = () => {
      lanzadas++;
      seguir(pedir(cuerpo, ctrl.signal));
    };
    const tope = setTimeout(() => fin(mal, error('tiempo')), fondo ? ESPERA_FONDO : ESPERA_MAX);
    const otra = fondo ? 0 : setTimeout(() => !acabado && lanzadas < 2 && lanzar(), SEGUNDA);
    if (previa) seguir(previa);
    else lanzar();
  });
}

const enCurso = new Map(); // clave → {promesa, fondo}: tocar una frase que ya se está preparando no la pide otra vez

/**
 * Convierte una frase en MP3 con la voz elegida. Lanza ErrorTts si no se puede.
 * `fondo`: se prepara por adelantado. Si falla no pone el motor a descansar, porque la siguiente frase de verdad saldría con la voz del teléfono.
 * `guardar`: queda en el cajón del teléfono para la próxima vez (true, o el nombre de la caja).
 */
export function sintetizar(texto, { voz = vozElegida(), velocidad = 1, forzar = false, idioma = 'en', fondo = false, guardar = false } = {}) {
  idioma = idioma === 'es' ? 'es' : 'en';
  voz = vozPara(voz, idioma);
  const frase = recorte(texto);
  const k = clave(frase, voz, velocidad, idioma);
  if (recientes.has(k)) return Promise.resolve(recordar(k, recientes.get(k)));
  const ya = enCurso.get(k);
  if (ya && (fondo || !ya.fondo)) return ya.promesa;
  const promesa = (async () => {
    const enCaja = guardar || fijas.has(frase);
    const cual = TOPE[guardar] ? guardar : CAJON;
    if (!ya && enCaja) {
      const g = await sacar(k, cual);
      if (g) return recordar(k, g);
    }
    if (!urlWorker()) throw error('sin-url');
    if (!forzar && estadoMotor() !== 'ok') throw new ErrorTts('descanso', `${MENSAJES[caido.tipo] || 'La voz de Edge falló hace poco.'} (en pausa)`);
    const cuerpo = JSON.stringify({ texto: frase, voz, velocidad, tiempos: true, ...(idioma === 'es' ? { idioma } : {}) });
    try {
      const { blob, j } = await conseguir(cuerpo, fondo, ya && ya.promesa.then((b) => ({ blob: b })));
      if (!fondo) caido = null;
      if (enCaja && j) meter(k, j, cual);
      return recordar(k, blob);
    } catch (e) {
      // El tope diario y el origen no se arreglan esperando: esos sí valen aunque los descubra una frase preparada por adelantado.
      if (!fondo || e.tipo === 'limite' || e.tipo === 'origen') caido = { tipo: e.tipo, hasta: Date.now() + (DESCANSO[e.tipo] || 20000) };
      throw e;
    }
  })();
  const mia = { promesa, fondo };
  enCurso.set(k, mia);
  const soltar = () => enCurso.get(k) === mia && enCurso.delete(k);
  promesa.then(soltar, soltar);
  return promesa;
}

function error(tipo, detalle = '') {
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
