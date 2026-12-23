// Zuri en calidad de cine. No se dibuja en 3D dentro del teléfono: son imágenes ya renderizadas en Blender con pelo, tela y luz de
// estudio (dev/personajes/zuri_cine.py), separadas en capas que aquí se mueven: fondo, brazo, cuerpo, cabeza y micrófono.
// La cara se arma con 8 bocas y varios párpados/miradas que se funden entre sí. Pesa menos que three.js y va fluido en cualquier teléfono.
// Hereda de Avatar3D la conducta común (estados, emociones, gestos, parpadeo y tiempos de la voz); cambia solo cómo se pinta.
import { Avatar3D } from './avatar3d.js';
import { CAPAS as C } from './zuri-capas.js';

const url = (a) => new URL(`../modelos/zuri/${a}.webp`, import.meta.url).href;
const NOMBRES = ['cuerpo', 'brazo', 'cabeza', 'cara', 'micro'];
const cargas = {};
const cargar = (n) => (cargas[n] = cargas[n] || new Promise((ok, mal) => {
  const i = new Image();
  i.onload = () => (i.decode ? i.decode().then(() => ok(i), () => ok(i)) : ok(i));
  i.onerror = () => (delete cargas[n], mal(new Error(n)));
  i.src = url(n);
}));
const lienzo = (w, h) => { const k = document.createElement('canvas'); k.width = Math.ceil(w); k.height = Math.ceil(h); return k; };

/** Recorte con los bordes difuminados: así una boca o un ojo encaja sobre la cabeza sin que se note la unión. */
function difuminar(x, w, h) {
  const f = Math.min(w, h) * 0.09;
  x.globalCompositeOperation = 'destination-in';
  for (const [x1, y1, l] of [[w, 0, w], [0, h, h]]) {
    const g = x.createLinearGradient(0, 0, x1, y1);
    g.addColorStop(0, 'transparent'); g.addColorStop(f / l, '#000'); g.addColorStop(1 - f / l, '#000'); g.addColorStop(1, 'transparent');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  }
  x.globalCompositeOperation = 'source-over';
}

let piezasP = null; // se preparan una sola vez y las comparten todos los avatares
function preparar() {
  return (piezasP = piezasP || Promise.all(NOMBRES.map(cargar)).then(([cuerpo, brazo, cabeza, cara, micro]) => {
    const hueca = lienzo(C.ancho, C.alto), hx = hueca.getContext('2d'), zonas = {};
    hx.drawImage(cabeza, 0, 0);
    for (const z of ['boca', 'ojoI', 'ojoD']) {
      const [x0, y0, x1, y1] = C.cajas[z], w = x1 - x0, h = y1 - y0;
      zonas[z] = { x: x0, y: y0, formas: {} };
      for (const n in C.atlas[z]) {
        const k = lienzo(w, h), x = k.getContext('2d');
        x.drawImage(cara, ...C.atlas[z][n], w, h, 0, 0, w, h);
        difuminar(x, w, h);
        zonas[z].formas[n] = k;
      }
      const m = lienzo(w, h), mx = m.getContext('2d');
      mx.fillRect(0, 0, w, h); difuminar(mx, w, h);
      hx.globalCompositeOperation = 'destination-out'; hx.drawImage(m, x0, y0); hx.globalCompositeOperation = 'source-over';
    }
    return { cuerpo, brazo, hueca, micro, zonas };
  }).catch((e) => { piezasP = null; throw e; }));
}

/** Pesos → los que mandan, mandan más (evita bocas «fantasma» a medio fundir). Suman 1. */
function decidir(p) {
  let s = 0; const r = {};
  for (const k in p) if (p[k] > 0.02) s += r[k] = p[k] ** 2.6;
  for (const k in r) r[k] /= s;
  return r;
}

export class AvatarCapas extends Avatar3D {
  constructor(tamano, personaje) {
    super(tamano, personaje);
    // Quieta (reducir movimiento, teléfono lento, sin red para las capas) también se ve entera en su cabina, no el busto recortado.
    if (tamano === 'escena') this.fija.src = url('escena');
  }

  motivo(tamano) {
    if (window.__zuri3d === 'forzar') return null;
    if (window.__zuri3d === 'fija') return 'pruebas';
    if (tamano === 'chico') return 'chico';
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return 'reducir-movimiento';
    try {
      return sessionStorage.getItem('hi.zuri.lento') ? 'lento-antes' : null;
    } catch {
      return null;
    }
  }

