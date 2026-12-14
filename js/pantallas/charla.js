// Pantalla de conversación: Eva arriba, burbujas abajo, micrófono/teclear/Inspírame.
// Fase 1.4: la charla es un historial de burbujas que se desplaza; Eva queda pequeña arriba (crece al tocarla)
// y «Repetir» / «Corregir» van debajo del último turno hablado.
// Cada acción (apertura, turno, resumen) hace UNA sola petición a Gemini.
// Fase 1.2:
// - Nunca se queda pegada: toda petición tiene límite de 20 s; al fallar, la burbuja queda
//   «No enviada», sale el motivo con «Reintentar» (reenvía el mismo audio) y el micrófono se libera.
// - Streaming: Eva empieza a hablar con la primera frase, antes de que llegue el resto.
// - Eva muestra emociones y «escucha» (asiente con el nivel del micrófono) mientras hablas.
import { h, aviso, hoyLocal } from '../util.js';
import { escenario } from '../datos.js';
import { db, guardar, registrarError, registrarVocabulario, registrarPronunciacion, guardarSesion, registrarNivelSesion, NIVELES } from '../store.js';
import * as gemini from '../gemini.js';
import * as grab from '../grabadora.js';
import * as voz from '../voz.js';
import * as diag from '../diag.js';
import { Avatar } from '../avatar.js';
import { actualizarAprendizaje } from '../aprendizaje.js';
import { guardarAnecdotas } from '../eva.js';
import * as reco from '../reconocimiento.js';
import * as frases from '../frases.js';
import { cambioPorSonido } from '../homofonos.js';
import { ir } from '../app.js';

let s = null; // sesión en curso
let ui = null;
export let ultimoResumen = null;
/** Sesión en curso (solo lectura; la usan las pruebas automáticas para revisar el historial). */
export const sesionActual = () => s;

const ICONO_MIC = '<svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><rect x="9" y="2.5" width="6" height="12" rx="3" fill="currentColor"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const ICONO_STOP = '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor"/></svg>';

/** Medidas de cada turno (para Diagnóstico y para las pruebas de latencia). */
export const medidas = (window.__hiMedidas = window.__hiMedidas || []);

export function charla(id) {
  salirDeCharla();
  const esc = escenario(id);
  s = { escenario: esc.id, inicio: Date.now(), turnos: [], correcciones: [], vocabulario: [], audios: [], frases: frases.iniciarSesion(), ocupado: false, grabando: false, arrancando: false, viva: true, hablados: 0, ctrl: null };
  // Si la voz de Google falla, Eva sigue con la del teléfono y se avisa una vez por charla.
  voz.alUsarRespaldo((txt) => {
    if (!s || s.avisoRespaldo) return;
    s.avisoRespaldo = true;
    aviso(`🔈 ${txt}`, 8000);
  });
  const avatar = new Avatar('grande');
  avatar.emocion('feliz');
  ui = { avatar };

  ui.lista = h('div', { class: 'chat', 'aria-live': 'polite' });
  ui.estado = h('div', { class: 'estado-chat', hidden: true });
  ui.sugerencias = h('div', { class: 'sugerencias', hidden: true });
  // Fase 1.3: cuadro que crece con el texto (se ve la frase entera y se puede tocar en cualquier punto).
  ui.textoEntrada = h('textarea', { class: 'campo campo-crece', rows: 1, placeholder: 'Escribe en inglés…', enterkeyhint: 'send', autocomplete: 'off', autocapitalize: 'sentences', spellcheck: 'false', 'aria-label': 'Escribe en inglés' });
  ui.textoEntrada.addEventListener('input', () => crecer(ui.textoEntrada));
  ui.textoEntrada.addEventListener('keydown', (e) => {
    // Intro envía (la tecla «Enviar» del teclado del iPhone); Mayús+Intro hace salto de línea.
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      enviarTexto(ui.textoEntrada.value);
    }
  });
  ui.textoEntrada.addEventListener('focus', () => setTimeout(ajustarTeclado, 50));
  ui.filaTexto = h(
    'form',
    { class: 'fila-texto', hidden: true, onsubmit: (e) => (e.preventDefault(), enviarTexto(ui.textoEntrada.value)) },
    ui.textoEntrada,
    h('button', { class: 'btn btn-principal', type: 'submit', 'aria-label': 'Enviar' }, 'Enviar')
  );
  ui.nivel = h('span', { class: 'mic-nivel' });
  ui.mic = h('button', { class: 'btn-mic', type: 'button', 'aria-label': 'Micrófono: toca para hablar', dataset: { estado: 'listo' }, html: ICONO_MIC });
  ui.mic.prepend(ui.nivel);
  escucharToque(ui.mic, tocarMic);
  ui.micTxt = h('span', { class: 'mic-txt' }, 'Toca para hablar');

  const vista = h(
    'section',
    { class: 'pantalla charla' },
    h(
      'header',
      { class: 'barra-charla' },
      h('div', {}, h('strong', {}, `${esc.icono} ${esc.nombre}`), h('small', { class: 'suave objetivo' }, esc.objetivo)),
      h('div', { class: 'barra-acciones' }, h('button', { class: 'btn-mini', id: 'no-oigo', onclick: panelNoOigo, 'aria-label': 'No oigo a Eva' }, '🔇?'), h('button', { class: 'btn btn-secundario btn-chico', onclick: terminar, id: 'terminar' }, 'Terminar'))
    ),
    escenaCompacta(avatar),
    ui.lista,
    h(
      'div',
      { class: 'controles' },
      ui.estado,
      ui.sugerencias,
      ui.filaTexto,
      h(
        'div',
        { class: 'fila-controles' },
        h('button', { class: 'btn-lateral', id: 'inspirame', onclick: alternarSugerencias }, h('span', { 'aria-hidden': 'true' }, '💡'), h('small', {}, 'Inspírame')),
        h('div', { class: 'mic-caja' }, ui.mic, ui.micTxt),
        h('button', { class: 'btn-lateral', id: 'teclear', onclick: alternarTeclado }, h('span', { 'aria-hidden': 'true' }, '⌨'), h('small', {}, 'Teclear'))
      )
    )
  );
  // Aviso de sonido: solo en la primera charla del día (la web no puede saber si está el modo Dormir).
  if (db().ajustes.avisoSonidoDia !== hoyLocal()) {
    db().ajustes.avisoSonidoDia = hoyLocal();
    guardar();
    ui.lista.append(avisoSonido());
  }
  setTimeout(abrir, 0);
  setTimeout(() => ui && ui.avatar.gesto('saludar'), 250);
  return vista;
}

