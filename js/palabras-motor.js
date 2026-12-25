// Fase 7C: cómo se usa la lista de palabras (buscar, elegir las siguientes, opciones equivocadas).
// Se carga junto con ella, solo al usarla: la puerta de entrada es lista-palabras.js.
// Fase 9C: cuatro grupos. Las 1.200 primeras de la NGSL, que además son el filtro de nivel de las lecciones (deLista); el «resto»
// de la NGSL, hasta la 2.809; y las extras, que salen una al día y no cuentan para la lista: 300 de la vida diaria y 300 expresiones.
import { norm } from './store.js';
import { barajar } from './lecciones.js';
import { formas } from './aprendizaje.js';
import { idiomaDe, frasesDe } from './idioma.js';
import { FILAS, DE_LECCIONES, PARECIDAS } from './palabras-ngsl.js';
import { FILAS_2 } from './palabras-ngsl-2.js';
import { DIARIO, EXPRESIONES, PARECIDAS_2 } from './palabras-diario.js';

const deLeccion = new Set(DE_LECCIONES.split(' ').map(norm));
const leer = (filas, grupo) => filas.trim().split('\n').map((l) => {
  const [en, es, clase, tema, def, ejemplo] = l.split('|');
  return { en, es, clase, tema, def, ejemplo, leccion: !grupo && deLeccion.has(norm(en)), ...(grupo && { grupo }) };
});
const orden = leer(FILAS); // las 1.200 primeras: sin `grupo`
const resto = leer(FILAS_2, 'resto');
const EXTRAS = { diario: leer(DIARIO, 'diario'), expr: leer(EXPRESIONES, 'expr') };
const lista = new Map(orden.map((p) => [norm(p.en), p]));
/** Una palabra como se guarda en la lista: apóstrofo recto y «t-shirt» con su guion. */
const llave = (en) => norm(en).replace(/[’‘`´]/g, "'").replace(/\s+/g, ' ').replace(/^t ?shirt$/, 't-shirt');
const nuevas = new Map([...resto, ...EXTRAS.diario, ...EXTRAS.expr].map((p) => [llave(p.en), p]));

const agrupar = (mapa, grupos, corte) => {
  for (const g of grupos.trim().split('\n')) {
    const ws = g.split(corte).map(norm);
    for (const w of ws) mapa.set(w, new Set([...(mapa.get(w) || []), ...ws]));
  }
  return mapa;
};
const parecidas = agrupar(new Map(), PARECIDAS, ' '); // palabra → Set de las que podrían valer por ella
const parecidas2 = agrupar(new Map(parecidas), PARECIDAS_2, ','); // las de las fichas nuevas; las 1.200 siguen con las suyas

/** «to improve» o «a house» se buscan por su palabra. */
const raiz = (en) => norm(en).replace(/^(to|a|an|the) (?=[a-z]+$)/, '');
/** ¿Está entre las 1.200 primeras? Es el filtro de nivel de las lecciones: no crece con las listas nuevas. */
export const deLista = (en) => lista.get(norm(en)) || lista.get(raiz(en)) || null;
/** Todas las fichas que puede tener una palabra. Una expresión se busca primero entera: «a few» no es «few». */
const fichas = (en) => [nuevas.get(llave(en)), deLista(en), nuevas.get(llave(en).replace(/^(to|an?|the) /, ''))].filter(Boolean);
/** Por qué nombres se reconoce que ya la tienes. */
const nombres = (en) => (nuevas.has(llave(en)) ? [llave(en)] : [norm(en), raiz(en), llave(en).replace(/^(to|an?|the) /, '')]);
/** Lo mismo para una sola: la usa repaso.js. */
export const raizDe = (en) => (nuevas.has(llave(en)) ? llave(en) : norm(en).replace(/^(to|an?|the) /, ''));

const VACIAS = new Set('el la los las un una unos unas de del a en al algo alguien se que con por para lo y o'.split(' '));
const plano = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const claves = (es) => plano(es).split(/[^a-z]+/).filter((w) => w.length > 1 && !VACIAS.has(w)).map((w) => w.replace(/(es|s)$/, '').replace(/[oae]$/, ''));
/** ¿Dicen lo mismo en español? Basta una palabra en común («ahorrar» y «ahorrar, salvar»). */
export const mismoSentido = (a, b) => {
  const van = new Set(claves(a));
  return claves(b).some((w) => van.has(w));
};

/** Para las fichas nuevas, además, «despertarse» es «despertar». */
const sinSe = (es) => String(es).replace(/([aeií]r)se\b/gi, '$1');
const mismo = (a, b) => mismoSentido(a, b) || mismoSentido(sinSe(a), sinSe(b));

/** Lo que las listas saben de una palabra tuya, o null si no está o si ahí tenía otro sentido. */
export function ver(v) {
  const p = fichas(v.en).find((x) => v.ngsl || v.extra || !v.es || (x.grupo ? mismo : mismoSentido)(v.es, x.es));
  return p ? { en: v.en, es: v.es || p.es, ejemplo: v.ejemplo && !v.ngsl ? v.ejemplo : p.ejemplo, def: p.def, clase: p.clase, tema: p.tema, enLista: true, ...(p.grupo && { grupo: p.grupo }) } : null;
}

// Fase 7D: con un nivel comprobado no se empieza por «say» y «go». Las que se saltan no se pierden: sale una de cada cinco.
// Fase 9C: primero las 1.200 y, al acabarlas, el resto. Desde B1 cuentan todas juntas.
const EMPIEZA = { A1: 250, A2: 600, B1: 1400, B2: 1900 };
/** Las siguientes de la lista, de la más usada a la menos, sin las que ya tienes. nivel: el comprobado, si lo hay. */
export function siguientes(n, tengo, nivel = null) {
  const van = new Set([...tengo].flatMap(nombres));
  const desde = EMPIEZA[nivel] || 0;
  if (desde > orden.length) return tomar([...orden, ...resto], n, van, desde);
  const out = tomar(orden, n, van, desde);
  return out.length < n ? [...out, ...tomar(resto, n - out.length, van)] : out;
}
function tomar(de, n, van, desde = 0) {
  const faltan = [[], []]; // [las de tu nivel, las de antes]
  let llevas = 0;
  de.forEach((p, i) => (p.leccion ? 0 : van.has(norm(p.en)) ? llevas++ : faltan[i < desde ? 1 : 0].push(p)));
  const out = [];
  while (out.length < n && (faltan[0].length || faltan[1].length)) {
    const [una, otra] = (llevas + out.length) % 5 === 4 ? [faltan[1], faltan[0]] : faltan;
    out.push((una.length ? una : otra).shift());
  }
  return out;
}

/**
 * La extra que toca: { en, extra: 'diario' | 'expr' } o null si no quedan. llevo: las extras que ya tienes, de la más vieja a la última.
 * Se alternan, empezando por vida diaria; si la de hoy ya la sabías, la otra es del mismo grupo.
 */
export function extra(tengo, llevo, hoy, grupo = null) {
  const van = new Set([...tengo].flatMap(nombres));
  const u = llevo.at(-1);
  const g = grupo || (!u ? 'diario' : (u.extra === 'expr') === (u.fecha === hoy) ? 'expr' : 'diario');
  for (const x of [g, g === 'expr' ? 'diario' : 'expr']) {
    const p = EXTRAS[x].find((y) => !van.has(llave(y.en)));
    if (p) return { en: p.en, extra: x };
  }
  return null;
}

// Pasados irregulares de la lista: «went» cuenta como «go».
const IRREGULARES = 'went:go gone:go said:say got:get gotten:get made:make knew:know known:know thought:think took:take taken:take saw:see seen:see came:come wanted:want gave:give given:give found:find told:tell felt:feel became:become left:leave brought:bring began:begin begun:begin kept:keep held:hold wrote:write written:write stood:stand heard:hear meant:mean met:meet ran:run paid:pay sat:sit spoke:speak spoken:speak led:lead grew:grow grown:grow lost:lose fell:fall fallen:fall sent:send built:build understood:understand drew:draw broke:break broken:break spent:spend rose:rise drove:drive driven:drive bought:buy wore:wear worn:wear chose:choose chosen:choose ate:eat eaten:eat slept:sleep taught:teach caught:catch won:win sold:sell drank:drink sang:sing flew:fly forgot:forget forgotten:forget woke:wake men:man women:woman children:child people:people feet:foot better:good best:good worse:bad worst:bad';
// Y los de las fichas nuevas (fase 9C).
const IRREGULARES_2 = 'swam:swim swum:swim stole:steal stolen:steal froze:freeze hid:hide hidden:hide bit:bite bitten:bite blew:blow blown:blow shook:shake shaken:shake tore:tear torn:tear dug:dig spun:spin swung:swing swept:sweep swore:swear sworn:swear bent:bend lent:lend arose:arise arisen:arise overcame:overcome withdrew:withdraw withdrawn:withdraw undertook:undertake undertaken:undertake underwent:undergo bred:breed fed:feed wept:weep knives:knife shelves:shelf teeth:tooth mice:mouse wives:wife';
const TER = 'did:do done:do does:do has:have had:have threw:throw thrown:throw hung:hang woken:wake came:come';
// «wound» ya es el pasado de «wind», una de las 1.200; «being» no es «bee» ni «his» es «hi». Dichas en una charla, no se apuntan.
const DUDOSAS = new Set(['wound', 'being', 'his']);

// Una expresión cuenta con el verbo en cualquiera de sus formas («got up») y con cualquier dueño («do my best»).
const VERBO = /^(be|catch|change|do|feel|get|go|have|keep|make|pay|save|spend|take|waste)$/;
const SER = "(?:be|am|is|are|was|were|been|being|\\w+'(?:m|re|s))";
// Estas también son otra cosa: «what kind of music», «do you know», «I see a dog».
const OJO = {
  'kind of': '(?<!\\b(?:what|which|a|an|this|that|the|some|any|every|each|same|different|another|new|favorite) )kind of', 'sort of': '(?<!\\b(?:what|which|a|an|this|that|the|some|any|every|each|same|different|another|new|favorite) )sort of',
  'you know': '(?<![^,] )you know(?=,|$)|, you know', 'i see': '\\bi see(?=[,.!?]|$)', 'i mean': '(?<!what )i mean', 'as well': 'as well(?! as)', 'for good': 'for good(?=[,.!?]|$)', 'at all': 'at all(?! (?:the|times))',
  'be right': `${SER} right(?! (?:back|there|here|now|away|next|on|in|at|after|before))`, 'would rather': "(?:would|\\w+'d) rather", 'had better': "(?:had|\\w+'d) better", 'go on': '(?:go|goes|went|gone|going) on(?! (?:a|an|the|my|vacation|holiday|foot))',
};
let patrones = null;
const irreg = {};
for (const x of `${IRREGULARES} ${TER}`.split(' ')) { const [f, en] = x.split(':'); (irreg[en] = irreg[en] || []).push(f); }
/** Cómo se reconoce una expresión en un texto en minúsculas. También lo usa plan/fuentes/usadas/medir-expresiones.mjs para contarlas. */
export function patronDe(p) {
  const en = llave(p.en);
  const [uno, ...mas] = en.split(' ');
  const verbo = uno === 'be' ? SER : p.clase === 'vp' || (VERBO.test(uno) && mas.length) ? `(?:${[...formas(uno), ...(irreg[uno] || [])].join('|')})` : uno;
  const t = OJO[en] || [verbo, ...mas].join(' ').replace(/ (?:your|my)(?= )/, ' (?:my|your|his|her|our|their)').replace(/ myself$/, ' (?:my|your|him|her|our|them)sel(?:f|ves)');
  return new RegExp(`(?<![\\w'])(?:${t})(?![\\w'])`);
}

let deForma = null;
/** Las palabras de las listas que hay en lo que dijiste en inglés, en cualquiera de sus formas, y las expresiones. */
export function dichasEn(textos) {
  if (!deForma) {
    const utiles = orden.filter((p) => !p.leccion);
    deForma = new Map(utiles.map((p) => [norm(p.en), p.en]));
    for (const x of IRREGULARES.split(' ')) { const [f, en] = x.split(':'); if (!deForma.has(f) && lista.has(en)) deForma.set(f, lista.get(en).en); }
    for (const p of utiles) for (const f of formas(norm(p.en))) if (!deForma.has(f)) deForma.set(f, p.en);
    // Lo que ya se reconocía sigue igual: «left» es «leave» aunque ahora tenga ficha. Las nuevas solo ocupan lo que quedaba libre.
    const mas = [...resto, ...EXTRAS.diario];
    const poner = (f, en) => deForma.has(f) || DUDOSAS.has(f) || deForma.set(f, en);
    for (const p of mas) poner(norm(p.en), p.en);
    for (const x of IRREGULARES_2.split(' ')) { const [f, en] = x.split(':'); if (nuevas.has(en)) poner(f, nuevas.get(en).en); }
    for (const p of mas) for (const f of formas(norm(p.en))) poner(f, p.en);
    patrones = EXTRAS.expr.map((p) => [patronDe(p), p.en]);
  }
  const out = new Set();
  for (const f of textos.flatMap(frasesDe)) {
    if (idiomaDe(f) !== 'en') continue;
    const t = f.toLowerCase().replace(/[’`]/g, "'");
    for (const w of t.match(/[a-z']+/g) || []) out.add(deForma.get(w.replace(/'s$/, '')));
    if (/\bt[- ]?shirts?\b/.test(t)) out.add('t-shirt');
    for (const [re, en] of patrones) if (re.test(t)) out.add(en);
  }
  out.delete(undefined);
  return [...out];
}

