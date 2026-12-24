// Fase 7B: el examen de tu nivel (#/examen), unos 14 minutos: 14 preguntas escritas, una lectura, un audio (8C) y 3 respuestas habladas.
// No corrige nada en medio. Si no puedes hablar, o no hay con qué oír el audio, lo que falte te espera 7 días. Lo hablado se corrige
// con UNA petición a Gemini. Se guarda en cada respuesta. Las reglas y las notas están en pruebas.js y nivel.js.
import { h, aviso } from '../util.js';
import { guardar, guardarSesion } from '../store.js';
import { segundosContados } from '../practica.js';
import { leccion } from '../lecciones-datos.js';
import { Mayus, nombreDe, foco } from '../alumno.js';
import { pruebas, estadoExamen, siguienteNivel } from '../nivel.js';
import { empezarExamen, cerrarExamen, preguntaDe, lecturaPorId, habladaPorId, N_ESCRITO, APRUEBA, MINIMO_PARTE, OIDAS, pesosDe } from '../pruebas.js';
import { preguntar, repasoPreguntas } from '../preguntas.js';
import { marco } from './ubicacion.js';
import * as oir from './escucha.js';
import * as cerebro from '../escucha.js';
import { AUDIOS_EXAMEN } from '../audios.js';
import * as voz from '../voz.js';
import { grupo, fila, segmentos, fechaLarga } from '../componentes.js';
import { crearAvatar } from '../avatar.js';
import { tutora } from '../tutoras.js';
import * as gemini from '../gemini.js';
import * as micro from '../microfono.js';
import * as diag from '../diag.js';
import { peligro } from '../serio.js';
import { tarjetaAyuda, ponerAyuda } from '../ayuda.js';
import { icono } from '../iconos.js';
import { ir } from '../app.js';

const TOPE_S = 30;
const PARTES = [['escrito', 'Escrito', '14 preguntas'], ['lectura', 'Lectura', 'Un texto y 3 preguntas'], ['escucha', 'Escucha', 'Un audio, 2 veces como máximo, y 4 preguntas'], ['hablado', 'Hablado', '3 respuestas de 15 a 30 segundos']];
let x = null; // { viva, caja, audios, reloj, ctrl }

export function salirDelExamen() {
  if (!x) return;
  x.viva = false;
  clearInterval(x.reloj);
  micro.cancelar();
  if (x.ctrl) x.ctrl.abort();
  voz.callar();
  x = null;
}

export function examen() {
  salirDelExamen();
  const e = estadoExamen();
  const caja = h('div', { class: 'pr-caja' });
  x = { viva: true, caja, audios: [], t0: segundosContados(), inicio: new Date().toISOString() };
  portada(e);
  return marco(`Examen de ${e.nivel}`, caja, { salir: '#/progreso', clase: 'examen' });
}

const pintar = (tipo, ...hijos) => {
  x.caja.dataset.tipo = tipo;
  delete x.caja.dataset.pregunta;
  x.caja.replaceChildren(...hijos.filter(Boolean));
  window.scrollTo(0, 0);
};
const boton = (id, texto, alTocar, tipo = 'principal') => h('button', { type: 'button', class: `btn btn-${tipo} btn-ancho`, id, onclick: alTocar }, texto);
const dia = (f) => fechaLarga(f);

