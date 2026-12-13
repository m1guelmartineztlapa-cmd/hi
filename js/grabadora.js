// Grabación del micrófono → WAV mono 16 kHz (en base64) con Web Audio.
// Se capturan las muestras crudas (no MediaRecorder): el resultado es igual en Safari, Chrome y PC.
// Cada grabación crea su propio AudioContext y lo CIERRA al terminar: así iOS devuelve
// el audio al altavoz y la voz de Eva vuelve a sonar.
// Fase 1.2: se recorta el silencio del principio y del final antes de mandar (menos audio = respuesta antes).
import * as diag from './diag.js';

const TASA = 16000;
const MAX_SEGUNDOS = 60;
const UMBRAL_VOZ = 0.02; // nivel (RMS) a partir del cual consideramos que hay voz
const SILENCIO_PARA_PARAR = 1.5; // segundos de silencio tras hablar

let ctx = null;
let flujo = null;
let nodo = null;
let fuente = null;
let trozos = [];
let tasaOrigen = 44100;
let tope = null;
let hayVoz = false;
let silencio = 0;

// Sesión de audio de Safari (iOS 16.4+): la app la deja en «playback» para que Eva suene en silencio,
// pero con «playback» iOS NO deja abrir el micrófono (InvalidStateError: AudioSession category is not
// compatible with audio capture). Por eso se pasa a «play-and-record» mientras se graba y se vuelve a
// «playback» al cerrar.
export function sesionGrabar() {
  try {
    if (navigator.audioSession && navigator.audioSession.type !== 'play-and-record') navigator.audioSession.type = 'play-and-record';
  } catch {}
}
function sesionOir() {
  try {
    if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback';
  } catch {}
}

export const soportado = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && (window.AudioContext || window.webkitAudioContext));

/**
 * Debe llamarse dentro del toque del usuario (requisito de iPhone).
 * onNivel(0..1) mueve el medidor; onSilencio() se llama tras ~1.5 s de silencio después de hablar.
 */
export async function empezar({ onNivel, onSilencio, onTope } = {}) {
  sesionGrabar();
  const AC = window.AudioContext || window.webkitAudioContext;
  ctx = new AC(); // se crea dentro del toque
  diag.estado.audioContext = ctx.state;
  const reanudar = ctx.state === 'suspended' ? ctx.resume() : Promise.resolve();
  try {
    flujo = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    await reanudar;
  } catch (e) {
    await cerrarContexto();
    throw e;
  }
  diag.estado.audioContext = ctx.state;
  tasaOrigen = ctx.sampleRate;
  fuente = ctx.createMediaStreamSource(flujo);
  nodo = ctx.createScriptProcessor(4096, 1, 1);
  trozos = [];
  hayVoz = false;
  silencio = 0;
  nodo.onaudioprocess = (e) => {
    const d = e.inputBuffer.getChannelData(0);
    trozos.push(new Float32Array(d));
    let suma = 0;
    for (let i = 0; i < d.length; i++) suma += d[i] * d[i];
    const rms = Math.sqrt(suma / d.length);
    onNivel && onNivel(Math.min(1, rms * 8));
    if (rms > UMBRAL_VOZ) {
      hayVoz = true;
      silencio = 0;
    } else if (hayVoz) {
      silencio += d.length / tasaOrigen;
      if (silencio >= SILENCIO_PARA_PARAR && onSilencio) {
        const f = onSilencio;
        onSilencio = null; // una sola vez
        f();
      }
    }
  };
  fuente.connect(nodo);
  nodo.connect(ctx.destination);
  tope = setTimeout(() => onTope && onTope(), MAX_SEGUNDOS * 1000);
  diag.registrar('micro: grabando', { detalle: `tasa ${tasaOrigen} Hz` });
}

async function cerrarContexto() {
  sesionOir();
  if (!ctx) return;
  const c = ctx;
  ctx = null;
  try {
    await c.close();
  } catch {}
  diag.estado.audioContext = c.state;
}

function soltar() {
  clearTimeout(tope);
  try {
    fuente && fuente.disconnect();
    nodo && nodo.disconnect();
  } catch {}
  if (nodo) nodo.onaudioprocess = null;
  if (flujo) flujo.getTracks().forEach((t) => t.stop());
  flujo = null;
  fuente = null;
  nodo = null;
  return cerrarContexto();
}

/** Termina y devuelve {base64, segundos, conVoz}. Cierra el micrófono y el AudioContext. */
export async function terminar() {
  const recogidos = trozos;
  trozos = [];
  await soltar();
  const total = recogidos.reduce((n, t) => n + t.length, 0);
  const todo = new Float32Array(total);
  let o = 0;
  for (const t of recogidos) {
    todo.set(t, o);
    o += t.length;
  }
  const completo = remuestrear(todo, tasaOrigen, TASA);
  const muestras = recortarSilencio(completo, TASA);
  const segundos = muestras.length / TASA;
  const original = completo.length / TASA;
  diag.registrar('micro: terminado', { detalle: `${original.toFixed(1)} s → ${segundos.toFixed(1)} s sin silencios, voz=${hayVoz}, contexto=${diag.estado.audioContext}` });
  return { base64: aBase64(wav(muestras, TASA)), segundos, original, conVoz: hayVoz };
}

export async function cancelar() {
  trozos = [];
  await soltar();
}

export const contextoActual = () => ctx;

/** Quita el silencio del principio y del final (deja 0.25 s de margen). */
export function recortarSilencio(m, tasa) {
  const ventana = Math.round(tasa * 0.02); // 20 ms
  const margen = Math.round(tasa * 0.25);
  const umbral = UMBRAL_VOZ * 0.6;
  const rms = (ini) => {
    let s = 0;
    const fin = Math.min(m.length, ini + ventana);
    for (let i = ini; i < fin; i++) s += m[i] * m[i];
    return Math.sqrt(s / Math.max(1, fin - ini));
  };
  let a = 0;
  while (a < m.length && rms(a) < umbral) a += ventana;
  let b = m.length - ventana;
  while (b > a && rms(b) < umbral) b -= ventana;
  if (a >= m.length) return m; // todo silencio: se deja igual (la app no lo manda)
  return m.subarray(Math.max(0, a - margen), Math.min(m.length, b + ventana + margen));
}

function remuestrear(datos, de, a) {
  if (de === a) return datos;
  const razon = de / a;
  const largo = Math.floor(datos.length / razon);
  const salida = new Float32Array(largo);
  for (let i = 0; i < largo; i++) {
    // promedio de la ventana: evita ruido metálico al bajar la tasa
    const ini = Math.floor(i * razon);
    const fin = Math.min(Math.floor((i + 1) * razon), datos.length);
    let s = 0;
    for (let j = ini; j < fin; j++) s += datos[j];
    salida[i] = fin > ini ? s / (fin - ini) : datos[ini] || 0;
  }
  return salida;
}

function wav(muestras, tasa) {
  const buf = new ArrayBuffer(44 + muestras.length * 2);
  const v = new DataView(buf);
  const txt = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  txt(0, 'RIFF');
  v.setUint32(4, 36 + muestras.length * 2, true);
  txt(8, 'WAVE');
  txt(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, tasa, true);
  v.setUint32(28, tasa * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  txt(36, 'data');
  v.setUint32(40, muestras.length * 2, true);
  for (let i = 0; i < muestras.length; i++) {
    const s = Math.max(-1, Math.min(1, muestras[i]));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Uint8Array(buf);
}

function aBase64(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
