// Fase 2B: la escalera de español. En qué idioma te habla la tutora: 5 peldaños, de mucho español a todo en inglés.
// - NO es el nivel A0-B2 (store.js). El nivel dice cuánto inglés sabes (lo juzga Gemini en el resumen); el peldaño
//   dice cuánto español usa la tutora contigo. El peldaño de partida sale del nivel (PARTIDA) y luego sube con su
//   propio criterio (sesiones buenas). Así no hay dos «subidas» que se contradigan: el nivel se celebra en el resumen
//   y el peldaño lo anuncia la tutora al abrir la siguiente charla (decidido por Claude).
// - Sube solo con 3 sesiones buenas seguidas. NUNCA baja solo. Baja si tú lo pides: «Más español» (solo esa charla)
//   o el selector de Perfil (fijo).
// - Todo va dentro de la MISMA petición del turno: la instrucción del peldaño entra en el prompt del sistema.
import { db, guardar, NIVELES } from './store.js';
import { hoyLocal } from './util.js';
import { idiomaDe, frasesDe } from './idioma.js';

export const TOTAL = 5;
export const BUENAS_PARA_SUBIR = 3;
export const TURNOS_MIN = 5; // una charla con menos turnos tuyos no cuenta (ni suma ni rompe la cuenta)

/** Los 5 peldaños: nombre para ti, meta de % de español de lo que dice la tutora e instrucción (en inglés) para Gemini. */
export const PELDANOS = [
  null,
  {
    n: 1,
    nombre: 'Mucho español',
    detalle: 'Te saluda, explica y anima en español; pregunta en inglés muy corto y te lo repite en español.',
    meta: '≥ 50 %',
    instruccion:
      'LANGUAGE RUNG 1 of 5 (beginner: needs a lot of Spanish). Every sentence must be entirely in ONE language. "respuesta_en" MUST follow this exact pattern: ' +
      '(1) one or two short sentences IN SPANISH (neutral Latin American) that react warmly to the student\'s idea, explain or encourage; ' +
      '(2) your question IN ENGLISH, very short (7 words or fewer, A1 words); (3) the SAME question again IN SPANISH. ' +
      'Example: "¡Qué rico, a mí también me encanta la pizza! What pizza do you like? ¿Qué pizza te gusta?". ' +
      'More than half of the words of "respuesta_en" must be Spanish. "siguiente" follows the same pattern. "respuesta_es" is still the full Spanish version. ' +
      'If you set "reto", write it in English as usual.',
  },
  {
    n: 2,
    nombre: 'Inglés sencillo con ayuda',
    detalle: 'Conversa en inglés sencillo; usa español para corregir, explicar y cuando te atoras.',
    meta: '10-30 %',
    instruccion:
      'LANGUAGE RUNG 2 of 5. "respuesta_en" is in simple English (A1-A2 words, short sentences). Add Spanish ONLY when the student is stuck ' +
      '(they used Spanish, said "I don\'t know" or "no sé", answered with only 1-3 words, or seem lost): then END "respuesta_en" with ONE short sentence entirely IN SPANISH ' +
      'that helps them answer (explain your question or give a sentence starter, e.g. "Puedes empezar con «I like…»."). Otherwise there is NO Spanish at all in "respuesta_en". ' +
      'Corrections are explained in Spanish in "porque_es".',
  },
  {
    n: 3,
    nombre: 'Inglés; español solo para el porqué',
    detalle: 'Te habla en inglés; el español solo aparece en el «porqué» de la corrección.',
    meta: '< 10 %',
    instruccion:
      'LANGUAGE RUNG 3 of 5. "respuesta_en" and "siguiente" are 100% English: NEVER Spanish, even if the student is stuck or writes in Spanish ' +
      '(then use simpler English and give a short example answer). The ONLY Spanish allowed is "porque_es" inside "correccion".',
  },
  {
    n: 4,
    nombre: 'Todo en inglés (palabra clave en español)',
    detalle: 'Todo en inglés; el porqué en inglés sencillo con la palabra clave en español.',
    meta: '< 5 %',
    instruccion:
      'LANGUAGE RUNG 4 of 5. Everything you say is 100% English, including "porque_en" (simple English, 15 words or fewer). ' +
      'The app adds the Spanish key term (the "categoria") after your "porque_en" by itself: do not add Spanish anywhere.',
  },
  {
    n: 5,
    nombre: 'Todo en inglés',
    detalle: 'Todo en inglés, también el porqué de la corrección.',
    meta: '0 %',
    instruccion: 'LANGUAGE RUNG 5 of 5. Everything you say is 100% English, including "porque_en" (simple English, 15 words or fewer, NO Spanish words at all).',
  },
];

