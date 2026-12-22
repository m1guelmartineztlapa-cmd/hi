// Fase 1.7: «Reto de 1 minuto» (fluidez).
// 1) Eliges 30 o 60 s y un tema. 2) Hablas sin parar: no corta por silencio, solo por tiempo o al tocar.
// 3) Al instante: tus números de fluidez medidos en el teléfono. 4) UNA petición a Gemini: tu versión mejorada.
// 5) «Dila tú»: la repites y el teléfono colorea cada palabra (0 peticiones). Cuenta para minutos y racha.
import { h, aviso } from '../util.js';
import { db, guardar, guardarSesion, actualizarSesion, registrarPronunciacion, registrarVocabulario } from '../store.js';
import * as gemini from '../gemini.js';
import * as grab from '../grabadora.js';
import * as reco from '../reconocimiento.js';
import * as voz from '../voz.js';
import * as diag from '../diag.js';
import * as fluidez from '../fluidez.js';
import { alinear, paraPracticar } from '../pronunciacion.js';
import { pronunciacionDe, botonEscucharme } from '../ui-pronunciacion.js';
import { tarjetaFluidez } from './resumen.js';
import { icono } from '../iconos.js';
import { comenta } from '../anfitriona.js';
import { ir } from '../app.js';

// Temas propios, fáciles para A1-A2 (en inglés lo que se dice; en español la ayuda).
export const TEMAS = [
  { en: 'What did you eat for breakfast today?', es: 'Tu desayuno de hoy', ayuda: 'Qué comiste, con quién, si te gustó.' },
  { en: 'Describe your favorite place in your city.', es: 'Tu lugar favorito de tu ciudad', ayuda: 'Dónde está, cómo es, qué haces ahí.' },
  { en: 'Describe a normal day at university.', es: 'Un día normal en la universidad', ayuda: 'A qué hora llegas, qué clases, qué haces después.' },
  { en: 'What is your favorite food? Why?', es: 'Tu comida favorita', ayuda: 'Qué es, quién la cocina, cuándo la comes.' },
  { en: 'What did you do last weekend?', es: 'Tu último fin de semana', ayuda: 'Usa el pasado: I went, I watched, I ate…' },
  { en: 'Talk about a person who is important to you.', es: 'Una persona importante para ti', ayuda: 'Quién es, cómo es, por qué es importante.' },
  { en: 'What are your plans for your next vacation?', es: 'Tus planes para las vacaciones', ayuda: 'Usa «I want to…», «I am going to…».' },
  { en: 'What do you use your phone for every day?', es: 'Para qué usas tu teléfono', ayuda: 'Apps, mensajes, música, estudiar…' },
  { en: 'Talk about a movie or a series you like.', es: 'Una película o serie que te guste', ayuda: 'De qué trata, quién sale, por qué te gusta.' },
  { en: 'Describe your home.', es: 'Tu casa', ayuda: 'Cuántos cuartos, cuál es tu lugar favorito, con quién vives.' },
  { en: 'What job would you like to have? Why?', es: 'Un trabajo que te gustaría', ayuda: '«I would like to be…» y el porqué.' },
  { en: 'Talk about something you learned recently.', es: 'Algo que aprendiste hace poco', ayuda: 'Qué fue, cómo lo aprendiste, si fue difícil.' },
];
export const DURACIONES = [30, 60];

let r = null; // estado del reto en curso
let ui = null;
/** Solo lectura, para las pruebas automáticas. */
export const retoActual = () => r;

export function salirDelReto() {
  if (!r) return;
  r.viva = false;
  clearInterval(r.reloj);
  if (r.grabando) {
    grab.cancelar();
    if (r.oyente) r.oyente.cancelar();
  }
  if (r.ctrl) r.ctrl.abort();
  voz.callar();
  r = null;
  ui = null;
}

const temaAzar = (menos) => {
  const op = TEMAS.filter((t) => t !== menos);
  return op[Math.floor(Math.random() * op.length)];
};

export function reto() {
  salirDelReto();
  const ajustes = db().ajustes;
  r = { viva: true, fase: 'elegir', tema: temaAzar(), duracion: DURACIONES.includes(ajustes.retoDuracion) ? ajustes.retoDuracion : 30, sesion: null, inicio: null };
  ui = {};
  ui.cuerpo = h('div', { class: 'reto-cuerpo' });
  const vista = h(
    'section',
    { class: 'pantalla reto' },
    h('header', { class: 'barra-reto' }, h('button', { class: 'btn-redondo', id: 'salir-reto', 'aria-label': 'Salir del reto', onclick: () => ir('#/hablar') }, icono('cerrar')), h('strong', {}, 'Reto de 1 minuto')),
    ui.cuerpo
  );
  pintarElegir();
  return vista;
}

