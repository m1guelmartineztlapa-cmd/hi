// Fase 5: lo que comenta la anfitriona (Zuri) fuera de las charlas: en Inicio, Progreso, Lecciones, la celebración y los vacíos.
// Frases propias, escritas para «hi»: pícara y de tu lado; bromea sobre la situación o sobre sí misma, nunca sobre ti. 0 peticiones.
import { h, hoyLocal } from './util.js';
import { crearAvatar } from './avatar.js';

// La misma frase todo el día en cada sitio: si cambiara cada vez que entras, sería ruido.
const delDia = (lista, sal = 0) => lista[(Math.floor(new Date(`${hoyLocal()}T12:00:00`).getTime() / 864e5) + sal) % lista.length];

const EVA = {
  nada: ['¿Qué tal tu día? Cuéntamelo en inglés.', 'Tengo ganas de escucharte. ¿Empezamos?', 'Cinco minutos hoy ya cuentan.'],
  medias: ['Vas muy bien. ¿Seguimos un poco?', 'Ya calentaste. Ahora viene lo bueno.'],
  lista: ['¡Meta cumplida! Si te quedas, platicamos más.', 'Hoy ya cumpliste. Descansa o sigue, tú eliges.'],
};
const ZURI = {
  madrugada: ['¿Despiertos a esta hora? Entonces es noche de estudio.', 'Yo debería estar dormida y tú también. Cinco minutos y ya.', 'A esta hora solo estudian los valientes. Y las cebras con examen.'],
  nada: [
    'Te aparté lugar. Siéntate y cuéntame algo.',
    'Tengo diez minutos antes de clase. Sorpréndeme.',
    'Apuesto un café a que hoy hablas más que ayer.',
    'Ya calenté yo. Te toca a ti.',
    'Traje café y cero apuntes. Improvisemos.',
    'Hoy empiezas tú. Yo pongo el drama.',
  ],
  medias: ['Vas ganando. No lo sueltes ahora.', '¿Ya te cansaste? Yo tampoco. Seguimos.', 'Medio tiempo. Agua, y de vuelta a la cancha.', 'Eso estuvo bien. Ahora hazlo otra vez, para presumir.'],
  lista: ['¡Meta cumplida! Hoy el café lo pago yo.', 'Listo por hoy. Ya se lo conté a todo el equipo.', 'Ganaste. Si te quedas, es tiempo extra.', '¡Eso! Ahora sí llego tarde a clase con motivo.'],
};

/** Frase de Inicio según la hora y lo que llevas hoy. */
export function fraseInicio(id, { min, meta }, hora = new Date().getHours()) {
  const b = id === 'zuri' ? ZURI : EVA;
  if (min >= meta) return delDia(b.lista);
  if (b.madrugada && hora < 5) return delDia(b.madrugada);
  return delDia(min ? b.medias : b.nada);
}

export function fraseRacha(racha, record) {
  if (!racha) return delDia(['Marcador en cero. Los mejores partidos empiezan así.', 'Cero días. Hoy mismo puede ser uno, ¿va?', 'Empezamos de cero. Yo llevo la porra.']);
  if (racha === 1) return 'Un día. Mañana el segundo, y ya somos equipo.';
  if (racha >= record && racha > 2) return `¡${racha} días y es tu récord! Me voy a tatuar otra raya.`;
  if (racha < 7) return delDia([`${racha} días seguidos. Ya te estoy presumiendo en la cafetería.`, `${racha} días. Mi entrenador quiere saber cómo le haces.`]);
  return delDia([`${racha} días. Ni yo voy tan seguido a clase.`, `${racha} días seguidos. Ya mereces tu propia chamarra.`, `${racha} días. El equipo pregunta si juegas el sábado.`]);
}

export function fraseLecciones(hechas, total) {
  if (hechas >= total) return 'Terminaste todas. Préstame tus apuntes, ¿sí?';
  if (!hechas) return 'La primera es corta. Cabe entre dos clases.';
  return delDia([`${hechas} de ${total}. Una por día y llegas con calma al examen.`, 'Una lección y luego café. Ese es el trato.', `${hechas} listas. Te sigo de cerca, no te confíes.`]);
}

export const fraseCelebra = (racha) =>
  racha > 1 ? delDia(['¡Goool! Bueno, casi. Ya sabes a qué me refiero.', '¡Eso! Se enteró hasta la biblioteca.', 'Hoy jugaste como titular.', '¡Meta cumplida! Choca esos cinco.']) : '¡Primer día cumplido! Ya estás en el equipo.';

export const VACIO = {
  palabras: 'Aún no hay palabras. Habla conmigo un rato y yo tomo los apuntes.',
  repaso: 'Nada que repasar. Aprovecha, que no pasa seguido.',
};

export const fraseResumen = (corregidas) => (corregidas ? `Arreglaste ${corregidas} ${corregidas === 1 ? 'frase' : 'frases'} en vivo. Eso no viene en los apuntes.` : delDia(['¡Buen partido! Aquí van las mejores jugadas.', 'Se nos fue el tiempo. Mira todo lo que hiciste.', 'Llego tarde a clase por tu culpa. Valió la pena.']));
export const fraseRepaso = (bien, total) => (bien === total ? 'Todas bien. Me siento contigo en el examen.' : bien * 2 >= total ? 'Más de la mitad. Un repaso más y son todas tuyas.' : 'Hoy ganaron las palabras. Mañana pedimos la revancha.');

/** Zuri con su comentario al lado: cara a la izquierda, globo a la derecha. */
export function comenta(texto, { id, emocion } = {}) {
  const av = crearAvatar('chico', 'zuri');
  if (emocion === 'feliz') av.fija.src = new URL('../modelos/zuri/feliz.webp', import.meta.url).href;
  return h('div', { class: 'comenta', id }, av.el, h('p', {}, texto));
}
