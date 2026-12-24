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
import { db, guardar, registrarError, registrarVocabulario, registrarPronunciacion, guardarSesion, actualizarSesion, NIVELES } from '../store.js';
import * as gemini from '../gemini.js';
import * as grab from '../grabadora.js';
import * as voz from '../voz.js';
import * as diag from '../diag.js';
import { crearAvatar } from '../avatar.js';
import { actualizarAprendizaje } from '../aprendizaje.js';
import { apuntarDichas } from '../lista-palabras.js';
import { ficha, apuntarCorreccion, apuntarCharla } from '../alumno.js';
import { tutora, tutoraId, frase as fraseTutora } from '../tutoras.js';
import * as repeticion from '../repeticion.js';
import { asignarTiempos } from '../tts-edge.js';
import * as reco from '../reconocimiento.js';
import * as frases from '../frases.js';
import { cambioPorSonido } from '../homofonos.js';
import { BANCO as CALMA, BANCO_ES as CALMA_ES, peligro } from '../serio.js';
import { ponerAyuda } from '../ayuda.js';
import { ir } from '../app.js';
import { icono } from '../iconos.js';
import * as fluidez from '../fluidez.js';
import { paraPracticar } from '../pronunciacion.js';
import { pronunciacionDe, botonEscucharme } from '../ui-pronunciacion.js';
import * as peldano from '../peldano.js';
import * as oirPrimero from '../oir-primero.js';
import { idiomaDe } from '../idioma.js';
import { norm, modoDemo } from '../store.js';
import { vibrar } from '../movimiento.js';
import { fraseCompleta, PAUSA_LISTA_MS } from '../fin-de-frase.js';
import { segundosContados, quitarFiesta } from '../practica.js';

let s = null; // sesión en curso
let ui = null;
export let ultimoResumen = null;
/** Sesión en curso (solo lectura; la usan las pruebas automáticas para revisar el historial). */
export const sesionActual = () => s;

const ICONO_MIC = '<svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><rect x="9" y="2.5" width="6" height="12" rx="3" fill="currentColor"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const ICONO_STOP = '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor"/></svg>';

/** Medidas de cada turno (para Diagnóstico y para las pruebas de latencia). */
export const medidas = (window.__hiMedidas = window.__hiMedidas || []);

export function charla(param = '') {
  salirDeCharla();
  const [id, modo] = String(param).split('/');
  const callada = modo === 'callada'; // sin micrófono y sin voz: se escribe (práctica en silencio)
  voz.enmudecer(callada && !db().ajustes.audifonos);
  const esc = escenario(id);
  // Fase 1.5: tutora de esta charla (Eva o Zuri), repeticiones acertadas («corregiste N errores en vivo») y la frase
  // que toca repetir («Say it: …»), que se revisa en el teléfono sin pedir nada a Gemini.
  s = { escenario: esc.id, inicio: Date.now(), t0: segundosContados(), cerrando: false, terminando: false, registro: null, pendiente: null, turnos: [], correcciones: [], vocabulario: [], audios: [], frases: frases.iniciarSesion(), ocupado: false, grabando: false, arrancando: false, viva: true, hablados: 0, ctrl: null, tutora: tutoraId(), corregidasVivo: 0, esperaRepetir: null, practicar: [] };
  // Fase 2B: peldaño de español de esta charla («Más español» lo baja solo aquí) y lo que se mide para subir.
  s.peldano = s.peldanoInicial = peldano.actual();
  s.traducir = 0; // toques de «Traducir» que muestran la traducción
  s.traducirAuto = 0; // respuestas con la traducción visible sin tocar nada (ajuste «Mostrar siempre»)
  s.masEspanol = 0;
  s.avisoIdioma = false;
  s.erroresAntes = new Set(db().errores.map((e) => `${norm(e.categoria)}|${norm(e.mejor)}`));
  // Si la voz de Google falla, Eva sigue con la del teléfono y se avisa una vez por charla.
  voz.alUsarRespaldo((txt) => {
    if (!s || s.avisoRespaldo) return;
    s.avisoRespaldo = true;
    aviso(txt, 8000);
  });
  const avatar = crearAvatar('escena', s.tutora);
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
      // Fase 1.6: como una videollamada de iPhone: cerrar a la izquierda, título al centro, sonido a la derecha.
      h('button', { class: 'btn-redondo', onclick: terminar, id: 'terminar', 'aria-label': 'Terminar la charla y ver el resumen' }, icono('cerrar')),
      h('div', { class: 'titulo-charla' }, h('strong', {}, esc.nombre), h('small', { class: 'objetivo' }, esc.objetivo)),
      h('div', { class: 'barra-acciones' }, (ui.btnVideo = h('button', { class: 'btn-redondo', id: 'modo-video', onclick: () => modoVideo(!vista.classList.contains('video')), 'aria-label': 'Modo videollamada', 'aria-pressed': 'false' }, icono('video'))), !voz.estaMuda() && (ui.btnOir = h('button', { class: 'btn-redondo', id: 'oir-primero', onclick: () => ponerOirPrimero(!oirPrimero.encendido()), 'aria-label': 'Oír primero: el texto sale después de la voz', 'aria-pressed': String(oirPrimero.encendido()) }, icono('comprension'))), h('button', { class: 'btn-redondo', id: 'no-oigo', onclick: panelNoOigo, 'aria-label': 'No oigo a la tutora' }, icono('sonido')))
    ),
    escenaCompacta(avatar),
    (ui.asa = h('button', { type: 'button', class: 'asa-panel', id: 'asa-panel', 'aria-expanded': 'true', onclick: () => panelVideo(vista.classList.contains('panel-bajado')) }, '')),
    ui.lista,
    h(
      'div',
      { class: 'controles' },
      ui.estado,
      ui.sugerencias,
      ui.filaTexto,
      (ui.masEspanol = h('button', { type: 'button', class: 'btn-mini btn-mas-espanol', id: 'mas-espanol', onclick: masEspanol, hidden: s.peldano <= 1 }, 'Más español, por favor')),
      h(
        'div',
        { class: 'fila-controles' },
        h('button', { class: 'btn-lateral', id: 'teclear', onclick: alternarTeclado }, icono('teclado'), h('small', {}, 'Teclear')),
        h('div', { class: 'mic-caja' }, ui.mic, ui.micTxt),
        h('button', { class: 'btn-lateral', id: 'inspirame', onclick: alternarSugerencias }, icono('idea'), h('small', {}, 'Inspírame'))
      )
    )
  );
  // Aviso de sonido: solo en la primera charla del día (la web no puede saber si está el modo Dormir).
  if (callada) {
    vista.classList.add('callada');
    ui.filaTexto.hidden = false;
  } else if (db().ajustes.avisoSonidoDia !== hoyLocal()) {
    db().ajustes.avisoSonidoDia = hoyLocal();
    guardar();
    ui.lista.append(avisoSonido());
  }
  ui.vista = vista;
  prepararVideo(vista);
  setTimeout(abrir, 0);
  setTimeout(() => ui && ui.avatar.gesto('saludar'), 250);
  return vista;
}

/** Fase 8C: enciende o apaga «Oír primero» sin salir de la charla. Si había texto tapado y lo apagas, sale ya. */
function ponerOirPrimero(si, avisar = true) {
  oirPrimero.poner(si);
  ui.btnOir.setAttribute('aria-pressed', String(si));
  if (!si) document.getElementById('ver-texto')?.click();
  if (avisar) aviso(si ? 'Oír primero: el texto sale cuando termina la voz.' : 'El texto vuelve a salir a la vez que la voz.');
}

