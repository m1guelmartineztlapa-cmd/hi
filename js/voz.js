// Voz de salida con la voz en inglés del propio sistema (speechSynthesis).
import { db } from './store.js';

const ss = () => window.speechSynthesis;
const PREFERIDAS = /(enhanced|premium|natural|neural)/i;

export function vocesIngles() {
  if (!ss()) return [];
  return ss()
    .getVoices()
    .filter((v) => /^en[-_]US/i.test(v.lang));
}

/** La voz guardada en Ajustes o, si no hay, la mejor en-US disponible. */
export function mejorVoz() {
  const voces = vocesIngles();
  const elegida = db().ajustes.voz;
  return (
    voces.find((v) => v.name === elegida) ||
    voces.find((v) => PREFERIDAS.test(v.name)) ||
    voces.find((v) => v.localService) ||
    voces[0] ||
    null
  );
}

/** iPhone solo deja hablar si la primera vez ocurre dentro de un toque. */
export function desbloquear() {
  if (!ss()) return;
  try {
    const u = new SpeechSynthesisUtterance('');
    u.volume = 0;
    ss().speak(u);
  } catch {}
}

/**
 * Habla el texto. Llama a onInicio/onFin para animar a Mía.
 * Tiene un vigilante: si el navegador nunca avisa del final, cierra igual.
 */
export function hablar(texto, { onInicio, onFin } = {}) {
  callar();
  let terminado = false;
  const fin = () => {
    if (terminado) return;
    terminado = true;
    clearTimeout(vigia);
    onFin && onFin();
  };
  const estimado = Math.max(2000, texto.split(/\s+/).length * 450 / (db().ajustes.velocidad || 1));
  const vigia = setTimeout(fin, estimado + 4000);
  if (!ss() || !texto) {
    fin();
    return;
  }
  const u = new SpeechSynthesisUtterance(texto);
  u.lang = 'en-US';
  const v = mejorVoz();
  if (v) u.voice = v;
  u.rate = db().ajustes.velocidad || 0.9;
  u.onstart = () => onInicio && onInicio();
  u.onend = fin;
  u.onerror = fin;
  ss().speak(u);
}

export function callar() {
  if (ss()) ss().cancel();
}

if (window.speechSynthesis) {
  // Algunos navegadores cargan las voces tarde.
  window.speechSynthesis.onvoiceschanged = () => {};
}
