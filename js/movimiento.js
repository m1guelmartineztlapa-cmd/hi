// Movimiento y detalles de iPhone. Va aparte: si se quita de app.js (y movimiento.css del index), la app funciona igual.
// Todo respeta «Reducir movimiento» y anima solo transform/opacity (los mueve la tarjeta gráfica).
import { h } from './util.js';

export const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const RESORTE = 'cubic-bezier(0.22, 1.18, 0.36, 1)';
const SUAVE = 'cubic-bezier(0.22, 0.8, 0.24, 1)';

/**
 * Vibración corta. En iPhone no existe navigator.vibrate: tocar un interruptor nativo (Safari 17.4+) sí vibra, así que
 * se toca uno invisible. Solo funciona dentro de un toque; donde no se pueda, no pasa nada.
 */
export function vibrar() {
  try {
    if (navigator.vibrate) return void navigator.vibrate(8);
    if (!('switch' in HTMLInputElement.prototype)) return;
    const l = document.createElement('label');
    l.style.display = 'none';
    const i = document.createElement('input');
    i.type = 'checkbox';
    i.setAttribute('switch', '');
    l.append(i);
    document.head.append(l);
    l.click();
    l.remove();
  } catch {}
}

// ---------- Barra de arriba: aparece con el título al desplazarse (como en Ajustes o Salud) ----------
const barra = h('div', { class: 'barra-ios', 'aria-hidden': 'true' }, h('span', {}));
document.body.append(barra);
let titulo = null;
let pedido = 0;
function mirarBarra() {
  pedido = 0;
  const fuera = !!titulo && titulo.isConnected && window.scrollY > 4 && titulo.getBoundingClientRect().bottom < barra.offsetHeight + 2;
  barra.classList.toggle('visible', fuera);
}
window.addEventListener('scroll', () => (pedido = pedido || requestAnimationFrame(mirarBarra)), { passive: true });

// ---------- Pestañas: la pastilla se desliza de una a otra ----------
const pastilla = h('i', { class: 'pastilla', 'aria-hidden': 'true' });
export function moverPastilla(nav, id) {
  const a = nav.querySelector(`a[data-pestana="${id}"]`);
  if (!a) return;
  if (!pastilla.isConnected) nav.prepend(pastilla);
  const i = [...nav.querySelectorAll('a[data-pestana]')].indexOf(a);
  const antes = pastilla.dataset.i;
  pastilla.style.transform = `translateX(${i * 100}%)`;
  pastilla.dataset.i = String(i);
  if (antes === undefined || antes === String(i) || quieto()) return;
  const ico = a.querySelector('.pestana-icono');
  if (ico && ico.animate) ico.animate([{ transform: 'scale(0.82)' }, { transform: 'scale(1)' }], { duration: 380, easing: RESORTE });
}

// ---------- Al mostrar una pantalla ----------
const vistas = new Set(); // pestañas que ya hicieron su entrada (solo la primera vez, para no cansar)
let ultimoAnillo = 0;
export function alMostrar(vista, nombre, { misma = false } = {}) {
  titulo = vista.querySelector('h1');
  const conBarra = !document.getElementById('pestanas').hidden && !!titulo;
  if (!conBarra) titulo = null;
  barra.firstChild.textContent = titulo ? (nombre === 'inicio' ? 'hi' : titulo.textContent) : '';
  mirarBarra();
  if (quieto() || !vista.animate) return;
  // El anillo de la meta crece desde donde lo dejaste la última vez que lo viste.
  for (const c of vista.querySelectorAll('.anillo-lleno')) {
    const [lleno, total] = (c.getAttribute('stroke-dasharray') || '').split(' ').map(Number);
    if (!total || Math.abs(lleno - ultimoAnillo) < 0.5) continue;
    c.animate([{ strokeDasharray: `${ultimoAnillo} ${total}` }, { strokeDasharray: `${lleno} ${total}` }], { duration: 900, easing: SUAVE });
    c.dataset.lleno = String(lleno);
  }
  const lleno = vista.querySelector('[data-lleno]');
  if (lleno) ultimoAnillo = Number(lleno.dataset.lleno);
  if (misma || vistas.has(nombre)) return;
  vistas.add(nombre);
  vista.querySelectorAll('.semana-barra span').forEach((b, i) =>
    b.animate([{ transform: 'scaleY(0)' }, { transform: 'none' }], { duration: 520, delay: 60 + i * 35, easing: SUAVE, fill: 'backwards' })
  );
  // Las primeras tarjetas llegan en cascada corta.
  [...vista.children].slice(1, 7).forEach((t, i) =>
    t.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: i * 38, easing: SUAVE, fill: 'backwards' })
  );
}

