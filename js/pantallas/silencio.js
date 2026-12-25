// «En silencio»: tus minutos del día sin decir una palabra (en la calle, con familia). Lee, completa, arma frases y escribe.
// Qué toca y por qué lo decide silencio.js con tus errores, tus palabras y tu nivel; aquí solo se pinta y se responde.
// No suena nada, salvo que digas que traes audífonos. El tiempo cuenta para la meta, la racha y la rutina.
// Peticiones a Gemini: como mucho 2 por sesión (una lectura a tu medida y corregir lo que escribes). Sin conexión también funciona.
import { h, hoyLocal, aviso } from '../util.js';
import { db, guardar, guardarSesion, actualizarSesion, registrarError, registrarVocabulario, modoDemo, norm } from '../store.js';
import { segundosContados } from '../practica.js';
import * as cerebro from '../silencio.js';
import * as gemini from '../gemini.js';
import { peligro } from '../serio.js';
import { ponerAyuda, mensajeAyuda } from '../ayuda.js';
import { cargada, cargarLista } from '../lista-palabras.js';
import * as voz from '../voz.js';
import { crearFichas } from '../fichas.js';
import { temaDe, apuntarCorreccion, porqueDe, Mayus } from '../alumno.js';
import { cuantoEspanol, porQue, explicacion, veredicto, siguiente } from '../explicar.js';
import { quieto, RESORTE, SUAVE } from '../movimiento.js';
import { hoyEnMeta, segmentos } from '../componentes.js';
import { inicial, esExpresion } from '../repaso.js';
import { leccion as datosLeccion } from '../lecciones-datos.js';
import { barajar, cargarBanco } from '../lecciones.js';
import { tutora } from '../tutoras.js';
import { comenta } from '../anfitriona.js';
import { icono, macizo } from '../iconos.js';
import { ir } from '../app.js';

let x = null; // lo que está en pantalla: { viva, plan, ses, t0, marca, sesion, lectura }

export function salirDelSilencio() {
  if (!x) return;
  x.viva = false;
  if (x.ctrl) x.ctrl.abort();
  guardarTiempo();
  voz.callar();
  x = null;
}

/** Con la sesión en marcha, la celebración de la meta espera al final (no tapa lo que estás contestando). */
export const silencioAMedias = () => !!(x && x.ses && x.cuerpo.dataset.tipo !== 'final');

const conAudio = () => !!db().ajustes.audifonos;
const decir = (t) => conAudio() && voz.hablar(t);
const minutosQueFaltan = () => {
  const { min, meta } = hoyEnMeta();
  return Math.max(0, meta - min);
};

/** Ruta #/silencio  o  #/silencio/<estructura> (5 minutos solo de eso). */
export function silencio(tema = '') {
  salirDelSilencio();
  if (tema && !datosLeccion(tema)) return void ir('#/silencio');
  voz.enmudecer(!conAudio());
  const falta = minutosQueFaltan();
  x = { viva: true, tema: tema || null, minutos: tema ? 5 : falta || 10, ses: null, sesion: null };
  x.cuerpo = h('div', { class: 'sil-cuerpo' });
  x.barra = h('div', { class: 'sil-barra' });
  x.vista = h(
    'section',
    { class: 'pantalla silencio' },
    h('header', { class: 'barra-reto' }, h('button', { class: 'btn-redondo', id: 'salir-silencio', 'aria-label': 'Salir (se guarda lo que llevas)', onclick: () => ir(x && x.tema ? '#/progreso' : '#/inicio') }, icono('cerrar')), x.barra),
    x.cuerpo
  );
  portada();
  cerebro.cargarLecturas();
  cargarBanco();
  cargarLista().then(() => cerebro.cargarGenerador()).then((gen) => gen && x && gen.tanda()); // después de la lista, para no retrasar el plan
  if (!cargada()) {
    const yo = x;
    cargarLista().then((ok) => ok && x === yo && !x.ses && portada()); // las palabras nuevas entran en el plan
  }
  return x.vista;
}

// ---------- Portada: qué vas a hacer y por qué ----------
function planear() {
  x.plan = cerebro.planear({ minutos: x.minutos, audifonos: conAudio(), tema: x.tema });
}

const ICONO_FASE = { repaso: 'repaso', foco: 'gramatica', lectura: 'leccion', escribe: 'charla' };

function porqueFase(f) {
  const { repaso, focos } = x.plan;
  if (f.id === 'repaso') {
    const e = repaso.filter((r) => r.tipo === 'error').length;
    const extras = repaso.filter((r) => r.tipo === 'nueva' && r.item.ref.extra);
    const nuevas = repaso.filter((r) => r.tipo === 'nueva').length - extras.length;
    const v = repaso.length - e - nuevas - extras.length;
    const partes = [e && `${e} ${e === 1 ? 'error tuyo' : 'errores tuyos'}`, v && `${v} ${v === 1 ? 'palabra' : 'palabras'}`, nuevas && `${nuevas} ${nuevas === 1 ? 'palabra nueva' : 'palabras nuevas'}`, ...new Set(extras.map((r) => (esExpresion(r.item) ? 'una expresión' : 'una palabra de la vida diaria')))].filter(Boolean);
    return partes.length > 1 ? `${partes.slice(0, -1).join(', ')} y ${partes[partes.length - 1]}` : partes.join('');
  }
  if (f.id === 'foco') return (focos[0] ? `${Mayus(focos[0].nombre)}. ${porqueDe(focos[0].id)}` : 'Lo que sigue en tu nivel.') + ['', ' Y una de hace semanas.', ' Y dos de hace semanas.'][x.plan.comprueba.length];
  if (f.id === 'lectura') return 'Una historia corta a tu nivel, con tres preguntas';
  return `Tres o cuatro frases. ${tutora().NOMBRE} te las corrige`;
}

