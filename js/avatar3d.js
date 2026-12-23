// Eva y Zuri en 3D (three.js + modelos propios hechos en Blender por código: app/dev/personajes/eva.py y zuri.py).
// Las dos tienen las mismas piezas y formas de boca; lo que cambia (cara, encuadre, modelo) está en PERSONAJES.
// Interfaz: estado, gesto, emocion, nivelVoz, nivel, antifaz, destruir; además frase(info)
// para mover la boca con los tiempos por palabra de Edge. Mismos data-* en el elemento (las pruebas los leen).
// Imagen fija (modelos/<personaje>.webp) cuando: tamaño chico, «reducir movimiento», teléfono lento, sin WebGL,
// el modelo no carga, o va a < 24 imágenes/s durante 3 s seguidos.
// three.js se carga solo cuando hace falta (import dinámico) y cada modelo, solo si se usa.

const url = (a) => new URL(`../modelos/${a}`, import.meta.url).href;
const FPS_MIN = 24; // con «ahorro de batería» el iPhone dibuja a 30: eso no es ir lento…
const OCUPA_MAX = 0.5; // …salvo que dibujarla se lleve más de la mitad del tiempo: ese lo necesitan la voz y el micrófono
const SEG_LENTO = 3;

let threeP = null; // promesa del módulo three (una sola vez)
const gltfP = {}; // promesa de cada modelo (una sola vez; cada avatar clona la escena)
export const medidas = { cargaMs: null, fps: [], motivoFija: null };

function cargarThree() {
  return (threeP = threeP || import('../vendor/three-zuri.min.js'));
}

/** Descarga del modelo: empieza a la vez que three.js (en paralelo), no después. Una sola vez. */
const bytesP = {};
function descargarModelo(id) {
  if (!bytesP[id]) {
    bytesP[id] = fetch(url(`${id}.glb`)).then((r) => {
      if (!r.ok) throw new Error('GLB ' + r.status);
      return r.arrayBuffer();
    });
    bytesP[id].catch(() => delete bytesP[id]); // otro intento la próxima vez
  }
  return bytesP[id];
}

function cargarModelo(T, id, t0 = performance.now()) {
  if (gltfP[id]) return gltfP[id];
  const loader = new T.GLTFLoader();
  loader.setMeshoptDecoder(T.MeshoptDecoder);
  gltfP[id] = descargarModelo(id)
    .then((buf) => new Promise((ok, mal) => loader.parse(buf, url(''), ok, mal)))
    .then((g) => {
      medidas.cargaMs = Math.round(performance.now() - t0);
      return g;
    });
  gltfP[id].catch(() => delete gltfP[id]);
  return gltfP[id];
}

/** ¿Hay que usar la imagen fija desde el principio? Devuelve el motivo o null. */
export function motivoImagenFija(tamano) {
  try {
    if (window.__zuri3d === 'forzar') return null; // pruebas
    if (window.__zuri3d === 'fija') return 'pruebas';
    if (tamano === 'chico') return 'chico';
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return 'reducir-movimiento';
    if ((navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2)) return 'telefono-lento';
    if (sessionStorage.getItem('hi.zuri.lento')) return 'lento-antes';
    const c = document.createElement('canvas');
    if (!(c.getContext('webgl2') || c.getContext('webgl'))) return 'sin-webgl';
  } catch {
    return 'error';
  }
  return null;
}

