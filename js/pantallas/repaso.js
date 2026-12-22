// Fase 1.8: repaso hablado de tus errores y palabras difíciles (paso 1 de «Tu práctica de hoy»).
// Un ítem a la vez: lo dices, el teléfono lo revisa (0 peticiones a Gemini) y la app decide cuándo vuelve.
import { h, aviso } from '../util.js';
import { db, guardarSesion, actualizarSesion } from '../store.js';
import * as grab from '../grabadora.js';
import * as reco from '../reconocimiento.js';
import * as voz from '../voz.js';
import * as diag from '../diag.js';
import { revisar } from '../repeticion.js';
import { alinear } from '../pronunciacion.js';
import { fraseColoreada, botonEscucharme } from '../ui-pronunciacion.js';
import { pendientes, registrar, vocabPendiente } from '../repaso.js';
import { icono } from '../iconos.js';
import { comenta, fraseRepaso, VACIO } from '../anfitriona.js';
import { ir } from '../app.js';

let r = null;
let ui = null;
export const repasoActual = () => r;

export function salirDelRepaso() {
  if (!r) return;
  r.viva = false;
  if (r.grabando) {
    grab.cancelar();
    if (r.oyente) r.oyente.cancelar();
  }
  voz.callar();
  r = null;
  ui = null;
}

const fecha = (f) => (f ? new Date(`${f}T12:00:00`).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'short' }) : '');

/** param = 'palabras': «Repasar todas» desde «Mis palabras» (fase 3A). */
export function repaso(param) {
  salirDelRepaso();
  const todas = param === 'palabras';
  r = { viva: true, todas, items: todas ? vocabPendiente(undefined, { todas: true }) : pendientes(), i: 0, resultados: [], inicio: Date.now(), sesion: null };
  const volver = (r.volver = todas ? '#/palabras' : '#/inicio');
  ui = { cuerpo: h('div', { class: 'reto-cuerpo' }) };
  const vista = h(
    'section',
    { class: 'pantalla reto repaso' },
    h('header', { class: 'barra-reto' }, h('button', { class: 'btn-redondo', id: 'salir-repaso', 'aria-label': 'Salir del repaso', onclick: () => ir(volver) }, icono('cerrar')), h('strong', {}, todas ? 'Repasar todas mis palabras' : 'Repaso de hoy')),
    ui.cuerpo
  );
  if (!r.items.length) {
    ui.cuerpo.append(
      comenta(VACIO.repaso),
      h('div', { class: 'tarjeta', id: 'repaso-vacio' }, h('h2', {}, todas ? 'No hay palabras por repasar' : 'Nada que repasar hoy'), h('p', { class: 'suave' }, todas ? 'Todas tus palabras están dominadas o aún no guardas ninguna. Las nuevas salen de tus charlas.' : 'Tus errores y palabras vuelven solos cuando toca (a 1, 3, 7 y 14 días). Hoy, a charlar.')),
      h('button', { class: 'btn btn-principal btn-ancho', onclick: () => ir(volver) }, 'Volver')
    );
  } else pintarItem();
  return vista;
}

