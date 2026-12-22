// Fase 5: lo que comenta la anfitriona (Zuri) fuera de las charlas: en Inicio, Progreso, Lecciones, la celebración y los vacíos.
// Frases propias, escritas para «hi»: humor seco, sobre la situación o sobre sí misma, nunca sobre ti. 0 peticiones.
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
  madrugada: ['A esta hora solo estamos tú, yo y los camioneros.', 'Turno de noche. Yo pongo la música, tú el inglés.'],
  nada: ['Estamos al aire. Cuando quieras, yo no tengo prisa.', 'Micrófono abierto. Impresióname, pero despacio.', 'Guardé un hueco entre dos canciones viejas. Es tuyo.', 'Hoy no hay invitados. Bueno, estás tú.'],
  medias: ['Buen arranque. Mi oreja izquierda se movió.', 'Vamos por la mitad del programa. No me dejes sola.', 'Ibas bien. Sospechosamente bien.'],
  lista: ['Meta cumplida. Estoy eufórica. Esta es mi cara eufórica.', 'Hoy ya cumpliste. Puedo volver a mis discos.', 'Listo por hoy. Si te quedas, pongo otra canción.'],
};

/** Frase de Inicio según la hora y lo que llevas hoy. */
export function fraseInicio(id, { min, meta }, hora = new Date().getHours()) {
  const b = id === 'zuri' ? ZURI : EVA;
  if (min >= meta) return delDia(b.lista);
  if (b.madrugada && hora < 5) return delDia(b.madrugada);
  return delDia(min ? b.medias : b.nada);
}

export function fraseRacha(racha, record) {
  if (!racha) return delDia(['Racha en cero. Las cebras también empezamos sin rayas.', 'Cero días. Lo bueno: hoy ya puede ser uno.']);
  if (racha === 1) return 'Un día. Toda leyenda de la radio empezó con uno.';
  if (racha >= record && racha > 2) return `${racha} días y es tu récord. Lo anuncio al aire, sin gritar.`;
  if (racha < 7) return `${racha} días seguidos. Voy a fingir que no me emociona.`;
  return delDia([`${racha} días. Ya eres parte de la programación.`, `${racha} días seguidos. Ni el autobús es tan puntual.`]);
}

export function fraseLecciones(hechas, total) {
  if (hechas >= total) return 'Terminaste todo. Yo aún no termino de ordenar los discos.';
  if (!hechas) return 'La primera es corta. Como mi paciencia con los ascensores.';
  return delDia([`${hechas} de ${total}. Una por día y ni lo notas.`, 'Una lección, una canción. Ese es el trato.', 'Paso a paso. Yo crucé una sabana así. Bueno, un estacionamiento.']);
}

export const fraseCelebra = (racha) =>
  racha > 1 ? delDia(['Aplauso lento. Del bueno.', 'Interrumpo la música para decirlo: bien hecho.', 'Lo voy a contar en la radio. A las tres de la mañana, pero lo cuento.']) : 'Primer día cumplido. Guardo la grabación.';

export const VACIO = {
  palabras: 'Aún no hay palabras. Habla conmigo un rato y las voy apuntando.',
  repaso: 'Nada que repasar. Disfruta el silencio, dura poco.',
};

export const fraseResumen = (corregidas) => (corregidas ? `Arreglaste ${corregidas} ${corregidas === 1 ? 'frase' : 'frases'} al vuelo. Mis rayas aprueban.` : delDia(['Buen programa. Mis camioneros habrían llamado.', 'Se acabó la cinta. Aquí va lo que apunté.', 'Fin de la transmisión. Lo hiciste con más calma que yo.']));
export const fraseRepaso = (bien, total) => (bien === total ? 'Todas bien. Voy a tener que buscar otro trabajo.' : bien * 2 >= total ? 'Más de la mitad. Así se hacen los clásicos: repitiendo.' : 'Hoy costó. Mañana la misma canción suena mejor.');

/** Zuri con su comentario al lado: cara a la izquierda, globo a la derecha. */
export function comenta(texto, { id, emocion } = {}) {
  const av = crearAvatar('chico', 'zuri');
  if (emocion === 'feliz') av.fija.src = new URL('../modelos/zuri/feliz.webp', import.meta.url).href;
  return h('div', { class: 'comenta', id }, av.el, h('p', {}, texto));
}