/** Eva pequeña arriba para dejar sitio al historial; al tocarla crece (y vuelve a encogerse con otro toque). */
function escenaCompacta(avatar) {
  const escena = h('div', { class: 'escena compacta', role: 'button', tabindex: '0', 'aria-label': 'Agrandar o achicar a Eva' }, avatar.el);
  const alternar = () => {
    escena.classList.toggle('compacta');
    bajar();
  };
  escena.addEventListener('click', alternar);
  escena.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), alternar()));
  return escena;
}

/** Tarjeta discreta al empezar la primera charla del día. */
function avisoSonido() {
  const t = h('div', { class: 'aviso-sonido', role: 'note' }, h('span', {}, '¿No oyes a Eva? Revisa el modo silencio, el volumen y el Enfoque (Dormir).'), h('button', { class: 'btn-mini', onclick: () => panelNoOigo() }, 'Ver pasos'), h('button', { class: 'btn-mini', 'aria-label': 'Cerrar aviso', onclick: () => t.remove() }, '✕'));
  return t;
}

/** Pasos cuando Eva no se oye, con una prueba de sonido. */
function panelNoOigo() {
  const viejo = document.querySelector('.panel-no-oigo');
  if (viejo) return viejo.remove();
  const sesion = voz.prepararSesionAudio();
  const estadoPrueba = h('small', { class: 'suave' }, '');
  const panel = h(
    'div',
    { class: 'panel-no-oigo', role: 'dialog', 'aria-label': 'No oigo a Eva' },
    h('strong', {}, '¿No oyes a Eva? Prueba en este orden:'),
    h(
      'ol',
      {},
      h('li', {}, 'Sube el volumen con los botones del lado del iPhone mientras Eva habla.'),
      h('li', {}, 'Quita el modo silencio (interruptor o botón de Acción). hi pide sonar igual, pero no todas las voces lo respetan.'),
      h('li', {}, 'Desactiva el Enfoque o Dormir: desliza desde arriba a la derecha › Enfoque.'),
      h('li', {}, '¿Tienes audífonos Bluetooth conectados? El sonido puede estar saliendo por ahí.'),
      h('li', {}, 'Toca «Probar sonido». Si sigue sin oírse, cierra hi por completo y vuelve a abrirla.')
    ),
    h(
      'div',
      { class: 'fila-botones' },
      h('button', {
        class: 'btn btn-principal btn-chico',
        onclick: () => {
          voz.desbloquear(false);
          estadoPrueba.textContent = 'Sonando…';
          voz.hablar('Hi! Can you hear me now?', {
            onInicio: () => (estadoPrueba.textContent = 'Eva está hablando: ¿la oyes?'),
            onFin: () => (estadoPrueba.textContent = 'Terminó. Si no se oyó, revisa los pasos de arriba.'),
            onBloqueada: () => (estadoPrueba.textContent = 'El teléfono no dejó sonar la voz. Vuelve a tocar «Probar sonido».'),
          });
          diag.registrar(`sonido: prueba desde «No oigo a Eva» (audioSession=${sesion}, motor=${voz.motorActivo()})`);
        },
      }, '🔊 Probar sonido'),
      h('button', { class: 'btn btn-secundario btn-chico', onclick: () => panel.remove() }, 'Cerrar')
    ),
    estadoPrueba
  );
  document.querySelector('.pantalla.charla').append(panel);
}

/** Un solo disparo por toque: pointerup (rápido en iPhone) o click (teclado), nunca los dos. */
function escucharToque(boton, fn) {
  let clickPendiente = false;
  let limpiar = null;
  boton.addEventListener('pointerup', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    clickPendiente = true;
    clearTimeout(limpiar);
    limpiar = setTimeout(() => (clickPendiente = false), 1500);
    fn();
  });
  boton.addEventListener('click', (e) => {
    e.preventDefault();
    if (clickPendiente && e.detail !== 0) {
      clickPendiente = false;
      return;
    }
    fn(); // teclado o lector de pantalla
  });
  boton.addEventListener('contextmenu', (e) => e.preventDefault());
}

export function salirDeCharla() {
  if (!s) return;
  s.viva = false;
  if (s.ctrl) s.ctrl.abort(); // corta la petición en curso (volver atrás a mitad del turno)
  if (s.grabando || s.arrancando) grab.cancelar();
  if (s.reco) s.reco.cancelar();
  voz.callar();
  ui && ui.avatar.destruir();
  s = null;
}

