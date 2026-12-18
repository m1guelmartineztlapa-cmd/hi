// Fase 3B: las hojas de abajo (meta diaria, lección…) se cierran deslizándolas hacia abajo, como en iOS.
// Vale para cualquier .hoja dentro de .hoja-fondo: se arrastra desde el asa o la parte de arriba (primeros 64 px).
// Al soltar: si bajó lo bastante (o rápido), se va hacia abajo y se cierra como si tocaras fuera; si no, vuelve.
const ZONA = 64; // px desde arriba de la hoja donde empieza el arrastre
const CIERRA = 0.3; // fracción de la altura de la hoja
const RAPIDO = 0.6; // px/ms hacia abajo al soltar

let arr = null;

document.addEventListener(
  'pointerdown',
  (e) => {
    const hoja = e.target.closest && e.target.closest('.hoja-fondo > .hoja');
    if (!hoja || !e.isPrimary || e.target.closest('button, a, input, select, textarea')) return;
    const caja = hoja.getBoundingClientRect();
    if (e.clientY - caja.top > ZONA) return;
    arr = { hoja, fondo: hoja.parentElement, y0: e.clientY, dy: 0, t: e.timeStamp, v: 0, alto: caja.height, id: e.pointerId };
    hoja.style.transition = 'none';
    hoja.style.animation = 'none';
  },
  { passive: true }
);

document.addEventListener(
  'pointermove',
  (e) => {
    if (!arr || e.pointerId !== arr.id) return;
    const dy = Math.max(0, e.clientY - arr.y0);
    const dt = Math.max(1, e.timeStamp - arr.t);
    arr.v = (dy - arr.dy) / dt;
    arr.dy = dy;
    arr.t = e.timeStamp;
    arr.hoja.style.transform = `translateY(${dy}px)`;
    arr.fondo.style.backgroundColor = `rgba(17, 20, 24, ${(0.35 * (1 - Math.min(1, dy / arr.alto))).toFixed(3)})`;
  },
  { passive: true }
);

function soltar(e) {
  if (!arr || e.pointerId !== arr.id) return;
  const { hoja, fondo, dy, v, alto } = arr;
  arr = null;
  if (dy < 4) return limpiar(hoja, fondo);
  hoja.style.transition = 'transform var(--t-empuje) var(--resorte)';
  fondo.style.transition = 'background-color var(--t-empuje)';
  if (dy > alto * CIERRA || (v > RAPIDO && dy > 40)) {
    hoja.style.transform = 'translateY(100%)';
    fondo.style.backgroundColor = 'rgba(17, 20, 24, 0)';
    // Se cierra igual que al tocar fuera (cada hoja tiene su propio «cerrar»).
    setTimeout(() => fondo.isConnected && fondo.dispatchEvent(new MouseEvent('click', { bubbles: true })), 180);
  } else {
    hoja.style.transform = '';
    fondo.style.backgroundColor = '';
    hoja.addEventListener('transitionend', () => limpiar(hoja, fondo), { once: true });
  }
}
function limpiar(hoja, fondo) {
  hoja.style.transition = hoja.style.transform = ''; // la animación de subida queda quitada: si no, volvería a empezar
  fondo.style.transition = fondo.style.backgroundColor = '';
}
document.addEventListener('pointerup', soltar, { passive: true });
document.addEventListener('pointercancel', soltar, { passive: true });
