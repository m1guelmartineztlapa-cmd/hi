// Fase 1.6: iconos de línea propios (estilo iOS: trazo 2, puntas redondas). Se pintan con currentColor.
import { h } from './util.js';

const T = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
const SVG = {
  inicio: `<path ${T} d="M4 11.5 12 4l8 7.5"/><path ${T} d="M6.5 10v9.5h4v-5h3v5h4V10"/>`,
  lecciones: `<path ${T} d="M12 6.5c-1.8-1.3-4.3-2-7.5-2v13c3.2 0 5.7.7 7.5 2 1.8-1.3 4.3-2 7.5-2v-13c-3.2 0-5.7.7-7.5 2Z"/><path ${T} d="M12 6.5v13"/>`, // fase 3A
  hablar: `<path ${T} d="M4.5 12.5c0-4.1 3.4-7 7.5-7s7.5 2.9 7.5 7-3.4 7-7.5 7c-1.1 0-2.2-.2-3.1-.6L4.5 20l1.1-3.6c-.7-1.1-1.1-2.5-1.1-3.9Z"/><path ${T} d="M9 11.5v2M12 10v5M15 11.5v2"/>`,
  progreso: `<path ${T} d="M4.5 19.5h15"/><path ${T} d="M7 16v-4M12 16V7M17 16v-6.5"/><circle ${T} cx="17" cy="5.5" r="1.2"/>`,
  perfil: `<circle ${T} cx="12" cy="8.5" r="3.8"/><path ${T} d="M4.8 20c.9-3.6 3.8-5.6 7.2-5.6s6.3 2 7.2 5.6"/>`,
  mic: `<rect ${T} x="9" y="3.5" width="6" height="11" rx="3"/><path ${T} d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5"/>`,
  teclado: `<rect ${T} x="3" y="6" width="18" height="12" rx="2.5"/><path ${T} d="M7 10h.01M10.5 10h.01M14 10h.01M17 10h.01M7 13.5h.01M17 13.5h.01M10 14h4"/>`,
  idea: `<path ${T} d="M9 17.5h6M10 20.5h4"/><path ${T} d="M12 3.5a5.5 5.5 0 0 0-3.2 10c.6.5 1 1.2 1 2V16h4.4v-.5c0-.8.4-1.5 1-2A5.5 5.5 0 0 0 12 3.5Z"/>`,
  cerrar: `<path ${T} d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>`,
  sonido: `<path ${T} d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path ${T} d="M15.5 9.5a3.5 3.5 0 0 1 0 5M18 7a7 7 0 0 1 0 10"/>`,
  reloj: `<circle ${T} cx="12" cy="12" r="8"/><path ${T} d="M12 7.5V12l3 2"/>`,
  flecha: `<path ${T} d="M9.5 5.5 16 12l-6.5 6.5"/>`,
  video: `<rect ${T} x="3" y="6.5" width="12.5" height="11" rx="2.5"/><path ${T} d="m15.5 10.5 5-3v9l-5-3"/>`, // fase 3C
  cambiar: `<path ${T} d="M4.5 9h13l-3.5-3.5M19.5 15h-13l3.5 3.5"/>`,
};

/** <span class="ico"> con el SVG dentro (decorativo: aria-hidden). */
export function icono(nombre, clase = '') {
  return h('span', { class: `ico ${clase}`.trim(), 'aria-hidden': 'true', html: `<svg viewBox="0 0 24 24" width="24" height="24">${SVG[nombre] || ''}</svg>` });
}
