// Utilidades pequeñas compartidas por toda la app.

/** Crea un elemento: h('div', {class: 'x', onclick: fn}, 'texto', otroNodo) */
export function h(tag, attrs = {}, ...hijos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v === null || v === undefined) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of hijos.flat()) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

/** El día de práctica no termina a medianoche sino a las 3 a. m.: practicar de 23:50 a 00:10 cuenta para un solo día. */
export const CORTE_DIA_H = 3;
function ahoraDelDia() {
  const d = new Date();
  d.setHours(d.getHours() - CORTE_DIA_H);
  return d;
}

/**
 * Fecha local AAAA-MM-DD (no UTC: la racha depende del día del usuario).
 * Sin argumento, el día de práctica de ahora. Con argumento, la de esa fecha tal cual.
 */
export function hoyLocal(d = ahoraDelDia()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function ayerLocal(d = ahoraDelDia()) {
  const a = new Date(d);
  a.setDate(a.getDate() - 1);
  return hoyLocal(a);
}

export const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

export function aviso(texto, ms = 3500) {
  const viejo = document.querySelector('.aviso');
  if (viejo) viejo.remove();
  const el = h('div', { class: 'aviso', role: 'status' }, texto);
  document.body.append(el);
  setTimeout(() => {
    el.classList.add('saliendo');
    setTimeout(() => el.remove(), 200);
  }, ms);
}
