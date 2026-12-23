// Fase 1.8: repaso espaciado HABLADO de tus errores y de las palabras que el teléfono no te entendió.
// Como las lecciones hechas con tus errores de las apps grandes, pero diciéndolo en voz alta y sin Gemini:
// lo revisa el teléfono. Intervalos: 1, 3, 7 y 14 días; si fallas, vuelve mañana; si aciertas en el
// paso de 14 días, queda «dominado» y ya no se pide (la tutora tampoco lo usa como foco).
// Fase 3A: también tu vocabulario (db().vocabulario): ves la palabra en español (y el ejemplo con hueco) y la dices
// en inglés. Mismos intervalos y «dominada» al acertar en el de 14 días. Límite diario para que no se haga eterno.
import { db, guardar, norm } from './store.js';
import { hoyLocal } from './util.js';
import { INTERVALOS, sumarDias } from './frases.js';

export const MAX_ERRORES = 5;
export const MAX_PALABRAS = 4;
// Fase 3A (decidido por Claude): como mucho 6 palabras de tu vocabulario al día, y de ellas como mucho 3 nuevas.
// Con 5 errores + 4 palabras difíciles + 6 de vocabulario, la ronda más larga son 15 ítems (≈ 4-5 min).
export const MAX_VOCAB = 6;
export const MAX_VOCAB_NUEVAS = 3;

const toca = (x, hoy) => !x.dominado && (!x.proxima || x.proxima <= hoy);

/** Palabras difíciles (del teléfono), una por palabra, la más reciente. */
export function palabrasDificiles() {
  const vistas = new Map();
  for (const p of db().pronunciacion || []) {
    if (!p || !p.palabra || p.origen !== 'telefono') continue;
    vistas.delete(norm(p.palabra)); // si vuelve a salir, pasa al final: «las más recientes» lo son de verdad
    vistas.set(norm(p.palabra), p);
  }
  return [...vistas.values()];
}

// ---------- Fase 3A: vocabulario ----------
/** 'nueva' (aún no la repasas), 'repaso' (en repaso espaciado) o 'dominada'. */
export function estadoPalabra(v) {
  if (v.dominado) return 'dominada';
  if (v.ultimoRepaso) return 'repaso';
  return 'nueva';
}

/** El ejemplo con la palabra tapada («I relax on the ____.»); vacío si el ejemplo no la contiene (no la regala). */
export function ejemploConHueco(ejemplo, en) {
  const e = String(ejemplo || '');
  const w = String(en || '').trim();
  if (!e || !w) return '';
  const esc = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`\\b${esc}\\b`, 'i');
  return re.test(e) ? e.replace(re, '____') : '';
}

const itemVocab = (v, practica = false) => ({
  tipo: 'vocab',
  ref: v,
  clave: `v:${norm(v.en)}`,
  modelo: v.en,
  es: v.es || '',
  ejemplo: ejemploConHueco(v.ejemplo, v.en),
  pista: '',
  practica, // «Repasar todas»: una palabra que aún no toca se practica sin cambiar su fecha
});

/**
 * Palabras de tu vocabulario que tocan hoy, con el límite diario: primero las que vuelven (las más atrasadas),
 * luego las nuevas (las más antiguas). Las repasadas hoy ya cuentan para el límite.
 * todas = true: «Repasar todas» (todas menos las dominadas, sin límite; las que no tocan no cambian su fecha).
 */
export function vocabPendiente(hoy = hoyLocal(), { todas = false } = {}) {
  const lista = (db().vocabulario || []).filter((v) => v && v.en && !v.dominado);
  if (todas) {
    const tocan = lista.filter((v) => toca(v, hoy)).sort((a, b) => String(a.proxima || a.fecha).localeCompare(String(b.proxima || b.fecha)));
    const resto = lista.filter((v) => !toca(v, hoy));
    return [...tocan.map((v) => itemVocab(v)), ...resto.map((v) => itemVocab(v, true))];
  }
  const todasLista = db().vocabulario || [];
  const hechasHoy = todasLista.filter((v) => v.ultimoRepaso === hoy).length;
  const nuevasHoy = todasLista.filter((v) => v.primerRepaso === hoy).length;
  let quedan = Math.max(0, MAX_VOCAB - hechasHoy);
  const vuelven = lista.filter((v) => v.ultimoRepaso && v.ultimoRepaso !== hoy && toca(v, hoy)).sort((a, b) => String(a.proxima).localeCompare(String(b.proxima)));
  const nuevas = lista.filter((v) => !v.ultimoRepaso).sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)));
  const out = vuelven.slice(0, quedan);
  quedan -= out.length;
  out.push(...nuevas.slice(0, Math.min(quedan, Math.max(0, MAX_VOCAB_NUEVAS - nuevasHoy))));
  return out.map((v) => itemVocab(v));
}

/** Lo que toca repasar hoy: errores (más repetidos primero), palabras difíciles y tu vocabulario. */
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
  return [...errores, ...palabras, ...vocabPendiente(hoy)];
}

/** Apunta el resultado de un ítem. Devuelve {proxima, dominado}. */
export function registrar(item, bien, hoy = hoyLocal()) {
  // Las palabras pueden estar repetidas en la lista: se actualizan todas las entradas de esa palabra.
  const objetivos =
    item.tipo === 'palabra'
      ? (db().pronunciacion || []).filter((p) => p.origen === 'telefono' && norm(p.palabra) === norm(item.modelo))
      : item.tipo === 'vocab'
        ? (db().vocabulario || []).filter((v) => norm(v.en) === norm(item.modelo))
        : [item.ref];
  let res = null;
  for (const x of objetivos) {
    if (item.tipo === 'vocab') {
      x.vecesRepaso = (x.vecesRepaso || 0) + 1;
      if (item.practica) {
        // «Repasar todas»: practicar una palabra que aún no toca no adelanta ni atrasa su repaso.
        x.practicada = hoy;
        res = { proxima: x.proxima || null, dominado: !!x.dominado, practica: true };
        continue;
      }
      if (!x.primerRepaso) x.primerRepaso = hoy;
    }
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