// ---------- Fase 3C: modo videollamada ----------
// La tutora grande arriba con lo que dice como subtítulo encima; la conversación pasa a un panel abajo que se baja
// con el asa. Se recuerda en Ajustes. Cuando llega algo que hay que ver (una corrección, tu frase en colores, un
// aviso), el panel se sube solo para no esconderlo.
function prepararVideo(vista) {
  ui.subtitulo = h('div', { class: 'subtitulo-video', 'aria-hidden': 'true' });
  vista.querySelector('.escena').append(ui.subtitulo);
  const lista = ui.lista;
  // Solo trabaja con el modo encendido, y como mucho una vez por cuadro (antes corría con cada palabra de cada charla).
  let pedido = 0;
  let juntos = [];
  const alCambiar = (cambios) => {
    if (!vista.classList.contains('video')) return;
    juntos.push(...cambios);
    pedido = pedido || requestAnimationFrame(() => ((pedido = 0), actualizar(juntos.splice(0))));
  };
  const actualizar = (ui.actualizarVideo = (cambios) => {
    if (!ui || ui.vista !== vista) return;
    const ultimas = lista.querySelectorAll('.eva-dice .texto');
    const ult = ultimas.length && !lista.querySelector('.tapada') ? ultimas[ultimas.length - 1] : null; // tapada: el subtítulo tampoco la cuenta
    // Cada párrafo de la burbuja (reacción, tu frase, el porqué, «Say it») va separado por un espacio.
    const t = !ult ? '' : (ult.children.length ? [...ult.childNodes].map((n) => n.textContent.trim()).filter(Boolean).join(' ') : ult.textContent).replace(/\s+/g, ' ').trim();
    if (ui.subtitulo.textContent !== t) ui.subtitulo.textContent = t;
    const n = lista.querySelectorAll('.burbuja').length;
    ui.asa.textContent = vista.classList.contains('panel-bajado') ? `Ver la conversación (${n})` : 'Bajar la conversación';
    if (!cambios || !vista.classList.contains('panel-bajado')) return;
    const importa = (el) => el.nodeType === 1 && (/\b(formula|quickfix|caja-pron|aclaracion-local|frase-dia|tarjeta-peldano)\b/.test(el.className) || (el.classList.contains('btn-escuchar') && !el.hidden));
    for (const c of cambios) if ((c.type === 'attributes' && importa(c.target)) || [...c.addedNodes].some(importa)) return panelVideo(true);
  });
  ui.observador = new MutationObserver(alCambiar);
  ui.observador.observe(lista, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden'] });
  modoVideo(!!db().ajustes.modoVideo, false);
}

function modoVideo(on, guardarlo = true) {
  if (!ui || !ui.vista) return;
  ui.vista.classList.toggle('video', on);
  ui.btnVideo.setAttribute('aria-pressed', String(on));
  if (!on) ui.vista.classList.remove('panel-bajado');
  else ui.actualizarVideo();
  if (guardarlo) {
    db().ajustes.modoVideo = on;
    guardar();
    diag.registrar(`charla: modo videollamada ${on ? 'encendido' : 'apagado'}`);
  }
  panelVideo(true);
}

/** Sube (true) o baja (false) el panel de la conversación en el modo videollamada. */
function panelVideo(abierto) {
  if (!ui || !ui.vista) return;
  ui.vista.classList.toggle('panel-bajado', !abierto && ui.vista.classList.contains('video'));
  ui.asa.setAttribute('aria-expanded', String(!ui.vista.classList.contains('panel-bajado')));
  ui.asa.textContent = ui.vista.classList.contains('panel-bajado') ? `Ver la conversación (${ui.lista.querySelectorAll('.burbuja').length})` : 'Bajar la conversación';
  if (abierto) bajar();
}

/** Eva pequeña arriba para dejar sitio al historial; al tocarla crece (y vuelve a encogerse con otro toque). */
function escenaCompacta(avatar) {
  const escena = h('div', { class: 'escena compacta', role: 'button', tabindex: '0', 'aria-label': `Agrandar o achicar a ${tutora().NOMBRE}` }, avatar.el);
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
  const t = h('div', { class: 'aviso-sonido', role: 'note' }, h('span', {}, `¿No oyes a ${tutora().NOMBRE}? Revisa el modo silencio, el volumen y el Enfoque (Dormir).`), h('button', { class: 'btn-mini', onclick: () => panelNoOigo() }, 'Ver pasos'), h('button', { class: 'btn-mini', 'aria-label': 'Cerrar aviso', onclick: () => t.remove() }, '✕'));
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
    { class: 'panel-no-oigo', role: 'dialog', 'aria-label': `No oigo a ${tutora().NOMBRE}` },
    h('strong', {}, `¿No oyes a ${tutora().NOMBRE}? Prueba en este orden:`),
    h(
      'ol',
      {},
      h('li', {}, `Sube el volumen con los botones del lado del iPhone mientras ${tutora().NOMBRE} habla.`),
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
            onInicio: () => (estadoPrueba.textContent = `${tutora().NOMBRE} está hablando: ¿la oyes?`),
            onFin: () => (estadoPrueba.textContent = 'Terminó. Si no se oyó, revisa los pasos de arriba.'),
            onBloqueada: () => (estadoPrueba.textContent = 'El teléfono no dejó sonar la voz. Vuelve a tocar «Probar sonido».'),
          });
          diag.registrar(`sonido: prueba desde «No oigo a Eva» (audioSession=${sesion}, motor=${voz.motorActivo()})`);
        },
      }, 'Probar sonido'),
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

/** Fase 2A (solo lectura): ¿hay un turno en curso? (grabando, abriendo o cerrando el micrófono, o esperando a la tutora) */
export const charlaOcupada = () => !!(s && (s.grabando || s.arrancando || s.cerrando || s.ocupado));

export function salirDeCharla() {
  if (!s) return;
  if (!s.registrada) guardarBorrador(s); // si sales sin tocar la X, lo que practicaste no se pierde
  s.viva = false;
  if (s.ctrl) s.ctrl.abort(); // corta la petición en curso (volver atrás a mitad del turno)
  if (s.grabando || s.arrancando) grab.cancelar();
  if (s.reco) s.reco.cancelar();
  clearInterval(s.vigia);
  clearInterval(s.pronto);
  voz.callar();
  ui && ui.avatar.destruir();
  if (ui && ui.observador) ui.observador.disconnect(); // fase 3C
  s = null;
}

// ---------- Respuesta de Eva (en streaming) ----------
/**
 * Prepara lo necesario para recibir una respuesta: cola de voz y burbuja que se llena al llegar
 * las frases. Devuelve los callbacks para gemini y funciones para cerrar o deshacer.
 */
