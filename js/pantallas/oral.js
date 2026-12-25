// Fase 9B: la parte de oír y hablar, igual en el examen y en la ubicación. Un audio (dos veces como mucho) con 4 preguntas y dos o tres
// respuestas habladas, que corrige UNA petición a Gemini. Se guarda en cada respuesta. Si no puedes, lo que falte te espera 7 días.
// La prueba (c) es { nivel, inicio, escucha, eresp, oidas, habladas, dicho, porNivel }. Cada pantalla dice qué hacer al seguir, al dejarlo
// para luego y al tenerlo corregido (reglas, en abrir()).
import { h, aviso } from '../util.js';
import { guardar, guardarSesion } from '../store.js';
import { segundosContados } from '../practica.js';
import { masDias, DIAS_HABLADO } from '../nivel.js';
import { habladaPorId, OIDAS } from '../pruebas.js';
import { loQuePide } from '../hablado.js';
import { preguntar } from '../preguntas.js';
import { boton, pie } from './marco.js';
import * as oir from './escucha.js';
import * as cerebro from '../escucha.js';
import { AUDIOS_EXAMEN } from '../audios.js';
import * as voz from '../voz.js';
import { fechaLarga } from '../componentes.js';
import * as gemini from '../gemini.js';
import * as micro from '../microfono.js';
import * as diag from '../diag.js';
import { peligro } from '../serio.js';
import { ponerAyuda } from '../ayuda.js';
import { icono } from '../iconos.js';

/** Lo que está en pantalla: { viva, caja, audios, t0, inicio, reloj, ctrl, veces, reglas }. */
export let x = null;

/**
 * Empieza una prueba en `caja`. reglas: { seguir(c), dejar(c): para luego, corregido(c, respuestas), masTarde(): salir sin corregir,
 * nombre: 'el examen' }.
 */
export function abrir(caja, reglas) {
  salirDelOral();
  x = { viva: true, caja, audios: [], t0: segundosContados(), inicio: new Date().toISOString(), reglas };
}

export function salirDelOral() {
  if (!x) return;
  x.viva = false;
  clearInterval(x.reloj);
  micro.cancelar();
  if (x.ctrl) x.ctrl.abort();
  voz.callar();
  x = null;
}

export const pintar = (tipo, ...hijos) => {
  x.caja.dataset.tipo = tipo;
  delete x.caja.dataset.pregunta;
  x.caja.replaceChildren(...hijos.filter(Boolean));
  window.scrollTo(0, 0);
};

/** Lo practicado cuenta para tu día. */
export function anotar(escenario) {
  const segundos = segundosContados() - x.t0;
  x.t0 = segundosContados();
  if (segundos >= 5) guardarSesion({ inicio: x.inicio, tipo: 'examen', escenario, segundos, minutos: Math.round(segundos / 60), turnos: 0, categorias: {}, resumen: { temas: [] } });
}

const vence = (c) => fechaLarga(masDias(c.inicio, DIAS_HABLADO));
function dejarParaLuego(c) {
  micro.cancelar();
  clearInterval(x.reloj);
  x.reglas.dejar(c);
}