// ---------- Respuesta de Eva (en streaming) ----------
/**
 * Prepara lo necesario para recibir una respuesta: cola de voz y burbuja que se llena al llegar
 * las frases. Devuelve los callbacks para gemini y funciones para cerrar o deshacer.
 */
function respuestaEnCurso(medida) {
  const yo = s; // si sales de la charla a mitad de respuesta, lo que llegue tarde no se pinta en la siguiente
  let burbuja = null;
  let escuchar = null;
  const dichas = [];
  const cola = new voz.Cola({
    onInicio: (info) => {
      if (medida && medida.vozMs === undefined) medida.vozMs = Math.round(performance.now() - medida.t0);
      ui && ui.avatar.estado('hablando', info);
    },
    onNivel: (n) => ui && ui.avatar.nivelVoz(n),
    onFin: () => ui && s && !s.grabando && ui.avatar.estado('reposo'),
    onBloqueada: () => {
      if (escuchar) escuchar.hidden = false;
      bajar();
    },
  });
  const onFrase = (f) => {
    if (!yo || !yo.viva || !ui) return;
    if (medida && medida.colaMs === undefined) medida.colaMs = Math.round(performance.now() - medida.t0);
    dichas.push(f);
    if (!burbuja) {
      ({ burbuja, escuchar } = burbujaEva());
      ui.lista.append(burbuja);
    }
    burbuja.querySelector('.texto').textContent = dichas.join(' ');
    bajar();
    cola.agregar(f);
  };
  const onEmocion = (e) => ui && ui.avatar.emocion(e);
  return {
    opc: { onFrase, onEmocion },
    /** ensenanza: frase del día que Eva dice justo después de su respuesta (solo si el turno no trae corrección). */
    terminar(r, ensenanza) {
      if (!yo || !yo.viva || !ui) return;
      if (!burbuja) ({ burbuja, escuchar } = burbujaEva()), ui.lista.append(burbuja);
      const completa = ensenanza ? { ...r, respuesta_en: `${r.respuesta_en} ${ensenanza.ensenanza_en}`, respuesta_es: `${r.respuesta_es} ${ensenanza.ensenanza_es || ''}`.trim() } : r;
      completarBurbujaEva(burbuja, escuchar, completa, cola);
      if (!dichas.length) cola.agregar(r.respuesta_en); // la respuesta llegó sin frases sueltas
      if (ensenanza) for (const f of voz.frases(ensenanza.ensenanza_en)) cola.agregar(f);
      cola.cerrar();
    },
    deshacer() {
      cola.callar();
      if (burbuja) burbuja.remove();
    },
  };
}

// ---------- Flujo ----------
async function abrir() {
  const yo = s;
  if (!yo || yo.ocupado) return;
  ocupado(true);
  ui.avatar.estado('pensando');
  const ctrl = (yo.ctrl = new AbortController());
  const medida = { tipo: 'apertura', t0: performance.now() };
  const resp = respuestaEnCurso(medida);
  try {
    const r = await gemini.abrirSesion(yo, { onEspera: mostrarEspera, senal: ctrl.signal, ...resp.opc });
    if (!yo.viva) return;
    registrarMedida(medida, r);
    yo.turnos.push({ quien: 'eva', texto: r.respuesta_en, es: r.respuesta_es, sugerencias: r.sugerencias });
    resp.terminar(r);
    pintarSugerencias(r.sugerencias);
    if (yo.frases.repaso.length) ui.lista.append(tarjetaFrase(yo.frases.repaso[0], 'repaso'));
  } catch (e) {
    resp.deshacer();
    if (!yo.viva || (e && e.tipo === 'cancelado')) return;
    fallo(e, abrir);
  } finally {
    if (yo.viva) {
      yo.ctrl = null;
      ocupado(false);
    }
  }
}