/** Peldaño de partida según el nivel guardado (decidido por Claude: un peldaño por debajo desde A2, para empezar cómodo). */
export const PARTIDA = { A0: 1, A1: 2, A2: 2, B1: 3, B2: 4 };

const acotar = (n) => Math.min(TOTAL, Math.max(1, Math.round(Number(n) || 1)));

/** Estado guardado en db().perfil.peldano: {actual, buenas, historial, anunciar}. Se crea la primera vez desde el nivel. */
export function estado() {
  const p = db().perfil;
  if (!p) return { actual: 2, buenas: 0, historial: [], anunciar: null };
  if (!p.peldano || typeof p.peldano !== 'object') {
    const inicial = PARTIDA[p.nivel] || 2;
    p.peldano = { actual: inicial, buenas: 0, historial: [{ de: null, a: inicial, fecha: hoyLocal(), motivo: `partida (nivel ${p.nivel || 'A1'})` }], anunciar: null };
    guardar();
  }
  p.peldano.actual = acotar(p.peldano.actual);
  return p.peldano;
}

export const actual = () => estado().actual;

/** Fija el peldaño a mano (selector de Perfil). La cuenta de sesiones buenas vuelve a 0. */
export function fijar(n, motivo = 'a mano (Perfil)') {
  const e = estado();
  const a = acotar(n);
  if (a === e.actual) return e;
  e.historial = [...(e.historial || []), { de: e.actual, a, fecha: hoyLocal(), motivo }];
  e.actual = a;
  e.buenas = 0;
  e.anunciar = null;
  guardar();
  return e;
}

/**
 * ¿La charla fue «buena»? (decidido por Claude)
 * d = {turnosTuyos, turnosIngles, respuestasTutora, traducir, masEspanol, nivelSesion, nivel}
 * Buena = ≥ 5 turnos tuyos, ≥ 80 % de ellos en inglés, «Traducir» ≤ 1 por cada 4 respuestas de la tutora (mínimo 1),
 * 0 «Más español» y nivel de la charla ≥ tu nivel. Con menos de 5 turnos (y sin «Más español») no cuenta: neutra.
 */
export function evaluar(d) {
  const faltas = [];
  const permitidos = Math.max(1, Math.floor((d.respuestasTutora || 0) / 4));
  if ((d.masEspanol || 0) > 0) faltas.push({ id: 'mas-espanol', texto: 'Pediste «Más español» en esa charla.' });
  if ((d.turnosTuyos || 0) < TURNOS_MIN) {
    if (!faltas.length) return { cuenta: false, buena: false, faltas: [{ id: 'turnos', texto: `Habla al menos ${TURNOS_MIN} turnos en una charla (en la última: ${d.turnosTuyos || 0}).` }] };
    faltas.push({ id: 'turnos', texto: `Habla al menos ${TURNOS_MIN} turnos en una charla (en la última: ${d.turnosTuyos || 0}).` });
  }
  const pctIngles = d.turnosTuyos ? d.turnosIngles / d.turnosTuyos : 0;
  if (d.turnosTuyos >= TURNOS_MIN && pctIngles < 0.8) faltas.push({ id: 'ingles', texto: `Contesta en inglés al menos 8 de cada 10 turnos (en la última: ${d.turnosIngles} de ${d.turnosTuyos}).` });
  if ((d.traducir || 0) > permitidos) faltas.push({ id: 'traducir', texto: `Usa «Traducir» como mucho ${permitidos} ${permitidos === 1 ? 'vez' : 'veces'} en una charla así (en la última: ${d.traducir}).` });
  const iS = NIVELES.indexOf(d.nivelSesion);
  const iN = Math.max(0, NIVELES.indexOf(d.nivel || 'A1'));
  if (iS < iN) faltas.push({ id: 'nivel', texto: `Que tu nivel en la charla llegue a ${NIVELES[iN]} (en la última: ${d.nivelSesion || 'sin dato'}).` });
  return { cuenta: true, buena: faltas.length === 0, faltas };
}