// Caras: pesos de la boca (shape keys), cejas [sube I, sube D, giro I, giro D], párpados [I, D] (0 abierto, 0,5 a medio
// cerrar = mirada de humor seco, 1 cerrado), mirada [arriba, lado] (giro de los ojos) y orejas (giro adelante/atrás).
// La cara de siempre de Zuri ya es de humor seco: párpados algo caídos y media sonrisa ladeada.
const CARA_ZURI = {
  neutral: { boca: { media: 0.9 }, ceja: [0.03, -0.015, 0.08, 0], parp: [0.11, 0.11], mira: [0, 0], oreja: [0, 0] },
  feliz: { boca: { sonrisa: 1 }, ceja: [0.07, 0.07, 0, 0], parp: [0.08, 0.08], mira: [0, 0], oreja: [-0.15, -0.15] },
  risa: { boca: { risa: 1 }, ceja: [0.11, 0.11, 0, 0], parp: [0.3, 0.3], mira: [0, 0], oreja: [-0.25, -0.25] },
  sorprendida: { boca: { o: 1 }, ceja: [0.1, 0.1, 0, 0], parp: [0, 0], mira: [0, 0], oreja: [-0.35, -0.35] },
  duda: { boca: { duda: 1 }, ceja: [0.11, -0.03, 0.16, -0.12], parp: [0.08, 0.3], mira: [0.05, -0.25], oreja: [-0.1, 0.5] },
  animo: { boca: { sonrisa: 1 }, ceja: [0.09, 0.05, 0, 0], parp: [0.08, 1], mira: [0, 0], oreja: [-0.3, -0.3] },
  celebrando: { boca: { risa: 1 }, ceja: [0.13, 0.13, 0, 0], parp: [0.11, 0.11], mira: [0, 0], oreja: [-0.4, -0.4] },
};
// Eva: ojos bien abiertos y sonrisa suave; al reír los entrecierra.
const CARA_EVA = {
  neutral: { boca: {}, ceja: [0, 0, 0, 0], parp: [0.2, 0.2], mira: [0, 0], oreja: [0, 0] },
  feliz: { boca: { sonrisa: 0.85 }, ceja: [0.02, 0.02, 0, 0], parp: [0.22, 0.22], mira: [0, 0], oreja: [0, 0] },
  risa: { boca: { risa: 1 }, ceja: [0.05, 0.05, 0, 0], parp: [0.3, 0.3], mira: [0, 0], oreja: [0, 0] },
  sorprendida: { boca: { o: 1 }, ceja: [0.06, 0.06, 0, 0], parp: [0.08, 0.08], mira: [0, 0], oreja: [0, 0] },
  duda: { boca: { duda: 1 }, ceja: [0.055, -0.012, 0.14, -0.1], parp: [0.16, 0.34], mira: [0.08, -0.16], oreja: [0, 0] },
  animo: { boca: { sonrisa: 1 }, ceja: [0.035, 0.035, 0, 0], parp: [0.18, 1], mira: [0, 0], oreja: [0, 0] },
  celebrando: { boca: { risa: 1 }, ceja: [0.06, 0.06, 0, 0], parp: [0.28, 0.28], mira: [0, 0], oreja: [0, 0] },
};
// giro: de tres cuartos. cam: [altura, distancia, a dónde mira]. ceja/mira: cuánto se nota cada gesto en su cara.
export const PERSONAJES = {
  eva: { etiqueta: 'Eva, tu tutora', cara: CARA_EVA, giro: -0.22, cam: [1.86, 6.9, 1.62], pensando: { ceja: [0.045, 0.02, 0.06, 0], mira: [0.22, 0.14] }, gestoCeja: { ceja: [0.075, -0.015, 0.16, -0.1], parp: [0.12, 0.4] } },
  zuri: { etiqueta: 'Zuri, tu tutora cebra', cara: CARA_ZURI, giro: 0.38, cam: [1.78, 7.6, 1.66], pensando: { ceja: [0.08, 0.04, 0.06, 0], mira: [0.42, 0.15] }, gestoCeja: { ceja: [0.16, -0.04, 0.2, -0.14], parp: [0.22, 0.66] } },
};
const BOCA_FORMA = { neutral: 'sonrisa', feliz: 'sonrisa-grande', risa: 'risa', sorprendida: 'o', duda: 'torcida', animo: 'sonrisa-grande', celebrando: 'risa' };
const OJOS = { risa: 'cerrados', celebrando: 'cerrados', animo: 'guino' };

