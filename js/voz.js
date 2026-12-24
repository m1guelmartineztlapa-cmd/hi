// Voz de salida con la voz en inglés del propio sistema (speechSynthesis).
// Fase 1.2:
// - La respuesta se divide en frases y se encola: Eva empieza antes y iOS no se traba con textos largos.
//   Cada frase se dice cuando termina la anterior (no se usa cancel()+speak() seguidos, que en iOS
//   puede cortar o repetir).
// - Desbloqueo en iPhone: en vez de un «Hi» casi mudo (iOS puede ignorar el volumen y sonaba raro y
//   encimado), Eva saluda de verdad dentro del toque: «Hi, <nombre>!». Así suena intencional.
// - Velocidad por defecto 1.0.
import { db, apodo } from './store.js';
import * as diag from './diag.js';
import * as google from './tts-google.js';
import * as edge from './tts-edge.js';

const ss = () => window.speechSynthesis;

// ---------- Sesión de audio (fase 1.3) ----------
// «playback» pide a Safari (16.4+) que el audio de la página suene aunque el iPhone esté en silencio.
// Funciona con <audio>; si también afecta a la voz del sistema (speechSynthesis) solo se sabe en el aparato.
// forzar=true (al soltar el micrófono): iOS puede seguir en «grabar y reproducir» aunque el tipo ya diga «playback»,
// y en ese modo la voz suena muy bajito; se pasa por «auto» y se vuelve a poner «playback» para que lo aplique de nuevo.
export function prepararSesionAudio(forzar = false) {
  try {
    const as = navigator.audioSession;
    if (as) {
      if (forzar && as.type === 'playback') as.type = 'auto';
      as.type = 'playback';
    }
  } catch {}
  return navigator.audioSession ? navigator.audioSession.type : 'no existe';
}
prepararSesionAudio();

// Un único <audio> para toda la app: iOS solo deja sonar sin toque a un elemento ya «desbloqueado».
const reproductor = typeof Audio !== 'undefined' ? new Audio() : null;
if (reproductor) {
  reproductor.setAttribute('playsinline', '');
  reproductor.preload = 'auto';
}
// 0,1 s de silencio (WAV 8 kHz) para desbloquear el <audio> dentro del primer toque.
const SILENCIO = 'data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSADAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';

/**
 * Motores de voz con archivo de audio (p. ej. la voz elegida en la audición). Cada motor convierte una frase
 * en un Blob de audio. La voz del sistema queda siempre de respaldo.
 * registrarMotor('nombre', { sintetizar: async (frase) => Blob, preparar?: async () => void })
 */
const motores = {};
export function registrarMotor(nombre, motor) {
  motores[nombre] = motor;
}
// Motor elegido en Perfil (por defecto, la voz de Edge desde la fase 1.4). Si no está disponible, la del sistema.
/** Prepara el audio de las frases que la tutora repite (solo con la voz de Edge). */
export const precargarFijas = (lista, idioma, seguir) => (motorActivo() === 'edge' ? edge.precargar(lista, { idioma, velocidad: velocidadNormal(), seguir }) : Promise.resolve(0));
/** Práctica sin hablar: con esto puesto NADA suena (ni frases, ni saludos, ni la voz de respaldo); el texto sale igual. */
let muda = false;
export const estaMuda = () => muda;
export function enmudecer(si) {
  if (si) callar();
  muda = !!si;
}
export const motorActivo = () => {
  const m = db().ajustes.motorVoz || 'edge';
  const mot = motores[m];
  return m !== 'sistema' && mot && (!mot.disponible || mot.disponible()) ? m : 'sistema';
};

// Aviso cuando un motor de audio falla y Eva pasa a la voz del sistema (la pantalla de charla lo muestra).
let avisador = null;
export function alUsarRespaldo(fn) {
  avisador = fn;
}

registrarMotor('edge', {
  sintetizar: (frase, idioma, guardar, vel, voz) => edge.sintetizar(frase, { velocidad: vel, idioma, guardar, voz }),
  disponible: () => !!edge.urlWorker(),
  aviso: (e) => edge.avisoRespaldo(e),
  velocidadPropia: true, // la velocidad la pone Edge (suena más natural que acelerar el audio)
});

registrarMotor('google', {
  sintetizar: (frase) => google.sintetizar(frase),
  disponible: () => !!google.leerClaveTts(),
  aviso: (e) => google.avisoRespaldo(e),
});

