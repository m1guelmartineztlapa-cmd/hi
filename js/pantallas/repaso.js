// Fase 1.8: repaso hablado de tus errores y palabras difíciles (paso 1 de «Tu práctica de hoy»).
// Un ítem a la vez: lo dices, el teléfono lo revisa (0 peticiones a Gemini) y la app decide cuándo vuelve.
import { h } from '../util.js';
import { guardarSesion, actualizarSesion } from '../store.js';
import * as micro from '../microfono.js';
import { segundosContados } from '../practica.js';
import * as voz from '../voz.js';
import * as diag from '../diag.js';
import { revisar } from '../repeticion.js';
import { alinear } from '../pronunciacion.js';
import { fraseColoreada, botonEscucharme } from '../ui-pronunciacion.js';
import { pendientes, registrar, vocabPendiente, cuantosPendientes, guardarNueva, yaLaSabe, otraNueva, inicial, esExpresion, RONDA } from '../repaso.js';
import { cargada, cargarLista, oida } from '../lista-palabras.js';
import { temaDe, apuntar } from '../alumno.js';
import { anotarForma } from '../formas.js';
import { icono } from '../iconos.js';
import { comenta, fraseRepaso, VACIO } from '../anfitriona.js';
import { ir } from '../app.js';

let r = null;
let ui = null;
export const repasoActual = () => r;

export function salirDelRepaso() {
  if (!r) return;
  r.viva = false;
  micro.cancelar();
  voz.callar();
  r = null;
  ui = null;
}

const fecha = (f) => (f ? new Date(`${f}T12:00:00`).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'short' }) : '');

/** param = 'palabras': «Repasar todas» desde «Mis palabras» (fase 3A). */
export function repaso(param) {
  salirDelRepaso();
  const todas = param === 'palabras';
  const items = todas ? vocabPendiente(undefined, { todas: true }) : pendientes().slice(0, RONDA); // de 15 en 15
  r = { viva: true, todas, total: items.length, items: conPresentacion(items, todas), i: 0, resultados: [], inicio: Date.now(), t0: segundosContados(), sesion: null };
  const volver = (r.volver = todas ? '#/palabras' : '#/inicio');
  ui = { cuerpo: h('div', { class: 'reto-cuerpo' }) };
  const vista = h(
    'section',
    { class: 'pantalla reto repaso' },
    h('header', { class: 'barra-reto' }, h('button', { class: 'btn-redondo', id: 'salir-repaso', 'aria-label': 'Salir del repaso', onclick: () => ir(volver) }, icono('cerrar')), h('strong', {}, todas ? 'Repasar todas mis palabras' : 'Repaso de hoy')),
    ui.cuerpo
  );
  if (!cargada()) {
    // La primera vez hay que leer la lista de palabras (décimas de segundo; sin internet y sin guardar, se sigue sin ella).
    const yo = r;
    cargarLista().then((ok) => {
      if (r !== yo) return;
      if (ok) (yo.items = conPresentacion(todas ? vocabPendiente(undefined, { todas: true }) : pendientes().slice(0, RONDA), todas)), (yo.total = yo.items.filter((x) => x.tipo !== 'nueva').length);
      empezar(todas, volver);
    });
  } else empezar(todas, volver);
  return vista;
}

/** Cada palabra nueva se presenta y se pregunta dos o tres tarjetas después. */
function conPresentacion(items, todas) {
  if (todas) return items;
  const out = [];
  const espera = [];
  for (const it of items) {
    if (it.nueva) out.push({ tipo: 'nueva', de: it, modelo: it.modelo }), espera.push({ it, en: out.length + 2 });
    else out.push(it);
    while (espera.length && espera[0].en <= out.length) out.push(espera.shift().it);
  }
  return [...out, ...espera.map((x) => x.it)];
}

function empezar(todas, volver) {
  if (!r.items.length) {
    ui.cuerpo.append(
      comenta(VACIO.repaso),
      h('div', { class: 'tarjeta', id: 'repaso-vacio' }, h('h2', {}, todas ? 'No hay palabras por repasar' : 'Nada que repasar hoy'), h('p', { class: 'suave' }, todas ? 'Todas tus palabras están dominadas o aún no guardas ninguna. Las nuevas salen de tus charlas.' : 'Tus errores y palabras vuelven solos cuando toca (a 1, 3, 7 y 14 días). Hoy, a charlar.')),
      h('button', { class: 'btn btn-principal btn-ancho', onclick: () => ir(volver) }, 'Volver')
    );
  } else pintarItem();
}