/** Cuántas de las 1.200 llevas (en repaso o dominadas). */
export const cuantasLlevo = (vocabulario) => new Set(vocabulario.filter((v) => v && v.en && !v.extra && deLista(v.en) && !deLista(v.en).leccion).map((v) => raiz(v.en))).size;

const mil = (n) => n.toLocaleString('es-MX');
/** Fase 9C: lo que enseña «Mis palabras»: { n, de, sigue, extras }. Mientras no acabes las 1.200 primeras se cuenta sobre ellas. */
export function avance(vocabulario, dichas) {
  const mias = vocabulario.filter((v) => v && v.en);
  const lleva = (g) => new Set(mias.filter((v) => !(v.extra && g === 'resto')).map((v) => llave(v.en)).map((w) => (nuevas.has(w) ? w : w.replace(/^(to|an?|the) /, ''))).filter((w) => (nuevas.get(w) || {}).grupo === g)).size;
  const van = new Set([...mias.map((v) => v.en), ...dichas].flatMap(nombres));
  const primeras = cuantasLlevo(mias);
  const mas = lleva('resto');
  const acabo = orden.every((p) => p.leccion || van.has(norm(p.en)));
  return {
    n: acabo ? primeras + mas : primeras,
    de: acabo ? orden.length + resto.length : orden.length,
    sigue: acabo ? `Ya terminaste las ${mil(orden.length)} primeras. ` : mas ? `Y llevas ${mil(mas)} de las ${mil(resto.length)} que siguen. ` : '',
    // Con espacios que no parten: si no cabe en una línea, baja «Expresiones: 8 de 300» entero.
    extras: [['Vida diaria', 'diario'], ['Expresiones', 'expr']].map(([t, g]) => `${t}: ${lleva(g)} de ${EXTRAS[g].length}`.replaceAll(' ', '\u00a0')).join(' · '),
  };
}
/** Lo que entendió el teléfono, arreglado para comparar una palabra suelta: «tshirt», «tee shirt» y «your welcome» suenan igual que las suyas. */
export const oida = (texto) => String(texto || '').replace(/\b(?:t|tee|tea)[- ]?shirt/gi, 't-shirt').replace(/\byour welcome\b/gi, "you're welcome");

