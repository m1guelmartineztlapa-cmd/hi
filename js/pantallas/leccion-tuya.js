// Fase 9A: una lección hecha para ti (#/leccion/t-…), en 5 pasos sobre una sola situación: oyes el diálogo → lo entiendes → ves la regla →
// la dices y la completas → la vives con Zuri. Los pasos 3, 4 y 5 son los de leccion.js; aquí van los dos primeros, el final y
// «Esta está mal». El avance se guarda en cada paso. Solo la charla usa internet: 1 petición por turno, como siempre.
import { h, aviso, hoyLocal } from '../util.js';
import { guardar, actualizarSesion } from '../store.js';
import { leccion } from '../lecciones-datos.js';
import { empezar, enCurso, guardarAvance, rellenar } from '../lecciones.js';
import { ficha, nombreDe, Mayus } from '../alumno.js';
import { tuya, taller } from '../tuyas.js';
import { audioDe, ponerTuyos, retirar, terminarTuya, preparar } from '../taller.js';
import { anotar, tanda } from '../generador.js';
import { abrir, cuerpo, avanzarPaso, guardarTiempo, pasoExplicacion, pasoFrases, pasoHuecos, pasoCharla, leccionActual } from './leccion.js';
import { reproductor, estilos as deEscucha } from './escucha.js';
import * as oido from '../escucha.js';
import * as voz from '../voz.js';
import * as micro from '../microfono.js';
import { preguntar } from '../preguntas.js';
import { fechaLarga } from '../componentes.js';
import { icono } from '../iconos.js';
import { ir } from '../app.js';

/** Sus estilos no se cargan al abrir la app; la pantalla los espera. */
const propios = new Promise((ok) => {
  const l = h('link', { rel: 'stylesheet', href: new URL('../../css/taller.css', import.meta.url).href });
  l.onload = l.onerror = ok;
  document.head.append(l);
});
export const estilos = Promise.all([deEscucha, propios]);

let y = null; // { l: la lección guardada, fija, a: su audio, v: velocidad }

export function leccionTuya(id) {
  const l = tuya(id);
  if (!l) return void ir('#/lecciones');
  const fija = leccion(l.tema);
  y = { l, fija, a: audioDe(l), v: oido.velocidad() };
  ponerTuyos(l, (enCurso(id) || {}).hueco);
  const av = empezar(id);
  // Para los pasos de siempre es una lección más: la regla y el nombre salen de la fija; las frases, los huecos y la charla, de esta.
  const vista = {
    ...fija,
    charla: l.charla || fija.charla,
    get frases() { return l.frases; },
    get huecos() { return l.huecos.map((x) => ({ t: x.t, opciones: x.opciones, porques: { [x.opciones[1]]: x.porques[0], [x.opciones[2]]: x.porques[1] }, clave: x.clave })); },
  };
  oido.preparar(y.a, y.v);
  return abrir(vista, av, {
    tuya: l,
    pasos: [['Oye', oye], ['Entiende', entiende], ['La regla', pasoExplicacion], ['Dilo y complétalo', pasoFrases], ['Vívela', pasoCharla]],
    ejemplos: l.vistas.map((i) => ({ en: l.dialogo[i].en })),
    cabeza: `${fija.nivel} · ${l.banco ? 'Elegida' : 'Hecha'} para ti`,
    mala,
    alContestar: (x, bien) => x.clave && anotar(x.clave, bien), // uno hecho sobre tus fallos: acertado, no vuelve
    final,
  });
}

const boton = (id, texto, alTocar, tipo = 'principal') => h('button', { type: 'button', class: `btn btn-${tipo} btn-ancho`, id, onclick: alTocar }, texto);
const avance = () => leccionActual().av;
const aqui = (paso) => leccionActual() && leccionActual().tuya === y.l && avance().paso === paso;