function pintarItem() {
  const it = r.items[r.i];
  r.intentos = 0;
  r.ayuda = false;
  ui.resultado = h('div', { class: 'resultado-dila', id: 'resultado-repaso' });
  ui.mic = h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'decir-repaso', onclick: tocarMic }, icono('mic'), ' Dilo');
  const cabecera = h('small', { class: 'suave', id: 'contador-repaso' }, `${r.i + 1} de ${r.items.length}`);
  const tarjeta =
    it.tipo === 'vocab'
      ? h(
          'div',
          { class: 'tarjeta tema-reto', id: 'item-repaso', dataset: { tipo: 'vocab' } },
          h('small', { class: 'suave' }, it.practica ? 'Tus palabras · práctica libre' : 'Tus palabras'),
          h('h2', { id: 'palabra-es' }, it.es || '(sin traducción)'),
          h('p', { class: 'suave' }, '¿Cómo se dice en inglés? Dilo en voz alta.'),
          it.ejemplo && h('p', { class: 'ejemplo-hueco', id: 'ejemplo-repaso' }, it.ejemplo),
          h('button', { type: 'button', class: 'btn-mini', id: 'ayuda-repaso', onclick: () => ((r.ayuda = true), voz.hablarDespacio(it.modelo), (ui.solucion.hidden = false)) }, 'No me acuerdo: oírla'),
          (ui.solucion = h('p', { class: 'bien', hidden: true }, it.modelo))
        )
      : it.tipo === 'error'
      ? h(
          'div',
          { class: 'tarjeta tema-reto', id: 'item-repaso', dataset: { tipo: 'error' } },
          h('small', { class: 'suave' }, 'Antes dijiste'),
          h('p', { class: 'tachado' }, it.dijiste),
          h('h2', {}, '¿Cómo se dice bien?'),
          it.pista && h('p', { class: 'suave' }, `${it.pista}`),
          h('button', { type: 'button', class: 'btn-mini', id: 'ayuda-repaso', onclick: () => ((r.ayuda = true), voz.hablar(it.modelo), (ui.solucion.hidden = false)) }, 'Oír la frase bien'),
          (ui.solucion = h('p', { class: 'bien', hidden: true }, it.modelo))
        )
      : h(
          'div',
          { class: 'tarjeta tema-reto', id: 'item-repaso', dataset: { tipo: 'palabra' } },
          h('small', { class: 'suave' }, 'Palabra para practicar'),
          h('h2', {}, it.modelo),
          it.pista && h('p', { class: 'suave' }, it.pista),
          h('button', { type: 'button', class: 'btn-mini', id: 'oir-palabra', onclick: () => voz.hablarDespacio(it.modelo) }, 'Oírla despacio')
        );
  ui.cuerpo.replaceChildren(
    cabecera,
    tarjeta,
    ui.mic,
    ui.resultado,
    h('button', { type: 'button', class: 'btn', id: 'saltar-repaso', onclick: () => siguiente(null) }, 'Saltar')
  );
  if (it.tipo === 'palabra') setTimeout(() => r && voz.hablarDespacio(it.modelo), 300);
}

function tocarMic() {
  const yo = r;
  if (yo.grabando) return parar();
  voz.callar();
  ui.mic.textContent = 'Abriendo el micrófono…';
  yo.oyente = null;
  grab.sesionGrabar();
  if (db().ajustes.entradaVoz !== 'audio' && reco.disponible()) {
    try {
      yo.oyente = reco.escuchar({});
    } catch {
      yo.oyente = null;
    }
  }
  grab
    .empezar({ tope: 20, onSilencio: () => parar(), onTope: () => parar() })
    .then(() => {
      if (!yo.viva) return grab.cancelar();
      yo.grabando = true;
      ui.mic.textContent = 'Terminar';
      ui.mic.classList.add('grabando');
    })
    .catch((e) => {
      diag.registrar('repaso: no se pudo abrir el micrófono', { error: e });
      ui.mic.replaceChildren(icono('mic'), ' Dilo');
      aviso('No pude abrir el micrófono. Revisa el permiso.');
    });
}

