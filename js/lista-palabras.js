// Fase 7C: puerta de las palabras más usadas del inglés (9C: las 2.809, y 600 extras). Las listas y su lógica (palabras-motor.js)
// se cargan la primera vez que hacen falta, para no pesar al abrir la app. En tus datos solo se guarda la palabra y su
// progreso. Si no se pudo cargar, todo sigue con las palabras de tus charlas.
import { db, guardar, norm } from './store.js';

export const TOTAL = 1200; // las primeras: el filtro de nivel de las lecciones
export const EN_LECCIONES = 48; // artículos, pronombres y demás: las enseñan las lecciones y no salen como tarjeta
export const TARJETAS = 2809 - EN_LECCIONES;
const EXTRAS = 600;

let motor = null;
let cargando = null;
export const cargada = () => !!motor;
/** Sin internet la primera vez da false y se vuelve a intentar al entrar otra vez. */
export const cargarLista = () => (cargando ||= import('./palabras-motor.js').then((m) => ((motor = m), true), () => ((cargando = null), false)));

export const deLista = (en) => motor && motor.deLista(en);
export const mismoSentido = (a, b) => !!motor && motor.mismoSentido(a, b);
/** Las que ya dijiste en dos charlas o más: no salen como nuevas. */
export const yaDichas = () => Object.entries(db().dichas || {}).filter(([, n]) => n >= 2).map(([en]) => en);
export const siguientes = (n, tengo) => (motor ? motor.siguientes(n, [...tengo, ...yaDichas()], ((db().pruebas || {}).comprobado || {}).nivel) : []);
/** La siguiente extra de un grupo (motor.extra). Sin la lista cargada solo se sabe si quedan: {}. llevo: cuántas tienes ya. */
export const extra = (tengo, grupo, llevo = 0) => (motor ? motor.extra([...tengo, ...yaDichas()], grupo) : llevo < EXTRAS ? {} : null);
export const raiz = (en) => (motor ? motor.raizDe(en) : norm(en).replace(/^(to|an?|the) /, ''));
export const oida = (texto) => (motor ? motor.oida(texto) : texto);
/** Al terminar una charla: qué palabras de la lista dijiste tú. Nada de esto se pide a internet. */
export async function apuntarDichas(textos) {
  if (!(await cargarLista())) return;
  const d = db();
  d.dichas = d.dichas || {};
  for (const en of motor.dichasEn(textos)) d.dichas[en] = Math.min(9, (d.dichas[en] || 0) + 1);
  guardar();
}
export const cuantasLlevo = (vocabulario) => (motor ? motor.cuantasLlevo(vocabulario) : 0);
export const avance = (vocabulario) => (motor ? motor.avance(vocabulario, yaDichas()) : { n: 0, de: TOTAL, sigue: '', extras: '' });
export const malas = (v) => (motor ? motor.malas(v) : []);
/**
 * Lo que se enseña de una palabra tuya: { en, es, ejemplo, def, clase, tema, enLista, grupo (9C) }.
 * Una de tus charlas que está en la lista usa la definición revisada, salvo que ahí tuviera otro sentido
 * («light»: ligero, y no luz): entonces conserva lo suyo.
 */
export const ver = (v) => (motor && motor.ver(v)) || { en: v.en, es: v.es || '', ejemplo: v.ejemplo || '', def: '', clase: null, tema: null, enLista: false };
