// Las fichas de «En silencio». Un toque pone la ficha al final de tu frase o la devuelve a su sitio del banco;
// las de tu frase además se arrastran para cambiarlas de orden. Todo se desliza: nada salta. Con teclado, flechas.
import { h } from './util.js';
import { db, guardar } from './store.js';
import { quieto, vibrar, RESORTE, SUAVE } from './movimiento.js';

const TOQUE = 6; // px: por debajo es un toque; desde aquí, arrastre
const FUERA = 40; // px por debajo del cuadro: al soltarla ahí, la ficha vuelve al banco

const centro = (r) => [r.left + r.width / 2, r.top + r.height / 2]; // no cambia aunque la ficha esté ampliada

export function crearFichas(textos, alCambiar) {
  const linea = h('div', { class: 'sil-linea', id: 'sil-linea', 'aria-label': 'Tu frase', 'aria-live': 'polite' });
  const caja = h('div', { class: 'sil-fichas', id: 'sil-fichas' });
  const pista = db().ajustes.sabeArrastrar ? null : h('p', { class: 'sil-arrastra', id: 'sil-arrastra' }, 'Arrastra para cambiar el orden');
  const huecos = new Map(); // ficha → el sitio que dejó en el banco
  let gesto = null; // el dedo que está sobre una ficha de tu frase
  let soltada = null; // la que se acaba de arrastrar: su «clic» no cuenta como toque
  let quietas = false; // después de «Comprobar» no se mueve nada

  const todas = () => [...linea.querySelectorAll('.sil-ficha'), ...caja.querySelectorAll('.sil-ficha')];

  /** Cambia el DOM y desliza cada ficha desde donde se veía hasta donde queda. */
  function deslizar(cambio, ms = 220, curva = RESORTE, salvo = null) {
    const fichas = todas().filter((b) => b !== salvo);
    const antes = new Map(fichas.map((b) => [b, centro(b.getBoundingClientRect())]));
    cambio();
    if (quieto()) return;
    for (const b of fichas) {
      if (!b.animate) continue;
      for (const a of b.getAnimations()) if (a.id === 'deslizar') a.cancel();
      const [x, y] = centro(b.getBoundingClientRect());
      const dx = antes.get(b)[0] - x;
      const dy = antes.get(b)[1] - y;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
      b.classList.add('moviendo');
      const a = b.animate([{ translate: `${dx}px ${dy}px` }, { translate: '0px 0px' }], { duration: ms, easing: curva, id: 'deslizar' });
      a.onfinish = () => b.classList.remove('moviendo');
    }
  }

  /** Deja la ficha b en la posición k moviendo a las demás: la que está en el dedo (o con el foco) no sale del cuadro. */
  function colocar(b, otras, k) {
    for (const f of otras.slice(0, k)) linea.insertBefore(f, b);
    for (const f of otras.slice(k)) linea.append(f);
  }

  // ---------- Toque ----------
  function tocar(b, teclado) {
    if (quietas || (gesto && gesto.arrastra)) return;
    const sitio = huecos.get(b);
    deslizar(() => {
      if (b.parentNode === linea) return sitio.replaceWith(b);
      sitio.style.width = `${b.offsetWidth}px`;
      b.replaceWith(sitio);
      linea.append(b);
    });
    if (teclado) b.focus({ preventScroll: true });
    alCambiar();
  }

  // ---------- Arrastre ----------
  function levantar() {
    const { b } = gesto;
    for (const a of b.getAnimations()) a.cancel();
    const [x, y] = centro(b.getBoundingClientRect());
    gesto.arrastra = true;
    gesto.ox = gesto.x0 - x; // por dónde la agarraste, respecto a su centro
    gesto.oy = gesto.y0 - y;
    gesto.anchos = new Map([...linea.children].map((f) => [f, parseFloat(getComputedStyle(f).width)])); // sin la ampliación
    b.classList.add('arrastrando');
    vibrar();
    if (!db().ajustes.sabeArrastrar) {
      db().ajustes.sabeArrastrar = true;
      guardar();
    }
    if (pista) pista.classList.add('ida');
  }

  /** Dónde cae la ficha si su centro está en (cx, cy): prueba cada posición con el mismo salto de línea que el cuadro. */
  function reordenar(cx, cy) {
    const { b, anchos } = gesto;
    const actual = [...linea.children];
    const otras = actual.filter((f) => f !== b);
    const ahora = actual.indexOf(b);
    const cuadro = linea.getBoundingClientRect();
    const e = getComputedStyle(linea);
    const izq = cuadro.left + parseFloat(e.paddingLeft);
    const arriba = cuadro.top + parseFloat(e.paddingTop);
    const ancho = cuadro.width - parseFloat(e.paddingLeft) - parseFloat(e.paddingRight);
    const entre = parseFloat(e.columnGap);
    const entreFilas = parseFloat(e.rowGap);
    const alto = b.offsetHeight;
    const lejos = (k) => {
      let x = 0;
      let fila = 0;
      for (const f of [...otras.slice(0, k), b]) {
        const w = anchos.get(f);
        if (x > 0 && x + entre + w > ancho + 0.5) (fila++, (x = 0));
        x = x > 0 ? x + entre + w : w;
      }
      return Math.hypot(cx - (izq + x - anchos.get(b) / 2), 2 * (cy - (arriba + fila * (alto + entreFilas) + alto / 2)));
    };
    let mejor = ahora;
    let d = lejos(ahora);
    for (let k = 0; k <= otras.length; k++) {
      const dk = lejos(k);
      if (dk < d - 4) (mejor = k), (d = dk); // los 4 px de margen evitan que baile entre dos sitios
    }
    if (mejor === ahora) return;
    deslizar(() => colocar(b, otras, mejor), 180, SUAVE, b);
    vibrar();
  }

  function llevar(px, py) {
    const { b, ox, oy } = gesto;
    const cuadro = linea.getBoundingClientRect();
    const cx = px - ox;
    const cy = py - oy;
    const fuera = py > cuadro.bottom + FUERA;
    b.classList.toggle('fuera', fuera);
    if (!fuera) reordenar(cx, cy);
    const x = cuadro.left + linea.clientLeft + b.offsetLeft + b.offsetWidth / 2;
    const y = cuadro.top + linea.clientTop + b.offsetTop + b.offsetHeight / 2;
    b.style.translate = `${cx - x}px ${cy - y}px`;
  }

  /** Acaba el gesto. Si se canceló, la ficha se queda en el último sitio válido. */
  function soltar(py, cancelado) {
    const g = gesto;
    gesto = null;
    if (!g || !g.arrastra) return;
    const { b } = g;
    soltada = b;
    const alBanco = !cancelado && py > linea.getBoundingClientRect().bottom + FUERA;
    deslizar(
      () => {
        b.classList.remove('arrastrando', 'fuera');
        b.style.translate = '';
        if (alBanco) huecos.get(b).replaceWith(b);
      },
      alBanco ? 220 : 180,
      alBanco ? RESORTE : SUAVE
    );
    alCambiar();
  }

  linea.addEventListener('pointerdown', (ev) => {
    const b = ev.target.closest('.sil-ficha');
    if (gesto && ev.isPrimary) soltar(0, true); // un primer dedo nuevo: el gesto anterior quedó colgado
    if (!b || quietas || gesto || !ev.isPrimary || ev.button !== 0) return; // un segundo dedo se ignora
    gesto = { b, id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, arrastra: false };
    try {
      b.setPointerCapture(ev.pointerId);
    } catch {}
  });
  linea.addEventListener('pointermove', (ev) => {
    if (!gesto || ev.pointerId !== gesto.id) return;
    if (!gesto.arrastra) {
      if (Math.hypot(ev.clientX - gesto.x0, ev.clientY - gesto.y0) < TOQUE) return;
      levantar();
    }
    llevar(ev.clientX, ev.clientY);
  });
  linea.addEventListener('pointerup', (ev) => gesto && ev.pointerId === gesto.id && soltar(ev.clientY, false));
  linea.addEventListener('pointercancel', (ev) => gesto && ev.pointerId === gesto.id && soltar(ev.clientY, true));

  // Sin esto, tras soltar un arrastre rápido el navegador se traga el siguiente toque (p. ej. en «Comprobar»):
  // toma la soltada por un impulso de desplazamiento y usa el toque para frenarlo.
  linea.addEventListener('touchmove', (ev) => gesto && ev.preventDefault(), { passive: false });

  // ---------- Teclado ----------
  linea.addEventListener('keydown', (ev) => {
    const paso = ev.key === 'ArrowLeft' ? -1 : ev.key === 'ArrowRight' ? 1 : 0;
    const b = ev.target.closest('.sil-ficha');
    if (!paso || !b) return;
    ev.preventDefault();
    if (quietas || gesto) return;
    const actual = [...linea.children];
    const otras = actual.filter((f) => f !== b);
    const k = actual.indexOf(b) + paso;
    if (k < 0 || k > otras.length) return;
    deslizar(() => colocar(b, otras, k), 180, SUAVE);
    alCambiar();
  });

  for (const t of textos) {
    const b = h('button', { type: 'button', class: 'sil-ficha', lang: 'en' }, t);
    huecos.set(b, h('span', { class: 'sil-hueco-ficha' }));
    b.addEventListener('pointerdown', () => soltada === b && (soltada = null));
    b.addEventListener('click', (ev) => {
      if (soltada === b && ev.detail) return void (soltada = null);
      tocar(b, !ev.detail); // detail 0: se activó con el teclado
    });
    caja.append(b);
  }

  return {
    linea,
    caja,
    pista,
    texto: () => [...linea.children].map((b) => b.textContent).join(' '),
    congelar() {
      if (gesto) soltar(0, true);
      quietas = true;
      for (const b of todas()) b.disabled = true;
      if (pista) pista.classList.add('ida');
    },
  };
}