/**
 * Al terminar una charla: suma o reinicia la cuenta y sube un peldaño con 3 buenas seguidas (tope 5). Nunca baja.
 * Devuelve {subio, de, a, buena, cuenta, faltas, buenas}.
 */
export function registrarSesion(d) {
  const e = estado();
  const ev = evaluar({ ...d, nivel: d.nivel || (db().perfil && db().perfil.nivel) });
  const de = e.actual;
  let subio = false;
  if (ev.cuenta) {
    e.buenas = ev.buena ? (e.buenas || 0) + 1 : 0;
    if (e.buenas >= BUENAS_PARA_SUBIR && e.actual < TOTAL) {
      e.actual += 1;
      e.buenas = 0;
      e.anunciar = { de, a: e.actual, fecha: hoyLocal() };
      e.historial = [...(e.historial || []), { de, a: e.actual, fecha: hoyLocal(), motivo: `${BUENAS_PARA_SUBIR} charlas buenas seguidas` }];
      subio = true;
    } else if (e.actual >= TOTAL) e.buenas = Math.min(e.buenas, BUENAS_PARA_SUBIR);
  }
  e.ultima = { fecha: hoyLocal(), ...ev, datos: d };
  guardar();
  return { subio, de, a: e.actual, buena: ev.buena, cuenta: ev.cuenta, faltas: ev.faltas, buenas: e.buenas };
}

/** Anuncio pendiente de subida (se dice al abrir la siguiente charla y se borra). */
export function tomarAnuncio() {
  const e = estado();
  const a = e.anunciar;
  if (!a) return null;
  e.anunciar = null;
  guardar();
  return a;
}

/** Lo que dice la tutora (en español, sin pedir nada a Gemini) al abrir la charla después de subir. */
export const textoAnuncio = (a) => [`¡Subiste al peldaño ${a.a} de ${TOTAL}!`, a.a >= TOTAL ? 'Hoy te voy a hablar todo en inglés.' : 'Hoy te voy a hablar un poco más en inglés.'];

// ---------- Prompt ----------
export const instruccion = (n) => PELDANOS[acotar(n)].instruccion;

/** Para la apertura: el peldaño también manda en el saludo. */
export function instruccionApertura(n) {
  n = acotar(n);
  if (n === 1) return 'Follow LANGUAGE RUNG 1: greet and set the scene IN SPANISH, then ask your short question in English and repeat it in Spanish.';
  if (n === 2) return 'Follow LANGUAGE RUNG 2: the opening is in simple English (no Spanish).';
  return `Follow LANGUAGE RUNG ${n}: the opening is 100% English.`;
}

/** Aviso dentro del turno siguiente cuando tocas «Más español» (va en la misma petición, no gasta otra). */
export function avisoMasEspanol(n) {
  n = acotar(n);
  return n <= 2
    ? `[LANGUAGE] The student just tapped "More Spanish, please". From now on follow LANGUAGE RUNG ${n} (see the system prompt). Start "respuesta_en" with ONE short sentence IN SPANISH acknowledging it (e.g. "¡Claro, te hablo con más español!").`
    : `[LANGUAGE] The student just tapped "More Spanish, please". From now on follow LANGUAGE RUNG ${n} (see the system prompt): use simpler, slower English. Start "respuesta_en" with a short English sentence acknowledging it (e.g. "Sure, I'll keep it simple.").`;
}

// ---------- Lo que dice la app según el peldaño ----------
/**
 * Filtro de frases de la respuesta (en el teléfono): garantiza la regla del peldaño aunque Gemini la siga «suave».
 * - Peldaños 3-5: una frase en español NO se dice ni se muestra.
 * - Peldaño 2: como mucho 2 frases en español por respuesta.
 * - Peldaño 1: si Gemini no puso nada en español, al final se añade la pregunta en español (sacada de «respuesta_es»).
 */
export class FiltroIdioma {
  constructor(n) {
    this.n = acotar(n);
    this.es = 0;
    this.omitidas = [];
  }