function respuestaEnCurso(medida, ctx = {}) {
  const yo = s; // si sales de la charla a mitad de respuesta, lo que llegue tarde no se pinta en la siguiente
  let burbuja = null;
  let escuchar = null;
  const segs = []; // trozos de texto en el mismo orden que la cola de voz (fase 1.5: se revelan al ritmo de la voz)
  // Con una voz de audio (Edge) el texto aparece palabra por palabra; con la voz del teléfono sale entero, como antes.
  const sincronizar = voz.motorActivo() !== 'sistema' && !voz.estaMuda();
  let bucle = null; // corrección que se practica en este turno (fórmula «dilo»)
  let aclaracionLocal = null;
  let reto = null;
  // Fase 2B: la regla del peldaño se aplica en el teléfono a cada frase que llega (ver peldano.js).
  const filtro = new peldano.FiltroIdioma(yo ? yo.peldano : peldano.actual());
  const dichas = []; // frases de «respuesta_en» que sí se dijeron (para el historial y la medida)
  // Fase 8C: con «Oír primero», en la lista va una burbuja tapada; la de verdad espera fuera de la página.
  const oir = oirPrimero.encendido() && !voz.estaMuda();
  let tapa = null;
  const alVerse = []; // lo que daría pistas del texto (la frase del día) sale con él
  const destapar = () => {
    if (!tapa) return;
    tapa.replaceWith(burbuja);
    tapa = null;
    for (const f of alVerse.splice(0)) f();
    bajar();
  };
  const revelarTodo = () => (segs.forEach(mostrarSeg), destapar());
  const dicho = []; // [texto, idioma] de cada trozo, para «Otra vez»
  let cerrada = false;
  let repite = false;
  const cerrar = () => ((cerrada = true), cola.cerrar());
  const otraVez = () => {
    repite = true; // callar para empezar de nuevo no es haber terminado
    cola.callar();
    repite = false;
    cola = abrirCola();
    for (const d of dicho) cola.agregar(...d);
    if (cerrada) cola.cerrar();
  };
  const abrirCola = () => new voz.Cola({
    onInicio: (info) => {
      if (medida && medida.vozMs === undefined) medida.vozMs = Math.round(performance.now() - medida.t0);
      ui && ui.avatar.estado('hablando', info);
    },
    onNivel: (n) => ui && ui.avatar.nivelVoz(n),
    onFin: () => {
      if (repite) return;
      revelarTodo();
      ui && s && !s.grabando && ui.avatar.estado('reposo');
    },
    onBloqueada: () => {
      revelarTodo();
      if (escuchar) escuchar.hidden = false;
      bajar();
    },
    onFrase: (info) => {
      revelarSeg(segs[info.indice], info);
      if (ui && ui.avatar.frase) ui.avatar.frase(info); // fase 2C: Zuri mueve la boca con los tiempos de cada palabra
    },
    onFraseFin: (i) => mostrarSeg(segs[i]),
  });
  let cola = abrirCola();
  const asegurarBurbuja = () => {
    if (!burbuja) {
      quitarEscribiendo();
      ({ burbuja, escuchar } = burbujaEva());
      ui.lista.append(oir ? (tapa = oirPrimero.tapada(tutora(yo.tutora).NOMBRE, revelarTodo, otraVez)) : burbuja);
    }
    return burbuja;
  };
  /** Pinta un trozo en la burbuja (o en «donde») y lo manda a la cola de voz. */
  const decir = (texto, donde, opciones = {}) => {
    texto = String(texto || '').trim();
    if (!texto) return;
    if (medida && medida.colaMs === undefined) medida.colaMs = Math.round(performance.now() - medida.t0);
    asegurarBurbuja();
    const seg = segmento(texto, { oculto: sincronizar, ...opciones });
    const caja = donde || burbuja.querySelector('.texto');
    if (caja.childNodes.length) caja.append(' ');
    caja.append(seg);
    segs.push(seg);
    // Si la voz tarda más de 0,9 s en arrancar, el texto sale ya: se lee mientras llega el sonido.
    // Con «Oír primero», si la voz solo tarda se la espera; si ya falló, el texto sale.
    const mirar = () => {
      if (cola.empezo || !yo || !yo.viva) return;
      if (tapa && cola.motor !== 'sistema' && !cola.avisada) return void setTimeout(mirar, 200);
      revelarTodo();
    };
    if ((sincronizar || oir) && segs.length === 1) setTimeout(mirar, oir ? 800 : 900);
    dicho.push([texto, opciones.idioma || idiomaDe(texto)]);
    cola.agregar(...dicho.at(-1)); // fase 2B: cada trozo suena en su idioma
    bajar();
  };
  const onCabecera = (c) => {
    if (!yo || !yo.viva || !ui || !c || c.aclaracion) return;
    if (c.correccion) {
      // Arreglo de la 1.4: si la «corrección» solo cambia una palabra que suena igual, no se dice en voz alta.
      const son = ctx.hablado && !ctx.corregido ? cambioPorSonido(c.correccion.dijiste, c.correccion.modelo) : null;
      if (son) {
        aclaracionLocal = son;
        return;
      }
      if (!practicar(c.correccion)) return;
      bucle = armarFormula(yo, c.correccion, c.broma, c.serio);
      destello('rojo');
      ui.avatar.gesto(c.serio ? 'asentir' : yo.tutora === 'zuri' ? 'ceja' : 'duda');
      const b = asegurarBurbuja();
      b.classList.add('formula');
      const t = b.querySelector('.texto');
      const linea = (clase) => t.appendChild(h('p', { class: clase }));
      const l1 = linea('f-reac');
      decir(bucle.reaccion, l1);
      if (bucle.broma) decir(bucle.broma, l1);
      const l2 = linea('f-eco');
      decir(bucle.dijiste, l2, { pista: bucle.pista });
      if (bucle.ecoPista) decir(bucle.ecoPista, l2, { pista: bucle.pista });
      const lp = linea('f-porque');
      decir(bucle.porque, lp, { idioma: bucle.porqueIdioma });
      if (bucle.clave) decir(bucle.clave, lp, { idioma: 'es' }); // peldaño 4: la palabra clave en español
      const ld = linea('f-dilo');
      for (const x of bucle.dilo) decir(x.t, ld, { idioma: x.idioma });
    } else if (c.reto) {
      reto = c.reto.replace(/[.!?]*$/, '.');
      const b = asegurarBurbuja();
      const l = b.querySelector('.texto').appendChild(h('p', { class: 'f-reto' }, icono('objetivo')));
      decir(reto, l);
    }
  };
  const onFrase = (f) => {
    if (!yo || !yo.viva || !ui || bucle) return; // en el bucle, la respuesta se guarda para después de repetir
    const r = filtro.frase(f);
    if (!r.ok) return diag.registrar(`peldaño ${filtro.n}: no se dice una frase en español («${f.slice(0, 40)}»)`);
    dichas.push(f);
    decir(f, null, { idioma: r.idioma });
  };
  const onEmocion = (e) => ui && ui.avatar.emocion(e);
  return {
    opc: { onFrase, onEmocion, onCabecera },
    get bucle() {
      return bucle;
    },
    get aclaracionLocal() {
      return aclaracionLocal;
    },
    get reto() {
      return reto;
    },
    /** Fase 8C: ahora, o cuando se vea el texto si está tapado. */
    cuandoSeVea: (f) => (tapa ? alVerse.push(f) : f()),
    /** Fase 2B: lo que dice la app por su cuenta (anuncio de peldaño, «Más español»), sin filtro. */
    decirApp(texto, idioma) {
      decir(texto, null, { idioma });
    },
    /**
     * ensenanza: frase del día que Eva dice justo después de su respuesta (solo si el turno no trae corrección).
     * Devuelve lo que de verdad se dijo de «respuesta_en» (con la regla del peldaño aplicada).
     */
    terminar(r, ensenanza) {
      if (!yo || !yo.viva || !ui) return r.respuesta_en;
      asegurarBurbuja();
      if (bucle) {
        completarBurbujaEva(burbuja, escuchar, { respuesta_en: bucle.vozTexto, respuesta_es: '', emocion: r.emocion }, cola);
        cerrar();
        return bucle.vozTexto;
      }
      if (!dichas.length) for (const f of voz.frases(r.respuesta_en)) onFrase(f); // llegó sin frases sueltas
      const extra = filtro.complemento(r.respuesta_es); // peldaño 1 sin español: la pregunta en español
      if (extra) {
        dichas.push(extra);
        decir(extra, null, { idioma: 'es' });
      }
      const ens = peldano.ensenanzaDe(yo.peldano, ensenanza); // fase 2B: en español en los peldaños 1-2
      if (ens) for (const f of voz.frases(ens)) decir(f);
      const dicha = dichas.join(' ');
      const completa = {
        ...r,
        respuesta_en: [reto, dicha, ens].filter(Boolean).join(' '),
        respuesta_es: [r.respuesta_es, ensenanza && ensenanza.ensenanza_es].filter(Boolean).join(' '),
      };
      completarBurbujaEva(burbuja, escuchar, completa, cola);
      cerrar();
      return dicha;
    },
    deshacer() {
      quitarEscribiendo();
      cola.callar();
      if (burbuja) burbuja.remove();
    },
  };
}

/** ¿Se practica esta corrección con el bucle «dilo»? Según cómo eligió que le corrijan. */
/**
 * Lo que la tutora pregunta después de que repitas bien. Gemini a veces deja en «siguiente» la frase
 * corregida o mete la corrección en «respuesta_en»: entonces se usa la otra, o una pregunta del banco.
 */
function elegirSiguiente(r, idTutora) {
  const c = r.correccion || {};
  const n = (x) => repeticion.palabras(x).join(' ');
  const limpia = (x) => {
    if (!x || !/\?/.test(x) || /say it|not quite|so close/i.test(x)) return false;
    const t = n(x);
    return ![c.modelo, c.dijiste].some((y) => y && n(y).length > 6 && t.includes(n(y)));
  };
  if (limpia(r.siguiente)) return { siguiente: r.siguiente, siguienteEs: r.siguiente === r.respuesta_en ? r.respuesta_es : '' };
  if (limpia(r.respuesta_en)) return { siguiente: r.respuesta_en, siguienteEs: r.respuesta_es };
  return { siguiente: r.serio ? calma('sigue') : fraseTutora(idTutora, 'sigue'), siguienteEs: '' };
}

function practicar(c) {
  const modo = db().perfil && db().perfil.correccion;
  return !modo || modo === 'momento' || (modo === 'importantes' && c.importancia === 'alta');
}

const mayus = (t) => String(t || '').replace(/^./, (x) => x.toUpperCase());
/** Fase 8B: en un turno serio la app no bromea ni celebra a gritos: frases tranquilas, iguales para las dos tutoras. */
const calma = (tipo, banco = CALMA) => banco[tipo][Math.floor(Math.random() * banco[tipo].length)];
/** Lo que dice la app en español en el peldaño 1; en los demás, null (la tutora usa su frase en inglés). */
const enEspanol = (yo, tipo, serio, nivel) => peldano.fraseBanco(yo.peldano, tipo, nivel) && (serio ? calma(tipo, CALMA_ES) : peldano.fraseBanco(yo.peldano, tipo, nivel));

/**
 * Fase 1.5: lo que la tutora dice en voz alta al corregir, en el orden de la fórmula:
 * 1) reacción según el nivel (+ broma de Zuri) → 2) eco de tu frase con la pista → 3) el porqué en español →
 * 4) «Say it: <frase correcta>». Las frases de la reacción salen del banco local de la tutora.
 */
function armarFormula(yo, c, broma, serio) {
  const pistaEnFrase = c.pista && repeticion.palabras(c.dijiste).join(' ').includes(repeticion.palabras(c.pista).join(' '));
  // Fase 2B: el idioma de la reacción, del porqué y de «Dilo así / Say it» depende del peldaño (peldano.js).
  const pc = peldano.partesCorreccion(yo.peldano, c);
  const f = {
    reaccion: enEspanol(yo, 'reaccion', serio, c.nivel) || (serio ? calma('reaccion') : fraseTutora(yo.tutora, 'reaccion', c.nivel)),
    broma: tutora(yo.tutora).HUMOR_SECO && !serio ? broma : null,
    dijiste: c.dijiste,
    pista: pistaEnFrase ? c.pista : '',
    ecoPista: pistaEnFrase ? `${mayus(c.pista.replace(/[.!?,]+$/, ''))}?` : '',
    porque: pc.porque,
    porqueIdioma: pc.porqueIdioma,
    clave: pc.clave,
    dilo: pc.dilo,
    diloVoz: pc.dilo.map((x) => x.t).join(' '),
    modelo: c.modelo,
  };
  f.vozTexto = [f.reaccion, f.broma, f.dijiste, f.ecoPista, f.porque, f.clave, f.diloVoz].filter(Boolean).join(' ');
  return f;
}

/** Un trozo de texto como palabras sueltas (para revelarlas al ritmo de la voz y marcar la pista). */
function segmento(texto, { oculto = false, pista = '' } = {}) {
  const seg = h('span', { class: 'seg' });
  const marcar = new Set(repeticion.palabras(pista));
  for (const tok of String(texto).split(/(\s+)/)) {
    if (!tok) continue;
    if (/^\s+$/.test(tok)) {
      seg.append(tok);
      continue;
    }
    const pal = h('span', { class: `pal${oculto ? ' oculta' : ''}` }, tok);
    if (marcar.size && repeticion.palabras(tok).some((w) => marcar.has(w))) pal.classList.add('pista');
    seg.append(pal);
  }
  return seg;
}