// ---------- 1. Oye ----------
const cabeza = () => [h('p', { class: 'tuya-meta' }, 'Para ', h('strong', {}, y.l.metaEs)), h('h1', { class: 'titulo-grande', lang: 'en' }, y.l.titulo), h('p', { class: 'pr-lema', id: 'tuya-escena' }, y.l.escena)];
function oye() {
  const seguir = boton('tuya-contestar', 'Contestar 3 preguntas', avanzarPaso);
  seguir.disabled = !avance().oida;
  const suena = reproductor(y.a, y.v, { alAcabar: () => ((seguir.disabled = false), guardarAvance({ oida: true })), alFallar: leer });
  cuerpo(...cabeza(), suena, h('p', { class: 'suave esc-nota' }, 'Óyelo las veces que quieras. El texto sale después de las preguntas.'), seguir, boton('tuya-leer', 'Ahora no puedo oírlo', () => leer(''), 'texto'));
  oido.sePuedeOir(y.a, y.v).then((si) => !si && aqui(0) && leer('Sin internet, y este audio aún no está en tu teléfono. Esta vez, léelo.'));
}
/** Sin sonido, la lección sigue: se lee. */
function leer(motivo) {
  if (!aqui(0)) return;
  voz.callar();
  guardarAvance({ leida: true });
  cuerpo(...cabeza(), motivo && h('p', { class: 'suave', id: 'tuya-motivo' }, motivo), dialogo(), boton('tuya-contestar', 'Contestar 3 preguntas', avanzarPaso));
}

/** El diálogo escrito. Tocar una frase la dice despacio. */
function dialogo() {
  const frases = y.a.frases;
  const nota = h('p', { class: 'suave esc-nota', role: 'status' }, 'Toca una frase para oírla despacio.');
  const marcar = (i) => trozos.forEach((t, k) => (t.className = `esc-frase${k === i ? ' suena lenta' : ''}`));
  const decir = (i) => oido.sonar([frases[i]], { velocidad: oido.despacio(y.v), onFrase: () => marcar(i), onFin: () => marcar(-1), onSinVoz: () => (nota.textContent = oido.motivoSinVoz()) });
  const trozos = frases.map((f, i) => h('span', { role: 'button', tabindex: '0', class: 'esc-frase', onclick: () => (marcar(-1), decir(i)), onkeydown: (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), decir(i)) }, f.t));
  return h('div', { class: 'tarjeta esc-texto', id: 'tuya-texto', lang: 'en' }, y.l.dialogo.map((d, i) => h('p', { dataset: { voz: d.v === 'A' ? 0 : 1 } }, h('small', { class: 'tuya-quien' }, y.l.personas[d.v === 'A' ? 0 : 1][0]), trozos[i])), h('div', { lang: 'es' }, nota));
}

// ---------- 2. Entiende ----------
function entiende() {
  voz.callar();
  const { l, a, v } = y;
  const caja = h('div', { class: 'pr-caja' });
  const resp = () => avance().resp || [];
  const arriba = () => (avance().leida ? h('details', { class: 'tarjeta' }, h('summary', {}, 'Ver el diálogo'), dialogo()) : reproductor(a, v, { texto: 'Puedes oírlo otra vez.', alFallar: (m) => aviso(m) }));
  cuerpo(caja);
  preguntar(
    caja,
    () => {
      const i = resp().length;
      if (i >= l.preguntas.length) return resultado(), null;
      queueMicrotask(() => caja.append(mala('preguntas', i)));
      return { p: { id: `${l.id}:${l.preguntas[i].q}`, tipo: 'opcion', etiqueta: 'Según el diálogo', ...l.preguntas[i], arriba }, n: i + 1, total: l.preguntas.length };
    },
    (p, texto, bien) => (voz.callar(), guardarAvance({ resp: [...resp(), { texto, bien }] }))
  );
}
function resultado() {
  const { l } = y;
  const resp = avance().resp || [];
  const bien = resp.filter((r) => r.bien).length;
  queueMicrotask(() => {
    if (!aqui(1)) return;
    cuerpo(
      h('h1', { class: 'titulo-grande', id: 'tuya-nota' }, `${bien} de ${l.preguntas.length}`),
      h('ul', { class: 'pr-repaso' }, l.preguntas.map((q, i) =>
        h('li', { class: resp[i].bien ? 'pr-bien' : 'pr-mal', dataset: { bien: String(resp[i].bien) } }, h('span', { class: 'pr-marca' }, resp[i].bien ? 'Bien' : 'Fallada'), h('span', { class: 'esc-pregunta', lang: 'en' }, q.q), !resp[i].bien && h('span', { class: 'pr-puse', lang: resp[i].texto ? 'en' : 'es' }, resp[i].texto || 'No lo sabías'), h('strong', { lang: 'en' }, q.opciones[0]), h('p', { class: 'esc-porque' }, 'Lo dicen aquí: ', h('span', { lang: 'en' }, `«${l.dialogo[q.linea].en}»`)), mala('preguntas', i)))),
      dialogo(),
      boton('tuya-seguir', 'Ver la regla', avanzarPaso)
    );
    window.scrollTo(0, 0);
  });
}