  async _iniciar3D() {
    if (this.tamano === 'escena') {
      this.fondo = Object.assign(new Image(), { className: 'av-fondo', alt: '', src: url('fondo') });
      this.el.prepend(this.fondo);
    }
    try {
      this.z = await preparar();
    } catch {
      return this._vivo && this._aFija('no-carga');
    }
    if (!this._vivo) return;
    const escena = this.tamano === 'escena';
    // qué parte del dibujo se ve: la escena entera, o el busto en un cuadrado
    this.vista = escena ? { x: 0, y: 0, w: C.ancho, h: C.alto } : { x: C.ancho * 0.19, y: C.ancho * 0.016, w: C.ancho * 0.66, h: C.ancho * 0.66 };
    const ancho = escena ? C.ancho : 480;
    this.canvas = lienzo(ancho, (ancho * this.vista.h) / this.vista.w);
    this.canvas.className = 'av-3d zuri-3d';
    this.cabeza = lienzo(C.ancho, C.alto);
    this.renderer = { dispose() {}, forceContextLoss() {} };
    let antes = performance.now();
    this._reloj = { getDelta: () => { const a = performance.now(), d = (a - antes) / 1000; antes = a; return d; } };
    this.v = { boca: {}, parp: [0.11, 0.11], mira: [0, 0], giro: 0, x: 0, y: 0, brazo: 0 };
    this._parpadeo = { prox: 2 + Math.random() * 2.5, hasta: 0 };
    this._inc = { prox: 4 + Math.random() * 4, hasta: 0, lado: 1 };
    this._ojeada = { prox: 6 + Math.random() * 6, hasta: 0, cual: 'l' };
    this.el.append(this.canvas);
    this._t = 0;
    this._fps = { cuadros: 0, desde: performance.now(), lentos: 0, calentando: 2 };
    this._vigilar();
    this._dibujar(0);
    this.el.dataset.modo = '3d';
    this._reanudar();
  }