/** Curva de volumen (0..1 cada 40 ms) de un audio, para mover los labios al ritmo real de la voz, y en qué segundo se calla. */
async function curvaVolumen(buf) {
  try {
    const AC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!AC) return null;
    const ctx = new AC(1, 16000, 16000);
    const audio = await new Promise((ok, mal) => {
      const p = ctx.decodeAudioData(buf, ok, mal);
      if (p && p.then) p.then(ok, mal);
    });
    const d = audio.getChannelData(0);
    const paso = Math.round(audio.sampleRate * 0.04);
    const curva = [];
    let max = 0.0001;
    for (let i = 0; i < d.length; i += paso) {
      let suma = 0;
      const fin = Math.min(d.length, i + paso);
      for (let j = i; j < fin; j++) suma += d[j] * d[j];
      const rms = Math.sqrt(suma / Math.max(1, fin - i));
      curva.push(rms);
      if (rms > max) max = rms;
    }
    let ultimo = curva.length - 1;
    while (ultimo > 0 && curva[ultimo] < max * 0.03) ultimo--;
    return { curva: curva.map((x) => Math.min(1, x / (max * 0.8))), fin: (ultimo + 1) * 0.04 };
  } catch {
    return null;
  }
}

// Edge rellena el final de cada audio con silencio (hasta 1 s en las frases cortas): entre frase y frase sonaba cortado.
// Se deja solo la pausa natural. Su MP3 va a 48 kbit/s fijos: cada tramo de 144 bytes son 24 ms y se puede cortar ahí.
const PAUSA = 0.24;
const TRAMO = 144;
function sinSilencio(buf, fin) {
  const b = new Uint8Array(buf);
  for (let i = 0; i < 4; i++) if (b[i * TRAMO] !== 0xff || (b[i * TRAMO + 1] & 0xe0) !== 0xe0) return null; // no es ese formato: se deja como vino
  const largo = Math.ceil((fin + PAUSA) / 0.024) * TRAMO;
  return largo < b.length - TRAMO * 4 ? b.subarray(0, largo) : null;
}

const piezas = new WeakMap(); // audio → listo para sonar (se analiza una sola vez)
function analizar(blob) {
  if (!piezas.has(blob))
    piezas.set(
      blob,
      (async () => {
        const buf = await blob.arrayBuffer();
        const v = await curvaVolumen(buf.slice(0)); // la copia: descodificar se queda con el original
        const u = v && blob.palabras && blob.palabras.at(-1);
        const corto = v && sinSilencio(buf, Math.max(v.fin, u ? (u.t + u.d) / 1000 : 0));
        const listo = corto ? new Blob([corto], { type: 'audio/mpeg' }) : blob;
        if (corto) listo.palabras = blob.palabras;
        return { blob: listo, curva: v && (corto ? v.curva.slice(0, Math.ceil((corto.length / TRAMO) * 0.6)) : v.curva) };
      })().catch(() => ({ blob, curva: null }))
    );
  // El análisis tarda milisegundos. Si el teléfono se atasca, la voz no lo espera: suena sin él.
  return Promise.race([piezas.get(blob), new Promise((ok) => setTimeout(() => ok({ blob, curva: null }), 250))]);
}
const PREFERIDAS = /(enhanced|mejorada|premium|natural|neural)/i;
const BUENAS_APPLE = /^(ava|zoe|samantha|allison|susan|evan|nathan|tom)\b/i;
let desbloqueada = false;

/** Voces en inglés: primero en-US, luego el resto de inglés (en-GB, en-AU…). */
export function vocesIngles() {
  if (!ss()) return [];
  const todas = ss().getVoices().filter((v) => /^en[-_]/i.test(v.lang));
  const us = todas.filter((v) => /^en[-_]US/i.test(v.lang));
  return [...us, ...todas.filter((v) => !us.includes(v))];
}

let ultimaElegida = null;

export function mejorVoz() {
  const v = elegirVoz();
  const nombre = v ? `${v.name} (${v.lang})` : 'ninguna';
  if (nombre !== ultimaElegida) {
    ultimaElegida = nombre;
    diag.registrar(`voz elegida: ${nombre}`);
  }
  return v;
}