/** El audio de lo que toca y de lo que viene, listo antes de que lo pidas. */
export const prepararRepaso = (items) => voz.preparar(items.filter((it) => it.modelo).map((it) => ({ texto: it.modelo, factor: it.tipo === 'error' ? 0 : 0.7 })));

function pintarItem() {
  const it = r.items[r.i];
  const n = r.i;
  prepararRepaso(r.items.slice(n, n + 6));
  r.intentos = 0;
  r.ayuda = false;
  r.acertado = false;
  ui.resultado = h('div', { class: 'resultado-dila', id: 'resultado-repaso' });
  ui.mic = h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'decir-repaso', onclick: tocarMic }, icono('mic'), ' Dilo');
  if (it.tipo === 'nueva') return pintarNueva(it, n);
  // Las presentaciones no cuentan: el número es de tarjetas contestadas.
  const cabecera = h('small', { class: 'suave', id: 'contador-repaso' }, it.prueba ? 'A ver si la sabes' : `${Math.min(r.resultados.filter((x) => !x.sabida).length + 1, r.total)} de ${r.total}`);
  const tarjeta =
    it.tipo === 'vocab'
      ? h(
          'div',
          { class: 'tarjeta tema-reto', id: 'item-repaso', dataset: { tipo: 'vocab' } },
          h('small', { class: 'suave' }, it.practica ? 'Tus palabras · práctica libre' : 'Tus palabras'),
          h('h2', { id: 'palabra-es' }, it.es || '(sin traducción)'),
          h('p', { class: 'suave' }, '¿Cómo se dice en inglés? Dilo en voz alta.'),
          it.ejemplo && h('p', { class: 'ejemplo-hueco', id: 'ejemplo-repaso' }, it.enLista ? it.ejemplo.replace('____', inicial(it.modelo)) : it.ejemplo), // la primera letra distingue «big» de «large»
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
    h('button', { type: 'button', class: 'btn', id: 'saltar-repaso', onclick: () => siguiente(r.acertado ? !r.ayuda : null, n) }, 'Saltar')
  );
  if (it.tipo === 'palabra') setTimeout(() => r && r.i === n && micro.estado() === 'libre' && voz.hablarDespacio(it.modelo), 300);
}

/** Palabra nueva: se ve y se oye antes de preguntarla. */
function pintarNueva(it, n) {
  const p = it.de;
  const oir = () => voz.hablarDespacio(p.modelo, 0.85);
  ui.cuerpo.replaceChildren(
    h('small', { class: 'suave', id: 'contador-repaso' }, esExpresion(p) ? 'Expresión nueva' : 'Palabra nueva'),
    h(
      'div',
      { class: 'tarjeta tema-reto palabra-nueva', id: 'palabra-nueva' },
      h('div', { class: 'pn-palabra' }, h('h2', { id: 'pn-en', lang: 'en' }, p.modelo), h('button', { type: 'button', class: 'btn-oir', id: 'pn-oir', 'aria-label': `Oír «${p.modelo}»`, onclick: oir }, icono('sonido'))),
      h('p', { class: 'pn-es', id: 'pn-es' }, p.es || '(sin traducción)'),
      p.def && h('p', { class: 'pn-def', id: 'pn-def', lang: 'en' }, p.def),
      p.frase && h('p', { class: 'suave', id: 'pn-ejemplo', lang: 'en' }, p.frase)
    ),
    h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'aprenderla', onclick: () => r && r.i === n && (guardarNueva(p), avanzar()) }, 'Aprenderla'),
    h('button', { type: 'button', class: 'btn btn-texto btn-ancho', id: 'ya-la-se', onclick: () => {
      if (!r || r.i !== n) return;
      voz.callar();
      r.items[n] = { ...p, prueba: true };
      pintarItem();
    } }, 'Ya la sé')
  );
  setTimeout(() => r && r.i === n && r.items[n] === it && micro.estado() === 'libre' && oir(), 300);
}

/** Comprobaste una que decías saber. Bien: queda dominada, su pregunta sobra y entra otra. Mal: se queda como nueva. */
function comprobada(it, bien, n) {
  const yo = r;
  if (bien !== true) return bien === false && guardarNueva(it);
  yaLaSabe(it);
  yo.resultados.push({ modelo: it.modelo, es: it.es, tipo: 'vocab', bien: true, sabida: true, dominado: true });
  const j = yo.items.findIndex((x, k) => k > n && x.tipo === 'vocab' && x.modelo === it.modelo);
  const otra = yo.resultados.filter((x) => x.sabida).length < RONDA ? otraNueva(yo.items.map((x) => x.modelo), it.ref.extra) : null;
  if (j >= 0) otra ? (yo.items[j] = otra) : (yo.items.splice(j, 1), yo.total--);
  if (otra) yo.items.splice(n + 1, 0, { tipo: 'nueva', de: otra, modelo: otra.modelo });
}

