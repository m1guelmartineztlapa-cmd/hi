// Hablar: elegir charla libre o uno de los 8 roleplays.
import { h } from '../util.js';
import { ESCENARIOS, LIBRE } from '../datos.js';
import { desbloquear } from '../voz.js';
import { ir } from '../app.js';
import { LISTA as TUTORAS, tutora, tutoraId, elegirTutora } from '../tutoras.js';
import { Avatar } from '../avatar.js';

/** Fase 1.5: chip con la tutora elegida; al tocarlo se cambia (Eva ⇄ Sabrina) y se guarda. */
function chipTutora(alCambiar) {
  const t = tutora();
  const mini = new Avatar('chico', t.ID);
  if (t.ID === 'sabrina') mini.antifaz(true);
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
    h('span', { class: 'chip-cambiar' }, 'Cambiar ⇄')
  );
}

export function hablar() {
  const vista = pantallaHablar();
  return vista;
}

function pantallaHablar() {
  const nombre = tutora().NOMBRE;
  const abrir = (id) => {
    desbloquear(true); // iPhone: Eva saluda dentro del toque y así se habilita la voz
    ir(`#/charla/${id}`);
  };
  return h(
    'section',
    { class: 'pantalla hablar' },
    h('header', { class: 'cabecera' }, h('h1', {}, 'Hablar')),
    chipTutora(() => {
      const nueva = pantallaHablar();
      document.querySelector('.pantalla.hablar').replaceWith(nueva);
    }),
    h(
      'button',
      { class: 'tarjeta escenario libre', onclick: () => abrir('libre'), dataset: { escenario: 'libre' } },
      h('span', { class: 'emoji' }, LIBRE.icono),
      h('span', {}, h('strong', {}, LIBRE.nombre), h('br'), h('small', { class: 'suave' }, LIBRE.objetivo))
    ),
    h('h2', {}, 'Practicar una situación'),
    h(
      'div',
      { class: 'lista' },
      ESCENARIOS.map((e) =>
        h(
          'button',
          { class: 'tarjeta escenario', onclick: () => abrir(e.id), dataset: { escenario: e.id } },
          h('span', { class: 'emoji' }, e.icono),
          h(
            'span',
            {},
            h('strong', {}, e.nombre),
            h('br'),
            h('small', { class: 'suave' }, e.objetivo),
            h('br'),
            h('small', { class: 'roles' }, `${nombre}: ${e.eva} · Tú: ${e.tu}`)
          )
        )
      )
    )
  );
}
