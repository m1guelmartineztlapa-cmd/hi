// Fase 8C: «Escucha» (#/escucha), unos 3 minutos. Oyes un audio sin texto → tres preguntas → el porqué → otra vez con el texto, que se
// ilumina frase a frase → dictado de dos frases. Qué audio toca, a qué velocidad y con qué voces lo decide escucha.js.
// El examen usa el mismo reproductor. Todo se corrige en el teléfono: 0 peticiones a Gemini.
import { h } from '../util.js';
import { guardarSesion, actualizarSesion, registrarVocabulario } from '../store.js';
import { segundosContados } from '../practica.js';
import * as cerebro from '../escucha.js';
import { N_AUDIOS } from '../rutina.js';
import { comparar, noCaptadas, lecturaLocal, cargarLecturas, apuntarLectura } from '../silencio.js';
import { preguntar } from '../preguntas.js';
import * as voz from '../voz.js';
import { segmentos, fechaLarga } from '../componentes.js';
import { comenta } from '../anfitriona.js';
import { icono, macizo } from '../iconos.js';
import { ir } from '../app.js';

/** Sus estilos no se cargan al abrir la app: la pantalla los espera para no salir a medio vestir. */
export const estilos = new Promise((ok) => {
  const l = h('link', { rel: 'stylesheet', href: new URL('../../css/escucha.css', import.meta.url).href });
  l.onload = l.onerror = ok;
  document.head.append(l);
});

let x = null; // { viva, caja, a: el audio, v: su velocidad, sonadas, resp, dictado, t0, inicio, sesion }

export function salirDeEscucha() {
  if (!x) return;
  x.viva = false;
  guardarTiempo();
  voz.callar();
  x = null;
}

export function escucha() {
  salirDeEscucha();
  const caja = h('div', { class: 'pr-caja' });
  const yo = (x = { viva: true, caja, a: cerebro.siguiente(), sonadas: 0, resp: [], dictado: [], t0: segundosContados(), inicio: new Date().toISOString(), sesion: null });
  if (!yo.a) nada();
  else {
    yo.v = cerebro.velocidad();
    cerebro.sePuedeOir(yo.a, yo.v).then((si) => {
      if (!yo.viva) return;
      if (!si) return lectura('Sin internet, y este audio aún no está en tu teléfono. Mientras, una lectura.');
      cerebro.preparar(yo.a, yo.v);
      portada();
    });
  }
  return h('section', { class: 'pantalla prueba escucha' }, h('header', { class: 'barra-reto' }, h('button', { class: 'btn-redondo', id: 'salir-escucha', 'aria-label': 'Salir', onclick: () => ir('#/inicio') }, icono('cerrar')), h('strong', {}, 'Escucha')), caja);
}

const pintar = (tipo, ...hijos) => {
  x.caja.dataset.tipo = tipo;
  delete x.caja.dataset.pregunta;
  x.caja.replaceChildren(...hijos.flat().filter(Boolean));
  window.scrollTo(0, 0);
};
const boton = (id, texto, alTocar, tipo = 'principal') => h('button', { type: 'button', class: `btn btn-${tipo} btn-ancho`, id, onclick: alTocar }, texto);
const mini = (id, texto, alTocar) => h('button', { type: 'button', class: 'btn btn-secundario', id, onclick: alTocar }, icono('sonido'), ` ${texto}`);
const pie = (...b) => h('div', { class: 'pr-pie' }, ...b);
const coma = (v) => String(v).replace('.', ',');
const vez = (n) => `${n} ${n === 1 ? 'vez' : 'veces'}`;

function guardarTiempo(datos = {}) {
  const segundos = segundosContados() - x.t0;
  if (segundos < 5 && !x.sesion && !datos.escucha) return;
  Object.assign(datos, { segundos, minutos: Math.round(segundos / 60) });
  if (x.sesion) actualizarSesion(x.sesion, datos);
  else x.sesion = guardarSesion({ inicio: x.inicio, tipo: 'escucha', escenario: 'escucha', turnos: 0, categorias: {}, resumen: { temas: [] }, ...datos });
}

// ---------- El reproductor (también en el examen) ----------
const AGOTADO = 'Ya lo oíste las veces que se puede.';
/**
 * Un botón, el avance por frases y qué está pasando. No enseña el texto: solo dice que hay que escuchar.
 * quedan() = veces que aún puede sonar · alSonar: empezó a oírse · alAcabar: sonó entero · alFallar(motivo): no hay con qué decirlo.
 */
