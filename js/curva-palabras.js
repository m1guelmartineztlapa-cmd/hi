// Fase 3C: «Hoy sumaste N palabras» y la curva de tus palabras en los últimos 30 días (Progreso).
// El medidor: las palabras que guarda la tutora en «Mis palabras», cada una con la fecha en que llegó. No es una
// nota: es la cuenta de lo guardado. 0 peticiones.
import { h, hoyLocal } from './util.js';
import { db } from './store.js';
import { sumarDias } from './racha.js';

export const DIAS_CURVA = 30;

/** [{fecha, nuevas, total}] de los últimos `dias` días (total = acumulado, contando las de antes). */
export function seriePalabras(lista = db().vocabulario || [], hoy = hoyLocal(), dias = DIAS_CURVA) {
  const desde = sumarDias(hoy, -(dias - 1));
  const porDia = new Map();
  let antes = 0;
  for (const v of lista) {
    const f = (v && v.fecha) || hoy; // sin fecha (datos muy viejos): cuenta como de antes de la ventana
    if (!v || !v.fecha || f < desde) antes++;
    else if (f <= hoy) porDia.set(f, (porDia.get(f) || 0) + 1);
  }
  const out = [];
  let total = antes;
  for (let i = 0; i < dias; i++) {
    const fecha = sumarDias(desde, i);
    const nuevas = porDia.get(fecha) || 0;
    total += nuevas;
    out.push({ fecha, nuevas, total });
  }
  return out;
}

const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
};
const fechaCorta = (f) => new Date(`${f}T12:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });

/** La tarjeta: número grande de hoy, total y la curva (tocar o pasar el dedo muestra el día). */
export function tarjetaPalabrasHoy() {
  const serie = seriePalabras();
  const hoy = serie[serie.length - 1];
  const semana = serie.slice(-7).reduce((t, d) => t + d.nuevas, 0);
  const n = hoy.nuevas;
  const caja = h(
    'div',
    { class: 'tarjeta palabras-hoy', id: 'palabras-hoy', dataset: { hoy: String(n), total: String(hoy.total) } },
    h('div', { class: 'ph-cabecera' }, h('h2', {}, 'Tus palabras'), h('small', { class: 'suave' }, `${hoy.total} en total`)),
    h(
      'p',
      { class: 'ph-hoy' },
      h('strong', { class: 'ph-num', id: 'n-palabras-hoy' }, n ? `+${n}` : '0'),
      h('span', {}, n === 1 ? ' palabra nueva hoy' : ' palabras nuevas hoy', h('small', { class: 'suave' }, ` · ${semana} esta semana`))
    )
  );
  if (!hoy.total) {
    caja.append(h('p', { class: 'suave pequeno' }, 'Aquí verás cómo crecen. La tutora guarda las palabras nuevas que aparecen en tus charlas y lecciones.'));
    return caja;
  }
  caja.append(curva(serie));
  caja.append(h('small', { class: 'suave pequeno ph-nota' }, 'Cuenta las palabras que se guardan en «Mis palabras» el día que llegan.'));
  return caja;
}

function curva(serie) {
  const W = 320;
  const H = 120;
  const PI = 6; // margen izquierdo
  const PD = 34; // margen derecho (etiqueta del total)
  const PA = 12;
  const PB = 22; // eje de fechas
  const max = Math.max(...serie.map((d) => d.total), 1);
  const min = Math.min(...serie.map((d) => d.total));
  const piso = Math.max(0, min - Math.ceil((max - min) * 0.15) - (max === min ? 1 : 0));
  const x = (i) => PI + (i * (W - PI - PD)) / (serie.length - 1);
  const y = (v) => PA + (H - PA - PB) * (1 - (v - piso) / (max - piso || 1));
  const linea = serie.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d.total).toFixed(1)}`).join(' ');
  const base = H - PB;
  const dib = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'curva-palabras', role: 'img', 'aria-label': `Tus palabras en los últimos ${serie.length} días: de ${serie[0].total} a ${serie[serie.length - 1].total}.` });
  const ult = serie.length - 1;
  dib.append(
    svg('line', { x1: PI, x2: W - PD, y1: base, y2: base, class: 'cp-eje' }),
    svg('path', { d: `${linea} L${x(ult).toFixed(1)},${base} L${x(0).toFixed(1)},${base} Z`, class: 'cp-area' }),
    svg('path', { d: linea, class: 'cp-linea' }),
    svg('circle', { cx: x(ult), cy: y(serie[ult].total), r: 4.5, class: 'cp-punto' })
  );
  const texto = (t, attrs) => {
    const el = svg('text', attrs);
    el.textContent = t;
    return el;
  };
  dib.append(
    texto(String(serie[ult].total), { x: x(ult) + 8, y: y(serie[ult].total) + 4, class: 'cp-valor' }),
    texto(fechaCorta(serie[0].fecha), { x: PI, y: H - 6, class: 'cp-fecha' }),
    texto('hoy', { x: x(ult), y: H - 6, class: 'cp-fecha', 'text-anchor': 'end' })
  );
  // Capa de toque: una guía vertical y una etiqueta con el día más cercano.
  const guia = svg('line', { y1: PA - 4, y2: base, class: 'cp-guia', visibility: 'hidden' });
  const marca = svg('circle', { r: 4, class: 'cp-marca', visibility: 'hidden' });
  dib.append(guia, marca);
  const etiqueta = h('div', { class: 'cp-etiqueta', hidden: true, role: 'status' });
  const caja = h('div', { class: 'cp-caja' }, dib, etiqueta);
  const mostrar = (e) => {
    const r = dib.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.max(0, Math.min(ult, Math.round(((px - PI) / (W - PI - PD)) * ult)));
    const d = serie[i];
    for (const el of [guia]) (el.setAttribute('x1', x(i)), el.setAttribute('x2', x(i)), el.setAttribute('visibility', 'visible'));
    marca.setAttribute('cx', x(i));
    marca.setAttribute('cy', y(d.total));
    marca.setAttribute('visibility', 'visible');
    etiqueta.hidden = false;
    etiqueta.textContent = `${fechaCorta(d.fecha)}: ${d.total} palabras${d.nuevas ? ` (+${d.nuevas})` : ''}`;
    etiqueta.style.left = `${Math.min(Math.max((x(i) / W) * 100, 18), 78)}%`;
  };
  const ocultar = () => {
    guia.setAttribute('visibility', 'hidden');
    marca.setAttribute('visibility', 'hidden');
    etiqueta.hidden = true;
  };
  dib.addEventListener('pointerdown', mostrar);
  dib.addEventListener('pointermove', mostrar);
  dib.addEventListener('pointerleave', ocultar);
  // Para quien no ve la curva: la misma información en una lista oculta (días con palabras nuevas).
  const dias = serie.filter((d) => d.nuevas);
  caja.append(h('ul', { class: 'solo-lector' }, dias.map((d) => h('li', {}, `${fechaCorta(d.fecha)}: +${d.nuevas}, ${d.total} en total`))));
  return caja;
}