async function parar() {
  if (!r || !r.grabando) return;
  const yo = r;
  yo.grabando = false;
  ui.mic.classList.remove('grabando');
  const oyente = yo.oyente;
  yo.oyente = null;
  const [res, oido] = await Promise.all([grab.terminar(), oyente ? oyente.terminar() : Promise.resolve(null)]);
  voz.prepararSesionAudio(true);
  if (!yo.viva) return;
  const texto = (oido && oido.texto) || '';
  ui.mic.replaceChildren(icono('mic'), ' Otra vez');
  if (!texto) {
    ui.resultado.replaceChildren(h('p', { class: 'suave' }, 'No te entendí. Habla un poco más fuerte y prueba otra vez.'), botonEscucharme(res.base64));
    return;
  }
  const it = yo.items[yo.i];
  const colores = alinear(it.modelo, texto);
  // Fase 3A: una palabra de tu vocabulario está bien si dices todas sus palabras (aunque sea dentro de una frase).
  const bien = it.tipo === 'error' ? revisar(texto, { dijiste: it.dijiste, modelo: it.modelo }).ok : it.tipo === 'vocab' ? revisar(texto, { dijiste: it.modelo, modelo: it.modelo }).parecido >= 0.85 : colores.porcentaje === 100;
  yo.intentos++;
  diag.registrar(`repaso: ${it.tipo} «${it.modelo}» ${bien ? 'bien' : 'aún no'} (intento ${yo.intentos}), 0 peticiones a Gemini`);
  ui.resultado.replaceChildren(
    h('p', { class: 'porcentaje-dila', id: 'veredicto-repaso' }, bien ? '¡Bien dicho!' : 'Casi. Escucha y prueba otra vez.'),
    fraseColoreada(colores),
    botonEscucharme(res.base64)
  );
  if (bien) {
    setTimeout(() => yo.viva && siguiente(!yo.ayuda), 1200);
  } else if (yo.intentos >= 2) {
    if (ui.solucion) ui.solucion.hidden = false;
    if (it.tipo === 'vocab') voz.hablarDespacio(it.modelo);
    else voz.hablar(it.modelo);
    ui.resultado.append(h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'siguiente-repaso', onclick: () => siguiente(false) }, 'Siguiente'));
  }
}

/** bien: true / false / null (saltado: no cambia su fecha). Con ayuda, el acierto cuenta como fallo suave (vuelve mañana). */
function siguiente(bien) {
  const yo = r;
  const it = yo.items[yo.i];
  const res = bien === null ? null : registrar(it, bien);
  yo.resultados.push({ modelo: it.modelo, es: it.es, tipo: it.tipo, bien, ...(res || {}) });
  guardarProgreso();
  yo.i++;
  if (yo.i < yo.items.length) return pintarItem();
  final();
}

function guardarProgreso() {
  const yo = r;
  const segundos = Math.round((Date.now() - yo.inicio) / 1000);
  const datos = { segundos, minutos: Math.round(segundos / 60), hablados: yo.resultados.length, repaso: { items: yo.resultados.length, bien: yo.resultados.filter((x) => x.bien).length } };
  if (!yo.sesion) yo.sesion = guardarSesion({ inicio: new Date(yo.inicio).toISOString(), tipo: 'repaso', escenario: 'repaso', turnos: 0, categorias: {}, resumen: { temas: [] }, ...datos });
  else actualizarSesion(yo.sesion, datos);
}

function final() {
  const volver = r.volver;
  const todas = r.todas;
  actualizarSesion(r.sesion, { repaso: { ...r.sesion.repaso, completo: !r.todas, todas: !!r.todas } }); // la ronda entera cuenta como paso hecho («Repasar todas» no: es práctica libre)
  const rs = r.resultados;
  const bien = rs.filter((x) => x.bien).length;
  ui.cuerpo.replaceChildren(
    comenta(fraseRepaso(bien, rs.length), { emocion: bien ? 'feliz' : 'neutral' }),
    h('div', { class: 'tarjeta', id: 'final-repaso' }, h('h2', {}, `${bien} de ${rs.length} bien`), h(
      'ul',
      { class: 'lista-simple' },
      rs.map((x) => h('li', {}, h('strong', {}, x.modelo), x.tipo === 'vocab' && x.es ? h('span', { class: 'suave' }, ` · ${x.es}`) : null, h('br'), h('small', { class: 'suave' }, x.bien === null ? 'Saltado: sigue pendiente.' : x.practica ? (x.bien ? 'Bien (práctica: su fecha de repaso no cambia).' : 'Practícala otra vez (su fecha de repaso no cambia).') : x.dominado ? 'Dominado: ya no se repasa.' : x.bien ? `Vuelve el ${fecha(x.proxima)}` : `Vuelve mañana (${fecha(x.proxima)})`)))
    )),
    h('button', { class: 'btn btn-principal btn-ancho', id: 'fin-repaso', onclick: () => ir(volver) }, todas ? 'Volver a Mis palabras' : 'Seguir con mi práctica')
  );
}
