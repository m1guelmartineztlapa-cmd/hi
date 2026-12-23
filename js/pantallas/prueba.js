// «Ya me lo sé» (fase 7B): 5 preguntas de la propia lección, 3 huecos y 2 frases del español al inglés. Con 5 de 5 la lección
// queda hecha. Con menos, te lleva a hacerla. No usa las preguntas del examen ni internet.
import { h } from '../util.js';
import { db, guardar, guardarSesion } from '../store.js';
import { segundosContados } from '../practica.js';
import { leccion } from '../lecciones-datos.js';
import { terminar } from '../lecciones.js';
import { preguntasDe } from '../ejercicios.js';
import { apuntar } from '../alumno.js';
import { preguntar, repasoPreguntas } from '../preguntas.js';
import { icono } from '../iconos.js';
import { ir } from '../app.js';

const TOTAL = 5;

export function prueba(id) {
  const l = leccion(id);
  if (!l) return void ir('#/lecciones');
  const d = db();
  const intentos = (d.lecciones.intentos = d.lecciones.intentos || {});
  const lista = preguntasDe(l, intentos[id] || 0);
  const respuestas = [];
  const inicio = new Date().toISOString();
  const t0 = segundosContados();
  const caja = h('div', { class: 'pr-caja' });
  const vista = h('section', { class: 'pantalla prueba', dataset: { id } }, h('header', { class: 'barra-reto' }, h('button', { class: 'btn-redondo', id: 'salir-prueba', 'aria-label': 'Salir de la prueba (no se guarda)', onclick: () => ir('#/lecciones') }, icono('cerrar')), h('strong', {}, 'Ya me lo sé')), caja);
  const fin = () => {
    for (const r of respuestas) apuntar(id, 'escrito', r.bien);
    const bien = respuestas.filter((r) => r.bien).length;
    const pasa = bien === TOTAL;
    intentos[id] = (intentos[id] || 0) + 1;
    guardar();
    const segundos = segundosContados() - t0;
    if (segundos >= 5) guardarSesion({ inicio, tipo: 'leccion', escenario: `leccion:${id}`, segundos, minutos: Math.round(segundos / 60), turnos: 0, categorias: {}, resumen: { temas: [] }, leccion: { id, completa: pasa, prueba: true } });
    if (pasa) terminar(id, { yaLoSabia: true, huecosBien: 3, huecosTotal: 3 });
    caja.dataset.tipo = 'final';
    caja.replaceChildren(
      h('div', { class: 'tarjeta pr-final', id: 'final-prueba', dataset: { pasa: String(pasa) } }, h('p', { class: 'pr-nota' }, h('strong', {}, `${bien} de ${TOTAL}`)), h('h2', {}, pasa ? 'Lección hecha' : 'Mejor haz la lección'), h('p', { class: 'suave' }, pasa ? `«${l.titulo}» queda como hecha. Volverá a salir de vez en cuando para que no se olvide.` : 'Para saltarla hacen falta las 5. Son unos 5 minutos.')),
      repasoPreguntas(respuestas),
      pasa ? h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'prueba-volver', onclick: () => ir('#/lecciones') }, 'Volver a las lecciones') : h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'prueba-leccion', onclick: () => ir(`#/leccion/${id}`) }, 'Hacer la lección'),
      !pasa && h('button', { type: 'button', class: 'btn btn-secundario btn-ancho', onclick: () => ir('#/lecciones') }, 'Volver a las lecciones') || ''
    );
    window.scrollTo(0, 0);
  };
  preguntar(caja, () => (respuestas.length < TOTAL ? { p: lista[respuestas.length], n: respuestas.length + 1, total: TOTAL } : (fin(), null)), (p, texto, bien) => respuestas.push({ p, texto, bien }));
  return vista;
}
