// Fase 3A: una lección en 4 pasos con barra de progreso.
// (1) Explicación según tu peldaño (2B): español en los peldaños 1-2, inglés sencillo en 3-5 (con botón para la otra).
// (2) Decir 3-5 frases en voz alta: el teléfono revisa (como el «dilo» de la 1.7: colores por palabra), 2 intentos y sigue.
// (3) Huecos con 3 opciones (una buena y dos errores típicos de hispanohablante); los fallos van al banco de errores.
// (4) Mini charla de 3 turnos tuyos con tu tutora, que te pide usar la estructura (1 petición a Gemini por turno; la
//     primera pregunta sale de la lección, 0 peticiones). Las correcciones van a «errores» como en la charla.
// Los pasos 1-3 hacen 0 peticiones. El avance se guarda en cada paso: si cierras a mitad, sigues donde ibas.
// El tiempo cuenta para la meta diaria (practica.js: la ruta «leccion» es una práctica).
import { h, aviso } from '../util.js';
import { registrarError, registrarVocabulario, registrarPronunciacion, guardarSesion, actualizarSesion } from '../store.js';
import * as micro from '../microfono.js';
import { segundosContados } from '../practica.js';
import * as voz from '../voz.js';
import * as diag from '../diag.js';
import * as gemini from '../gemini.js';
import { peligro } from '../serio.js';
import { ponerAyuda } from '../ayuda.js';
import * as peldano from '../peldano.js';
import { idiomaDe } from '../idioma.js';
import { revisar } from '../repeticion.js';
import { alinear, paraPracticar } from '../pronunciacion.js';
import { fraseColoreada, botonEscucharme } from '../ui-pronunciacion.js';
import { tutora, tutoraId } from '../tutoras.js';
import { leccion as datosLeccion, LECCIONES } from '../lecciones-datos.js';
import * as lec from '../lecciones.js';
import { apuntar, apuntarCorreccion } from '../alumno.js';
import { cuantoEspanol, porQue, explicacion, veredicto, siguiente } from '../explicar.js';
import { icono } from '../iconos.js';
import { ir, alAbrir } from '../app.js';

const NOMBRE_PASO = ['Explicación', 'Dilo en voz alta', 'Completa la frase', 'Mini charla'];
let x = null; // lección en curso en pantalla
let ui = null;
export const leccionActual = () => x;
export const cuerpo = (...n) => ui.cuerpo.replaceChildren(...n);

export function salirDeLeccion() {
  if (!x) return;
  x.viva = false;
  micro.cancelar();
  if (x.ctrl) x.ctrl.abort();
  voz.callar();
  guardarTiempo();
  x = null;
  ui = null;
}

/** Ruta #/leccion/<id>[/nueva] */
export function leccion(param = '') {
  salirDeLeccion();
  const [id, modo] = String(param).split('/');
  if (/^t-/.test(id)) return alAbrir(() => import('./leccion-tuya.js').then((m) => m.estilos.then(() => m)), (m) => m.leccionTuya(id))(); // fase 9A: hecha para ti
  // «para-a1-03»: la de esa estructura, armada al momento. Se cambia la dirección sin dejar paso atrás.
  if (/^para-/.test(id)) return alAbrir(() => import('../taller.js').then((m) => m.alMomento(id.slice(5))), (suya) => void location.replace(`#/leccion/${suya || id.slice(5)}`))();
  const l = datosLeccion(id);
  if (!l) return void ir('#/lecciones');
  if (modo === 'prueba') return alAbrir(() => import('./prueba.js'), (m) => m.prueba(id))(); // «Ya me lo sé»
  lec.cargarBanco(); // el porqué de cada opción mala
  if (lec.estado(id) === 'bloqueada') {
    aviso('Esa lección es de un nivel que aún no se abre.');
    return void ir('#/lecciones');
  }
  const av = lec.empezar(id, modo === 'nueva');
  if (modo === 'nueva') history.replaceState(null, '', `#/leccion/${id}`);
  return abrir(l, av, { pasos: [[NOMBRE_PASO[0], pasoExplicacion], [NOMBRE_PASO[1], pasoFrases], [NOMBRE_PASO[2], pasoHuecos], [NOMBRE_PASO[3], pasoCharla]], final });
}