export function reproductor(a, velocidad, { quedan = () => Infinity, texto = 'Dale y escucha hasta el final.', alSonar, alAcabar, alFallar }) {
  const n = a.frases.length;
  const estado = h('p', { class: 'esc-estado', id: 'esc-estado', role: 'status' }, texto);
  let barra = segmentos(0, n);
  const avance = (i) => { const b = segmentos(i / n, n); barra.replaceWith(b); barra = b; };
  const caja = h('div', { class: 'tarjeta esc-caja', dataset: { estado: 'listo' } });
  const poner = (como, t) => {
    caja.dataset.estado = como;
    estado.textContent = t;
    b.disabled = como !== 'listo' || quedan() < 1;
    b.setAttribute('aria-label', caja.dataset.oido ? 'Escuchar otra vez' : 'Escuchar');
  };
  const b = h('button', { type: 'button', class: 'esc-boton', id: 'esc-oir', 'aria-label': 'Escuchar', onclick: () => {
    poner('cargando', 'Un momento…');
    avance(0);
    cerebro.sonar(a.frases, {
      velocidad,
      onInicio: () => (poner('sonando', 'Escucha…'), alSonar && alSonar()),
      onFrase: (i) => avance(i + 1),
      onFin: () => {
        caja.dataset.oido = '1';
        const q = quedan();
        poner('listo', q < 1 ? AGOTADO : q === 1 ? 'Puedes oírlo una vez más.' : 'Puedes oírlo otra vez.');
        alAcabar && alAcabar();
      },
      onSinVoz: () => (avance(0), poner('listo', texto), alFallar(cerebro.motivoSinVoz())),
    });
  } }, macizo('comprension'));
  if (quedan() < 1) poner('listo', AGOTADO);
  caja.append(b, barra, estado);
  return caja;
}

// ---------- 1. Oír, sin texto ----------
const cabeza = () => [h('h1', { class: 'titulo-grande', lang: 'en' }, x.a.titulo), h('p', { class: 'pr-lema', id: 'esc-contexto' }, x.a.contexto)];
function portada() {
  const contestar = boton('esc-contestar', 'Contestar', preguntas);
  contestar.disabled = !x.sonadas;
  pintar('oir', cabeza(), suena({ alAcabar: () => (contestar.disabled = false) }), h('p', { class: 'suave esc-nota', id: 'esc-velocidad' }, `${x.a.nivel} · velocidad ${coma(x.v)}. El texto sale al final.`), pie(contestar));
}
const suena = (extra) => reproductor(x.a, x.v, { alSonar: () => x.sonadas++, alFallar: sinVoz, ...extra });

function sinVoz(motivo) {
  pintar('sin-voz', h('h1', { class: 'titulo-grande' }, 'Ahora no suena'), h('p', { class: 'pr-lema', id: 'esc-motivo' }, motivo), pie(boton('esc-reintentar', 'Volver a intentar', () => (cerebro.probarOtraVez(), x.resp.length ? preguntas() : portada())), boton('esc-lectura', 'Mejor una lectura', () => lectura(''), 'texto')));
}

// ---------- 2. Preguntas ----------
/** La pregunta i de un audio, como las que pinta preguntas.js. */
export const preguntaDe = (a, i, arriba) => ({ id: `${a.id}:${i}`, tipo: 'opcion', etiqueta: 'Según lo que oíste', ...a.preguntas[i], arriba });
function preguntas() {
  voz.callar();
  const { a, resp } = x;
  preguntar(
    x.caja,
    () => (resp.length < a.preguntas.length ? { p: preguntaDe(a, resp.length, () => suena({ texto: 'Puedes oírlo otra vez.' })), n: resp.length + 1, total: a.preguntas.length } : (resultado(), null)),
    (p, texto, bien) => (voz.callar(), resp.push({ p, texto, bien }))
  );
}

