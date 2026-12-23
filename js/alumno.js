// La ficha del alumno: lo único que la app sabe de cada estructura. De aquí leen lecciones, rutina, charla, silencio y Progreso.
// db().alumno = {
//   temas: { 'a2-04': { escrito: {h, dias, ultimo}, hablado: {h, dias, ultimo, diasBien, ultimoBien} } },
//   avances: [{id, a, fecha}],   // cuándo pasó cada estructura a 'camino', 'dominada' o 'usada'
//   foco: {id, desde, revisado, h, motivo}, cola: [ids],   // la estructura del día y las que esperan turno
//   abiertas: [ids], migrado
// }
// h es la lista de las últimas 8 respuestas ('1' bien, '0' mal). No pinta nada.
import { db, guardar, NIVELES } from './store.js';
import { hoyLocal } from './util.js';
import { LECCIONES, leccion } from './lecciones-datos.js';
import { palabras } from './repeticion.js';
import { seVe } from './huellas.js';

const MEMORIA = 8;
const DIAS_FOCO = 3;
const DIAS_OLVIDO = 60;

/** Cada estructura dicha en dos o tres palabras (los títulos de las lecciones son frases de ejemplo). */
export const NOMBRES = {
  'a1-01': 'presentarte', 'a1-02': 'decir la edad', 'a1-03': 'a y an con profesiones', 'a1-04': 'decir de dónde eres',
  'a1-05': 'preguntas con are', 'a1-06': 'negar con am, is, are', 'a1-07': 'mi, tu y su', 'a1-08': 'presente simple',
  'a1-09': 'la «s» de he y she', 'a1-10': 'negar con don’t', 'a1-11': 'negar con doesn’t', 'a1-12': 'preguntas con do',
  'a1-13': 'preguntas con does', 'a1-14': 'there is y there are', 'a1-15': 'usually, never y la hora', 'a1-16': 'can y can’t',
  'a1-17': 'pedir con can', 'a1-18': 'lo que pasa ahora', 'a1-19': 'preguntar por lo de ahora', 'a1-20': 'gustos con -ing',
  'a1-21': 'how much y how many', 'a1-22': 'in, on y at con fechas',
  'a2-01': 'was y were', 'a2-02': 'pasado regular', 'a2-03': 'pasado irregular', 'a2-04': 'pasado negativo', 'a2-05': 'preguntas en pasado',
  'a2-06': 'where, when y what con did', 'a2-07': 'planes con going to', 'a2-08': 'futuro con will', 'a2-09': 'comparar con -er',
  'a2-10': 'comparar con more', 'a2-11': 'el más y el mejor', 'a2-12': 'disculparte', 'a2-13': 'obligaciones con have to',
  'a2-14': 'consejos con should', 'a2-15': 'have you ever', 'a2-16': 'I’ve never', 'a2-17': 'for y since', 'a2-18': 'pedir con I’d like',
  'a2-19': 'bored y boring', 'a2-20': 'do y make',
  'b1-01': 'pasado continuo', 'b1-02': 'used to', 'b1-17': 'I’ve done o I did', 'b1-04': 'already, yet y just', 'b1-05': 'condicional con will',
  'b1-18': 'nobody y anybody', 'b1-07': 'obligar y prohibir', 'b1-08': 'might y could', 'b1-09': 'who, that y which', 'b1-10': 'verbos con -ing o to',
  'b1-11': 'estar acostumbrado', 'b1-12': 'too y enough', 'b1-13': 'voz pasiva', 'b1-14': 'pedir algo a alguien', 'b1-15': 'phrasal verbs',
  'b1-16': 'preguntas indirectas',
  'b2-01': 'condicional imaginario', 'b2-02': 'deseos con I wish', 'b2-03': 'condicional del pasado', 'b2-04': 'should have y could have',
  'b2-05': 'pasado anterior', 'b2-06': 'have been + -ing', 'b2-07': 'contar lo que dijo otro', 'b2-08': 'deducir con must have',
  'b2-09': 'encargar algo a otro', 'b2-10': 'although y despite', 'b2-11': 'preferir con I’d rather', 'b2-12': 'cuanto más, más',
  'b2-13': 'matizar opiniones', 'b2-14': 'destacar con what',
};
export const nombreDe = (id) => NOMBRES[id] || (leccion(id) || {}).titulo || id;
export const Mayus = (t) => t.charAt(0).toUpperCase() + t.slice(1);