/** Pinta una lección. extra: { pasos: [[nombre, función]], final } y, en las hechas para ti, { tuya, ejemplos, cabeza, mala, alContestar } (leccion-tuya.js). */
export function abrir(l, av, extra) {
  x = { ...extra, viva: true, l, av, inicio: Date.now(), t0: segundosContados(), sesion: null, n: peldano.actual(), tutora: tutoraId(), terminada: false, ocupado: false, get grabando() { return micro.estado() === 'grabando'; } };
  ui = { cuerpo: h('div', { class: 'leccion-cuerpo' }) };
  ui.barra = h(
    'div',
    { class: 'barra-pasos', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': x.pasos.length, style: `grid-template-columns:repeat(${x.pasos.length},1fr)` },
    x.pasos.map((_, i) => h('span', { class: 'seg-paso', dataset: { i: String(i) } }))
  );
  ui.titulo = h('strong', { id: 'titulo-paso' });
  const vista = h(
    'section',
    { class: 'pantalla leccion', dataset: { id: l.id } },
    h('header', { class: 'barra-reto' }, h('button', { class: 'btn-redondo', id: 'salir-leccion', 'aria-label': 'Salir de la lección (se guarda tu avance)', onclick: () => ir('#/lecciones') }, icono('cerrar')), ui.titulo),
    ui.barra,
    ui.cuerpo
  );
  pintarPaso();
  return vista;
}

function marcarBarra() {
  const p = x.av.paso;
  ui.barra.setAttribute('aria-valuenow', String(p));
  ui.barra.querySelectorAll('.seg-paso').forEach((s, i) => {
    s.classList.toggle('hecho', i < p);
    s.classList.toggle('actual', i === p);
  });
  ui.titulo.textContent = `${p + 1}/${x.pasos.length} · ${x.pasos[p][0]}`;
}

/** Los audios de este paso y del siguiente, listos antes de que toquen. */
function prepararVoz() {
  const { l, av } = x;
  const huecos = l.huecos.slice(av.hueco, av.hueco + 6).map((hu) => lec.rellenar(hu.t, hu.opciones[0]));
  if (x.tuya) return void voz.preparar([...l.frases.slice(av.frase).map((f) => ({ texto: f.en, factor: 0.85 })), ...huecos]);
  if (av.paso === 0) voz.preparar([...l.frases.slice(0, 2).map((f) => f.en), ...l.frases.slice(0, 3).map((f) => ({ texto: f.en, factor: 0.85 }))]);
  else if (av.paso === 1) voz.preparar([...l.frases.slice(av.frase, av.frase + 4).map((f) => ({ texto: f.en, factor: 0.85 })), ...l.frases.slice(av.frase, av.frase + 1).map((f) => f.en), ...(av.frase >= l.frases.length - 2 ? huecos.slice(0, 2) : [])]);
  else if (av.paso === 2) {
    voz.preparar(huecos);
    if (av.hueco >= l.huecos.length - 2 && !(av.turnos && av.turnos.length)) {
      const ini = lec.inicioCharla(l, x.tutora); // lo primero que te dirá la tutora en la mini charla
      voz.preparar(textoTutora(ini.en, ini.es), { idiomaDe });
    }
  }
}

function pintarPaso() {
  marcarBarra();
  x.pasos[x.av.paso][1]();
  window.scrollTo(0, 0);
}

export function avanzarPaso() {
  voz.callar();
  lec.guardarAvance({ paso: x.av.paso + 1 });
  guardarTiempo();
  if (x.av.paso >= x.pasos.length) return x.final();
  pintarPaso();
}

// ---------- Tiempo y sesión (para la rutina) ----------
export function guardarTiempo(alTerminar = false) { // al terminar se guarda siempre, aunque el último tramo dure un momento
  if (!x || x.terminada) return; // en la pantalla final ya no cuenta ni se toca lo guardado
  const segundos = Math.max(1, segundosContados() - x.t0); // solo lo practicado de verdad
  if (segundos < 5 && !x.sesion && !alTerminar) return;
  const datos = { segundos, minutos: Math.round(segundos / 60), leccion: { id: x.l.id, paso: x.av.paso } };
  if (!x.sesion) x.sesion = guardarSesion({ inicio: new Date(x.inicio).toISOString(), tipo: 'leccion', escenario: `leccion:${x.l.id}`, turnos: 0, categorias: {}, resumen: { temas: [] }, ...datos });
  else actualizarSesion(x.sesion, datos);
}

// ---------- Paso 1: explicación ----------
export function pasoExplicacion() {
  const l = x.l;
  prepararVoz();
  let enIngles = x.n >= 3; // peldaños 3-5: en inglés sencillo
  const texto = h('p', { class: 'explicacion', id: 'explicacion' });
  const boton = h('button', { type: 'button', class: 'btn-mini', id: 'cambiar-idioma-explicacion' });
  const pintar = () => {
    texto.textContent = enIngles ? l.explicacion_en : l.explicacion_es;
    texto.lang = enIngles ? 'en' : 'es';
    boton.textContent = enIngles ? 'Ver en español' : 'Read it in English';
  };
  boton.addEventListener('click', () => ((enIngles = !enIngles), pintar()));
  pintar();
  ui.cuerpo.replaceChildren(
    h(
      'div',
      { class: 'tarjeta tarjeta-explicacion' },
      h('small', { class: 'suave' }, x.cabeza || `${l.nivel} · Lección ${lec.indice(l.id) + 1} de ${LECCIONES.length}`),
      h('h1', { class: 'titulo-leccion' }, l.titulo),
      h('p', { class: 'estructura-leccion', id: 'estructura' }, l.estructura),
      texto,
      boton,
      h('div', { class: 'ojo-leccion' }, h('strong', {}, 'Ojo: '), l.ojo),
      h(
        'ul',
        { class: 'ejemplos-leccion' },
        (x.ejemplos || l.frases.slice(0, 2)).map((f) => h('li', {}, h('button', { type: 'button', class: 'btn-oir', 'aria-label': `Oír «${f.en}»`, onclick: () => voz.hablar(f.en) }, icono('sonido')), h('span', {}, h('strong', { lang: 'en' }, f.en), f.es && h('small', { class: 'suave' }, f.es))))
      )
    ),
    h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'entendido', onclick: avanzarPaso }, 'Entendido')
  );
}

