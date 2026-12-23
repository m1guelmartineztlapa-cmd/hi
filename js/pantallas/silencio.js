// «En silencio»: tus minutos del día sin decir una palabra (en la calle, con familia). Lee, completa, arma frases y escribe.
// Qué toca y por qué lo decide silencio.js con tus errores, tus palabras y tu nivel; aquí solo se pinta y se responde.
// No suena nada, salvo que digas que traes audífonos. El tiempo cuenta para la meta, la racha y la rutina.
// Peticiones a Gemini: como mucho 2 por sesión (una lectura a tu medida y corregir lo que escribes). Sin conexión también funciona.
import { h } from '../util.js';
import { db, guardar, guardarSesion, actualizarSesion, registrarError, registrarVocabulario } from '../store.js';
import { segundosContados } from '../practica.js';
import * as cerebro from '../silencio.js';
import * as gemini from '../gemini.js';
import * as voz from '../voz.js';
import { hoyEnMeta, segmentos } from '../componentes.js';
import { leccion as datosLeccion } from '../lecciones-datos.js';
import { barajar } from '../lecciones.js';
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
    const v = repaso.length - e;
    return [e && `${e} ${e === 1 ? 'error tuyo' : 'errores tuyos'}`, v && `${v} ${v === 1 ? 'palabra' : 'palabras'}`].filter(Boolean).join(' y ');
  }
  if (f.id === 'foco') return focos[0] ? `${focos[0].titulo}. ${focos[0].porque}` : 'Lo que sigue en tu nivel';
  if (f.id === 'lectura') return 'Una historia corta a tu nivel, con tres preguntas';
  return `Tres o cuatro frases. ${tutora().NOMBRE} te las corrige`;
}

