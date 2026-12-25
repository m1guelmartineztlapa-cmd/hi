// Práctica sin hablar: el cerebro que decide QUÉ te toca y POR QUÉ. No pinta nada (eso es pantallas/silencio.js).
// De dónde sale cada ejercicio, por orden de importancia:
//   1. tus errores y tus palabras que tocan hoy (mismo calendario que el repaso hablado: 1, 3, 7 y 14 días);
//   2. el foco del día (alumno.js): lo que más te cuesta al hablar, en lecciones o aquí;
//   3. la que sigue a tu nivel, para avanzar.
// Y dos preguntas al día de lo que dominaste hace semanas, para ver si lo recuerdas (fase 9B).
// Cada frase sube de dificultad sola: primero la reconoces, luego la armas con fichas y al final la escribes de memoria.
import { db, guardar, norm, NIVELES } from './store.js';
import { hoyLocal } from './util.js';
import { INTERVALOS, sumarDias } from './frases.js';
import { LECCIONES, leccion as datosLeccion, NADA } from './lecciones-datos.js';
import { rellenar, barajar, banco } from './lecciones.js';
import * as repaso from './repaso.js';
import * as lista from './lista-palabras.js';
import { palabras, lcs } from './repeticion.js';
import { LECTURAS } from './silencio-textos.js';
import { anotarForma, enComparacion, formaDeVuelta } from './formas.js';
import { temaDe, erroresPorTema, mapa, camino, prioridad, ordenDelDia, nivelNum, apuntar, foco, porComprobar } from './alumno.js';
import { tocaHoy } from './tuyas.js';
export { temaDe, erroresPorTema, mapa, camino, prioridad }; // viven en la ficha del alumno; se conservan aquí para quien ya los pedía

const DIAS = [...INTERVALOS, 30, 60]; // lo que ya sabes vuelve cada vez más tarde