// ---------- ¿A qué estructura pertenece un error? ----------
const IRREGULAR = /\b(went|had|ate|saw|bought|came|did|made|took|got|gave|said|told|found|left|slept|knew|thought|wrote|drank|ran|met|spent)\b/;
const TERCERA = /third person|3rd person|tercera persona|3\W*(a|ª|ra|era)?\W* persona|agreement|concordancia|subject.verb/; // la tutora escribe «presente simple (3a persona)»
/** Reglas [categoría, frase corregida, lección]; gana la primera que encaja. */
const REGLAS = [
  [null, /\b(am|is|are|'m|'s|'re) \d+( years old)?\b/, 'a1-02', (e) => /\b(have|has)\b/.test(e.dijiste)],
  [null, /\b(some|any|no)(body|one|thing|where)\b|\bno one\b/, 'b1-18', (e) => /(n['’]t|\bnot?|\bnever)\b.*\b(no(body|thing|where)|no one|some(body|one|thing|where))\b|\b(nobody|nothing|no one)\b.*(n['’]t|\bnot)\b/.test(e.dijiste)],
  [/perfect|past|pasado/, /^(?!.*\b(had|have|has)\b).*\b(yesterday|ago|last|when)\b/, 'b1-17', (e) => /(\bhave|\bhas|['’]ve) (?!(a|an|the|to|my|your|some|no)\b)[a-z]+/.test(e.dijiste)],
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
  [TERCERA, /\bdoesn't\b/, 'a1-11'],
  [TERCERA, /\bdoes\b/, 'a1-13'],
  [TERCERA, /\bthere (is|are)\b/, 'a1-14'],
  [TERCERA, null, 'a1-09'],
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
  [/preposit|preposic/, /\b(in|on|at) (the (morning|afternoon|evening|weekend|\d)|night|noon|weekends|\d|(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|mon|tues|wednes|thurs|fri|satur|sun)|summer|winter|spring|fall|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)/, 'a1-22'], // solo las de fechas y horas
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

// ---------- La ficha y su migración ----------
const diasEntre = (f, hoy) => (f ? Math.round((new Date(`${hoy}T12:00:00`) - new Date(`${f}T12:00:00`)) / 864e5) : 99);
const VACIO = () => ({ h: '', dias: 0, ultimo: null });

export function ficha() {
  const d = db();
  if (!d.alumno || typeof d.alumno !== 'object' || !d.alumno.temas) {
    d.alumno = migrada(d);
    guardar();
  }
  const f = d.alumno;
  f.avances = f.avances || [];
  f.cola = f.cola || [];
  f.abiertas = f.abiertas || [];
  return f;
}

/**
 * Una sola vez: lo que ya había (práctica en silencio, huecos de las lecciones hechas y errores) pasa a la ficha.
 * Lo viejo se queda donde estaba. Los huecos de una lección cuentan como un solo día.
 */
function migrada(d) {
  const temas = {};
  const de = (id) => (temas[id] = temas[id] || { escrito: VACIO(), hablado: VACIO() });
  const callado = (d.silencio && d.silencio.temas) || {};
  const hechas = (d.lecciones && d.lecciones.hechas) || {};
  for (const l of LECCIONES) {
    const s = callado[l.id];
    const x = hechas[l.id];
    const total = x ? Math.min(MEMORIA, Number(x.huecosTotal) || 0) : 0;
    const bien = Math.min(total, Number(x && x.huecosBien) || 0);
    const deLeccion = '0'.repeat(total - bien) + '1'.repeat(bien);
    const deSilencio = s && typeof s.h === 'string' ? s.h.replace(/[^01]/g, '') : '';
    if (!deLeccion && !deSilencio) continue;
    const ultimo = (deSilencio && s.ultimo) || (x && x.fecha) || null;
    const otroDia = deLeccion && (!deSilencio || x.fecha !== s.ultimo) ? 1 : 0;
    de(l.id).escrito = { h: (deLeccion + deSilencio).slice(-MEMORIA), dias: (deSilencio ? Number(s.dias) || 1 : 0) + otroDia, ultimo };
  }
  // Los errores que siguen vivos entran como fallos al hablar: 2 como mucho por estructura, para que uno viejo no la marque para siempre.
  for (const e of d.errores || []) {
    if (!e || e.dominado || !e.mejor || /^lecci[oó]n «/i.test(e.categoria || '')) continue; // los de lección ya cuentan arriba
    const id = temaDe(e);
    if (!id) continue;
    const o = de(id).hablado;
    const fecha = e.ultima || null;
    if (o.h.length < 2) o.h = (o.h + '0'.repeat(Math.max(1, e.veces || 1))).slice(0, 2);
    if (fecha && fecha !== o.ultimo) o.dias++;
    if (fecha && fecha > (o.ultimo || '')) o.ultimo = fecha;
  }
  // La lección que tenías abierta sigue abierta, aunque sea de un nivel que aún no toca.
  const sigue = LECCIONES.find((l) => !hechas[l.id]);
  return { temas, avances: [], foco: null, cola: [], abiertas: sigue && LECCIONES.some((l) => hechas[l.id]) ? [sigue.id] : [], migrado: hoyLocal() };
}

const historial = (id) => ficha().temas[id] || { escrito: VACIO(), hablado: VACIO() };
const aciertos = (h) => [...h].filter((c) => c === '1').length;

/** Al hablar: 2 aciertos en días distintos y 70 % bien en las últimas 6. */
const esUsada = (o) => (o.diasBien || 0) >= 2 && aciertos(o.h.slice(-6)) / Math.max(1, Math.min(6, o.h.length)) >= 0.7;

/**
 * Apunta una respuesta. canal: 'escrito' (leer, elegir, armar, escribir) o 'hablado' (dicho en voz alta).
 * Es la única puerta de entrada a la ficha.
 */
export function apuntar(id, canal, bien, hoy = hoyLocal()) {
  if (!leccion(id) || typeof bien !== 'boolean') return;
  const f = ficha();
  const t = (f.temas[id] = f.temas[id] || { escrito: VACIO(), hablado: VACIO() });
  const antes = estadoUno(id, hoy);
  const x = (t[canal] = t[canal] || VACIO());
  x.h = (x.h + (bien ? '1' : '0')).slice(-MEMORIA);
  if (x.ultimo !== hoy) x.dias++;
  x.ultimo = hoy;
  if (canal === 'hablado' && bien && x.ultimoBien !== hoy) {
    x.diasBien = (x.diasBien || 0) + 1;
    x.ultimoBien = hoy;
  }
  if (f.foco && f.foco.id === id) f.foco.h = ((f.foco.h || '') + (bien ? '1' : '0')).slice(-MEMORIA);
  const ahora = estadoUno(id, hoy);
  const avance = (a) => f.avances.push({ id, a, fecha: hoy });
  if (ahora.usada && !antes.usada) avance('usada');
  if (ahora.estado !== antes.estado && (ahora.estado === 'dominada' || (ahora.estado === 'camino' && antes.estado !== 'dominada'))) avance(ahora.estado);
  f.avances = f.avances.slice(-160);
  guardar();
}

/** Una corrección de la tutora: fallo en su estructura (si la tiene). Devuelve la estructura. */
export function apuntarCorreccion(c, { hablado = true } = {}) {
  const id = c && temaDe({ categoria: c.categoria, dijiste: c.dijiste, mejor: c.mejor || c.modelo });
  if (id) apuntar(id, hablado ? 'hablado' : 'escrito', false);
  return id;
}

/** Las estructuras que el resumen de la charla puede reconocer: hasta tu nivel y uno más. */
export const reconocibles = () => LECCIONES.filter((l) => NIVELES.indexOf(l.nivel) <= nivelNum() + 1);

/**
 * Lo que el resumen vio en tu charla: [{id, bien, frase}]. Solo se acepta si la estructura existe, si la frase salió de tu
 * boca (repetir la corrección no cuenta) y si en ella se ve esa estructura. Si esa frase ya fue corregida por la misma
 * estructura no suma acierto, y su fallo ya se apuntó. Lo escrito va a «escrito». Devuelve lo aceptado.
 */
export function deLaCharla(sesion, lista) {
  const plano1 = (t) => ` ${palabras(t).join(' ')} `;
  const mios = sesion.turnos.filter((t) => t.quien === 'yo' && t.texto && !t.repeticion).map((t) => ({ audio: !!t.audio, texto: plano1(t.texto) }));
  const corregidas = (sesion.correcciones || []).map((c) => ({ id: temaDe({ ...c, mejor: c.mejor || c.modelo }), dijiste: plano1(c.dijiste) }));
  const ids = new Set(reconocibles().map((l) => l.id));
  const out = [];
  for (const e of (Array.isArray(lista) ? lista : []).slice(0, 8)) {
    if (!e || !ids.has(e.id) || typeof e.bien !== 'boolean') continue;
    const frase = plano1(e.frase);
    if (frase.trim().split(' ').length < 2) continue;
    const turno = mios.find((t) => t.texto.includes(frase));
    if (!turno) continue;
    if (corregidas.some((c) => c.id === e.id && (turno.texto.includes(c.dijiste) || c.dijiste.includes(frase)))) continue;
    if (e.bien && !seVe(e.id, frase.trim())) continue;
    if (out.some((x) => x.id === e.id && x.bien === e.bien)) continue;
    out.push({ id: e.id, bien: e.bien, frase: String(e.frase), canal: turno.audio ? 'hablado' : 'escrito' });
  }
  return out;
}

/** Apunta en la ficha lo aceptado del resumen. */
export function apuntarCharla(sesion, lista) {
  const buenas = deLaCharla(sesion, lista);
  for (const e of buenas) apuntar(e.id, e.canal, e.bien);
  return buenas;
}

// ---------- Cuánto dominas cada estructura ----------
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

function estadoUno(id, hoy, err = erroresPorTema()) {
  const l = leccion(id);
  const { escrito, hablado } = historial(id);
  const hecha = !!((db().lecciones && db().lecciones.hechas) || {})[id];
  const h = escrito.h + hablado.h;
  const bien = aciertos(h);
  const pct = h.length ? bien / h.length : null;
  const e = err[id];
  const vivo = !!e && diasEntre(e.ultima, hoy) <= 21;
  const domina = escrito.h.length >= 6 && aciertos(escrito.h) / escrito.h.length >= 0.85 && escrito.dias >= 2;
  let estado = 'nueva';
  if (domina) estado = 'dominada';
  else if ((vivo && !(h.length >= 6 && pct >= 0.85)) || (h.length >= 3 && pct < 0.7)) estado = 'cuesta';
  else if (h.length || hecha) estado = 'camino';
  const porque =
    estado === 'cuesta'
      ? vivo ? `Lo fallaste ${e.veces} ${e.veces === 1 ? 'vez' : 'veces'}: «${e.ejemplo.dijiste}»` : `Aciertas ${bien} de cada ${h.length}`
      : estado === 'dominada'
        ? `${aciertos(escrito.h)} de tus últimas ${escrito.h.length}, en ${escrito.dias} días distintos`
        : estado === 'camino' ? (h.length ? `Aciertas ${bien} de ${h.length}` : 'Lección hecha: falta afianzarla') : 'Aún no la practicas';
  const ultimo = [escrito.ultimo, hablado.ultimo].filter(Boolean).sort().pop() || null;
  return { id, nivel: l.nivel, titulo: l.titulo, nombre: nombreDe(id), estructura: l.estructura, estado, usada: esUsada(hablado), pct, porque, bien, total: h.length, veces: e ? e.veces : 0, vivo, error: e ? e.ejemplo : null, ultimo };
}

/** Todas las estructuras con su estado: 'cuesta' | 'camino' | 'dominada' | 'nueva', si ya la usas al hablar, y el porqué en español. */
export function mapa(hoy = hoyLocal()) {
  const err = erroresPorTema();
  return LECCIONES.map((l) => estadoUno(l.id, hoy, err));
}

/** Resumen por nivel: cuántas estructuras dominas de A1 a B2. */
export function camino(m = mapa()) {
  return ['A1', 'A2', 'B1', 'B2'].map((nivel) => {
    const de = m.filter((x) => x.nivel === nivel);
    const n = (e) => de.filter((x) => x.estado === e).length;
    return { nivel, total: de.length, dominada: n('dominada'), camino: n('camino'), cuesta: n('cuesta'), usada: de.filter((x) => x.usada).length };
  });
}

export const nivelNum = () => Math.max(1, NIVELES.indexOf((db().perfil && db().perfil.nivel) || 'A1'));

/** ¿Ya tienes el 60 % de tu nivel en camino o dominado? Entonces se abre el siguiente. */
export function nivelListo(m = mapa()) {
  const propias = m.filter((x) => NIVELES.indexOf(x.nivel) === nivelNum());
  return !!propias.length && propias.filter((x) => x.estado === 'dominada' || x.estado === 'camino').length / propias.length >= 0.6;
}

/** Las estructuras que tocan, la más urgente primero. */
export function prioridad(hoy = hoyLocal(), m = mapa(hoy)) {
  const nv = nivelNum();
  const listo = nivelListo(m);
  const peso = (x) => {
    const dif = NIVELES.indexOf(x.nivel) - nv;
    let p = dif === 0 ? 3 : dif === -1 ? 1.5 : dif < 0 ? 0.5 : dif === 1 ? (listo ? 2.6 : 0.4) : 0.05;
    if (x.vivo) p = Math.max(p, 2.5) + (x.estado === 'cuesta' ? 4 + Math.min(6, x.veces * 1.6) : 1) - Math.max(0, dif - 1) * 2; // lo que fallas al hablar manda, hasta que te sale
    if (x.pct !== null && x.pct < 0.7) p += 3 * (1 - x.pct);
    // Dominada (por escrito): casi no sale, salvo que lleves 60 días sin tocarla, la falles al hablar o aún no la uses.
    if (x.estado === 'dominada') p *= diasEntre(x.ultimo, hoy) >= DIAS_OLVIDO ? 1.05 : x.usada ? 0.15 : x.vivo ? 0.5 : dif === 0 ? 0.3 : 0.15;
    if (x.ultimo === hoy) p *= 0.35; // no machacar lo mismo dos veces el mismo día
    else if (x.ultimo && diasEntre(x.ultimo, hoy) <= 1) p *= 0.75;
    return p;
  };
  return m.map((x, i) => ({ ...x, peso: peso(x) - i * 0.002 })).sort((a, b) => b.peso - a.peso);
}

// ---------- El foco del día ----------
/**
 * La estructura en la que trabajan hoy la lección, la charla y la práctica. Se decide al abrir la app cada día y se
 * mantiene hasta que lleve 6 respuestas con 85 % bien o pasen 3 días. Las que fallaste en un examen pasan primero.
 */
export function foco(hoy = hoyLocal()) {
  const f = ficha();
  const a = f.foco;
  if (a && leccion(a.id)) {
    const lista = (a.h || '').length >= 6 && aciertos(a.h) / a.h.length >= 0.85;
    if (a.revisado === hoy || (!lista && diasEntre(a.desde, hoy) < DIAS_FOCO)) {
      if (a.revisado !== hoy) (a.revisado = hoy), guardar();
      return conPorque(a, hoy);
    }
  }
  const cola = f.cola.filter((id) => leccion(id));
  const nuevo = cola.length ? { id: cola[0], motivo: 'examen' } : { id: elegir(hoy, a && a.id), motivo: null };
  f.cola = cola.slice(1);
  f.foco = { ...nuevo, desde: hoy, revisado: hoy, h: '' };
  guardar();
  return conPorque(f.foco, hoy);
}

/** La primera de la lista; la que acaba de ser foco cede el paso a otra parecida en urgencia. */
function elegir(hoy, anterior) {
  const lista = prioridad(hoy).map((x) => (x.id === anterior ? { ...x, peso: x.peso * 0.2 } : x));
  return lista.reduce((mejor, x) => (x.peso > mejor.peso ? x : mejor)).id;
}

/** Tras un examen sin aprobar: estas estructuras pasan a ser el foco, una detrás de otra. */
export function ponerFocos(ids, hoy = hoyLocal()) {
  const f = ficha();
  const buenas = [...new Set(ids)].filter((id) => leccion(id));
  if (!buenas.length) return;
  f.foco = { id: buenas[0], motivo: 'examen', desde: hoy, revisado: hoy, h: '' };
  f.cola = buenas.slice(1);
  guardar();
}

/** Por qué te toca una estructura, en una frase corta. */
export const porqueDe = (id, hoy = hoyLocal()) => conPorque({ id }, hoy).porqueCorto;

function conPorque(a, hoy) {
  const x = estadoUno(a.id, hoy);
  const sin = diasEntre(x.ultimo, hoy);
  const porque =
    a.motivo === 'examen' ? 'Para tu próximo examen.'
    : x.vivo && x.estado !== 'dominada' ? `Lo fallaste ${x.veces} ${x.veces === 1 ? 'vez' : 'veces'}.`
    : x.estado === 'cuesta' ? `Aciertas ${x.bien} de cada ${x.total}.`
    : x.estado === 'dominada' ? (x.ultimo && sin >= DIAS_OLVIDO ? `Llevas ${sin} días sin practicarlo.` : 'Ya lo escribes bien. Falta decirlo.')
    : x.estado === 'camino' ? 'Vas bien. Falta afianzarlo.'
    : NIVELES.indexOf(x.nivel) > nivelNum() ? `Es lo primero de ${x.nivel}.` : 'Es lo siguiente de tu nivel.';
  return { ...x, motivo: a.motivo || null, desde: a.desde, porqueCorto: porque };
}

/** Lo que toca hoy, en orden: el foco y después la lista de prioridad. */
export function ordenDelDia(hoy = hoyLocal()) {
  const id = foco(hoy).id;
  const lista = prioridad(hoy);
  return [...lista.filter((x) => x.id === id), ...lista.filter((x) => x.id !== id)];
}

/** Estructuras que avanzaron entre dos fechas (ambas incluidas), una vez cada una y con lo mejor que consiguió. */
export function avancesEntre(desde, hasta) {
  const VALE = { camino: 1, dominada: 2, usada: 3 };
  const out = new Map();
  for (const a of ficha().avances) if (a.fecha >= desde && a.fecha <= hasta && VALE[a.a] >= VALE[(out.get(a.id) || { a: 'camino' }).a]) out.set(a.id, a);
  return [...out.values()];
}
