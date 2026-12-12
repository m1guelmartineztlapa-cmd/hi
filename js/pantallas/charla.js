// Pantalla de conversación: Mía arriba, burbujas abajo, micrófono/teclear/Inspírame.
// Cada acción (apertura, turno, resumen) hace UNA sola petición a Gemini.
import { h, aviso } from '../util.js';
import { escenario } from '../datos.js';
import { db, registrarError, registrarVocabulario, registrarPronunciacion, guardarSesion } from '../store.js';
import * as gemini from '../gemini.js';
import * as grab from '../grabadora.js';
import * as voz from '../voz.js';
import { Avatar } from '../avatar.js';
import { ir } from '../app.js';

let s = null; // sesión en curso
let ui = null;
export let ultimoResumen = null;

export function charla(id) {
  salirDeCharla();
  const esc = escenario(id);
  s = { escenario: esc.id, inicio: Date.now(), turnos: [], correcciones: [], vocabulario: [], ocupado: false, grabando: false, viva: true };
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
  ui.mic = h('button', { class: 'btn-mic', 'aria-label': 'Hablar: toca para empezar y toca para terminar', onclick: tocarMic }, h('span', { class: 'mic-icono' }, '🎙'));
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
        h('button', { class: 'btn-lateral', id: 'inspirame', onclick: alternarSugerencias }, h('span', {}, '💡'), h('small', {}, 'Inspírame')),
        h('div', { class: 'mic-caja' }, ui.mic, ui.micTxt),
        h('button', { class: 'btn-lateral', id: 'teclear', onclick: alternarTeclado }, h('span', {}, '⌨'), h('small', {}, 'Teclear'))
      )
    )
  );
  setTimeout(abrir, 0);
  return vista;
}

export function salirDeCharla() {
  if (!s) return;
  s.viva = false;
  if (s.grabando) grab.cancelar();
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
    yo.turnos.push({ quien: 'yo', texto });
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

async function tocarMic() {
  if (!s) return;
  if (s.grabando) return pararMic();
  if (s.ocupado) return;
  if (!grab.soportado()) {
    aviso('Este navegador no deja usar el micrófono. Usa «Teclear».');
    return alternarTeclado(true);
  }
  voz.callar();
  ui.avatar.estado('reposo');
  try {
    await grab.empezar(() => pararMic());
    s.grabando = true;
    ui.mic.classList.add('grabando');
    ui.micTxt.textContent = 'Escuchando… toca para terminar';
  } catch (e) {
    aviso('No pude usar el micrófono. Revisa el permiso (en iPhone: Ajustes › Safari › Micrófono) o usa «Teclear».', 6000);
    alternarTeclado(true);
  }
}

function pararMic() {
  if (!s || !s.grabando) return;
  s.grabando = false;
  ui.mic.classList.remove('grabando');
  ui.micTxt.textContent = 'Toca para hablar';
  const { base64, segundos } = grab.terminar();
  if (segundos < 0.6) return aviso('Fue muy corto. Toca, habla y vuelve a tocar.');
  enviar({ audio: base64 });
}

async function terminar() {
  if (!s) return;
  const yo = s;
  if (yo.grabando) {
    grab.cancelar();
    yo.grabando = false;
  }
  voz.callar();
  if (!yo.turnos.some((t) => t.quien === 'yo')) {
    salirDeCharla();
    return ir('#/hablar');
  }
  if (yo.ocupado) return;
  ocupado(true);
  ui.avatar.estado('pensando');
  mostrarEstado('Preparando tu resumen…');
  let res;
  try {
    res = await gemini.resumir(yo, { onEspera: mostrarEspera });
  } catch {
    // Sin resumen de la IA: se arma con lo que ya tenemos, sin otra petición.
    res = {
      logros: [`Hiciste ${yo.turnos.filter((t) => t.quien === 'yo').length} turnos en inglés.`],
      errores: yo.correcciones.map((c) => ({ dijiste: c.dijiste, mejor: c.mejor, por_que: c.por_que })),
      palabras: yo.vocabulario.map((v) => ({ en: v.en, es: v.es })),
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
    resumen: res,
  };
  guardarSesion(registro);
  ultimoResumen = { ...registro, correcciones: yo.correcciones };
  salirDeCharla();
  ir('#/resumen');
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
  const decir = () =>
    voz.hablar(r.respuesta_en, {
      onInicio: () => ui && ui.avatar.estado('hablando'),
      onFin: () => ui && ui.avatar.estado('reposo'),
    });
  const burbuja = h(
    'div',
    { class: 'burbuja mia-dice' },
    h('div', { class: 'texto' }, r.respuesta_en),
    trad,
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
  mostrarEstado((e && e.message) || 'Algo falló.', 'error', btn);
}

function bajar() {
  requestAnimationFrame(() => ui && ui.lista.lastElementChild && ui.lista.lastElementChild.scrollIntoView({ block: 'end', behavior: 'smooth' }));
}
