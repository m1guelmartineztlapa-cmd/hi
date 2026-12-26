// Fase 3A: «Mis palabras» (el diccionario de tus palabras). Todas las que guardó la tutora en tus charlas, con su estado
// (nueva, en repaso, dominada), un botón para oírla y «Repasar todas» (repaso hablado, 0 peticiones a Gemini).
import { h } from '../util.js';
import { db } from '../store.js';
import { estadoPalabra, topeVocab, nuevasAlDia, extrasAlDia } from '../repaso.js';
import { mil } from '../nivel.js';
import { cargada, cargarLista, avance, ver, yaDichas, EN_LECCIONES } from '../lista-palabras.js';
import * as voz from '../voz.js';
import { icono } from '../iconos.js';
import { ir } from '../app.js';
import { cabezaSub } from '../componentes.js';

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
  if (!cargada()) {
    // El significado de las palabras de la lista está en su archivo: se lee y se pinta la pantalla con todo.
    const caja = h('section', { class: 'pantalla pantalla-palabras' });
    cargarLista().then(() => caja.isConnected && caja.replaceWith(pantalla()));
    return caja;
  }
  return pantalla();
}

function pantalla() {
  const lista = [...(db().vocabulario || [])].reverse(); // las más nuevas arriba
  const n = resumenPalabras();
  const [tope, suyas] = extrasAlDia();
  const { n: llevo, de, sigue, extras } = avance(db().vocabulario || []);
  const cuerpo = h('div', { id: 'lista-palabras-caja' });
  const pintar = () => {
    const vis = lista.filter((v) => filtro === 'todas' || estadoPalabra(v) === filtro);
    voz.preparar(vis.slice(0, 12).map((v) => v.en), { factor: 0.85 }); // las que se ven al abrir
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
                h('span', { class: 'palabra-texto' }, h('strong', {}, v.en), h('small', { class: 'suave' }, ver(v).es || '—')),
                h('span', { class: 'palabra-estado' }, h('span', { class: `insignia-estado ${e}` }, ETIQUETA[e]), e === 'repaso' && v.proxima ? h('small', { class: 'suave' }, `vuelve ${fechaCorta(v.proxima)}`) : null)
              );
            })
          )
        : h('p', { class: 'suave centrado', id: 'palabras-vacio' }, lista.length ? 'No hay palabras con este estado.' : 'Aún no tienes palabras. Las primeras salen en tu repaso de hoy.')
    );
  };
  pintar();
  const porRepasar = n.nueva + n.repaso;
  const mias = new Set(lista.map((v) => v.en.toLowerCase()));
  const dichas = yaDichas().filter((en) => !mias.has(en.toLowerCase())).length;
  return h(
    'section',
    { class: 'pantalla pantalla-palabras' },
    cabezaSub('Mis palabras', '#/progreso', 'Progreso', 'volver-palabras'),
    h(
      'div',
      { class: 'fila-tarjetas' },
      h('div', { class: 'tarjeta dato' }, h('span', { class: 'dato-num', id: 'n-palabras' }, String(n.total)), h('span', { class: 'suave' }, n.total === 1 ? 'palabra' : 'palabras')),
      h('div', { class: 'tarjeta dato' }, h('span', { class: 'dato-num', id: 'n-dominadas' }, `${n.dominada}`), h('span', { class: 'suave' }, 'dominadas'))
    ),
    h(
      'div',
      { class: 'tarjeta llevo-lista', id: 'llevo-lista' },
      h('p', {}, h('strong', { id: 'n-llevo' }, mil(llevo)), ` de las ${mil(de)} palabras más usadas del inglés`),
      h('div', { class: 'llevo-barra', role: 'img', 'aria-label': `${llevo} de ${de}` }, h('i', { style: `width:${Math.max(llevo ? 1.5 : 0, (100 * llevo) / de)}%` })),
      extras && h('p', { id: 'llevo-extras' }, extras),
      h('small', { class: 'suave' }, `${sigue}Otras ${EN_LECCIONES} (como «the» o «with») te las enseñan las lecciones.${dichas ? ` Y ${dichas} ya ${dichas === 1 ? 'la dices' : 'las dices'} en tus charlas: no ${dichas === 1 ? 'te sale' : 'te salen'} como ${dichas === 1 ? 'nueva' : 'nuevas'}.` : ''}`)
    ),
    h('p', { class: 'suave pequeno' }, `Con tu meta, cada día salen hasta ${topeVocab()} (${nuevasAlDia() === 1 ? '1 nueva' : `${nuevasAlDia()} nuevas`} como mucho) y, aparte, hasta ${tope} de vida diaria y expresiones${suyas ? ` (${suyas} ${suyas === 1 ? 'nueva' : 'nuevas'})` : ''}. Se hacen en voz alta o en silencio y vuelven a 1, 3, 7 y 14 días; al acertar en la de 14 días, queda dominada.`),
    h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'repasar-todas', disabled: porRepasar === 0, onclick: () => (voz.desbloquear(false), ir('#/repaso/palabras')) }, icono('mic'), `Repasar todas (${porRepasar})`),
    cuerpo
  );
}