/**
 * Ficha de tus palabras (definición en inglés y opciones de la misma clase): una petición al día como mucho,
 * en segundo plano. Se pide al abrir esta portada, así que nunca durante una charla. Si falla, se sigue igual.
 */
async function completarFichas() {
  const hoy = hoyLocal();
  if (db().ajustes.fichasDia === hoy || modoDemo() || navigator.onLine === false) return;
  const lista = cerebro.palabrasSinFicha();
  if (!lista.length) return;
  const gen = await cerebro.cargarGenerador();
  if (!gen || db().ajustes.fichasDia === hoy || !gen.pedirTurno('fichas', hoy)) return;
  db().ajustes.fichasDia = hoy;
  guardar();
  const yo = x;
  const r = await gemini.fichasPalabras(lista);
  if (!r) return;
  cerebro.guardarFichas(r, hoy);
  if (x && x === yo && !x.ses) planear(); // todavía en la portada: la sesión ya sale con ellas
}

function portada() {
  planear();
  if (cargada()) completarFichas(); // con la lista a mano se sabe cuáles ya traen su definición
  const { min, meta } = hoyEnMeta();
  const falta = minutosQueFaltan();
  const opciones = [...new Set([5, 10, falta || 15, 20])].filter((n) => n >= 3).sort((a, b) => a - b);
  const plan = h(
    'ol',
    { class: 'sil-plan', id: 'sil-plan' },
    x.plan.fases.map((f) => h('li', { dataset: { fase: f.id } }, h('span', { class: 'sil-plan-ico' }, macizo(ICONO_FASE[f.id])), h('span', { class: 'sil-plan-texto' }, h('strong', {}, f.id === 'foco' ? 'Tu foco de hoy' : f.titulo), h('small', {}, porqueFase(f))), h('span', { class: 'sil-plan-min' }, `${f.min} min`)))
  );
  x.barra.replaceChildren(h('strong', {}, x.tema ? 'Solo esta estructura' : ''));
  x.cuerpo.replaceChildren(
    ...[
      h('h1', { class: 'titulo-grande' }, 'En silencio'),
      h('p', { class: 'suave sil-lema' }, min >= meta ? 'Hoy ya cumpliste. Lo que hagas ahora es extra.' : `Te ${falta === 1 ? 'falta 1 minuto' : `faltan ${falta} minutos`} para que hoy cuente. No hace falta hablar.`),
      !x.tema &&
        h(
          'div',
          { class: 'segmentado sil-minutos', role: 'group', 'aria-label': 'Cuánto tiempo' },
          opciones.map((n) => h('button', { type: 'button', dataset: { min: String(n) }, 'aria-pressed': String(n === x.minutos), onclick: () => ((x.minutos = n), portada()) }, `${n} min`))
        ),
      plan,
      h(
        'label',
        { class: 'interruptor sil-audifonos' },
        h('input', {
          type: 'checkbox',
          switch: true,
          id: 'audifonos',
          checked: conAudio(),
          onchange: (e) => {
            db().ajustes.audifonos = e.target.checked;
            guardar();
            voz.enmudecer(!e.target.checked);
            planear();
          },
        }),
        h('span', { class: 'inter-texto' }, 'Traigo audífonos', h('small', {}, 'Oirás cada frase y habrá dictados. Apagado, no suena nada.'))
      ),
      h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'empezar-silencio', onclick: empezar }, 'Empezar'),
      !x.tema && h('button', { type: 'button', class: 'btn btn-secundario btn-ancho', id: 'escribir-tutora', onclick: () => ir('#/charla/libre/callada') }, icono('teclado'), ` Mejor escribirme con ${tutora().NOMBRE}`),
    ].filter(Boolean)
  );
}

function empezar() {
  planear();
  if (conAudio()) voz.desbloquear(false);
  x.ses = new cerebro.Sesion(x.plan);
  x.t0 = x.marca = segundosContados();
  x.inicio = Date.now();
  // La lectura a tu medida se pide ya: cuando te toque, estará lista (si no llega, sale una de la app).
  // Si la app tiene una sin leer con lo que toca hoy, sale esa y no se pide nada.
  if (x.plan.fases.some((f) => f.id === 'lectura') && !cerebro.lecturaDelFoco()) {
    x.ctrl = new AbortController();
    const yo = x;
    cerebro.cargarGenerador().then(async (gen) => {
      if (gen && yo.viva && !modoDemo() && navigator.onLine !== false && gen.pedirTurno('lectura')) yo.lectura = await gemini.lectura(cerebro.encargoLectura(yo.plan.focos[0]), { senal: yo.ctrl.signal });
    });
  }
  seguir();
}