async function enviar(entrada, burbuja) {
  if (!s || s.ocupado) return;
  const yo = s;
  ocultarEstado();
  ui.sugerencias.hidden = true;
  burbuja = burbuja || agregarMiBurbuja(entrada.audio ? '🎙 …' : entrada.dicho ? `🎙 ${entrada.texto}` : entrada.texto);
  marcarNoEnviada(burbuja, false);
  const hablado = !!(entrada.dicho || entrada.audio);
  if (hablado) {
    burbuja._foto = burbuja._foto || fotoTurno(yo);
    accionesDicho(burbuja, entrada);
  } else quitarAccionesDicho();
  ocupado(true);
  voz.callar();
  ui.avatar.estado('pensando');
  const ctrl = (yo.ctrl = new AbortController());
  const medida = { tipo: entrada.audio ? 'voz' : entrada.dicho ? 'voz-reconocida' : 'texto', t0: entrada.tFin || performance.now(), segundosAudio: entrada.segundos };
  const resp = respuestaEnCurso(medida);
  try {
    let r = await gemini.turno(yo, entrada, { onEspera: mostrarEspera, senal: ctrl.signal, ...resp.opc });
    if (!yo.viva) return;
    // Red de seguridad (fase 1.4): si hablaste y la «corrección» solo cambia una palabra por otra que suena igual,
    // fue el teléfono el que oyó mal: no cuenta como error tuyo.
    if (hablado && !entrada.corregido && r.correccion && !r.aclaracion) {
      const son = cambioPorSonido(r.correccion.dijiste, r.correccion.mejor);
      if (son) {
        diag.registrar(`aclaración: «${son.de}» → «${son.a}» suena igual; no cuenta como error`);
        r = { ...r, aclaracion: true, aclaracionLocal: son, correccion: null };
      }
    }
    registrarMedida(medida, r);
    const texto = entrada.dicho ? entrada.texto : r.transcripcion || (entrada.audio ? '(no se entendió el audio)' : entrada.texto);
    burbuja.querySelector('.texto').textContent = entrada.dicho ? `🎙 ${texto}` : texto;
    yo.turnos.push({ quien: 'yo', texto, audio: !!(entrada.audio || entrada.dicho), nivel: r.nivel_turno });
    if (entrada.audio || entrada.dicho) {
      yo.hablados++;
      yo.audios = [...yo.audios, entrada.audio || entrada.audioResumen].filter(Boolean).slice(-3); // para la pronunciación en el resumen
    }
    if (r.aclaracionLocal) burbuja.after(h('div', { class: 'aclaracion-local' }, `¿Quisiste decir «${r.aclaracionLocal.a}»? Puede que el teléfono oyera «${r.aclaracionLocal.de}»: no cuenta como error.`));
    if (r.correccion) {
      yo.correcciones.push(r.correccion);
      registrarError(r.correccion);
      const modo = db().perfil.correccion;
      if (modo === 'momento' || !modo || (modo === 'importantes' && r.correccion.importancia === 'alta')) {
        burbuja.after(tarjetaQuickFix(r.correccion));
      }
    }
    // Frase del día: ¿la usó? (antes de guardar la nueva, para no confundirlas)
    let celebrar = false;
    if (r.uso_frase) {
      const u = frases.registrarUso(r.uso_frase.en, r.uso_frase.bien, yo);
      if (u) {
        celebrar = r.uso_frase.bien;
        diag.registrar(`frase: «${r.uso_frase.en}» usada ${r.uso_frase.bien ? 'bien' : 'con error'} (${u.esRepaso ? 'repaso' : 'nueva'})`);
        if (r.uso_frase.bien) for (const t of ui.lista.querySelectorAll('.frase-dia')) if (t.dataset.en === r.uso_frase.en.toLowerCase()) t.classList.add('usada');
      }
    }
    registrarVocabulario(r.vocabulario);
    for (const v of r.vocabulario) if (!yo.vocabulario.some((x) => x.en.toLowerCase() === v.en.toLowerCase())) yo.vocabulario.push(v);
    // Frase del día: la app SOLO la enseña si este turno no trae corrección (regla en código, no en el prompt).
    // Si hay corrección, se aplaza y se vuelve a pedir en el turno siguiente.
    let ensenanza = null;
    if (r.frase_nueva) {
      if (r.correccion || r.aclaracion) {
        yo.frasesAplazadas = (yo.frasesAplazadas || 0) + 1;
        diag.registrar(`frase: «${r.frase_nueva.en}» aplazada (el turno trae ${r.aclaracion ? 'aclaración' : 'corrección'})`);
      } else if (r.frase_nueva.ensenanza_en) ensenanza = r.frase_nueva;
    }
    yo.turnos.push({ quien: 'eva', texto: ensenanza ? `${r.respuesta_en} ${ensenanza.ensenanza_en}` : r.respuesta_en, es: r.respuesta_es, sugerencias: r.sugerencias });
    resp.terminar(r, ensenanza);
    pintarSugerencias(r.sugerencias);
    if (ensenanza) {
      const f = frases.agregar(ensenanza, yo);
      if (f) {
        ui.lista.append(tarjetaFrase(f, 'nueva'));
        diag.registrar(`frase: nueva «${f.en}»`);
        bajar();
      }
    }
    // «Repetir» / «Corregir» bajan debajo de la respuesta de Eva: quedan bajo el último turno.
    if (hablado) accionesDicho(burbuja, { ...entrada, texto });
    reaccionar(r, celebrar);
  } catch (e) {
    resp.deshacer();
    if (!yo.viva || (e && e.tipo === 'cancelado')) return;
    medida.error = e && e.tipo;
    medidas.push(medida);
    marcarNoEnviada(burbuja, true);
    fallo(e, () => enviar(entrada, burbuja));
  } finally {
    if (yo.viva) {
      yo.ctrl = null;
      ocupado(false);
    }
  }
}

function registrarMedida(medida, r) {
  Object.assign(medida, r._medidas || {});
  medida.transcripcion = r.transcripcion;
  medida.respuesta = r.respuesta_en;
  medida.correccion = r.correccion;
  medida.aclaracion = !!r.aclaracion;
  medida.emocion = r.emocion;
  medidas.push(medida);
  if (medida.tipo !== 'texto' && medida.tipo !== 'apertura') {
    const hasta = medida.colaMs;
    diag.registrar(`turno: Eva empezó a los ${hasta == null ? '?' : (hasta / 1000).toFixed(1)} s`, { detalle: `${medida.tipo === 'voz' ? 'por audio' : 'por texto reconocido'}, ${medida.modelo}, total ${(medida.totalMs / 1000).toFixed(1)} s${medida.parcial ? ', recuperado' : ''}` });
  }
}