// ---------- Micrófono (pasos 2 y 4): graba, el teléfono reconoce y devuelve el texto ----------
const escuchar = (boton, etiqueta, alTerminar) => micro.conBoton(boton, etiqueta, { alTerminar });

// ---------- Paso 2: decir las frases ----------
export function pasoFrases() {
  const l = x.l;
  const { frase: i, paso } = x.av;
  if (i >= l.frases.length) return x.tuya ? pasoHuecos() : avanzarPaso();
  prepararVoz();
  const f = l.frases[i];
  let intentos = 0;
  const resultado = h('div', { class: 'resultado-dila', id: 'resultado-frase' });
  const mic = h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'decir-frase' }, icono('mic'), ' Dilo');
  let acertada = false;
  const siguienteFrase = (bien) => {
    if (!x || x.av.paso !== paso || x.av.frase !== i) return; // ya pasaste a otra: no se avanza dos veces
    micro.cancelar();
    voz.callar();
    lec.guardarAvance({ frase: i + 1, frasesBien: x.av.frasesBien + (bien ? 1 : 0), dichas: (x.av.dichas || 0) + (intentos ? 1 : 0) });
    pasoFrases();
  };
  mic.addEventListener('click', () =>
    escuchar(mic, 'Otra vez', ({ texto, audio }) => {
      if (!texto) {
        resultado.replaceChildren(h('p', { class: 'suave' }, 'No te entendí. Habla un poco más fuerte y prueba otra vez.'), audio ? botonEscucharme(audio) : ''); // replaceChildren() escribe «null»
        return;
      }
      const colores = alinear(f.en, texto);
      // Bien = el teléfono oyó (en orden) al menos el 85 % de las palabras de la frase.
      const bien = revisar(texto, { dijiste: f.en, modelo: f.en }).parecido >= 0.85;
      intentos++;
      if (intentos === 1) apuntar(l.id, 'hablado', bien); // solo cuenta el primer intento
      diag.registrar(`lección ${l.id}: frase «${f.en}» ${bien ? 'bien' : 'aún no'} (intento ${intentos}), 0 peticiones a Gemini`);
      resultado.replaceChildren(h('p', { class: 'porcentaje-dila', id: 'veredicto-frase' }, bien ? '¡Bien dicho!' : intentos >= 2 ? 'Seguimos. Escúchala una vez más.' : 'Casi. Escucha y prueba otra vez.'), fraseColoreada(colores), audio ? botonEscucharme(audio) : '');
      if (bien) {
        acertada = mic.disabled = true;
        return setTimeout(() => siguienteFrase(true), 1200);
      }
      if (intentos >= 2) {
        // 2 intentos y sigue; las palabras que no oyó van a «Palabras para practicar» (repaso hablado).
        const flojas = paraPracticar(colores);
        if (flojas.length) registrarPronunciacion(flojas.map((p) => ({ palabra: p.palabra, consejo: p.estado === 'parecida' ? `En la lección, el teléfono oyó «${p.oida}».` : 'En la lección, el teléfono no la oyó.', origen: 'telefono' })));
        voz.hablar(f.en);
        resultado.append(h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'siguiente-frase', onclick: () => siguienteFrase(false) }, 'Siguiente'));
      }
    })
  );
  ui.cuerpo.replaceChildren(
    h('small', { class: 'suave', id: 'contador-frases' }, `Frase ${i + 1} de ${l.frases.length}`),
    h(
      'div',
      { class: 'tarjeta tema-reto', id: 'frase-leccion' },
      h('small', { class: 'suave' }, 'Dilo en voz alta'),
      h('h2', { lang: 'en', id: 'frase-en' }, f.en),
      h('p', { class: 'suave' }, f.es),
      h('button', { type: 'button', class: 'btn-mini', id: 'oir-frase', onclick: () => voz.hablarDespacio(f.en, 0.85) }, 'Oírla')
    ),
    mic,
    resultado,
    h('button', { type: 'button', class: 'btn', id: 'saltar-frase', onclick: () => siguienteFrase(acertada) }, 'Saltar'),
    x.mala ? x.mala('frases', i) : ''
  );
  setTimeout(() => x && x.av.paso === paso && x.av.frase === i && micro.estado() === 'libre' && voz.hablarDespacio(f.en, 0.85), 300);
}

