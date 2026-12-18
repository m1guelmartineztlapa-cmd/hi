// Fase 3A: «Mis palabras» (el diccionario de tus palabras). Todas las que guardó la tutora en tus charlas, con su estado
// (nueva, en repaso, dominada), un botón para oírla y «Repasar todas» (repaso hablado, 0 peticiones a Gemini).
import { h } from '../util.js';
import { db } from '../store.js';
import { estadoPalabra } from '../repaso.js';
import * as voz from '../voz.js';
import { icono } from '../iconos.js';
import { ir } from '../app.js';

const ETIQUETA = { nueva: 'Nueva', repaso: 'En repaso', dominada: 'Dominada' };
const FILTROS = [
  ['todas', 'Todas'],
  ['nueva', 'Nuevas'],
  ['repaso', 'En repaso'],
  ['dominada', 'Dominadas'],
];
let filtro = 'todas';

const fechaCorta = (f) => (f ? new Date(`${f}T12:00:00`).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }) : '');

export function resumenPalabras() {
  const lista = db().vocabulario || [];
  const n = { total: lista.length, nueva: 0, repaso: 0, dominada: 0 };
  for (const v of lista) n[estadoPalabra(v)]++;
  return n;
}

export function palabras() {
  const lista = [...(db().vocabulario || [])].reverse(); // las más nuevas arriba
  const n = resumenPalabras();
  const cuerpo = h('div', { id: 'lista-palabras-caja' });
  const pintar = () => {
    const vis = lista.filter((v) => filtro === 'todas' || estadoPalabra(v) === filtro);
    cuerpo.replaceChildren(
      h(
        'div',
        { class: 'chips filtros-palabras', role: 'tablist' },
        FILTROS.map(([id, txt]) =>
          h('button', { type: 'button', class: `chip${filtro === id ? ' elegida' : ''}`, role: 'tab', 'aria-selected': filtro === id ? 'true' : 'false', dataset: { filtro: id }, onclick: () => ((filtro = id), pintar()) }, `${txt} · ${id === 'todas' ? n.total : n[id]}`)
        )
      ),
      vis.length
        ? h(
            'ul',
            { class: 'lista-palabras', id: 'lista-palabras' },
            vis.map((v) => {
              const e = estadoPalabra(v);
              return h(
                'li',
                { class: `palabra-fila estado-${e}`, dataset: { estado: e, en: v.en } },
                h('button', { type: 'button', class: 'btn-oir', 'aria-label': `Oír «${v.en}»`, onclick: () => voz.hablarDespacio(v.en, 0.85) }, icono('sonido')),
                h('span', { class: 'palabra-texto' }, h('strong', {}, v.en), h('small', { class: 'suave' }, v.es || '—')),
                h('span', { class: 'palabra-estado' }, h('span', { class: `insignia-estado ${e}` }, ETIQUETA[e]), e === 'repaso' && v.proxima ? h('small', { class: 'suave' }, `vuelve ${fechaCorta(v.proxima)}`) : null)
              );
            })
          )
        : h('p', { class: 'suave centrado', id: 'palabras-vacio' }, lista.length ? 'No hay palabras con este estado.' : 'Aún no tienes palabras. La tutora guarda las nuevas que aparecen en tus charlas.')
    );
  };
  pintar();
  const porRepasar = n.nueva + n.repaso;
  return h(
    'section',
    { class: 'pantalla pantalla-palabras' },
    h('header', { class: 'barra-reto' }, h('button', { class: 'btn-redondo', id: 'volver-palabras', 'aria-label': 'Volver a Progreso', onclick: () => ir('#/progreso') }, icono('cerrar')), h('strong', {}, 'Mis palabras')),
    h(
      'div',
      { class: 'fila-tarjetas' },
      h('div', { class: 'tarjeta dato' }, h('span', { class: 'dato-num', id: 'n-palabras' }, String(n.total)), h('span', { class: 'suave' }, n.total === 1 ? 'palabra' : 'palabras')),
      h('div', { class: 'tarjeta dato' }, h('span', { class: 'dato-num', id: 'n-dominadas' }, `🏆 ${n.dominada}`), h('span', { class: 'suave' }, 'dominadas'))
    ),
    h('p', { class: 'suave pequeno' }, 'En el Repaso de cada día salen hasta 6 (3 nuevas como mucho): ves el español y la dices en inglés. Vuelven a 1, 3, 7 y 14 días; al acertar en la de 14 días, queda dominada.'),
    h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'repasar-todas', disabled: porRepasar === 0, onclick: () => (voz.desbloquear(false), ir('#/repaso/palabras')) }, icono('mic'), `Repasar todas (${porRepasar})`),
    cuerpo
  );
}