function pintarElegir() {
  const tema = r.tema;
  ui.cuerpo.replaceChildren(
    comenta('Habla sin parar. Equivocarse vale; quedarse callado, no tanto. En la radio eso cuesta caro.'),
    h(
      'div',
      { class: 'tarjeta tema-reto', id: 'tema-reto' },
      h('small', { class: 'suave' }, 'Tu tema'),
      h('h2', {}, tema.en),
      h('p', {}, tema.es),
      h('small', { class: 'suave' }, `${tema.ayuda}`),
      h('button', { type: 'button', class: 'btn-mini', id: 'otro-tema', onclick: () => ((r.tema = temaAzar(r.tema)), pintarElegir()) }, 'Otro tema')
    ),
    h(
      'div',
      { class: 'selector-duracion', role: 'radiogroup', 'aria-label': 'Duración' },
      DURACIONES.map((d) =>
        h('button', { type: 'button', class: `btn-dur ${d === r.duracion ? 'activa' : ''}`, role: 'radio', 'aria-checked': String(d === r.duracion), dataset: { segundos: d }, onclick: () => ((r.duracion = d), (db().ajustes.retoDuracion = d), guardar(), pintarElegir()) }, `${d} s`)
      )
    ),
    h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'empezar-reto', onclick: empezar }, icono('mic'), ` Empezar (${r.duracion} s)`)
  );
}

// ---------- Grabar ----------
/** Graba con el reconocimiento del teléfono. sinCorte: no para por silencio. Devuelve {res, texto}. */
function grabar({ sinCorte, segundos, onNivel, alParar }) {
  r.oyente = null;
  grab.sesionGrabar();
  if (db().ajustes.entradaVoz !== 'audio' && reco.disponible()) {
    try {
      r.oyente = reco.escuchar({ onParcial: (t) => ui && ui.oido && (ui.oido.textContent = t ? `«${t.slice(-60)}»` : '') });
    } catch {
      r.oyente = null;
    }
  }
  return grab.empezar({ sinCorte, tope: segundos, onNivel, onSilencio: alParar, onTope: alParar });
}

async function terminarGrabacion() {
  const oyente = r.oyente;
  r.oyente = null;
  r.grabando = false;
  const [res, oido] = await Promise.all([grab.terminar(), oyente ? oyente.terminar() : Promise.resolve(null)]);
  voz.prepararSesionAudio(true);
  return { res, texto: (oido && oido.texto) || '' };
}

function empezar() {
  if (r.grabando) return;
  voz.callar();
  r.inicio = r.inicio || Date.now();
  r.fase = 'grabando';
  r.restan = r.duracion;
  ui.cuenta = h('div', { class: 'cuenta-reto', id: 'cuenta-reto', style: `--frac:1` }, h('span', {}, String(r.restan)));
  ui.oido = h('p', { class: 'oido-reto suave' });
  ui.nivel = h('span', { class: 'mic-nivel' });
  const parar = h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'parar-reto', onclick: () => pararReto('toque') }, 'Terminar');
  ui.cuerpo.replaceChildren(h('h2', { class: 'tema-corto' }, r.tema.en), ui.cuenta, ui.oido, parar);
  const yo = r;
  grabar({ sinCorte: true, segundos: r.duracion + 1, onNivel: (n) => ui && ui.cuenta.style.setProperty('--nivel', n.toFixed(2)), alParar: () => pararReto('tope') })
    .then(() => {
      if (!yo.viva) return grab.cancelar();
      yo.grabando = true;
      yo.t0 = performance.now();
      yo.reloj = setInterval(() => {
        const quedan = Math.max(0, yo.duracion - Math.floor((performance.now() - yo.t0) / 1000));
        if (!ui) return;
        ui.cuenta.firstChild.textContent = String(quedan);
        ui.cuenta.style.setProperty('--frac', (quedan / yo.duracion).toFixed(3));
        if (quedan <= 0) pararReto('tiempo');
      }, 250);
    })
    .catch((e) => {
      diag.registrar('reto: no se pudo abrir el micrófono', { error: e });
      aviso(`No pude abrir el micrófono (${(e && e.name) || 'Error'}). Revisa el permiso del micrófono.`, 6000);
      pintarElegir();
    });
}

