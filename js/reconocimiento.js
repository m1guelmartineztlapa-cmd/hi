// Reconocimiento de voz del propio teléfono o navegador (Web Speech API, gratis).
// Convierte lo que dices en texto en el aparato; luego Eva recibe TEXTO (≈1 s) en vez de audio
// (con audio, Gemini tardó entre 1 y 50 s en las pruebas del 2026-12-11).
// Si el aparato no lo tiene o falla, la charla usa la grabación de audio como antes.
import * as diag from './diag.js';

const SR = () => window.SpeechRecognition || window.webkitSpeechRecognition;
export const disponible = () => !!SR();

/**
 * Empieza a escuchar. Devuelve un objeto con terminar() → Promise<texto>.
 * onParcial(texto) muestra lo que va entendiendo.
 */
export function escuchar({ onParcial } = {}) {
  const C = SR();
  const r = new C();
  r.lang = 'en-US';
  r.interimResults = true;
  r.continuous = true;
  r.maxAlternatives = 1;
  let final = '';
  let parcial = '';
  let error = null;
  let resolver;
  const listo = new Promise((res) => (resolver = res));
  r.onresult = (e) => {
    parcial = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const t = e.results[i][0].transcript;
      if (e.results[i].isFinal) final += (final ? ' ' : '') + t.trim();
      else parcial += t;
    }
    onParcial && onParcial(`${final} ${parcial}`.trim());
  };
  r.onerror = (e) => {
    error = e.error;
    if (e.error !== 'no-speech' && e.error !== 'aborted') diag.registrar('reconocimiento: error', { detalle: e.error });
  };
  r.onend = () => resolver(`${final} ${parcial}`.trim());
  try {
    r.start();
  } catch (e) {
    diag.registrar('reconocimiento: no arrancó', { error: e });
    throw e;
  }
  return {
    terminar() {
      try {
        r.stop();
      } catch {}
      // Algunos navegadores tardan o no avisan del final: como mucho 1.5 s de espera.
      const tope = new Promise((res) => setTimeout(() => res(`${final} ${parcial}`.trim()), 1500));
      return Promise.race([listo, tope]).then((t) => ({ texto: t, error }));
    },
    cancelar() {
      try {
        r.abort();
      } catch {}
    },
  };
}