// ---------- Paso 3: huecos con 3 opciones ----------
export function pasoHuecos() {
  const l = x.l;
  const i = x.av.hueco;
  if (i >= l.huecos.length) return avanzarPaso();
  prepararVoz();
  const hu = l.huecos[i];
  const buena = hu.opciones[0];
  const opciones = lec.barajar(hu.opciones, `${l.id}-${i}`);
  const frase = h('p', { class: 'frase-hueco', lang: 'en', id: 'frase-hueco' }, ...partirHueco(hu.t));
  const pie = h('div', { class: 'pie-hueco', id: 'pie-hueco' });
  let respondida = false;
  const ejercicio = { tipo: 'hueco', tema: l.id, porque: hu.porque };
  const nivel = cuantoEspanol(ejercicio); // antes de contestar
  const elegir = (op, boton) => {
    if (respondida) return;
    respondida = true;
    const bien = op === buena;
    const completa = lec.rellenar(hu.t, buena);
    frase.replaceChildren(completa);
    frase.classList.add(bien ? 'bien' : 'mal');
    for (const b of botones) {
      b.disabled = true;
      if (b.dataset.opcion === buena) b.classList.add('correcta');
    }
    if (!bien) boton.classList.add('incorrecta');
    if (!bien) ejercicio.porque = hu.porques ? hu.porques[op] : lec.porqueOpcion(l, i, op);
    const fallados = [...x.av.huecosFallados];
    apuntar(l.id, 'escrito', bien);
    if (x.alContestar) x.alContestar(hu, bien);
    if (!bien) {
      // Error al banco de errores (como los de la charla): vuelve en el repaso hablado.
      registrarError({ categoria: `lección «${l.titulo}»`, dijiste: lec.rellenar(hu.t, op), mejor: completa, por_que: ejercicio.porque, importancia: 'media' });
      fallados.push({ dijiste: lec.rellenar(hu.t, op), mejor: completa });
    }
    lec.guardarAvance({ huecosFallados: fallados });
    diag.registrar(`lección ${l.id}: hueco ${i + 1} ${bien ? 'bien' : 'mal'}, 0 peticiones a Gemini`);
    voz.hablar(completa);
    pie.replaceChildren(
      h('p', { class: bien ? 'bien' : 'mal', id: 'veredicto-hueco', role: 'status', lang: nivel === 'ingles' && 'en', dataset: { bien: String(bien) } }, nivel === 'ingles' ? veredicto(bien, nivel) : bien ? '¡Correcto!' : 'Casi.'),
      h('p', { class: 'sil-completa', lang: 'en' }, completa),
      ...explicacion(porQue(ejercicio, completa), { nivel, bien }),
      h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'siguiente-hueco', onclick: () => (lec.guardarAvance({ hueco: i + 1, huecosBien: x.av.huecosBien + (bien ? 1 : 0) }), pasoHuecos()) }, siguiente(nivel))
    );
  };
  const botones = opciones.map((op) => {
    const b = h('button', { type: 'button', class: 'opcion-hueco', lang: 'en', dataset: { opcion: op } }, op);
    b.addEventListener('click', () => elegir(op, b));
    return b;
  });
  const quitar = x.mala ? x.mala('huecos', i) : '';
  // Uno hecho sobre tus fallos se marca igual que en «En silencio».
  const paraTi = hu.clave && h('p', { class: 'sil-parati', id: 'para-ti' }, h('span', {}, 'Hecho para ti'), quitar);
  ui.cuerpo.replaceChildren(
    h('small', { class: 'suave', id: 'contador-huecos' }, `Frase ${i + 1} de ${l.huecos.length}`),
    h('div', { class: 'tarjeta tarjeta-hueco' }, h('small', { class: 'suave' }, 'Elige la palabra que falta'), frase, hu.pista && h('small', { class: 'suave' }, `(${hu.pista})`), paraTi),
    h('div', { class: 'opciones-hueco', id: 'opciones-hueco' }, botones),
    pie,
    paraTi ? '' : quitar
  );
}