async function pararReto(motivo) {
  if (!r || !r.grabando) return;
  const yo = r;
  clearInterval(yo.reloj);
  let fin;
  try {
    fin = await terminarGrabacion();
  } catch (e) {
    diag.registrar('reto: fallo al terminar', { error: e });
    return aviso('No pude leer la grabación. Intenta otra vez.');
  }
  if (!yo.viva) return;
  diag.registrar(`reto: parado por ${motivo}`, { detalle: `${fin.res.segundos.toFixed(1)} s, ${fin.texto.split(/\s+/).filter(Boolean).length} palabras` });
  if (!fin.texto && !fin.res.conVoz) {
    aviso('No te escuché. Acerca el teléfono y vuelve a intentarlo.');
    return pintarElegir();
  }
  yo.texto = fin.texto;
  yo.audio = fin.res.base64;
  yo.medida = fluidez.medirTurno(fin.texto, fin.res.analisis);
  yo.fluidez = fluidez.resumirSesion([yo.medida]);
  const anterior = [...db().sesiones].reverse().find((x) => x.tipo === 'reto' && x.fluidez);
  // Se guarda ya (aunque Gemini falle, el minuto cuenta).
  yo.sesion = guardarSesion({
    inicio: new Date(yo.inicio).toISOString(),
    segundos: Math.round((Date.now() - yo.inicio) / 1000),
    minutos: Math.round((Date.now() - yo.inicio) / 60000),
    tipo: 'reto',
    escenario: 'reto',
    turnos: 1,
    hablados: 1,
    categorias: {},
    resumen: { temas: [] },
    fluidez: yo.fluidez,
    reto: { tema: yo.tema.en, duracion: yo.duracion, palabras: yo.medida ? yo.medida.palabras : 0 },
  });
  yo.fase = 'resultado';
  ui.mejora = h('div', { class: 'tarjeta mejora-reto', id: 'mejora-reto' }, h('p', { class: 'suave' }, 'Preparando tu versión mejorada…'));
  ui.cuerpo.replaceChildren(
    h('h2', { class: 'tema-corto' }, yo.tema.en),
    yo.fluidez
      ? tarjetaFluidez(yo.fluidez, anterior && anterior.fluidez, { titulo: 'Tu minuto, medido' })
      : h('div', { class: 'tarjeta' }, h('p', {}, 'Fue muy corto para medir la fluidez (menos de 3 palabras o 1,5 s de voz).')),
    h(
      'div',
      { class: 'tarjeta dijiste-reto', id: 'dijiste-reto' },
      h('small', { class: 'suave' }, 'Lo que entendió el teléfono'),
      h('p', {}, yo.texto ? `«${yo.texto}»` : '(no entendió palabras: se manda tu audio)'),
      botonEscucharme(yo.audio)
    ),
    ui.mejora
  );
  pedirMejora();
}

async function pedirMejora() {
  const yo = r;
  yo.ctrl = new AbortController();
  let m;
  try {
    m = await gemini.reto(
      { texto: yo.texto, audio: yo.texto ? null : yo.audio, tema: yo.tema, segundos: yo.duracion },
      { senal: yo.ctrl.signal, onEspera: (t) => ui && (ui.mejora.firstChild.textContent = t) }
    );
  } catch (e) {
    if (!yo.viva || (e && e.tipo === 'cancelado')) return;
    diag.registrar('reto: falló la versión mejorada', { error: e });
    ui.mejora.replaceChildren(h('p', {}, (e && e.message) || 'No se pudo pedir la versión mejorada.'), h('button', { type: 'button', class: 'btn btn-principal', id: 'reintentar-reto', onclick: () => (ui.mejora.replaceChildren(h('p', { class: 'suave' }, 'Preparando tu versión mejorada…')), pedirMejora()) }, 'Reintentar'));
    return;
  } finally {
    yo.ctrl = null;
  }
  if (!yo.viva) return;
  yo.mejora = m;
  registrarVocabulario(m.vocabulario);
  actualizarSesion(yo.sesion, { reto: { ...yo.sesion.reto, version: m.version_mejorada, correcciones: m.correcciones.length } });
  ui.resultadoDila = h('div', { class: 'resultado-dila', id: 'resultado-dila' });
  ui.botonDila = h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'dila-reto', onclick: dila }, icono('mic'), ' Dila tú');
  ui.mejora.replaceChildren(
    h('small', { class: 'suave' }, 'Tu versión mejorada'),
    h('p', { class: 'version-mejorada', id: 'version-mejorada' }, m.version_mejorada),
    h('button', { type: 'button', class: 'btn-mini', id: 'oir-version', onclick: () => voz.hablar(m.version_mejorada) }, 'Escúchala'),
    m.correcciones.length
      ? h('ul', { class: 'lista-simple correcciones-reto' }, m.correcciones.map((c) => h('li', { class: 'error-resumen' }, h('div', { class: 'tachado' }, c.dijiste), h('div', { class: 'bien' }, c.mejor), h('small', { class: 'suave' }, c.por_que))))
      : null,
    m.vocabulario.length ? h('p', { class: 'suave pequeno' }, `Nuevo: ${m.vocabulario.map((v) => `${v.en} (${v.es})`).join(' · ')}`) : null,
    m.comentario && h('p', { class: 'animo' }, m.comentario),
    ui.botonDila,
    ui.resultadoDila,
    h('div', { class: 'fila-reto' }, h('button', { type: 'button', class: 'btn', id: 'otro-reto', onclick: () => ((r.tema = temaAzar(r.tema)), (r.inicio = null), pintarElegir()) }, 'Otro reto'), h('button', { type: 'button', class: 'btn', onclick: () => ir('#/inicio') }, 'Terminar'))
  );
}