function portada(e) {
  const c = pruebas().curso;
  const pesos = pesosDe(c);
  const pie = (...b) => h('div', { class: 'pr-pie' }, ...b);
  const titulo = (t, lema) => [h('h1', { class: 'titulo-grande' }, t), h('p', { class: 'pr-lema' }, lema)];
  x.caja.dataset.estado = e.estado;
  if (e.estado === 'aprobado') return pintar('portada', ...titulo('B2 comprobado', 'Aprobaste el último examen de la app. Esta era la meta.'), pie(boton('examen-volver', 'Volver al progreso', () => ir('#/progreso'))));
  if (e.estado === 'cerrado')
    return pintar('portada', ...titulo('Todavía cerrado', `Se abre cuando ${e.nivel} esté casi dominado. Así el examen confirma lo que sabes, no lo adivina.`), faltaParaAbrir(e), pie(boton('examen-practicar', `Practicar: ${foco().nombre}`, () => ir(`#/silencio/${foco().id}`)), boton('examen-volver', 'Volver al progreso', () => ir('#/progreso'), 'secundario')));
  if (e.estado === 'espera')
    return pintar('portada', ...titulo('Se abre pronto', `Podrás repetirlo desde el ${dia(e.desde)}, con otras preguntas. Mientras tanto, esto es lo que más te ayuda:`), ...paraMejorar(e.ultimo), pie(boton('examen-volver', 'Volver al progreso', () => ir('#/progreso'), 'secundario')));
  if (e.estado === 'hablado')
    return pintar('portada', ...titulo(`Te falta ${e.falta}`, `Lo demás ya está guardado. Tienes hasta el ${dia(e.vence)}: ${e.falta === 'hablar' ? 'son 3 respuestas cortas' : 'es un audio con 4 preguntas y 3 respuestas cortas'}.`), pie(boton('seguir-examen', 'Terminar el examen', seguir), boton('examen-volver', 'Ahora no', () => ir('#/progreso'), 'texto')));
  return pintar('portada',
    ...titulo(`Examen de ${e.nivel}`, e.estado === 'amedias' ? 'Sigue donde lo dejaste. Lo que llevas está guardado.' : siguienteNivel(e.nivel) ? `Unos 14 minutos. Si apruebas, ${e.nivel} queda comprobado y pasas a ${siguienteNivel(e.nivel)}.` : 'Unos 14 minutos. Es el último: si apruebas, llegaste a la meta de la app.'),
    h('ul', { class: 'filas pr-partes' }, PARTES.filter(([k]) => pesos[k]).map(([k, n, d]) => h('li', {}, fila({ titulo: n, detalle: d, valor: `${Math.round(pesos[k] * 100)} %` })))),
    h('ul', { class: 'pr-reglas' }, h('li', {}, `Apruebas con ${APRUEBA} de 100 y ninguna parte por debajo de ${MINIMO_PARTE}.`), h('li', {}, 'Verás los aciertos al final, no en medio.'), h('li', {}, pesos.escucha ? 'Si ahora no puedes escuchar o hablar, eso te espera 7 días.' : 'Si ahora no puedes hablar, esa parte te espera 7 días.')),
    pie(boton('empezar-examen', c ? 'Seguir el examen' : 'Empezar', () => (empezarExamen() ? seguir() : portada(estadoExamen()))), boton('examen-volver', 'Ahora no', () => ir('#/progreso'), 'texto')));
}

/** Las dos cuentas que abren el examen. */
export function faltaParaAbrir(e) {
  const linea = (id, texto, van, hacen) => h('li', { id }, h('span', {}, h('strong', {}, `${van} de ${hacen}`), ` ${texto}`), segmentos(van / hacen, 10));
  return h('ul', { class: 'pr-falta', id: 'falta-examen' }, linea('falta-dominadas', `estructuras de ${e.nivel} dominadas`, Math.min(e.dominadas, e.hacenDom), e.hacenDom), linea('falta-usadas', 'usadas bien al hablar', Math.min(e.usadas, e.hacenUsa), e.hacenUsa));
}
const paraPracticar = (ids) => grupo('Para practicar', ids.map((id) => fila({ ico: 'repaso', tono: 'rojo', titulo: Mayus(nombreDe(id)), detalle: leccion(id).titulo, alTocar: () => ir(`#/silencio/${id}`), datos: { id } })), { id: 'fallos-examen' });

