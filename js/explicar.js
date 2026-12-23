// Cómo se explica cada respuesta: el porqué exacto en español y la pista para pensarlo en inglés.
// El español se va retirando según dominas la estructura (o la palabra). Si fallas, sale siempre.
import { h } from './util.js';
import { pista } from './pistas-ingles.js';
import { mapa } from './silencio.js';

const palabras = (s) => String(s || '').split(/\s+/).filter(Boolean).length;

/**
 * Cuánto español se ve:
 * 'todo'   → español e inglés a la vista (estructura nueva o que cuesta);
 * 'boton'  → inglés a la vista y el español tras «En español» (en camino);
 * 'ingles' → además el veredicto y el botón en inglés (dominada).
 * Las palabras suben con su paso de repaso: 0, 1, y 2 o más.
 */
export function cuantoEspanol(e) {
  if (e.tipo === 'vocab') {
    const paso = (e.item && e.item.ref.pasoRepaso) || 0;
    return paso >= 2 ? 'ingles' : paso === 1 ? 'boton' : 'todo';
  }
  const t = e.tema && mapa().find((x) => x.id === e.tema);
  if (!t) return 'todo';
  return t.estado === 'dominada' ? 'ingles' : t.estado === 'camino' ? 'boton' : 'todo';
}

/** Los textos del panel según la respuesta y cuánto español toca. */
export const veredicto = (bien, nivel) => (nivel === 'ingles' ? (bien ? 'Correct' : 'Not yet') : bien ? 'Correcto' : 'Todavía no');
export const siguiente = (nivel) => (nivel === 'ingles' ? 'Next' : 'Siguiente');

/** { es, en }: el porqué y la pista de un ejercicio. */
export function porQue(e, completa) {
  if (e.tipo === 'vocab') return { es: null, en: null }; // el vocabulario trae los suyos: significados y definición
  const p = pista(e.tema);
  if (e.tipo === 'hueco') return { es: e.porque || (p && p.es), en: p && p.en }; // el porqué de ese hueco es el más exacto
  if (e.tipo === 'error') {
    // Lo que dijo tu tutora, si es corto; si no, el de la estructura.
    const es = e.porque && palabras(e.porque) <= 18 ? e.porque : p ? p.es : e.porque;
    return { es, en: p ? p.en : completa && `Say it in your head: “${completa}”` };
  }
  return p ? { es: p.es, en: p.en } : { es: e.porque, en: null };
}

/** Las piezas de la explicación, en orden: porqué en español (o su botón) y «Think in English». */
export function explicacion({ es, en }, { nivel, bien }) {
  const porque = () => h('p', { class: 'sil-porque', id: 'sil-porque' }, es);
  const piezas = [];
  if (es) {
    if (nivel === 'todo' || !bien || !en) piezas.push(porque());
    else {
      const boton = h('button', { type: 'button', class: 'btn-mini', id: 'ver-espanol', onclick: () => boton.replaceWith(porque()) }, 'En español');
      piezas.push(boton);
    }
  }
  if (en) piezas.push(h('div', { class: 'sil-piensa' }, h('p', { class: 'sil-piensa-rotulo', lang: 'en' }, 'Think in English'), h('p', { class: 'sil-piensa-pista', id: 'sil-piensa', lang: 'en' }, en)));
  return piezas;
}
