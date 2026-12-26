// Fase 1.7: piezas de pantalla para la pronunciación y la fluidez (las usan la charla, el reto y el resumen).
import { h } from './util.js';
import * as voz from './voz.js';
import * as diag from './diag.js';
import { db } from './store.js';
import { urlWorker } from './tts-edge.js';
import { alinear, alinearAzure, evaluarAzure } from './pronunciacion.js';
import { consejosPara } from './sonidos.js';

const AYUDA = {
  bien: 'te entendió',
  parecida: 'oyó otra palabra parecida',
  falta: 'no la oyó',
};

/** Botón de una palabra: al tocarla, la tutora la dice despacio. */
export function palabraTocable(texto, clase = '', titulo = '') {
  const limpia = texto.replace(/^[^A-Za-z0-9']+|[^A-Za-z0-9']+$/g, '');
  return h(
    'button',
    {
      type: 'button',
      class: `pal-pron ${clase}`.trim(),
      title: titulo || `Toca para oír «${limpia}» despacio`,
      'aria-label': `${limpia}${titulo ? `: ${titulo}` : ''}. Toca para oírla despacio`,
      onclick: (e) => {
        e.stopPropagation();
        if (!limpia) return;
        diag.registrar(`pronunciación: oír despacio «${limpia}»`);
        voz.hablarDespacio(limpia);
      },
    },
    texto
  );
}

/** La frase modelo con cada palabra coloreada. `resultado` sale de alinear() o alinearAzure(). */
export function fraseColoreada(resultado, { etiqueta } = {}) {
  const az = resultado.azure;
  const titulo =
    etiqueta ||
    (az
      ? `Nota por sonido (Azure): ${Math.round(az.precision || 0)}/100`
      : `Así te entendió el teléfono: ${resultado.bien} de ${resultado.total} palabras`);
  return h(
    'div',
    { class: 'frase-pron', dataset: { porcentaje: resultado.porcentaje, fuente: az ? 'azure' : 'telefono' } },
    h('small', { class: 'frase-pron-titulo' }, titulo),
    h(
      'p',
      { class: 'frase-pron-palabras' },
      resultado.palabras.flatMap((p) => {
        if (p.estado === 'neutra') return `${p.texto} `;
        const extra = p.nota != null ? ` (${p.nota}/100${p.sonidos && p.sonidos.length ? `, sonido flojo: ${p.sonidos.join(' ')}` : ''})` : p.oida ? ` (oyó «${p.oida}»)` : '';
        return [palabraTocable(p.texto, p.estado, `${AYUDA[p.estado]}${extra}`), ' '];
      })
    ),
    resultado.porcentaje < 100 && h('small', { class: 'suave pequeno' }, 'Toca una palabra para oírla despacio. Verde: te entendió · ámbar: parecida · rojo: no la oyó.'),
    resultado.porcentaje < 100 && consejosSonido(resultado.palabras)
  );
}

let reproductorPropio = null;
/** «Escúchate»: reproduce tu grabación (WAV en base64). */
export function botonEscucharme(base64, texto = 'Escúchate') {
  if (!base64) return ''; // no null: replaceChildren() lo escribiría como texto
  return h(
    'button',
    {
      type: 'button',
      class: 'btn-mini btn-escucharme',
      'aria-label': 'Oír tu grabación',
      onclick: (e) => {
        e.stopPropagation();
        voz.callar();
        voz.prepararSesionAudio(true); // tras el micrófono, el iPhone necesita volver a «playback»
        if (reproductorPropio) reproductorPropio.pause();
        reproductorPropio = new Audio(`data:audio/wav;base64,${base64}`);
        window.__hiEscucharme = reproductorPropio; // para las pruebas automáticas
        reproductorPropio.play().catch((err) => diag.registrar('escúchate: no se pudo reproducir', { error: err }));
      },
    },
    texto
  );
}

/**
 * Colorea la frase según lo que entendió el teléfono y, si está encendida la nota de Azure y hay audio,
 * la cambia por la de Azure cuando llega (si falla, se queda la del teléfono).
 */
export function pronunciacionDe(modelo, dicho, audioBase64) {
  const local = alinear(modelo, dicho);
  const el = fraseColoreada(local);
  const caja = h('div', { class: 'caja-pron' }, el);
  caja._resultado = local;
  if (db().ajustes.notaAzure && audioBase64) {
    evaluarAzure(urlWorker(), audioBase64, modelo).then((az) => {
      if (!az || az.error) return diag.registrar(`azure: sin nota (${az ? az.error : 'apagado'}); se queda la del teléfono`);
      const r = alinearAzure(modelo, az);
      caja._resultado = r;
      if (caja.isConnected) el.replaceWith(fraseColoreada(r));
      diag.registrar(`azure: nota ${Math.round(az.precision || 0)}/100`);
    });
  }
  return caja;
}

/**
 * Fase 3C: «cómo se pone la boca» para el sonido difícil de las palabras que no entendió el teléfono (reglas, sin
 * nota). Devuelve null si ninguna tiene uno de los sonidos de la lista.
 */
export function consejosSonido(palabras, max = 2) {
  const lista = consejosPara(palabras, max);
  if (!lista.length) return null;
  return h(
    'div',
    { class: 'consejos-sonido' },
    lista.map((c) =>
      h(
        'div',
        { class: 'consejo-sonido', dataset: { sonido: c.sonido } },
        h('p', { class: 'consejo-titulo' }, 'Puede ser el sonido ', h('strong', {}, c.nombre), ' de ', palabraTocable(c.palabra, 'consejo-pal')),
        h('p', { class: 'consejo-boca' }, c.boca),
        c.ejemplos.length ? h('p', { class: 'consejo-ejemplos' }, h('small', { class: 'suave' }, 'Practica: '), c.ejemplos.flatMap((e) => [palabraTocable(e), ' '])) : null
      )
    )
  );
}
