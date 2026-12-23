// Hablar: la charla libre a un toque, dos prácticas cortas y las 32 situaciones ordenadas por categorías.
// #/hablar es la portada; #/hablar/<categoría> es la lista de esa categoría.
import { h, hoyLocal } from '../util.js';
import { ESCENARIOS, LIBRE, CATEGORIAS, alAzar } from '../datos.js';
import { db } from '../store.js';
import { desbloquear } from '../voz.js';
import { ir } from '../app.js';
import { LISTA as TUTORAS, tutora, tutoraId, elegirTutora } from '../tutoras.js';
import { crearAvatar } from '../avatar.js';
import { cabezaSub, fila, grupo } from '../componentes.js';
import { charlaPropuesta } from '../rutina.js';
import { icono, macizo, ICONO_CATEGORIA } from '../iconos.js';

const enRuta = (c) => c.toLowerCase().replace(/\s+/g, '-');
const hechas = () => new Set((db().sesiones || []).map((s) => s.escenario));

const abrir = (id) => {
  desbloquear(true); // iPhone: la tutora saluda dentro del toque y así se habilita la voz
  ir(`#/charla/${id}`);
};

export function hablar(ruta) {
  const cat = ruta && CATEGORIAS.find((c) => enRuta(c.id) === ruta);
  return cat ? categoria(cat.id) : portada();
}

function portada() {
  const t = tutora();
  const otra = TUTORAS[(TUTORAS.findIndex((x) => x.ID === tutoraId()) + 1) % TUTORAS.length];
  const ya = hechas();
  const nueva = sugerida(ya);
  return h(
    'section',
    { class: 'pantalla hablar' },
    h('header', { class: 'cabecera' }, h('h1', { class: 'titulo-grande' }, 'Hablar')),
    // Charla libre: la tutora en grande, a un toque; el cambio de tutora va en la misma tarjeta.
    h(
      'div',
      { class: `caja-libre tutora-${t.ID}` },
      h(
        'button',
        { class: 'tarjeta escenario libre heroe-libre', onclick: () => abrir('libre'), dataset: { escenario: 'libre' } },
        crearAvatar('chico', t.ID).el,
        h('span', { class: 'heroe-libre-texto' }, h('strong', {}, LIBRE.nombre), h('small', {}, `Con ${t.NOMBRE}, de lo que quieras`)),
        h('span', { class: 'mic-redondo' }, icono('mic'))
      ),
      h('button', { class: 'chip-tutora', id: 'chip-tutora', dataset: { tutora: t.ID }, 'aria-label': `Tutora: ${t.NOMBRE}. Toca para cambiar a ${otra.NOMBRE}`, onclick: () => (elegirTutora(otra.ID), ir('#/hablar')) }, icono('cambiar'), h('span', {}, h('span', { class: 'chip-largo' }, 'Cambiar a '), otra.NOMBRE))
    ),
    h(
      'div',
      { class: 'par' },
      // Reto de fluidez: hablar 30-60 s sin parar y decir tu versión mejorada.
      h('button', { type: 'button', class: 'ficha ficha-corta', id: 'abrir-reto', style: '--tono: var(--t-verde)', onclick: () => (desbloquear(false), ir('#/reto')) }, macizo('reto'), h('strong', {}, 'Reto'), h('small', {}, 'Un minuto sin parar')),
      h('button', { type: 'button', class: 'ficha ficha-corta', id: 'abrir-silencio', style: '--tono: var(--t-morado)', onclick: () => ir('#/silencio') }, macizo('silencio'), h('strong', {}, 'En silencio'), h('small', {}, 'Si ahora no puedes hablar'))
    ),
    h(
      'div',
      { class: 'cabecera-situaciones' },
      h('h2', { class: 'titulo-seccion-solo' }, 'Situaciones'),
      botonAzar(null)
    ),
    nueva && grupo(null, [fila({ id: 'sugerida', ico: ICONO_CATEGORIA[nueva.categoria], titulo: nueva.nombre, detalle: `${ya.has(nueva.id) ? 'La de hoy' : 'Una que no has probado'} · ${nueva.minutos} min`, alTocar: () => abrir(nueva.id), datos: { escenario: nueva.id, categoria: nueva.categoria } })], { class: 'grupo pegado' }),
    h(
      'div',
      { class: 'categorias', id: 'categorias' },
      CATEGORIAS.map((c) => {
        const suyas = ESCENARIOS.filter((e) => e.categoria === c.id);
        const n = suyas.filter((e) => ya.has(e.id)).length;
        return h(
          'button',
          { type: 'button', class: 'ficha ficha-corta', dataset: { categoria: c.id }, onclick: () => ir(`#/hablar/${enRuta(c.id)}`) },
          macizo(ICONO_CATEGORIA[c.id]),
          h('strong', {}, c.id),
          h('small', {}, n ? `${n} de ${suyas.length} hechas` : `${suyas.length} situaciones`)
        );
      })
    )
  );
}

function categoria(cat) {
  const ya = hechas();
  const t = tutora();
  return h(
    'section',
    { class: 'pantalla hablar' },
    cabezaSub(cat, '#/hablar', 'Hablar'),
    grupo(
      null,
      ESCENARIOS.filter((e) => e.categoria === cat).map((e) => {
        const f = fila({ titulo: e.nombre, detalle: e.objetivo, valor: `${e.minutos} min`, alTocar: () => abrir(e.id), datos: { escenario: e.id, categoria: e.categoria } });
        f.title = `${t.NOMBRE}: ${e.eva} · Tú: ${e.tu}`;
        if (ya.has(e.id)) f.querySelector('.fila-valor').before(h('span', { class: 'fila-hecha', 'aria-label': 'Ya la hiciste' }, icono('hecho')));
        return f;
      }),
      { class: 'grupo situaciones', id: 'situaciones' }
    ),
    botonAzar(cat, 'btn btn-secundario btn-ancho')
  );
}

/** La misma que propone «Tu práctica de hoy» o, los días de charla libre, una que no hayas hecho. */
function sugerida(ya) {
  const deHoy = ESCENARIOS.find((e) => e.id === charlaPropuesta(db().sesiones || []));
  if (deHoy) return deHoy;
  const faltan = ESCENARIOS.filter((e) => !ya.has(e.id));
  return faltan.length ? faltan[Math.floor(new Date(`${hoyLocal()}T12:00:00`).getTime() / 864e5) % faltan.length] : null;
}

const botonAzar = (cat, clase = 'btn-mini btn-azar') =>
  h(
    'button',
    {
      type: 'button',
      class: clase,
      id: 'al-azar',
      'aria-label': cat ? `Situación al azar de ${cat}` : 'Situación al azar',
      onclick: () => {
        const ses = db().sesiones || [];
        abrir(alAzar(cat, ses.length ? ses[ses.length - 1].escenario : null).id);
      },
    },
    icono('dado'),
    'Al azar'
  );
