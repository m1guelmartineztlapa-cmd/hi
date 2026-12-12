// Pantalla de conversación: Mía arriba, burbujas abajo, micrófono/teclear/Inspírame.
// Cada acción (apertura, turno, resumen) hace UNA sola petición a Gemini.
import { h, aviso } from '../util.js';
import { escenario } from '../datos.js';
import { db, guardar, registrarError, registrarVocabulario, registrarPronunciacion, guardarSesion, registrarNivelSesion, NIVELES } from '../store.js';
import * as gemini from '../gemini.js';
import * as grab from '../grabadora.js';
import * as voz from '../voz.js';
import * as diag from '../diag.js';
import { Avatar } from '../avatar.js';
import { ir } from '../app.js';

let s = null; // sesión en curso
let ui = null;
export let ultimoResumen = null;

const ICONO_MIC = '<svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><rect x="9" y="2.5" width="6" height="12" rx="3" fill="currentColor"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const ICONO_STOP = '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2.5" fill="currentColor"/></svg>';

export function charla(id) {
  salirDeCharla();
  const esc = escenario(id);
  s = { escenario: esc.id, inicio: Date.now(), turnos: [], correcciones: [], vocabulario: [], ocupado: false, grabando: false, arrancando: false, viva: true, hablados: 0 };
  const avatar = new Avatar('grande');
  ui = { avatar };

  ui.lista = h('div', { class: 'chat', 'aria-live': 'polite' });
  ui.estado = h('div', { class: 'estado-chat', hidden: true });
  ui.sugerencias = h('div', { class: 'sugerencias', hidden: true });
  ui.textoEntrada = h('input', { class: 'campo', type: 'text', placeholder: 'Escribe en inglés…', enterkeyhint: 'send', autocomplete: 'off' });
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
      h('button', { class: 'btn btn-secundario btn-chico', onclick: terminar, id: 'terminar' }, 'Terminar')
    ),
    h('div', { class: 'escena' }, avatar.el),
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
  if (!db().ajustes.avisoSilencio) {
    db().ajustes.avisoSilencio = true;
    guardar();
    setTimeout(() => aviso('Si no oyes a Mía, quita el modo silencio del iPhone y sube el volumen.', 6000), 400);
  }
  setTimeout(abrir, 0);
  return vista;
}

/** Un solo disparo por toque: pointerup (rápido en iPhone) o click (teclado), nunca los dos. */
function escucharToque(boton, fn) {
  // Tras un pointerup, el click que lo sigue es el mismo toque: se ignora una vez.
  // (No por tiempo: si la página va lenta, el click puede llegar tarde.)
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
  if (s.grabando || s.arrancando) grab.cancelar();
  voz.callar();
  ui && ui.avatar.destruir();
  s = null;
}

// ---------- Flujo ----------
async function abrir() {
  const yo = s;
  ocupado(true);
  ui.avatar.estado('pensando');
  try {
    const r = await gemini.abrirSesion(yo, { onEspera: mostrarEspera });
    if (!yo.viva) return;
    agregarMia(r);
  } catch (e) {
    if (!yo.viva) return;
    fallo(e, abrir);
  } finally {
    if (yo.viva) ocupado(false);
  }
}

async function enviar(entrada, burbuja) {
  if (!s || s.ocupado) return;
  const yo = s;
  ocultarEstado();
  ui.sugerencias.hidden = true;
  burbuja = burbuja || agregarMiBurbuja(entrada.audio ? '🎙 …' : entrada.texto);
  burbuja.classList.remove('fallida');
  ocupado(true);
  voz.callar();
  ui.avatar.estado('pensando');
  try {
    const r = await gemini.turno(yo, entrada, { onEspera: mostrarEspera });
    if (!yo.viva) return;
    const texto = r.transcripcion || (entrada.audio ? '(no se entendió el audio)' : entrada.texto);
    burbuja.querySelector('.texto').textContent = texto;
    yo.turnos.push({ quien: 'yo', texto, audio: !!entrada.audio, nivel: r.nivel_turno });
    if (entrada.audio) yo.hablados++;
    if (r.correccion) {
      yo.correcciones.push(r.correccion);
      registrarError(r.correccion);
      const modo = db().perfil.correccion;
      if (modo === 'momento' || !modo || (modo === 'importantes' && r.correccion.importancia === 'alta')) {
        burbuja.after(tarjetaQuickFix(r.correccion));
      }
    }
    registrarVocabulario(r.vocabulario);
    for (const v of r.vocabulario) if (!yo.vocabulario.some((x) => x.en.toLowerCase() === v.en.toLowerCase())) yo.vocabulario.push(v);
    registrarPronunciacion(r.pronunciacion);
    agregarMia(r);
  } catch (e) {
    if (!yo.viva) return;
    burbuja.classList.add('fallida');
    fallo(e, () => enviar(entrada, burbuja));
  } finally {
    if (yo.viva) ocupado(false);
  }
}

