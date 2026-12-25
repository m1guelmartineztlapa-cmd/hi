// Fase 7B: la prueba de ubicación (#/ubicacion), unos 15 minutos. Primero lo escrito, que busca tu nivel y tus huecos sin internet. Fase 9B:
// después, para confirmar ese nivel, un audio y dos respuestas habladas (oral.js). Si ahora no puedes, sale «por confirmar» y tienes 7 días.
// Se guarda en cada respuesta: si cierras la app, sigues donde ibas. Las reglas están en pruebas.js.
import { h } from '../util.js';
import { guardar, modoDemo } from '../store.js';
import { leccion } from '../lecciones-datos.js';
import { Mayus, nombreDe } from '../alumno.js';
import { pruebas, trabajar, posponerUbicacion, porConfirmar, caducar, otraDePalabras } from '../nivel.js';
import { nuevaUbicacion, siguienteUbicacion, contestarUbicacion, porEscrito, cerrarUbicacion, preguntaDe, MINIMO_PARTE, APRUEBA } from '../pruebas.js';
import { preguntar, repasoPreguntas } from '../preguntas.js';
import { grupo, fila, fechaLarga } from '../componentes.js';
import { tarjetaAyuda } from '../ayuda.js';
import { marco, boton, pie } from './marco.js';
import { x, abrir, pintar, anotar, escuchar, hablado, detalleEscucha, loDicho } from './oral.js';
import { ir } from '../app.js';
export { salirDelOral } from './oral.js';

export function ubicacion() {
  caducar();
  const p = pruebas();
  const caja = h('div', { class: 'pr-caja' });
  abrir(caja, {
    nombre: 'la prueba',
    seguir: confirmar,
    dejar: () => luego(''),
    masTarde: () => luego(''),
    corregido: (c, r) => {
      const u = p.aMedias;
      const res = cerrarUbicacion(u, r);
      anotar('ubicacion');
      resultado(res, u, r);
    },
  });
  if (porConfirmar()) falta();
  else {
    const van = p.aMedias ? p.aMedias.resp.length : 0;
    pintar('portada',
      h('h1', { class: 'titulo-grande' }, '¿Qué nivel tienes?'),
      h('p', { class: 'pr-lema' }, p.caducada && !van ? 'La anterior caducó sin terminar. Esta trae otras preguntas y empieza de cero.' : 'Hasta ahora tu nivel era una suposición. Esta prueba lo comprueba y encuentra tus huecos.'),
      h('ul', { class: 'pr-reglas' }, h('li', {}, 'Primero, unos 10 minutos por escrito: entre 12 y 30 preguntas que suben o bajan de nivel según contestas.'), h('li', {}, 'Después, para confirmarlo, un audio y 2 respuestas habladas. Si ahora no puedes, eso te espera 7 días.'), h('li', {}, 'Si no sabes una, toca «No lo sé». Adivinar te pondría en un nivel que no es el tuyo.'), h('li', {}, 'Verás los aciertos al final, y tu nivel no baja por el resultado.')),
      pie(boton('empezar-ubicacion', van ? `Seguir (llevas ${van})` : 'Empezar', () => {
        if (!p.aMedias) (p.aMedias = nuevaUbicacion({ vistas: p.vistas })), guardar();
        preguntas();
      }), boton('luego-ubicacion', 'Ahora no', () => (posponerUbicacion(), ir('#/inicio')), 'texto')));
  }
  return marco('Prueba de ubicación', caja, { salir: '#/inicio', clase: 'ubicacion' });
}

// ---------- 1. Por escrito ----------
function preguntas() {
  const p = pruebas();
  const u = p.aMedias;
  preguntar(
    x.caja,
    () => {
      const q = siguienteUbicacion(u);
      if (q) return { p: preguntaDe(q), n: u.resp.length + 1 };
      const c = porEscrito(u);
      anotar('ubicacion');
      if (c) falta(true);
      else resultado(cerrarUbicacion(u), u);
      return null;
    },
    (pr, texto, bien) => {
      contestarUbicacion(u, { q: pr.id, bien, texto }, p.vistas);
      guardar();
    }
  );
}

// ---------- 2. Confirmarlo ----------
/** Por escrito ya está: qué falta y hasta cuándo. recien: acabas de terminar lo escrito. */
function falta(recien = false) {
  const { nivel, vence } = porConfirmar();
  const u = pruebas().aMedias;
  const oido = u.confirma.eresp.length === 4;
  const dicho = oido && u.confirma.habladas.every((_, i) => (u.confirma.dicho[i] || {}).texto);
  pintar('por-confirmar',
    h('h1', { class: 'titulo-grande', id: 'por-confirmar', dataset: { nivel } }, `${nivel} por confirmar`),
    h('p', { class: 'pr-lema' }, `${recien ? 'Eso dice lo que escribiste' : 'Lo escrito ya está guardado'}. Para confirmarlo falta ${dicho ? 'corregir lo que dijiste, que ya está guardado' : oido ? 'hablar: 2 respuestas cortas' : 'escuchar y hablar: un audio con 4 preguntas y 2 respuestas cortas'}. Tienes hasta el ${fechaLarga(vence)}.`),
    pie(boton('confirmar-ubicacion', dicho ? 'Corregir ahora' : oido ? 'Hablar ahora' : 'Seguir ahora (4 min)', () => confirmar(u.confirma)), boton('luego-confirmar', 'Ahora no', () => ir('#/inicio'), 'texto')));
}
/** Lleva a lo que falte. Sin clave o sin internet no hay quien corrija lo hablado: se dice antes de grabar nada. */
function confirmar(c = pruebas().aMedias.confirma) {
  if (c.eresp.length < 4) return escuchar(c);
  const conTexto = c.habladas.every((_, i) => (c.dicho[i] || {}).texto);
  if (!conTexto && modoDemo()) return luego('Para corregir lo que dices hace falta tu clave de Gemini. Ponla en Perfil y vuelve.');
  if (!conTexto && navigator.onLine === false) return luego('No hay internet, y hace falta para corregir lo que dices.');
  hablado(c);
}
/** No se puede ahora: el nivel sigue por confirmar. */
function luego(motivo) {
  anotar('ubicacion');
  const { nivel, vence } = porConfirmar();
  pintar('por-confirmar',
    h('h1', { class: 'titulo-grande', id: 'por-confirmar', dataset: { nivel } }, `${nivel} por confirmar`),
    h('p', { class: 'pr-lema', id: 'motivo-confirmar' }, `${motivo ? `${motivo} ` : ''}Lo que llevas está guardado. Tienes hasta el ${fechaLarga(vence)} para terminar; después habría que repetir la prueba.`),
    pie(boton('ubicacion-volver', 'Volver al inicio', () => ir('#/inicio')), boton('confirmar-ubicacion', 'Volver a intentar', () => confirmar(), 'texto')));
}

