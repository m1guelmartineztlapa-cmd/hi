// Fase 7C: las 1.200 palabras más usadas del inglés, listas para el repaso. El archivo grande (palabras-ngsl.js) se
// descarga la primera vez que hace falta. En tus datos solo se guarda la palabra y su progreso; el significado, la
// definición y el ejemplo se leen de aquí. Si no se pudo cargar, todo sigue con las palabras de tus charlas.
import { norm } from './store.js';
import { barajar } from './lecciones.js';

export const TOTAL = 1200;
export const EN_LECCIONES = 48; // artículos, pronombres y demás: las enseñan las lecciones y no salen como tarjeta
export const TARJETAS = TOTAL - EN_LECCIONES;

let lista = null; // Map palabra → { en, es, clase, tema, def, ejemplo, leccion }
let orden = [];
let parecidas = new Map(); // palabra → Set de las que podrían valer por ella
let cargando = null;

export const cargada = () => !!lista;

export function cargarLista() {
  cargando =
    cargando ||
    import('./palabras-ngsl.js').then(
      ({ FILAS, DE_LECCIONES, PARECIDAS }) => {
        const deLeccion = new Set(DE_LECCIONES.split(' ').map(norm));
        orden = FILAS.trim().split('\n').map((l) => {
          const [en, es, clase, tema, def, ejemplo] = l.split('|');
          return { en, es, clase, tema, def, ejemplo, leccion: deLeccion.has(norm(en)) };
        });
        lista = new Map(orden.map((p) => [norm(p.en), p]));
        parecidas = new Map();
        for (const g of PARECIDAS.trim().split('\n')) {
          const ws = g.split(' ').map(norm);
          for (const w of ws) parecidas.set(w, new Set([...(parecidas.get(w) || []), ...ws]));
        }
        return true;
      },
      () => ((cargando = null), false) // sin internet la primera vez: se vuelve a intentar al entrar otra vez
    );
  return cargando;
}

/** «to improve» o «a house» se buscan por su palabra. */
const raiz = (en) => norm(en).replace(/^(to|a|an|the) (?=[a-z]+$)/, '');
export const deLista = (en) => (lista && (lista.get(norm(en)) || lista.get(raiz(en)))) || null;

const VACIAS = new Set('el la los las un una unos unas de del a en al algo alguien se que con por para lo y o'.split(' '));
const plano = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const claves = (es) => plano(es).split(/[^a-z]+/).filter((w) => w.length > 1 && !VACIAS.has(w)).map((w) => w.replace(/(es|s)$/, '').replace(/[oae]$/, ''));
/** ¿Dicen lo mismo en español? Basta una palabra en común («ahorrar» y «ahorrar, salvar»). */
export const mismoSentido = (a, b) => {
  const van = new Set(claves(a));
  return claves(b).some((w) => van.has(w));
};

/**
 * Lo que se enseña de una palabra tuya: { en, es, ejemplo, def, clase, tema, enLista }.
 * Una de tus charlas que está en la lista usa la definición revisada, salvo que ahí tuviera otro sentido
 * («light»: ligero, y no luz): entonces conserva lo suyo.
 */
export function ver(v) {
  const p = deLista(v.en);
  const usa = p && (v.ngsl || !v.es || mismoSentido(v.es, p.es));
  if (!usa) return { en: v.en, es: v.es || '', ejemplo: v.ejemplo || '', def: '', clase: null, tema: null, enLista: false };
  return { en: v.en, es: v.es || p.es, ejemplo: v.ejemplo && !v.ngsl ? v.ejemplo : p.ejemplo, def: p.def, clase: p.clase, tema: p.tema, enLista: true };
}

/** Las siguientes de la lista, de la más usada a la menos, sin las que ya tienes. */
export function siguientes(n, tengo) {
  if (!lista) return [];
  const van = new Set([...tengo].flatMap((en) => [norm(en), raiz(en)]));
  const out = [];
  for (const p of orden) {
    if (out.length >= n) break;
    if (!p.leccion && !van.has(norm(p.en))) out.push(p);
  }
  return out;
}
/** Cuántas de las 1.200 llevas (en repaso o dominadas). */
export const cuantasLlevo = (vocabulario) => new Set(vocabulario.filter((v) => v && v.en && (v.ngsl || deLista(v.en))).filter((v) => !(deLista(v.en) || {}).leccion).map((v) => raiz(v.en))).size;

const CLASE = { noun: 'n', verb: 'v', adjective: 'adj', adverb: 'adv' };
/** Clase de una palabra de tus charlas: la de su ficha o, si no tiene, la que parece por su español. */
const claseDe = (v) => v.clase && (CLASE[v.clase] || v.clase) || (/^[a-záéíóúñ]+[aei]r(se)?\b/i.test(v.es || '') ? 'v' : 'n');

/**
 * Las dos opciones equivocadas de una palabra: de la misma clase, a ser posible del mismo tema, y con otro significado.
 * Siempre las mismas para cada palabra: así las que ves son las que se revisaron.
 */
export function malas(v) {
  if (!lista) return [];
  const p = v.enLista ? deLista(v.en) : null;
  const clase = p ? p.clase : claseDe(v);
  const cerca = parecidas.get(p ? norm(p.en) : raiz(v.en)) || new Set();
  const sirve = (x) => x.clase === clase && norm(x.en) !== norm(v.en) && !cerca.has(norm(x.en)) && !mismoSentido(x.es, v.es) && !(x.leccion && !/^(prep|conj|pron|det|num)$/.test(clase));
  const todas = barajar(orden.filter(sirve), `malas ${v.en}`);
  const tema = p ? p.tema : v.tema;
  const out = [];
  for (const x of [...todas.filter((x) => tema && x.tema === tema), ...todas]) {
    if (out.length === 2) break;
    // Tampoco pueden parecerse entre sí: dos casi iguales se descartan solas.
    if (out.some((y) => y.en === x.en || (parecidas.get(norm(y.en)) || new Set()).has(norm(x.en)) || mismoSentido(y.es, x.es))) continue;
    out.push(x);
  }
  return out.map((x) => ({ en: x.en, es: x.es }));
}