function enviarTexto(t) {
  t = String(t || '').trim();
  if (!t) return;
  ui.textoEntrada.value = '';
  crecer(ui.textoEntrada);
  const corrigiendo = s && s.corrigiendo;
  if (s) s.corrigiendo = false;
  ui.textoEntrada.placeholder = 'Escribe en inglés…';
  // Una transcripción corregida a mano sigue contando como algo que dijiste (hablado).
  enviar(corrigiendo ? { texto: t, dicho: true, corregido: true } : { texto: t });
}

// ---------- Corregir o repetir lo que entendió el teléfono ----------
/** Guarda lo necesario para poder deshacer el turno entero (si el teléfono entendió mal). */
function fotoTurno(yo) {
  const d = db();
  return { turnos: yo.turnos.length, correcciones: yo.correcciones.length, vocabulario: yo.vocabulario.length, hablados: yo.hablados, audios: yo.audios.slice(), errores: JSON.stringify(d.errores), vocab: JSON.stringify(d.vocabulario), frasesDb: JSON.stringify(d.frases || []), frasesSesion: JSON.stringify(yo.frases) };
}

function accionesDicho(burbuja, entrada) {
  quitarAccionesDicho();
  const caja = h(
    'div',
    { class: 'acciones-dicho' },
    h('button', { type: 'button', class: 'btn-mini', id: 'corregir-dicho', onclick: () => deshacerDicho(burbuja, 'corregir', entrada) }, '✏️ Corregir'),
    h('button', { type: 'button', class: 'btn-mini', id: 'repetir-dicho', onclick: () => deshacerDicho(burbuja, 'repetir', entrada) }, '🔁 Repetir')
  );
  ui.lista.append(caja); // al final de la lista: debajo del último turno
  bajar();
}

function quitarAccionesDicho() {
  if (ui) for (const c of ui.lista.querySelectorAll('.acciones-dicho')) c.remove();
}

/** Borra el último turno (tuyo y la respuesta de Eva) como si no hubiera pasado, y deja corregir o repetir. */
function deshacerDicho(burbuja, modo, entrada) {
  const yo = s;
  if (!yo || !burbuja.isConnected || yo.grabando || yo.arrancando) return;
  const foto = burbuja._foto;
  if (yo.ctrl) {
    yo.ctrl.abort(); // si Eva aún pensaba, se corta la petición
    yo.ctrl = null;
    ocupado(false);
  }
  voz.callar();
  ocultarEstado();
  if (foto) {
    yo.turnos.length = Math.min(yo.turnos.length, foto.turnos);
    yo.correcciones.length = Math.min(yo.correcciones.length, foto.correcciones);
    yo.vocabulario.length = Math.min(yo.vocabulario.length, foto.vocabulario);
    yo.hablados = foto.hablados;
    yo.audios = foto.audios;
    const d = db();
    d.errores = JSON.parse(foto.errores);
    d.vocabulario = JSON.parse(foto.vocab);
    d.frases = JSON.parse(foto.frasesDb);
    yo.frases = JSON.parse(foto.frasesSesion);
    guardar();
  }
  // quita tu burbuja y todo lo que vino después (corrección y respuesta de Eva)
  let n = burbuja;
  while (n) {
    const sig = n.nextSibling;
    n.remove();
    n = sig;
  }
  ui.avatar.estado('reposo');
  diag.registrar(`turno: ${modo === 'corregir' ? 'corregido a mano' : 'repetido'}`);
  if (modo === 'corregir') {
    yo.corrigiendo = true;
    alternarTeclado(true);
    ui.textoEntrada.value = entrada.texto || '';
    ui.textoEntrada.placeholder = 'Corrige lo que dijiste y toca Enviar';
    crecer(ui.textoEntrada);
    ui.textoEntrada.focus();
    // cursor al final: desde ahí se puede tocar cualquier punto de la frase
    const n = ui.textoEntrada.value.length;
    try {
      ui.textoEntrada.setSelectionRange(n, n);
    } catch {}
  } else {
    tocarMic(); // en el mismo toque: iPhone solo abre el micrófono así
  }
}

// ---------- Micrófono ----------
function ponerMic(estado) {
  ui.mic.dataset.estado = estado;
  const grabando = estado === 'grabando';
  ui.mic.classList.toggle('grabando', grabando);
  ui.mic.innerHTML = grabando ? ICONO_STOP : ICONO_MIC;
  ui.mic.prepend(ui.nivel);
  ui.nivel.style.setProperty('--nivel', 0);
  ui.mic.setAttribute('aria-label', grabando ? 'Terminar de hablar' : 'Micrófono: toca para hablar');
  ui.micTxt.textContent = grabando ? 'Te escucho… toca para terminar' : estado === 'abriendo' ? 'Abriendo el micrófono…' : 'Toca para hablar';
}

