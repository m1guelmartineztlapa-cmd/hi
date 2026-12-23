// Práctica sin hablar: el cerebro que decide QUÉ te toca y POR QUÉ. No pinta nada (eso es pantallas/silencio.js).
// De dónde sale cada ejercicio, por orden de importancia:
//   1. tus errores y tus palabras que tocan hoy (mismo calendario que el repaso hablado: 1, 3, 7 y 14 días);
//   2. la estructura que más te cuesta: la que fallas al hablar, en lecciones o aquí;
//   3. la que sigue a tu nivel, para avanzar.
// Cada frase sube de dificultad sola: primero la reconoces, luego la armas con fichas y al final la escribes de memoria.
import { db, guardar, norm, NIVELES } from './store.js';
import { hoyLocal } from './util.js';
import { INTERVALOS, sumarDias } from './frases.js';
import { LECCIONES, leccion as datosLeccion, NADA } from './lecciones-datos.js';
import { rellenar, barajar } from './lecciones.js';
import * as repaso from './repaso.js';
import { palabras } from './repeticion.js';
import { LECTURAS } from './silencio-textos.js';

const DIAS = [...INTERVALOS, 30, 60]; // lo que ya sabes vuelve cada vez más tarde
const MEMORIA = 8; // últimas respuestas que cuentan para saber si dominas una estructura

export function estado() {
  const d = db();
  const s = (d.silencio = d.silencio && typeof d.silencio === 'object' ? d.silencio : {});
  s.items = s.items || {}; // 'a1-01.h0' → [paso, próxima fecha]
  s.temas = s.temas || {}; // 'a1-01' → { h: '1101…', dias, ultimo }
  s.leidas = s.leidas || []; // ids y títulos de lecturas hechas
  return s;
}