/** Tras un suspenso: las estructuras que fallaste (si hay) y, si falló la escucha, dónde practicarla. */
const paraMejorar = (r) => [r.fallos.length > 0 && paraPracticar(r.fallos), (r.flojas || []).includes('escucha') && grupo('Para el oído', [fila({ ico: 'comprension', tono: 'menta', titulo: 'Escucha', detalle: 'Audios cortos con preguntas', alTocar: () => ir('#/escucha'), id: 'practicar-oido' })])];

/** Lleva a la parte que toca según lo guardado. */
function seguir() {
  const c = pruebas().curso;
  if (!c) return portada(estadoExamen());
  if (c.resp.length < c.preguntas.length) return escrito(c);
  if (c.lresp.length < 3) return lectura(c);
  c.pendiente = true; // desde aquí, si te vas, lo que falta te espera
  guardar();
  if (c.escucha && c.eresp.length < 4) return escuchar(c);
  hablado(c);
}

function escrito(c) {
  preguntar(
    x.caja,
    () => (c.resp.length < c.preguntas.length ? { p: preguntaDe(c.preguntas[c.resp.length]), n: c.resp.length + 1, rotulo: `Escrito · ${c.resp.length + 1} de ${N_ESCRITO}` } : (seguir(), null)),
    (p, texto, bien) => (c.resp.push({ q: p.id, texto, bien }), guardar())
  );
}

// ---------- Escucha ----------
const audioDe = (c) => AUDIOS_EXAMEN.find((a) => a.id === c.escucha);
/** El audio, a la velocidad de partida del nivel. Cada vez que empieza a sonar gasta una de las dos; si la voz se corta, se devuelve. */
function altavoz(c, extra = {}) {
  let suena = false;
  return oir.reproductor(audioDe(c), cerebro.INICIAL[c.nivel], {
    quedan: () => OIDAS - c.oidas,
    texto: c.oidas ? 'Puedes oírlo una vez más.' : 'Puedes oírlo 2 veces.',
    alSonar: () => ((suena = true), c.oidas++, guardar()),
    alFallar: (motivo) => (suena && (c.oidas--, guardar()), sinAudio(c, motivo)),
    ...extra,
  });
}
function escuchar(c) {
  if (c.eresp.length || c.oidas >= OIDAS) return contestar(c);
  const sigue = boton('contestar-escucha', 'Contestar', () => contestar(c));
  sigue.disabled = !c.oidas;
  cerebro.preparar(audioDe(c), cerebro.INICIAL[c.nivel]);
  pintar('escucha', h('p', { class: 'pr-cuenta', id: 'pr-cuenta' }, 'Escucha · un audio y 4 preguntas'), h('p', { class: 'pr-lema', id: 'esc-contexto' }, audioDe(c).contexto), altavoz(c, { alAcabar: () => (sigue.disabled = false) }),
    h('div', { class: 'pr-pie' }, sigue, boton('no-puedo-escuchar', 'Ahora no puedo escuchar', () => dejarParaLuego(c), 'texto')));
}
function contestar(c) {
  voz.callar();
  preguntar(
    x.caja,
    () => {
      const i = c.eresp.length;
      return i < 4 ? { p: oir.preguntaDe(audioDe(c), i, () => altavoz(c)), n: i + 1, rotulo: `Escucha · ${i + 1} de 4` } : (seguir(), null);
    },
    (p, texto, bien) => (voz.callar(), c.eresp.push({ i: c.eresp.length, texto, bien }), guardar())
  );
}
function sinAudio(c, motivo) {
  pintar('sin-audio', h('h1', { class: 'titulo-grande' }, 'Ahora no suena'), h('p', { class: 'pr-lema', id: 'sin-audio' }, `${motivo} No cuenta como fallo: esta parte te espera hasta el ${dia(estadoExamen().vence)}.`), h('div', { class: 'pr-pie' }, boton('reintentar-audio', 'Volver a intentar', () => (cerebro.probarOtraVez(), seguir())), boton('dejar-audio', 'Más tarde', () => dejarParaLuego(c), 'texto')));
}