/** Revela las palabras de un trozo al ritmo de los tiempos de Edge; sin tiempos, el trozo sale entero. */
function revelarSeg(seg, info) {
  if (!seg) return;
  const pals = [...seg.querySelectorAll('.pal.oculta')];
  if (!pals.length) return;
  if (!info || !info.audio || !info.palabras || !info.palabras.length) return mostrarSeg(seg);
  const tiempos = asignarTiempos(pals.map((p) => p.textContent), info.palabras);
  const audio = info.audio;
  let i = 0;
  const paso = () => {
    if (seg._listo) return;
    const ms = audio.currentTime * 1000;
    while (i < pals.length && tiempos[i] <= ms + 40) pals[i++].classList.remove('oculta');
    if (i < pals.length) requestAnimationFrame(paso);
  };
  paso();
}

function mostrarSeg(seg) {
  if (!seg) return;
  seg._listo = true;
  for (const p of seg.querySelectorAll('.pal.oculta')) p.classList.remove('oculta');
}

/** Fase 1.5: borde de color sobre la charla durante 0,4 s (rojo = error, verde = acierto). */
function destello(color) {
  const p = document.querySelector('.pantalla.charla');
  if (!p) return;
  p.classList.remove('destello-rojo', 'destello-verde');
  void p.offsetWidth; // reinicia la animación si llegan dos seguidos
  p.classList.add(`destello-${color}`);
  clearTimeout(p._destello);
  p._destello = setTimeout(() => p.classList.remove(`destello-${color}`), 400);
}

// ---------- Flujo ----------
async function abrir() {
  const yo = s;
  if (!yo || yo.ocupado) return;
  ocupado(true);
  ui.avatar.estado('pensando');
  const ctrl = (yo.ctrl = new AbortController());
  const medida = { tipo: 'apertura', t0: performance.now() };
  ponerEscribiendo();
  const resp = respuestaEnCurso(medida);
  // Fase 2B: si subiste de peldaño en la charla anterior, la tutora lo dice al empezar (en el teléfono, sin Gemini).
  const anuncio = yo.anuncio === undefined ? (yo.anuncio = peldano.tomarAnuncio()) : yo.anuncio;
  if (anuncio && !yo.anuncioDicho) {
    yo.anuncioDicho = true;
    ui.lista.append(tarjetaPeldano(anuncio));
    for (const t of peldano.textoAnuncio(anuncio)) resp.decirApp(t, 'es');
    ui.avatar.gesto('celebrar');
  }
  try {
    const r = await gemini.abrirSesion(yo, { onEspera: mostrarEspera, senal: ctrl.signal, ...resp.opc });
    if (!yo.viva || yo.terminando) return;
    registrarMedida(medida, r);
    const dicha = resp.terminar(r);
    yo.turnos.push({ quien: 'eva', texto: dicha || r.respuesta_en, es: r.respuesta_es, sugerencias: r.sugerencias });
    pintarSugerencias(r.sugerencias);
    if (yo.frases.repaso.length) ui.lista.append(tarjetaFrase(yo.frases.repaso[0], 'repaso'));
    if (!modoDemo()) prepararFrasesFijas(yo);
  } catch (e) {
    resp.deshacer();
    if (!yo.viva || (e && e.tipo === 'cancelado')) return;
    fallo(e, abrir);
  } finally {
    if (yo.viva && yo.ctrl === ctrl) {
      yo.ctrl = null;
      ocupado(false);
      quitarEscribiendo();
    }
  }
}

async function enviar(entrada, burbuja) {
  if (!s || s.ocupado) return;
  const yo = s;
  // Fase 1.5: si la tutora pidió «Say it: …», tu respuesta se revisa en el teléfono (0 peticiones a Gemini).
  // Fase 8D: si en vez de repetir dices que piensas en hacerte daño, la frase da igual: eso va a la tutora.
  const grave = peligro(entrada.texto);
  if (yo.esperaRepetir && entrada.texto && !entrada.audio && !grave) return repetir(entrada, burbuja);
  if (yo.esperaRepetir) {
    diag.registrar(grave ? 'repetición: se deja, el mensaje es otra cosa' : 'repetición: llegó audio sin texto; no se puede revisar en el teléfono, sigue la charla');
    yo.esperaRepetir = null;
  }
  ocultarEstado();
  ui.sugerencias.hidden = true;
  burbuja = burbuja || agregarMiBurbuja(entrada.audio ? '…' : entrada.texto);
  marcarNoEnviada(burbuja, false);
  const hablado = !!(entrada.dicho || entrada.audio);
  if (hablado) {
    guardarFoto(yo, burbuja);
    accionesDicho(burbuja, entrada);
  } else quitarAccionesDicho();
  if (grave) ayudar(yo, burbuja); // antes de pedir nada: así sale aunque no haya internet
  ocupado(true);
  ponerEscribiendo();
  voz.callar();
  ui.avatar.estado('pensando');
  const ctrl = (yo.ctrl = new AbortController());
  const medida = { tipo: entrada.audio ? 'voz' : entrada.dicho ? 'voz-reconocida' : 'texto', t0: entrada.tFin || performance.now(), segundosAudio: entrada.segundos };
  const resp = respuestaEnCurso(medida, { hablado, corregido: !!entrada.corregido });
  yo.pendiente = entrada.texto ? { quien: 'yo', texto: entrada.texto, audio: !!entrada.dicho, ...(grave ? { serio: 'peligro' } : {}) } : null; // si terminas mientras piensa, este turno también cuenta
  try {
    let r = await gemini.turno(yo, entrada, { onEspera: mostrarEspera, senal: ctrl.signal, ...resp.opc });
    if (!yo.viva || yo.terminando) return;
    yo.pendiente = null;
    // Red de seguridad (fase 1.4): si hablaste y la «corrección» solo cambia una palabra por otra que suena igual,
    // fue el teléfono el que oyó mal: no cuenta como error tuyo.
    if (hablado && !entrada.corregido && r.correccion && !r.aclaracion) {
      const son = resp.aclaracionLocal || cambioPorSonido(r.correccion.dijiste, r.correccion.mejor);
      if (son) {
        diag.registrar(`aclaración: «${son.de}» → «${son.a}» suena igual; no cuenta como error`);
        r = { ...r, aclaracion: true, aclaracionLocal: son, correccion: null };
      }
    }
    registrarMedida(medida, r);
    const texto = entrada.dicho ? entrada.texto : r.transcripcion || (entrada.audio ? '(no se entendió el audio)' : entrada.texto);
    burbuja.querySelector('.texto').textContent = texto;
    // Fase 1.7: fluidez medida en el teléfono (palabras/min, pausas, muletillas) y «Escúchate». 0 peticiones extra.
    const flu = entrada.dicho && !entrada.corregido ? fluidez.medirTurno(texto, entrada.analisis) : null;
    pieHablado(burbuja, flu, entrada.audioResumen || entrada.audio);
    yo.turnos.push({ quien: 'yo', texto, audio: !!(entrada.audio || entrada.dicho), nivel: r.nivel_turno, fluidez: flu, ...(r.marca ? { serio: r.marca } : {}) });
    if (entrada.audio || entrada.dicho) {
      yo.hablados++;
      if (r.marca !== 'peligro') yo.audios = [...yo.audios, entrada.audio || entrada.audioResumen].filter(Boolean).slice(-3); // para la pronunciación en el resumen
    }
    if (r.aclaracionLocal) burbuja.after(h('div', { class: 'aclaracion-local' }, `¿Quisiste decir «${r.aclaracionLocal.a}»? Puede que el teléfono oyera «${r.aclaracionLocal.de}»: no cuenta como error.`));
    if (r.correccion) {
      yo.correcciones.push(r.correccion);
      registrarError(r.correccion);
      apuntarCorreccion(r.correccion, { hablado: !!(entrada.audio || entrada.dicho) });
      const modo = db().perfil.correccion;
      // Fase 1.6: con la fórmula «dilo» en pantalla, la tarjeta Dijiste/Mejor sobra (dice lo mismo).
      if (!resp.bucle && (modo === 'momento' || !modo || (modo === 'importantes' && r.correccion.importancia === 'alta'))) {
        burbuja.after(tarjetaQuickFix(r.correccion));
      }
    }
    // Arreglo 2A.1: si hablaste y hay corrección, «No dije eso» la descarta (el teléfono pudo oír mal).
    const descartable = hablado && !entrada.corregido && r.correccion ? { correccion: r.correccion, conBucle: !!resp.bucle } : null;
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
    const bucle = r.correccion ? resp.bucle : null;
    const dicha = resp.terminar(r, ensenanza); // fase 2B: lo que se dijo con la regla del peldaño aplicada
    const dicho = bucle ? bucle.vozTexto : [resp.reto, dicha, peldano.ensenanzaDe(yo.peldano, ensenanza)].filter(Boolean).join(' ');
    yo.turnos.push({ quien: 'eva', texto: dicho, es: bucle ? '' : r.respuesta_es, sugerencias: r.sugerencias, ...(r.marca ? { serio: r.marca } : {}) });
    yo.avisoIdioma = false; // la tutora ya notó el «Más español»
    if (bucle) {
      // La siguiente pregunta espera a que repitas bien (o a 2 intentos). Inspírame muestra la frase correcta.
      yo.esperaRepetir = { dijiste: r.correccion.dijiste, modelo: r.correccion.modelo, pista: r.correccion.pista, serio: r.serio || null, ...elegirSiguiente(r, yo.tutora), sugerencias: r.sugerencias, intentos: 0 };
      pintarSugerencias([r.correccion.modelo]);
    } else pintarSugerencias(r.sugerencias);
    if (ensenanza) {
      const f = frases.agregar(ensenanza, yo);
      if (f) {
        resp.cuandoSeVea(() => ui && ui.lista.append(tarjetaFrase(f, 'nueva')));
        diag.registrar(`frase: nueva «${f.en}»`);
        bajar();
      }
    }
    // «Repetir» / «Corregir» bajan debajo de la respuesta de Eva: quedan bajo el último turno.
    if (hablado) accionesDicho(burbuja, { ...entrada, texto }, descartable);
    reaccionar(r, celebrar);
    if (r.marca === 'peligro') ayudar(yo); // pasa a estar debajo de la respuesta: el botón de llamar queda a la vista
    // Fase 8C: la oferta de «Oír primero» espera a un turno normal: ni en un momento serio (ni después), ni con una corrección a medias.
    if (r.serio) (yo.huboSerio = true), quitarFiesta();
    if (!yo.huboSerio && !r.correccion && !voz.estaMuda() && oirPrimero.tocaOfrecer()) {
      ui.lista.append(oirPrimero.oferta(yo.tutora === 'zuri', () => ponerOirPrimero(true, false)));
      bajar();
    }
  } catch (e) {
    resp.deshacer();
    if (!yo.viva || (e && e.tipo === 'cancelado')) return;
    medida.error = e && e.tipo;
    medidas.push(medida);
    if (grave) return contestarSinTutora(yo, entrada, e);
    if (e && e.tipo === 'bloqueada') ayudar(yo, burbuja); // Google suele cortar justo estos mensajes
    marcarNoEnviada(burbuja, true);
    fallo(e, () => enviar(entrada, burbuja));
  } finally {
    if (yo.viva && yo.ctrl === ctrl) {
      yo.ctrl = null;
      ocupado(false);
      quitarEscribiendo();
    }
  }
}

