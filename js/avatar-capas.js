// Zuri en calidad de cine. No se dibuja en 3D dentro del teléfono: son imágenes ya renderizadas en Blender con pelo, tela y luz de
// estudio (dev/personajes), separadas en capas que aquí se mueven: fondo, cuerpo, antebrazo, orejas y cabeza.
// La cara se arma con 10 bocas y varias posiciones de ojos que se funden entre sí; el antebrazo, con 5 posturas que se giran.
// Hereda de Avatar3D la conducta común (estados, emociones, gestos, parpadeo y tiempos de la voz); cambia solo cómo se pinta.
import { Avatar3D } from './avatar3d.js';
import { CAPAS as C } from './zuri-capas.js';

const url = (a) => new URL(`../modelos/zuri/${a}.webp`, import.meta.url).href;
const NOMBRES = ['cuerpo', 'cabeza', 'cara', 'piezas'];
const cargas = {};
const cargar = (n) => (cargas[n] = cargas[n] || new Promise((ok, mal) => {
  const i = new Image();
  i.onload = () => (i.decode ? i.decode().then(() => ok(i), () => ok(i)) : ok(i));
  i.onerror = () => (delete cargas[n], mal(new Error(n)));
  i.src = url(n);
}));
const lienzo = (w, h) => { const k = document.createElement('canvas'); k.width = Math.ceil(w); k.height = Math.ceil(h); return k; };
const s01 = (v) => ((v = Math.max(0, Math.min(1, v))), v * v * (3 - 2 * v));
const BORDE = 12; // ancho del difuminado de cada recorte de la cara

/** Recorte con los bordes difuminados: así una boca o un ojo encaja sobre la cabeza sin que se note la unión. */
function difuminar(x, w, h) {
  x.globalCompositeOperation = 'destination-in';
  for (const [x1, y1, l] of [[w, 0, w], [0, h, h]]) {
    const g = x.createLinearGradient(0, 0, x1, y1);
    g.addColorStop(0, 'transparent'); g.addColorStop(BORDE / l, '#000'); g.addColorStop(1 - BORDE / l, '#000'); g.addColorStop(1, 'transparent');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
  }
  x.globalCompositeOperation = 'source-over';
}

let piezasP = null; // se preparan una sola vez y las comparten todos los avatares
function preparar() {
  return (piezasP = piezasP || Promise.all(NOMBRES.map(cargar)).then(([cuerpo, cabeza, cara, piezas]) => {
    const { x: ox, y: oy } = C.pieza.cabeza;
    const hueca = lienzo(cabeza.width, cabeza.height), hx = hueca.getContext('2d'), zonas = {};
    hx.drawImage(cabeza, 0, 0);
    for (const z of ['boca', 'ojoI', 'ojoD']) {
      const [x0, y0, x1, y1] = C.cajas[z], w = x1 - x0, h = y1 - y0;
      zonas[z] = { x: x0 - ox, y: y0 - oy, w, h, formas: {} };
      for (const n in C.atlas[z]) {
        const k = lienzo(w, h), x = k.getContext('2d');
        x.drawImage(cara, ...C.atlas[z][n], w, h, 0, 0, w, h);
        difuminar(x, w, h);
        zonas[z].formas[n] = k;
      }
      const m = lienzo(w, h), mx = m.getContext('2d');
      mx.fillRect(0, 0, w, h); difuminar(mx, w, h);
      hx.globalCompositeOperation = 'destination-out'; hx.drawImage(m, x0 - ox, y0 - oy); hx.globalCompositeOperation = 'source-over';
    }
    return { cuerpo, hueca, piezas, zonas };
  }).catch((e) => { piezasP = null; throw e; }));
}

// Ángulo del antebrazo en cada postura, sin saltos de vuelta entera (de colgando a levantado pasa por fuera del cuerpo).
const BRAZOS = C.brazos.map((b) => ({ ...b }));
for (let i = 1; i < BRAZOS.length; i++) { while (BRAZOS[i].a < BRAZOS[i - 1].a) BRAZOS[i].a += Math.PI * 2; while (BRAZOS[i].a - BRAZOS[i - 1].a > Math.PI) BRAZOS[i].a -= Math.PI * 2; }