// ---------- 3. Resultado ----------
function resultado(r, u, hablo = []) {
  const bien = u.resp.filter((y) => y.bien).length;
  const parte = { escucha: 'la escucha', hablado: 'lo hablado' };
  const nota = (k, n) => h('li', { class: r.notas[k] < MINIMO_PARTE ? 'pr-floja' : r.notas[k] < APRUEBA ? 'pr-media' : '', dataset: { parte: k, nota: r.notas[k] } }, h('span', {}, h('strong', {}, n), h('small', {}, r.notas[k] < MINIMO_PARTE ? `No llega a ${MINIMO_PARTE}` : 'Bien')), h('b', {}, String(r.notas[k])));
  const sigue = r.nivel === 'B2' ? 'Superaste el nivel más alto de la app. Te queda su examen, que es más largo.' : r.nivel ? (r.menor ? `El siguiente paso es ${r.toca}.` : `Ahora vas por ${r.toca}.`) : r.escrito ? '' : 'Aún no superas las preguntas de A1. Es el punto de partida, no una nota.';
  const porque = r.flojas.length ? `Por escrito llegas a ${r.escrito}, pero falló ${r.flojas.map((k) => parte[k]).join(' y ')}: hace falta ${MINIMO_PARTE} en cada parte. ` : '';
  pintar('final',
    hablo.some((y) => y.peligro) && tarjetaAyuda(), // fase 8D: antes que la nota
    h('div', { class: 'tarjeta pr-final', id: 'final-ubicacion', dataset: { nivel: r.nivel || '', toca: r.toca, escrito: r.escrito || '' } },
      h('p', { class: 'pr-nota' }, h('strong', {}, r.nivel || 'A1')),
      h('h2', {}, r.nivel ? `${r.nivel} comprobado` : 'Empiezas por A1'),
      h('p', { class: 'suave' }, `${porque}${sigue} Por escrito acertaste ${bien} de ${u.resp.length}.`),
      r.notas && h('ul', { class: 'pr-notas' }, nota('escucha', 'Escucha'), nota('hablado', 'Hablado'))),
    r.menor && h('div', { class: 'tarjeta', id: 'ubicacion-menor' }, h('h3', {}, `Tenías puesto ${r.antes}`), h('p', { class: 'suave' }, `Tu nivel no baja solo: sigues en ${r.antes}. Pero la prueba dice que te rendirá más practicar desde ${r.toca}.`), h('button', { type: 'button', class: 'btn btn-secundario btn-ancho', id: 'practicar-desde', onclick: (e) => { trabajar(r.toca, 'elegido'); e.currentTarget.replaceWith(h('p', { class: 'pr-hecho', id: 'desde-hecho' }, `Hecho: practicas desde ${r.toca}.`)); } }, `Practicar desde ${r.toca}`)),
    r.huecos.length > 0 && grupo('Huecos que encontró', r.huecos.slice(0, 6).map((id) => fila({ ico: 'repaso', tono: 'rojo', titulo: Mayus(nombreDe(id)), detalle: leccion(id).titulo, valor: leccion(id).nivel, alTocar: () => ir(`#/silencio/${id}`), datos: { id } })), { id: 'huecos-ubicacion' }),
    hablo.length > 0 && grupo('Lo que dijiste', loDicho(hablo), { id: 'dicho-examen' }),
    !otraDePalabras() && h('div', { class: 'tarjeta', id: 'ubicacion-palabras' }, h('h3', {}, '¿Y tus palabras?'), h('p', { class: 'suave' }, 'El examen de cada nivel también pide reconocer palabras. Medirlas son 3 minutos, no cambia este resultado y puedes dejarlo para otro día.'), boton('medir-palabras', 'Medir mis palabras', () => ir('#/palabras/prueba'), 'secundario')),
    boton('ubicacion-volver', 'Volver al inicio', () => ir('#/inicio')),
    u.confirma && u.confirma.eresp.length === 4 && detalleEscucha(u.confirma),
    h('details', { class: 'pr-detalle' }, h('summary', {}, 'Ver mis respuestas escritas'), repasoPreguntas(u.resp.map((y) => ({ p: preguntaDe(y.q), texto: y.texto, bien: y.bien }))))
  );
}