// ---------- Tiempo ----------
const llevo = () => segundosContados() - x.t0;
function guardarTiempo() {
  if (!x || !x.ses) return;
  const segundos = llevo();
  if (segundos < 5 && !x.sesion) return;
  const datos = { segundos, minutos: Math.round(segundos / 60), silencio: { bien: x.ses.bien, total: x.ses.total, tema: x.tema } };
  if (!x.sesion) x.sesion = guardarSesion({ inicio: new Date(x.inicio).toISOString(), tipo: 'silencio', escenario: 'silencio', turnos: 0, categorias: {}, resumen: { temas: [] }, ...datos });
  else actualizarSesion(x.sesion, datos);
}

// La barra se crea una vez; después solo avanza (con transición).
function pintarBarra() {
  const seg = llevo();
  const total = x.plan.minutos;
  if (!x.barra.querySelector('.sil-avance')) x.barra.replaceChildren(h('span', { class: 'segmentos sil-avance', 'aria-hidden': 'true' }, Array.from({ length: 10 }, () => h('i', {}, h('b')))), h('span', { class: 'sil-reloj', id: 'sil-reloj' }));
  const lleno = Math.max(0, Math.min(1, seg / (total * 60))) * 10;
  x.barra.querySelectorAll('.sil-avance b').forEach((b, i) => (b.style.scale = `${Math.max(0, Math.min(1, lleno - i))} 1`));
  x.barra.lastChild.textContent = `${Math.min(total, Math.floor(seg / 60))}/${total} min`;
}

/** Lo nuevo entra deslizándose. Un segundo toque seguido no le pega a sus botones de abajo (no salta nada). */
function entrar() {
  const cuerpo = x.cuerpo;
  cuerpo.classList.add('recien');
  clearTimeout(x.recien);
  x.recien = setTimeout(() => cuerpo.classList.remove('recien'), 350);
  if (!quieto() && cuerpo.animate) cuerpo.animate([{ translate: '16px 0', opacity: 0 }, { translate: '0px 0', opacity: 1 }], { duration: 200, easing: SUAVE });
}

/** El panel del resultado sube; el botón principal no se mueve: el color crece a su alrededor. */
function resultado(pie, bien, hijos) {
  pie.className = `sil-pie ${bien ? 'bien' : 'mal'}`;
  pie.replaceChildren(h('div', { class: 'sil-panel', 'aria-hidden': 'true' }), ...hijos.filter(Boolean));
  x.cuerpo.classList.remove('recien');
  if (quieto()) return;
  for (const el of pie.children) if (el.animate && el.id !== 'sil-siguiente') el.animate([{ translate: '0 24px', opacity: 0 }, { translate: '0px 0px', opacity: 1 }], { duration: 260, easing: RESORTE });
}

/** Si el resultado no cabe, se baja hasta el final: el botón queda donde estaba. */
function mostrarFinal() {
  const raiz = document.scrollingElement;
  if (raiz.scrollHeight > innerHeight + 1) raiz.scrollTo({ top: raiz.scrollHeight, behavior: quieto() ? 'auto' : 'smooth' });
}

function seguir() {
  if (!x || !x.viva) return;
  voz.callar();
  voz.enmudecer(!conAudio()); // si tocaste el altavoz de una palabra nueva, vuelve el silencio
  const ahora = segundosContados();
  x.ses.tiempo(ahora - x.marca);
  x.marca = ahora;
  guardarTiempo();
  pintarBarra();
  const e = x.ses.siguiente(llevo());
  if (!e) return final();
  pintar(e);
}

function pintar(e) {
  x.ejercicio = e;
  x.espanol = cuantoEspanol(e); // se decide antes de contestar: fallar ahora no cambia cómo se te explica
  if (conAudio()) voz.preparar([e, ...x.ses.foco.slice(0, 3)].map((s) => s.completa || s.en)); // el que contestas y los que vienen
  const pinta = { hueco, frase, error: frase, nueva, vocab, dictado, lectura, escribe }[e.tipo];
  x.cuerpo.replaceChildren(...pinta(e).filter(Boolean));
  x.cuerpo.dataset.tipo = e.tipo;
  x.cuerpo.dataset.modo = e.modo || '';
  window.scrollTo(0, 0);
  entrar();
  const campo = x.cuerpo.querySelector('.sil-campo');
  if (campo) campo.focus({ preventScroll: true });
}

// ---------- Piezas ----------
const etiqueta = (e, texto) => h('p', { class: 'sil-etiqueta' }, e.repetido ? 'Otra vez, para que se quede' : e.comprueba ? 'La dominaste hace semanas. ¿Sigue ahí?' : texto);
const nombreTema = (e) => (e.tema ? datosLeccion(e.tema).estructura : '');
/** Los que hizo Gemini para ti lo dicen, y se pueden quitar si traen un error. */
const paraTi = (e) => e.paraTi && h('p', { class: 'sil-parati', id: 'para-ti' }, h('span', {}, 'Hecho para ti'), h('button', { type: 'button', class: 'btn-mini', id: 'esta-mal', onclick: (ev) => {
  ev.target.disabled = true;
  x.ses.retirar(e);
  aviso('Quitado: no volverá a salir.');
  seguir();
} }, 'Este está mal'));