function partirHueco(t) {
  const [a, b] = t.split('___');
  return [a, h('span', { class: 'hueco', 'aria-label': 'hueco' }, '____'), b || ''];
}

// ---------- Paso 4: mini charla ----------
function sesionCharla() {
  const l = x.l;
  const ini = lec.inicioCharla(l, x.tutora);
  if (!x.av.turnos || !x.av.turnos.length) lec.guardarAvance({ turnos: [{ quien: 'eva', texto: ini.en, es: ini.es }] });
  return {
    escenario: 'libre',
    inicio: Date.now(),
    turnos: x.av.turnos.map((t) => ({ quien: t.quien, texto: t.texto })),
    correcciones: [],
    vocabulario: [],
    audios: [],
    tutora: x.tutora,
    peldano: x.n,
    inicioLeccion: ini.en,
    bloqueLeccion: '',
  };
}

const misTurnos = () => x.av.turnos.filter((t) => t.quien === 'yo').length;

export function pasoCharla() {
  const l = x.l;
  x.ses = sesionCharla();
  ui.chat = h('div', { class: 'chat chat-leccion', id: 'chat-leccion', 'aria-live': 'polite' });
  ui.estado = h('div', { class: 'estado-chat', hidden: true });
  ui.texto = h('input', { class: 'campo', type: 'text', id: 'texto-leccion', placeholder: 'Escribe en inglés…', autocomplete: 'off', enterkeyhint: 'send', 'aria-label': 'Escribe en inglés' });
  ui.filaTexto = h('form', { class: 'fila-texto', hidden: true, onsubmit: (e) => (e.preventDefault(), enviar(ui.texto.value, false)) }, ui.texto, h('button', { class: 'btn btn-principal', type: 'submit' }, 'Enviar'));
  ui.mic = h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'mic-leccion' }, icono('mic'), ' Responder');
  ui.mic.addEventListener('click', () => escuchar(ui.mic, 'Responder', ({ texto }) => (texto ? enviar(texto, true) : aviso('No te entendí. Prueba otra vez o escribe tu respuesta.'))));
  ui.teclear = h('button', { type: 'button', class: 'btn btn-texto', id: 'teclear-leccion', onclick: () => ((ui.filaTexto.hidden = !ui.filaTexto.hidden), !ui.filaTexto.hidden && ui.texto.focus()) }, icono('teclado'), ' Escribir');
  ui.fin = h('div', { id: 'fin-charla' });
  ui.cuerpo.replaceChildren(
    h('div', { class: 'tarjeta objetivo-charla' }, h('small', { class: 'suave' }, `Con ${tutora(x.tutora).NOMBRE} · ${lec.TURNOS_CHARLA} respuestas tuyas`), x.tuya && h('p', { id: 'escena-charla' }, l.charla.tema), h('p', {}, 'Usa: ', h('strong', {}, l.estructura))),
    ui.chat,
    ui.estado,
    ui.fin,
    h('div', { class: 'controles-leccion' }, ui.filaTexto, ui.mic, ui.teclear)
  );
  // Pinta lo que ya hubo (si vuelves a mitad de la charla).
  for (const t of x.av.turnos) {
    if (t.quien === 'eva') burbujaTutora(t.texto, t.es);
    else {
      burbujaMia(t.texto);
      if (t.correccion) tarjetaCorreccion(t.correccion);
    }
  }
  const primera = x.av.turnos.length === 1;
  if (primera) decirTutora(x.av.turnos[0].texto, x.av.turnos[0].es);
  revisarFin();
}

