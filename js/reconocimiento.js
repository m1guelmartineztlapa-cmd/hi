// Reconocimiento de voz del propio teléfono o navegador (Web Speech API, gratis).
// Convierte lo que dices en texto en el aparato; luego Eva recibe TEXTO (≈1 s) en vez de audio
// (con audio, Gemini tardó entre 1 y 50 s en las pruebas del 2026-12-11).
// Si el aparato no lo tiene o falla, la charla usa la grabación de audio como antes.
//
// Arreglo 2026-12-17 («se trabó a los 3 minutos»): en el iPhone el reconocimiento se puede quedar mudo.
// - Solo puede haber UNO vivo: si el del turno anterior no había terminado (esperamos como mucho 1,5 s),
//   se aborta antes de arrancar el nuevo. Dos a la vez dejan a Safari sin texto.
// - Si Safari lo apaga solo a media frase (lo hace), se vuelve a arrancar sin perder lo ya entendido.
// - reiniciar(): la charla lo usa si oye tu voz pero el teléfono no devuelve texto.
import * as diag from './diag.js';

const SR = () => window.SpeechRecognition || window.webkitSpeechRecognition;
export const disponible = () => !!SR();
/** Fase 2A: ¿hay un reconocimiento con el micrófono abierto ahora mismo? (solo lectura, para el tiempo de práctica) */
export const escuchando = () => !!vivo;

let vivo = null; // la instancia que tiene el micrófono ahora mismo

function soltarVivo() {
  if (!vivo) return;
  const r = vivo;
  vivo = null;
  r.onresult = r.onerror = r.onend = null;
  try {
    r.abort();
  } catch {}
}

/**
 * Empieza a escuchar. Devuelve un objeto con terminar() → Promise<{texto, error}>, cancelar(), reiniciar()
 * y `resultados` (cuántas veces devolvió algo). onParcial(texto) muestra lo que va entendiendo.
 */
export function escuchar({ onParcial } = {}) {
  const C = SR();
  if (vivo) {
    diag.registrar('reconocimiento: quedaba uno vivo del turno anterior; abortado');
    soltarVivo();
  }
  let final = ''; // lo ya cerrado de instancias anteriores y de esta
  let parcial = '';
  let error = null;
  let resultados = 0;
  let ultimo = 0; // cuándo llegó el último cambio de texto
  let cerrando = false; // terminar() o cancelar() ya llamados
  let rearranques = 0;
  let reiniciando = false;
  let resolver;
  const listo = new Promise((res) => (resolver = res));
  const texto = () => `${final} ${parcial}`.trim();
  let r = null;

  const arrancar = () => {
    const n = new C();
    n.lang = 'en-US';
    n.interimResults = true;
    n.continuous = true;
    n.maxAlternatives = 1;
    let cerradoAqui = ''; // lo final de ESTA instancia (los índices empiezan de 0 en cada una)
    const base = final;
    n.onresult = (e) => {
      resultados++;
      ultimo = performance.now();
      let fin = '';
      let par = '';
      for (let i = 0; i < e.results.length; i++) {
        const t = e.results[i][0].transcript.trim();
        if (!t) continue;
        if (e.results[i].isFinal) fin += (fin ? ' ' : '') + t;
        else par += (par ? ' ' : '') + t;
      }
      cerradoAqui = fin;
      final = [base, cerradoAqui].filter(Boolean).join(' ');
      parcial = par;
      onParcial && onParcial(texto());
    };
    n.onerror = (e) => {
      error = e.error;
      if (e.error !== 'no-speech' && e.error !== 'aborted') diag.registrar('reconocimiento: error', { detalle: e.error });
    };
    n.onend = () => {
      if (vivo === n) vivo = null;
      // Lo que quedó a medias pasa a cerrado: la siguiente instancia empieza de cero.
      if (parcial) final = [final, parcial].filter(Boolean).join(' ');
      parcial = '';
      if (cerrando) return resolver(texto());
      if (n.alTerminar) return n.alTerminar(); // reinicio pedido: ya entregó lo pendiente
      // Safari lo apagó solo: se vuelve a arrancar (como mucho 5 veces por grabación).
      if (rearranques < 5 && !/not-allowed|service-not-allowed|audio-capture/.test(error || '')) {
        rearranques++;
        diag.registrar('reconocimiento: se apagó solo; lo vuelvo a arrancar', { detalle: `vez ${rearranques}${error ? `, error ${error}` : ''}` });
        try {
          arrancar();
          return;
        } catch (e) {
          diag.registrar('reconocimiento: no volvió a arrancar', { error: e });
        }
      }
      resolver(texto());
    };
    n.start(); // puede lanzar: lo atrapa quien llama
    r = n;
    vivo = n;
  };

  try {
    arrancar();
  } catch (e) {
    diag.registrar('reconocimiento: no arrancó', { error: e });
    throw e;
  }
  return {
    get resultados() {
      return resultados;
    },
    /** Lo entendido hasta ahora. */
    get texto() {
      return texto();
    },
    terminar() {
      cerrando = true;
      try {
        r.stop();
      } catch {}
      // Algunos navegadores tardan o no avisan del final: como mucho 1.5 s de espera.
      // Si el texto llevaba casi 1 s quieto ya está completo: basta un margen corto.
      // Si no avisó, se aborta para que no quede vivo en el turno siguiente.
      const tope = new Promise((res) =>
        setTimeout(() => {
          if (vivo === r) soltarVivo();
          res(texto());
        }, ultimo && performance.now() - ultimo > 900 ? 400 : 1500)
      );
      return Promise.race([listo, tope]).then((t) => ({ texto: t, error }));
    },
    cancelar() {
      cerrando = true;
      if (vivo === r) soltarVivo();
      else
        try {
          r.abort();
        } catch {}
      resolver(texto());
    },
    /**
     * Cierra la instancia actual con stop() (así entrega lo que tuviera pendiente) y arranca otra,
     * conservando lo ya entendido. Si no avisa en 0,8 s, se aborta y se arranca igual.
     */
    reiniciar() {
      if (cerrando || reiniciando) return false;
      reiniciando = true;
      diag.registrar('reconocimiento: oigo voz pero no llega texto; lo reinicio');
      const viejo = r;
      let hecho = false;
      const seguir = () => {
        if (hecho) return;
        hecho = true;
        reiniciando = false;
        if (vivo === viejo) soltarVivo();
        if (cerrando) return;
        try {
          arrancar();
        } catch (e) {
          diag.registrar('reconocimiento: no volvió a arrancar', { error: e });
        }
      };
      viejo.alTerminar = seguir;
      try {
        viejo.stop();
      } catch {}
      setTimeout(seguir, 800);
      return true;
    },
  };
}