/** Veredicto → frase correcta → porqué → «Think in English» → botón. `es` y `en` cambian el porqué y la pista. */
function cerrar(e, bien, { completa, nota, traduccion, mismaIdea, es, en, noCuenta } = {}) {
  const pie = x.cuerpo.querySelector('#sil-pie');
  let valor = bien;
  const nivel = x.espanol;
  if (noCuenta && bien) valor = null; // viste el español: ni avanza ni retrocede
  const boton = h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'sil-siguiente', onclick: () => { boton.disabled = true; e.nueva ? x.ses.comprobada(e, bien) : x.ses.responder(e, valor); seguir(); } }, siguiente(nivel));
  const porque = porQue(e, completa);
  resultado(pie, bien, [
    h('p', { class: 'sil-veredicto', id: 'sil-veredicto', role: 'status', lang: nivel === 'ingles' && 'en', dataset: { bien: String(bien) } }, veredicto(bien, nivel)),
    completa && h('p', { class: 'sil-completa', lang: 'en' }, completa),
    traduccion && h('p', { class: 'sil-nota' }, traduccion),
    nota && h('p', { class: 'sil-nota' }, nota),
    ...explicacion({ es: es || porque.es, en: en || porque.en }, { nivel, bien }),
    mismaIdea && !bien && h('button', { type: 'button', class: 'btn-mini', id: 'misma-idea', onclick: (ev) => { valor = null; ev.target.replaceWith(h('small', { class: 'suave' }, 'Vale. Esta no cuenta como fallo.')); } }, 'La mía decía lo mismo'),
    boton,
  ]);
  if (completa) decir(completa);
  boton.focus({ preventScroll: true });
  mostrarFinal();
}
const pieVacio = (...hijos) => h('div', { class: 'sil-pie', id: 'sil-pie' }, ...hijos);