const textoDe = (l) => h('div', { class: 'tarjeta pr-lectura', lang: 'en' }, h('h2', {}, l.titulo), l.texto.split('\n\n').map((t) => h('p', {}, t)));
function lectura(c) {
  const l = lecturaPorId(c.lectura);
  preguntar(
    x.caja,
    () => {
      const i = c.lresp.length;
      return i < 3 ? { p: { id: `${l.id}:${i}`, tipo: 'opcion', ...l.preguntas[i], arriba: () => textoDe(l) }, n: i + 1, rotulo: `Lectura · ${i + 1} de 3` } : (seguir(), null);
    },
    (p, texto, bien) => (c.lresp.push({ i: c.lresp.length, texto, bien }), guardar())
  );
}

// ---------- Hablado ----------
const lista = (c, i) => !!((c.dicho[i] && c.dicho[i].texto) || x.audios[i]);
function hablado(c, i = [0, 1, 2].find((k) => !lista(c, k))) {
  if (i === undefined) return corregir(c);
  const q = habladaPorId(c.habladas[i]);
  const oido = h('p', { class: 'pr-oido suave', id: 'pr-oido' }, 'Habla de 15 a 30 segundos, en inglés. Se corta solo a los 30.');
  const cuenta = h('div', { class: 'cuenta-reto pr-reloj', hidden: true }, h('span', {}, String(TOPE_S)));
  const hablar = h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'hablar-examen' }, icono('mic'), ' Empezar a hablar');
  const pie = h('div', { class: 'pr-pie' }, hablar, boton('no-puedo-hablar', 'Ahora no puedo hablar', () => dejarParaLuego(c), 'texto'));
  hablar.addEventListener('click', () => grabar(c, i, { oido, cuenta, hablar, pie }));
  pintar('hablado', h('p', { class: 'pr-cuenta', id: 'pr-cuenta' }, `Hablado · ${i + 1} de 3`), h('div', { class: 'tarjeta sil-tarjeta' }, h('p', { class: 'sil-pide' }, q.es), h('p', { class: 'suave' }, `Ideas: ${q.ideas.charAt(0).toLowerCase()}${q.ideas.slice(1)}`)), cuenta, oido, pie);
}

function dejarParaLuego(c) {
  micro.cancelar();
  clearInterval(x.reloj);
  c.pendiente = true;
  guardar();
  anotar(c);
  portada(estadoExamen());
}