function portada() {
  planear();
  const { min, meta } = hoyEnMeta();
  const falta = minutosQueFaltan();
  const opciones = [...new Set([5, 10, falta || 15, 20])].filter((n) => n >= 3).sort((a, b) => a - b);
  const plan = h(
    'ol',
    { class: 'sil-plan', id: 'sil-plan' },
    x.plan.fases.map((f) => h('li', { dataset: { fase: f.id } }, h('span', { class: 'sil-plan-ico' }, macizo(ICONO_FASE[f.id])), h('span', { class: 'sil-plan-texto' }, h('strong', {}, f.id === 'foco' && x.plan.focos[0] && x.plan.focos[0].estado !== 'cuesta' ? 'Lo que sigue en tu nivel' : f.titulo), h('small', {}, porqueFase(f))), h('span', { class: 'sil-plan-min' }, `${f.min} min`)))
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
  if (x.plan.fases.some((f) => f.id === 'lectura')) {
    x.ctrl = new AbortController();
    const yo = x;
    gemini.lectura(cerebro.encargoLectura(x.plan.focos[0]), { senal: x.ctrl.signal }).then((l) => (yo.lectura = l));
  }
  seguir();
}

// ---------- Tiempo ----------
const llevo = () => segundosContados() - x.t0;
function guardarTiempo() {
  if (!x || !x.ses) return;
  const segundos = llevo();
  if (segundos < 5 && !x.sesion) return;
  const datos = { segundos, minutos: Math.round(segundos / 60), silencio: { bien: x.ses.bien, total: x.ses.total } };
  if (!x.sesion) x.sesion = guardarSesion({ inicio: new Date(x.inicio).toISOString(), tipo: 'silencio', escenario: 'silencio', turnos: 0, categorias: {}, resumen: { temas: [] }, ...datos });
  else actualizarSesion(x.sesion, datos);
}

function pintarBarra() {
  const seg = llevo();
  const total = x.plan.minutos;
  x.barra.replaceChildren(segmentos(seg / (total * 60), 10), h('span', { class: 'sil-reloj', id: 'sil-reloj' }, `${Math.min(total, Math.floor(seg / 60))}/${total} min`));
}

function seguir() {
  if (!x || !x.viva) return;
  voz.callar();
  const ahora = segundosContados();
  x.ses.tiempo(ahora - x.marca);
  x.marca = ahora;
  guardarTiempo();
  pintarBarra();
  const e = x.ses.siguiente(llevo());
  if (!e) return final();
  x.ejercicio = e;
  if (conAudio()) voz.preparar([e, ...x.ses.foco.slice(0, 3)].map((s) => s.completa || s.en)); // el que contestas y los que vienen
  const pinta = { hueco, frase, error: frase, vocab, dictado, lectura, escribe }[e.tipo];
  x.cuerpo.replaceChildren(...pinta(e).filter(Boolean));
  x.cuerpo.dataset.tipo = e.tipo;
  x.cuerpo.dataset.modo = e.modo || '';
  window.scrollTo(0, 0);
  const campo = x.cuerpo.querySelector('.sil-campo');
  if (campo) campo.focus({ preventScroll: true });
}

// ---------- Piezas ----------
const etiqueta = (e, texto) => h('p', { class: 'sil-etiqueta' }, e.repetido ? 'Otra vez, para que se quede' : texto);
const nombreTema = (e) => (e.tema ? datosLeccion(e.tema).estructura : '');

/** Veredicto, porqué y «Siguiente». */
function cerrar(e, bien, { completa, nota, mismaIdea } = {}) {
  const pie = x.cuerpo.querySelector('#sil-pie');
  let valor = bien;
  const boton = h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'sil-siguiente', onclick: () => { boton.disabled = true; x.ses.responder(e, valor); seguir(); } }, 'Siguiente');
  pie.className = `sil-pie ${bien ? 'bien' : 'mal'}`;
  pie.replaceChildren(
    ...[
      h('p', { class: 'sil-veredicto', id: 'sil-veredicto', role: 'status' }, bien ? 'Correcto' : 'Todavía no'),
      completa && h('p', { class: 'sil-completa', lang: 'en' }, completa),
      nota && h('p', { class: 'sil-nota' }, nota),
      e.porque && h('p', { class: 'suave' }, e.porque),
      mismaIdea && !bien && h('button', { type: 'button', class: 'btn-mini', id: 'misma-idea', onclick: (ev) => { valor = null; ev.target.replaceWith(h('small', { class: 'suave' }, 'Vale. Esta no cuenta como fallo.')); } }, 'La mía decía lo mismo'),
      boton,
    ].filter(Boolean)
  );
  if (completa) decir(completa);
  boton.focus({ preventScroll: true });
  boton.scrollIntoView({ block: 'nearest' });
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
  return { form, controles: [listo, h('button', { type: 'button', class: 'btn btn-texto btn-ancho', id: 'no-me-acuerdo', onclick: () => enviar('') }, 'No me acuerdo')], enviarForm: listo.addEventListener('click', (ev) => (ev.preventDefault(), campo.value.trim() && enviar(campo.value))) };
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
  const tarjeta = h('div', { class: 'tarjeta tarjeta-hueco' }, etiqueta(e, nombreTema(e)), frase, e.pista && h('small', { class: 'suave' }, `(${e.pista})`));
  const fin = (bien, puesta, nota) => {
    frase.replaceChildren(e.completa);
    frase.classList.add(bien ? 'bien' : 'mal');
    if (!bien && puesta) registrarError({ categoria: `lección «${datosLeccion(e.tema).titulo}»`, dijiste: puesta, mejor: e.completa, por_que: e.porque, importancia: 'media' });
    cerrar(e, bien, { nota });
    decir(e.completa);
  };
  if (e.modo === 'elegir') return [tarjeta, opciones(e.opciones, e.buena, (op, bien) => fin(bien, bien ? '' : e.t.replace(/\s*___/, op === '(nada)' ? '' : /^'/.test(op) ? op : ` ${op}`).trim())), pieVacio()];
  const c = campoEscribir((t) => {
    const r = cerebro.comparar(t, e.buena);
    fin(r.bien, '', notaDedazo(r));
  }, { corto: true, marcador: 'La palabra que falta…' });
  return [tarjeta, c.form, pieVacio(...c.controles)];
}

function fichasDe(e, alComprobar) {
  const linea = h('div', { class: 'sil-linea', id: 'sil-linea', 'aria-label': 'Tu frase', 'aria-live': 'polite' });
  const caja = h('div', { class: 'sil-fichas', id: 'sil-fichas' });
  const listo = h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'sil-comprobar', disabled: true, onclick: () => {
    listo.disabled = true;
    for (const b of [...linea.children, ...caja.children]) b.disabled = true;
    alComprobar([...linea.children].map((b) => b.textContent).join(' '));
  } }, 'Comprobar');
  for (const t of e.fichas) {
    const hueco = h('span', { class: 'sil-hueco-ficha' });
    const b = h('button', { type: 'button', class: 'sil-ficha', lang: 'en' }, t);
    b.addEventListener('click', () => {
      if (b.parentNode === linea) hueco.replaceWith(b);
      else {
        hueco.style.width = `${b.offsetWidth}px`;
        b.replaceWith(hueco);
        linea.append(b);
      }
      listo.disabled = !linea.children.length;
    });
    caja.append(b);
  }
  return { linea, caja, listo };
}

/** Armar o escribir una frase: desde el español, o arreglando una que dijiste mal. */
function frase(e) {
  const propio = e.tipo === 'error';
  const tarjeta = h(
    'div',
    { class: 'tarjeta sil-tarjeta' },
    etiqueta(e, propio ? 'Esto lo dijiste tú. ¿Cómo va bien?' : nombreTema(e)),
    propio ? h('p', { class: 'sil-pide tachado', lang: 'en' }, e.dijiste) : h('p', { class: 'sil-pide' }, e.es)
  );
  const revisar = (t) => {
    const r = cerebro.comparar(t, e.en);
    const nota = r.bien ? notaDedazo(r) : t ? h('span', {}, 'Escribiste: ', h('span', { lang: 'en' }, t)) : '';
    cerrar(e, r.bien, { completa: e.en, nota, mismaIdea: !!t && e.modo === 'escribir' });
  };
  if (e.modo === 'fichas') {
    const f = fichasDe(e, revisar);
    return [tarjeta, f.linea, f.caja, pieVacio(f.listo)];
  }
  const c = campoEscribir(revisar);
  return [tarjeta, c.form, pieVacio(...c.controles)];
}

function vocab(e) {
  const tarjeta = h('div', { class: 'tarjeta sil-tarjeta' }, etiqueta(e, 'Tu palabra. ¿Cómo se dice?'), h('p', { class: 'sil-pide' }, e.es), e.ejemplo && h('p', { class: 'suave', lang: 'en' }, e.ejemplo));
  if (e.modo === 'elegir') return [tarjeta, opciones(e.opciones, e.en, (_, bien) => cerrar(e, bien, { completa: e.en })), pieVacio()];
  const c = campoEscribir((t) => {
    const r = cerebro.comparar(t, e.en);
    cerrar(e, r.bien, { completa: e.en, nota: notaDedazo(r) });
  }, { corto: true, marcador: `Empieza con «${e.en[0]}»…` });
  return [tarjeta, c.form, pieVacio(...c.controles)];
}

function dictado(e) {
  const oir = h('button', { type: 'button', class: 'btn btn-secundario', id: 'sil-oir', onclick: () => voz.hablar(e.en) }, icono('sonido'), ' Oír otra vez');
  const tarjeta = h('div', { class: 'tarjeta sil-tarjeta' }, etiqueta(e, 'Escucha y escribe lo que oyes'), h('div', { class: 'fila' }, oir, h('button', { type: 'button', class: 'btn btn-secundario', onclick: () => voz.hablarDespacio(e.en, 0.7) }, 'Más despacio')));
  const c = campoEscribir((t) => {
    const r = cerebro.comparar(t, e.en);
    cerrar({ ...e, porque: e.es }, r.bien, { completa: e.en, nota: r.bien ? notaDedazo(r) : t ? `Escribiste: ${t}` : '' });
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
        pie.className = `sil-pie ${ok ? 'bien' : 'mal'}`;
        pie.replaceChildren(h('p', { class: 'sil-veredicto', id: 'sil-veredicto', role: 'status' }, ok ? 'Correcto' : 'Todavía no'), q.porque ? h('p', { class: 'suave' }, q.porque) : '', h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'sil-siguiente', onclick: () => preguntas(i + 1, bien + (ok ? 1 : 0)) }, 'Siguiente'));
        pie.querySelector('button').scrollIntoView({ block: 'nearest' });
      }),
      pie
    );
    x.cuerpo.dataset.tipo = 'pregunta';
    window.scrollTo(0, 0);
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
  const pie = pieVacio(cuenta, corregir, h('button', { type: 'button', class: 'btn btn-texto btn-ancho', id: 'saltar-escribir', onclick: seguir }, 'Hoy no quiero escribir'));
  corregir.addEventListener('click', async () => {
    const yo = x;
    campo.readOnly = true;
    corregir.disabled = true;
    corregir.textContent = 'Corrigiendo…';
    yo.ctrl = new AbortController();
    let r;
    try {
      r = await gemini.revisarEscrito({ texto: campo.value.trim(), pregunta, estructura: l.estructura }, { senal: yo.ctrl.signal });
    } catch (err) {
      if (!x || x !== yo) return;
      campo.readOnly = false;
      corregir.disabled = false;
      corregir.textContent = 'Reintentar';
      pie.querySelector('.sil-fallo')?.remove();
      pie.prepend(h('div', { class: 'nota sil-fallo' }, h('p', {}, err.message), h('p', {}, 'Mientras, compáralo con estas:'), h('ul', { lang: 'en' }, l.frases.slice(0, 3).map((f) => h('li', {}, f.en)))));
      pie.querySelector('#saltar-escribir').textContent = 'Seguir sin corregir';
      return;
    }
    if (!x || x !== yo) return;
    x.ses.marcarHoy('escribe');
    if (r.uso_estructura) x.ses.responder({ tipo: 'escribe', clave: 'escribe', tema: e.tema }, true);
    for (const c of r.correcciones) registrarError({ ...c, importancia: 'media' });
    registrarVocabulario(r.vocabulario);
    corregido(r);
  });
  return [h('div', { class: 'tarjeta sil-tarjeta' }, h('p', { class: 'sil-etiqueta' }, `${tutora().NOMBRE} te pregunta`), h('p', { class: 'sil-pide', lang: 'en' }, pregunta), h('p', { class: 'suave' }, 'Intenta usar: ', h('strong', {}, l.estructura))), campo, pie];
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
      comenta(pct >= 0.85 ? 'Ni un ruido y casi todo bien. Esto en la radio no funcionaría.' : pct >= 0.6 ? 'Buen trabajo silencioso. Lo que falló ya está apuntado para volver.' : 'Hoy tocaba lo difícil. Por eso lo elegí.', { emocion: pct >= 0.6 ? 'feliz' : 'neutral' }),
      h('div', { class: 'ficha sil-numeros' }, h('div', {}, h('span', { class: 'dato-num' }, `${Math.max(1, Math.round(llevo() / 60))}`), h('small', {}, 'minutos')), h('div', {}, h('span', { class: 'dato-num' }, `${b.bien}/${b.total}`), h('small', {}, 'a la primera')), h('div', {}, h('span', { class: 'dato-num' }, String(b.recuperados)), h('small', {}, 'recuperadas'))),
      lista('Esto ya te sale', b.firmes, 'sil-firmes'),
      lista('Esto te sigue costando', b.flojos, 'sil-flojos'),
      h('p', { class: 'suave' }, b.manana ? `Mañana ${b.manana === 1 ? 'vuelve 1 cosa' : `vuelven ${b.manana} cosas`} de hoy. Cuando puedas hablar, dilas en voz alta.` : 'Cuando puedas hablar, di en voz alta lo de hoy.'),
      h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'fin-silencio', onclick: () => ir(x && x.tema ? '#/progreso' : '#/inicio') }, 'Terminar'),
      h('button', { type: 'button', class: 'btn btn-secundario btn-ancho', id: 'cinco-mas', onclick: () => { const tema = x.tema; salirDelSilencio(); ir(`#/silencio${tema ? `/${tema}` : ''}`); if (x) (x.minutos = 5), empezar(); } }, 'Cinco minutos más'),
    ].filter(Boolean)
  );
  window.scrollTo(0, 0);
}

// Para las pruebas: qué ejercicio hay en pantalla y su respuesta.
window.__hiSilencio = () => x && { ejercicio: x.ejercicio, plan: x.plan, minutos: x.minutos, llevo: x.ses ? llevo() : 0, lectura: x.lectura };
