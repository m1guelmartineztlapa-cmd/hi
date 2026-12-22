// Fase 2A: «¡Meta diaria lograda!» con confeti propio (canvas), los minutos de hoy, la racha que sube
// y «¡Nuevo récord!» si lo es. Sale encima de la pantalla en la que estés (sin cortar la charla).
import { h, hoyLocal } from './util.js';
import { db } from './store.js';
import { calcularRacha, calcularRecord } from './racha.js';
import { macizo } from './iconos.js';
import { crearAvatar } from './avatar.js';
import { fraseCelebra } from './anfitriona.js';

const sinMovimiento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const COLORES = ['#3d9dff', '#9b6bff', '#30d158', '#ff8a14', '#ffffff'];

export function mostrarCelebracion() {
  document.querySelector('.celebra-fondo')?.remove();
  const diario = db().diario || {};
  const hoy = hoyLocal();
  const reg = diario[hoy] || { segundos: 0, meta: 20 };
  const racha = calcularRacha(diario, hoy);
  const recordAntes = calcularRecord(diario, { sin: hoy });
  const nuevoRecord = racha >= 2 && racha > recordAntes; // (decidido por Claude) el primer día no es «récord»
  const min = Math.floor(reg.segundos / 60);
  const numero = h('span', { class: 'celebra-racha-num', id: 'celebra-racha' }, String(sinMovimiento() ? racha : Math.max(0, racha - 1)));
  const lienzo = h('canvas', { class: 'confeti-lienzo', 'aria-hidden': 'true' });
  const zuri = crearAvatar('escena', 'zuri');
  zuri.emocion('celebrando');
  setTimeout(() => zuri.gesto('celebrar'), 350);
  const cerrar = () => {
    zuri.destruir();
    fondo.remove();
    detener && detener();
  };
  const fondo = h(
    'div',
    { class: 'celebra-fondo', id: 'celebracion-meta', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'celebra-titulo' },
    lienzo,
    h(
      'div',
      { class: 'celebra-caja' },
      h('div', { class: 'celebra-zuri' }, zuri.el),
      h('h1', { id: 'celebra-titulo' }, '¡Meta diaria lograda!'),
      h('p', { class: 'celebra-dice' }, fraseCelebra(racha)),
      h('p', { class: 'celebra-min' }, `${min} min de práctica hoy (tu meta: ${reg.meta} min)`),
      h('div', { class: 'celebra-racha' }, macizo('racha'), numero, h('span', {}, racha === 1 ? 'día seguido' : 'días seguidos')),
      nuevoRecord && h('p', { class: 'celebra-record', id: 'celebra-record' }, '¡Nuevo récord!'),
      h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'celebra-seguir', onclick: cerrar }, 'Seguir')
    )
  );
  document.body.append(fondo);
  fondo.querySelector('#celebra-seguir').focus({ preventScroll: true });
  let detener = null;
  if (!sinMovimiento()) {
    setTimeout(() => {
      numero.textContent = String(racha);
      numero.classList.add('sube');
    }, 600);
    detener = confeti(lienzo);
  }
  return fondo;
}

/** Confeti propio en canvas: 120 papelitos que caen ~3 s. Devuelve una función para pararlo. */
function confeti(lienzo) {
  const ctx = lienzo.getContext && lienzo.getContext('2d');
  if (!ctx) return null;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = (lienzo.width = innerWidth * dpr);
  const H = (lienzo.height = innerHeight * dpr);
  const piezas = Array.from({ length: 120 }, () => ({
    x: Math.random() * W,
    y: -Math.random() * H * 0.5,
    vx: (Math.random() - 0.5) * 2 * dpr,
    vy: (2 + Math.random() * 3) * dpr,
    giro: Math.random() * Math.PI,
    vg: (Math.random() - 0.5) * 0.2,
    t: (6 + Math.random() * 6) * dpr,
    c: COLORES[Math.floor(Math.random() * COLORES.length)],
  }));
  const t0 = performance.now();
  let id = 0;
  const paso = (t) => {
    ctx.clearRect(0, 0, W, H);
    for (const p of piezas) {
      p.x += p.vx;
      p.y += p.vy;
      p.giro += p.vg;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.giro);
      ctx.fillStyle = p.c;
      ctx.fillRect(-p.t / 2, -p.t / 4, p.t, p.t / 2);
      ctx.restore();
    }
    if (t - t0 < 3200) id = requestAnimationFrame(paso);
    else ctx.clearRect(0, 0, W, H);
  };
  id = requestAnimationFrame(paso);
  return () => cancelAnimationFrame(id);
}