/** Gestos de un momento. mov = movimiento de cabeza/cuerpo. */
export const GESTOS = {
  saludar: { ms: 1900, emocion: 'feliz', mov: 'ladeo', brazo: [0, 1] }, // brazo: cuánto levanta el [izquierdo, derecho]
  asentir: { ms: 1100, mov: 'si' },
  pensar: { ms: 1800, mov: 'arriba' },
  reir: { ms: 1500, emocion: 'risa', mov: 'rebote' },
  sorpresa: { ms: 1400, emocion: 'sorprendida', mov: 'atras' },
  pulgar: { ms: 1500, emocion: 'feliz', mov: 'si' },
  celebrar: { ms: 2200, emocion: 'celebrando', mov: 'salto', brazo: [1, 1] },
  duda: { ms: 1500, emocion: 'duda', mov: 'ladeo' },
  atento: { ms: 1600, mov: 'atento' },
  despedirse: { ms: 2000, emocion: 'risa', mov: 'ladeo', brazo: [0, 1] },
  ceja: { ms: 1700, emocion: 'duda', mov: 'ceja' },
};

const suave = (v, meta, dt, k) => v + (meta - v) * (1 - Math.exp(-dt * k));

/** Forma de la boca para una letra (vocal) mientras dice una palabra. */
function visema(letra) {
  if ('aá'.includes(letra)) return { abierta: 1 };
  if ('oóuú'.includes(letra)) return { o: 1 };
  if ('eéií'.includes(letra)) return { e: 1, abierta: 0.25 };
  if ('y'.includes(letra)) return { e: 0.8 };
  if ('mbp'.includes(letra)) return {};
  if ('fv'.includes(letra)) return { e: 0.35 };
  return { abierta: 0.35 };
}

export class Avatar3D {
  constructor(tamano = 'grande', personaje = 'eva') {
    this.personaje = PERSONAJES[personaje] ? personaje : 'eva';
    this.p = PERSONAJES[this.personaje];
    this.tamano = tamano;
    this.el = document.createElement('div');
    this.el.className = `eva eva-${tamano === 'escena' ? 'grande eva-escena' : tamano}${this.personaje === 'eva' ? '' : ` ${this.personaje}`}`;
    this.el.setAttribute('role', 'img');
    this.el.setAttribute('aria-label', this.p.etiqueta);
    this.el.dataset.antifaz = 'no';
    this.fija = document.createElement('img');
    this.fija.className = `av-fija ${this.personaje}-fija`;
    this.fija.alt = '';
    this.fija.src = url(`${this.personaje}.webp`);
    this.fija.decoding = 'async';
    this.el.append(this.fija);
    this.boca = 'sonrisa';
    this._emocion = 'neutral';
    this.el.dataset.emocion = 'neutral';
    this.el.dataset.ojos = 'abiertos';
    this.el.dataset.mira = 'tu';
    this.el.dataset.modo = 'fija';
    this._vivo = true;
    this._nivelVoz = 0;
    this._frase = null;
    this._gesto = null;
    this.estado('reposo');
    const motivo = this.motivo(tamano);
    if (motivo) this._aFija(motivo);
    else this._iniciar3D();
  }

  motivo(tamano) {
    return motivoImagenFija(tamano);
  }

  // ---------- interfaz común ----------
  estado(e, opciones = {}) {
    this.el.dataset.estado = e;
    this._sincronizada = !!(opciones && opciones.sincronizada);
    if (e !== 'hablando') {
      this._frase = null;
      this._nivelVoz = 0;
    }
    this.el.dataset.mira = e === 'pensando' ? 'arriba' : 'tu';
    this._ponerBoca(e === 'hablando' ? (this._sincronizada ? 'cerrada' : 'media') : e === 'pensando' ? 'pensando' : BOCA_FORMA[this._emocion]);
  }

  nivelVoz(n) {
    if (!this._sincronizada || this.el.dataset.estado !== 'hablando') return;
    this._nivelVoz = Math.max(0, Math.min(1, Number(n) || 0));
    const forma = this._nivelVoz < 0.08 ? 'cerrada' : this._nivelVoz < 0.3 ? 'media' : 'abierta';
    if (forma !== this.boca) this._ponerBoca(forma);
  }