// ---------- 3. Resultado y texto ----------
const bien = () => x.resp.filter((r) => r.bien).length;
function resultado() {
  const aciertos = Math.round((100 * bien()) / x.resp.length);
  cerebro.apuntar({ id: x.a.id, aciertos, repeticiones: Math.max(0, x.sonadas - 1), velocidad: x.v });
  pintar('resultado',
    h('div', { class: 'tarjeta pr-final', id: 'esc-resultado', dataset: { aciertos } }, h('p', { class: 'pr-nota' }, h('strong', {}, `${bien()} de ${x.resp.length}`)), h('p', { class: 'suave' }, `Lo oíste ${vez(x.sonadas)}, a velocidad ${coma(x.v)}.`)),
    porques(x.resp),
    pie(boton('esc-ver-texto', 'Oírlo con el texto', texto)));
}
/** Cada pregunta con lo que elegiste, lo que era y por qué. */
export const porques = (resp) =>
  h('ul', { class: 'pr-repaso' }, resp.map(({ p, texto: t, bien: ok }) =>
    h('li', { class: ok ? 'pr-bien' : 'pr-mal', dataset: { bien: String(ok) } }, h('span', { class: 'pr-marca' }, ok ? 'Bien' : 'Fallada'), h('span', { class: 'esc-pregunta', lang: 'en' }, p.q), !ok && h('span', { class: 'pr-puse', lang: t ? 'en' : 'es' }, t || 'No lo sabías'), h('strong', { lang: 'en' }, p.opciones[0]), h('p', { class: 'esc-porque' }, p.porque))));

function texto() {
  const { a, v } = x;
  const personas = [...new Set(a.frases.map((f) => f.voz))];
  const marcar = (i, clase = 'suena') => trozos.forEach((t, k) => ((t.className = `esc-frase${k === i ? ` ${clase}` : ''}`), k === i && t.scrollIntoView({ block: 'nearest' })));
  const nota = h('p', { class: 'suave esc-nota', id: 'esc-toca', role: 'status' }, 'Toca una frase para oírla despacio.');
  const falla = (m) => (marcar(-1), (nota.textContent = m));
  const sonar = (frases, velocidad, onFrase) => cerebro.sonar(frases, { velocidad, onFrase, onFin: () => marcar(-1), onSinVoz: () => falla(cerebro.motivoSinVoz()) });
  const trozos = a.frases.map((f, i) => {
    // span y no button: así la frase se parte entre renglones como el resto del texto
    const t = h('span', { role: 'button', tabindex: '0', class: 'esc-frase' }, f.t);
    t.addEventListener('click', () => (marcar(-1), sonar([f], cerebro.despacio(v), () => marcar(i, 'suena lenta'))));
    t.addEventListener('keydown', (ev) => (ev.key === 'Enter' || ev.key === ' ') && (ev.preventDefault(), t.click()));
    return t;
  });
  const turnos = [];
  a.frases.forEach((f, i) => {
    if (!i || a.frases[i - 1].voz !== f.voz) turnos.push(h('p', { dataset: { voz: personas.indexOf(f.voz) } }));
    turnos.at(-1).append(trozos[i], ' ');
  });
  const todo = () => (marcar(-1), sonar(a.frases, v, (i) => marcar(i)));
  pintar('texto', cabeza()[0], nota, h('div', { class: 'tarjeta esc-texto', id: 'esc-texto', lang: 'en' }, turnos), palabras(a.glosario),
    pie(mini('esc-otra', 'Oírlo entero', todo), boton('esc-dictado', 'Seguir: dictado de dos frases', () => dictado(0))));
  todo(); // el toque de «Oírlo con el texto» es el que deja sonar en el iPhone
}

/** Las palabras que quizá no conocías. Tocar una la guarda en tus palabras. */
const palabras = (glosario) =>
  h('ul', { class: 'esc-palabras', 'aria-label': 'Palabras del audio' }, glosario.map((g) =>
    h('li', {}, h('button', { type: 'button', class: 'btn-mini', onclick: (ev) => {
      const nueva = registrarVocabulario([{ en: g.en, es: g.es, ejemplo: (x.a.frases.find((f) => f.t.toLowerCase().includes(g.en.toLowerCase())) || { t: '' }).t }]);
      ev.currentTarget.disabled = true;
      ev.currentTarget.append(nueva ? ' · guardada' : ' · ya la tenías');
    } }, h('strong', { lang: 'en' }, g.en), ` ${g.es}`))));