function elegirVoz() {
  const voces = vocesIngles();
  const us = voces.filter((v) => /^en[-_]US/i.test(v.lang));
  const elegida = db().ajustes.voz;
  return (
    voces.find((v) => v.name === elegida) ||
    us.find((v) => /\bava\b/i.test(v.name) && PREFERIDAS.test(v.name)) ||
    us.find((v) => /\bava\b/i.test(v.name)) ||
    us.find((v) => PREFERIDAS.test(v.name) && BUENAS_APPLE.test(v.name)) ||
    us.find((v) => PREFERIDAS.test(v.name)) ||
    us.find((v) => BUENAS_APPLE.test(v.name)) ||
    us.find((v) => v.localService) ||
    us[0] ||
    voces[0] ||
    null
  );
}

// Fase 1.7: «oír despacio» una palabra cambia la velocidad solo mientras dura esa cola.
let velocidadTemporal = null;
const velocidadNormal = () => Number(db().ajustes.velocidad) || 1;
const velocidad = () => velocidadTemporal || velocidadNormal();

/** Fase 2B: voz del teléfono en español para las frases en español (es-MX, luego es-US, luego cualquier es-*). */
export function vozEspanol() {
  if (!ss()) return null;
  const es = ss().getVoices().filter((v) => /^es[-_]/i.test(v.lang));
  return es.find((v) => /^es[-_]MX/i.test(v.lang)) || es.find((v) => /^es[-_]US/i.test(v.lang)) || es.find((v) => /^es[-_]419/i.test(v.lang)) || es[0] || null;
}

function enunciado(texto, volumen = 1, idioma = 'en', suya = null, vel = velocidad()) {
  const u = new SpeechSynthesisUtterance(texto);
  u.lang = 'en-US';
  if (idioma === 'es') {
    u.lang = 'es-MX';
    const ve = vozEspanol();
    if (ve) {
      u.voice = ve;
      u.lang = ve.lang;
    }
    u.rate = vel;
    u.pitch = 1;
    u.volume = volumen;
    return u;
  }
  const v = (suya && suya.telefono) || mejorVoz();
  if (v) {
    u.voice = v;
    u.lang = v.lang;
  }
  u.rate = vel;
  u.pitch = (suya && suya.tono) || 1;
  u.volume = volumen;
  return u;
}

/**
 * Llamar DENTRO de un toque. Desbloquea la voz en iOS.
 * conSaludo=true: Eva dice «Hi, <nombre>!» en voz normal (al entrar a una charla).
 * conSaludo=false: enunciado mínimo y sin volumen (respaldo, p. ej. desde el micrófono).
 */
export function desbloquear(conSaludo = false) {
  if (muda) return;
  prepararSesionAudio();
  if (reproductor && !reproductor.dataset.listo) {
    try {
      reproductor.src = SILENCIO;
      const p = reproductor.play();
      // Si no fue dentro de un toque, el iPhone lo rechaza: se vuelve a intentar en el siguiente.
      if (p && p.catch) p.catch((e) => e && e.name === 'NotAllowedError' && delete reproductor.dataset.listo);
      reproductor.dataset.listo = '1';
    } catch {}
  }
  if (!ss() || desbloqueada) return;
  try {
    const nombre = apodo();
    // Con la voz de Google, el saludo del sistema sonaría con otra voz: se desbloquea en silencio.
    const saludo = conSaludo && motorActivo() === 'sistema';
    const u = saludo ? enunciado(nombre ? `Hi, ${nombre}!` : 'Hi!') : enunciado('.', 0);
    ss().speak(u);
    desbloqueada = true;
    diag.registrar(`voz: desbloqueo dentro del toque (${saludo ? 'saludo' : 'mudo'})`);
  } catch (e) {
    diag.registrar('voz: falló el desbloqueo', { error: e });
  }
}

