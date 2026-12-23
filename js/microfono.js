// Un solo micrófono para lecciones, repaso y reto: abre, reconoce, cierra y entrega lo que dijiste.
// Antes cada pantalla repetía este código y compartían los mismos fallos (dos toques abrían dos micrófonos; saltar a
// media grabación calificaba la siguiente con lo que habías dicho antes). Solo puede haber uno abierto a la vez.
import * as grab from './grabadora.js';
import * as reco from './reconocimiento.js';
import * as voz from './voz.js';
import * as diag from './diag.js';
import { db } from './store.js';
import { aviso } from './util.js';
import { icono } from './iconos.js';

const PACIENCIA_MS = 1500; // si el iPhone tarda más en abrirlo, un segundo toque lo cancela
let actual = null; // { estado: 'abriendo' | 'grabando' | 'cerrando', desde, oyente, … }
export const estado = () => (actual ? actual.estado : 'libre');

/**
 * Se llama dentro de un toque: abre el micrófono y, si ya graba, lo termina.
 * alAbrir() al empezar a grabar; alCerrar() al terminar; alTerminar({ texto, audio, res }) con lo que entendió el
 * teléfono (texto vacío si nada); alFallar(error) si no se pudo (error = null si lo cancelaste con otro toque).
 * Tras cancelar() no se llama a ninguna.
 */
export function tocar({ segundos = 25, sinCorte = false, onNivel, onParcial, alAbrir, alCerrar, alTerminar, alFallar } = {}) {
  if (actual) {
    if (actual.estado === 'grabando') return void cerrar();
    if (actual.estado === 'abriendo' && performance.now() - actual.desde > PACIENCIA_MS) {
      const fallar = actual.alFallar;
      cancelar();
      if (fallar) fallar(null);
    }
    return;
  }
  voz.callar();
  const este = (actual = { estado: 'abriendo', desde: performance.now(), oyente: null, alCerrar, alTerminar, alFallar });
  grab.sesionGrabar(); // antes del reconocimiento: con «playback» iOS no deja usar el micrófono
  if (db().ajustes.entradaVoz !== 'audio' && reco.disponible()) {
    try {
      este.oyente = reco.escuchar({ onParcial: (t) => actual === este && onParcial && onParcial(t) });
    } catch {}
  }
  grab
    .empezar({ sinCorte, tope: segundos, onNivel, onSilencio: cerrar, onTope: cerrar })
    .then(() => {
      if (actual !== este) return;
      este.estado = 'grabando';
      if (alAbrir) alAbrir();
    })
    .catch((e) => {
      if (actual !== este) return;
      actual = null;
      if (este.oyente) este.oyente.cancelar();
      diag.registrar('micro: no se pudo abrir', { error: e });
      if (alFallar) alFallar(e);
    });
}

/** Termina de grabar y entrega el resultado. Sin nada grabando, no hace nada. */
export async function cerrar() {
  const este = actual;
  if (!este || este.estado !== 'grabando') return;
  este.estado = 'cerrando';
  if (este.alCerrar) este.alCerrar();
  const oyente = este.oyente;
  este.oyente = null;
  let res = null;
  let oido = null;
  let error = null;
  try {
    [res, oido] = await Promise.all([grab.terminar(), oyente ? oyente.terminar() : null]);
  } catch (e) {
    error = e;
    diag.registrar('micro: fallo al terminar', { error: e });
  }
  if (actual && actual !== este) return; // se canceló y ya hay otro abierto: no se le toca el audio
  voz.prepararSesionAudio(true); // tras el micrófono, el iPhone necesita volver a «playback» (si no, la voz sale bajita)
  if (actual !== este) return;
  actual = null;
  if (error) return este.alFallar && este.alFallar(error);
  if (este.alTerminar) este.alTerminar({ texto: ((oido && oido.texto) || '').trim(), audio: res.base64, res });
}

export function cancelar() {
  const este = actual;
  if (!este) return;
  actual = null;
  if (este.oyente) este.oyente.cancelar();
  grab.cancelar();
}

/** Lo mismo con un botón que va contando lo que pasa: Abriendo… → Terminar → Un momento… → etiqueta. */
export function conBoton(boton, etiqueta, { alTerminar, ...resto }) {
  const antes = [...boton.childNodes].map((n) => n.cloneNode(true));
  const libre = estado() === 'libre';
  if (libre) boton.textContent = 'Abriendo el micrófono…';
  tocar({
    ...resto,
    alAbrir: () => ((boton.textContent = 'Terminar'), boton.classList.add('grabando')),
    alCerrar: () => ((boton.textContent = 'Un momento…'), boton.classList.remove('grabando')),
    alTerminar: (r) => (boton.replaceChildren(icono('mic'), ` ${etiqueta}`), alTerminar(r)),
    alFallar: (e) => {
      boton.classList.remove('grabando');
      boton.replaceChildren(...antes);
      if (e) aviso('No pude usar el micrófono. Revisa el permiso y vuelve a intentarlo.');
    },
  });
}

// Si el iPhone corta la grabación (llamada, cambio de app), al volver se entrega lo que haya en vez de quedarse trabado.
document.addEventListener('visibilitychange', () => !document.hidden && actual && actual.estado === 'grabando' && grab.interrumpida() && cerrar());