/** Cuadro para escribir: sin autocorrector (si no, el teléfono hace el ejercicio por ti). */
function campoEscribir(alComprobar, { corto = false, marcador = 'Escribe en inglés…' } = {}) {
  const campo = h(corto ? 'input' : 'textarea', { class: 'campo sil-campo', id: 'sil-campo', lang: 'en', ...(corto ? { type: 'text' } : { rows: 2 }), placeholder: marcador, autocomplete: 'off', autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done', 'aria-label': 'Tu respuesta en inglés' });
  const listo = h('button', { type: 'submit', class: 'btn btn-principal btn-ancho', id: 'sil-comprobar', disabled: true }, 'Comprobar');
  campo.addEventListener('input', () => (listo.disabled = !campo.value.trim()));
  campo.addEventListener('keydown', (ev) => ev.key === 'Enter' && !ev.isComposing && (ev.preventDefault(), campo.value.trim() && enviar(campo.value)));
  const enviar = (t) => {
    if (campo.disabled) return;
    campo.disabled = true;
    campo.blur();
    alComprobar(t);
  };
  const form = h('form', { class: 'sil-form', onsubmit: (ev) => (ev.preventDefault(), campo.value.trim() && enviar(campo.value)) }, campo);
  listo.addEventListener('click', (ev) => (ev.preventDefault(), campo.value.trim() && enviar(campo.value)));
  // «No me acuerdo» va arriba: «Comprobar» queda siempre abajo, donde luego sale «Siguiente».
  return { form, controles: [h('button', { type: 'button', class: 'btn btn-texto btn-ancho', id: 'no-me-acuerdo', onclick: () => enviar('') }, 'No me acuerdo'), listo] };
}

function notaDedazo(r) {
  if (!r.dedazos.length) return '';
  const [mal, bien] = r.dedazos[0];
  return mal ? `Se escribe «${bien}», no «${mal}».` : 'Bien, pero lleva apóstrofo.';
}

/** Tres opciones; devuelve el bloque y avisa con la elegida. */
function opciones(lista, buena, alElegir) {
  let hecha = false;
  const botones = lista.map((op) => {
    const b = h('button', { type: 'button', class: 'opcion-hueco', lang: 'en', dataset: { opcion: op } }, op);
    b.addEventListener('click', () => {
      if (hecha) return;
      hecha = true;
      for (const o of botones) {
        o.disabled = true;
        if (o.dataset.opcion === buena) o.classList.add('correcta');
      }
      if (op !== buena) b.classList.add('incorrecta');
      alElegir(op, op === buena);
    });
    return b;
  });
  return h('div', { class: 'opciones-hueco sil-opciones' }, botones);
}

// ---------- Ejercicios ----------
function hueco(e) {
  const [a, b] = e.t.split('___');
  const frase = h('p', { class: 'frase-hueco', lang: 'en' }, a, h('span', { class: 'hueco', 'aria-label': 'hueco' }, '____'), b || '');
  const tarjeta = h('div', { class: 'tarjeta tarjeta-hueco' }, etiqueta(e, nombreTema(e)), frase, e.pista && h('small', { class: 'suave' }, `(${e.pista})`), paraTi(e));
  const fin = (bien, puesta, nota, op) => {
    const es = (!bien && (e.porques || {})[op]) || porQue(e).es; // al fallar, qué tiene de malo justo la que elegiste
    frase.replaceChildren(e.completa);
    frase.classList.add(bien ? 'bien' : 'mal');
    if (!bien && puesta) registrarError({ categoria: `lección «${datosLeccion(e.tema).titulo}»`, dijiste: puesta, mejor: e.completa, por_que: es, importancia: 'media' });
    cerrar(e, bien, { completa: e.completa, nota, es });
  };
  if (e.modo === 'elegir') return [tarjeta, opciones(e.opciones, e.buena, (op, bien) => fin(bien, bien ? '' : e.t.replace(/\s*___/, op === '(nada)' ? '' : /^'/.test(op) ? op : ` ${op}`).trim(), '', op)), pieVacio()];
  const c = campoEscribir((t) => {
    const op = e.opciones.find((o) => norm(o) === norm(t));
    const r = op && op !== e.buena ? { bien: false, dedazos: [] } : cerebro.comparar(t, e.buena); // «thirst» no es un dedazo de «thirsty»
    fin(r.bien, '', notaDedazo(r), op);
  }, { corto: true, marcador: 'La palabra que falta…' });
  return [tarjeta, c.form, pieVacio(...c.controles)];
}

function fichasDe(e, alComprobar) {
  const listo = h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'sil-comprobar', disabled: true, onclick: () => {
    listo.disabled = true;
    f.congelar();
    alComprobar(f.texto());
  } }, 'Comprobar');
  const f = crearFichas(e.fichas, () => (listo.disabled = !f.linea.children.length));
  return { ...f, listo };
}

/** Armar o escribir una frase: desde el español, o arreglando una que dijiste mal. */
function frase(e) {
  const propio = e.tipo === 'error';
  const tarjeta = h(
    'div',
    { class: 'tarjeta sil-tarjeta' },
    etiqueta(e, propio ? 'Esto lo dijiste tú. ¿Cómo va bien?' : nombreTema(e)),
    propio ? h('p', { class: 'sil-pide tachado', lang: 'en' }, e.dijiste) : h('p', { class: 'sil-pide' }, e.es),
    e.pista && !propio && h('small', { class: 'suave' }, `(${e.pista})`),
    paraTi(e)
  );
  const revisar = (t) => {
    const r = cerebro.comparar(t, e.vale || e.en);
    const nota = r.bien ? notaDedazo(r) : t ? h('span', {}, 'Escribiste: ', h('span', { lang: 'en' }, t)) : '';
    cerrar(e, r.bien, { completa: e.en, nota, mismaIdea: !!t && e.modo === 'escribir' });
  };
  if (e.modo === 'fichas') {
    const f = fichasDe(e, revisar);
    return [tarjeta, f.linea, f.pista, f.caja, pieVacio(f.listo)];
  }
  const c = campoEscribir(revisar);
  return [tarjeta, c.form, pieVacio(...c.controles)];
}

/** Una palabra nueva: se ve entera antes de preguntarla. */
function nueva(e) {
  const p = e.item;
  if (conAudio()) setTimeout(() => x && x.ejercicio === e && voz.hablarDespacio(e.en, 0.85), 250);
  const oir = () => (voz.enmudecer(false), voz.hablarDespacio(e.en, 0.85)); // lo pides tú: suena aunque no traigas audífonos
  return [
    h(
      'div',
      { class: 'tarjeta sil-tarjeta palabra-nueva', id: 'palabra-nueva' },
      etiqueta(e, esExpresion(p) ? 'Expresión nueva' : 'Palabra nueva'),
      h('div', { class: 'pn-palabra' }, h('p', { class: 'sil-pide', id: 'pn-en', lang: 'en' }, e.en), h('button', { type: 'button', class: 'btn-oir', id: 'pn-oir', 'aria-label': `Oír «${e.en}»`, onclick: oir }, icono('sonido'))),
      h('p', { class: 'pn-es', id: 'pn-es' }, e.es),
      p.def && h('p', { class: 'pn-def', id: 'pn-def', lang: 'en' }, p.def),
      p.frase && h('p', { class: 'suave', id: 'pn-ejemplo', lang: 'en' }, p.frase)
    ),
    h(
      'div',
      { class: 'sil-pie', id: 'sil-pie' },
      h('button', { type: 'button', class: 'btn btn-texto btn-ancho', id: 'ya-la-se', onclick: () => (voz.callar(), pintar(x.ses.comprobar(e))) }, 'Ya la sé'),
      h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'sil-siguiente', onclick: () => (x.ses.presentada(e), seguir()) }, 'Aprenderla')
    ),
  ];
}

function vocab(e) {
  const ref = e.item.ref;
  const ficha = e.ficha;
  // Cuando ya la vas dominando, se pregunta en inglés; «En español» ayuda, pero entonces esa vez no cuenta.
  const enIngles = !!ficha && (ref.pasoRepaso || 0) >= 2;
  let ayudado = false;
  const pide = h('p', { class: 'sil-pide', lang: enIngles && 'en' }, enIngles ? ficha.def : e.es);
  const ayuda = enIngles && h('button', { type: 'button', class: 'btn-mini', id: 'palabra-espanol', onclick: () => {
    ayudado = true;
    ayuda.replaceWith(h('p', { class: 'suave', id: 'palabra-es' }, e.es));
  } }, 'En español');
  const tarjeta = h('div', { class: 'tarjeta sil-tarjeta' }, etiqueta(e, enIngles ? 'What’s the word?' : e.nueva ? 'A ver si la sabes. ¿Cómo se dice?' : `Tu ${esExpresion(e.item) ? 'expresión' : 'palabra'}. ¿Cómo se dice?`), pide, e.ejemplo && h('p', { class: 'suave', lang: 'en' }, e.ejemplo), ayuda);
  const pista = () => (ficha && ficha.def) || e.porque || null; // para pensarla en inglés: su definición o tu ejemplo
  const fin = (bien, es, nota) => cerrar(e, bien, { completa: e.en, es, en: pista(), nota, noCuenta: ayudado });
  if (e.modo === 'elegir') {
    // Al contestar se dice qué es cada una de las otras.
    const significan = e.otras.map((o) => `${o.en} = ${o.es}`).join(' · ');
    return [tarjeta, opciones(e.opciones, e.en, (_, bien) => fin(bien, significan)), pieVacio()];
  }
  const c = campoEscribir((t) => {
    const r = cerebro.comparar(t, [e.en, e.en.replace('-', '')]); // «tshirt»
    fin(r.bien, `${e.en} = ${e.es}`, notaDedazo(r));
  }, { corto: true, marcador: /\s/.test(e.en) ? inicial(e.en) : `Empieza con «${e.en[0]}»…` });
  return [tarjeta, c.form, pieVacio(...c.controles)];
}

function dictado(e) {
  const oir = h('button', { type: 'button', class: 'btn btn-secundario', id: 'sil-oir', onclick: () => voz.hablar(e.en) }, icono('sonido'), ' Oír otra vez');
  const tarjeta = h('div', { class: 'tarjeta sil-tarjeta' }, etiqueta(e, 'Escucha y escribe lo que oyes'), h('div', { class: 'fila' }, oir, h('button', { type: 'button', class: 'btn btn-secundario', onclick: () => voz.hablarDespacio(e.en, 0.7) }, 'Más despacio')));
  const c = campoEscribir((t) => {
    const r = cerebro.comparar(t, e.en);
    cerrar(e, r.bien, { completa: e.en, traduccion: e.es, nota: r.bien ? notaDedazo(r) : t ? `Escribiste: ${t}` : '' });
  });
  setTimeout(() => x && x.ejercicio === e && voz.hablar(e.en), 250);
  return [tarjeta, c.form, pieVacio(...c.controles)];
}

// ---------- Lectura ----------
function lectura(e) {
  const l = x.lectura || cerebro.lecturaLocal();
  const yo = x;
  const significado = h('p', { class: 'sil-significado', id: 'sil-significado', 'aria-live': 'polite' }, 'Toca una palabra subrayada para ver qué significa aquí.');
  const yaMarcadas = new Set();
  const texto = h('div', { class: 'sil-texto', lang: 'en' }, l.texto.split(/\n\s*\n/).map((p) => h('p', {}, ...conGlosario(p, l, significado, yaMarcadas))));
  const preguntas = (i, bien) => {
    if (!x || x !== yo) return;
    if (i >= l.preguntas.length) {
      cerebro.apuntarLectura(l, bien, l.preguntas.length);
      x.ses.marcarHoy('lectura');
      return seguir();
    }
    const q = l.preguntas[i];
    const pie = pieVacio();
    x.cuerpo.replaceChildren(
      h('details', { class: 'tarjeta sil-releer' }, h('summary', {}, `Volver a «${l.titulo}»`), texto),
      h('div', { class: 'tarjeta sil-tarjeta' }, h('p', { class: 'sil-etiqueta' }, `Pregunta ${i + 1} de ${l.preguntas.length}`), h('p', { class: 'sil-pide', lang: 'en' }, q.q)),
      opciones(barajar(q.opciones, `${l.id}${i}`), q.opciones[0], (_, ok) => {
        resultado(pie, ok, [h('p', { class: 'sil-veredicto', id: 'sil-veredicto', role: 'status', dataset: { bien: String(ok) } }, ok ? 'Correcto' : 'Todavía no'), q.porque && h('p', { class: 'suave' }, q.porque), h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'sil-siguiente', onclick: () => preguntas(i + 1, bien + (ok ? 1 : 0)) }, 'Siguiente')]);
        mostrarFinal();
      }),
      pie
    );
    x.cuerpo.dataset.tipo = 'pregunta';
    window.scrollTo(0, 0);
    entrar();
  };
  if (conAudio()) voz.preparar(l.texto.replace(/\s+/g, ' '));
  return [
    h('p', { class: 'sil-etiqueta' }, l.tuya ? 'Escrita para ti hoy' : 'Lectura'),
    h('h2', { class: 'sil-titulo', lang: 'en' }, l.titulo),
    conAudio() && h('button', { type: 'button', class: 'btn-mini', id: 'sil-oir-texto', onclick: () => voz.hablar(l.texto.replace(/\s+/g, ' ')) }, icono('sonido'), ' Oírla mientras lees'),
    texto,
    h('div', { class: 'sil-pie sil-pie-lectura', id: 'sil-pie' }, significado, h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'ya-la-lei', onclick: () => (voz.callar(), preguntas(0, 0)) }, 'Ya la leí')),
  ];
}

