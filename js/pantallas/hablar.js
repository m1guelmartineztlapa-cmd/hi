// Hablar: elegir charla libre o uno de los 8 roleplays.
import { h } from '../util.js';
import { ESCENARIOS, LIBRE, CATEGORIAS, alAzar } from '../datos.js';
import { db } from '../store.js';
import { desbloquear } from '../voz.js';
import { ir } from '../app.js';
import { LISTA as TUTORAS, tutora, tutoraId, elegirTutora } from '../tutoras.js';
import { crearAvatar } from '../avatar.js';
import { icono, macizo, ICONO_CATEGORIA } from '../iconos.js';

// Fase 3C: categoría elegida (null = todas); se recuerda mientras la app esté abierta.
let categoria = null;

export function hablar() {
  const vista = pantallaHablar();
  return vista;
}

function pantallaHablar() {
  const t = tutora();
  const abrir = (id) => {
    desbloquear(true); // iPhone: Eva saluda dentro del toque y así se habilita la voz
    ir(`#/charla/${id}`);
  };
  const repintar = () => document.querySelector('.pantalla.hablar').replaceWith(pantallaHablar());
  const otra = TUTORAS[(TUTORAS.findIndex((x) => x.ID === tutoraId()) + 1) % TUTORAS.length];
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
      h('button', { class: 'chip-tutora', id: 'chip-tutora', dataset: { tutora: t.ID }, 'aria-label': `Tutora: ${t.NOMBRE}. Toca para cambiar a ${otra.NOMBRE}`, onclick: () => (elegirTutora(otra.ID), repintar()) }, icono('cambiar'), `Cambiar a ${otra.NOMBRE}`)
    ),
    // Fase 1.7: reto de fluidez (hablar 30-60 s sin parar y decir tu versión mejorada).
    h(
      'button',
      { class: 'ficha reto-tarjeta', id: 'abrir-reto', onclick: () => (desbloquear(false), ir('#/reto')) },
      macizo('reto'),
      h('span', { class: 'reto-tarjeta-texto' }, h('strong', {}, 'Reto de 1 minuto'), h('small', { class: 'suave' }, 'Habla sin parar y mira tu velocidad')),
      icono('flecha', 'ico-flecha')
    ),
    h(
      'div',
      { class: 'cabecera-situaciones' },
      h('h2', { class: 'titulo-seccion-solo' }, 'Situaciones'),
      h(
        'button',
        {
          type: 'button',
          class: 'btn-mini btn-azar',
          id: 'al-azar',
          'aria-label': categoria ? `Situación al azar de ${categoria}` : 'Situación al azar',
          onclick: () => {
            const ses = db().sesiones || [];
            const ultima = ses.length ? ses[ses.length - 1].escenario : null;
            abrir(alAzar(categoria, ultima).id);
          },
        },
        icono('dado'), 'Al azar'
      )
    ),
    filtroCategorias(() => {
      const nueva = pantallaHablar();
      const vieja = document.querySelector('.pantalla.hablar');
      const x = vieja && vieja.querySelector('.chips-categorias');
      const sl = x ? x.scrollLeft : 0;
      vieja.replaceWith(nueva);
      const x2 = nueva.querySelector('.chips-categorias');
      if (x2) x2.scrollLeft = sl;
    }),
    h(
      'div',
      { class: 'rejilla-escenarios', id: 'rejilla-escenarios' },
      ESCENARIOS.filter((e) => !categoria || e.categoria === categoria).map((e) =>
        h(
          'button',
          { class: 'ficha escenario celda', onclick: () => abrir(e.id), dataset: { escenario: e.id, categoria: e.categoria }, title: `${t.NOMBRE}: ${e.eva} · Tú: ${e.tu}` },
          h('span', { class: 'ficha-arriba' }, macizo(ICONO_CATEGORIA[e.categoria]), h('small', { class: 'duracion' }, `${e.minutos} min`)),
          h('strong', {}, e.nombre),
          h('small', { class: 'objetivo-corto' }, e.objetivo),
          h('small', { class: 'roles' }, `Tú: ${e.tu}`)
        )
      )
    )
  );
}

/** Fase 3C: pestañas de categorías (se deslizan de lado). */
function filtroCategorias(alCambiar) {
  const total = (c) => ESCENARIOS.filter((e) => !c || e.categoria === c).length;
  const chip = (id, txt) =>
    h(
      'button',
      {
        type: 'button',
        class: `chip chip-cat${categoria === id ? ' elegida' : ''}`,
        role: 'tab',
        'aria-selected': categoria === id ? 'true' : 'false',
        dataset: { categoria: id || 'todas' },
        onclick: () => {
          if (categoria === id) return;
          categoria = id;
          alCambiar();
        },
      },
      txt,
      h('small', { class: 'chip-num' }, String(total(id)))
    );
  return h('div', { class: 'chips-categorias', role: 'tablist', 'aria-label': 'Categorías' }, chip(null, 'Todas'), CATEGORIAS.map((c) => chip(c.id, c.id)));
}