// ---------- «Esta está mal» ----------
function mala(tipo, i) {
  const { l } = y;
  const f = ficha();
  const antes = JSON.stringify([f.temas[l.tema] || null, f.foco, f.avances]); // como estaba antes de contestar
  return h('button', { type: 'button', class: 'btn-mini esta-mal', dataset: { tipo, i: String(i) }, onclick: () => {
    const av = avance();
    micro.cancelar();
    voz.callar();
    const x = l[tipo][i];
    retirar(l, tipo, i);
    // Lo que contestaste ahí tampoco cuenta.
    if (tipo === 'preguntas') guardarAvance({ resp: (av.resp || []).filter((_, k) => k !== i) });
    else {
      const [tema, foco, avances] = JSON.parse(antes);
      if (tema) f.temas[l.tema] = tema;
      else delete f.temas[l.tema];
      Object.assign(f, { foco, avances });
      if (tipo === 'huecos') guardarAvance({ huecosFallados: av.huecosFallados.filter((e) => e.mejor !== rellenar(x.t, x.opciones[0])) });
      guardar();
    }
    aviso('Quitada. No volverá a salir.');
    ({ preguntas: entiende, frases: pasoFrases, huecos: pasoHuecos })[tipo]();
  } }, 'Esta está mal');
}

// ---------- Final ----------
function final() {
  const { l } = y;
  const yo = leccionActual();
  const av = yo.av;
  const turnos = av.turnos.filter((t) => t.quien === 'yo');
  const oidas = (av.resp || []).filter((r) => r.bien).length;
  const total = l.preguntas.length + (av.dichas || 0) + l.huecos.length;
  const pct = total ? (oidas + Math.min(av.frasesBien, av.dichas || 0) + av.huecosBien) / total : 1;
  guardarTiempo(true);
  if (yo.sesion) actualizarSesion(yo.sesion, { turnos: turnos.length, leccion: { id: l.tema, paso: 5, completa: true } });
  yo.terminada = true;
  const vuelve = terminarTuya(l, pct, { frasesBien: av.frasesBien, frasesTotal: l.frases.length, huecosBien: av.huecosBien, huecosTotal: l.huecos.length, turnos: turnos.length });
  document.querySelectorAll('.seg-paso').forEach((s) => (s.className = 'seg-paso hecho'));
  document.getElementById('titulo-paso').textContent = '¡Lección completada!';
  const errores = [...av.huecosFallados, ...turnos.filter((t) => t.correccion).map((t) => ({ dijiste: t.correccion.dijiste, mejor: t.correccion.modelo }))];
  cuerpo(
    h('div', { class: 'tarjeta final-leccion', id: 'final-leccion', dataset: { pct: Math.round(pct * 100) } },
      h('div', { class: 'final-emoji', 'aria-hidden': 'true' }, icono('medalla')),
      h('h2', { lang: 'en' }, l.titulo),
      h('ul', { class: 'lista-simple numeros-leccion' },
        h('li', {}, `Entendiste: ${oidas} de ${l.preguntas.length}`),
        h('li', {}, `Frases dichas bien: ${av.frasesBien} de ${l.frases.length}`),
        h('li', {}, `Huecos a la primera: ${av.huecosBien} de ${l.huecos.length}`),
        h('li', {}, `Respuestas con la tutora: ${turnos.length}`)),
      errores.length ? h('div', {}, h('h3', {}, 'Para repasar (ya están en tu repaso)'), h('ul', { class: 'lista-simple' }, errores.slice(0, 6).map((e) => h('li', {}, h('div', { class: 'tachado', lang: 'en' }, e.dijiste), h('div', { class: 'bien', lang: 'en' }, e.mejor))))) : h('p', { class: 'bien' }, '¡Sin errores en esta lección!')),
    h('p', { class: 'suave centrado', id: 'tuya-vuelve' }, vuelve ? `${Mayus(nombreDe(l.tema))}: vuelve ${vuelve.manana ? 'mañana' : `el ${fechaLarga(vuelve.fecha)}`}, en otra situación.` : 'Esta estructura ya pasó sus tres repasos.'),
    boton('volver-inicio', 'Volver al inicio', () => ir('#/inicio')),
    boton('volver-ruta', 'Ver mis lecciones', () => ir('#/lecciones'), 'secundario')
  );
  window.scrollTo(0, 0);
  const aqui = location.hash;
  preparar({ aqui }).then(() => tanda({ aqui })); // la siguiente se va armando y, si falta, se piden los ejercicios sobre tus fallos
}

window.__hiTuya = () => y && { id: y.l.id, resp: (avance() || {}).resp, malas: taller().malas };
