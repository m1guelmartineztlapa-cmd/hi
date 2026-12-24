// Fase 8C: «Oír primero» en la charla. El texto de la tutora no está en la página (ni para el lector de pantalla) hasta que termina
// de hablar o tocas «Ver texto». Se enciende en Perfil › Conversación o con los audífonos de la charla; de entrada, apagado.
import { h } from './util.js';
import { db, guardar } from './store.js';

export const encendido = () => !!db().ajustes.oirPrimero;
export function poner(si) {
  db().ajustes.oirPrimero = si;
  guardar();
}

const mini = (id, texto, onclick) => h('button', { type: 'button', class: 'btn-mini', id, onclick }, texto);
/** Lo que se ve en lugar de la burbuja mientras suena. aria-live apagado: que el lector de pantalla no hable encima de la voz. */
export const tapada = (nombre, verTexto, otraVez) => h('div', { class: 'burbuja eva-dice tapada', 'aria-live': 'off' }, h('p', {}, `Escucha a ${nombre}`), h('div', { class: 'acciones' }, mini('ver-texto', 'Ver texto', verTexto), mini('otra-vez', 'Otra vez', otraVez)));

const PARA_OFRECER = 5;
/** Una sola vez, tras 5 charlas terminadas. En un momento serio no sale (lo decide la charla). */
export function tocaOfrecer(d = db()) {
  return !d.ajustes.oirPrimero && !d.ajustes.oirOfrecido && d.sesiones.filter((s) => (s.tipo === 'libre' || s.tipo === 'roleplay') && s.turnos && !s.sinResumen).length >= PARA_OFRECER;
}
export function oferta(esZuri, alAceptar) {
  db().ajustes.oirOfrecido = true;
  guardar();
  const texto = h('span', { role: 'status' }, esZuri ? 'Cinco charlas y el texto siempre me gana: llega antes de que yo termine. ¿Le damos la vuelta? Primero me oyes y luego lees.' : 'Ya llevamos cinco charlas. ¿Quieres oírme primero y leer después? Es lo que más entrena el oído.');
  const caja = h('div', { class: 'aviso-sonido', id: 'oferta-oir', role: 'note' }, texto, mini('oir-si', 'Probar', () => {
    alAceptar();
    caja.replaceChildren(texto);
    texto.textContent = 'Hecho. Si te pierdes, toca «Ver texto». Se apaga en los audífonos de arriba.';
  }), mini('oir-no', 'Ahora no', () => caja.remove()));
  return caja;
}