function grabar(c, i, ui) {
  const yo = x;
  if (micro.estado() === 'abriendo') return;
  if (micro.estado() !== 'libre') return void micro.cerrar();
  ui.hablar.textContent = 'Abriendo el micrófono…';
  micro.tocar({
    sinCorte: true,
    segundos: TOPE_S + 1,
    onNivel: (n) => ui.cuenta.style.setProperty('--nivel', n.toFixed(2)),
    onParcial: (t) => t && (ui.oido.textContent = `«${t.slice(-70)}»`),
    alAbrir: () => {
      ui.cuenta.hidden = false;
      ui.hablar.textContent = 'Terminar';
      ui.oido.textContent = 'Ya puedes hablar';
      const desde = performance.now();
      yo.reloj = setInterval(() => {
        const quedan = Math.max(0, TOPE_S - Math.floor((performance.now() - desde) / 1000));
        ui.cuenta.firstChild.textContent = String(quedan);
        ui.cuenta.style.setProperty('--frac', (quedan / TOPE_S).toFixed(3));
        if (!quedan) micro.cerrar();
      }, 250);
    },
    alCerrar: () => (clearInterval(yo.reloj), (ui.hablar.disabled = true), (ui.hablar.textContent = 'Un momento…')),
    alFallar: (e) => {
      clearInterval(yo.reloj);
      if (e) aviso('No pude usar el micrófono. Revisa el permiso, o deja esta parte para luego.', 6000);
      if (yo.viva) hablado(c, i);
    },
    alTerminar: (fin) => {
      if (!yo.viva) return;
      if (!fin.texto && !fin.res.conVoz) return aviso('No te escuché. Acerca el teléfono y vuelve a intentarlo.'), hablado(c, i);
      const veces = (yo.veces = yo.veces || [0, 0, 0]);
      veces[i]++;
      c.dicho[i] = { texto: fin.texto };
      yo.audios[i] = fin.texto ? null : fin.audio; // sin texto del teléfono, Gemini escucha el audio
      guardar();
      ui.cuenta.hidden = true;
      ui.oido.textContent = fin.texto ? `Entendí: «${fin.texto}»` : 'Guardé tu audio.';
      const grave = peligro(fin.texto); // fase 8D: el examen puede esperar
      ui.pie.replaceChildren(
        fin.res.segundos < 10 && !grave ? h('p', { class: 'pr-corta suave', id: 'pr-corta' }, 'Fue muy corta. Con 15 segundos o más puedes demostrar más.') : '',
        boton('siguiente-hablado', i === 2 ? 'Terminar el examen' : 'Siguiente', () => hablado(c, [0, 1, 2].find((k) => k > i && !lista(c, k)) ?? [0, 1, 2].find((k) => !lista(c, k)))),
        veces[i] < 2 && !grave ? boton('repetir-hablado', 'Decirla otra vez', () => ((c.dicho[i] = null), (yo.audios[i] = null), hablado(c, i)), 'texto') : ''
      );
      if (grave) ponerAyuda(yo.caja, ui.oido);
    },
  });
}

async function corregir(c) {
  const yo = x;
  pintar('corrigiendo', h('h1', { class: 'titulo-grande' }, 'Corrigiendo'), h('p', { class: 'pr-lema', id: 'corrigiendo' }, 'Reviso tus tres respuestas. Tarda unos segundos.'));
  yo.ctrl = new AbortController();
  let r;
  try {
    r = await gemini.revisarHablado({ nivel: c.nivel, respuestas: c.habladas.map((id, i) => ({ es: habladaPorId(id).es, temas: habladaPorId(id).temas, texto: (c.dicho[i] || {}).texto || '', audio: yo.audios[i] })) }, { senal: yo.ctrl.signal, onEspera: (t) => yo.viva && (document.getElementById('corrigiendo') || {}).isConnected && (document.getElementById('corrigiendo').textContent = t) });
  } catch (e) {
    if (!yo.viva || (e && e.tipo === 'cancelado')) return;
    diag.registrar('examen: no se pudo corregir lo hablado', { error: e });
    const conTexto = c.dicho.every((d) => d && d.texto);
    pintar('sin-corregir', h('h1', { class: 'titulo-grande' }, 'Falta corregirlo'), h('p', { class: 'pr-lema', id: 'sin-corregir' }, `${(e && e.message) || 'No hubo respuesta.'} ${conTexto ? `Lo que dijiste está guardado: puedes pedir la corrección hasta el ${dia(estadoExamen().vence)}.` : 'Si sales ahora, tendrás que repetir la parte hablada.'}`), h('div', { class: 'pr-pie' }, boton('reintentar-examen', 'Corregir ahora', () => corregir(c)), boton('examen-volver', 'Más tarde', () => ir('#/progreso'), 'texto')));
    if ((e && e.tipo === 'bloqueada') || c.dicho.some((d) => d && peligro(d.texto))) ponerAyuda(yo.caja);
    return;
  } finally {
    yo.ctrl = null;
  }
  if (!yo.viva) return;
  anotar(c);
  resultado(cerrarExamen(r));
}

