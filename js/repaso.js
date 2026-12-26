// Fase 1.8: repaso espaciado HABLADO de tus errores y de las palabras que el teléfono no te entendió.
// Como las lecciones hechas con tus errores de las apps grandes, pero diciéndolo en voz alta y sin Gemini:
// lo revisa el teléfono. Intervalos: 1, 3, 7 y 14 días; si fallas, vuelve mañana; si aciertas en el
// paso de 14 días, queda «dominado» y ya no se pide (la tutora tampoco lo usa como foco).
// Fase 3A: también tu vocabulario (db().vocabulario): ves la palabra en español (y el ejemplo con hueco) y la dices
// en inglés. Mismos intervalos y «dominada» al acertar en el de 14 días. Límite diario para que no se haga eterno.
// Fase 7C: cuando no quedan nuevas de tus charlas, entran las más usadas del inglés (lista-palabras.js).
import { db, guardar, norm } from './store.js';
import { hoyLocal } from './util.js';
import { INTERVALOS, sumarDias } from './frases.js';
import { metaMinutos } from './meta.js';
import * as palabras from './lista-palabras.js';
import { soloPalabras } from './nivel.js';

export const MAX_ERRORES = 5;
export const MAX_PALABRAS = 4;
// Fase 7C: el tope de tarjetas de palabras sube con tu meta (una por minuto, de 6 a 30) y las nuevas son la cuarta parte, 5 como
// mucho. Con 6 al día, en 240 días solo se veían unas 180 palabras; con 20, unas 560, en 3 o 4 minutos diarios.
export const topeVocab = (min = metaMinutos()) => Math.min(30, Math.max(6, min));
// Fase 9B: si para el examen solo te faltan palabras, 8 en vez de 5, con el mismo tope.
export const nuevasAlDia = (min = metaMinutos(), mas = soloPalabras()) => Math.min(mas ? 8 : 5, Math.floor(topeVocab(min) / (mas ? 2.5 : 4)));
export const RONDA = 15; // en voz alta, de 15 en 15: si quedan más, se ofrece otra ronda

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

/** Por qué letra empieza: «b____»; en una expresión, cada palabra: «g____ u____». */
export const inicial = (en) => en.replace(/[^\s]{2,}/g, (w) => `${w[0]}____`);
export const esExpresion = (item) => (item.datos || {}).grupo === 'expr';

/** El ejemplo con la palabra tapada («I relax on the ____.»); vacío si el ejemplo no la contiene (no la regala). */
export function ejemploConHueco(ejemplo, en) {
  const e = String(ejemplo || '');
  const w = String(en || '').trim();
  if (!e || !w) return '';
  const esc = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`\\b${esc}\\b`, 'i');
  return re.test(e) ? e.replace(re, '____') : '';
}

const itemVocab = (v, practica = false) => {
  const p = palabras.ver(v);
  return {
    tipo: 'vocab',
    ref: v,
    clave: `v:${norm(v.en)}`,
    modelo: v.en,
    es: p.es,
    frase: p.ejemplo,
    ejemplo: ejemploConHueco(p.ejemplo, v.en),
    def: p.def,
    enLista: p.enLista,
    datos: p,
    nueva: !v.ultimoRepaso && !practica, // primero se presenta y después se pregunta
    pista: '',
    practica, // «Repasar todas»: una palabra que aún no toca se practica sin cambiar su fecha
  };
};

/** Tus palabras guardadas que aún no repasas, las más antiguas primero. */
const nuevasTuyas = (lista) => lista.filter((v) => !v.ultimoRepaso && !v.extra).sort((a, b) => faltan().includes(raiz(b.en)) - faltan().includes(raiz(a.en)) || String(a.fecha).localeCompare(String(b.fecha)));

/** Fase 9B: las que no conocías en la prueba de palabras y aún no tienes. */
const faltan = () => ((db().pruebas || {}).palabras || {}).faltan || [];
const { raiz } = palabras;
function sinConocer(tengo) {
  const van = new Set(tengo.map(raiz));
  return faltan().filter((en) => !van.has(en));
}