function revisarFin() {
  const hechos = misTurnos();
  const fin = hechos >= lec.TURNOS_CHARLA;
  ui.mic.hidden = fin;
  ui.teclear.hidden = fin;
  ui.filaTexto.hidden = ui.filaTexto.hidden || fin;
  ui.fin.replaceChildren(fin ? h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'terminar-leccion', onclick: avanzarPaso }, 'Terminar la lección') : '');
}

const textoTutora = (en, es) => peldano.procesar(en, es || '', x.n).texto || en;
function decirTutora(en, es) {
  voz.hablar(textoTutora(en, es), {}, idiomaDe);
}

function burbujaTutora(en, es) {
  const trad = h('p', { class: 'traduccion', hidden: true }, es || '');
  const b = h(
    'div',
    { class: 'burbuja eva-dice' },
    h('p', { lang: 'en' }, en),
    trad,
    h(
      'div',
      { class: 'acciones' },
      es ? h('button', { type: 'button', class: 'btn-mini', onclick: () => (trad.hidden = !trad.hidden) }, 'Traducir') : null,
      h('button', { type: 'button', class: 'btn-mini', 'aria-label': 'Escuchar otra vez', onclick: () => decirTutora(en, es) }, icono('sonido'))
    )
  );
  ui.chat.append(b);
  b.scrollIntoView({ block: 'nearest' });
  return b;
}