function enviarTexto(t) {
  t = String(t || '').trim();
  if (!t) return;
  ui.textoEntrada.value = '';
  enviar({ texto: t });
}

// ---------- Micrófono ----------
function ponerMic(estado) {
  ui.mic.dataset.estado = estado;
  const grab = estado === 'grabando';
  ui.mic.classList.toggle('grabando', grab);
  ui.mic.innerHTML = grab ? ICONO_STOP : ICONO_MIC;
  ui.mic.prepend(ui.nivel);
  ui.nivel.style.setProperty('--nivel', 0);
  ui.mic.setAttribute('aria-label', grab ? 'Terminar de hablar' : 'Micrófono: toca para hablar');
  ui.micTxt.textContent = grab ? 'Te escucho… toca para terminar' : estado === 'abriendo' ? 'Abriendo el micrófono…' : 'Toca para hablar';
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
  voz.desbloquear(); // también desbloquea la voz en este mismo toque
  voz.callar();
  ui.avatar.estado('reposo');
  s.arrancando = true;
  ponerMic('abriendo');
  const yo = s;
  // empezar() crea el AudioContext de forma síncrona, todavía dentro del toque.
  grab
    .empezar({
      onNivel: (n) => ui && ui.nivel.style.setProperty('--nivel', n.toFixed(2)),
      onSilencio: () => pararMic('silencio'),
      onTope: () => pararMic('tope'),
    })
    .then(() => {
      if (!yo.viva) return grab.cancelar();
      yo.arrancando = false;
      yo.grabando = true;
      ponerMic('grabando');
    })
    .catch((e) => {
      yo.arrancando = false;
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
  yo.grabando = false;
  ponerMic('listo');
  let res;
  try {
    res = await grab.terminar();
  } catch (e) {
    diag.registrar('micro: fallo al terminar', { error: e });
    return aviso(`No pude leer la grabación (${e.name}). Intenta otra vez.`);
  }
  if (!yo.viva) return;
  diag.registrar(`micro: parado por ${motivo}`, { detalle: `${res.segundos.toFixed(1)} s, voz=${res.conVoz}` });
  if (res.segundos < 0.5 || !res.conVoz) return aviso('No te escuché, intenta otra vez.');
  enviar({ audio: res.base64 });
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
  if (!yo.turnos.some((t) => t.quien === 'yo')) {
    salirDeCharla();
    return ir('#/inicio');
  }
  if (yo.ocupado) return;
  ocupado(true);
  ui.avatar.estado('pensando');
  mostrarEstado('Preparando tu resumen…');
  let res;
  try {
    res = await gemini.resumir(yo, { onEspera: mostrarEspera });
  } catch (e) {
    diag.registrar('resumen: falló, se usa el local', { error: e });
    // Sin resumen de la IA: se arma con lo que ya tenemos, sin otra petición.
    res = {
      logros: [`Hiciste ${yo.turnos.filter((t) => t.quien === 'yo').length} turnos en inglés.`],
      errores: yo.correcciones.map((c) => ({ dijiste: c.dijiste, mejor: c.mejor, por_que: c.por_que })),
      palabras: yo.vocabulario.map((v) => ({ en: v.en, es: v.es })),
      temas: [],
      nivel_sesion: nivelDeTurnos(yo.turnos),
      motivo: 'Calculado con el nivel de cada turno.',
      animo: 'No se pudo pedir el resumen a Mía; este es el resumen guardado en tu dispositivo.',
    };
  }
  const segundos = Math.round((Date.now() - yo.inicio) / 1000);
  const registro = {
    inicio: new Date(yo.inicio).toISOString(),
    segundos,
    minutos: Math.round(segundos / 60),
    tipo: yo.escenario === 'libre' ? 'libre' : 'roleplay',
    escenario: yo.escenario,
    turnos: yo.turnos.filter((t) => t.quien === 'yo').length,
    hablados: yo.hablados,
    nivel_sesion: res.nivel_sesion || null,
    resumen: res,
  };
  guardarSesion(registro);
  const nivel = registrarNivelSesion(res.nivel_sesion, yo.hablados);
  ultimoResumen = { ...registro, correcciones: yo.correcciones, subida: nivel.subio ? { ...nivel, motivo: res.motivo } : null };
  salirDeCharla();
  ir(nivel.subio ? '#/nivel' : '#/resumen');
}

// ---------- Pintar ----------
function agregarMia(r) {
  s.turnos.push({ quien: 'mia', texto: r.respuesta_en, es: r.respuesta_es, sugerencias: r.sugerencias });
  const trad = h('div', { class: 'traduccion' }, r.respuesta_es);
  const verTrad = db().ajustes.traduccion !== false;
  trad.hidden = !verTrad;
  const btnTrad = h('button', { class: 'btn-mini', 'aria-label': 'Mostrar u ocultar traducción' }, verTrad ? 'Ocultar traducción' : 'Traducir');
  btnTrad.addEventListener('click', () => {
    trad.hidden = !trad.hidden;
    btnTrad.textContent = trad.hidden ? 'Traducir' : 'Ocultar traducción';
  });
  const escuchar = h('button', { class: 'btn btn-principal btn-escuchar', hidden: true }, '🔊 Toca para escuchar a Mía');
  const decir = () => {
    escuchar.hidden = true;
    voz.hablar(r.respuesta_en, {
      onInicio: () => ui && ui.avatar.estado('hablando'),
      onFin: () => ui && ui.avatar.estado('reposo'),
      onBloqueada: () => {
        escuchar.hidden = false;
        bajar();
      },
    });
  };
  escuchar.addEventListener('click', () => {
    voz.desbloquear();
    decir(); // dentro del toque: iPhone deja hablar
  });
  const burbuja = h(
    'div',
    { class: 'burbuja mia-dice' },
    h('div', { class: 'texto' }, r.respuesta_en),
    trad,
    escuchar,
    h('div', { class: 'acciones' }, h('button', { class: 'btn-mini', 'aria-label': 'Escuchar otra vez', onclick: decir }, '🔊'), btnTrad)
  );
  ui.lista.append(burbuja);
  pintarSugerencias(r.sugerencias);
  bajar();
  decir();
}

function agregarMiBurbuja(texto) {
  const b = h('div', { class: 'burbuja yo-digo' }, h('div', { class: 'texto' }, texto));
  ui.lista.append(b);
  bajar();
  return b;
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
  const ultima = [...s.turnos].reverse().find((t) => t.quien === 'mia');
  if (!ultima || !ultima.sugerencias || !ultima.sugerencias.length) return aviso('Todavía no hay sugerencias.');
  ui.sugerencias.hidden = !ui.sugerencias.hidden;
  bajar();
}

function alternarTeclado(forzar) {
  ui.filaTexto.hidden = forzar === true ? false : !ui.filaTexto.hidden;
  if (!ui.filaTexto.hidden) ui.textoEntrada.focus();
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
  ui.estado.hidden = true;
  ui.estado.dataset.tipo = '';
  ui.estado.replaceChildren();
}

function fallo(e, reintentar) {
  ui.avatar.estado('reposo');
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
  mostrarEstado(`${(e && e.message) || 'Algo falló.'} [${(e && e.name) || 'Error'}]`, 'error', btn);
}

function bajar() {
  requestAnimationFrame(() => ui && ui.lista.lastElementChild && ui.lista.lastElementChild.scrollIntoView({ block: 'end', behavior: 'smooth' }));
}
