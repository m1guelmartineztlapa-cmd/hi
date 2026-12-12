// Hablar: elegir charla libre o uno de los 8 roleplays.
import { h } from '../util.js';
import { ESCENARIOS, LIBRE } from '../datos.js';
import { desbloquear } from '../voz.js';
import { ir } from '../app.js';

export function hablar() {
  const abrir = (id) => {
    desbloquear(true); // iPhone: Eva saluda dentro del toque y así se habilita la voz
    ir(`#/charla/${id}`);
  };
  return h(
    'section',
    { class: 'pantalla hablar' },
    h('header', { class: 'cabecera' }, h('h1', {}, 'Hablar')),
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
            h('small', { class: 'roles' }, `Eva: ${e.eva} · Tú: ${e.tu}`)
          )
        )
      )
    )
  );
}
