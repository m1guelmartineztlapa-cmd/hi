// Fase 7B: el examen de tu nivel (#/examen), unos 15 minutos: 14 preguntas escritas, una lectura, un audio (8C) y 3 respuestas habladas.
// No corrige nada en medio. Oír y hablar están en oral.js: si no puedes, lo que falte te espera 7 días. Se guarda en cada respuesta.
// Las reglas y las notas están en pruebas.js y nivel.js.
import { h } from '../util.js';
import { guardar } from '../store.js';
import { leccion } from '../lecciones-datos.js';
import { Mayus, nombreDe, foco } from '../alumno.js';
import { pruebas, estadoExamen, siguienteNivel } from '../nivel.js';
import { empezarExamen, cerrarExamen, preguntaDe, lecturaPorId, N_ESCRITO, APRUEBA, MINIMO_PARTE, pesosDe } from '../pruebas.js';
import { loQuePide } from '../hablado.js';
import { preguntar, repasoPreguntas } from '../preguntas.js';
import { marco, boton, pie } from './marco.js';
import { x, abrir, pintar, anotar, escuchar, hablado, detalleEscucha, loDicho } from './oral.js';
import { cuentas, loQueMasFalta } from '../tunivel.js';
import { grupo, fila, fechaLarga as dia } from '../componentes.js';
import { crearAvatar } from '../avatar.js';
import { tutora } from '../tutoras.js';
import { tarjetaAyuda } from '../ayuda.js';
import { ir } from '../app.js';
export { salirDelOral } from './oral.js';

const PARTES = [['escrito', 'Escrito', '14 preguntas'], ['lectura', 'Lectura', 'Un texto y 3 preguntas'], ['escucha', 'Escucha', 'Un audio, 2 veces como máximo, y 4 preguntas'], ['hablado', 'Hablado', '']];

export function examen() {
  const e = estadoExamen();
  const caja = h('div', { class: 'pr-caja' });
  abrir(caja, {
    nombre: 'el examen',
    seguir,
    dejar: (c) => {
      c.pendiente = true;
      guardar();
      anotar(`examen:${c.nivel}`);
      portada(estadoExamen());
    },
    masTarde: () => ir('#/progreso'),
    corregido: (c, r) => (anotar(`examen:${c.nivel}`), resultado(cerrarExamen(r))),
  });
  portada(e);
  return marco(`Examen de ${e.nivel}`, caja, { salir: '#/progreso', clase: 'examen' });
}

/** hi no da títulos: dice cómo te va en sus pruebas. */
const DE_LA_APP = 'Según las pruebas de la app, estás en B2. Para confirmarlo hace falta un examen externo, como los de Cambridge, IELTS o TOEFL.';

function portada(e) {
  const c = pruebas().curso;
  const pesos = pesosDe(c);
  const { de, a } = loQuePide(c || { nivel: e.nivel, porNivel: true });
  const dura = 14 + Math.round((3 * (a - 30)) / 60); // en B1 y B2 se habla más
  const titulo = (t, lema) => [h('h1', { class: 'titulo-grande' }, t), h('p', { class: 'pr-lema' }, lema)];
  x.caja.dataset.estado = e.estado;
  if (e.estado === 'aprobado') return pintar('portada', ...titulo('B2 comprobado', DE_LA_APP), pie(boton('examen-volver', 'Volver al progreso', () => ir('#/progreso'))));
  if (e.estado === 'cerrado')
    return pintar('portada', ...titulo('Todavía cerrado', `${loQueMasFalta(e)} Así el examen confirma lo que sabes, no lo adivina.`), cuentas(e, 'falta'), pie(boton('examen-practicar', `Practicar: ${foco().nombre}`, () => ir(`#/silencio/${foco().id}`)), boton('examen-volver', 'Volver al progreso', () => ir('#/progreso'), 'secundario')));
  if (e.estado === 'espera')
    return pintar('portada', ...titulo('Se abre pronto', `Podrás repetirlo desde el ${dia(e.desde)}, con otras preguntas. Mientras tanto, esto es lo que más te ayuda:`), ...paraMejorar(e.ultimo), pie(boton('examen-volver', 'Volver al progreso', () => ir('#/progreso'), 'secundario')));
  if (e.estado === 'hablado')
    return pintar('portada', ...titulo(`Te falta ${e.falta}`, `Lo demás ya está guardado. Tienes hasta el ${dia(e.vence)}: ${e.falta === 'hablar' ? 'son 3 respuestas cortas' : 'es un audio con 4 preguntas y 3 respuestas cortas'}.`), pie(boton('seguir-examen', 'Terminar el examen', seguir), boton('examen-volver', 'Ahora no', () => ir('#/progreso'), 'texto')));
  return pintar('portada',
    ...titulo(`Examen de ${e.nivel}`, e.estado === 'amedias' ? 'Sigue donde lo dejaste. Lo que llevas está guardado.' : siguienteNivel(e.nivel) ? `Unos ${dura} minutos. Si apruebas, ${e.nivel} queda comprobado y pasas a ${siguienteNivel(e.nivel)}.` : `Unos ${dura} minutos. Es el último de la app.`),
    h('ul', { class: 'filas pr-partes' }, PARTES.filter(([k]) => pesos[k]).map(([k, n, d]) => h('li', {}, fila({ titulo: n, detalle: d || `3 respuestas de ${de} a ${a} segundos`, valor: `${Math.round(pesos[k] * 100)} %` })))),
    h('ul', { class: 'pr-reglas' }, h('li', {}, `Apruebas con ${APRUEBA} de 100 y ninguna parte por debajo de ${MINIMO_PARTE}.`), h('li', {}, 'Verás los aciertos al final, no en medio.'), h('li', {}, pesos.escucha ? 'Si ahora no puedes escuchar o hablar, eso te espera 7 días.' : 'Si ahora no puedes hablar, esa parte te espera 7 días.')),
    pie(boton('empezar-examen', c ? 'Seguir el examen' : 'Empezar', () => (empezarExamen() ? seguir() : portada(estadoExamen()))), boton('examen-volver', 'Ahora no', () => ir('#/progreso'), 'texto')));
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
      h('p', { class: 'suave' }, r.aprobado ? (r.sigue ? `Ahora vas por ${r.sigue}. ${tutora().NOMBRE} te hablará un poco más avanzado.` : DE_LA_APP) : falla),
      h('ul', { class: 'pr-notas' }, PARTES.filter(([k]) => r[k] !== undefined).map(parte))),
    ...(r.aprobado ? [] : paraMejorar(r)),
    !r.aprobado && h('p', { class: 'suave pr-vuelve', id: 'vuelve-examen' }, `Desde hoy la app trabaja esto contigo. El examen se abre otra vez el ${dia(estadoExamen().desde)}, con otras preguntas.`),
    grupo('Lo que dijiste', loDicho(r.hablado_detalle), { id: 'dicho-examen' }),
    boton('examen-volver', r.aprobado ? 'Volver al inicio' : 'Volver al progreso', () => ir(r.aprobado ? '#/inicio' : '#/progreso')),
    r.escucha_id && detalleEscucha({ escucha: r.escucha_id, eresp: r.eresp }),
    h('details', { class: 'pr-detalle' }, h('summary', {}, 'Ver mis respuestas escritas'), repasoPreguntas(r.resp.map((y) => ({ p: preguntaDe(y.q), texto: y.texto, bien: y.bien }))))
  );
}
