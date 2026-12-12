// Grabación del micrófono → WAV mono 16 kHz (en base64) con Web Audio.
// Se capturan las muestras crudas en vez de usar MediaRecorder: así el resultado
// es el mismo en Safari (iPhone), Chrome y PC.

const TASA = 16000;
const MAX_SEGUNDOS = 60;

let ctx = null;
let flujo = null;
let nodo = null;
let fuente = null;
let trozos = [];
let tasaOrigen = 44100;
let tope = null;

export const soportado = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && (window.AudioContext || window.webkitAudioContext));

/** Debe llamarse dentro del toque del usuario (requisito de iPhone). */
export async function empezar(onTope) {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!ctx) ctx = new AC();
  if (ctx.state === 'suspended') await ctx.resume();
  flujo = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } });
  tasaOrigen = ctx.sampleRate;
  fuente = ctx.createMediaStreamSource(flujo);
  nodo = ctx.createScriptProcessor(4096, 1, 1);
  trozos = [];
  nodo.onaudioprocess = (e) => trozos.push(new Float32Array(e.inputBuffer.getChannelData(0)));
  fuente.connect(nodo);
  nodo.connect(ctx.destination);
  tope = setTimeout(() => onTope && onTope(), MAX_SEGUNDOS * 1000);
}

/** Termina y devuelve {base64, segundos}. */
export function terminar() {
  clearTimeout(tope);
  try {
    fuente && fuente.disconnect();
    nodo && nodo.disconnect();
  } catch {}
  if (flujo) flujo.getTracks().forEach((t) => t.stop());
  flujo = null;
  const total = trozos.reduce((n, t) => n + t.length, 0);
  const todo = new Float32Array(total);
  let o = 0;
  for (const t of trozos) {
    todo.set(t, o);
    o += t.length;
  }
  trozos = [];
  const muestras = remuestrear(todo, tasaOrigen, TASA);
  return { base64: aBase64(wav(muestras, TASA)), segundos: muestras.length / TASA };
}

export function cancelar() {
  terminar();
}

function remuestrear(datos, de, a) {
  if (de === a) return datos;
  const razon = de / a;
  const largo = Math.floor(datos.length / razon);
  const salida = new Float32Array(largo);
  for (let i = 0; i < largo; i++) {
    // promedio simple de la ventana: evita ruido metálico al bajar la tasa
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
