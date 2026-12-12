// Voz de salida con la voz en inglés del propio sistema (speechSynthesis).
// En iPhone: la primera vez hay que hablar algo NO vacío dentro de un toque (si no, queda bloqueada).
import { db } from './store.js';
import * as diag from './diag.js';

const ss = () => window.speechSynthesis;
// Voces de mejor calidad: las «mejoradas/premium» de Apple y las «natural/neural» de otros sistemas.
const PREFERIDAS = /(enhanced|mejorada|premium|natural|neural)/i;
const BUENAS_APPLE = /^(ava|zoe|samantha|allison|susan|evan|nathan|tom)\b/i;
let desbloqueada = false;

export function vocesIngles() {
  if (!ss()) return [];
  return ss()
    .getVoices()
    .filter((v) => /^en[-_]US/i.test(v.lang));
}

let ultimaElegida = null;

/**
 * La voz guardada en Ajustes o, si no hay: 1) «Ava» Premium/Enhanced/Mejorada, 2) cualquier «Ava»,
 * 3) otra mejorada de Apple, otra mejorada, una buena de Apple, una local o la primera en-US.
 */
export function mejorVoz() {
  const v = elegirVoz();
  const nombre = v ? `${v.name} (${v.lang})` : 'ninguna';
  if (nombre !== ultimaElegida) {
    ultimaElegida = nombre;
    diag.registrar(`voz elegida: ${nombre}`);
  }
  return v;
}

function elegirVoz() {
  const voces = vocesIngles();
  const elegida = db().ajustes.voz;
  return (
    voces.find((v) => v.name === elegida) ||
    voces.find((v) => /\bava\b/i.test(v.name) && PREFERIDAS.test(v.name)) ||
    voces.find((v) => /\bava\b/i.test(v.name)) ||
    voces.find((v) => PREFERIDAS.test(v.name) && BUENAS_APPLE.test(v.name)) ||
    voces.find((v) => PREFERIDAS.test(v.name)) ||
    voces.find((v) => BUENAS_APPLE.test(v.name)) ||
    voces.find((v) => v.localService) ||
    voces[0] ||
    null
  );
}

/** Llamar DENTRO de un toque: habla «Hi» casi en silencio para desbloquear la voz en iOS. */
export function desbloquear() {
  if (!ss() || desbloqueada) return;
  try {
    const u = new SpeechSynthesisUtterance('Hi');
    u.lang = 'en-US';
    u.volume = 0.01;
    u.rate = 1.2;
    const v = mejorVoz();
    if (v) u.voice = v;
    ss().speak(u);
    desbloqueada = true;
    diag.registrar('voz: desbloqueo dentro del toque');
  } catch (e) {
    diag.registrar('voz: falló el desbloqueo', { error: e });
  }
}

/**
 * Habla el texto. onInicio/onFin animan a Mía.
 * onBloqueada: si a los 1.5 s el navegador no empezó a hablar (iPhone bloqueado),
 * para que la pantalla muestre «Toca para escuchar a Mía».
 */
export function hablar(texto, { onInicio, onFin, onBloqueada } = {}) {
  if (ss() && (ss().speaking || ss().pending)) ss().cancel();
  let terminado = false;
  let empezo = false;
  const fin = () => {
    if (terminado) return;
    terminado = true;
    clearTimeout(vigia);
    clearTimeout(espera);
    onFin && onFin();
  };
  const estimado = Math.max(2000, (texto.split(/\s+/).length * 450) / (db().ajustes.velocidad || 1));
  const vigia = setTimeout(fin, estimado + 4000);
  let espera = null;
  if (!ss() || !texto) {
    diag.registrar('voz: este navegador no tiene speechSynthesis');
    onBloqueada && onBloqueada();
    fin();
    return;
  }
  const u = new SpeechSynthesisUtterance(texto);
  u.lang = 'en-US';
  const v = mejorVoz();
  if (v) u.voice = v;
  u.rate = db().ajustes.velocidad || 0.9;
  u.volume = 1;
  u.onstart = () => {
    empezo = true;
    diag.estado.vozOnstart = true;
    onInicio && onInicio();
  };
  u.onend = fin;
  u.onerror = (e) => {
    diag.registrar('voz: onerror', { error: { name: 'SpeechSynthesisError', message: e && e.error } });
    fin();
  };
  espera = setTimeout(() => {
    if (empezo || terminado) return;
    diag.estado.vozOnstart = false;
    diag.registrar('voz: no llegó onstart en 1.5 s', { detalle: `voz=${v ? v.name : 'ninguna'}` });
    ss().cancel();
    fin();
    onBloqueada && onBloqueada();
  }, 1500);
  ss().speak(u);
}

export function callar() {
  if (ss() && (ss().speaking || ss().pending)) ss().cancel();
}

if (window.speechSynthesis) {
  // iOS carga las voces tarde (y a veces sin el sufijo «Premium»): se vuelve a elegir al llegar.
  window.speechSynthesis.getVoices();
  const alCambiar = () => mejorVoz();
  if (window.speechSynthesis.addEventListener) window.speechSynthesis.addEventListener('voiceschanged', alCambiar);
  else window.speechSynthesis.onvoiceschanged = alCambiar;
}