const CLASE = { noun: 'n', verb: 'v', adjective: 'adj', adverb: 'adv' };
/** Clase de una palabra de tus charlas: la de su ficha o, si no tiene, la que parece por su español. */
const claseDe = (v) => v.clase && (CLASE[v.clase] || v.clase) || (/^[a-záéíóúñ]+[aei]r(se)?\b/i.test(v.es || '') ? 'v' : 'n');

// Como opción equivocada harían una frase ofensiva o penosa («My uncle is crazy. He and his husband…»). Tienen su ficha, pero no salen en las de otras.
const DELICADAS = new Set('sex sexual gay racial black white brown male female pregnant pregnancy lover abortion abuse slave terrorist breast bone naked murder kill victim cancer bloody violent evil criminal crazy silly stupid dumb idiot pathetic romantic'.split(' '));

/** Un número que siempre sale igual para el mismo texto (FNV-1a). */
const sitio = (t) => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };

/**
 * Las dos opciones equivocadas de una palabra: de la misma clase, a ser posible del mismo tema, y con otro significado.
 * Siempre las mismas para cada palabra: así las que ves son las que se revisaron.
 */
export function malas(v) {
  const p = !v.enLista ? null : v.grupo ? fichas(v.en).find((x) => x.grupo === v.grupo) : deLista(v.en);
  const clase = p ? p.clase : claseDe(v);
  // Fase 9C: las de una ficha nueva salen de las palabras hasta su grupo; las de una expresión, de las expresiones.
  const nueva = !!(p && p.grupo);
  const de = !nueva ? orden : p.grupo === 'expr' ? EXTRAS.expr : [...orden, ...resto, ...(p.grupo === 'diario' ? EXTRAS.diario : [])];
  const iguales = nueva ? mismo : mismoSentido;
  const juntas = nueva ? parecidas2 : parecidas;
  const cerca = juntas.get(p ? norm(p.en) : raiz(v.en)) || new Set();
  const sirve = (x) => x.clase === clase && !(nueva && DELICADAS.has(x.en)) && norm(x.en) !== norm(v.en) && !cerca.has(norm(x.en)) && !iguales(x.es, v.es) && !(x.leccion && !/^(prep|conj|pron|det|num)$/.test(clase));
  // En las nuevas, cada pareja tiene su sitio fijo: descartar una opción no cambia las de las demás fichas.
  const todas = nueva ? de.filter(sirve).map((x) => [sitio(`${v.en}|${x.en}`), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]) : barajar(de.filter(sirve), `malas ${v.en}`);
  const tema = p ? p.tema : v.tema;
  const out = [];
  for (const x of [...todas.filter((x) => tema && x.tema === tema), ...todas]) {
    if (out.length === 2) break;
    // Tampoco pueden parecerse entre sí: dos casi iguales se descartan solas.
    if (out.some((y) => y.en === x.en || (juntas.get(norm(y.en)) || new Set()).has(norm(x.en)) || iguales(y.es, x.es))) continue;
    out.push(x);
  }
  return out.map((x) => ({ en: x.en, es: x.es }));
}