/** Fase 8D: enseña dónde pedir ayuda: debajo de tu mensaje mientras piensa y, al contestar, debajo de la respuesta. Desde ahí la charla sigue sin juegos ni ofertas. */
function ayudar(yo, burbuja) {
  yo.huboSerio = yo.huboPeligro = true;
  ponerAyuda(ui.lista, burbuja);
  bajar();
}

/** Un mensaje de peligro nunca se queda sin respuesta: si la tutora no puede, contesta la app. */
function contestarSinTutora(yo, entrada, e) {
  diag.registrar('charla: la tutora no pudo contestar a un mensaje de peligro; contesta la app', { error: e });
  const r = gemini.respuestaDePeligro(entrada.texto);
  const resp = respuestaEnCurso({ tipo: 'app', t0: performance.now() });
  yo.pendiente = null;
  yo.turnos.push({ quien: 'yo', texto: entrada.texto, audio: !!entrada.dicho, serio: 'peligro' }, { quien: 'eva', texto: r.respuesta_en, es: r.respuesta_es, serio: 'peligro' });
  if (entrada.dicho) yo.hablados++;
  resp.terminar(r);
  pintarSugerencias([]);
  ayudar(yo);
}

/**
 * Fase 1.5: turno de repetición, revisado en el teléfono (sin Gemini).
 * Bien → destello verde, frase de celebración del banco local y la tutora sigue con la pregunta que tenía guardada.
 * Mal → «One more time: <frase>». Al segundo fallo dice la frase correcta y sigue, sin sumar otro error.
 */
function repetir(entrada, burbuja) {
  const yo = s;
  const er = yo.esperaRepetir;
  ocultarEstado();
  ui.sugerencias.hidden = true;
  const hablado = !!entrada.dicho;
  burbuja = burbuja || agregarMiBurbuja(entrada.texto);
  marcarNoEnviada(burbuja, false);
  if (hablado) guardarFoto(yo, burbuja);
  voz.callar();
  const rev = repeticion.revisar(entrada.texto, er);
  diag.registrar(`repetición: ${rev.ok ? 'bien' : 'aún no'} (${Math.round(rev.parecido * 100)} %${rev.faltan.length ? `, falta «${rev.faltan.join(' ')}»` : ''}${rev.sobran.length ? `, sobra «${rev.sobran.join(' ')}»` : ''}), 0 peticiones a Gemini`);
  yo.turnos.push({ quien: 'yo', texto: entrada.texto, audio: hablado, repeticion: true });
  // Fase 1.7: la frase modelo coloreada según lo que entendió el teléfono (o Azure, si está encendido).
  if (hablado) {
    const caja = pronunciacionDe(er.modelo, entrada.texto, entrada.audioResumen);
    const pie = pieHablado(burbuja, null, entrada.audioResumen);
    (pie || burbuja).after(caja);
    for (const p of paraPracticar(caja._resultado)) if (!yo.practicar.some((x) => x.palabra.toLowerCase() === p.palabra.toLowerCase())) yo.practicar.push(p);
  }
  if (hablado) yo.hablados++;
  let partes;
  let es = '';
  if (rev.ok) {
    yo.corregidasVivo++;
    yo.esperaRepetir = null;
    burbuja.classList.add('repeticion-bien');
    destello('verde');
    ui.avatar.gesto(er.serio ? 'asentir' : 'celebrar');
    partes = [enEspanol(yo, 'celebra', er.serio) || (er.serio ? calma('celebra') : fraseTutora(yo.tutora, 'celebra')), er.siguiente];
    es = er.siguienteEs || '';
  } else {
    er.intentos++;
    destello('rojo');
    // Fase 2B: en el peldaño 1 el aviso va en español («Una vez más:») y separado de la frase, para que cada uno
    // suene en su idioma; en los demás, igual que antes (aviso y frase juntos, en inglés).
    const aviso1 = (tipo) => {
      const es = enEspanol(yo, tipo, er.serio);
      return es ? [es, er.modelo] : [`${er.serio ? calma(tipo) : fraseTutora(yo.tutora, tipo)} ${er.modelo}`];
    };
    if (er.intentos < 2) {
      ui.avatar.gesto(er.serio ? 'asentir' : yo.tutora === 'zuri' ? 'ceja' : 'duda');
      partes = aviso1('otraVez');
    } else {
      yo.esperaRepetir = null; // sigue la charla; el error ya se contó una vez
      ui.avatar.gesto('asentir');
      partes = [...aviso1('rescate'), er.siguiente];
      es = er.siguienteEs || '';
    }
  }
  const medida = { tipo: 'repeticion', t0: performance.now(), geminiPeticiones: 0, repeticionBien: rev.ok, parecido: rev.parecido };
  medidas.push(medida);
  const resp = respuestaEnCurso(medida);
  for (const p of partes) for (const f of voz.frases(p)) resp.opc.onFrase(f);
  const texto = partes.join(' ');
  yo.turnos.push({ quien: 'eva', texto, es, sugerencias: yo.esperaRepetir ? [er.modelo] : er.sugerencias });
  resp.terminar({ respuesta_en: texto, respuesta_es: es, emocion: er.serio ? 'seria' : rev.ok ? 'celebrando' : 'animo' });
  pintarSugerencias(yo.esperaRepetir ? [er.modelo] : er.sugerencias);
  if (hablado) accionesDicho(burbuja, entrada);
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
  if (!t || !s) return;
  if (s.ocupado || s.cerrando || s.arrancando) return aviso('Espera un momento: tu texto sigue aquí.'); // antes se borraba sin enviarse
  if (s.grabando) soltarMic(s); // escribes en vez de hablar: el micrófono se cierra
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
  return { turnos: yo.turnos.length, correcciones: yo.correcciones.length, vocabulario: yo.vocabulario.length, hablados: yo.hablados, audios: yo.audios.slice(), errores: JSON.stringify(d.errores), alumno: JSON.stringify(ficha()), vocab: JSON.stringify(d.vocabulario), frasesDb: JSON.stringify(d.frases || []), frasesSesion: JSON.stringify(yo.frases), esperaRepetir: JSON.stringify(yo.esperaRepetir), corregidasVivo: yo.corregidasVivo, practicar: yo.practicar.length };
}

/** Solo el último turno se puede deshacer: se conserva una foto, no una por burbuja (cada una copia tus errores y palabras). */
function guardarFoto(yo, burbuja) {
  if (yo.conFoto && yo.conFoto !== burbuja) yo.conFoto._foto = null;
  yo.conFoto = burbuja;
  burbuja._foto = burbuja._foto || fotoTurno(yo);
}

function accionesDicho(burbuja, entrada, descartable = null) {
  quitarAccionesDicho();
  const caja = h(
    'div',
    { class: 'acciones-dicho' },
    descartable && h('button', { type: 'button', class: 'btn-mini', id: 'no-dije-eso', onclick: () => noDijeEso(burbuja, entrada, descartable) }, 'No dije eso'),
    h('button', { type: 'button', class: 'btn-mini', id: 'corregir-dicho', onclick: () => deshacerDicho(burbuja, 'corregir', entrada) }, 'Corregir'),
    h('button', { type: 'button', class: 'btn-mini', id: 'repetir-dicho', onclick: () => deshacerDicho(burbuja, 'repetir', entrada) }, 'Repetir')
  );
  ui.lista.append(caja); // al final de la lista: debajo del último turno
  bajar();
}

function quitarAccionesDicho() {
  if (ui) for (const c of ui.lista.querySelectorAll('.acciones-dicho')) c.remove();
}

/**
 * Arreglo 2A.1: «No dije eso». El teléfono a veces escribe otra cosa que suena parecido («didn't have to look» →
 * «did have to work») y eso parecía un error tuyo. Al tocarlo: la corrección no cuenta (ni en tus errores ni en el
 * foco), se salta el «Say it» y la tutora sigue con su pregunta. 0 peticiones a Gemini.
 */
