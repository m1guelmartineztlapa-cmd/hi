// Hablar: elegir charla libre o uno de los 8 roleplays.
import { h } from '../util.js';
import { ESCENARIOS, LIBRE, CATEGORIAS, alAzar } from '../datos.js';
import { db } from '../store.js';
import { desbloquear } from '../voz.js';
import { ir } from '../app.js';
import { LISTA as TUTORAS, tutora, tutoraId, elegirTutora } from '../tutoras.js';
import { crearAvatar } from '../avatar.js';
import { icono, ICONO_CATEGORIA } from '../iconos.js';

/** Fase 1.5: chip con la tutora elegida; al tocarlo se cambia (Eva ⇄ Zuri) y se guarda. */
function chipTutora(alCambiar) {
  const t = tutora();
  const mini = crearAvatar('chico', t.ID);
  mini.destruir(); // quieto: solo es la cara
  return h(
    'button',
    {
      class: 'chip-tutora',
      id: 'chip-tutora',
      dataset: { tutora: t.ID },
      'aria-label': `Tutora: ${t.NOMBRE}. Toca para cambiarla`,
      onclick: () => {
        const i = TUTORAS.findIndex((x) => x.ID === tutoraId());
        elegirTutora(TUTORAS[(i + 1) % TUTORAS.length].ID);
        alCambiar();
      },
    },
    mini.el,
    h('span', {}, h('small', { class: 'suave' }, 'Tu tutora'), h('br'), h('strong', {}, t.NOMBRE), h('small', { class: 'suave' }, ` · ${t.DESCRIPCION}`)),
    h('span', { class: 'chip-cambiar' }, 'Cambiar', icono('cambiar'))
  );
}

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
  const av = crearAvatar('chico', t.ID);
  av.destruir();
  return h(
    'section',
    { class: 'pantalla hablar' },
    h('header', { class: 'cabecera' }, h('h1', { class: 'titulo-grande' }, 'Hablar')),
    chipTutora(() => {
      const nueva = pantallaHablar();
      document.querySelector('.pantalla.hablar').replaceWith(nueva);
    }),
    // Fase 1.6: la charla libre como cartel grande, a un toque (el micrófono dice «empieza ya»).
    h(
      'button',
      { class: `tarjeta escenario libre heroe-libre tutora-${t.ID}`, onclick: () => abrir('libre'), dataset: { escenario: 'libre' } },
      h('span', { class: 'heroe-libre-texto' }, h('strong', {}, LIBRE.nombre), h('small', {}, `Habla de lo que quieras con ${t.NOMBRE}: tu día, tus gustos, tus planes.`)),
      av.el,
      h('span', { class: 'mic-redondo' }, icono('mic'))
    ),
    // Fase 1.7: reto de fluidez (hablar 30-60 s sin parar y decir tu versión mejorada).
    h(
      'button',
      { class: 'tarjeta reto-tarjeta', id: 'abrir-reto', onclick: () => (desbloquear(false), ir('#/reto')) },
      h('span', { class: 'emoji-circulo' }, icono('reloj')),
      h('span', { class: 'reto-tarjeta-texto' }, h('strong', {}, 'Reto de 1 minuto'), h('small', { class: 'suave' }, 'Habla sin parar de un tema, mira tu velocidad y tus pausas, y di tu versión mejorada.')),
      icono('flecha', 'ico-flecha')
    ),
    h(
      'div',
      { class: 'cabecera-situaciones' },
      h('h2', { class: 'titulo-seccion-solo' }, 'Practicar una situación'),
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
          { class: 'tarjeta escenario celda', onclick: () => abrir(e.id), dataset: { escenario: e.id, categoria: e.categoria }, title: `${t.NOMBRE}: ${e.eva} · Tú: ${e.tu}` },
          h('span', { class: 'emoji-circulo' }, icono(ICONO_CATEGORIA[e.categoria])),
          h('small', { class: 'categoria' }, e.categoria),
          h('strong', {}, e.nombre),
          h('small', { class: 'objetivo-corto' }, e.objetivo),
          h('small', { class: 'roles' }, `Tú: ${e.tu}`),
          h('span', { class: 'pie-celda' }, h('small', { class: 'duracion' }, icono('reloj'), `${e.minutos} min`), icono('flecha', 'ico-flecha'))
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