// ---------- Escucha ----------
export const audioDe = (c) => AUDIOS_EXAMEN.find((a) => a.id === c.escucha);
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
export function escuchar(c) {
  if (c.eresp.length || c.oidas >= OIDAS) return contestar(c);
  const sigue = boton('contestar-escucha', 'Contestar', () => contestar(c));
  sigue.disabled = !c.oidas;
  cerebro.preparar(audioDe(c), cerebro.INICIAL[c.nivel]);
  pintar('escucha', h('p', { class: 'pr-cuenta', id: 'pr-cuenta' }, 'Escucha · un audio y 4 preguntas'), h('p', { class: 'pr-lema', id: 'esc-contexto' }, audioDe(c).contexto), altavoz(c, { alAcabar: () => (sigue.disabled = false) }),
    pie(sigue, boton('no-puedo-escuchar', 'Ahora no puedo escuchar', () => dejarParaLuego(c), 'texto')));
}
function contestar(c) {
  voz.callar();
  preguntar(
    x.caja,
    () => {
      const i = c.eresp.length;
      return i < 4 ? { p: oir.preguntaDe(audioDe(c), i, () => altavoz(c)), n: i + 1, rotulo: `Escucha · ${i + 1} de 4` } : (x.reglas.seguir(c), null);
    },
    (p, texto, bien) => (voz.callar(), c.eresp.push({ i: c.eresp.length, texto, bien }), guardar())
  );
}
function sinAudio(c, motivo) {
  pintar('sin-audio', h('h1', { class: 'titulo-grande' }, 'Ahora no suena'), h('p', { class: 'pr-lema', id: 'sin-audio' }, `${motivo} No cuenta como fallo: esta parte te espera hasta el ${vence(c)}.`), pie(boton('reintentar-audio', 'Volver a intentar', () => (cerebro.probarOtraVez(), x.reglas.seguir(c))), boton('dejar-audio', 'Más tarde', () => dejarParaLuego(c), 'texto')));
}
/** Las 4 preguntas del audio, para el final. */
export const detalleEscucha = (c) => h('details', { class: 'pr-detalle', id: 'detalle-escucha' }, h('summary', {}, 'Ver la escucha'), oir.porques(c.eresp.map((y) => ({ p: oir.preguntaDe(audioDe(c), y.i), texto: y.texto, bien: y.bien }))));

// ---------- Hablado ----------
const lista = (c, i) => !!((c.dicho[i] && c.dicho[i].texto) || x.audios[i]);
const siguiente = (c, tras = -1) => { const van = c.habladas.map((_, k) => k).filter((k) => !lista(c, k)); return van.find((k) => k > tras) ?? van[0]; };
export function hablado(c, i = siguiente(c)) {
  if (i === undefined) return corregir(c);
  const q = habladaPorId(c.habladas[i]);
  const { de, a } = loQuePide(c);
  const oido = h('p', { class: 'pr-oido suave', id: 'pr-oido' }, `Habla de ${de} a ${a} segundos, en inglés. Se corta solo a los ${a}.`);
  const cuenta = h('div', { class: 'cuenta-reto pr-reloj', hidden: true }, h('span', {}, String(a)));
  const hablar = h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'hablar-examen' }, icono('mic'), ' Empezar a hablar');
  const abajo = pie(hablar, boton('no-puedo-hablar', 'Ahora no puedo hablar', () => dejarParaLuego(c), 'texto'));
  hablar.addEventListener('click', () => grabar(c, i, { oido, cuenta, hablar, abajo }));
  pintar('hablado', h('p', { class: 'pr-cuenta', id: 'pr-cuenta' }, `Hablado · ${i + 1} de ${c.habladas.length}`), h('div', { class: 'tarjeta sil-tarjeta' }, h('p', { class: 'sil-pide' }, q.es), h('p', { class: 'suave' }, `Ideas: ${q.ideas.charAt(0).toLowerCase()}${q.ideas.slice(1)}`)), loQuePide(c).unir && h('p', { class: 'suave', id: 'pr-unir' }, 'Une tus ideas y di por qué: también cuenta.'), cuenta, oido, abajo);
}

