// El marco de las pruebas (ubicación, examen y palabras): cerrar arriba, el título y la caja donde cada una pinta lo suyo.
import { h } from '../util.js';
import { icono } from '../iconos.js';
import { ir } from '../app.js';

export const marco = (titulo, caja, { salir, clase = '' }) =>
  h('section', { class: `pantalla prueba ${clase}` }, h('header', { class: 'barra-reto' }, h('button', { class: 'btn-redondo', id: 'salir-prueba', 'aria-label': 'Salir (se guarda lo que llevas)', onclick: () => ir(salir) }, icono('cerrar')), h('strong', {}, titulo)), caja);
export const boton = (id, texto, alTocar, tipo = 'principal') => h('button', { type: 'button', class: `btn btn-${tipo} btn-ancho`, id, onclick: alTocar }, texto);
export const pie = (...b) => h('div', { class: 'pr-pie' }, ...b);