  /** Fase 2C: tiempos por palabra de Edge para la frase que empieza ({palabras: [{t, d, p}] en ms, audio}). */
  frase(info) {
    const ok = !!(info && info.palabras && info.palabras.length && info.audio);
    this.el.dataset.sincro = ok ? 'palabras' : 'volumen'; // las pruebas lo leen
    this._frase = ok ? { palabras: info.palabras, audio: info.audio } : null;
  }

  emocion(nombre) {
    const e = this.p.cara[nombre] ? nombre : 'neutral';
    this._emocion = e;
    this.el.dataset.emocion = e;
    if (!this.el.dataset.gesto) this.el.dataset.ojos = OJOS[e] || 'abiertos';
    if (this.el.dataset.estado === 'reposo' || this.el.dataset.estado === 'escuchando') this._ponerBoca(BOCA_FORMA[e]);
  }

  get emocionActual() {
    return this._emocion;
  }

  gesto(nombre) {
    const g = GESTOS[nombre];
    if (!g) return;
    clearTimeout(this._gestoTimer);
    const antes = this._emocion;
    this.el.dataset.gesto = nombre;
    this._gesto = { nombre, mov: g.mov, t0: this._t || 0, dur: g.ms / 1000 };
    if (g.emocion) this.emocion(g.emocion);
    this._gestoTimer = setTimeout(() => {
      delete this.el.dataset.gesto;
      this._gesto = null;
      if (g.emocion && this._emocion === g.emocion) this.emocion(g.emocion === 'celebrando' ? 'feliz' : antes);
      else this.el.dataset.ojos = OJOS[this._emocion] || 'abiertos';
    }, g.ms);
  }

  antifaz() {} // solo era de Sabrina

  nivel(n) {
    this._nivelMic = Number(n || 0);
    this.el.style.setProperty('--nivel', this._nivelMic.toFixed(2));
  }

  destruir() {
    this._vivo = false;
    clearTimeout(this._gestoTimer);
    cancelAnimationFrame(this._raf);
    this._obs && this._obs.disconnect();
    document.removeEventListener('visibilitychange', this._onVis);
    if (this.renderer) {
      this.renderer.dispose();
      try {
        this.renderer.forceContextLoss();
      } catch {}
      this.renderer = null;
    }
  }

  _ponerBoca(f) {
    this.boca = f;
    this.el.dataset.boca = f;
  }

  _aFija(motivo) {
    medidas.motivoFija = medidas.motivoFija || motivo;
    this.el.dataset.modo = 'fija';
    this.el.dataset.motivoFija = motivo;
    if (this.canvas) this.canvas.remove();
    if (this.renderer) this.destruirRender();
  }

  destruirRender() {
    cancelAnimationFrame(this._raf);
    this.renderer.dispose();
    try {
      this.renderer.forceContextLoss();
    } catch {}
    this.renderer = null;
  }