/** Párrafo con las palabras del glosario tocables. Tocar una la explica y la guarda en tus palabras. */
function conGlosario(p, l, donde, yaMarcadas) {
  const g = l.glosario.slice().sort((a, b) => b.en.length - a.en.length);
  if (!g.length) return [p];
  const re = new RegExp(`\\b(${g.map((x) => x.en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`, 'gi');
  return p.split(re).map((t, i) => {
    if (i % 2 === 0) return t;
    const x = g.find((k) => k.en.toLowerCase() === t.toLowerCase());
    if (yaMarcadas.has(x.en)) return t; // subrayada solo la primera vez
    yaMarcadas.add(x.en);
    // span y no button: así la palabra se parte y se pega a su punto como el resto del texto
    const b = h('span', { role: 'button', tabindex: '0', class: 'sil-palabra' }, t);
    b.addEventListener('keydown', (ev) => (ev.key === 'Enter' || ev.key === ' ') && (ev.preventDefault(), b.click()));
    b.addEventListener('click', () => {
      const ejemplo = (p.match(/[^.!?]+[.!?]+["”]?/g) || [p]).find((f) => f.toLowerCase().includes(t.toLowerCase())) || '';
      const nueva = registrarVocabulario([{ en: x.en, es: x.es, ejemplo: ejemplo.trim().slice(0, 160) }]);
      donde.replaceChildren(h('strong', { lang: 'en' }, x.en), ` · ${x.es}`, nueva ? h('small', {}, 'Guardada en tus palabras') : '');
      b.classList.add('vista');
      decir(t);
    });
    return b;
  });
}

// ---------- Escribir ----------
function escribe(e) {
  const l = datosLeccion(e.tema) || datosLeccion('a1-01');
  const pregunta = l.charla.inicio_en.replace(/\{T\}/g, tutora().NOMBRE);
  const campo = h('textarea', { class: 'campo sil-campo sil-escrito', id: 'sil-escrito', rows: 5, lang: 'en', placeholder: 'Escribe tres o cuatro frases…', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'sentences', spellcheck: 'false', 'aria-label': 'Tu texto en inglés' });
  const cuenta = h('small', { class: 'suave', id: 'sil-cuenta' }, 'Con 12 palabras ya se puede corregir');
  const corregir = h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'sil-corregir', disabled: true }, 'Corregir');
  const contar = () => campo.value.trim().split(/\s+/).filter(Boolean).length;
  campo.addEventListener('input', () => {
    const n = contar();
    corregir.disabled = n < 12;
    cuenta.textContent = n < 12 ? `${n} de 12 palabras` : `${n} palabras`;
  });
  const pie = pieVacio(cuenta, h('button', { type: 'button', class: 'btn btn-texto btn-ancho', id: 'saltar-escribir', onclick: seguir }, 'Hoy no quiero escribir'), corregir);
  corregir.addEventListener('click', async () => {
    const yo = x;
    campo.readOnly = true;
    corregir.disabled = true;
    corregir.textContent = 'Corrigiendo…';
    if (peligro(campo.value)) return ayudar();
    yo.ctrl = new AbortController();
    let r;
    try {
      r = await gemini.revisarEscrito({ texto: campo.value.trim(), pregunta, estructura: l.estructura }, { senal: yo.ctrl.signal });
    } catch (err) {
      if (!x || x !== yo) return;
      if (err && err.tipo === 'bloqueada') return ayudar(); // Google suele cortar justo estos mensajes
      campo.readOnly = false;
      corregir.disabled = false;
      corregir.textContent = 'Reintentar';
      pie.querySelector('.sil-fallo')?.remove();
      pie.prepend(h('div', { class: 'nota sil-fallo' }, h('p', {}, err.message), h('p', {}, 'Mientras, compáralo con estas:'), h('ul', { lang: 'en' }, l.frases.slice(0, 3).map((f) => h('li', {}, f.en)))));
      pie.querySelector('#saltar-escribir').textContent = 'Seguir sin corregir';
      return;
    }
    if (!x || x !== yo) return;
    if (r.peligro) return ayudar();
    x.ses.marcarHoy('escribe');
    if (r.uso_estructura && !r.correcciones.some((c) => temaDe(c) === e.tema)) x.ses.responder({ tipo: 'escribe', clave: 'escribe', tema: e.tema }, true);
    for (const c of r.correcciones) registrarError({ ...c, importancia: 'media' }), apuntarCorreccion(c, { hablado: false });
    registrarVocabulario(r.vocabulario);
    corregido(r);
  });
  return [h('div', { class: 'tarjeta sil-tarjeta' }, h('p', { class: 'sil-etiqueta' }, `${tutora().NOMBRE} te pregunta`), h('p', { class: 'sil-pide', lang: 'en' }, pregunta), h('p', { class: 'suave' }, 'Intenta usar: ', h('strong', {}, l.estructura))), campo, pie];
}

/** Fase 8D: lo que escribiste suena a que piensas en hacerte daño. No se corrige ni se guarda: dónde pedir ayuda. */
function ayudar() {
  x.ses.marcarHoy('escribe');
  x.cuerpo.dataset.tipo = 'ayuda';
  x.cuerpo.replaceChildren(mensajeAyuda(), h('div', { class: 'sil-pie' }, h('button', { type: 'button', class: 'btn btn-secundario btn-ancho', id: 'sil-siguiente', onclick: seguir }, 'Seguir')));
  ponerAyuda(x.cuerpo, x.cuerpo.firstChild);
  window.scrollTo(0, 0);
}

function corregido(r) {
  x.cuerpo.dataset.tipo = 'corregido';
  x.cuerpo.replaceChildren(
    ...[
      h('div', { class: 'tarjeta sil-tarjeta' }, h('p', { class: 'sil-etiqueta' }, 'Lo que vio tu tutora'), h('p', {}, r.comentario)),
      r.correcciones.length > 0 && h('div', { class: 'tarjeta sil-tarjeta', id: 'sil-correcciones' }, h('p', { class: 'sil-etiqueta' }, 'Para arreglar'), r.correcciones.map((c) => h('div', { class: 'sil-corr' }, h('p', { class: 'tachado', lang: 'en' }, c.dijiste), h('p', { class: 'bien', lang: 'en' }, c.mejor), h('p', { class: 'suave' }, c.por_que)))),
      r.version_natural && h('div', { class: 'tarjeta sil-tarjeta' }, h('p', { class: 'sil-etiqueta' }, 'Como lo escribiría un nativo'), h('p', { lang: 'en' }, r.version_natural)),
      r.vocabulario.length > 0 && h('div', { class: 'tarjeta sil-tarjeta' }, h('p', { class: 'sil-etiqueta' }, 'Guardado en tus palabras'), h('ul', { class: 'sil-lista' }, r.vocabulario.map((v) => h('li', {}, h('strong', { lang: 'en' }, v.en), ` · ${v.es}`)))),
      h('div', { class: 'sil-pie' }, h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'sil-siguiente', onclick: seguir }, 'Siguiente')),
    ].filter(Boolean)
  );
  decir(r.version_natural);
  window.scrollTo(0, 0);
  entrar();
}