function burbujaMia(texto) {
  const b = h('div', { class: 'burbuja yo-digo' }, h('p', { lang: 'en' }, texto));
  ui.chat.append(b);
  return b;
}

function tarjetaCorreccion(c) {
  const partes = peldano.partesCorreccion(x.n, c);
  voz.preparar(c.modelo);
  const t = h(
    'div',
    { class: 'quickfix correccion-leccion' },
    h('small', { class: 'qf-etq' }, c.nivel === 'almost' ? 'Casi' : c.nivel === 'se_dice' ? 'Así se dice' : 'Todavía no'),
    h('p', { class: 'tachado' }, c.dijiste),
    h('p', { class: 'bien' }, c.modelo, ' ', h('button', { type: 'button', class: 'btn-mini', 'aria-label': 'Oír la frase bien', onclick: () => voz.hablar(c.modelo) }, icono('sonido'))),
    partes.porque ? h('small', { class: 'suave' }, partes.porque, partes.clave ? ` ${partes.clave}` : '') : null
  );
  ui.chat.append(t);
  return t;
}

async function enviar(texto, hablado) {
  texto = String(texto || '').trim();
  if (!texto || !x || x.ocupado || misTurnos() >= lec.TURNOS_CHARLA) return;
  const yo = x;
  ui.texto.value = '';
  yo.ocupado = true;
  ui.mic.disabled = true;
  const turnoN = misTurnos() + 1;
  const burbuja = burbujaMia(texto);
  const grave = peligro(texto);
  if (grave) ponerAyuda(ui.chat, burbuja); // fase 8D, como en la charla
  mostrarEstado(`${tutora(yo.tutora).NOMBRE} está pensando…`);
  yo.ses.bloqueLeccion = lec.bloquePrompt(yo.l, turnoN);
  const ctrl = (yo.ctrl = new AbortController());
  let r;
  try {
    r = await gemini.turno(yo.ses, { texto, dicho: hablado }, { senal: ctrl.signal, onEspera: (t) => mostrarEstado(t) });
  } catch (e) {
    if (!yo.viva) return;
    diag.registrar('lección: falló el turno', { error: e });
    if (grave) r = gemini.respuestaDePeligro(texto);
    else {
      yo.ocupado = false;
      ui.mic.disabled = false;
      burbuja.classList.add('fallida');
      burbuja.remove();
      if (e.tipo === 'bloqueada') ponerAyuda(ui.chat);
      mostrarEstado(e.message || 'No se pudo hablar con la tutora.', 'error', [
        ['Reintentar', () => enviar(texto, hablado)],
        ['Terminar sin la charla', () => avanzarPaso()],
      ]);
      return;
    }
  }
  if (!yo.viva) return;
  ocultarEstado();
  yo.ocupado = false;
  ui.mic.disabled = false;
  const marca = r.marca ? { serio: r.marca } : {};
  const c = r.correccion && !r.aclaracion ? r.correccion : null;
  const turnoYo = { quien: 'yo', texto };
  if (c) {
    turnoYo.correccion = { dijiste: c.dijiste, modelo: c.modelo, porque_es: c.porque_es, porque_en: c.porque_en, categoria: c.categoria, nivel: c.nivel };
    tarjetaCorreccion(c);
    registrarError(c); // al banco de errores, como en la charla
    apuntarCorreccion(c, { hablado });
  }
  registrarVocabulario(r.vocabulario || []);
  const en = r.respuesta_en || '';
  const es = r.respuesta_es || '';
  yo.ses.turnos.push({ quien: 'yo', texto, ...marca }, { quien: 'eva', texto: en, ...marca });
  lec.guardarAvance({ turnos: [...yo.av.turnos, turnoYo, { quien: 'eva', texto: en, es }] });
  const procesado = peldano.procesar(en, es, yo.n);
  burbujaTutora(procesado.texto || en, es);
  if (r.marca === 'peligro') ponerAyuda(ui.chat).scrollIntoView({ block: 'nearest' });
  voz.callar();
  const decir = c ? `${peldano.partesCorreccion(yo.n, c).dilo.map((p) => p.t).join(' ')} ${procesado.texto || en}` : procesado.texto || en;
  voz.hablar(decir, { guardar: false }, idiomaDe);
  guardarTiempo();
  revisarFin();
}