function grabar(c, i, ui) {
  const yo = x;
  const { de, a, palabras } = loQuePide(c);
  if (micro.estado() === 'abriendo') return;
  if (micro.estado() !== 'libre') return void micro.cerrar();
  ui.hablar.textContent = 'Abriendo el micrófono…';
  micro.tocar({
    sinCorte: true,
    segundos: a + 1,
    onNivel: (n) => ui.cuenta.style.setProperty('--nivel', n.toFixed(2)),
    onParcial: (t) => t && (ui.oido.textContent = `«${t.slice(-70)}»`),
    alAbrir: () => {
      ui.cuenta.hidden = false;
      ui.hablar.textContent = 'Terminar';
      ui.oido.textContent = 'Ya puedes hablar';
      const desde = performance.now();
      yo.reloj = setInterval(() => {
        const quedan = Math.max(0, a - Math.floor((performance.now() - desde) / 1000));
        ui.cuenta.firstChild.textContent = String(quedan);
        ui.cuenta.style.setProperty('--frac', (quedan / a).toFixed(3));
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
      // Corta: menos palabras de las que pide el nivel. Si el teléfono no dio texto, o en un examen de antes de la 9B, se mira el tiempo.
      const corta = c.porNivel && fin.texto ? fin.texto.split(/\s+/).length < palabras : fin.res.segundos < (de * 2) / 3;
      ui.abajo.replaceChildren(
        corta && !grave ? h('p', { class: 'pr-corta suave', id: 'pr-corta' }, `Fue muy corta. Con ${de} segundos o más puedes demostrar más.`) : '',
        boton('siguiente-hablado', i === c.habladas.length - 1 ? `Terminar ${x.reglas.nombre}` : 'Siguiente', () => hablado(c, siguiente(c, i))),
        veces[i] < 2 && !grave ? boton('repetir-hablado', 'Decirla otra vez', () => ((c.dicho[i] = null), (yo.audios[i] = null), hablado(c, i)), 'texto') : ''
      );
      if (grave) ponerAyuda(yo.caja, ui.oido);
    },
  });
}

async function corregir(c) {
  const yo = x;
  pintar('corrigiendo', h('h1', { class: 'titulo-grande' }, 'Corrigiendo'), h('p', { class: 'pr-lema', id: 'corrigiendo' }, `Reviso tus ${c.habladas.length === 2 ? 'dos' : 'tres'} respuestas. Tarda unos segundos.`));
  yo.ctrl = new AbortController();
  let r;
  try {
    r = await gemini.revisarHablado({ nivel: c.nivel, porNivel: c.porNivel, respuestas: c.habladas.map((id, i) => ({ es: habladaPorId(id).es, temas: habladaPorId(id).temas, texto: (c.dicho[i] || {}).texto || '', audio: yo.audios[i] })) }, { senal: yo.ctrl.signal, onEspera: (t) => yo.viva && (document.getElementById('corrigiendo') || {}).isConnected && (document.getElementById('corrigiendo').textContent = t) });
  } catch (e) {
    if (!yo.viva || (e && e.tipo === 'cancelado')) return;
    diag.registrar('examen: no se pudo corregir lo hablado', { error: e });
    const conTexto = c.dicho.every((d) => d && d.texto);
    pintar('sin-corregir', h('h1', { class: 'titulo-grande' }, 'Falta corregirlo'), h('p', { class: 'pr-lema', id: 'sin-corregir' }, `${(e && e.message) || 'No hubo respuesta.'} ${conTexto ? `Lo que dijiste está guardado: puedes pedir la corrección hasta el ${vence(c)}.` : 'Si sales ahora, tendrás que repetir la parte hablada.'}`), pie(boton('reintentar-examen', 'Corregir ahora', () => corregir(c)), boton('examen-volver', 'Más tarde', () => yo.reglas.masTarde(c), 'texto')));
    if ((e && e.tipo === 'bloqueada') || c.dicho.some((d) => d && peligro(d.texto))) ponerAyuda(yo.caja);
    return;
  } finally {
    yo.ctrl = null;
  }
  if (yo.viva) yo.reglas.corregido(c, r);
}

/** Lo que dijiste y qué le vio el examinador. */
export const loDicho = (respuestas) => respuestas.map((y, i) => h('div', { class: 'pr-dicho', dataset: { nota: y.nota } }, h('span', {}, h('strong', {}, `Respuesta ${i + 1}`), h('b', {}, String(y.nota))), h('p', {}, y.comentario), y.mejor && h('p', { class: 'pr-mejor', lang: 'en' }, y.mejor)));