function tocarMic() {
  if (!s) return;
  if (s.grabando) return pararMic('toque');
  if (s.ocupado || s.arrancando) return;
  if (!grab.soportado()) {
    diag.registrar('micro: no soportado');
    aviso('Este navegador no deja usar el micrófono. Usa «Teclear».');
    return alternarTeclado(true);
  }
  voz.desbloquear(false); // respaldo: si la voz aún no estaba desbloqueada, se hace en este toque
  voz.callar(); // si Eva estaba hablando, se calla para escucharte
  ocultarEstado();
  s.arrancando = true;
  ponerMic('abriendo');
  const yo = s;
  // Reconocimiento del aparato (texto → Eva responde en ~1 s). Si no hay o falla, se usa el audio.
  yo.reco = null;
  grab.sesionGrabar(); // antes del reconocimiento: con «playback» iOS no deja usar el micrófono
  if (db().ajustes.entradaVoz !== 'audio' && !yo.sinReco && reco.disponible()) {
    try {
      yo.reco = reco.escuchar({ onParcial: (t) => ui && yo.grabando && (ui.micTxt.textContent = t ? `«${t.slice(-40)}»` : 'Te escucho… toca para terminar') });
    } catch {
      yo.reco = null;
    }
  }
  grab
    .empezar({
      onNivel: (n) => {
        if (!ui) return;
        ui.nivel.style.setProperty('--nivel', n.toFixed(2));
        ui.avatar.nivel(n);
      },
      onSilencio: () => pararMic('silencio'),
      onTope: () => pararMic('tope'),
    })
    .then(() => {
      if (!yo.viva) return grab.cancelar();
      yo.arrancando = false;
      yo.grabando = true;
      ponerMic('grabando');
      ui.avatar.estado('escuchando');
    })
    .catch((e) => {
      yo.arrancando = false;
      if (yo.reco) (yo.reco.cancelar(), (yo.reco = null));
      if (!yo.viva) return;
      ponerMic('listo');
      diag.registrar('micro: no se pudo abrir', { error: e });
      const permiso = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError');
      aviso(
        permiso
          ? `Sin permiso para el micrófono (${e.name}). En iPhone: Ajustes › Apps › Safari › Micrófono › Permitir. Mientras, usa «Teclear».`
          : `No pude abrir el micrófono (${(e && e.name) || 'Error'}: ${(e && e.message) || ''}). Usa «Teclear».`,
        7000
      );
      alternarTeclado(true);
    });
}

async function pararMic(motivo) {
  if (!s || !s.grabando) return;
  const yo = s;
  const tFin = performance.now(); // desde aquí se mide la latencia
  yo.grabando = false;
  ponerMic('listo');
  ui.avatar.estado('reposo');
  const r = yo.reco;
  yo.reco = null;
  let res;
  let oido = null;
  try {
    [res, oido] = await Promise.all([grab.terminar(), r ? r.terminar() : Promise.resolve(null)]);
  } catch (e) {
    diag.registrar('micro: fallo al terminar', { error: e });
    return aviso(`No pude leer la grabación (${e.name}). Intenta otra vez.`);
  }
  if (!yo.viva) return;
  const pwa = window.matchMedia && matchMedia('(display-mode: standalone)').matches ? ' (app de inicio)' : '';
  if (oido && oido.texto) {
    yo.recoVacios = 0;
    diag.registrar(`turno: ruta = reconocimiento del teléfono${pwa}`, { detalle: `${oido.texto.split(/\s+/).length} palabras` });
  } else {
    const motivo = !r ? (yo.sinReco ? 'reconocimiento apagado en esta charla' : db().ajustes.entradaVoz === 'audio' ? 'Respuesta rápida apagada' : 'el navegador no tiene reconocimiento') : `el reconocimiento no entendió nada (${(oido && oido.error) || 'sin error'})`;
    diag.registrar(`turno: ruta = audio${pwa}`, { detalle: motivo });
    // En la app de inicio de iPhone el reconocimiento puede existir pero no funcionar: tras 2 fallos seguidos
    // (o un «no permitido») se apaga para esta charla y se evita esperarlo en cada turno.
    if (r && res.conVoz) {
      yo.recoVacios = (yo.recoVacios || 0) + 1;
      if (yo.recoVacios >= 2 || /not-allowed|service-not-allowed|audio-capture/.test((oido && oido.error) || '')) {
        yo.sinReco = true;
        diag.registrar('reconocimiento: apagado para esta charla', { detalle: `${yo.recoVacios} turno(s) sin texto${pwa}` });
      }
    }
  }
  diag.registrar(`micro: parado por ${motivo}`, { detalle: `${res.segundos.toFixed(1)} s, voz=${res.conVoz}` });
  if (!(oido && oido.texto) && (res.segundos < 0.5 || !res.conVoz)) {
    ui.avatar.emocion('duda');
    return aviso('No te escuché, intenta otra vez.');
  }
  if (oido && oido.texto) {
    // Texto reconocido en el aparato: la respuesta llega mucho antes. El audio se guarda para la pronunciación del resumen.
    return enviar({ texto: oido.texto, dicho: true, audioResumen: res.base64, tFin, segundos: res.segundos });
  }
  enviar({ audio: res.base64, tFin, segundos: res.segundos });
}

// ---------- Terminar ----------
function nivelDeTurnos(turnos) {
  const nums = turnos.filter((t) => t.quien === 'yo' && t.nivel).map((t) => NIVELES.indexOf(t.nivel)).sort((a, b) => a - b);
  return nums.length ? NIVELES[nums[Math.floor((nums.length - 1) / 2)]] : null; // mediana baja
}