/** Divide un texto en frases («Hi! How are you?» → ['Hi!', 'How are you?']). */
export function frases(texto) {
  return (String(texto || '').match(/[^.!?…]+(?:[.!?…]+["')\]]*|$)/g) || []).map((f) => f.trim()).filter(Boolean);
}

let colaActual = null;

/**
 * Cola de frases de una respuesta de Eva. Se le van agregando frases (streaming) y se cierra.
 * onInicio: empezó la primera frase · onFin: terminó la última (o se calló)
 * onBloqueada: la primera frase no empezó en 1.5 s (iPhone bloqueado).
 * Fase 1.5: onFrase({indice, palabras, audio}) al empezar CADA frase (palabras = tiempos de Edge o null) y
 * onFraseFin(indice) al terminarla: la burbuja revela el texto al ritmo de la voz.
 * Fase 8C («Escucha»): `velocidad` y `motor` solo para esta cola · `exacta`: onFrase espera a que la frase se oiga de verdad, y si
 * una no puede sonar se para y avisa (onBloqueada) en vez de saltársela.
 */
export class Cola {
  constructor({ onInicio, onFin, onBloqueada, onNivel, onFrase, onFraseFin, guardar = false, velocidad = 0, motor = null, exacta = false } = {}) {
    if (colaActual) colaActual.callar();
    colaActual = this;
    this.pendientes = [];
    this.todas = [];
    this.cerrada = false;
    this.hablando = false;
    this.empezo = false;
    this.terminada = false;
    this.cb = { onInicio, onFin, onBloqueada, onNivel, onFrase, onFraseFin };
    this.indice = 0;
    this.guardar = guardar; // frase conocida (repaso, lecciones, palabras): su audio se queda en el teléfono
    this.motor = muda ? 'muda' : motor || motorActivo();
    this.propia = velocidad;
    this.exacta = exacta;
    this.audios = new Map(); // frase → promesa de {blob, curva} (se fabrican en paralelo mientras suena la anterior)
  }

  /**
   * Fase 2B: idioma 'es' → la frase suena en español (Edge con es-MX; voz del teléfono en español).
   * Fase 8C: voz = { edge, telefono, tono } → esa frase la dice otra persona, también en el respaldo.
   */
  agregar(frase, idioma = 'en', voz = null) {
    if (this.terminada || !frase) return;
    this.todas.push(frase);
    this.pendientes.push({ f: frase, idioma, voz, k: `${idioma}|${voz ? voz.edge : ''}|${frase}` });
    this._adelantar();
    if (!this.hablando) this._siguiente();
  }

  /** Pide las tres frases que vienen, no el texto entero: con diez a la vez el servicio las devuelve todas tarde. */
  _adelantar() {
    if (this.motor === 'sistema' || this.motor === 'muda') return;
    for (const x of this.pendientes.slice(0, 3)) this._fabricar(x);
  }

  cerrar() {
    this.cerrada = true;
    if (!this.hablando && !this.pendientes.length) this._fin();
  }

  texto() {
    return this.todas.join(' ');
  }

  _siguiente() {
    if (this.terminada) return;
    const x = this.pendientes.shift();
    if (!x) {
      this.hablando = false;
      if (this.cerrada) this._fin();
      return;
    }
    this._adelantar();
    const idx = this.indice++;
    if (this.motor === 'muda') return this._enSilencio(idx);
    if (this.motor !== 'sistema') {
      this.hablando = true;
      return this._siguienteAudio(x, idx);
    }
    if (!ss()) {
      diag.registrar('voz: este navegador no tiene speechSynthesis');
      this.terminada = true;
      this.cb.onBloqueada && this.cb.onBloqueada();
      return this.cb.onFin && this.cb.onFin();
    }
    this.hablando = true;
    this._sistema(x, idx);
  }

  _enSilencio(idx) {
    this.hablando = true;
    this._avisarFrase(idx, null);
    if (!this.empezo) (this.empezo = true), this.cb.onInicio && this.cb.onInicio();
    this._avisarFin(idx);
    setTimeout(() => this._siguiente(), 0);
  }

  _avisarFrase(idx, palabras, audio) {
    try {
      this.cb.onFrase && this.cb.onFrase({ indice: idx, palabras: palabras || null, audio: audio || null });
    } catch {}
  }

  _avisarFin(idx) {
    try {
      this.cb.onFraseFin && this.cb.onFraseFin(idx);
    } catch {}
  }

  _velocidad() {
    return this.propia || velocidad();
  }

  /** No hay manera de que suene: se calla y se avisa. */
  _bloqueo() {
    const cb = this.cb.onBloqueada;
    this.callar();
    cb && cb();
  }

  /**
   * Dice una frase con la voz del sistema (speechSynthesis).
   * Fase 8C: el teléfono las dice en fila. Si una se atasca, callan todas las de detrás: se vacía la fila y se intenta otra vez.
   */
  _sistema(x, idx, vez = 0) {
    let u;
    try {
      u = enunciado(x.f, 1, x.idioma, x.voz, this._velocidad());
    } catch (e) {
      // Un fallo de la voz nunca debe tumbar el turno: se registra y se sigue sin voz.
      diag.registrar('voz: no se pudo preparar la frase', { error: e });
      this.hablando = false;
      this._avisarFrase(idx, null);
      this._avisarFin(idx);
      return this._siguiente();
    }
    let listo = false;
    const pasar = () => {
      if (listo) return;
      listo = true;
      clearTimeout(vigia);
      clearTimeout(espera);
      this._avisarFin(idx);
      this._siguiente();
    };
    // Cancelar y hablar en el mismo instante falla en el iPhone: se deja un respiro.
    const quitar = (luego) => {
      if (listo || this.terminada) return;
      listo = true;
      clearTimeout(vigia);
      u.onstart = u.onend = u.onerror = null;
      ss().cancel();
      setTimeout(() => this.terminada || luego(), 150);
    };
    const saltar = () => (this._avisarFin(idx), this._siguiente());
    const noArranca = () =>
      quitar(() => {
        diag.registrar(`voz: una frase no arrancó (intento ${vez + 1})`);
        if (!vez && !this.floja) return this._sistema(x, idx, 1);
        this.floja = true; // con las que quedan no se espera tanto
        this.exacta ? this._bloqueo() : saltar();
      });
    // Si iOS no avisa el final, se pasa a la siguiente frase tras el tiempo estimado (si aún se oye, se le da más).
    const estimado = Math.max(1500, (x.f.split(/\s+/).length * 420) / this._velocidad());
    let mas = false;
    const vence = () => (ss().speaking && !mas ? ((mas = true), (vigia = setTimeout(vence, estimado))) : quitar(saltar));
    let vigia = this.empezo || this.exacta ? setTimeout(noArranca, this.floja ? 2000 : 4000) : 0; // la primera de la charla la vigila `espera`
    let espera = null;
    u.onstart = () => {
      clearTimeout(vigia);
      vigia = setTimeout(vence, estimado + 3500);
      diag.estado.vozOnstart = true;
      this._avisarFrase(idx, null);
      if (!this.empezo) {
        this.empezo = true;
        this.cb.onInicio && this.cb.onInicio();
      }
    };
    u.onend = pasar;
    u.onerror = (e) => {
      const err = e && e.error;
      if (err !== 'interrupted' && err !== 'canceled') diag.registrar('voz: onerror', { error: { name: 'SpeechSynthesisError', message: err } });
      pasar();
    };
    if (!this.empezo && !this.exacta) {
      // Si algo ya está sonando (el saludo), se le da más margen antes de declararla bloqueada.
      const margen = ss().speaking ? 4000 : 1500;
      espera = setTimeout(() => {
        if (this.empezo || this.terminada) return;
        diag.estado.vozOnstart = false;
        diag.registrar(`voz: no llegó onstart en ${margen / 1000} s`, { detalle: `voz=${u.voice ? u.voice.name : 'ninguna'}` });
        this._bloqueo();
      }, margen);
    }
    prepararSesionAudio();
    try {
      ss().speak(u);
    } catch (e) {
      diag.registrar('voz: speak() falló', { error: e });
      pasar();
    }
  }

  _fabricar(x) {
    if (this.audios.has(x.k)) return;
    const m = motores[this.motor];
    const t0 = performance.now();
    const p = Promise.resolve()
      .then(() => m.sintetizar(x.f, x.idioma, this.guardar, this._velocidad(), x.voz ? x.voz.edge : undefined))
      .then(async (blob) => ({ ...(await analizar(blob)), ms: Math.round(performance.now() - t0) }));
    p.catch(() => {});
    this.audios.set(x.k, p);
  }

  /** Dice una frase con el motor de audio elegido; si falla, esa frase va con la voz del sistema. */
  async _siguienteAudio(x, idx) {
    let pieza;
    try {
      pieza = await this.audios.get(x.k);
    } catch (e) {
      diag.registrar(`voz: el motor ${this.motor} falló, se usa la del sistema`, { error: e });
      if (!this.avisada) {
        this.avisada = true;
        const m = motores[this.motor];
        try {
          avisador && avisador(m && m.aviso ? m.aviso(e) : 'La voz elegida falló; la tutora usa la del teléfono.', e);
        } catch {}
      }
      if (!this.terminada) ss() ? this._sistema(x, idx) : this.exacta ? this._bloqueo() : (this._avisarFrase(idx, null), this._avisarFin(idx), this._siguiente());
      return;
    }
    if (this.terminada) return;
    const url = URL.createObjectURL(pieza.blob);
    let listo = false;
    let raf = 0;
    const pasar = () => {
      if (listo) return;
      listo = true;
      cancelAnimationFrame(raf);
      clearTimeout(vigia);
      reproductor.onended = reproductor.onerror = reproductor.onplaying = null;
      this.cb.onNivel && this.cb.onNivel(0);
      URL.revokeObjectURL(url);
      this._avisarFin(idx);
      this._siguiente();
    };
    let vigia = setTimeout(pasar, 30000);
    // Al callar se suelta esta frase entera. Antes su vigía seguía vivo y, 30 s después, le quitaba el aviso de «terminé»
    // a la frase que estuviera sonando: la tutora se quedaba muda a media respuesta.
    this._soltar = () => {
      if (listo) return;
      listo = true;
      cancelAnimationFrame(raf);
      clearTimeout(vigia);
      reproductor.onended = reproductor.onerror = reproductor.onplaying = null;
      URL.revokeObjectURL(url);
    };
    const labios = () => {
      if (listo || this.terminada) return;
      const c = pieza.curva;
      if (c && this.cb.onNivel) this.cb.onNivel(c[Math.min(c.length - 1, Math.floor(reproductor.currentTime / 0.04))] || 0);
      raf = requestAnimationFrame(labios);
    };
    let avisada = false;
    const avisar = () => {
      if (avisada || listo) return;
      avisada = true;
      // Ya se sabe cuánto dura: si el iPhone no avisa del final, se sigue 3 s después y no 30.
      if (pieza.curva) (clearTimeout(vigia), (vigia = setTimeout(pasar, (pieza.curva.length * 40) / (reproductor.playbackRate || 1) + 3000)));
      this._avisarFrase(idx, pieza.blob.palabras, reproductor);
    };
    // «playing» puede llegar segundos antes que el sonido (medido: hasta 5 s la primera vez): `exacta` espera al reloj del audio.
    const primera = Math.max(0.06, (((pieza.blob.palabras || [])[0] || {}).t || 0) / 1000 - 0.03);
    const mirar = () => avisada || listo || (reproductor.currentTime >= primera ? avisar() : setTimeout(mirar, 20));
    reproductor.onplaying = () => {
      diag.estado.vozOnstart = true;
      this.exacta ? mirar() : avisar();
      if (!this.empezo) {
        this.empezo = true;
        this.cb.onInicio && this.cb.onInicio({ sincronizada: !!pieza.curva });
        diag.registrar(`voz: ${this.motor}, primera frase fabricada en ${pieza.ms} ms`);
      }
      labios();
    };
    reproductor.onended = () => (this.exacta && avisar(), pasar());
    reproductor.onerror = pasar;
    prepararSesionAudio(); // por si el micrófono la dejó en «grabar y reproducir» (voz bajita en iPhone)
    reproductor.src = url;
    reproductor.playbackRate = motores[this.motor] && motores[this.motor].velocidadPropia ? 1 : this._velocidad();
    try {
      await reproductor.play();
    } catch (e) {
      if (listo || this.terminada) return; // la interrumpiste antes de que sonara: no es un bloqueo del iPhone
      // iPhone sin desbloquear: se avisa como con la voz del sistema.
      diag.registrar('voz: el <audio> no pudo sonar', { error: e });
      listo = true;
      clearTimeout(vigia);
      URL.revokeObjectURL(url);
      // Audio que el navegador no sabe reproducir (no es un bloqueo del iPhone): esa frase va con la voz del sistema.
      if (e && e.name !== 'NotAllowedError' && ss() && !this.terminada) {
        if (!this.avisada) {
          this.avisada = true;
          try {
            avisador && avisador('Este navegador no pudo reproducir la voz elegida. La tutora usa por ahora la voz del teléfono.', e);
          } catch {}
        }
        return this._sistema(x, idx);
      }
      !this.empezo || this.exacta ? this._bloqueo() : this._siguiente();
    }
  }

  _fin() {
    if (this.terminada) return;
    this.terminada = true;
    this.hablando = false;
    if (colaActual === this) colaActual = null;
    this.cb.onFin && this.cb.onFin();
  }

  callar() {
    if (this.terminada) return;
    this.pendientes = [];
    this.cerrada = true;
    this.terminada = true;
    if (colaActual === this) colaActual = null;
    if (this._soltar) this._soltar();
    if (ss() && (ss().speaking || ss().pending)) ss().cancel();
    if (reproductor && !reproductor.paused) reproductor.pause();
    this.cb.onNivel && this.cb.onNivel(0);
    this.cb.onFin && this.cb.onFin();
  }
}

/** El botón de escuchar que se acaba de tocar (si `hablar` se llamó desde un toque). */
function botonTocado() {
  const e = window.event;
  return e && e.type === 'click' && e.target && e.target.closest ? e.target.closest('.btn-oir, .btn-mini, .btn-escuchar, .pal-pron, #sil-oir') : null;
}
/** El botón enseña que está cargando y que está sonando (data-voz, ver listas.css). */
function conBoton(boton, cb) {
  const poner = (v) => (v ? (boton.dataset.voz = v) : delete boton.dataset.voz);
  poner('cargando');
  return { ...cb, onInicio: (i) => (poner('sonando'), cb.onInicio && cb.onInicio(i)), onFin: () => (poner(''), cb.onFin && cb.onFin()) };
}

const entre = (factor) => Math.max(0.5, Math.min(1, factor));
/**
 * Prepara en segundo plano lo que esta pantalla te puede decir: al tocar, el audio ya está en el teléfono.
 * textos: cadenas o {texto, factor} (factor = el de hablarDespacio). Solo con la voz de Edge; en silencio no hace nada.
 */
export function preparar(textos, { factor = 0, idiomaDe = null } = {}) {
  if (muda || motorActivo() !== 'edge') return;
  const lista = [];
  for (const x of [].concat(textos)) {
    const { texto, factor: f = factor } = typeof x === 'string' ? { texto: x } : x || {};
    if (typeof texto !== 'string') continue; // un dato a medias no debe tumbar la pantalla por algo que es opcional
    for (const frase of frases(texto)) lista.push({ texto: frase, velocidad: f ? entre(f) : velocidadNormal(), idioma: idiomaDe ? idiomaDe(frase) : 'en' });
  }
  if (lista.length) edge.preparar(lista, analizar);
}

/** Fase 8C: lo mismo para frases con su voz, su velocidad y su caja: [{ texto, voz, velocidad, caja }]. */
export const prepararFrases = (lista) => muda || motorActivo() === 'sistema' || edge.preparar(lista, analizar);

/** Dice un texto entero (dividido en frases). Fase 2B: con idiomaDe, cada frase va con su idioma. */
export function hablar(texto, cb = {}, idiomaDe = null) {
  callar(); // antes de encender el botón: si es el mismo, la frase anterior lo apagaría al callarse
  const boton = botonTocado();
  if (boton) desbloquear(false); // dentro del toque: sin esto, tras recargar la app el iPhone podía negarse a sonar
  const c = new Cola({ guardar: true, ...(boton ? conBoton(boton, cb) : cb) });
  for (const f of frases(texto)) c.agregar(f, idiomaDe ? idiomaDe(f) : 'en');
  c.cerrar();
  return c;
}

/** Fase 1.7: dice un texto más despacio (por defecto al 70 %), p. ej. una palabra para practicarla. */
export function hablarDespacio(texto, factor = 0.7, cb = {}) {
  callar();
  velocidadTemporal = entre(factor);
  const fin = cb.onFin;
  return hablar(texto, { ...cb, onFin: () => ((velocidadTemporal = null), fin && fin()) });
}

export const analizarDePrueba = (b) => analizar(b);
/** Solo para las pruebas automáticas: el <audio> único (para medir el avance del texto). */
export const reproductorDePrueba = () => reproductor;

export function callar() {
  if (colaActual) colaActual.callar();
  else if (ss() && (ss().speaking || ss().pending)) ss().cancel();
  if (reproductor && !reproductor.paused) reproductor.pause();
}

export const estaHablando = () => !!colaActual || !!(ss() && ss().speaking) || !!(reproductor && !reproductor.paused && !reproductor.ended);

if (window.speechSynthesis) {
  // iOS carga las voces tarde (y a veces sin el sufijo «Premium»): se vuelve a elegir al llegar.
  window.speechSynthesis.getVoices();
  const alCambiar = () => mejorVoz();
  if (window.speechSynthesis.addEventListener) window.speechSynthesis.addEventListener('voiceschanged', alCambiar);
  else window.speechSynthesis.onvoiceschanged = alCambiar;
}