/**
 * Carrusel que sigue al dedo. Al soltar: si pasó de un cuarto (o fue rápido), sale y entra el siguiente; si no, vuelve.
 * `pieza` es lo que se mueve; `alCambiar(paso)` pinta el nuevo y devuelve su pieza.
 */
export function carrusel(caja, pieza, alCambiar) {
  let g = null;
  caja.addEventListener('pointerdown', (e) => e.isPrimary && (g = { x: e.clientX, y: e.clientY, dx: 0, t: e.timeStamp, id: e.pointerId, va: false }), { passive: true });
  caja.addEventListener(
    'pointermove',
    (e) => {
      if (!g || e.pointerId !== g.id) return;
      g.dx = e.clientX - g.x;
      if (!g.va && Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(e.clientY - g.y)) g.va = true;
      if (!g.va || quieto()) return;
      pieza.style.transform = `translateX(${g.dx * 0.75}px)`;
      pieza.style.opacity = String(Math.max(0.25, 1 - Math.abs(g.dx) / 320));
    },
    { passive: true }
  );
  const volver = () => {
    const de = pieza.style.transform;
    pieza.style.transform = pieza.style.opacity = '';
    if (de && pieza.animate && !quieto()) pieza.animate([{ transform: de }, { transform: 'none' }], { duration: 420, easing: RESORTE });
  };
  caja.addEventListener('pointercancel', () => g && ((g = null), volver()), { passive: true });
  caja.addEventListener(
    'pointerup',
    (e) => {
      if (!g || e.pointerId !== g.id) return;
      const { dx, t, y } = g;
      g = null;
      const rapido = Math.abs(dx) > 30 && Math.abs(dx) / Math.max(1, e.timeStamp - t) > 0.45;
      if (Math.abs(dx) <= Math.abs(e.clientY - y) || (Math.abs(dx) < 50 && !rapido)) return volver();
      const paso = dx < 0 ? 1 : -1;
      vibrar();
      entrarDeLado(alCambiar(paso), paso);
    },
    { passive: true }
  );
}
export function entrarDeLado(nueva, paso) {
  if (nueva && nueva.animate && !quieto()) nueva.animate([{ transform: `translateX(${paso * 70}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: RESORTE });
}

// ---------- Pantalla encendida mientras practicas ----------
let candado = null;
let quiere = false;
async function pedirCandado() {
  if (!quiere || candado || !navigator.wakeLock || document.visibilityState !== 'visible') return;
  try {
    const c = await navigator.wakeLock.request('screen');
    if (!quiere) return void c.release();
    candado = c;
    c.addEventListener('release', () => candado === c && (candado = null));
  } catch {}
}
export function pantallaEncendida(si) {
  quiere = si;
  if (si) return void pedirCandado();
  if (candado) candado.release().catch(() => {});
  candado = null;
}
document.addEventListener('visibilitychange', pedirCandado);

// ---------- Sin internet ----------
const sinRed = h('div', { class: 'sin-red', role: 'status', hidden: true }, 'Sin internet: la tutora no puede contestar');
document.body.append(sinRed);
const mirarRed = () => (sinRed.hidden = navigator.onLine !== false);
window.addEventListener('online', mirarRed);
window.addEventListener('offline', mirarRed);
mirarRed();

/** Aviso con botón (p. ej. «Hay una versión nueva · Actualizar»). */
export function avisoAccion(texto, boton, fn) {
  document.querySelector('.aviso-accion')?.remove();
  const a = h('div', { class: 'aviso-accion', role: 'status' }, h('span', {}, texto), h('button', { type: 'button', class: 'btn-mini', onclick: () => (a.remove(), fn()) }, boton));
  document.body.append(a);
  setTimeout(() => a.remove(), 15000); // no se queda tapando la pantalla: al volver a abrir ya entra la versión nueva
}

// Lo que se elige con el dedo vibra un poco, como los controles del iPhone.
document.addEventListener('click', (e) => e.isTrusted && e.target.closest && e.target.closest('.pestanas a, .opcion, .opcion-hueco, .chip-cat, .meta-op, .chip-tutora, .punto') && vibrar(), { passive: true });
