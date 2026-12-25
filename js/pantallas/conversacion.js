// Fase 9A: «¿Qué conversación quieres dominar?». Se eligen hasta tres (y una escrita por ti) y sus escenas salen primero,
// en las estructuras que tienen alguna.
// Se carga al tocar la tarjeta de Lecciones. 0 peticiones.
import { h, aviso } from '../util.js';
import { guardar } from '../store.js';
import { taller, verTaller } from '../tuyas.js';
import { CONVERSACIONES } from '../mapa-curso.js';
import { peligro } from '../serio.js';
import { tarjetaAyuda } from '../ayuda.js';
import { icono } from '../iconos.js';
import { ir } from '../app.js';

const T = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
const DE_LA_APP = { gente: 'social', entrevista: 'trabajo', clases: 'escuela', viajar: 'viajes', comprar: 'compras', comer: 'comida', medico: 'salud', vivienda: 'casa' };
const PROPIOS = {
  contar: `<path ${T} d="M4 6.500a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-6.500L7 20v-3.500H6a2 2 0 0 1-2-2z"/><path ${T} d="M8 8.800h8M8 12.200h5"/>`,
  equipo: `<circle ${T} cx="12" cy="8" r="3"/><path ${T} d="M6.500 19.500c.5-3.500 2.700-5.300 5.500-5.300s5 1.800 5.500 5.300"/><path ${T} d="M5.800 7a2.300 2.300 0 0 0 .2 4.300M2.800 17c.2-1.700 1-3 2.300-3.700M18.200 7a2.300 2.300 0 0 1-.2 4.300M21.200 17c-.2-1.700-1-3-2.300-3.700"/>`,
  opinion: `<path ${T} d="M7.500 10.800V19H4.500v-8.200zM7.500 10.800l3.300-6.300c1.500 0 2.300 1.100 2 2.500l-.6 3h5.300c1.300 0 2.200 1.200 1.900 2.400l-1.300 5c-.3 1-1.100 1.600-2.100 1.600H7.500"/>`,
  llamadas: `<path ${T} d="M7 4h2.700l1.600 4.100-2 1.400a11 11 0 0 0 5.200 5.200l1.400-2 4.100 1.600V17a2 2 0 0 1-2.200 2C10.700 18.400 5.600 13.300 5 6.200A2 2 0 0 1 7 4Z"/>`,
};
const dibujo = (id) => (DE_LA_APP[id] ? icono(DE_LA_APP[id]) : h('span', { class: 'ico', 'aria-hidden': 'true', html: `<svg viewBox="0 0 24 24" width="24" height="24">${PROPIOS[id]}</svg>` }));
export const MAX = 3;
export const LETRAS = 60;

export function abrirConversacion() {
  if (!document.querySelector('link[href$="css/taller.css"]')) document.head.append(h('link', { rel: 'stylesheet', href: new URL('../../css/taller.css', import.meta.url).href }));
  document.querySelector('.hoja-fondo')?.remove();
  const t = verTaller();
  let van = t.conv.filter((c) => CONVERSACIONES[c]);
  const cerrar = () => {
    fondo.classList.add('saliendo');
    setTimeout(() => fondo.remove(), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 160);
  };
  const cuenta = h('p', { class: 'suave', id: 'conv-cuenta', role: 'status' });
  const pintar = () => {
    botones.forEach((b) => b.setAttribute('aria-pressed', String(van.includes(b.dataset.conv))));
    cuenta.textContent = van.length ? `${van.length} de ${MAX}` : 'Elige hasta tres y esas escenas saldrán primero.';
  };
  const botones = Object.entries(CONVERSACIONES).map(([id, [nombre]]) =>
    h('button', { type: 'button', class: 'conv-op', dataset: { conv: id }, 'aria-pressed': 'false', onclick: () => {
      if (van.includes(id)) van = van.filter((c) => c !== id);
      else if (van.length >= MAX) return aviso('Son tres como mucho. Quita una primero.');
      else van = [...van, id];
      pintar();
    } }, dibujo(id), h('span', {}, nombre))
  );
  const mia = h('input', { class: 'campo', type: 'text', id: 'conv-mia', maxlength: LETRAS, value: t.mia || '', placeholder: 'Ej.: hablar con mi casero', autocomplete: 'off', enterkeyhint: 'done', 'aria-label': 'Escribir la mía' });
  const ayuda = h('div');
  const guardarla = () => {
    const suya = mia.value.replace(/\s+/g, ' ').trim().slice(0, LETRAS);
    if (peligro(suya)) return ayuda.replaceChildren(tarjetaAyuda()); // eso no es una conversación que practicar: es pedir ayuda
    const antes = JSON.stringify([t.conv, t.mia || '']);
    Object.assign(taller(), { conv: van, mia: suya, dice: [...van.map((c) => CONVERSACIONES[c][0]), suya && `«${suya}»`].filter(Boolean).join(' · ') });
    guardar();
    fondo.remove();
    aviso(verTaller().dice ? 'Listo. Cuando haya una escena de eso, saldrá primero.' : 'Sin elegir, uso tus intereses.');
    ir('#/lecciones');
    // Las que ya estaban armadas y no has abierto se arman otra vez con lo que acabas de elegir. Es un momento: se repinta al acabar.
    if (JSON.stringify([van, suya]) !== antes)
      import('../taller.js').then(async (m) => {
        await m.rehacer();
        if (location.hash === '#/lecciones' && !document.querySelector('.hoja-fondo')) ir('#/lecciones');
        m.preparar();
      }).catch(() => {});
  };
  const fondo = h('div', { class: 'hoja-fondo', onclick: (e) => e.target === fondo && cerrar() },
    h('div', { class: 'hoja hoja-conv', id: 'hoja-conversacion', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'conv-titulo' },
      h('div', { class: 'hoja-asa', 'aria-hidden': 'true' }),
      h('h2', { id: 'conv-titulo' }, '¿Qué conversación quieres dominar?'),
      cuenta,
      h('div', { class: 'conv-rejilla', role: 'group', 'aria-labelledby': 'conv-titulo' }, botones),
      h('label', { class: 'conv-mia' }, 'Escribir la mía', mia),
      ayuda,
      h('button', { type: 'button', class: 'btn btn-principal btn-ancho', id: 'conv-guardar', onclick: guardarla }, 'Guardar'),
      h('button', { type: 'button', class: 'btn btn-secundario btn-ancho', onclick: cerrar }, 'Cerrar')));
  pintar();
  document.body.append(fondo);
  return fondo;
}