/** «Dila tú»: repites la versión mejorada; el teléfono colorea cada palabra (0 peticiones a Gemini). */
function dila() {
  const yo = r;
  if (yo.grabando) return pararDila();
  voz.callar();
  ui.botonDila.textContent = 'Abriendo el micrófono…';
  const segundos = Math.min(60, 8 + yo.mejora.version_mejorada.split(/\s+/).length);
  grabar({ sinCorte: false, segundos, onNivel: () => {}, alParar: () => pararDila() })
    .then(() => {
      if (!yo.viva) return grab.cancelar();
      yo.grabando = true;
      ui.botonDila.textContent = 'Terminar';
      ui.botonDila.classList.add('grabando');
    })
    .catch((e) => {
      diag.registrar('reto: no se pudo abrir el micrófono para «dila»', { error: e });
      ui.botonDila.textContent = 'Dila tú';
      aviso('No pude abrir el micrófono.');
    });
}

async function pararDila() {
  if (!r || !r.grabando) return;
  const yo = r;
  ui.botonDila.classList.remove('grabando');
  const fin = await terminarGrabacion();
  if (!yo.viva) return;
  ui.botonDila.replaceChildren(icono('mic'), ' Otra vez');
  if (!fin.texto) {
    ui.resultadoDila.replaceChildren(h('p', { class: 'suave' }, 'El teléfono no entendió palabras. Habla un poco más fuerte y prueba otra vez.'), botonEscucharme(fin.res.base64));
    return;
  }
  const caja = pronunciacionDe(yo.mejora.version_mejorada, fin.texto, fin.res.base64);
  const res = caja._resultado || alinear(yo.mejora.version_mejorada, fin.texto);
  const practicar = paraPracticar(res);
  yo.intentos = (yo.intentos || 0) + 1;
  yo.mejor = Math.max(yo.mejor || 0, res.porcentaje);
  ui.resultadoDila.replaceChildren(
    h('p', { class: 'porcentaje-dila', id: 'porcentaje-dila' }, res.porcentaje >= 90 ? `${res.porcentaje} % entendido` : `${res.porcentaje} % entendido`),
    caja,
    botonEscucharme(fin.res.base64, 'Escúchate'),
    h('button', { type: 'button', class: 'btn-mini', onclick: () => voz.hablar(yo.mejora.version_mejorada) }, 'La tutora')
  );
  registrarPronunciacion(practicar.map((p) => ({ palabra: p.palabra, consejo: p.estado === 'parecida' ? `En el reto, el teléfono oyó «${p.oida}».` : 'En el reto, el teléfono no la oyó.', origen: 'telefono' })));
  actualizarSesion(yo.sesion, {
    segundos: Math.round((Date.now() - yo.inicio) / 1000),
    minutos: Math.round((Date.now() - yo.inicio) / 60000),
    hablados: 1 + yo.intentos,
    reto: { ...yo.sesion.reto, entendido: yo.mejor, intentos: yo.intentos, practicar: practicar.map((p) => p.palabra).slice(0, 8) },
  });
  diag.registrar(`reto: «dila» ${res.porcentaje} % entendido, 0 peticiones a Gemini`);
}