function anotar(c) {
  const segundos = segundosContados() - x.t0;
  x.t0 = segundosContados();
  if (segundos >= 5) guardarSesion({ inicio: x.inicio, tipo: 'examen', escenario: `examen:${c.nivel}`, segundos, minutos: Math.round(segundos / 60), turnos: 0, categorias: {}, resumen: { temas: [] } });
}

function resultado(r) {
  const parte = ([k, n]) => h('li', { class: r[k] < MINIMO_PARTE ? 'pr-floja' : r[k] < APRUEBA ? 'pr-media' : '', dataset: { parte: k, nota: r[k] } }, h('span', {}, h('strong', {}, n), h('small', {}, r[k] < MINIMO_PARTE ? `No llega a ${MINIMO_PARTE}` : r[k] < APRUEBA ? 'Por mejorar' : 'Bien')), h('b', {}, String(r[k])));
  const falla = r.flojas.length ? `Falló ${r.flojas.map((k) => ({ escrito: 'lo escrito', lectura: 'la lectura', escucha: 'la escucha', hablado: 'lo hablado' })[k]).join(' y ')}: hace falta ${MINIMO_PARTE} en cada parte.` : `Faltaron ${APRUEBA - r.total} ${APRUEBA - r.total === 1 ? 'punto' : 'puntos'} para los ${APRUEBA}.`;
  let av = null;
  if (r.aprobado) {
    av = crearAvatar('escena', tutora().ID);
    av.emocion('celebrando');
  }
  pintar('final',
    r.hablado_detalle.some((y) => y.peligro) && tarjetaAyuda(), // fase 8D: antes que la nota
    av && h('div', { class: 'pr-escena' }, av.el),
    h('div', { class: 'tarjeta pr-final', id: 'final-examen', dataset: { aprobado: String(r.aprobado), total: r.total, motivo: r.motivo } },
      h('p', { class: 'pr-nota' }, h('strong', {}, String(r.total)), h('span', {}, ' de 100')),
      h('h2', {}, r.aprobado ? `${r.nivel} comprobado` : 'Aún no'),
      h('p', { class: 'suave' }, r.aprobado ? (r.sigue ? `Ahora vas por ${r.sigue}. ${tutora().NOMBRE} te hablará un poco más avanzado.` : 'Aprobaste el último examen. Esta era la meta de la app.') : falla),
      h('ul', { class: 'pr-notas' }, PARTES.filter(([k]) => r[k] !== undefined).map(parte))),
    ...(r.aprobado ? [] : paraMejorar(r)),
    !r.aprobado && h('p', { class: 'suave pr-vuelve', id: 'vuelve-examen' }, `Desde hoy la app trabaja esto contigo. El examen se abre otra vez el ${dia(estadoExamen().desde)}, con otras preguntas.`),
    grupo('Lo que dijiste', r.hablado_detalle.map((y, i) => h('div', { class: 'pr-dicho', dataset: { nota: y.nota } }, h('span', {}, h('strong', {}, `Respuesta ${i + 1}`), h('b', {}, String(y.nota))), h('p', {}, y.comentario), y.mejor && h('p', { class: 'pr-mejor', lang: 'en' }, y.mejor))), { id: 'dicho-examen' }),
    boton('examen-volver', r.aprobado ? 'Volver al inicio' : 'Volver al progreso', () => ir(r.aprobado ? '#/inicio' : '#/progreso')),
    r.escucha_id && h('details', { class: 'pr-detalle', id: 'detalle-escucha' }, h('summary', {}, 'Ver la escucha'), oir.porques(r.eresp.map((y) => ({ p: oir.preguntaDe(AUDIOS_EXAMEN.find((a) => a.id === r.escucha_id), y.i), texto: y.texto, bien: y.bien })))),
    h('details', { class: 'pr-detalle' }, h('summary', {}, 'Ver mis respuestas escritas'), repasoPreguntas(r.resp.map((y) => ({ p: preguntaDe(y.q), texto: y.texto, bien: y.bien }))))
  );
}