/** Las que vuelven hoy, la más atrasada primero. */
const queVuelven = (l, hoy) => l.filter((v) => !v.dominado && v.ultimoRepaso && v.ultimoRepaso !== hoy && toca(v, hoy)).sort((a, b) => String(a.proxima).localeCompare(String(b.proxima)));

/**
 * Fase 9C: las extras tienen su propio hueco al día, para no frenar la lista: [tarjetas, nuevas]. Con meta de 20 minutos o más, 12 y dos nuevas, una de vida
 * diaria y una expresión; con menos, la mitad del tope y una, alternando. Si para el examen solo faltan palabras, no salen nuevas: solo vuelven.
 */
export const extrasAlDia = () => [topeVocab() < 20 ? Math.ceil(topeVocab() / 2) : 12, soloPalabras() ? 0 : topeVocab() < 20 ? 1 : 2];
function extrasDeHoy(todas, tengo, hoy) {
  const [tope, cuantas] = extrasAlDia();
  const llevo = todas.filter((v) => v.extra);
  const queda = Math.max(0, tope - llevo.filter((v) => v.ultimoRepaso === hoy).length);
  const vuelven = queVuelven(llevo, hoy).slice(0, queda);
  const deHoy = llevo.filter((v) => v.primerRepaso === hoy);
  const caben = Math.min(cuantas - deHoy.length, queda - vuelven.length);
  const nuevas = [];
  for (const g of cuantas < 2 && (llevo.at(-1) || {}).extra === 'diario' ? ['expr', 'diario'] : ['diario', 'expr']) {
    if (nuevas.length >= caben || deHoy.some((v) => v.extra === g)) continue;
    // Primero la que viste sin contestar.
    const x = llevo.find((v) => v.extra === g && !v.ultimoRepaso && !v.dominado) || palabras.extra([...tengo, ...nuevas.map((y) => y.en || '')], g, llevo.length);
    if (x) nuevas.push(x);
  }
  return { vuelven, nuevas };
}

/**
 * Reparto del día: las que vuelven primero; con lo que quede del tope, las que no conocías en la prueba de palabras, las nuevas de tus
 * charlas y luego las de la lista. Aparte, las extras.
 */
function repartoVocab(hoy) {
  const todas = (db().vocabulario || []).filter((v) => v && v.en);
  const lista = todas.filter((v) => !v.extra);
  const hechasHoy = lista.filter((v) => v.ultimoRepaso === hoy).length;
  const nuevasHoy = lista.filter((v) => v.primerRepaso === hoy).length;
  const quedan = Math.max(0, topeVocab() - hechasHoy);
  const vuelven = queVuelven(lista, hoy).slice(0, quedan);
  const cupo = Math.min(quedan - vuelven.length, Math.max(0, nuevasAlDia() - nuevasHoy));
  const tengo = todas.map((v) => v.en);
  const primero = sinConocer(tengo).slice(0, cupo);
  const tuyas = nuevasTuyas(lista.filter((v) => !v.dominado)).slice(0, cupo - primero.length);
  const deLista = Math.min(cupo - primero.length - tuyas.length, Math.max(0, palabras.TARJETAS - primero.length - todas.filter((v) => v.ngsl).length));
  return { vuelven, primero, tuyas, deLista, tengo, extras: extrasDeHoy(todas, tengo, hoy) };
}

/**
 * Palabras que tocan hoy, dentro del tope. Las repasadas hoy ya cuentan para él.
 * todas = true: «Repasar todas» (todas menos las dominadas, sin límite; las que no tocan no cambian su fecha).
 */
export function vocabPendiente(hoy = hoyLocal(), { todas = false } = {}) {
  if (todas) {
    const lista = (db().vocabulario || []).filter((v) => v && v.en && !v.dominado);
    const tocan = lista.filter((v) => toca(v, hoy)).sort((a, b) => String(a.proxima || a.fecha).localeCompare(String(b.proxima || b.fecha)));
    const resto = lista.filter((v) => !toca(v, hoy));
    return [...tocan.map((v) => itemVocab(v)), ...resto.map((v) => itemVocab(v, true))];
  }
  const { vuelven, primero, tuyas, deLista, tengo, extras } = repartoVocab(hoy);
  // Las de la lista no se guardan hasta que las ves.
  const nueva = (en) => ({ en, ngsl: 1 });
  return [...vuelven, ...extras.vuelven, ...(palabras.cargada() ? primero : []).map(nueva), ...tuyas, ...palabras.siguientes(deLista, [...tengo, ...primero]).map((p) => nueva(p.en)), ...extras.nuevas.filter((x) => x.en)].map((v) => itemVocab(v));
}