function noDijeEso(burbuja, entrada, d) {
  const yo = s;
  if (!yo || !ui || !burbuja.isConnected || yo.ocupado || yo.grabando || yo.arrancando || yo.cerrando) return;
  const foto = burbuja._foto;
  if (foto) {
    // solo este turno tocó la lista de errores: se vuelve a como estaba antes
    db().errores = JSON.parse(foto.errores);
    db().alumno = JSON.parse(foto.alumno);
    guardar();
    yo.correcciones.length = Math.min(yo.correcciones.length, foto.correcciones);
  } else {
    const i = yo.correcciones.lastIndexOf(d.correccion);
    if (i >= 0) yo.correcciones.splice(i, 1);
  }
  const er = yo.esperaRepetir;
  yo.esperaRepetir = null;
  voz.callar();
  ocultarEstado();
  const despues = (n) => burbuja.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING;
  for (const q of ui.lista.querySelectorAll('.quickfix')) if (despues(q)) q.remove();
  for (const f of ui.lista.querySelectorAll('.formula')) if (despues(f)) f.classList.add('descartada');
  diag.registrar(`no dije eso: el teléfono escribió «${d.correccion.dijiste}»; se descartó la corrección «${d.correccion.modelo || d.correccion.mejor}»`);
  quitarAccionesDicho();
  ui.lista.append(h('div', { class: 'aclaracion-local', id: 'nota-no-dije' }, 'Listo: no cuenta como error. Fue el teléfono el que oyó otra cosa.'));
  ui.avatar.gesto('asentir');
  if (d.conBucle && er) {
    const partes = ['Oops, my mistake.', er.siguiente];
    const medida = { tipo: 'no-dije-eso', t0: performance.now(), geminiPeticiones: 0 };
    medidas.push(medida);
    const resp = respuestaEnCurso(medida);
    for (const p of partes) for (const f of voz.frases(p)) resp.opc.onFrase(f);
    const texto = partes.join(' ');
    yo.turnos.push({ quien: 'eva', texto, es: er.siguienteEs || '', sugerencias: er.sugerencias });
    resp.terminar({ respuesta_en: texto, respuesta_es: er.siguienteEs || '', emocion: 'feliz' });
    pintarSugerencias(er.sugerencias);
  }
  // «Corregir» y «Repetir» siguen disponibles por si quieres volver a decirlo
  accionesDicho(burbuja, entrada);
}

/** Borra el último turno (tuyo y la respuesta de Eva) como si no hubiera pasado, y deja corregir o repetir. */
function deshacerDicho(burbuja, modo, entrada) {
  const yo = s;
  if (!yo || !burbuja.isConnected || yo.grabando || yo.arrancando || yo.cerrando) return;
  const foto = burbuja._foto;
  if (yo.ctrl) {
    yo.ctrl.abort(); // si Eva aún pensaba, se corta la petición
    yo.ctrl = null;
    ocupado(false);
  }
  yo.pendiente = null;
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
    d.alumno = JSON.parse(foto.alumno);
    d.vocabulario = JSON.parse(foto.vocab);
    d.frases = JSON.parse(foto.frasesDb);
    yo.frases = JSON.parse(foto.frasesSesion);
    yo.esperaRepetir = JSON.parse(foto.esperaRepetir || 'null');
    yo.corregidasVivo = foto.corregidasVivo || 0;
    yo.practicar.length = Math.min(yo.practicar.length, foto.practicar || 0);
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
  ui.micTxt.textContent = { grabando: 'Te escucho… toca para terminar', abriendo: 'Abriendo el micrófono…', cerrando: 'Un momento…' }[estado] || 'Toca para hablar';
}

/** Cierra el micrófono sin enviar nada. */
function soltarMic(yo) {
  yo.grabando = yo.arrancando = false;
  yo.toma++; // lo que estuviera abriéndose ya no cuenta
  clearInterval(yo.vigia);
  clearInterval(yo.pronto);
  if (yo.reco) (yo.reco.cancelar(), (yo.reco = null));
  const fin = grab.cancelar();
  voz.prepararSesionAudio(true);
  if (yo.viva) (ponerMic('listo'), ui.avatar.estado('reposo'));
  return fin;
}