// ---------- ¿A qué estructura pertenece un error? ----------
const IRREGULAR = /\b(went|had|ate|saw|bought|came|did|made|took|got|gave|said|told|found|left|slept|knew|thought|wrote|drank|ran|met|spent)\b/;
/** Reglas [categoría, frase corregida, lección]; gana la primera que encaja. */
const REGLAS = [
  [null, /\b(am|is|are|'m|'s|'re) \d+( years old)?\b/, 'a1-02', (e) => /\b(have|has)\b/.test(e.dijiste)],
  [/indirect|reported/, null, 'b2-07'],
  [/third cond|tercer cond/, null, 'b2-03'],
  [/second cond|segundo cond/, null, 'b2-01'],
  [/condition|condicion/, null, 'b1-05'],
  [/passive|pasiv/, null, 'b1-13'],
  [/relative|relativ/, null, 'b1-09'],
  [/phrasal/, null, 'b1-15'],
  [/perfect/, /\b(for|since)\b/, 'a2-17'],
  [/perfect/, null, 'a2-15'],
  [/past cont|pasado cont/, null, 'b1-01'],
  [/past|pasado/, /\bdid(n't| not)\b/, 'a2-04'],
  [/past|pasado/, /\bdid\b.*\?/, 'a2-05'],
  [/past|pasado/, /\b(was|were)\b/, 'a2-01'],
  [/past|pasado/, IRREGULAR, 'a2-03'],
  [/past|pasado/, null, 'a2-02'],
  [/third person|tercera persona|agreement|concordancia|subject.verb/, /\bdoesn't\b/, 'a1-11'],
  [/third person|tercera persona|agreement|concordancia|subject.verb/, /\bdoes\b/, 'a1-13'],
  [/third person|tercera persona|agreement|concordancia|subject.verb/, /\bthere (is|are)\b/, 'a1-14'],
  [/third person|tercera persona|agreement|concordancia|subject.verb/, null, 'a1-09'],
  [/there (is|are)|haber/, null, 'a1-14'],
  [/superlat/, null, 'a2-11'],
  [/comparat/, /\bmore\b/, 'a2-10'],
  [/comparat/, null, 'a2-09'],
  [/future|futuro/, /\b(will|'ll)\b/, 'a2-08'],
  [/future|futuro|going to/, null, 'a2-07'],
  [/continu|progres/, /\?/, 'a1-19'],
  [/continu|progres/, null, 'a1-18'],
  [/have to|obligat|obligac/, null, 'a2-13'],
  [/modal|should/, /\b(can|could)\b/, 'a1-16'],
  [/modal|should/, null, 'a2-14'],
  [/gerund|infinitiv|-ing/, /\b(like|love|hate|enjoy)s?\b/, 'a1-20'],
  [/gerund|infinitiv|-ing/, null, 'b1-10'],
  [/question|pregunta|auxiliar/, /\bdid\b/, 'a2-05'],
  [/question|pregunta|auxiliar/, /\bdoes\b/, 'a1-13'],
  [/question|pregunta|auxiliar/, /\b(are|is|am)\b/, 'a1-05'],
  [/question|pregunta|auxiliar/, null, 'a1-12'],
  [/negat|negac/, /\bdoesn't\b/, 'a1-11'],
  [/negat|negac/, /\bdon't\b/, 'a1-10'],
  [/negat|negac/, null, 'a1-06'],
  [/quantif|countable|contable|much|many/, null, 'a1-21'],
  [/possess|posesiv/, null, 'a1-07'],
  [/article|articulo/, null, 'a1-03'],
  [/preposit|preposic/, null, 'a1-22'],
  [/make|\bdo\b/, null, 'a2-20'],
  [/adjetivo.*(-ed|-ing)|participial/, null, 'a2-19'],
  [/to be|verbo ser|be verb/, null, 'a1-04'],
  [/present|verb form|forma verbal/, null, 'a1-08'],
];
const plano = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Lección que trabaja este error, o null (vocabulario suelto y demás). */
export function temaDe(e) {
  const deLeccion = /lecci[oó]n «(.+)»/i.exec(e.categoria || '');
  if (deLeccion) return (LECCIONES.find((l) => l.titulo === deLeccion[1]) || {}).id || null;
  const cat = plano(e.categoria);
  const mejor = plano(e.mejor);
  for (const [c, m, id, extra] of REGLAS) if ((!c || c.test(cat)) && (!m || m.test(mejor)) && (!extra || extra({ dijiste: plano(e.dijiste) }))) return id;
  return null;
}

// ---------- Cuánto dominas cada estructura ----------
const diasDesde = (f, hoy) => (f ? Math.round((new Date(`${hoy}T12:00:00`) - new Date(`${f}T12:00:00`)) / 864e5) : 99);

/** Errores vivos por lección: {id: {veces, ejemplo, ultima}} */
export function erroresPorTema() {
  const out = {};
  for (const e of db().errores || []) {
    if (e.dominado || !e.mejor) continue;
    const id = temaDe(e);
    if (!id) continue;
    const x = (out[id] = out[id] || { veces: 0, ejemplo: e, ultima: e.ultima || '' });
    x.veces += e.veces || 1;
    if (String(e.ultima || '') >= x.ultima) (x.ultima = e.ultima || ''), (x.ejemplo = e);
  }
  return out;
}

const nivelNum = () => Math.max(1, NIVELES.indexOf((db().perfil && db().perfil.nivel) || 'A1'));

/** Todas las estructuras con su estado: 'cuesta' | 'camino' | 'dominada' | 'nueva', y el porqué en español. */
export function mapa(hoy = hoyLocal()) {
  const st = estado();
  const err = erroresPorTema();
  const hechas = (db().lecciones && db().lecciones.hechas) || {};
  return LECCIONES.map((l) => {
    const t = st.temas[l.id] || { h: '', dias: 0 };
    const bien = [...t.h].filter((c) => c === '1').length;
    const pct = t.h.length ? bien / t.h.length : null;
    const e = err[l.id];
    const vivo = e && diasDesde(e.ultima, hoy) <= 21;
    let est = 'nueva';
    if ((vivo && e.veces >= 1 && !(t.h.length >= 6 && pct >= 0.85)) || (t.h.length >= 3 && pct < 0.7)) est = 'cuesta';
    else if (t.h.length >= 6 && pct >= 0.85 && t.dias >= 2) est = 'dominada';
    else if (t.h.length || hechas[l.id]) est = 'camino';
    const porque =
      est === 'cuesta'
        ? vivo ? `Lo fallaste ${e.veces} ${e.veces === 1 ? 'vez' : 'veces'}: «${e.ejemplo.dijiste}»` : `Aciertas ${bien} de cada ${t.h.length}`
        : est === 'dominada' ? `${bien} de tus últimas ${t.h.length}, en ${t.dias} días distintos` : est === 'camino' ? (t.h.length ? `Aciertas ${bien} de ${t.h.length}` : 'Lección hecha: falta afianzarla') : 'Aún no la practicas';
    return { id: l.id, nivel: l.nivel, titulo: l.titulo, estructura: l.estructura, estado: est, pct, porque, veces: e ? e.veces : 0, vivo: !!vivo, ultimo: t.ultimo || null };
  });
}

/** Resumen por nivel: cuántas estructuras dominas de A1 a B2. */
export function camino(m = mapa()) {
  return ['A1', 'A2', 'B1', 'B2'].map((nivel) => {
    const de = m.filter((x) => x.nivel === nivel);
    const n = (e) => de.filter((x) => x.estado === e).length;
    return { nivel, total: de.length, dominada: n('dominada'), camino: n('camino'), cuesta: n('cuesta') };
  });
}

/** Las estructuras que tocan, la más urgente primero. */
export function prioridad(hoy = hoyLocal(), m = mapa(hoy)) {
  const nv = nivelNum();
  const propias = m.filter((x) => NIVELES.indexOf(x.nivel) === nv);
  const listo = propias.length && propias.filter((x) => x.estado === 'dominada' || x.estado === 'camino').length / propias.length >= 0.6;
  const peso = (x) => {
    const dif = NIVELES.indexOf(x.nivel) - nv;
    let p = dif === 0 ? 3 : dif === -1 ? 1.5 : dif < 0 ? 0.5 : dif === 1 ? (listo ? 2.6 : 0.4) : 0.05;
    if (x.vivo) p = Math.max(p, 2.5) + 4 + Math.min(6, x.veces * 1.6) - Math.max(0, dif - 1) * 2; // lo que fallas al hablar manda
    if (x.pct !== null && x.pct < 0.7) p += 3 * (1 - x.pct);
    if (x.estado === 'dominada') p *= 0.15;
    if (x.ultimo === hoy) p *= 0.35; // no machacar lo mismo dos veces el mismo día
    else if (x.ultimo && diasDesde(x.ultimo, hoy) <= 1) p *= 0.75;
    return p;
  };
  return m.map((x, i) => ({ ...x, peso: peso(x) - i * 0.002 })).sort((a, b) => b.peso - a.peso);
}

// ---------- Comparar lo que escribes ----------
// «My sister's car»: la 's del posesivo se conserva (en el repaso hablado se quita porque casi no se oye).
const CON_ES = /^(i|you|he|she|it|we|they|that|there|what|where|who|here|how|let)$/i;
// Escribir «dont» o «im» en el teléfono es pereza, no un error de inglés: se acepta y se avisa.
const SIN_APOSTROFO = { im: "i'm", ive: "i've", dont: "don't", doesnt: "doesn't", didnt: "didn't", isnt: "isn't", arent: "aren't", wasnt: "wasn't", werent: "weren't", cant: "can't", wont: "won't", havent: "haven't", hasnt: "hasn't", hadnt: "hadn't", couldnt: "couldn't", shouldnt: "shouldn't", wouldnt: "wouldn't", youre: "you're", theyre: "they're", hes: "he's", shes: "she's", thats: "that's", whats: "what's", theres: "there's" };
const conApostrofo = (t) => String(t || '').replace(/\b[a-z]+\b/gi, (w) => SIN_APOSTROFO[w.toLowerCase()] || w);
const enPalabras = (t) => palabras(String(t || '').replace(/[’‘`´]/g, "'").replace(/\b([a-z]+)'s\b/gi, (m, w) => (CON_ES.test(w) ? m : `${w} zs`)));
const iguales = (a, b) => a === b || (a === 'zs' && b === 'is') || (a === 'is' && b === 'zs');

/** Un dedazo («recieve», «beautifull»), pero nunca una terminación que cambia la gramática («work» por «works»). */
export function dedazo(a, b) {
  if (a === b || Math.min(a.length, b.length) < 5) return false;
  const raiz = (w) => w.replace(/(ies|es|s|ed|d|ing|er|est|ly)$/, '');
  if (raiz(a) === raiz(b)) return false;
  if (a.length === b.length) {
    const dif = [...a].map((c, i) => (c !== b[i] ? i : -1)).filter((i) => i >= 0);
    return dif.length === 1 || (dif.length === 2 && dif[1] === dif[0] + 1 && a[dif[0]] === b[dif[1]] && a[dif[1]] === b[dif[0]]);
  }
  const [corta, larga] = a.length < b.length ? [a, b] : [b, a];
  if (larga.length - corta.length !== 1) return false;
  let i = 0;
  while (i < corta.length && corta[i] === larga[i]) i++;
  return corta.slice(i) === larga.slice(i + 1);
}

/** {bien, dedazos: [[escrito, bueno]]}. Mayúsculas, puntos y contracciones no cuentan. */
export function comparar(escrito, modelo) {
  const arreglado = String(escrito || '').replace(/[’‘`´]/g, "'").split(/(\s+)/).map((w) => (w.includes("'") ? w : conApostrofo(w))).join('');
  const a = enPalabras(arreglado);
  const b = enPalabras(modelo);
  if (a.length !== b.length) return { bien: false, dedazos: [] };
  const dedazos = arreglado.toLowerCase() === String(escrito || '').replace(/[’‘`´]/g, "'").toLowerCase() ? [] : [['', arreglado.trim()]];
  for (let i = 0; i < a.length; i++) {
    if (iguales(a[i], b[i])) continue;
    if (!dedazo(a[i], b[i])) return { bien: false, dedazos: [] };
    dedazos.push([a[i], b[i]]);
  }
  return { bien: true, dedazos };
}

// ---------- Ejercicios ----------
const trozos = (t) => t.match(/[^\s]+/g) || [];
/** Fichas para armar la frase: las suyas y dos intrusas, barajadas. */
export function fichas(modelo, intrusas = [], semilla = modelo) {
  const suyas = trozos(modelo);
  const van = new Set(suyas.map((x) => norm(x)));
  const extra = [...new Set(intrusas.map((x) => String(x).replace(/[.!?,]+$/, '')))].filter((x) => x && x !== NADA && !/\s/.test(x) && !van.has(norm(x))).slice(0, 2);
  let r = barajar([...suyas, ...extra], semilla);
  if (r.slice(0, suyas.length).join(' ') === modelo) r = r.reverse();
  return r;
}

const paso = (clave) => (estado().items[clave] || [0])[0];
const tocaItem = (clave, hoy) => {
  const x = estado().items[clave];
  return !x || !x[1] || x[1] <= hoy;
};

/** Ejercicios de una estructura que tocan hoy: primero huecos (reconocer), luego frases (producir). */
function deTema(id, hoy, { audifonos = false } = {}) {
  const l = datosLeccion(id);
  if (!l) return [];
  const out = [];
  l.huecos.forEach((hu, i) => {
    const clave = `${id}.h${i}`;
    if (!tocaItem(clave, hoy)) return;
    const buena = hu.opciones[0];
    const escribible = paso(clave) >= 1 && buena !== NADA && !/^'/.test(buena);
    out.push({ tipo: 'hueco', clave, tema: id, t: hu.t, buena, opciones: barajar(hu.opciones, clave + hoy), completa: rellenar(hu.t, buena), porque: hu.porque, pista: hu.pista, modo: escribible ? 'escribir' : 'elegir', paso: paso(clave), seg: escribible ? 18 : 14 });
  });
  l.frases.forEach((f, i) => {
    const clave = `${id}.f${i}`;
    if (!tocaItem(clave, hoy)) return;
    const p = paso(clave);
    const oir = audifonos && p >= 1 && (i + new Date(`${hoy}T12:00:00`).getDate()) % 2 === 0;
    out.push({ tipo: oir ? 'dictado' : 'frase', clave, tema: id, en: f.en, es: f.es, modo: p >= 1 ? 'escribir' : 'fichas', fichas: fichas(f.en, l.huecos.flatMap((x) => x.opciones.slice(1)), clave + hoy), porque: l.ojo, paso: p, seg: p >= 1 ? 30 : 22 });
  });
  return out;
}

/** Tus errores y tus palabras que tocan hoy (las de pronunciar se quedan para cuando puedas hablar). */
export function deRepaso(hoy = hoyLocal()) {
  const vocab = (db().vocabulario || []).filter((v) => v && v.en && v.es);
  return repaso
    .pendientes(hoy)
    .filter((x) => x.tipo !== 'palabra' && (x.tipo !== 'vocab' || x.es))
    .map((x) => {
      if (x.tipo === 'error') {
        const p = x.ref.pasoRepaso || 0;
        return { tipo: 'error', clave: x.clave, item: x, tema: temaDe(x.ref), dijiste: x.dijiste, en: x.modelo, porque: x.pista, modo: p >= 1 || trozos(x.modelo).length < 3 ? 'escribir' : 'fichas', fichas: fichas(x.modelo, trozos(x.dijiste), x.clave + hoy), seg: 26 };
      }
      const otras = distractores(x.ref, vocab, x.clave + hoy);
      const elegir = !x.ref.ultimoRepaso && otras.length === 2;
      return { tipo: 'vocab', clave: x.clave, item: x, en: x.modelo, es: x.es, ejemplo: x.ejemplo, modo: elegir ? 'elegir' : 'escribir', opciones: elegir ? barajar([x.modelo, ...otras.map((o) => o.en)], x.clave) : [], otras: elegir ? otras : [], porque: x.ref.ejemplo || '', seg: elegir ? 12 : 18 };
    });
}

/**
 * Las dos opciones equivocadas de una palabra, con su español: las parecidas de su ficha; si no hay,
 * otras tuyas de la misma clase; si tampoco, dos tuyas cualquiera.
 */
function distractores(ref, vocab, semilla) {
  if (ref.ficha) return ref.ficha.parecidas;
  const otras = vocab.filter((v) => norm(v.en) !== norm(ref.en));
  const misma = ref.clase ? otras.filter((v) => v.clase === ref.clase) : [];
  return barajar(misma.length >= 2 ? misma : otras, semilla).slice(0, 2).map((v) => ({ en: v.en, es: v.es }));
}

/** Palabras tuyas sin ficha, primero las que nunca se han pedido. */
export function palabrasSinFicha(max = 20) {
  return (db().vocabulario || [])
    .filter((v) => v && v.en && v.es && !v.ficha && !v.dominado)
    .sort((a, b) => String(a.fichaPedida || '').localeCompare(String(b.fichaPedida || '')))
    .slice(0, max)
    .map((v) => ({ en: v.en, es: v.es }));
}

export function guardarFichas(resultado, hoy = hoyLocal()) {
  for (const r of resultado)
    for (const v of (db().vocabulario || []).filter((x) => x && norm(x.en) === norm(r.en))) {
      v.fichaPedida = hoy;
      if (r.clase) v.clase = r.clase;
      if (r.ficha) v.ficha = r.ficha;
    }
  guardar();
}

// ---------- Lecturas ----------
/** Lectura propia que toca: a tu nivel y la que hace más que no lees. */
export function lecturaLocal() {
  const leidas = estado().leidas.map((x) => x.id);
  const nv = nivelNum();
  const orden = LECTURAS.map((l, i) => ({ l, visto: leidas.lastIndexOf(l.id), lejos: Math.abs(NIVELES.indexOf(l.nivel) - nv), i }));
  orden.sort((a, b) => (a.visto < 0 ? 0 : 1) - (b.visto < 0 ? 0 : 1) || a.lejos - b.lejos || a.visto - b.visto || a.i - b.i);
  return orden[0].l;
}

/** Lo que Gemini necesita para escribirte una lectura a la medida. */
export function encargoLectura(foco) {
  const a = db().aprendizaje || {};
  const p = db().perfil || {};
  const palabrasPend = (db().vocabulario || []).filter((v) => !v.dominado).slice(-12);
  return {
    nivel: p.nivel || 'A1',
    temas: [...(a.temas || []).map((t) => t.tema), ...(p.intereses || [])].slice(0, 5),
    palabras: barajar(palabrasPend.map((v) => v.en), hoyLocal()).slice(0, 4),
    estructura: foco ? foco.estructura : '',
    evitar: estado().leidas.slice(-8).map((x) => x.titulo),
  };
}
export function apuntarLectura(l, bien, total) {
  const st = estado();
  st.leidas = [...st.leidas, { id: l.id, titulo: l.titulo, fecha: hoyLocal(), bien, total }].slice(-60);
  guardar();
}

// ---------- La sesión ----------
/** Reparto de los minutos: con poco tiempo, lo que más rinde (repaso y lo que te cuesta); con más, leer y escribir. */
export function reparto(min, { nRepaso = 0, escribir = true } = {}) {
  const repasoMin = nRepaso ? Math.min(Math.max(1, Math.round(min * 0.25)), Math.max(1, Math.ceil(nRepaso * 0.45))) : 0;
  const lectura = min >= 9 ? 4 : 0;
  const escribe = escribir && min >= 14 ? 5 : 0;
  return [
    { id: 'repaso', titulo: 'Tus errores y palabras', min: repasoMin },
    { id: 'foco', titulo: 'Lo que más te cuesta', min: Math.max(1, min - repasoMin - lectura - escribe) },
    { id: 'lectura', titulo: 'Lectura', min: lectura },
    { id: 'escribe', titulo: 'Escribe', min: escribe },
  ].filter((f) => f.min > 0);
}

/** Lo que se hará hoy, con su porqué (la pantalla de entrada lo enseña antes de empezar). */
export function planear({ minutos, audifonos = false, escribir = true, tema = null, hoy = hoyLocal() }) {
  const rep = tema ? [] : deRepaso(hoy);
  const hechoHoy = (estado().hoy && estado().hoy.fecha === hoy && estado().hoy) || {};
  const pri = prioridad(hoy);
  const focos = tema ? pri.filter((x) => x.id === tema) : pri.slice(0, 3);
  let fases = tema ? [{ id: 'foco', titulo: 'Lo que más te cuesta', min: minutos }] : reparto(minutos, { nRepaso: rep.length, escribir: escribir && !hechoHoy.escribe });
  if (hechoHoy.lectura) {
    // Ya leíste hoy: esos minutos van a lo que más te cuesta.
    const lec = fases.find((f) => f.id === 'lectura');
    if (lec) (fases.find((f) => f.id === 'foco').min += lec.min), (fases = fases.filter((f) => f !== lec));
  }
  return { minutos, audifonos, tema, hoy, fases, repaso: rep, focos };
}

export class Sesion {
  constructor(plan) {
    this.plan = plan;
    this.fase = 0;
    this.enFase = 0; // segundos practicados en esta fase
    this.vistos = new Set();
    this.vuelven = []; // lo que fallas vuelve a los pocos ejercicios
    this.n = 0;
    this.bien = 0;
    this.total = 0;
    this.porTema = {};
    this.recuperados = 0;
    this.repaso = plan.repaso.slice();
    this.foco = [];
  }

  get actual() {
    return this.plan.fases[this.fase] || this.plan.fases.find((f) => f.id === 'foco');
  }

  /** Mezcla dos estructuras a la vez: alternar obliga a pensar cuál toca, como al hablar. */
  _llenarFoco() {
    const { hoy, audifonos, tema } = this.plan;
    const lista = tema ? this.plan.focos : prioridad(hoy);
    const grupos = [];
    for (const f of lista) {
      const g = deTema(f.id, hoy, { audifonos }).filter((e) => !this.vistos.has(e.clave));
      if (g.length) grupos.push(g);
      if (grupos.length === (tema ? 1 : 2)) break;
    }
    if (!grupos.length && tema) {
      // Practicas una sola estructura y ya la hiciste entera hoy: otra vuelta sin tocar el calendario.
      const st = estado();
      const antes = st.items;
      st.items = Object.fromEntries(Object.entries(antes).map(([k, v]) => [k, k.startsWith(`${tema}.`) ? [v[0], hoy] : v]));
      grupos.push(barajar(deTema(tema, hoy, { audifonos }), `${tema}${this.n}`).map((e) => ({ ...e, practica: true })));
      st.items = antes;
    }
    for (let i = 0; grupos.some((g) => g[i]); i++) for (const g of grupos) if (g[i]) this.foco.push(g[i]);
  }

  /** El siguiente ejercicio, o null si ya no queda tiempo. */
  siguiente(segundos) {
    if (segundos >= this.plan.minutos * 60) return null;
    const f = this.plan.fases[this.fase];
    if (f && this.enFase >= f.min * 60 && this.fase < this.plan.fases.length) (this.fase++, (this.enFase = 0));
    this.n++;
    const vuelve = this.vuelven.findIndex((x) => x.cuando <= this.n);
    if (vuelve >= 0) return { ...this.vuelven.splice(vuelve, 1)[0].e, repetido: true };
    const id = this.actual.id;
    if (id === 'repaso') {
      const e = this.repaso.shift();
      if (e) return this._dar(e);
      this.fase++;
      this.enFase = 0;
      this.n--;
      return this.siguiente(segundos);
    }
    if (id === 'lectura' || id === 'escribe') {
      if (!this[`hecha_${id}`]) {
        this[`hecha_${id}`] = true;
        return { tipo: id, clave: id, tema: id === 'escribe' && this.plan.focos[0] ? this.plan.focos[0].id : null };
      }
      this.fase++;
      this.enFase = 0;
      this.n--;
      return this.siguiente(segundos);
    }
    if (!this.foco.length) this._llenarFoco();
    const e = this.foco.shift();
    if (e) return this._dar(e);
    return this.vuelven.length ? { ...this.vuelven.shift().e, repetido: true } : null;
  }

  _dar(e) {
    this.vistos.add(e.clave);
    return e;
  }

  tiempo(seg) {
    this.enFase += seg;
  }

  /** bien: true, false o null («decía lo mismo con otras palabras»: ni suma ni resta). */
  responder(e, bien) {
    if (bien === null) return;
    this.total++;
    if (bien) this.bien++;
    if (e.repetido) {
      if (bien) this.recuperados++;
      return; // la segunda vuelta de hoy practica, pero no cambia el calendario
    }
    if (!bien) this.vuelven.push({ e, cuando: this.n + 4 });
    if (e.tema) {
      const t = (this.porTema[e.tema] = this.porTema[e.tema] || { bien: 0, total: 0 });
      t.total++;
      if (bien) t.bien++;
      apuntarTema(e.tema, bien, this.plan.hoy);
    }
    if (e.item) repaso.registrar(e.item, bien, this.plan.hoy);
    else if (/\.[hf]\d+$/.test(e.clave) && !e.practica) apuntarItem(e.clave, bien, this.plan.hoy);
    guardar();
  }

  marcarHoy(id) {
    const st = estado();
    if (!st.hoy || st.hoy.fecha !== this.plan.hoy) st.hoy = { fecha: this.plan.hoy };
    st.hoy[id] = true;
    guardar();
  }

  /** Para el final: qué te salió, qué te sigue costando y qué vuelve mañana. */
  balance() {
    const temas = Object.entries(this.porTema).map(([id, t]) => ({ id, ...t, titulo: datosLeccion(id).titulo, estructura: datosLeccion(id).estructura }));
    const manana = sumarDias(this.plan.hoy, 1);
    return {
      bien: this.bien,
      total: this.total,
      recuperados: this.recuperados,
      firmes: temas.filter((t) => t.total >= 2 && t.bien / t.total >= 0.8).sort((a, b) => b.total - a.total).slice(0, 3),
      flojos: temas.filter((t) => t.bien / t.total < 0.8).sort((a, b) => a.bien / a.total - b.bien / b.total).slice(0, 3),
      manana: Object.values(estado().items).filter(([, f]) => f === manana).length + repaso.pendientes(manana).filter((x) => x.tipo !== 'palabra').length,
    };
  }
}

function apuntarTema(id, bien, hoy) {
  const st = estado();
  const t = (st.temas[id] = st.temas[id] || { h: '', dias: 0, ultimo: null });
  t.h = (t.h + (bien ? '1' : '0')).slice(-MEMORIA);
  if (t.ultimo !== hoy) t.dias++;
  t.ultimo = hoy;
}

function apuntarItem(clave, bien, hoy) {
  const st = estado();
  const p = (st.items[clave] || [0])[0];
  const nuevo = bien ? Math.min(p + 1, DIAS.length) : 0;
  st.items[clave] = [nuevo, sumarDias(hoy, bien ? DIAS[Math.min(nuevo, DIAS.length - 1)] : 1)];
}

/** Lo que la tutora debe saber de tu práctica escrita (va en su perfil del alumno). */
export function paraTutora() {
  if (!db().silencio) return '';
  const m = mapa();
  const debil = m.filter((x) => x.estado === 'cuesta' && x.pct !== null).slice(0, 3).map((x) => x.estructura);
  const firme = m.filter((x) => x.estado === 'dominada').slice(-4).map((x) => x.estructura);
  const l = [];
  if (debil.length) l.push(`weak in writing too: ${debil.join('; ')}`);
  if (firme.length) l.push(`solid in writing, now get them to SAY it: ${firme.join('; ')}`);
  return l.length ? `- Silent written practice: ${l.join('. ')}.` : '';
}