  // ---------- 3D ----------
  async _iniciar3D() {
    let T, gltf;
    try {
      const t0 = performance.now();
      descargarModelo(this.personaje).catch(() => {}); // en paralelo con three.js
      T = await cargarThree();
      gltf = await cargarModelo(T, this.personaje, t0);
    } catch (e) {
      return this._vivo && this._aFija('no-carga');
    }
    if (!this._vivo) return;
    this.T = T;
    const lado = window.__zuriLado || (this.tamano === 'chico' ? 64 : 300);
    const canvas = document.createElement('canvas');
    canvas.className = `av-3d ${this.personaje}-3d`;
    let renderer;
    try {
      renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch {
      return this._aFija('sin-webgl');
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(lado, lado, false);
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.NeutralToneMapping;
    this.renderer = renderer;
    this.canvas = canvas;

    const escena = new T.Scene();
    // Luz de estudio: ambiente frío y bajo, principal cálida desde la izquierda, relleno y dos contraluces que recortan la silueta.
    escena.add(new T.HemisphereLight(0xffffff, 0xc9a9a4, 1.75));
    for (const [color, fuerza, x, y, z] of [[0xfff2e2, 2.3, -2.4, 3, 4], [0xd9ccff, 0.55, 3.2, 0.6, 3], [0xb79bff, 3.2, 3.2, 2.6, -3], [0x8fc4ff, 1.8, -3.4, 1.6, -3]]) {
      const luz = new T.DirectionalLight(color, fuerza);
      luz.position.set(x, y, z);
      escena.add(luz);
    }
    const modelo = gltf.scene.clone(true);
    escena.add(modelo);
    const cam = new T.PerspectiveCamera(25, 1, 3, 14);
    cam.position.set(0, this.p.cam[0], this.p.cam[1]);
    cam.lookAt(0, this.p.cam[2], 0);
    this.escena = escena;
    this.cam = cam;

    const nodo = (n) => modelo.getObjectByName(n);
    const base = (o) => o && { o, p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone() };
    this.n = {
      cabeza: base(nodo('Cabeza')),
      cuerpo: base(nodo('Cuerpo')),
      raiz: base(nodo('Raiz')),

      cejaI: base(nodo('CejaI')), cejaD: base(nodo('CejaD')),
      parpI: base(nodo('ParpadoI')), parpD: base(nodo('ParpadoD')),
      ojoI: base(nodo('OjoI')), ojoD: base(nodo('OjoD')),
      orejaI: base(nodo('OrejaI')), orejaD: base(nodo('OrejaD')),
    };
    for (const l of ['I', 'D']) (this.n['brazo' + l] = base(nodo('Brazo' + l))), (this.n['codo' + l] = base(nodo('Antebrazo' + l)));
    this.brillos = [nodo('BrilloI'), nodo('BrilloD')]; // el brillo del ojo se esconde cuando el párpado lo tapa
    this.bocas = ['Boca', 'Lengua', 'Dientes'].map(nodo).filter((m) => m && m.morphTargetDictionary);
    this.v = { boca: { abierta: 0, o: 0, e: 0, sonrisa: 0, risa: 0, media: 0, duda: 0 }, ceja: [0, 0, 0, 0], parp: [0, 0], mira: [0, 0], oreja: [0, 0], brazo: [0, 0] };
    modelo.rotation.y = window.__zuriGiro ?? this.p.giro;
    this._q = new T.Quaternion();
    this._e = new T.Euler();
    this._parpadeo = { prox: 2 + Math.random() * 2.5, hasta: 0 };
    this._tic = { prox: 4 + Math.random() * 4, hasta: 0, oreja: 0 };
    this._inc = { prox: 5 + Math.random() * 5, hasta: 0, lado: 0 };

    this.el.append(canvas);
    this._vigilar();
    this._reloj = new T.Clock();
    this._t = 0;
    this._fps = { cuadros: 0, trabajo: 0, desde: performance.now(), lentos: 0, calentando: 2 };
    this._dibujar(0);
    this.el.dataset.modo = '3d';
    this._reanudar();
  }

  /** Se detiene solo cuando no se ve (otra app, o fuera de la pantalla): no gasta batería. */
  _vigilar() {
    this._visible = true;
    this._onVis = () => this._reanudar();
    document.addEventListener('visibilitychange', this._onVis);
    if (!('IntersectionObserver' in window)) return;
    this._obs = new IntersectionObserver((es) => {
      this._visible = es.some((x) => x.isIntersecting);
      this._reanudar();
    });
    this._obs.observe(this.el);
  }

  _reanudar() {
    if (!this._vivo || !this.renderer) return;
    const activo = !document.hidden && this._visible;
    this.el.dataset.pausa = activo ? 'no' : 'si';
    cancelAnimationFrame(this._raf);
    if (!activo) return;
    this._reloj.getDelta();
    this._fps.cuadros = this._fps.trabajo = 0;
    this._fps.desde = performance.now();
    const bucle = () => {
      if (!this._vivo || !this.renderer) return;
      if (this._montado && !this.el.isConnected) return this.destruir(); // ya no está en pantalla
      if (this.el.isConnected) this._montado = true;
      const dt = Math.min(0.1, this._reloj.getDelta());
      const antes = performance.now();
      this._dibujar(dt);
      this._fps.trabajo += performance.now() - antes;
      this._medirFps();
      this._raf = requestAnimationFrame(bucle);
    };
    this._raf = requestAnimationFrame(bucle);
  }

  /** Cuenta imágenes por segundo; < 24 (o ~30 a costa de más de medio procesador) durante 3 s seguidos → imagen fija (y se recuerda en esta sesión). */
  _medirFps() {
    const f = this._fps;
    f.cuadros++;
    const ahora = performance.now();
    if (ahora - f.desde < 1000) return;
    const fps = (f.cuadros * 1000) / (ahora - f.desde);
    const ocupa = f.trabajo / (ahora - f.desde);
    f.cuadros = f.trabajo = 0;
    f.desde = ahora;
    this.el.dataset.fps = Math.round(fps);
    this.el.dataset.ocupa = Math.round(ocupa * 100);
    if (f.calentando > 0) return f.calentando--;
    medidas.fps.push(Math.round(fps));
    if (medidas.fps.length > 60) medidas.fps.shift();
    f.lentos = fps < FPS_MIN || (fps < 31 && ocupa > OCUPA_MAX) ? f.lentos + 1 : 0;
    if (f.lentos >= SEG_LENTO && window.__zuri3d !== 'forzar') {
      try {
        sessionStorage.setItem('hi.zuri.lento', '1');
      } catch {}
      this._aFija('lento');
    }
  }

  /** Pesos de boca mientras habla: tiempos de Edge → vocal de la palabra; si no, volumen; si no, genérico. */
  _bocaHablando(t) {
    const fr = this._frase;
    if (fr && fr.audio && !fr.audio.paused) {
      const ms = fr.audio.currentTime * 1000;
      const w = fr.palabras.find((p) => ms >= p.t && ms < p.t + Math.max(p.d, 120));
      if (!w) return {};
      const letras = (String(w.p).toLowerCase().match(/[a-záéíóúñ]/g) || ['a']);
      const vocales = letras.filter((l) => 'aeiouyáéíóú'.includes(l));
      const lista = vocales.length ? vocales : letras;
      const x = (ms - w.t) / Math.max(w.d, 120);
      const sil = Math.min(lista.length - 1, Math.floor(x * lista.length));
      const dentro = (x * lista.length) % 1;
      const apertura = Math.sin(Math.PI * Math.min(1, dentro * 1.15)) * 0.85 + 0.15;
      const vol = this._sincronizada ? Math.min(1, 0.45 + this._nivelVoz * 1.4) : 1;
      const v = visema(lista[sil]);
      for (const k in v) v[k] *= apertura * vol;
      return v;
    }
    if (this._sincronizada) {
      const n = this._nivelVoz;
      const lado = Math.sin(t * 7.3) > 0.4 ? { o: Math.min(1, n * 1.6) } : Math.sin(t * 5.1) > 0.3 ? { e: Math.min(1, n * 1.5), abierta: n * 0.4 } : { abierta: Math.min(1, n * 1.8) };
      return lado;
    }
    const a = Math.max(0, Math.sin(t * 13) * 0.6 + Math.sin(t * 7.7) * 0.4);
    return Math.sin(t * 3.1) > 0.5 ? { o: a } : { abierta: a * 0.9, e: a * 0.2 };
  }

  _dibujar(dt) {
    const T = this.T;
    const n = this.n;
    this._t += dt;
    const t = this._t;
    const estado = this.el.dataset.estado;
    const cara = this.p.cara[this._emocion];
    const g = this._gesto;
    const gt = g ? Math.min(1, (t - g.t0) / g.dur) : 0;

    // --- metas de la cara ---
    let boca = { ...cara.boca };
    if (estado === 'hablando') {
      const hab = this._bocaHablando(t);
      boca = { sonrisa: (cara.boca.sonrisa || 0) * 0.5, duda: (cara.boca.duda || 0) * 0.4, ...hab };
    } else if (estado === 'pensando') boca = { duda: 0.7 };
    const meta = { ceja: cara.ceja.slice(), parp: cara.parp.slice(), mira: cara.mira.slice(), oreja: cara.oreja.slice() };
    if (estado === 'pensando') (meta.ceja = this.p.pensando.ceja.slice()), (meta.parp = [0.18, 0.18]), (meta.mira = this.p.pensando.mira.slice());
    if (estado === 'hablando') meta.parp = meta.parp.map((x) => Math.min(x, 0.42));
    if (estado === 'escuchando') meta.oreja = [-0.35, -0.35];
    if (g && g.mov === 'ceja') (meta.ceja = this.p.gestoCeja.ceja.slice()), (meta.parp = this.p.gestoCeja.parp.slice()), (boca = estado === 'hablando' ? boca : { media: 1 });
    if (g && g.mov === 'arriba') (meta.mira = this.p.pensando.mira.slice()), (meta.parp = [0.15, 0.15]);
    if (g && g.mov === 'atento') meta.oreja = [-0.45, -0.45];
    // parpadeo
    const pb = this._parpadeo;
    if (t > pb.prox) (pb.hasta = t + 0.15), (pb.prox = t + 2.8 + Math.random() * 2.6);
    if (t < pb.hasta) meta.parp = meta.parp.map((x) => Math.max(x, 1));
    // tic de oreja en reposo
    const tic = this._tic;
    if (t > tic.prox) (tic.hasta = t + 0.35), (tic.oreja = Math.random() < 0.5 ? 0 : 1), (tic.prox = t + 4 + Math.random() * 5);
    if (t < tic.hasta) meta.oreja[tic.oreja] += 0.35 * Math.sin(((tic.hasta - t) / 0.35) * Math.PI);

    const v = this.v;
    const kb = estado === 'hablando' ? 28 : 12;
    for (const k in v.boca) v.boca[k] = suave(v.boca[k], boca[k] || 0, dt || 1, kb);
    for (let i = 0; i < 4; i++) v.ceja[i] = suave(v.ceja[i], meta.ceja[i], dt || 1, 10);
    for (let i = 0; i < 2; i++) {
      v.parp[i] = suave(v.parp[i], meta.parp[i], dt || 1, t < pb.hasta ? 60 : 14);
      v.mira[i] = suave(v.mira[i], meta.mira[i], dt || 1, 10);
      v.oreja[i] = suave(v.oreja[i], meta.oreja[i], dt || 1, 9);
    }
    if (!dt) Object.assign(v, { boca: { abierta: 0, o: 0, e: 0, sonrisa: 0, risa: 0, media: 0, duda: 0, ...boca }, ...meta });

    // --- aplicar ---
    for (const m of this.bocas) for (const k in v.boca) {
      const i = m.morphTargetDictionary[k];
      if (i !== undefined) m.morphTargetInfluences[i] = v.boca[k];
    }
    const giro = (b, ex, ey, ez) => {
      if (!b) return;
      this._e.set(ex, ey, ez);
      b.o.quaternion.copy(b.q).multiply(this._q.setFromEuler(this._e));
    };
    // párpados: giran en su X local (-70° abierto → 0° a medio cerrar → +90° cerrado); los ojos giran para mirar
    const P = [-60, 80]; // giro del párpado: 0 = abierto, 1 = cerrado del todo
    const ang = (c) => ((P[0] + P[1] * c + 8 * Math.max(0, c - 0.8) / 0.2) * Math.PI) / 180; // al final cierra del todo
    giro(n.parpI, ang(v.parp[0]), 0, 0);
    giro(n.parpD, ang(v.parp[1]), 0, 0);
    this.brillos.forEach((b, i) => { if (b) b.visible = v.parp[i] < 0.5; });
    const MS = window.__zuriMira || -1;
    giro(n.ojoI, v.mira[0] * MS, v.mira[1], 0);
    giro(n.ojoD, v.mira[0] * MS, v.mira[1], 0);
    // cejas: suben por su «arriba» local (+Y en three) y giran
    for (const [b, i, s] of [[n.cejaI, 0, 1], [n.cejaD, 1, -1]]) {
      if (!b) continue;
      b.o.position.copy(b.p);
      b.o.position.y += v.ceja[i];
      giro(b, 0, 0, v.ceja[i + 2] * s);
    }
    // orejas
    giro(n.orejaI, v.oreja[0], 0, 0);
    giro(n.orejaD, v.oreja[1], 0, 0);

    // brazos: cuelgan a los lados; al saludar o celebrar suben (hombro hacia fuera, codo hacia arriba) y la mano se mece
    const alza = (g && GESTOS[g.nombre].brazo) || [0, 0];
    for (const [i, l, s] of [[0, 'I', 1], [1, 'D', -1]]) {
      const x = (v.brazo[i] = dt ? suave(v.brazo[i], gt < 0.82 ? alza[i] : 0, dt, 9) : 0);
      giro(n['brazo' + l], -0.05 * (1 - x) - 0.25 * x, 0, s * (0.14 + 0.62 * x + Math.sin(t * 1.75) * 0.012));
      giro(n['codo' + l], -0.22 * (1 - x) - 0.1 * x, 0, s * (2.05 * x + Math.sin(t * 13) * 0.24 * x));
    }

    // cabeza y cuerpo: respira, se mece y hace el movimiento del gesto
    let cx = Math.sin(t * 0.9) * 0.025, cy = Math.sin(t * 0.55) * 0.05, cz = Math.sin(t * 0.7) * 0.03, salto = 0, atras = 0;
    const inc = this._inc;
    if (estado === 'reposo' && !g && t > inc.prox) (inc.hasta = t + 1.6), (inc.lado = Math.random() < 0.5 ? -1 : 1), (inc.prox = t + 5 + Math.random() * 5);
    if (t < inc.hasta) cz += inc.lado * 0.12 * Math.sin(((inc.hasta - t) / 1.6) * Math.PI);
    if (estado === 'pensando') (cx -= 0.12), (cz += 0.1);
    if (estado === 'hablando') cx += Math.sin(t * 6) * 0.015 * (0.4 + this._nivelVoz);
    if (estado === 'escuchando') cx += (this._nivelMic || 0) * 0.08;
    if (this._emocion === 'duda') cz += 0.12;
    if (g) {
      const env = Math.sin(gt * Math.PI);
      if (g.mov === 'si') cx += Math.sin(gt * Math.PI * 4) * 0.12 * env;
      if (g.mov === 'ladeo') cz += 0.16 * env;
      if (g.mov === 'arriba') (cx -= 0.15 * env), (cz -= 0.08 * env);
      if (g.mov === 'rebote') salto = Math.abs(Math.sin(gt * Math.PI * 5)) * 0.06 * env;
      if (g.mov === 'salto') salto = Math.abs(Math.sin(gt * Math.PI * 3)) * 0.18 * env;
      if (g.mov === 'atras') atras = 0.12 * env;
      if (g.mov === 'ceja') cz -= 0.1 * env;
      if (g.mov === 'atento') cz += 0.12 * env;
    }
    giro(n.cabeza, cx - atras, cy, cz);
    if (n.raiz) {
      n.raiz.o.position.copy(n.raiz.p);
      n.raiz.o.position.y += salto;
    }
    if (n.cuerpo) {
      const r = 1 + Math.sin(t * ((2 * Math.PI) / 3.6)) * 0.018;
      n.cuerpo.o.scale.set(n.cuerpo.s.x * (2 - r), n.cuerpo.s.y * r, n.cuerpo.s.z * (2 - r));
    }
    if (n.cabeza) {
      n.cabeza.o.position.copy(n.cabeza.p);
      n.cabeza.o.position.y += Math.sin(t * ((2 * Math.PI) / 3.6)) * 0.012;
    }
    this.renderer.render(this.escena, this.cam);
  }
}