// ---------- 4. Dictado ----------
const NUMEROS = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
/** «15 minutes» y «6:30» también valen. */
const conLetras = (t) => t.replace(/:30\b/g, ' thirty').replace(/\d+/g, (n) => NUMEROS[n] || n);
const deCorrido = (l) => l.map((t, i) => `${i ? (i === l.length - 1 ? ' y ' : ', ') : ''}«${t}»`).join('');
/**
 * Fase 8E: la frase con lo que se te escapó subrayado. Si una palabra sale dos veces y solo perdiste una, no se subraya ninguna
 * (no se sabe cuál fue): la nota de abajo la nombra igual.
 */
function conEscapadas(frase, faltan) {
  const limpia = (t) => t.replace(/^[^\w]+|[^\w]+$/g, '').toLowerCase();
  const veces = (l, t) => l.filter((x) => limpia(x) === t).length;
  const trozos = frase.split(/(\s+)/);
  return trozos.map((t) => {
    const w = limpia(t);
    if (!w || !veces(faltan, w) || veces(faltan, w) !== veces(trozos, w)) return t;
    const [, antes, palabra, despues] = /^([^\w]*)(.*?)([^\w]*)$/.exec(t);
    return [antes, h('mark', { class: 'esc-escapada' }, palabra), despues];
  }).flat().filter(Boolean);
}
function dictado(i) {
  if (i >= x.a.dictado.length) return final();
  const f = x.a.frases[x.a.dictado[i]];
  const sinSonar = () => (falla.textContent = cerebro.motivoSinVoz());
  const oir = (velocidad) => cerebro.sonar([f], { velocidad, onInicio: () => (falla.textContent = ''), onSinVoz: sinSonar });
  const falla = h('p', { class: 'suave', role: 'status' });
  const campo = h('textarea', { class: 'campo sil-campo', id: 'esc-campo', lang: 'en', rows: 2, placeholder: 'Escribe lo que oyes…', autocomplete: 'off', autocapitalize: 'none', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done', 'aria-label': 'Lo que oyes, en inglés' });
  const listo = boton('esc-comprobar', 'Comprobar', () => comprobar(campo.value));
  listo.disabled = true;
  campo.addEventListener('input', () => (listo.disabled = !campo.value.trim()));
  campo.addEventListener('keydown', (ev) => ev.key === 'Enter' && !ev.isComposing && (ev.preventDefault(), campo.value.trim() && comprobar(campo.value)));
  const abajo = pie(boton('esc-no-se', 'No la entiendo', () => comprobar(''), 'texto'), listo);
  const comprobar = (t) => {
    if (campo.disabled) return;
    campo.disabled = true;
    campo.blur();
    const r = comparar(conLetras(t), f.t);
    const faltan = r.bien ? [] : noCaptadas(conLetras(t), f.t);
    x.dictado.push({ bien: r.bien, faltan });
    cerebro.apuntarDictado(x.a.id, x.dictado);
    const dedazo = r.bien && r.dedazos[0] && r.dedazos[0][0] && r.dedazos[0];
    abajo.className = `sil-pie ${r.bien ? 'bien' : 'mal'}`;
    abajo.replaceChildren(h('div', { class: 'sil-panel', 'aria-hidden': 'true' }), h('p', { class: 'sil-veredicto', id: 'sil-veredicto', role: 'status', dataset: { bien: String(r.bien) } }, r.bien ? 'Eso es' : 'Era esto'), h('p', { class: 'sil-completa', lang: 'en' }, conEscapadas(f.t, faltan)), faltan.length ? h('p', { class: 'sil-nota', id: 'esc-escapo' }, `${faltan.length === 1 ? 'Se te escapó' : 'Se te escaparon'} ${deCorrido(faltan)}.`) : '', dedazo ? h('p', { class: 'sil-nota' }, `Se escribe «${dedazo[1]}», no «${dedazo[0]}».`) : '', boton('esc-siguiente', 'Siguiente', () => (voz.callar(), dictado(i + 1))));
    abajo.scrollIntoView({ block: 'end' });
  };
  pintar('dictado', h('p', { class: 'pr-cuenta', id: 'pr-cuenta' }, `Dictado · ${i + 1} de ${x.a.dictado.length}`),
    h('div', { class: 'tarjeta sil-tarjeta' }, h('p', { class: 'sil-pide' }, 'Escribe lo que oyes'), h('div', { class: 'fila' }, mini('esc-oir-frase', 'Oírla', () => oir(x.v)), h('button', { type: 'button', class: 'btn btn-secundario', id: 'esc-lenta', onclick: () => oir(cerebro.despacio(x.v)) }, 'Más despacio')), falla),
    campo, abajo);
  oir(x.v);
}

// ---------- Final ----------
function final() {
  voz.callar();
  const n = bien();
  guardarTiempo({ escucha: { id: x.a.id, bien: n, total: x.resp.length } });
  const v = cerebro.velocidad();
  const otro = cerebro.siguiente();
  cerebro.preparar(otro, v); // el próximo queda en el teléfono: suena al tocar y también sin internet
  pintar('final',
    h('h1', { class: 'titulo-grande' }, 'Listo'),
    comenta(n === x.resp.length ? 'Todo. Con ese oído te enteras hasta de lo que planea el otro equipo.' : n * 2 >= x.resp.length ? 'Casi todo. Lo que se escapó ya tiene su porqué, así que una menos.' : 'Ese audio me ganó a mí antes del café. En el próximo, la revancha.', { emocion: n * 2 >= x.resp.length ? 'feliz' : 'neutral' }),
    h('div', { class: 'ficha sil-numeros', id: 'esc-final' }, dato(`${n}/${x.resp.length}`, 'preguntas'), dato(String(x.sonadas), x.sonadas === 1 ? 'escucha' : 'escuchas'), dato(`${x.dictado.filter((d) => d.bien).length}/${x.dictado.length}`, 'dictado')),
    v !== x.v && h('p', { class: 'suave', id: 'esc-cambio' }, v > x.v ? `El próximo irá un poco más rápido (${coma(v)}).` : `El próximo irá un poco más despacio (${coma(v)}).`),
    pie(boton('esc-terminar', 'Terminar', () => ir('#/inicio')), otro && boton('esc-otro', 'Otro audio', () => ir('#/escucha'), 'texto')));
}
const dato = (num, que) => h('div', {}, h('span', { class: 'dato-num' }, num), h('small', {}, que));

/** Ya los oíste todos y ninguno tiene más de 60 días. */
function nada() {
  pintar('nada', h('h1', { class: 'titulo-grande' }, `Ya oíste los ${N_AUDIOS}`), h('p', { class: 'pr-lema', id: 'esc-nada' }, `Repetirlos tan pronto sería recordar, no escuchar. El primero vuelve el ${fechaLarga(cerebro.cuandoVuelve())}.`), pie(boton('esc-lectura', 'Mejor una lectura', () => lectura('')), boton('esc-terminar', 'Volver al inicio', () => ir('#/inicio'), 'texto')));
}

// ---------- Una lectura en su lugar ----------
async function lectura(motivo) {
  const yo = x;
  await cargarLecturas();
  if (!yo.viva) return;
  const l = lecturaLocal();
  const resp = [];
  const parrafos = () => h('div', { class: 'tarjeta pr-lectura', lang: 'en' }, h('h2', {}, l.titulo), l.texto.split(/\n\s*\n/).map((t) => h('p', {}, t)));
  const pregunta = () => (resp.length < l.preguntas.length ? { p: { id: `${l.id}:${resp.length}`, tipo: 'opcion', ...l.preguntas[resp.length], arriba: parrafos }, n: resp.length + 1, total: l.preguntas.length } : (fin(), null));
  const fin = () => {
    const n = resp.filter((r) => r.bien).length;
    apuntarLectura(l, n, resp.length);
    guardarTiempo({ escucha: { lectura: l.id, bien: n, total: resp.length } });
    pintar('final', h('h1', { class: 'titulo-grande' }, `${n} de ${resp.length}`), porques(resp), pie(boton('esc-terminar', 'Terminar', () => ir('#/inicio'))));
  };
  pintar('lectura', motivo && h('p', { class: 'pr-lema', id: 'esc-motivo' }, motivo), parrafos(), h('ul', { class: 'pr-reglas' }, l.glosario.map((g) => h('li', {}, h('strong', { lang: 'en' }, g.en), ` · ${g.es}`))), pie(boton('esc-ya-la-lei', 'Ya la leí', () => preguntar(x.caja, pregunta, (p, t, ok) => resp.push({ p, texto: t, bien: ok })))));
}

// Para las pruebas: qué audio hay en pantalla.
window.__hiEscucha = () => x && { id: x.a && x.a.id, velocidad: x.v, sonadas: x.sonadas, resp: x.resp.map((r) => r.bien) };
