// La meta diaria de minutos (fase 2A: de 5 a 60, en pasos de 5). Aparte para que la use quien la necesite sin cargar la rutina.
import { db } from './store.js';

export const METAS = Array.from({ length: 12 }, (_, i) => (i + 1) * 5);
export const META_POR_DEFECTO = 20; // lo que pediste: 20 minutos al día (decidido por Claude como valor inicial)
export const metaMinutos = () => {
  const v = Number(db().ajustes.metaMinutos);
  return METAS.includes(v) ? v : META_POR_DEFECTO;
};