function mostrarEstado(txt, tipo = 'info', acciones = []) {
  if (!ui) return;
  ui.estado.hidden = false;
  ui.estado.dataset.tipo = tipo;
  ui.estado.replaceChildren(h('span', {}, txt), ...acciones.map(([t, fn]) => h('button', { type: 'button', class: 'btn-mini', onclick: () => (ocultarEstado(), fn()) }, t)));
}
function ocultarEstado() {
  if (ui) ui.estado.hidden = true;
}

// ---------- Final ----------
function final() {
  const yo = x;
  const l = yo.l;
  const av = yo.av;
  const turnos = av.turnos.filter((t) => t.quien === 'yo');
  const correcciones = turnos.filter((t) => t.correccion).map((t) => t.correccion);
  guardarTiempo(true);
  if (yo.sesion) actualizarSesion(yo.sesion, { turnos: turnos.length, leccion: { id: l.id, paso: 4, completa: true } });
  yo.terminada = true;
  const siguiente = lec.terminar(l.id, { frasesBien: av.frasesBien, frasesTotal: l.frases.length, huecosBien: av.huecosBien, huecosTotal: l.huecos.length, turnos: turnos.length });
  ui.barra.querySelectorAll('.seg-paso').forEach((s) => (s.classList.remove('actual'), s.classList.add('hecho')));
  ui.titulo.textContent = '¡Lección completada!';
  const errores = [...av.huecosFallados, ...correcciones.map((c) => ({ dijiste: c.dijiste, mejor: c.modelo }))];
  ui.cuerpo.replaceChildren(
    h(
      'div',
      { class: 'tarjeta final-leccion', id: 'final-leccion' },
      h('div', { class: 'final-emoji', 'aria-hidden': 'true' }, icono('medalla')),
      h('h2', {}, l.titulo),
      h(
        'ul',
        { class: 'lista-simple numeros-leccion' },
        h('li', {}, `Frases dichas bien: ${av.frasesBien} de ${l.frases.length}`),
        h('li', {}, `Huecos a la primera: ${av.huecosBien} de ${l.huecos.length}`),
        h('li', {}, `Respuestas en la charla: ${turnos.length}`)
      ),
      errores.length
        ? h('div', {}, h('h3', {}, 'Para repasar (ya están en tu repaso)'), h('ul', { class: 'lista-simple' }, errores.slice(0, 6).map((e) => h('li', {}, h('div', { class: 'tachado' }, e.dijiste), h('div', { class: 'bien' }, e.mejor)))))
        : h('p', { class: 'bien' }, '¡Sin errores en esta lección!')
    ),
    ...(siguiente
      ? [
          h('p', { class: 'suave centrado', id: 'siguiente-desbloqueada' }, `Sigue: «${siguiente.titulo}». ${lec.porqueSiguiente(siguiente)}`),
          h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'empezar-siguiente', onclick: () => ir(`#/leccion/${siguiente.id}`) }, 'Empezar la siguiente'),
        ]
      : [h('p', { class: 'suave centrado' }, lec.resumenRuta().hechas === lec.resumenRuta().total ? 'Ya hiciste todas las de la app. Las siguientes se eligen para ti.' : 'Ya hiciste todas las lecciones abiertas. Las del nivel siguiente se abren al aprobar tu examen, en Progreso.')]),
    h('button', { type: 'button', class: 'btn btn-secundario btn-ancho', id: 'volver-ruta', onclick: () => ir('#/lecciones') }, 'Volver a la ruta')
  );
  window.scrollTo(0, 0);
}