/** Pesos → los que mandan, mandan más (evita bocas «fantasma» a medio fundir). Suman 1. */
function decidir(p) {
  let s = 0; const r = {};
  for (const k in p) if (p[k] > 0.02) s += r[k] = p[k] ** 2.6;
  for (const k in r) r[k] /= s;
  return r;
}
const ESPECIALES = ['guino', 'ceja', 'feliz', 'rie'];
const LEVANTA = { saludar: 1, despedirse: 1, celebrar: 1, pulgar: 0.5 }; // hasta dónde sube el brazo en cada gesto

export class AvatarCapas extends Avatar3D {
  constructor(tamano, personaje) {
    super(tamano, personaje);
    // Quieta (reducir movimiento, teléfono lento, sin red para las capas) también se ve entera en la cafetería, no el busto recortado.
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

  /** Guiña al saludar, y a veces al celebrar o al despedirse. */
  gesto(nombre) {
    super.gesto(nombre);
    if (this._gesto) this._gesto.guino = nombre === 'saludar' || (nombre === 'celebrar' && Math.random() < 0.4) || (nombre === 'despedirse' && Math.random() < 0.5);
  }

  /** Con la voz del teléfono no llegan ni las palabras ni el volumen: cinco sílabas por segundo, de formas y fuerza variadas. */
  _bocaHablando(t) {
    const fr = this._frase;
    if (this._sincronizada || (fr && fr.audio && !fr.audio.paused)) return super._bocaHablando(t);
    const n = Math.floor(t * 5.2), azar = Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1, a = Math.sin(Math.PI * (t * 5.2 - n)) * (0.6 + 0.4 * ((azar * 7) % 1));
    return azar < 0.1 ? {} : azar < 0.3 ? { o: a } : azar < 0.5 ? { e: a, abierta: a * 0.25 } : { abierta: 0.15 + 0.85 * a };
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
    const escena = this.tamano === 'escena', B = C.busto;
    // qué parte del dibujo se ve: la escena entera, o el busto en un cuadrado
    this.vista = escena ? { x: 0, y: 0, w: C.ancho, h: C.alto } : { x: B.x, y: B.y, w: B.l, h: B.l };
    // no se pintan más puntos de los que la pantalla puede enseñar
    const ancho = escena ? Math.min(C.ancho, Math.round(Math.min(innerWidth, 560) * Math.min(devicePixelRatio || 1, 3))) : 480;
    this.canvas = lienzo(ancho, (ancho * this.vista.h) / this.vista.w);
    this.canvas.className = 'av-3d zuri-3d';
    this.cabeza = lienzo(this.z.hueca.width, this.z.hueca.height);
    this.renderer = { dispose() {}, forceContextLoss() {} };
    let antes = performance.now();
    this._reloj = { getDelta: () => { const a = performance.now(), d = (a - antes) / 1000; antes = a; return d; } };
    this.v = { boca: {}, parp: [0.05, 0.13], mira: [0, 0], esp: [{}, {}], oreja: [0, 0], giro: 0, x: 0, y: 0, brazo: 0, onda: 0 };
    this._parpadeo = { prox: 2 + Math.random() * 2.5, hasta: 0 };
    this._inc = { prox: 4 + Math.random() * 4, hasta: 0, lado: 1 };
    this._ojeada = { prox: 6 + Math.random() * 6, hasta: 0, cual: 0 };
    this._tic = { prox: 3 + Math.random() * 4, hasta: 0, oreja: 0 };
    this._chispa = { prox: 3 + Math.random() * 4, hasta: 0 }; // mientras habla o espera, a ratos levanta una ceja
    this.el.append(this.canvas);
    this._t = 0;
    this._fps = { cuadros: 0, trabajo: 0, desde: performance.now(), lentos: 0, calentando: 2 };
    this._vigilar();
    this._dibujar(0);
    this.el.dataset.modo = '3d';
    this._reanudar();
  }

  _dibujar(dt) {
    const t = (this._t += dt), v = this.v, estado = this.el.dataset.estado, cara = this.p.cara[this._emocion], g = this._gesto;
    const gt = g ? Math.min(1, (t - g.t0) / g.dur) : 0, env = g ? Math.sin(gt * Math.PI) : 0;
    const va = (a, b, k) => (dt ? a + (b - a) * (1 - Math.exp(-dt * k)) : b);
    const habla = estado === 'hablando', quieta = estado === 'reposo' && !g;

    // ---------- cara ----------
    let boca = { ...cara.boca }, parp = cara.parp.slice(), esp = cara.ojos || '', oreja = cara.oreja.slice(), mira = [0, 0]; // mira: [arriba, al lado]
    if (habla) (boca = this._bocaHablando(t)), esp === 'feliz' && (esp = '');
    if (estado === 'pensando') (boca = { duda: 0.8 }), (esp = ''), (parp = [0.11, 0.11]), (mira = [1, 0]), (oreja = [0.02, 0.16]);
    if (estado === 'escuchando') { // te mira, y las orejas siguen tu voz
      const n = Math.min(1, (this._nivelMic || 0) * 1.6);
      (parp = [0.02, 0.05]), (esp = ''), (oreja = [-0.1 - 0.07 * n * Math.sin(t * 9), -0.1 - 0.07 * n * Math.sin(t * 7.4 + 1)]);
    }
    if (g && g.mov === 'ceja') (esp = 'ceja'), !habla && (boca = { picara: 1 });
    if (g && g.mov === 'arriba') (mira = [1, 0]), (esp = '');
    if (g && g.mov === 'atento') (parp = [0, 0]), (oreja = [-0.14, -0.14]);
    if (g && g.guino && gt > 0.42 && gt < 0.86) (esp = 'guino'), !habla && (boca = { guino: 1 });
    // a ratos, por su cuenta: mira a otro lado, levanta una ceja o mueve una oreja
    const oj = this._ojeada, ch = this._chispa, tic = this._tic;
    if (quieta && this._emocion !== 'duda' && t > oj.prox) (oj.hasta = t + 1.1), (oj.cual = Math.random() < 0.6 ? 1 : 0), (oj.prox = t + 6 + Math.random() * 7);
    if (quieta && t < oj.hasta) (mira = oj.cual ? [0, 1] : [1, 0]), (esp = '');
    if (this._emocion === 'seria') (ch.prox = Math.max(ch.prox, t + 3)), (ch.hasta = 0); // ni cejas ni boca pícara
    if ((habla || quieta) && t > ch.prox) (ch.hasta = t + (habla ? 0.8 : 1.6)), (ch.prox = t + (habla ? 3 : 8) + Math.random() * 5);
    if ((habla || (quieta && this._emocion === 'neutral')) && t < ch.hasta && t > oj.hasta) (esp = esp || 'ceja'), !habla && (boca = { picara: 1 });
    if (t > tic.prox) (tic.hasta = t + 0.34), (tic.oreja = Math.random() < 0.5 ? 0 : 1), (tic.prox = t + 3.5 + Math.random() * 5);
    if (t < tic.hasta) oreja[tic.oreja] += 0.16 * Math.sin(((tic.hasta - t) / 0.34) * Math.PI);
    const pb = this._parpadeo;
    if (t > pb.prox) (pb.hasta = t + 0.13), (pb.prox = t + 2.6 + Math.random() * 3);
    const cierra = t < pb.hasta && esp !== 'guino' && esp !== 'feliz';
    this.el.dataset.guino = esp === 'guino' ? 'si' : 'no'; // las pruebas lo leen
    for (const i of [0, 1]) {
      const cerrado = cierra || esp === 'feliz' || (esp === 'guino' && i === 0);
      v.parp[i] = va(v.parp[i], cerrado ? 1 : parp[i], cierra ? 55 : 24); v.mira[i] = va(v.mira[i], mira[i], 26); v.oreja[i] = va(v.oreja[i], oreja[i], 16);
      // un ojo que se cierra pasa antes por los párpados a medias: por eso la cara nueva entra según lo cerrado que va
      for (const k of ESPECIALES) v.esp[i][k] = va(v.esp[i][k] || 0, cierra ? 0 : esp === k ? (cerrado ? s01((v.parp[i] - 0.5) / 0.4) : 1) : 0, cierra ? 60 : 20);
    }

    const metas = { media: 0, poco: 0, abierta: 0, o: 0, e: 0, sonrisa: 0, risa: 0, duda: 0, picara: 0, guino: 0 };
    const ab = boca.abierta || 0;
    metas.poco = Math.max(0, 1 - Math.abs(ab - 0.42) / 0.36); metas.abierta = Math.max(0, (ab - 0.42) / 0.4);
    for (const k of ['o', 'e', 'sonrisa', 'risa', 'duda', 'picara', 'guino']) metas[k] = boca[k] || 0;
    metas.media = Math.max(0, 1 - Object.values(metas).reduce((a, b) => a + b, 0));
    for (const k in metas) v.boca[k] = va(v.boca[k] || 0, metas[k], habla ? 34 : 15);

    const pesos = { boca: decidir(v.boca) };
    ['ojoI', 'ojoD'].forEach((z, i) => {
      const p = v.parp[i] * 100, w = {}, m = { a: v.mira[0], l: v.mira[1] };
      let resto = 1;
      for (const k of ESPECIALES) if (v.esp[i][k] > 0.02) (w[k] = v.esp[i][k]), (resto -= v.esp[i][k]);
      resto = Math.max(0, resto);
      m.c = Math.max(0, 1 - m.a - m.l);
      for (const d in m) {
        if (m[d] < 0.02) continue;
        const niveles = d === 'c' ? [0, 11, 30, 45, 60, 100] : [0, 11, 30, 45];
        let j = niveles.findIndex((n) => n >= p); if (j < 0) j = niveles.length - 1;
        const b = niveles[j], a = niveles[Math.max(0, j - 1)], u = b === a ? 1 : (p - a) / (b - a);
        w[d + b] = (w[d + b] || 0) + m[d] * u * resto; if (u < 1) w[d + a] = (w[d + a] || 0) + m[d] * (1 - u) * resto;
      }
      pesos[z] = decidir(w);
    });
    // de la cabeza solo se vuelve a pintar la zona que cambia (boca, un ojo u otro): el resto se queda como estaba
    const cx = this.cabeza.getContext('2d'), Z = this.z.zonas;
    if (!this._firma) (this._firma = {}), cx.drawImage(this.z.hueca, 0, 0);
    for (const z in pesos) {
      let firma = '';
      for (const k in pesos[z]) firma += `${k}${(pesos[z][k] * 64) | 0},`;
      if (firma === this._firma[z]) continue;
      this._firma[z] = firma;
      const { x, y, w, h, formas } = Z[z];
      cx.globalAlpha = 1; cx.clearRect(x, y, w, h); cx.drawImage(this.z.hueca, x, y, w, h, x, y, w, h); cx.globalCompositeOperation = 'lighter';
      for (const k in pesos[z]) if (formas[k]) (cx.globalAlpha = pesos[z][k]), cx.drawImage(formas[k], x, y);
      cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
    }

    // ---------- movimiento ----------
    let giro = Math.sin(t * 0.7) * 0.013, x = Math.sin(t * 0.52) * 4, y = Math.sin(t * 1.75) * 2.2, brazo = 0, onda = Math.sin(t * 0.9) * 0.02;
    const inc = this._inc;
    if (quieta && t > inc.prox) (inc.hasta = t + 1.8), (inc.lado = Math.random() < 0.5 ? -1 : 1), (inc.prox = t + 5 + Math.random() * 5);
    if (t < inc.hasta) giro += inc.lado * 0.05 * Math.sin(((inc.hasta - t) / 1.8) * Math.PI);
    if (habla) { const n = 0.5 + this._nivelVoz; (giro += (Math.sin(t * 2.3) * 0.022 + Math.sin(t * 3.7) * 0.01) * n), (y += Math.sin(t * 5.2) * 3.6 * n), (onda += (Math.sin(t * 2.9) * 0.05 + Math.sin(t * 4.7) * 0.03) * n); }
    if (estado === 'pensando') (giro += 0.045), (y -= 6);
    if (estado === 'escuchando') (giro -= 0.03), (y += 5 + (this._nivelMic || 0) * 8);
    if (this._emocion === 'duda') giro += 0.045;
    if (g) {
      if (g.mov === 'si') y += Math.sin(gt * Math.PI * 4) * 14 * env;
      if (g.mov === 'ladeo') giro += 0.065 * env;
      if (g.mov === 'arriba') y -= 12 * env;
      if (g.mov === 'rebote') y -= Math.abs(Math.sin(gt * Math.PI * 5)) * 15 * env;
      if (g.mov === 'salto') y -= Math.abs(Math.sin(gt * Math.PI * 3)) * 30 * env;
      if (g.mov === 'atras') (y -= 11 * env), (giro -= 0.045 * env);
      if (g.mov === 'ceja') giro -= 0.055 * env;
      if (g.mov === 'atento') giro += 0.045 * env;
      const sube = LEVANTA[g.nombre] || 0;
      if (sube && gt < 0.8) (brazo = sube), sube === 1 && gt > 0.18 && (onda += Math.sin((t - g.t0) * 11) * 0.17);
    }
    v.giro = va(v.giro, giro, 14); v.x = va(v.x, x, 14); v.y = va(v.y, y, 16); v.onda = va(v.onda, onda, 22);
    v.brazo += Math.max(-dt * 3.4, Math.min(dt * 3.4, brazo - v.brazo)); // sube y baja a ritmo constante, en un tercio de segundo
    const q = this.canvas.getContext('2d'), k = this.canvas.width / this.vista.w, salta = g && g.mov === 'salto' ? v.y * 0.5 : 0, P = C.pieza, at = this.z.piezas;
    const respira = 1 + Math.sin(t * 1.75) * 0.0045 - salta / (C.alto - C.cuello[1]); // al saltar se estira desde abajo: el borde inferior nunca se despega
    const mueve = ([px, py], a, dx, dy, sy = 1) => { q.setTransform(k, 0, 0, k, -this.vista.x * k, -this.vista.y * k); q.translate(px + dx, py + dy); q.rotate(a); q.scale(1, sy); q.translate(-px, -py); };
    const trozo = (p) => q.drawImage(at, p.a, p.b, p.w, p.h, p.x, p.y, p.w, p.h);
    q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const base = [C.ancho / 2, C.alto], bx = v.x * 0.3;
    mueve(base, v.giro * 0.1, bx, 0, respira); q.drawImage(this.z.cuerpo, P.cuerpo.x, P.cuerpo.y);
    // antebrazo: las dos posturas vecinas, giradas al mismo ángulo; la siguiente entra encima
    const f = Math.max(0, Math.min(1, v.brazo)) * (BRAZOS.length - 1), i = Math.min(BRAZOS.length - 2, Math.floor(f)), u = f - i, a0 = BRAZOS[i], a1 = BRAZOS[i + 1], ang = a0.a + (a1.a - a0.a) * u + v.onda, w = s01((u - 0.25) / 0.5);
    for (const [b, alfa] of [[a0, w < 1 ? 1 : 0], [a1, w]]) if (alfa > 0.01) (mueve(base, v.giro * 0.1, bx, 0, respira)), q.translate(...C.codo), q.rotate(ang - b.a), q.translate(-C.codo[0], -C.codo[1]), (q.globalAlpha = alfa), trozo(P[b.n]);
    q.globalAlpha = 1;
    // orejas: enteras detrás de la cabeza y, encima, solo la parte que de verdad queda por delante
    const cab = () => mueve(C.cuello, v.giro, v.x, v.y + salta * 0.4), signo = { orejaI: 1, orejaD: -1 };
    const orejas = (sufijo) => ['orejaI', 'orejaD'].forEach((o, n) => { cab(); q.translate(...C[o]); q.rotate(signo[o] * v.oreja[n]); q.translate(-C[o][0], -C[o][1]); trozo(P[o + sufijo]); });
    orejas('_entera');
    cab(); q.drawImage(this.cabeza, P.cabeza.x, P.cabeza.y);
    orejas('');
    if (this.fondo) this.fondo.style.transform = `scale(1.05) translateX(${(-v.x * 0.3).toFixed(2)}px)`;
  }
}
