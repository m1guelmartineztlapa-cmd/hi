// Fase 7B: la prueba de ubicación (#/ubicacion). Escrita, unos 10 minutos y sin internet: dice qué nivel tienes comprobado y qué
// huecos encontró. Se guarda en cada respuesta: si cierras la app, sigues donde ibas. Las reglas están en pruebas.js.
import { h } from '../util.js';
import { guardar, guardarSesion } from '../store.js';
import { segundosContados } from '../practica.js';
import { leccion } from '../lecciones-datos.js';
import { Mayus, nombreDe } from '../alumno.js';
import { pruebas, trabajar, posponerUbicacion } from '../nivel.js';
import { nuevaUbicacion, siguienteUbicacion, contestarUbicacion, cerrarUbicacion, preguntaDe } from '../pruebas.js';
import { preguntar, repasoPreguntas } from '../preguntas.js';
import { grupo, fila } from '../componentes.js';
import { icono } from '../iconos.js';
import { ir } from '../app.js';

export const marco = (titulo, caja, { salir, clase = '' }) =>
  h('section', { class: `pantalla prueba ${clase}` }, h('header', { class: 'barra-reto' }, h('button', { class: 'btn-redondo', id: 'salir-prueba', 'aria-label': 'Salir (se guarda lo que llevas)', onclick: () => ir(salir) }, icono('cerrar')), h('strong', {}, titulo)), caja);

export function ubicacion() {
  const p = pruebas();
  const caja = h('div', { class: 'pr-caja' });
  let t0 = segundosContados();
  const inicio = new Date().toISOString();
  const anotar = () => {
    const segundos = segundosContados() - t0;
    t0 = segundosContados();
    if (segundos >= 5) guardarSesion({ inicio, tipo: 'examen', escenario: 'ubicacion', segundos, minutos: Math.round(segundos / 60), turnos: 0, categorias: {}, resumen: { temas: [] } });
  };
  const preguntas = () => {
    const u = p.aMedias;
    t0 = segundosContados();
    preguntar(
      caja,
      () => {
        const q = siguienteUbicacion(u);
        if (q) return { p: preguntaDe(q), n: u.resp.length + 1 };
        const r = cerrarUbicacion(u);
        anotar();
        resultado(caja, r, u);
        return null;
      },
      (pr, texto, bien) => {
        contestarUbicacion(u, { q: pr.id, bien, texto }, p.vistas);
        guardar();
      }
    );
  };
  const van = p.aMedias ? p.aMedias.resp.length : 0;
  caja.dataset.tipo = 'portada';
  caja.replaceChildren(
    h('h1', { class: 'titulo-grande' }, '¿Qué nivel tienes?'),
    h('p', { class: 'pr-lema' }, 'Hasta ahora tu nivel era una suposición. Esta prueba lo comprueba y encuentra tus huecos.'),
    h('ul', { class: 'pr-reglas' }, h('li', {}, 'Unos 10 minutos: entre 12 y 30 preguntas escritas, según contestes.'), h('li', {}, 'Las preguntas suben o bajan de nivel según contestas. Verás los aciertos al final.'), h('li', {}, 'Si no sabes una, toca «No lo sé». Adivinar te pondría en un nivel que no es el tuyo.'), h('li', {}, 'Tu nivel no baja por el resultado.')),
    h('div', { class: 'pr-pie' },
      h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'empezar-ubicacion', onclick: () => { if (!p.aMedias) (p.aMedias = nuevaUbicacion({ vistas: p.vistas })), guardar(); preguntas(); } }, van ? `Seguir (llevas ${van})` : 'Empezar'),
      h('button', { type: 'button', class: 'btn btn-texto btn-ancho', id: 'luego-ubicacion', onclick: () => (posponerUbicacion(), ir('#/inicio')) }, 'Ahora no'))
  );
  return marco('Prueba de ubicación', caja, { salir: '#/inicio', clase: 'ubicacion' });
}

function resultado(caja, r, u) {
  const bien = u.resp.filter((x) => x.bien).length;
  const practicar = r.menor && h('div', { class: 'tarjeta', id: 'ubicacion-menor' }, h('h3', {}, `Tenías puesto ${r.antes}`), h('p', { class: 'suave' }, `Tu nivel no baja solo: sigues en ${r.antes}. Pero la prueba dice que te rendirá más practicar desde ${r.toca}.`), h('button', { type: 'button', class: 'btn btn-secundario btn-ancho', id: 'practicar-desde', onclick: (e) => { trabajar(r.toca, 'elegido'); e.currentTarget.replaceWith(h('p', { class: 'pr-hecho', id: 'desde-hecho' }, `Hecho: practicas desde ${r.toca}.`)); } }, `Practicar desde ${r.toca}`));
  caja.dataset.tipo = 'final';
  caja.replaceChildren(
    h('div', { class: 'tarjeta pr-final', id: 'final-ubicacion', dataset: { nivel: r.nivel || '', toca: r.toca } },
      h('p', { class: 'pr-nota' }, h('strong', {}, r.nivel || 'A1')),
      h('h2', {}, r.nivel ? `${r.nivel} comprobado` : 'Empiezas por A1'),
      h('p', { class: 'suave' }, `${r.nivel === 'B2' ? 'Superaste el nivel más alto de la app. Te queda su examen, que también es hablado.' : r.nivel ? (r.menor ? `El siguiente paso es ${r.toca}.` : `Ahora vas por ${r.toca}.`) : 'Aún no superas las preguntas de A1. Es el punto de partida, no una nota.'} Acertaste ${bien} de ${u.resp.length}.`)),
    practicar || '',
    r.huecos.length ? grupo('Huecos que encontró', r.huecos.slice(0, 6).map((id) => fila({ ico: 'repaso', tono: 'rojo', titulo: Mayus(nombreDe(id)), detalle: leccion(id).titulo, valor: leccion(id).nivel, alTocar: () => ir(`#/silencio/${id}`), datos: { id } })), { id: 'huecos-ubicacion' }) : '',
    h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'ubicacion-volver', onclick: () => ir('#/inicio') }, 'Volver al inicio'),
    h('details', { class: 'pr-detalle' }, h('summary', {}, 'Ver mis respuestas'), repasoPreguntas(u.resp.map((x) => ({ p: preguntaDe(x.q), texto: x.texto, bien: x.bien }))))
  );
  window.scrollTo(0, 0);
}
