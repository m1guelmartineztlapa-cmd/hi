// Preguntas de las pruebas («Ya me lo sé», ubicación y examen): una a una y sin decirte si acertaste hasta el final.
// Una pregunta es { id, tema, tipo: 'hueco', t, opciones: [buena, mala, mala], pista? } o { id, tema, tipo: 'frase', es, en: [respuestas] },
// o { id, tipo: 'opcion', q, opciones: [buena, mala, mala], arriba: () => nodo, etiqueta? } para las de una lectura o un audio.
import { h } from './util.js';
import { barajar } from './lecciones.js';
import { comparar } from './silencio.js';
import { quieto, SUAVE } from './movimiento.js';

/** ¿Está bien? En las frases vale cualquiera de las respuestas aceptadas (y las contracciones, y un dedazo). */
export function acierta(p, texto) {
  if (!texto) return false;
  return p.tipo !== 'frase' ? texto === p.opciones[0] : p.en.some((en) => comparar(texto, en).bien);
}

/** La frase entera, para enseñarla en el resultado. */
export const correcta = (p) => (p.tipo === 'frase' ? p.en[0] : p.tipo === 'opcion' ? p.opciones[0] : p.completa || p.t.replace('___', p.opciones[0]));

/**
 * Pinta en `caja` la pregunta que devuelva `pedir()` ({ p, n, total?, rotulo? }) y, al contestar, llama a
 * `alResponder(p, texto, bien)` y pide la siguiente. Cuando `pedir` devuelve null no pinta nada más.
 */
export function preguntar(caja, pedir, alResponder) {
  const q = pedir();
  if (!q) return;
  const { p, n, total, rotulo } = q;
  let valor = '';
  let enviada = false;
  const listo = h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'pr-siguiente', disabled: true }, 'Siguiente');
  const enviar = (t) => {
    if (enviada) return;
    enviada = true;
    alResponder(p, t, acierta(p, t));
    preguntar(caja, pedir, alResponder);
  };
  listo.addEventListener('click', () => valor && enviar(valor));
  const poner = (t) => ((valor = t), (listo.disabled = !t));
  const cuerpo = p.tipo !== 'frase' ? elegir(p, poner) : frase(p, poner, () => valor && enviar(valor));
  caja.dataset.pregunta = p.id;
  caja.dataset.tipo = p.tipo;
  caja.replaceChildren(
    h('p', { class: 'pr-cuenta', id: 'pr-cuenta' }, rotulo || (total ? `Pregunta ${n} de ${total}` : `Pregunta ${n}`)),
    ...cuerpo,
    h('div', { class: 'pr-pie' }, h('button', { type: 'button', class: 'btn btn-texto btn-ancho', id: 'pr-no-se', onclick: () => enviar('') }, 'No lo sé'), listo)
  );
  const tarjeta = caja.querySelector('.pr-lectura + .tarjeta');
  window.scrollTo(0, tarjeta && n > 1 ? tarjeta.getBoundingClientRect().top + window.scrollY - 70 : 0); // el texto ya lo leíste: se baja a la pregunta
  if (!quieto() && caja.animate) caja.animate([{ translate: '16px 0', opacity: 0 }, { translate: '0px 0', opacity: 1 }], { duration: 200, easing: SUAVE });
  const campo = caja.querySelector('.sil-campo');
  if (campo) campo.focus({ preventScroll: true });
}

function elegir(p, poner) {
  const [a, b] = (p.t || '').split('___');
  const botones = barajar(p.opciones, p.id).map((op) =>
    h('button', { type: 'button', class: 'opcion-hueco', lang: 'en', 'aria-pressed': 'false', dataset: { opcion: op }, onclick: (e) => {
      for (const o of botones) o.setAttribute('aria-pressed', String(o === e.currentTarget));
      poner(op);
    } }, op)
  );
  const opciones = h('div', { class: `opciones-hueco${p.tipo === 'opcion' ? ' pr-largas' : ''}`, role: 'group', 'aria-label': 'Opciones' }, botones);
  if (p.tipo === 'opcion') return [p.arriba(), h('div', { class: 'tarjeta sil-tarjeta' }, h('p', { class: 'sil-etiqueta' }, p.etiqueta || 'Según el texto'), h('p', { class: 'frase-hueco', lang: 'en' }, p.q)), opciones];
  return [
    h('div', { class: 'tarjeta tarjeta-hueco' }, h('p', { class: 'sil-etiqueta' }, 'Elige lo que falta'), h('p', { class: 'frase-hueco', lang: 'en' }, a, h('span', { class: 'hueco', 'aria-label': 'hueco' }, '____'), b || ''), p.pista && h('small', { class: 'suave' }, `(${p.pista})`)),
    opciones,
  ];
}

function frase(p, poner, alEntrar) {
  const campo = h('textarea', { class: 'campo sil-campo', id: 'pr-campo', lang: 'en', rows: 2, placeholder: 'Escribe en inglés…', autocomplete: 'off', autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'next', 'aria-label': 'Tu respuesta en inglés' });
  campo.addEventListener('input', () => poner(campo.value.trim()));
  campo.addEventListener('keydown', (ev) => ev.key === 'Enter' && !ev.isComposing && (ev.preventDefault(), alEntrar()));
  return [h('div', { class: 'tarjeta sil-tarjeta' }, h('p', { class: 'sil-etiqueta' }, 'Escríbelo en inglés'), h('p', { class: 'sil-pide' }, p.es), p.pista && h('small', { class: 'suave' }, `(${p.pista})`)), campo];
}

/** Lista final: cada pregunta con lo que pusiste y, si fallaste, cómo era. */
export function repasoPreguntas(respuestas) {
  return h(
    'ul',
    { class: 'pr-repaso' },
    respuestas.map(({ p, texto, bien }) =>
      h('li', { class: bien ? 'pr-bien' : 'pr-mal', dataset: { bien: String(bien) } }, h('span', { class: 'pr-marca' }, bien ? 'Bien' : 'Fallada'), !bien && h('span', { class: 'pr-puse', lang: texto ? 'en' : 'es' }, texto ? (p.tipo === 'hueco' ? p.t.replace('___', texto) : texto) : 'No lo sabías'), h('strong', { lang: 'en' }, correcta(p)))
    )
  );
}