  _dibujar(dt) {
    const t = (this._t += dt), v = this.v, estado = this.el.dataset.estado, cara = this.p.cara[this._emocion], g = this._gesto;
    const gt = g ? Math.min(1, (t - g.t0) / g.dur) : 0, env = g ? Math.sin(gt * Math.PI) : 0;
    const va = (a, b, k) => (dt ? a + (b - a) * (1 - Math.exp(-dt * k)) : b);

    // ---------- cara ----------
    let boca = { ...cara.boca }, parp = cara.parp.slice(), mira = [0, 0]; // mira: [arriba, al lado]
    if (estado === 'hablando') boca = this._bocaHablando(t);
    if (estado === 'pensando') (boca = { duda: 0.8 }), (parp = [0.11, 0.11]), (mira = [1, 0]);
    if (estado === 'escuchando') parp = [0.04, 0.04];
    if (g && g.mov === 'ceja') (parp = [0.02, 0.38]), estado !== 'hablando' && (boca = { media: 1 });
    if (g && g.mov === 'arriba') mira = [1, 0];
    if (g && g.mov === 'atento') parp = [0, 0];
    if (this._emocion === 'duda' && !mira[0]) mira = [0, 1];
    const oj = this._ojeada; // de vez en cuando mira a otro lado, como quien espera sin prisa
    if (estado === 'reposo' && !g && t > oj.prox) (oj.hasta = t + 1.1), (oj.cual = Math.random() < 0.6 ? 1 : 0), (oj.prox = t + 6 + Math.random() * 7);
    if (t < oj.hasta) mira = oj.cual ? [0, 1] : [1, 0];
    const pb = this._parpadeo;
    if (t > pb.prox) (pb.hasta = t + 0.13), (pb.prox = t + 2.6 + Math.random() * 3);
    const cierra = t < pb.hasta;
    for (const i of [0, 1]) (v.parp[i] = va(v.parp[i], cierra ? 1 : parp[i], cierra ? 55 : 20)), (v.mira[i] = va(v.mira[i], mira[i], 26));

    const metas = { media: 0, poco: 0, abierta: 0, o: 0, e: 0, sonrisa: 0, risa: 0, duda: 0 };
    const ab = boca.abierta || 0;
    metas.poco = Math.max(0, 1 - Math.abs(ab - 0.42) / 0.36); metas.abierta = Math.max(0, (ab - 0.42) / 0.4);
    for (const k of ['o', 'e', 'sonrisa', 'risa', 'duda']) metas[k] = boca[k] || 0;
    metas.media = Math.max(0, 1 - Object.values(metas).reduce((a, b) => a + b, 0));
    for (const k in metas) v.boca[k] = va(v.boca[k] || 0, metas[k], estado === 'hablando' ? 34 : 15);

    const cx = this.cabeza.getContext('2d'), Z = this.z.zonas;
    cx.globalAlpha = 1; cx.globalCompositeOperation = 'copy'; cx.drawImage(this.z.hueca, 0, 0);
    cx.globalCompositeOperation = 'lighter';
    const poner = (z, pesos) => { const w = decidir(pesos); for (const k in w) if (Z[z].formas[k]) (cx.globalAlpha = w[k]), cx.drawImage(Z[z].formas[k], Z[z].x, Z[z].y); };
    poner('boca', v.boca);
    ['ojoI', 'ojoD'].forEach((z, i) => {
      const p = v.parp[i] * 100, pesos = {}, m = { a: v.mira[0], l: v.mira[1] };
      m.c = Math.max(0, 1 - m.a - m.l);
      for (const d in m) {
        if (m[d] < 0.02) continue;
        const niveles = d === 'c' ? [0, 11, 30, 45, 60, 100] : [0, 11, 30, 45];
        let j = niveles.findIndex((n) => n >= p); if (j < 0) j = niveles.length - 1;
        const b = niveles[j], a = niveles[Math.max(0, j - 1)], u = b === a ? 1 : (p - a) / (b - a);
        pesos[d + b] = (pesos[d + b] || 0) + m[d] * u; if (u < 1) pesos[d + a] = (pesos[d + a] || 0) + m[d] * (1 - u);
      }
      poner(z, pesos);
    });

    // ---------- movimiento ----------
    let giro = Math.sin(t * 0.7) * 0.014, x = Math.sin(t * 0.52) * 3, y = Math.sin(t * 1.75) * 1.6, brazo = Math.sin(t * 0.9) * 0.02;
    const inc = this._inc;
    if (estado === 'reposo' && !g && t > inc.prox) (inc.hasta = t + 1.8), (inc.lado = Math.random() < 0.5 ? -1 : 1), (inc.prox = t + 5 + Math.random() * 5);
    if (t < inc.hasta) giro += inc.lado * 0.055 * Math.sin(((inc.hasta - t) / 1.8) * Math.PI);
    if (estado === 'hablando') { const n = 0.5 + this._nivelVoz; (giro += Math.sin(t * 2.3) * 0.022 * n), (y += Math.sin(t * 5.2) * 2.6 * n), (brazo += (Math.sin(t * 2.9) * 0.10 + Math.sin(t * 4.7) * 0.05) * n); }
    if (estado === 'pensando') (giro += 0.05), (y -= 4);
    if (estado === 'escuchando') (giro -= 0.03), (y += 3 + (this._nivelMic || 0) * 7);
    if (this._emocion === 'duda') giro += 0.05;
    if (g) {
      if (g.mov === 'si') y += Math.sin(gt * Math.PI * 4) * 11 * env;
      if (g.mov === 'ladeo') giro += 0.075 * env;
      if (g.mov === 'arriba') y -= 9 * env;
      if (g.mov === 'rebote') y -= Math.abs(Math.sin(gt * Math.PI * 5)) * 12 * env;
      if (g.mov === 'salto') y -= Math.abs(Math.sin(gt * Math.PI * 3)) * 26 * env;
      if (g.mov === 'atras') (y -= 8 * env), (giro -= 0.05 * env);
      if (g.mov === 'ceja') giro -= 0.06 * env;
      if (g.mov === 'atento') giro += 0.05 * env;
      if (['saludar', 'celebrar', 'despedirse'].includes(g.nombre)) brazo += (0.16 + Math.sin(t * 12) * 0.2) * Math.min(1, env * 2);
      if (g.nombre === 'pulgar') brazo += 0.22 * env;
    }
    v.giro = va(v.giro, giro, 14); v.x = va(v.x, x, 14); v.y = va(v.y, y, 16); v.brazo = va(v.brazo, brazo, 18);
    const e = C.ancho / 800, q = this.canvas.getContext('2d'), k = this.canvas.width / this.vista.w, salta = g && g.mov === 'salto' ? v.y * 0.5 : 0;
    const respira = 1 + Math.sin(t * 1.75) * 0.0045;
    const capa = (im, [px, py], a, dx, dy, sy = 1) => { q.setTransform(k, 0, 0, k, -this.vista.x * k, -this.vista.y * k); q.translate(px + dx * e, py + dy * e); q.rotate(a); q.scale(1, sy); q.drawImage(im, -px, -py); };
    q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const base = [C.ancho / 2, C.alto];
    capa(this.z.brazo, C.codo, v.brazo, v.x * 0.3, salta + v.y * 0.12);
    capa(this.z.cuerpo, base, v.giro * 0.10, v.x * 0.3, salta, respira);
    capa(this.cabeza, C.cuello, v.giro, v.x, v.y + salta * 0.4);
    if (this.tamano === 'escena') {
      capa(this.z.micro, base, 0, -v.x * 0.5, 0);
      this.fondo.style.transform = `scale(1.04) translateX(${(-v.x * 0.35).toFixed(2)}px)`;
    }
  }
}