/** Otra palabra nueva, cuando dices «Ya la sé» y aciertas. fuera: las que ya salieron en esta sesión. grupo: si era una extra, otra de las suyas. */
export function otraNueva(fuera = [], grupo = null) {
  const van = new Set(fuera.map(norm));
  const todas = (db().vocabulario || []).filter((v) => v && v.en);
  const tengo = [...todas.map((v) => v.en), ...fuera];
  if (grupo) {
    const x = palabras.extra(tengo, grupo);
    return x && x.en ? itemVocab(x) : null;
  }
  const [en] = palabras.cargada() ? sinConocer(tengo) : [];
  if (en) return itemVocab({ en, ngsl: 1 });
  const tuya = nuevasTuyas(todas.filter((v) => !v.dominado && !van.has(norm(v.en))))[0];
  if (tuya) return itemVocab(tuya);
  const [p] = palabras.siguientes(1, tengo);
  return p ? itemVocab({ en: p.en, ngsl: 1 }) : null;
}

/** La palabra de la lista entra en tus datos al verla: solo la palabra, su fecha y su progreso. */
export function guardarNueva(item, hoy = hoyLocal()) {
  const lista = (db().vocabulario = db().vocabulario || []);
  const ya = lista.find((v) => v && norm(v.en) === norm(item.modelo));
  if (!ya) {
    item.ref.fecha = hoy;
    item.ref.usada = 0;
    lista.push(item.ref);
    guardar();
  }
  return ya || item.ref;
}

/** «Ya la sé» y acertaste: queda dominada. No es una de las nuevas del día ni gasta tope. */
export function yaLaSabe(item, hoy = hoyLocal()) {
  const v = guardarNueva(item, hoy);
  v.dominado = v.sabida = hoy;
  guardar();
  return v;
}

/** Lo que toca repasar hoy: errores (más repetidos primero), palabras difíciles y tu vocabulario. */
export function pendientes(hoy = hoyLocal(), { conVocab = true } = {}) {
  const errores = (db().errores || [])
    .filter((e) => e.mejor && e.dijiste && toca(e, hoy))
    .sort((a, b) => (b.veces || 1) - (a.veces || 1) || String(b.ultima).localeCompare(String(a.ultima)))
    .slice(0, MAX_ERRORES)
    .map((e) => ({ tipo: 'error', ref: e, clave: `e:${norm(e.categoria)}|${norm(e.mejor)}`, dijiste: e.dijiste, modelo: e.mejor, pista: e.por_que || '' }));
  const dificiles = palabrasDificiles()
    .filter((p) => toca(p, hoy))
    .slice(-MAX_PALABRAS)
    .map((p) => ({ tipo: 'palabra', ref: p, clave: `p:${norm(p.palabra)}`, modelo: p.palabra, pista: p.consejo || '' }));
  return [...errores, ...dificiles, ...(conVocab ? vocabPendiente(hoy) : [])];
}

/** Cuántas cosas tocan hoy (sin necesitar la lista de palabras cargada: lo usa la rutina al abrir Inicio). */
export function cuantosPendientes(hoy = hoyLocal()) {
  const { vuelven, primero, tuyas, deLista, extras } = repartoVocab(hoy);
  return pendientes(hoy, { conVocab: false }).length + vuelven.length + primero.length + tuyas.length + deLista + extras.vuelven.length + extras.nuevas.length;
}

/** Apunta el resultado de un ítem. Devuelve {proxima, dominado}. */
export function registrar(item, bien, hoy = hoyLocal()) {
  if (item.tipo === 'vocab') guardarNueva(item, hoy);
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