// ---------- Final ----------
function final() {
  guardarTiempo();
  pintarBarra();
  const b = x.ses.balance();
  const pct = b.total ? b.bien / b.total : 1;
  const lista = (titulo, ts, id) => ts.length > 0 && h('div', { class: 'tarjeta sil-tarjeta', id }, h('p', { class: 'sil-etiqueta' }, titulo), h('ul', { class: 'sil-lista' }, ts.map((t) => h('li', {}, h('span', {}, h('strong', { lang: 'en' }, t.titulo), h('small', { class: 'suave' }, t.estructura)), h('span', { class: 'sil-nota-num' }, `${t.bien}/${t.total}`)))));
  x.cuerpo.dataset.tipo = 'final';
  x.cuerpo.replaceChildren(
    ...[
      h('h1', { class: 'titulo-grande' }, 'Hecho, sin una palabra'),
      comenta(pct >= 0.85 ? 'Ni un ruido y casi todo bien. Ni la bibliotecaria se enteró.' : pct >= 0.6 ? 'Buen trabajo en silencio. Lo que falló ya está en mis apuntes para volver.' : 'Hoy tocaba lo difícil. Lo elegí yo, así que la culpa es mía.', { emocion: pct >= 0.6 ? 'feliz' : 'neutral' }),
      h('div', { class: 'ficha sil-numeros' }, h('div', {}, h('span', { class: 'dato-num' }, `${Math.max(1, Math.round(llevo() / 60))}`), h('small', {}, 'minutos')), h('div', {}, h('span', { class: 'dato-num' }, `${b.bien}/${b.total}`), h('small', {}, 'a la primera')), h('div', {}, h('span', { class: 'dato-num' }, String(b.recuperados)), h('small', {}, 'recuperadas'))),
      lista('Esto ya te sale', b.firmes, 'sil-firmes'),
      lista('Esto te sigue costando', b.flojos, 'sil-flojos'),
      h('p', { class: 'suave' }, b.manana ? `Mañana ${b.manana === 1 ? 'vuelve 1 cosa' : `vuelven ${b.manana} cosas`} de hoy. Cuando puedas hablar, dilas en voz alta.` : 'Cuando puedas hablar, di en voz alta lo de hoy.'),
      h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'fin-silencio', onclick: () => ir(x && x.tema ? '#/progreso' : '#/inicio') }, 'Terminar'),
      h('button', { type: 'button', class: 'btn btn-secundario btn-ancho', id: 'cinco-mas', onclick: () => { const tema = x.tema; salirDelSilencio(); ir(`#/silencio${tema ? `/${tema}` : ''}`); if (x) (x.minutos = 5), empezar(); } }, 'Cinco minutos más'),
    ].filter(Boolean)
  );
  window.scrollTo(0, 0);
  entrar();
}

// Para las pruebas: qué ejercicio hay en pantalla y su respuesta.
window.__hiSilencio = () => x && { ejercicio: x.ejercicio, plan: x.plan, minutos: x.minutos, llevo: x.ses ? llevo() : 0, lectura: x.lectura };
