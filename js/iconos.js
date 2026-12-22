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
  comida: `<path ${T} d="M7 3.5v17M4 3.5v4.5a3 3 0 0 0 6 0V3.5"/><path ${T} d="M17 20.5v-17c-2.300 1-3.500 3.700-3.500 7.500 0 1.500 1 2.500 3.500 2.500"/>`,
  viajes: `<path ${T} d="M20.500 3.500 3.500 10.500l6 3.500 3.500 6.500z"/><path ${T} d="M20.500 3.500 9.500 14"/>`,
  trabajo: `<rect ${T} x="3.500" y="7.500" width="17" height="12" rx="2.500"/><path ${T} d="M9 7.500V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.500M3.500 12.500h17"/>`,
  escuela: `<path ${T} d="M12 5 2.500 9.500 12 14l9.500-4.500z"/><path ${T} d="M6.500 11.500V16c1.500 1.500 3.300 2.300 5.500 2.300s4-.8 5.500-2.300v-4.500"/>`,
  salud: `<path ${T} d="M12 20c-5-3.300-8-6.500-8-10.200A4.300 4.300 0 0 1 12 7.500a4.300 4.300 0 0 1 8 2.300C20 13.500 17 16.700 12 20Z"/>`,
  compras: `<path ${T} d="M5.500 8.500h13l1 11.500h-15z"/><path ${T} d="M8.800 11V7.200a3.200 3.200 0 0 1 6.400 0V11"/>`,
  social: `<circle ${T} cx="9" cy="8.500" r="3.200"/><path ${T} d="M3 19c.6-3.200 3-5 6-5s5.400 1.800 6 5"/><path ${T} d="M15.500 5.700a3.200 3.200 0 0 1 0 5.600M17.500 14.300c1.900.7 3.100 2.300 3.500 4.700"/>`,
  casa: `<path ${T} d="M4 11.500 12 4l8 7.500"/><path ${T} d="M6.500 10v9.500h11V10"/>`,
  dado: `<rect ${T} x="4" y="4" width="16" height="16" rx="4"/><path ${T} d="M9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01"/>`,
  hecho: `<path ${T} d="m5 12.500 4.500 4.500L19 7.500"/>`,
  candado: `<rect ${T} x="5.500" y="10.500" width="13" height="9.500" rx="2.500"/><path ${T} d="M8.500 10.500V8a3.500 3.500 0 0 1 7 0v2.500"/>`,
  racha: `<rect ${T} x="4" y="5.500" width="16" height="14.500" rx="3"/><path ${T} d="M8 3.500v4M16 3.500v4M8.500 13.500l2.500 2.500 4.500-4.500"/>`,
  medalla: `<circle ${T} cx="12" cy="9.500" r="5.500"/><path ${T} d="M8.500 14 7 20.500l5-2.500 5 2.500L15.500 14"/>`,
  objetivo: `<circle ${T} cx="12" cy="12" r="8.500"/><circle ${T} cx="12" cy="12" r="4"/><path ${T} d="M12 12h.01"/>`,
  libros: `<path ${T} d="M5 4.500h4v15H5zM9 4.500h4v15H9z"/><path ${T} d="m14.500 6 3.500-1 3 14-3.500 1z"/>`,
  repetir: `<path ${T} d="M5 11a7 7 0 0 1 12-4.500L19 8.500M19 4.500v4h-4M19 13a7 7 0 0 1-12 4.500L5 15.500M5 19.500v-4h4"/>`,
  lapiz: `<path ${T} d="m4.500 19.500 1-4L16 5l3 3L8.500 18.500z"/>`,
  alto: `<rect ${T} x="6.500" y="6.500" width="11" height="11" rx="2.500"/>`,
  boca: `<path ${T} d="M3 12c3-4 5.500-5 7-5 .8 0 1.500.4 2 1 .5-.6 1.200-1 2-1 1.500 0 4 1 7 5-3 4-6 5.500-9 5.500S6 16 3 12Z"/><path ${T} d="M3 12h18"/>`,
};

/** Icono de cada categoría de situaciones. */
export const ICONO_CATEGORIA = { Comida: 'comida', Viajes: 'viajes', Trabajo: 'trabajo', Escuela: 'escuela', Salud: 'salud', Compras: 'compras', Social: 'social', 'Vida diaria': 'casa' };

/** <span class="ico"> con el SVG dentro (decorativo: aria-hidden). */
export function icono(nombre, clase = '') {
  return h('span', { class: `ico ${clase}`.trim(), 'aria-hidden': 'true', html: `<svg viewBox="0 0 24 24" width="24" height="24">${SVG[nombre] || ''}</svg>` });
}