const tocarMic = () => micro.conBoton(ui.mic, 'Otra vez', { segundos: 20, alTerminar: revisarDicho });

function revisarDicho({ texto: oido, audio }) {
  const yo = r;
  const texto = yo.items[yo.i].tipo === 'vocab' ? oida(oido) : oido;
  const n = yo.i;
  if (!texto) {
    ui.resultado.replaceChildren(h('p', { class: 'suave' }, 'No te entendí. Habla un poco más fuerte y prueba otra vez.'), botonEscucharme(audio));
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
    botonEscucharme(audio)
  );
  if (bien) {
    yo.acertado = true;
    ui.mic.disabled = true;
    setTimeout(() => siguiente(!yo.ayuda, n), 1200);
  } else if (yo.intentos >= 2) {
    if (ui.solucion) ui.solucion.hidden = false;
    if (it.tipo === 'vocab') voz.hablarDespacio(it.modelo);
    else voz.hablar(it.modelo);
    ui.resultado.append(h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'siguiente-repaso', onclick: () => siguiente(false, n) }, 'Siguiente'));
  }
}

/**
 * bien: true / false / null (saltado: no cambia su fecha). Con ayuda, el acierto cuenta como fallo suave (vuelve mañana).
 * n = en cuál estabas: si ya pasaste a otra (tocaste «Saltar» en el segundo que tarda en avanzar), no se hace dos veces.
 */
function siguiente(bien, n) {
  const yo = r;
  if (!yo || yo.i !== n) return;
  micro.cancelar();
  voz.callar();
  const it = yo.items[yo.i];
  if (it.prueba) {
    comprobada(it, bien, n);
    return avanzar();
  }
  if (bien !== null && !it.practica) anotarForma(it.clave, 'decir', bien, { explica: it.ref && it.ref.explica });
  const res = bien === null ? null : registrar(it, bien);
  if (bien !== null && it.tipo === 'error') apuntar(temaDe(it.ref), 'hablado', bien);
  yo.resultados.push({ modelo: it.modelo, es: it.es, tipo: it.tipo, bien, ...(res || {}) });
  avanzar();
}

function avanzar() {
  voz.callar();
  guardarProgreso();
  r.i++;
  if (r.i < r.items.length) return pintarItem();
  final();
}

function guardarProgreso() {
  const yo = r;
  const segundos = segundosContados() - yo.t0; // solo lo que practicaste de verdad (con la app abierta)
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
  const quedan = todas ? 0 : cuantosPendientes();
  ui.cuerpo.replaceChildren(
    comenta(fraseRepaso(bien, rs.length), { emocion: bien ? 'feliz' : 'neutral' }),
    h('div', { class: 'tarjeta', id: 'final-repaso' }, h('h2', {}, `${bien} de ${rs.length} bien`), h(
      'ul',
      { class: 'lista-simple' },
      rs.map((x) => h('li', {}, h('strong', {}, x.modelo), x.tipo === 'vocab' && x.es ? h('span', { class: 'suave' }, ` · ${x.es}`) : null, h('br'), h('small', { class: 'suave' }, x.bien === null ? 'Saltado: sigue pendiente.' : x.sabida ? 'Ya la sabías: no se repasa.' : x.practica ? (x.bien ? 'Bien (práctica: su fecha de repaso no cambia).' : 'Practícala otra vez (su fecha de repaso no cambia).') : x.dominado ? 'Dominado: ya no se repasa.' : x.bien ? `Vuelve el ${fecha(x.proxima)}` : `Vuelve mañana (${fecha(x.proxima)})`)))
    )),
    h('button', { class: 'btn btn-principal btn-ancho', id: 'fin-repaso', onclick: () => ir(volver) }, todas ? 'Volver a Mis palabras' : 'Seguir con mi práctica'),
    ...(quedan ? [h('button', { class: 'btn btn-secundario btn-ancho', id: 'otra-ronda', onclick: () => ir('#/repaso') }, `Otra ronda (${quedan === 1 ? 'queda 1' : `quedan ${quedan}`})`)] : [])
  );
}
