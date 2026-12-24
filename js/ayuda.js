// Fase 8D: la tarjeta con dónde pedir ayuda. Sale si lo que dices puede ser que estés pensando en hacerte daño: al momento si lo reconoce
// el teléfono (serio.js, también sin internet) o cuando lo marca Gemini. Los números los pone la app: la tutora nunca dice uno.
// Comprobado el 24-dic-2026: 800 911 2000 es la Línea de la Vida (infografía de gob.mx/salud/conadic; gratis y 24 h según Crónica, sept-2026).
import { h } from './util.js';
import { RESPUESTA_PELIGRO } from './serio.js';
import { quitarFiesta } from './practica.js';

export const LINEA = { nombre: 'Línea de la Vida', numero: '800 911 2000', pais: 'México' };

export function tarjetaAyuda() {
  return h(
    'section',
    { class: 'tarjeta ayuda', id: 'ayuda', role: 'note', 'aria-label': 'Dónde pedir ayuda' },
    h('strong', {}, 'Si piensas en hacerte daño, habla hoy con alguien'),
    h('a', { class: 'btn btn-principal btn-ancho', id: 'ayuda-linea', href: `tel:${LINEA.numero.replace(/\D/g, '')}` }, `Llamar al ${LINEA.numero}`),
    h('small', { class: 'suave' }, `${LINEA.nombre}, ${LINEA.pais}. Gratis, las 24 horas.`),
    h('div', { class: 'ayuda-mas' }, h('a', { class: 'btn-mini', id: 'ayuda-911', href: 'tel:911' }, '911, si hay peligro ya'), h('a', { class: 'btn-mini', id: 'ayuda-paises', href: 'https://findahelpline.com/', target: '_blank', rel: 'noopener' }, 'Otros países')),
    h('small', { class: 'suave' }, '¿Te entendí mal? Sigue como si nada.')
  );
}

/** Donde la tutora no conversa (reto y escritura): en vez de corregir o de pedirte que repitas la frase, esto. La tarjeta va aparte. */
export const mensajeAyuda = () => h('div', { class: 'tarjeta', id: 'ayuda-mensaje' }, h('p', {}, RESPUESTA_PELIGRO.es), h('p', { class: 'suave', lang: 'en' }, RESPUESTA_PELIGRO.en));

/** La pone detrás de `tras` (o al final de `caja`). Solo hay una: si ya estaba, se mueve. */
export function ponerAyuda(caja, tras) {
  quitarFiesta();
  const ya = caja.querySelector('#ayuda');
  const t = ya || tarjetaAyuda();
  if (tras && tras.parentNode === caja) tras.after(t);
  else caja.append(t);
  return t;
}
