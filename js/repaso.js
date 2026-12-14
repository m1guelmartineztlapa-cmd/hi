// Fase 1.8: repaso espaciado HABLADO de tus errores y de las palabras que el teléfono no te entendió.
// Como las lecciones hechas con tus errores de las apps grandes, pero diciéndolo en voz alta y sin Gemini:
// lo revisa el teléfono. Intervalos: 1, 3, 7 y 14 días; si fallas, vuelve mañana; si aciertas en el
// paso de 14 días, queda «dominado» y ya no se pide (la tutora tampoco lo usa como foco).
import { db, guardar, norm } from './store.js';
import { hoyLocal } from './util.js';
import { INTERVALOS, sumarDias } from './frases.js';

export const MAX_ERRORES = 5;
export const MAX_PALABRAS = 4;

const toca = (x, hoy) => !x.dominado && (!x.proxima || x.proxima <= hoy);

/** Palabras difíciles (del teléfono), una por palabra, la más reciente. */
export function palabrasDificiles() {
  const vistas = new Map();
  for (const p of db().pronunciacion || []) {
    if (!p || !p.palabra || p.origen !== 'telefono') continue;
    vistas.set(norm(p.palabra), p);
  }
  return [...vistas.values()];
}

/** Lo que toca repasar hoy: errores (más repetidos primero) y palabras. */
export function pendientes(hoy = hoyLocal()) {
  const errores = (db().errores || [])
    .filter((e) => e.mejor && e.dijiste && toca(e, hoy))
    .sort((a, b) => (b.veces || 1) - (a.veces || 1) || String(b.ultima).localeCompare(String(a.ultima)))
    .slice(0, MAX_ERRORES)
    .map((e) => ({ tipo: 'error', ref: e, clave: `e:${norm(e.categoria)}|${norm(e.mejor)}`, dijiste: e.dijiste, modelo: e.mejor, pista: e.por_que || '' }));
  const palabras = palabrasDificiles()
    .filter((p) => toca(p, hoy))
    .slice(-MAX_PALABRAS)
    .map((p) => ({ tipo: 'palabra', ref: p, clave: `p:${norm(p.palabra)}`, modelo: p.palabra, pista: p.consejo || '' }));
  return [...errores, ...palabras];
}

/** Apunta el resultado de un ítem. Devuelve {proxima, dominado}. */
export function registrar(item, bien, hoy = hoyLocal()) {
  // Las palabras pueden estar repetidas en la lista: se actualizan todas las entradas de esa palabra.
  const objetivos = item.tipo === 'palabra' ? (db().pronunciacion || []).filter((p) => p.origen === 'telefono' && norm(p.palabra) === norm(item.modelo)) : [item.ref];
  let res = null;
  for (const x of objetivos) {
    const paso = x.pasoRepaso || 0;
    if (bien) {
      // acierto: 3 → 7 → 14 días; acertar cuando ya iba a 14 días = dominado
      if (paso >= INTERVALOS.length - 1) x.dominado = hoy;
      x.pasoRepaso = Math.min(paso + 1, INTERVALOS.length - 1);
      x.repasoBien = (x.repasoBien || 0) + 1;
    } else {
      x.pasoRepaso = 0; // fallo: vuelve mañana
      x.repasoFallos = (x.repasoFallos || 0) + 1;
    }
    x.proxima = sumarDias(hoy, INTERVALOS[x.pasoRepaso]);
    x.ultimoRepaso = hoy;
    res = { proxima: x.dominado ? null : x.proxima, dominado: !!x.dominado };
  }
  guardar();
  return res;
}
