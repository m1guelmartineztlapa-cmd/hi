// Fase 1.5: qué tutora habla: Eva (cálida) o Sabrina (zorra con antifaz y humor seco). La elección se guarda en Ajustes.
import { db, guardar } from './store.js';
import * as eva from './eva.js';
import * as sabrina from './sabrina.js';

export const TUTORAS = { eva, sabrina };
export const LISTA = [eva, sabrina];

export const tutoraId = () => (db().ajustes.tutora === 'sabrina' ? 'sabrina' : 'eva');
/** El módulo de la tutora (nombre, personalidad, banco de frases). */
export const tutora = (id = tutoraId()) => TUTORAS[id] || eva;

export function elegirTutora(id) {
  if (!TUTORAS[id]) return;
  db().ajustes.tutora = id;
  guardar();
}

/** Frase al azar de un banco, sin repetir la última que salió de ese mismo banco. */
const ultimas = new Map();
export function frase(id, tipo, nivel) {
  const t = tutora(id);
  const banco = t.BANCO.normal;
  let lista = banco[tipo];
  if (nivel) lista = lista[nivel] || lista.almost;
  const clave = `${id}|${tipo}|${nivel || ''}`;
  const opciones = lista.length > 1 ? lista.filter((x) => x !== ultimas.get(clave)) : lista;
  const f = opciones[Math.floor(Math.random() * opciones.length)];
  ultimas.set(clave, f);
  return f;
}