function tocarMic() {
  if (!s) return;
  if (s.grabando) return pararMic('toque');
  if (s.arrancando && performance.now() - s.desdeMic > 1500) return void soltarMic(s); // el iPhone se atascó abriéndolo: otro toque lo cancela
  if (s.ocupado || s.arrancando || s.cerrando || s.terminando) return;
  vibrar();
  abrirCamino(); // mientras hablas se deja lista la conexión con la voz y con Gemini
  if (!grab.soportado()) {
    diag.registrar('micro: no soportado');
    aviso('Este navegador no deja usar el micrófono. Usa «Teclear».');
    return alternarTeclado(true);
  }
  voz.desbloquear(false); // respaldo: si la voz aún no estaba desbloqueada, se hace en este toque
  voz.callar(); // si Eva estaba hablando, se calla para escucharte
  ocultarEstado();
  s.arrancando = true;
  s.desdeMic = performance.now();
  const toma = (s.toma = (s.toma || 0) + 1);
  ponerMic('abriendo');
  const yo = s;
  // Reconocimiento del aparato (texto → Eva responde en ~1 s). Si no hay o falla, se usa el audio.
  yo.reco = null;
  // Antes de escuchar, no al abrirse el micrófono: si este tarda, las primeras palabras ya han llegado y se perdía su hora.
  yo.ultimaVoz = yo.ultimoTexto = yo.recoReiniciado = 0;
  grab.sesionGrabar(); // antes del reconocimiento: con «playback» iOS no deja usar el micrófono
  if (db().ajustes.entradaVoz !== 'audio' && !yo.sinReco && reco.disponible()) {
    try {
      yo.reco = reco.escuchar({
        onParcial: (t) => {
          yo.ultimoTexto = performance.now();
          if (ui && yo.grabando) ui.micTxt.textContent = t ? `«${t.slice(-40)}»` : 'Te escucho… toca para terminar';
        },
      });
    } catch {
      yo.reco = null;
    }
  }
  grab
    .empezar({
      onNivel: (n) => {
        if (n > 0.16) yo.ultimaVoz = performance.now(); // 0.16 = umbral de voz de la grabadora (RMS 0.02 × 8)
        if (!ui) return;
        ui.nivel.style.setProperty('--nivel', n.toFixed(2));
        ui.avatar.nivel(n);
      },
      onSilencio: () => pararMic('silencio'),
      onTope: () => pararMic('tope'),
    })
    .then(() => {
      if (!yo.viva || yo.toma !== toma) return;
      yo.arrancando = false;
      yo.grabando = true;
      ponerMic('grabando');
      ui.avatar.estado('escuchando');
      vigilarMic(yo);
    })
    .catch((e) => {
      if (yo.toma !== toma) return;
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

/**
 * Arreglo 2026-12-17 («hablo pero no escribe»): vigila la grabación cada segundo.
 * - Oye tu voz 4 s y el teléfono no devuelve texto → reinicia el reconocimiento.
 * - Sigue sin texto 4 s después → para y manda tu audio (Eva te contesta igual, algo más lento).
 * - El teléfono sí escribe pero el medidor no oye nada (iOS a veces le da el micrófono solo a uno):
 *   para cuando lleva los segundos de silencio de Perfil + 1 sin texto nuevo.
 * - 12 s sin voz ni texto → el micrófono no llega: se cierra y se avisa, en vez de quedarse colgado 60 s.
 */
function vigilarMic(yo) {
  clearInterval(yo.vigia);
  const inicio = performance.now();
  let primeraVoz = 0;
  // «Contestar en cuanto termino»: con la frase completa basta una pausa corta en vez de los 3 s de siempre.
  clearInterval(yo.pronto);
  if (db().ajustes.contestarPronto !== false)
    yo.pronto = setInterval(() => {
      if (!yo.viva || !yo.grabando) return clearInterval(yo.pronto);
      const r = yo.reco;
      const ahora = performance.now();
      if (!r || !yo.ultimaVoz || !yo.ultimoTexto || ahora - yo.ultimaVoz < PAUSA_LISTA_MS || ahora - yo.ultimoTexto < PAUSA_LISTA_MS - 500) return;
      if (!fraseCompleta(r.texto)) return;
      clearInterval(yo.pronto);
      pararMic('silencio corto con la frase completa');
    }, 100);
  yo.vigia = setInterval(() => {
    if (!yo.viva || !yo.grabando) return clearInterval(yo.vigia);
    const ahora = performance.now();
    const r = yo.reco;
    if (yo.ultimaVoz && !primeraVoz) primeraVoz = yo.ultimaVoz;
    const conTexto = !!(r && r.resultados > 0);
    if (r && !conTexto && primeraVoz) {
      if (!yo.recoReiniciado && ahora - primeraVoz > 4000) {
        yo.recoReiniciado = ahora;
        r.reiniciar();
      } else if (yo.recoReiniciado && ahora - yo.recoReiniciado > 4000) {
        diag.registrar('reconocimiento: mudo aunque hablas; mando el audio');
        clearInterval(yo.vigia);
        return pararMic('reconocimiento mudo');
      }
    }
    if (conTexto && !primeraVoz && yo.ultimoTexto && ahora - Math.max(yo.ultimoTexto, inicio) > (grab.silencioParaParar() + 1) * 1000) {
      diag.registrar('micro: el medidor no oye nada pero el teléfono sí escribe; paro por silencio de texto');
      clearInterval(yo.vigia);
      return pararMic('silencio (según el texto)');
    }
    if (!primeraVoz && !conTexto && ahora - inicio > 12000) {
      clearInterval(yo.vigia);
      return micColgado(yo);
    }
  }, 1000);
}

async function micColgado(yo) {
  diag.registrar('micro: 12 s sin voz ni texto; lo cierro', { detalle: `contexto=${diag.estado.audioContext}` });
  await soltarMic(yo);
  if (!yo.viva) return;
  aviso('No me llega tu voz. Si estabas hablando, el micrófono se trabó: toca otra vez. Si sigue, cierra la app del todo y ábrela.', 7000);
}

async function pararMic(motivo) {
  if (!s || !s.grabando) return;
  const yo = s;
  const tFin = performance.now(); // desde aquí se mide la latencia
  clearInterval(yo.vigia);
  clearInterval(yo.pronto);
  yo.grabando = false;
  yo.cerrando = true; // hasta que el iPhone suelte el micrófono (hasta 1,5 s), otro toque no abre uno encima
  ponerMic('cerrando');
  ui.avatar.estado('pensando');
  const r = yo.reco;
  yo.reco = null;
  let res;
  let oido = null;
  try {
    [res, oido] = await Promise.all([grab.terminar(), r ? r.terminar() : Promise.resolve(null)]);
  } catch (e) {
    diag.registrar('micro: fallo al terminar', { error: e });
    if (yo.viva) (ponerMic('listo'), ui.avatar.estado('reposo'), aviso(`No pude leer la grabación (${e.name}). Intenta otra vez.`));
    return;
  } finally {
    yo.cerrando = false;
  }
  // Micrófono y reconocimiento ya cerrados: ahora sí se devuelve el audio a «playback» (si no, la voz sale bajita).
  const sesion = voz.prepararSesionAudio(true);
  diag.registrar(`sonido: sesión de audio tras el micrófono = ${sesion}`);
  if (!yo.viva || yo.terminando) return;
  ponerMic('listo');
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
    ui.avatar.estado('reposo');
    ui.avatar.emocion('duda');
    return aviso('No te escuché, intenta otra vez.');
  }
  if (oido && oido.texto) {
    // Texto reconocido en el aparato: la respuesta llega mucho antes. El audio se guarda para la pronunciación del resumen.
    return enviar({ texto: oido.texto, dicho: true, audioResumen: res.base64, tFin, segundos: res.segundos, analisis: res.analisis });
  }
  enviar({ audio: res.base64, tFin, segundos: res.segundos });
}

// ---------- Terminar ----------
function nivelDeTurnos(turnos) {
  const nums = turnos.filter((t) => t.quien === 'yo' && t.nivel).map((t) => NIVELES.indexOf(t.nivel)).sort((a, b) => a - b);
  return nums.length ? NIVELES[nums[Math.floor((nums.length - 1) / 2)]] : null; // mediana baja
}

/** Resumen hecho en el teléfono con lo que ya tenemos (sin otra petición). */
function resumenLocal(yo, aProposito) {
  return {
    logros: [`Hiciste ${yo.turnos.filter((t) => t.quien === 'yo').length} turnos en inglés.`],
    errores: yo.correcciones.map((c) => ({ dijiste: c.dijiste, mejor: c.mejor, por_que: c.por_que })),
    palabras: yo.vocabulario.map((v) => ({ en: v.en, es: v.es })),
    temas: [],
    nivel_sesion: nivelDeTurnos(yo.turnos),
    motivo: 'Calculado con el nivel de cada turno.',
    animo: aProposito ? 'Resumen hecho en tu teléfono, sin esperar a la tutora.' : `No se pudo pedir el resumen a ${tutora().NOMBRE}; este es el resumen guardado en tu dispositivo.`,
  };
}

/** Lo que se guarda de una charla. */
function armarRegistro(yo, res) {
  const mios = yo.turnos.filter((t) => t.quien === 'yo');
  const segundos = segundosContados() - yo.t0; // solo lo que practicaste de verdad (con la app abierta)
  const categorias = {};
  for (const c of yo.correcciones) categorias[c.categoria] = (categorias[c.categoria] || 0) + 1;
  return {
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
    tutora: yo.tutora,
    corregidasVivo: yo.corregidasVivo, // fase 1.5: repeticiones acertadas
    fluidez: fluidez.resumirSesion(mios.map((t) => t.fluidez)), // fase 1.7
    practicar: yo.practicar.slice(0, 8),
  };
}

/**
 * La charla se guarda aunque no toques la X (sales, te llaman o el iPhone cierra la app). No cuenta para subir de nivel
 * ni de peldaño: eso solo lo decide una charla terminada con su resumen, que actualiza este mismo registro.
 */
function guardarBorrador(yo) {
  if (!yo.turnos.some((t) => t.quien === 'yo')) return;
  const registro = { ...armarRegistro(yo, resumenLocal(yo)), sinResumen: true };
  if (yo.registro) actualizarSesion(yo.registro, registro);
  else yo.registro = guardarSesion(registro);
}

document.addEventListener('visibilitychange', () => {
  if (!s || s.registrada) return;
  if (document.hidden) return guardarBorrador(s);
  if (s.grabando && grab.interrumpida()) pararMic('el iPhone cortó el micrófono'); // se envía lo que alcanzaste a decir
});

async function terminar() {
  if (!s) return;
  const yo = s;
  if (yo.terminando) return void (performance.now() - yo.terminando > 1500 && yo.ctrl && yo.ctrl.abort()); // otro toque: sin esperar a la tutora
  yo.terminando = performance.now();
  if (yo.grabando || yo.arrancando) soltarMic(yo);
  if (yo.ctrl) yo.ctrl.abort(); // estaba pensando: ya no hace falta (antes la X no hacía nada hasta que contestara)
  quitarEscribiendo();
  if (yo.pendiente) (yo.turnos.push(yo.pendiente), (yo.pendiente = null));
  voz.callar();
  ui.avatar.gesto('despedirse');
  if (!yo.turnos.some((t) => t.quien === 'yo')) {
    salirDeCharla();
    return ir('#/inicio');
  }
  const ctrl = (yo.ctrl = new AbortController());
  guardarBorrador(yo); // ya está a salvo aunque cierres la app mientras se prepara el resumen
  ocupado(true);
  ui.avatar.estado('pensando');
  mostrarEstado('Preparando tu resumen…', 'info', h('button', { type: 'button', class: 'btn-mini', id: 'sin-esperar', onclick: () => ctrl.abort() }, 'Verlo ya'));
  let res;
  try {
    res = await gemini.resumir(yo, { onEspera: mostrarEspera, senal: ctrl.signal });
  } catch (e) {
    if (!yo.viva) return;
    diag.registrar('resumen: falló, se usa el local', { error: e });
    res = resumenLocal(yo, e && e.tipo === 'cancelado');
  }
  if (!yo.viva) return;
  const mios = yo.turnos.filter((t) => t.quien === 'yo');
  // Fase 1.7: fluidez de la sesión anterior que la tenga, para comparar.
  const anterior = [...db().sesiones].reverse().find((x) => x !== yo.registro && x.fluidez && x.tipo !== 'reto');
  const registro = armarRegistro(yo, res);
  const flu = registro.fluidez;
  // Fase 2B: datos del peldaño de esta charla y si fue «buena» (3 buenas seguidas → sube; nunca baja sola).
  const tuyos = mios.filter((t) => !t.repeticion);
  const datosPeldano = {
    usado: yo.peldano,
    inicial: yo.peldanoInicial,
    turnosTuyos: tuyos.length,
    turnosIngles: tuyos.filter((t) => idiomaDe(t.texto) === 'en').length,
    respuestasTutora: yo.turnos.filter((t) => t.quien === 'eva').length,
    traducir: yo.traducir + yo.traducirAuto,
    toquesTraducir: yo.traducir,
    masEspanol: yo.masEspanol,
    nivelSesion: res.nivel_sesion || null,
    ppm: flu && flu.ppm != null ? flu.ppm : null,
    erroresRepetidos: yo.correcciones.filter((c) => yo.erroresAntes.has(`${norm(c.categoria)}|${norm(c.mejor)}`)).length,
    erroresNuevos: yo.correcciones.filter((c) => !yo.erroresAntes.has(`${norm(c.categoria)}|${norm(c.mejor)}`)).length,
    erroresDominados: db().errores.filter((e) => e.dominado).length,
  };
  const pel = peldano.registrarSesion(datosPeldano);
  registro.peldano = { ...datosPeldano, buena: pel.buena, cuenta: pel.cuenta };
  yo.registrada = true;
  if (yo.registro) actualizarSesion(yo.registro, { ...registro, sinResumen: undefined });
  else guardarSesion(registro);
  registrarPronunciacion([...(res.pronunciacion || []), ...yo.practicar.map((p) => ({ palabra: p.palabra, consejo: p.estado === 'parecida' ? `Al repetir, el teléfono oyó «${p.oida}».` : 'Al repetir, el teléfono no la oyó.', origen: 'telefono' }))]);
  tutora(yo.tutora).guardarAnecdotas(res.anecdotas_eva || []);
  const vistas = apuntarCharla(yo, res.estructuras);
  if (vistas.length) diag.registrar(`ficha: ${vistas.map((v) => `${v.id} ${v.bien ? 'bien' : 'mal'} («${v.frase}»)`).join('; ')}`);
  actualizarAprendizaje(yo, res);
  if ((res.datos_tuyos || []).length) import('../sobre-ti.js').then((m) => m.guardarDatos(yo, res.datos_tuyos)).catch(() => {}); // fase 9A
  if (!modoDemo()) apuntarDichas(tuyos.map((t) => t.texto)); // sin esperar: no retrasa el resumen
  ultimoResumen = { ...registro, fluidezAnterior: anterior ? anterior.fluidez : null, correcciones: yo.correcciones, peldano: pel, serio: yo.huboPeligro ? 'peligro' : yo.huboSerio ? 'serio' : '' }; // «serio» no se guarda: solo cambia cómo te despide
  salirDeCharla();
  ir('#/resumen', { reemplazar: true });
}

// ---------- Fase 2B: «Más español, por favor» ----------
/**
 * Baja un peldaño SOLO para el resto de esta charla (el guardado no cambia; para fijarlo está Perfil).
 * Cuenta como charla no buena (la cuenta para subir vuelve a 0). La tutora lo nota en su siguiente turno: el aviso va
 * dentro de la misma petición del turno (0 peticiones extra).
 */
function masEspanol() {
  const yo = s;
  if (!yo || !ui || yo.peldano <= 1) return;
  yo.peldano -= 1;
  yo.masEspanol++;
  yo.avisoIdioma = true;
  ui.masEspanol.hidden = yo.peldano <= 1;
  const p = peldano.PELDANOS[yo.peldano];
  ui.lista.append(h('div', { class: 'aclaracion-local nota-peldano', id: 'nota-mas-espanol' }, `Listo: en esta charla la tutora te habla con más español (peldaño ${yo.peldano} de ${peldano.TOTAL}: ${p.nombre.toLowerCase()}). Lo nota en su siguiente respuesta.`));
  diag.registrar(`más español: peldaño ${yo.peldano + 1} → ${yo.peldano} en esta charla (0 peticiones extra)`);
  bajar();
}

/** Celebración pequeña al abrir la charla después de subir de peldaño. */
function tarjetaPeldano(a) {
  const p = peldano.PELDANOS[a.a];
  return h(
    'div',
    { class: 'tarjeta-peldano', id: 'tarjeta-peldano', role: 'status' },
    h('span', { class: 'tarjeta-peldano-icono', 'aria-hidden': 'true' }, icono('medalla')),
    h('div', {}, h('strong', {}, `Peldaño ${a.a} de ${peldano.TOTAL}: ${p.nombre}`), h('small', { class: 'suave' }, p.detalle))
  );
}

// ---------- Pintar ----------
/** Los tres puntos de «está escribiendo», desde que envías hasta que llega su primera frase. */
function ponerEscribiendo() {
  if (!ui) return;
  quitarEscribiendo();
  ui.lista.append(h('div', { class: 'escribiendo', role: 'status', 'aria-label': `${tutora(s && s.tutora).NOMBRE} está pensando` }, h('i'), h('i'), h('i')));
  bajar();
}
function quitarEscribiendo() {
  if (ui) for (const e of ui.lista.querySelectorAll('.escribiendo')) e.remove();
}

/** Abre por adelantado las conexiones (sin pedir nada): el primer sonido no paga ese tiempo. */
function abrirCamino() {
  for (const e of document.querySelectorAll('link[data-camino]')) e.remove();
  for (const u of ['https://generativelanguage.googleapis.com', 'https://hi-voz.hi-voz.workers.dev'])
    document.head.append(h('link', { rel: 'preconnect', href: u, crossorigin: 'anonymous', dataset: { camino: '1' } }));
}

/** Baja en segundo plano unas pocas frases fijas por charla hasta tenerlas todas en el teléfono. */
function prepararFrasesFijas(yo) {
  const es = peldano.bancoEspanol(yo.peldano);
  const b = es || tutora(yo.tutora).BANCO.normal;
  const lista = [...Object.values(b.reaccion).flat(), ...b.celebra.flatMap((x) => voz.frases(x)), ...(es ? [...b.otraVez, ...b.rescate].flatMap((x) => voz.frases(x)) : [])];
  setTimeout(() => voz.precargarFijas([...new Set(lista)], es ? 'es' : 'en', () => yo.viva && !yo.ocupado).catch(() => {}), 2500);
}

function burbujaEva() {
  const escuchar = h('button', { class: 'btn btn-principal btn-escuchar', hidden: true }, `Toca para escuchar a ${tutora().NOMBRE}`);
  const burbuja = h('div', { class: 'burbuja eva-dice' }, h('div', { class: 'texto' }, ''), escuchar);
  return { burbuja, escuchar };
}

function completarBurbujaEva(burbuja, escuchar, r, cola) {
  const caja = burbuja.querySelector('.texto');
  if (!caja.textContent.trim()) caja.textContent = r.respuesta_en;
  const trad = h('div', { class: 'traduccion' }, r.respuesta_es);
  const verTrad = db().ajustes.traduccion !== false;
  trad.hidden = !verTrad || !r.respuesta_es;
  const btnTrad = h('button', { class: 'btn-mini', 'aria-label': 'Mostrar u ocultar traducción' }, verTrad ? 'Ocultar traducción' : 'Traducir');
  // Fase 2B: cada toque que MUESTRA la traducción cuenta para subir de peldaño (comprensión).
  const yo = s;
  if (yo && verTrad && r.respuesta_es) yo.traducirAuto++;
  btnTrad.addEventListener('click', () => {
    trad.hidden = !trad.hidden;
    btnTrad.textContent = trad.hidden ? 'Traducir' : 'Ocultar traducción';
    if (!trad.hidden && yo && yo.viva) {
      yo.traducir++;
      diag.registrar(`traducir: ${yo.traducir} toque(s) en esta charla`);
    }
  });
  const decir = () => {
    escuchar.hidden = true;
    voz.hablar(r.respuesta_en, {
      guardar: false, // improvisado: no se va a repetir otro día
      onInicio: () => ui && ui.avatar.estado('hablando'),
      onFin: () => ui && s && !s.grabando && ui.avatar.estado('reposo'),
      onBloqueada: () => {
        escuchar.hidden = false;
        bajar();
      },
    }, idiomaDe);
  };
  escuchar.onclick = () => {
    voz.desbloquear(false);
    decir(); // dentro del toque: iPhone deja hablar
  };
  burbuja.querySelector('.texto').after(trad);
  burbuja.append(h('div', { class: 'acciones' }, h('button', { class: 'btn-mini', 'aria-label': 'Escuchar otra vez', onclick: decir }, icono('sonido')), r.respuesta_es ? btnTrad : null));
  if (ui) ui.avatar.emocion(r.emocion);
  bajar();
}

/** Gesto de Eva según lo que pasó en el turno (además de la cara que eligió Gemini). */
function reaccionar(r, celebrar) {
  if (!ui) return;
  const a = ui.avatar;
  if (r.serio) return a.gesto('asentir'); // fase 8B: ni ceja, ni risa, ni pulgar
  if (celebrar) return a.gesto('celebrar');
  if (r.correccion || r.aclaracion) return a.gesto(s && s.tutora === 'zuri' && r.correccion ? 'ceja' : 'duda');
  if (r.emocion === 'risa') return a.gesto('reir');
  if (r.emocion === 'sorprendida') return a.gesto('sorpresa');
  if (r.emocion === 'celebrando') return a.gesto('pulgar');
  a.gesto(Math.random() < 0.6 ? 'asentir' : 'pulgar');
}

/** Tarjeta de la frase del día (nueva) o de la que toca repasar. */
function tarjetaFrase(f, tipo) {
  voz.preparar(f.ejemplo || f.en);
  return h(
    'div',
    { class: 'frase-dia', dataset: { en: String(f.en).toLowerCase() } },
    h('span', { class: 'fd-etq' }, tipo === 'repaso' ? 'Repaso de hoy' : 'Frase del día'),
    h('span', { class: 'fd-en' }, f.en),
    h('span', {}, [f.es, f.explicacion].filter(Boolean).join(' · ')),
    f.ejemplo && h('span', { class: 'fd-ej' }, f.ejemplo),
    h('button', { class: 'btn-mini', 'aria-label': `Escuchar ${f.en}`, onclick: () => voz.hablar(f.ejemplo || f.en) }, icono('sonido'))
  );
}

/** Fase 1.7: bajo tu burbuja hablada, la línea de fluidez y «Escúchate». Devuelve el pie (o null). */
function pieHablado(burbuja, medida, audio) {
  const viejo = burbuja.nextElementSibling;
  if (viejo && viejo.classList.contains('pie-hablado')) viejo.remove();
  const linea = medida ? fluidez.lineaTurno(medida) : '';
  const boton = botonEscucharme(audio);
  if (!linea && !boton) return null;
  const pie = h('div', { class: 'pie-hablado' }, linea && h('small', { class: 'linea-fluidez' }, linea), boton);
  burbuja.after(pie);
  return pie;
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
  if (si && !ya) burbuja.append(h('small', { class: 'no-enviada' }, 'No enviada'));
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
  if (ui.lista.querySelector('.tapada')) return aviso('Las ideas salen con el texto.');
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