async function terminar() {
  if (!s) return;
  const yo = s;
  if (yo.grabando || yo.arrancando) {
    grab.cancelar();
    yo.grabando = false;
    yo.arrancando = false;
    ponerMic('listo');
  }
  voz.callar();
  ui.avatar.gesto('despedirse');
  if (!yo.turnos.some((t) => t.quien === 'yo')) {
    salirDeCharla();
    return ir('#/inicio');
  }
  if (yo.ocupado) return;
  ocupado(true);
  ui.avatar.estado('pensando');
  mostrarEstado('Preparando tu resumen…');
  let res;
  const ctrl = (yo.ctrl = new AbortController());
  try {
    res = await gemini.resumir(yo, { onEspera: mostrarEspera, senal: ctrl.signal });
  } catch (e) {
    if (!yo.viva) return;
    diag.registrar('resumen: falló, se usa el local', { error: e });
    // Sin resumen de la IA: se arma con lo que ya tenemos, sin otra petición.
    res = {
      logros: [`Hiciste ${yo.turnos.filter((t) => t.quien === 'yo').length} turnos en inglés.`],
      errores: yo.correcciones.map((c) => ({ dijiste: c.dijiste, mejor: c.mejor, por_que: c.por_que })),
      palabras: yo.vocabulario.map((v) => ({ en: v.en, es: v.es })),
      temas: [],
      nivel_sesion: nivelDeTurnos(yo.turnos),
      motivo: 'Calculado con el nivel de cada turno.',
      animo: 'No se pudo pedir el resumen a Eva; este es el resumen guardado en tu dispositivo.',
    };
  }
  if (!yo.viva) return;
  const mios = yo.turnos.filter((t) => t.quien === 'yo');
  const segundos = Math.round((Date.now() - yo.inicio) / 1000);
  const categorias = {};
  for (const c of yo.correcciones) categorias[c.categoria] = (categorias[c.categoria] || 0) + 1;
  const registro = {
    inicio: new Date(yo.inicio).toISOString(),
    segundos,
    minutos: Math.round(segundos / 60),
    tipo: yo.escenario === 'libre' ? 'libre' : 'roleplay',
    escenario: yo.escenario,
    turnos: mios.length,
    hablados: yo.hablados,
    nivel_sesion: res.nivel_sesion || null,
    categorias,
    palabrasPromedio: +(mios.reduce((t, x) => t + String(x.texto).split(/\s+/).filter(Boolean).length, 0) / Math.max(1, mios.length)).toFixed(1),
    resumen: res,
    frases: frases.resumenSesion(yo),
  };
  guardarSesion(registro);
  registrarPronunciacion(res.pronunciacion || []);
  guardarAnecdotas(res.anecdotas_eva || []);
  actualizarAprendizaje(yo, res);
  const nivel = registrarNivelSesion(res.nivel_sesion, yo.hablados);
  ultimoResumen = { ...registro, correcciones: yo.correcciones, subida: nivel.subio ? { ...nivel, motivo: res.motivo } : null };
  salirDeCharla();
  ir(nivel.subio ? '#/nivel' : '#/resumen');
}

// ---------- Pintar ----------
function burbujaEva() {
  const escuchar = h('button', { class: 'btn btn-principal btn-escuchar', hidden: true }, '🔊 Toca para escuchar a Eva');
  const burbuja = h('div', { class: 'burbuja eva-dice' }, h('div', { class: 'texto' }, ''), escuchar);
  return { burbuja, escuchar };
}

function completarBurbujaEva(burbuja, escuchar, r, cola) {
  burbuja.querySelector('.texto').textContent = r.respuesta_en;
  const trad = h('div', { class: 'traduccion' }, r.respuesta_es);
  const verTrad = db().ajustes.traduccion !== false;
  trad.hidden = !verTrad || !r.respuesta_es;
  const btnTrad = h('button', { class: 'btn-mini', 'aria-label': 'Mostrar u ocultar traducción' }, verTrad ? 'Ocultar traducción' : 'Traducir');
  btnTrad.addEventListener('click', () => {
    trad.hidden = !trad.hidden;
    btnTrad.textContent = trad.hidden ? 'Traducir' : 'Ocultar traducción';
  });
  const decir = () => {
    escuchar.hidden = true;
    voz.hablar(r.respuesta_en, {
      onInicio: () => ui && ui.avatar.estado('hablando'),
      onFin: () => ui && s && !s.grabando && ui.avatar.estado('reposo'),
      onBloqueada: () => {
        escuchar.hidden = false;
        bajar();
      },
    });
  };
  escuchar.onclick = () => {
    voz.desbloquear(false);
    decir(); // dentro del toque: iPhone deja hablar
  };
  burbuja.querySelector('.texto').after(trad);
  burbuja.append(h('div', { class: 'acciones' }, h('button', { class: 'btn-mini', 'aria-label': 'Escuchar otra vez', onclick: decir }, '🔊'), btnTrad));
  if (ui) ui.avatar.emocion(r.emocion);
  bajar();
}

/** Gesto de Eva según lo que pasó en el turno (además de la cara que eligió Gemini). */
function reaccionar(r, celebrar) {
  if (!ui) return;
  const a = ui.avatar;
  if (celebrar) return a.gesto('celebrar');
  if (r.correccion || r.aclaracion) return a.gesto('duda');
  if (r.emocion === 'risa') return a.gesto('reir');
  if (r.emocion === 'sorprendida') return a.gesto('sorpresa');
  if (r.emocion === 'celebrando') return a.gesto('pulgar');
  a.gesto(Math.random() < 0.6 ? 'asentir' : 'pulgar');
}

/** Tarjeta de la frase del día (nueva) o de la que toca repasar. */
function tarjetaFrase(f, tipo) {
  return h(
    'div',
    { class: 'frase-dia', dataset: { en: String(f.en).toLowerCase() } },
    h('span', { class: 'fd-etq' }, tipo === 'repaso' ? '🔁 Repaso de hoy' : '✨ Frase del día'),
    h('span', { class: 'fd-en' }, f.en),
    h('span', {}, [f.es, f.explicacion].filter(Boolean).join(' · ')),
    f.ejemplo && h('span', { class: 'fd-ej' }, f.ejemplo),
    h('button', { class: 'btn-mini', 'aria-label': `Escuchar ${f.en}`, onclick: () => voz.hablar(f.ejemplo || f.en) }, '🔊')
  );
}