  /** {ok, idioma} para una frase que llega. */
  frase(f) {
    const idioma = idiomaDe(f);
    if (idioma === 'es') {
      if (this.n >= 3 || (this.n === 2 && this.es >= 2)) {
        this.omitidas.push(f);
        return { ok: false, idioma };
      }
      this.es++;
    }
    return { ok: true, idioma };
  }

  /** Peldaño 1 sin nada en español: la pregunta en español de «respuesta_es» (o su última frase). */
  complemento(respuestaEs) {
    if (this.n !== 1 || this.es > 0) return null;
    const fs = frasesDe(respuestaEs).filter((f) => idiomaDe(f) === 'es');
    if (!fs.length) return null;
    const pregunta = [...fs].reverse().find((f) => /\?/.test(f)) || fs[fs.length - 1];
    this.es++;
    return pregunta;
  }
}

/**
 * La frase del día: en los peldaños 1-2 la tutora la explica en español («ensenanza_es», que ya llega en la misma
 * respuesta); desde el 3, en inglés. (Medido el 17-dic: explicada en inglés bajaba el peldaño 1 de 69 % a 42 %.)
 */
export const ensenanzaDe = (n, e) => (!e ? '' : acotar(n) <= 2 && e.ensenanza_es ? e.ensenanza_es : e.ensenanza_en || '');

/** Aplica el filtro a un texto entero (lo usan las pruebas y el historial que se manda a Gemini). */
export function procesar(respuestaEn, respuestaEs, n) {
  const filtro = new FiltroIdioma(n);
  const frases = [];
  for (const f of frasesDe(respuestaEn)) {
    const r = filtro.frase(f);
    if (r.ok) frases.push({ t: f, idioma: r.idioma });
  }
  const extra = filtro.complemento(respuestaEs);
  if (extra) frases.push({ t: extra, idioma: 'es' });
  return { frases, texto: frases.map((x) => x.t).join(' '), omitidas: filtro.omitidas, extra };
}

// Banco en español para el peldaño 1 (en los demás peldaños la tutora usa su banco en inglés).
const BANCO_ES = {
  reaccion: { almost: ['¡Casi!', '¡Muy cerca!'], not_quite: ['Todavía no.', 'Casi, pero no.'], se_dice: ['Mira cómo se dice.', 'En inglés se dice distinto.'] },
  celebra: ['¡Perfecto!', '¡Eso es!', '¡Muy bien, así se dice!', '¡Exacto!'],
  otraVez: ['Una vez más:', 'Otra vez, despacio:'],
  rescate: ['Tranquilo, se dice así:', 'No pasa nada. Escucha:'],
};
export const bancoEspanol = (n) => (acotar(n) === 1 ? BANCO_ES : null);
const alAzar = (l) => l[Math.floor(Math.random() * l.length)];

/** Frase del banco local según el peldaño: en el 1 en español; si no, null (la tutora usa la suya en inglés). */
export function fraseBanco(n, tipo, nivel) {
  if (acotar(n) !== 1) return null;
  const b = BANCO_ES[tipo];
  return alAzar(nivel ? b[nivel] || b.almost : b);
}

/**
 * Partes de la corrección («dilo») según el peldaño:
 * - porqué: 1-3 en español («porque_es»); 4-5 en inglés («porque_en»; si no llegó, se omite: nunca español en el 5).
 * - peldaño 4: la app añade la palabra clave en español, la etiqueta «categoria» que ya llega en español
 *   («(pasado simple)»). Medido el 17-dic: pedírselo a Gemini no bastaba (0 de 2 correcciones la traían).
 * - «Dilo así:» en español en el peldaño 1; «Say it:» en los demás. La frase modelo siempre en inglés.
 */
export function partesCorreccion(n, c) {
  n = acotar(n);
  const porque = n <= 3 ? c.porque_es || '' : String(c.porque_en || '').trim();
  const clave = n === 4 && porque && c.categoria ? `(${String(c.categoria).trim()}).` : '';
  return {
    porque,
    porqueIdioma: n <= 3 ? 'es' : 'en',
    clave,
    dilo: n === 1 ? [{ t: 'Dilo así:', idioma: 'es' }, { t: c.modelo, idioma: 'en' }] : [{ t: `Say it: ${c.modelo}`, idioma: 'en' }],
  };
}