export function estado() {
  const d = db();
  const s = (d.silencio = d.silencio && typeof d.silencio === 'object' ? d.silencio : {});
  s.items = s.items || {}; // 'a1-01.h0' → [paso, próxima fecha]
  s.leidas = s.leidas || []; // ids y títulos de lecturas hechas
  return s;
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
  const conE = (x, y) => raiz(x) !== x && `${raiz(x)}e` === y; // «arrive» por «arrived»
  if (raiz(a) === raiz(b) || conE(a, b) || conE(b, a)) return false;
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

const arreglar = (t) => String(t || '').replace(/[’‘`´]/g, "'").split(/(\s+)/).map((w) => (w.includes("'") ? w : conApostrofo(w))).join('');

/** {bien, dedazos: [[escrito, bueno]]}. Mayúsculas, puntos y contracciones no cuentan. modelo: una frase o varias que valen. */
export function comparar(escrito, modelo) {
  if (Array.isArray(modelo)) return modelo.map((m) => comparar(escrito, m)).sort((a, b) => b.bien - a.bien || a.dedazos.length - b.dedazos.length)[0];
  const arreglado = arreglar(escrito);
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

// Suenan idénticas: si escribes una por otra, la oíste bien y es ortografía. (palabras() deja los números en cifras.)
const MISMO_SONIDO = 'week weak,hour our,bear bare,new knew,know no,here hear,4 for,2 to too,there their,plane plain,night knight,wait weight,ate 8,one won,right write,see sea,read red,wear where,son sun'.split(',').map((x) => x.split(' '));
const oida = (a, b) => iguales(a, b) || dedazo(a, b) || MISMO_SONIDO.some((g) => g.includes(a) && g.includes(b));
/**
 * Fase 8D, dictado: qué palabras de la frase no captaste, como se leen en ella. comparar() solo dice bien o mal; esto, dónde falló.
 * «isn't» es una sola palabra. Si se te fue más de media frase, ninguna: lo que falló fue la frase entera.
 */
export function noCaptadas(escrito, modelo) {
  const dichas = enPalabras(arreglar(escrito));
  const suyas = trozos(modelo).map((t, i, l) => ({ t: (i && !/[.!?]$/.test(l[i - 1]) ? t : t.charAt(0).toLowerCase() + t.slice(1)).replace(/^[^\w]+|[^\w]+$/g, ''), ws: enPalabras(t) }));
  const todas = suyas.flatMap((x, i) => x.ws.map((w) => [w, i]));
  const si = new Set(lcs(todas.map((x) => x[0]), dichas, oida).map((p) => p[0]));
  if (si.size * 2 < todas.length) return [];
  const faltan = new Set(todas.filter((_, k) => !si.has(k)).map((x) => x[1]));
  return suyas.filter((_, i) => faltan.has(i)).map((x) => x.t);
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
  const { huecos, frases } = banco ? banco.completa(l) : l;
  const hs = [];
  const fs = [];
  const dia = new Date(`${hoy}T12:00:00`).getDate() + LECCIONES.indexOf(l) * l.frases.length;
  huecos.forEach((hu, i) => {
    const clave = `${id}.h${i}`;
    if (!tocaItem(clave, hoy)) return;
    const buena = hu.opciones[0];
    const escribible = paso(clave) >= 1 && buena !== NADA && !/^'/.test(buena);
    hs.push({ tipo: 'hueco', clave, tema: id, t: hu.t, buena, opciones: barajar(hu.opciones, clave + hoy), completa: rellenar(hu.t, buena), porque: hu.porque, porques: hu.porques, pista: hu.pista, modo: escribible ? 'escribir' : 'elegir', paso: paso(clave), seg: escribible ? 18 : 14 });
  });
  frases.forEach((f, i) => {
    const clave = `${id}.f${i}`;
    if (!tocaItem(clave, hoy)) return;
    const p = paso(clave);
    // Fase 7B: la segunda vuelta alterna fichas y escribir, y la siguiente se escribe siempre: así se comparan en igualdad.
    const cierra = enComparacion(clave, hoy);
    const compara = p === 1 && !cierra;
    const modo = cierra || p >= 2 ? 'escribir' : compara ? formaDeVuelta(dia + i) : 'fichas';
    const oir = audifonos && !cierra && !compara && p >= 1 && (i + new Date(`${hoy}T12:00:00`).getDate()) % 2 === 0;
    fs.push({ tipo: oir ? 'dictado' : 'frase', clave, tema: id, en: f.en, es: f.es, vale: f.vale, pista: f.pista, modo, compara, fichas: fichas(f.en, l.huecos.flatMap((x) => x.opciones.slice(1)), clave + hoy), porque: l.ojo, paso: p, seg: modo === 'escribir' ? 30 : 22 });
  });
  // De 5 huecos y 4 frases en 5 y 4: así no pasas media sesión solo eligiendo.
  const out = [];
  while (hs.length || fs.length) out.push(...hs.splice(0, 5), ...fs.splice(0, 4));
  return out;
}

/** Tus errores y tus palabras que tocan hoy (las de pronunciar se quedan para cuando puedas hablar). */
export function deRepaso(hoy = hoyLocal()) {
  return repaso
    .pendientes(hoy)
    .filter((x) => x.tipo !== 'palabra' && (x.tipo !== 'vocab' || x.es))
    .map((x, i) => {
      if (x.tipo === 'error') {
        const p = x.ref.pasoRepaso || 0;
        const cierra = enComparacion(x.clave, hoy);
        const corta = trozos(x.modelo).length < 3;
        const compara = p === 1 && !cierra && !corta;
        return { tipo: 'error', clave: x.clave, item: x, tema: temaDe(x.ref), dijiste: x.dijiste, en: x.modelo, porque: x.pista, compara, modo: corta || cierra || p >= 2 ? 'escribir' : compara ? formaDeVuelta(new Date(`${hoy}T12:00:00`).getDate() + i) : 'fichas', fichas: fichas(x.modelo, trozos(x.dijiste), x.clave + hoy), seg: 26 };
      }
      return x.nueva ? presentacion(x) : deVocab(x);
    });
}

/** Una palabra nueva: primero se ve; se pregunta unos ejercicios después. */
const presentacion = (x) => ({ tipo: 'nueva', clave: `${x.clave}:nueva`, item: x, en: x.modelo, es: x.es, seg: 12 });

/** La pregunta de una palabra. La primera vez se elige entre tres; después se escribe de memoria. */
function deVocab(x, { escribir = false } = {}) {
  const otras = escribir || x.ref.ultimoRepaso ? [] : distractores(x);
  const elegir = otras.length === 2;
  // «an ____» regalaría la que empieza por vocal: al elegir, el artículo se enseña abierto.
  const ejemplo = elegir ? x.ejemplo.replace(/\b(a|an) ____/i, (m, a) => `${a[0]}(n) ____`) : x.ejemplo;
  return { tipo: 'vocab', clave: x.clave, item: x, en: x.modelo, es: x.es, ejemplo, ficha: x.enLista ? { def: x.def } : x.ref.ficha || null, modo: elegir ? 'elegir' : 'escribir', opciones: elegir ? barajar([x.modelo, ...otras.map((o) => o.en)], x.clave) : [], otras, porque: x.frase || '', seg: elegir ? 12 : 18 };
}

/** Las dos opciones equivocadas, con su español: las de su ficha, las de la lista de palabras o, si no cargó, otras tuyas. */
function distractores(x) {
  if (!x.enLista && x.ref.ficha) return x.ref.ficha.parecidas;
  // Una expresión de varias palabras necesita otras expresiones: las sueltas se descartarían sin pensar.
  const deLista = /\s/.test(x.modelo) && !x.enLista ? [] : lista.malas({ ...x.datos, clase: x.datos.clase || x.ref.clase });
  if (deLista.length === 2) return deLista;
  const otras = (db().vocabulario || []).filter((v) => v && v.en && v.es && norm(v.en) !== norm(x.modelo));
  const misma = x.ref.clase ? otras.filter((v) => v.clase === x.ref.clase) : [];
  return barajar(misma.length >= 2 ? misma : otras, x.clave).slice(0, 2).map((v) => ({ en: v.en, es: v.es }));
}

/** Palabras tuyas sin ficha, primero las que nunca se han pedido. Las que están entre las 1.200 ya traen la suya, revisada. */
export function palabrasSinFicha(max = 20) {
  return (db().vocabulario || [])
    .filter((v) => v && v.en && v.es && !v.ficha && !v.dominado && !lista.ver(v).enLista)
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
let mas = null; // las 23 de A1-A2, que se leen al entrar aquí para no cargar el arranque
export const cargarLecturas = () => mas ? Promise.resolve(true) : import('./lecturas-a1a2.js').then((m) => ((mas = m), true), () => false);
const todasLasLecturas = () => mas ? [...LECTURAS, ...mas.LECTURAS_A1A2] : LECTURAS;

/** Una sin leer que use la estructura que toca hoy, o null. */
export function lecturaDelFoco() {
  const id = (foco() || {}).id;
  if (!id || !mas) return null;
  const leidas = new Set(estado().leidas.map((x) => x.id));
  // Primero las que se escribieron para esa estructura; después las que también la usan mucho.
  const sirven = todasLasLecturas().map((l) => ({ l, en: (l.temas || mas.TEMAS_DE[l.id] || []).indexOf(id) })).filter((x) => x.en >= 0 && !leidas.has(x.l.id));
  return sirven.length ? sirven.sort((a, b) => a.en - b.en)[0].l : null;
}

/** Lectura propia que toca: la del foco si no la has leído; si no, una de tu nivel, la que hace más que no lees. */
export function lecturaLocal() {
  const delFoco = lecturaDelFoco();
  if (delFoco) return delFoco;
  const leidas = estado().leidas.map((x) => x.id);
  const nv = nivelNum();
  const orden = todasLasLecturas().map((l, i) => ({ l, visto: leidas.lastIndexOf(l.id), lejos: Math.abs(NIVELES.indexOf(l.nivel) - nv), i }));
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

// ---------- Hechos para ti (fase 7C) ----------
let gen = null; // generador.js: los ejercicios que Gemini hace sobre tus fallos y la cuenta de peticiones de fondo
export const cargarGenerador = () => (gen ? Promise.resolve(gen) : import('./generador.js').then((m) => (gen = m), () => null));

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

const COMPROBAR_AL_DIA = 2;
const comprobadas = (hoy) => { const x = estado().hoy; return (x && x.fecha === hoy && x.comprobadas) || 0; };
/** Fase 9B: una pregunta de cada estructura que toca comprobar, salvo la que ya trae la lección de hoy. Una frase, la que hace más que no ves. */
function comprobaciones(hoy) {
  const st = estado();
  const toca = tocaHoy(foco(hoy).id, hoy);
  return porComprobar(hoy)
    .filter((id) => toca.tipo === 'practica' || toca.tema !== id)
    .slice(0, Math.max(0, COMPROBAR_AL_DIA - comprobadas(hoy)))
    .map((id) => {
      const cuando = (e) => (st.items[e.clave] || [0, ''])[1];
      const e = sinCalendario(id, hoy).filter((x) => x.tipo === 'frase').sort((a, b) => (cuando(a) < cuando(b) ? -1 : cuando(a) > cuando(b) ? 1 : 0))[0];
      return { ...e, comprueba: true };
    });
}

/** Todos los ejercicios de una estructura, también los que aún no tocan. */
function sinCalendario(id, hoy, opc) {
  const st = estado();
  const antes = st.items;
  st.items = Object.fromEntries(Object.entries(antes).map(([k, v]) => [k, k.startsWith(`${id}.`) ? [v[0], hoy] : v]));
  const r = deTema(id, hoy, opc);
  st.items = antes;
  return r;
}

/** Lo que se hará hoy, con su porqué (la pantalla de entrada lo enseña antes de empezar). */
export function planear({ minutos, audifonos = false, escribir = true, tema = null, hoy = hoyLocal() }) {
  const rep = tema ? [] : deRepaso(hoy);
  const hechoHoy = (estado().hoy && estado().hoy.fecha === hoy && estado().hoy) || {};
  const pri = ordenDelDia(hoy);
  const focos = tema ? pri.filter((x) => x.id === tema) : pri.slice(0, 3);
  let fases = tema ? [{ id: 'foco', titulo: 'Lo que más te cuesta', min: minutos }] : reparto(minutos, { nRepaso: rep.length, escribir: escribir && !hechoHoy.escribe });
  if (hechoHoy.lectura) {
    // Ya leíste hoy: esos minutos van a lo que más te cuesta.
    const lec = fases.find((f) => f.id === 'lectura');
    if (lec) (fases.find((f) => f.id === 'foco').min += lec.min), (fases = fases.filter((f) => f !== lec));
  }
  // En la práctica de una sola estructura, solo si es la de hoy: es la que manda la rutina.
  return { minutos, audifonos, tema, hoy, fases, repaso: rep, focos, comprueba: tema && tema !== foco(hoy).id ? [] : comprobaciones(hoy) };
}

export class Sesion {
  constructor(plan) {
    this.plan = plan;
    this.fase = 0;
    this.enFase = 0; // segundos practicados en esta fase
    this.vistos = new Set();
    this.vuelven = []; // lo que fallas vuelve a los pocos ejercicios
    this.presentadas = []; // palabras nuevas que ya viste: su pregunta llega un poco después
    this.n = 0;
    this.bien = 0;
    this.total = 0;
    this.porTema = {};
    this.recuperados = 0;
    this.repaso = plan.repaso.slice();
    this.comprueba = plan.comprueba.slice();
    this.foco = [];
  }

  get actual() {
    return this.plan.fases[this.fase] || this.plan.fases.find((f) => f.id === 'foco');
  }

  /** Mezcla dos estructuras a la vez: alternar obliga a pensar cuál toca, como al hablar. */
  _llenarFoco() {
    const { hoy, audifonos, tema } = this.plan;
    const lista = tema ? this.plan.focos : ordenDelDia(hoy);
    const grupos = [];
    for (const f of lista) {
      const g = deTema(f.id, hoy, { audifonos }).filter((e) => !this.vistos.has(e.clave));
      if (g.length) grupos.push(g);
      if (grupos.length === (tema ? 1 : 2)) break;
    }
    if (!grupos.length && tema) {
      // Practicas una sola estructura y ya la hiciste entera hoy: otra vuelta sin tocar el calendario.
      grupos.push(barajar(sinCalendario(tema, hoy, { audifonos }), `${tema}${this.n}`).map((e) => ({ ...e, practica: true })));
    }
    for (let i = 0; grupos.some((g) => g[i]); i++) for (const g of grupos) if (g[i]) this.foco.push(g[i]);
    if (gen) this.foco = gen.mezclar(this.foco, gen.pendientes({ hoy, tema }).filter((e) => !this.vistos.has(e.clave)));
    // Las de comprobar, pronto y separadas. Si su estructura ya sale en este rato, basta con esa.
    this.comprueba.splice(0).filter((e) => porComprobar(hoy).includes(e.tema) && !this.foco.some((x) => x.tema === e.tema)).forEach((e, i) => this.foco.splice(1 + 3 * i, 0, e));
  }

  /** El siguiente ejercicio, o null si ya no queda tiempo. */
  siguiente(segundos) {
    if (segundos >= this.plan.minutos * 60) return null;
    const f = this.plan.fases[this.fase];
    if (f && this.enFase >= f.min * 60 && this.fase < this.plan.fases.length) (this.fase++, (this.enFase = 0));
    this.n++;
    const vuelve = this.vuelven.findIndex((x) => x.cuando <= this.n);
    if (vuelve >= 0) return { ...this.vuelven.splice(vuelve, 1)[0].e, repetido: true };
    const vista = this.presentadas.findIndex((x) => x.cuando <= this.n);
    if (vista >= 0) return this._dar(this.presentadas.splice(vista, 1)[0].e);
    const id = this.actual.id;
    if (id === 'repaso') {
      // 9C: si solo queda una por preguntar, espera a un par de ejercicios del foco: recién vista no se recuerda, se copia.
      const e = this.repaso.shift() || (this.presentadas.length > 1 && this.presentadas.shift().e);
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
    if (this.presentadas.length) return this._dar(this.presentadas.shift().e);
    return this.vuelven.length ? { ...this.vuelven.shift().e, repetido: true } : null;
  }

  _dar(e) {
    this.vistos.add(e.clave);
    if (e.paraTi) gen.marcar(e.clave, 'silencio', this.plan.hoy); // hoy ya no sale en la lección
    return e;
  }

  /** Ya viste la palabra nueva: se pregunta tres ejercicios después. */
  presentada(e) {
    repaso.guardarNueva(e.item, this.plan.hoy);
    this.presentadas.push({ e: deVocab(e.item), cuando: this.n + 3 });
  }
  /** «Ya la sé»: se comprueba en el momento, escribiéndola. */
  comprobar(e) {
    return { ...deVocab(e.item, { escribir: true }), nueva: e };
  }
  /** Acertó sin verla: queda dominada y entra otra. Si falló, sigue el camino de las nuevas. */
  comprobada(e, bien) {
    if (!bien) return this.presentada(e.nueva);
    repaso.yaLaSabe(e.item, this.plan.hoy);
    this.sabidas = (this.sabidas || 0) + 1;
    const otra = repaso.otraNueva([...this.vistos].filter((c) => c.startsWith('v:')).map((c) => c.slice(2).replace(/:nueva$/, '')).concat(this.repaso.filter((x) => x.tipo === 'nueva').map((x) => x.en)), e.item.ref.extra);
    if (otra) this.repaso.unshift(presentacion(otra));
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
      apuntar(e.tema, 'escrito', bien, this.plan.hoy);
      if (e.comprueba) this.marcarHoy('comprobadas', comprobadas(this.plan.hoy) + 1);
    }
    if (!e.practica && (e.item || /\.[hf]\d+$/.test(e.clave))) anotarForma(e.clave, e.modo || 'escribir', bien, { hoy: this.plan.hoy, compara: !!e.compara, explica: e.item && e.item.ref.explica });
    if (e.item) repaso.registrar(e.item, bien, this.plan.hoy);
    else if (e.paraTi) gen.anotar(e.clave, bien, this.plan.hoy);
    else if (/\.[hf]\d+$/.test(e.clave) && !e.practica) apuntarItem(e.clave, bien, this.plan.hoy);
    guardar();
  }

  /** «Este está mal»: fuera, sin contar, tampoco en su segunda vuelta. */
  retirar(e) {
    gen.retirar(e.clave);
    this.vuelven = this.vuelven.filter((v) => v.e.clave !== e.clave);
  }

  marcarHoy(id, valor = true) {
    const st = estado();
    if (!st.hoy || st.hoy.fecha !== this.plan.hoy) st.hoy = { fecha: this.plan.hoy };
    st.hoy[id] = valor;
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
      manana: Object.values(estado().items).filter(([, f]) => f === manana).length + repaso.pendientes(manana).filter((x) => x.tipo !== 'palabra' && !x.nueva).length,
    };
  }
}

function apuntarItem(clave, bien, hoy) {
  const st = estado();
  const p = (st.items[clave] || [0])[0];
  const nuevo = bien ? Math.min(p + 1, DIAS.length) : 0;
  st.items[clave] = [nuevo, sumarDias(hoy, bien ? DIAS[Math.min(nuevo, DIAS.length - 1)] : 1)];
}

/** Lo que la tutora debe saber de tu práctica escrita (va en su perfil del alumno). */
export function paraTutora() {
  const m = mapa();
  const id = foco().id; // del foco ya se habla aparte
  const debil = m.filter((x) => x.estado === 'cuesta' && x.pct !== null && x.id !== id).slice(0, 3).map((x) => x.estructura);
  const firme = m.filter((x) => x.estado === 'dominada' && !x.usada && x.id !== id).slice(-4).map((x) => x.estructura);
  const l = [];
  if (debil.length) l.push(`still weak: ${debil.join('; ')}`);
  if (firme.length) l.push(`solid in writing, now get them to SAY it: ${firme.join('; ')}`);
  return l.length ? `- Grammar practice: ${l.join('. ')}.` : '';
}