function agregarMiBurbuja(texto) {
  const b = h('div', { class: 'burbuja yo-digo' }, h('div', { class: 'texto' }, texto));
  ui.lista.append(b);
  bajar();
  return b;
}

function marcarNoEnviada(burbuja, si) {
  burbuja.classList.toggle('fallida', si);
  const ya = burbuja.querySelector('.no-enviada');
  if (si && !ya) burbuja.append(h('small', { class: 'no-enviada' }, '⚠ No enviada'));
  if (!si && ya) ya.remove();
}

function tarjetaQuickFix(c) {
  return h(
    'div',
    { class: 'quickfix' },
    h('div', {}, h('span', { class: 'qf-etq' }, 'Dijiste'), h('span', { class: 'tachado' }, c.dijiste)),
    h('div', {}, h('span', { class: 'qf-etq' }, 'Mejor'), h('span', { class: 'bien' }, c.mejor)),
    h('div', {}, h('span', { class: 'qf-etq' }, 'Por qué'), h('span', {}, c.por_que))
  );
}

function pintarSugerencias(lista) {
  ui.sugerencias.replaceChildren(
    h('small', { class: 'suave' }, 'Toca una frase para decirla:'),
    ...(lista || []).map((f) => h('button', { class: 'sugerencia', onclick: () => enviarTexto(f) }, f))
  );
}

function alternarSugerencias() {
  const ultima = [...s.turnos].reverse().find((t) => t.quien === 'eva');
  if (!ultima || !ultima.sugerencias || !ultima.sugerencias.length) return aviso('Todavía no hay sugerencias.');
  ui.sugerencias.hidden = !ui.sugerencias.hidden;
  bajar();
}

function alternarTeclado(forzar) {
  ui.filaTexto.hidden = forzar === true ? false : !ui.filaTexto.hidden;
  if (!ui.filaTexto.hidden) {
    crecer(ui.textoEntrada);
    ui.textoEntrada.focus();
  }
}

/** El cuadro crece con el contenido (hasta ~5 líneas; después hace scroll por dentro). */
function crecer(el) {
  if (!el) return;
  el.style.height = 'auto';
  const max = Math.round(window.innerHeight * 0.3);
  el.style.height = `${Math.min(el.scrollHeight + 2, max)}px`;
  el.style.overflowY = el.scrollHeight + 2 > max ? 'auto' : 'hidden';
}

/**
 * iPhone: el teclado tapa la parte de abajo y 100dvh no se encoge. Se ajusta la pantalla de la charla
 * a la zona visible (visualViewport) para que el cuadro y «Enviar» queden siempre a la vista.
 */
function ajustarTeclado() {
  const vv = window.visualViewport;
  const pantalla = document.querySelector('.pantalla.charla');
  if (!pantalla) return;
  if (!vv) return ui && ui.filaTexto.scrollIntoView({ block: 'end' });
  const tapado = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
  pantalla.style.height = tapado > 80 ? `${Math.round(vv.height)}px` : '';
  pantalla.style.transform = tapado > 80 && vv.offsetTop ? `translateY(${Math.round(vv.offsetTop)}px)` : '';
  if (tapado > 80) bajar();
}
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', ajustarTeclado);
  window.visualViewport.addEventListener('scroll', ajustarTeclado);
}

function ocupado(v) {
  if (!s) return;
  s.ocupado = v;
  ui.mic.disabled = v;
  ui.mic.classList.toggle('ocupado', v);
  for (const b of ui.sugerencias.querySelectorAll('button')) b.disabled = v;
  if (!v && ui.estado.dataset.tipo === 'info') ocultarEstado();
}

function mostrarEstado(txt, tipo = 'info', accion) {
  ui.estado.hidden = false;
  ui.estado.dataset.tipo = tipo;
  ui.estado.replaceChildren(h('span', {}, txt), accion || '');
}

function mostrarEspera(txt) {
  mostrarEstado(txt, 'espera');
}

function ocultarEstado() {
  if (!ui) return;
  ui.estado.hidden = true;
  ui.estado.dataset.tipo = '';
  ui.estado.replaceChildren();
}

function fallo(e, reintentar) {
  ui.avatar.estado('reposo');
  ui.avatar.emocion('duda');
  diag.registrar('charla: error', { error: e });
  if (e && e.tipo === 'clave') {
    aviso(e.message, 6000);
    salirDeCharla();
    return ir('#/perfil/ajustes');
  }
  const btn = h('button', { class: 'btn btn-secundario btn-chico', id: 'reintentar' }, 'Reintentar');
  btn.addEventListener('click', () => {
    ocultarEstado();
    reintentar();
  });
  const mensaje = (e && e.message) || 'Algo falló.';
  mostrarEstado(e instanceof gemini.ErrorGemini ? mensaje : `${mensaje} [${(e && e.name) || 'Error'}]`, 'error', btn);
}

function bajar() {
  requestAnimationFrame(() => ui && ui.lista.lastElementChild && ui.lista.lastElementChild.scrollIntoView({ block: 'end', behavior: 'smooth' }));
}
