// Hablar: elegir charla libre o uno de los 8 roleplays.
import { h } from '../util.js';
import { ESCENARIOS, LIBRE } from '../datos.js';
import { desbloquear } from '../voz.js';
import { ir } from '../app.js';
import { LISTA as TUTORAS, tutora, tutoraId, elegirTutora } from '../tutoras.js';
import { Avatar } from '../avatar.js';
import { icono } from '../iconos.js';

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
    h('span', { class: 'chip-cambiar' }, 'Cambiar', icono('cambiar'))
  );
}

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
  const av = new Avatar('chico', t.ID);
  if (t.ID === 'sabrina') av.antifaz(true);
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
      h('span', { class: 'emoji-circulo' }, '⏱'),
      h('span', { class: 'reto-tarjeta-texto' }, h('strong', {}, 'Reto de 1 minuto'), h('small', { class: 'suave' }, 'Habla sin parar de un tema, mira tu velocidad y tus pausas, y di tu versión mejorada.')),
      icono('flecha', 'ico-flecha')
    ),
    h('h2', { class: 'titulo-seccion-solo' }, 'Practicar una situación'),
    h(
      'div',
      { class: 'rejilla-escenarios' },
      ESCENARIOS.map((e) =>
        h(
          'button',
          { class: 'tarjeta escenario celda', onclick: () => abrir(e.id), dataset: { escenario: e.id }, title: `${t.NOMBRE}: ${e.eva} · Tú: ${e.tu}` },
          h('span', { class: 'emoji-circulo' }, e.icono),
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
