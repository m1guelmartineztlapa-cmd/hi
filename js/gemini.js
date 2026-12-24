// Conexión con Gemini. Cada turno = UNA sola petición que devuelve todo en un JSON.
// Fase 1.2 (verificado en la documentación oficial el 2026-12-11):
// - Streaming (streamGenerateContent?alt=sse): Eva empieza a hablar en cuanto llega su frase.
//   «respuesta_en» va primero en el esquema; el modelo escribe las claves en ese orden.
// - Razonamiento («thinking») al mínimo que permite cada modelo (thinkingConfig.thinkingLevel).
// - Límite de espera de 20 s con AbortController en TODA petición.
// - Errores con su causa: sin internet, tiempo agotado, Google saturado (5xx), límite (429),
//   clave inválida o respuesta inválida.
// - Si el JSON llega roto o incompleto, se recupera la frase de Eva en vez de fallar.
import { leerClave, modoDemo, erroresTop, db, temasRecientes, NIVELES, apodo, norm } from './store.js';
import { escenario } from './datos.js';
import { esperar } from './util.js';
import { EMOCIONES } from './eva.js';
import { tutora } from './tutoras.js';
import { bloquePrompt, recordarFoco } from './aprendizaje.js';
import { serio, peligro, AVISO, AVISO_PELIGRO, AVISO_SIGUE, REGLA_MOMENTO, REGLA_PELIGRO, RESPUESTA_PELIGRO, temaTriste, SALVO } from './serio.js';
import { reconocibles } from './alumno.js';
import { leccion } from './lecciones-datos.js';
import * as frases from './frases.js';
import * as demo from './demo.js';
import * as diag from './diag.js';
import * as peldano from './peldano.js';

/**
 * Modelos probados. El elegido (MODELO) sale de la comparación con medidas reales
 * (ver el informe de ejecución de la fase 1.2). thinkingLevel = el mínimo que admite cada uno.
 */
export const MODELOS = {
  'gemini-3.8-flash': { thinkingLevel: 'low' }, // «minimal» no existe en este modelo
  'gemini-3.5-flash-lite': { thinkingLevel: 'minimal' },
};
// Elegido Flash-Lite: con texto reconocido, Eva empieza a hablar a ~0.9 s (p50) y detectó 8/8 errores;
// gemini-3.8-flash pasó de 20 s en 9 de 12 peticiones (pruebas reales del 2026-12-12).
export const MODELO = 'gemini-3.5-flash-lite';
/** Solo para pruebas: localStorage «hi.modelo» cambia el modelo sin tocar el código. */
export const modelo = () => {
  const m = localStorage.getItem('hi.modelo');
  return m && MODELOS[m] ? m : MODELO;
};
const BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
export const LIMITE_MS = 20000; // límite de espera de cada petición
const ESPERA_429 = 10; // segundos, si Google no indica otra
const ESPERA_MAX_AUTO = 15; // más que esto: no se reintenta solo, se muestra «Reintentar»
const ESPERA_SATURADO = 1500; // ms antes del único reintento cuando Google está saturado (fase 8E)
const MIN_REINTENTO = 3000; // ms: con menos tiempo que esto por delante, el segundo intento no llegaría a contestar
// Pronunciación con audio en el resumen: APAGADA. Con audio el resumen pasó de 20 s (2 de 2 pruebas reales);
// queda para la fase 2. El resumen va solo con texto y nunca se queda colgado.
const AUDIO_EN_RESUMEN = false;

export class ErrorGemini extends Error {
  constructor(tipo, mensaje) {
    super(mensaje);
    this.tipo = tipo; // 'red' | 'tiempo' | 'saturado' | 'limite' | 'clave' | 'invalida' | 'bloqueada' | 'cancelado'
    this.name = `ErrorGemini(${tipo})`;
  }
}

export const MENSAJES = {
  red: 'Sin internet: revisa tu wifi o tus datos y toca «Reintentar».',
  tiempo: 'Gemini tardó más de 20 s en responder. Toca «Reintentar» (se reenvía lo mismo).',
  saturado: 'Los servidores de Google están saturados ahora (no es tu internet). Espera unos segundos y toca «Reintentar».',
  limite: 'Llegaste al límite gratis de Gemini por ahora. Espera un minuto y toca «Reintentar».',
  clave: 'La clave de Gemini no es válida o no tiene permiso. Revísala en Perfil › Clave de Gemini.',
  invalida: 'Gemini devolvió una respuesta que no se pudo leer. Toca «Reintentar».',
  bloqueada: 'Google no dejó que la tutora contestara a ese mensaje. Prueba a decirlo de otra forma.',
  cancelado: 'Se canceló el turno.',
};

// ---------- Esquemas (JSON Schema) ----------
const STR = { type: 'string' };
const NIVEL = { type: 'string', enum: NIVELES };
const MOMENTOS = ['normal', 'serio', 'peligro'];

/** Turno ligero: solo lo que hace falta para seguir hablando. «respuesta_en» primero. */
export const ESQUEMA_TURNO = {
  type: 'object',
  properties: {
    // Fase 8D: lo primero que decide. La app obedece: en «serio» no hay reto ni broma; en «peligro» enseña dónde pedir ayuda.
    momento: { type: 'string', enum: MOMENTOS },
    // Fase 1.4: true cuando el texto parece mal reconocido por el teléfono y Eva pregunta «Did you mean…?» (sin error).
    // Va ANTES de «respuesta_en» (unos pocos caracteres): así el modelo lo decide antes de escribir la respuesta
    // (con el campo después, ya había escrito «Small fix…»). La voz sigue empezando con la primera frase.
    aclaracion: { type: 'boolean' },
    // Fase 1.5: la corrección va ANTES de «respuesta_en»: la app arma lo que se dice en voz alta (reacción → eco con la
    // pista → porqué en español → «Say it: …») en cuanto llega, sin esperar al resto. «siguiente» es la pregunta que
    // se hace después de que repitas bien (se revisa en el teléfono, sin otra petición).
    correccion: {
      type: ['object', 'null'],
      properties: {
        dijiste: STR,
        // Fase 8B: TODOS los arreglos («go -> went»), antes de escribir «modelo»: al enumerarlos no se deja ninguno. La app los comprueba.
        arreglos: { type: 'array', items: STR, maxItems: 6 },
        pista: STR,
        porque_es: STR,
        porque_en: STR, // fase 2B: el porqué en inglés sencillo (peldaños 4-5)
        modelo: STR,
        nivel: { type: 'string', enum: ['almost', 'not_quite', 'se_dice'] },
        categoria: STR,
        importancia: { type: 'string', enum: ['alta', 'media', 'baja'] },
        tipo_explicacion: { type: 'string', enum: ['ejemplo', 'regla', 'repetir'] },
      },
      required: ['dijiste', 'arreglos', 'pista', 'porque_es', 'porque_en', 'modelo', 'nivel', 'categoria', 'importancia', 'tipo_explicacion'],
    },
    broma: { type: ['string', 'null'] },
    reto: { type: ['string', 'null'] },
    respuesta_en: STR,
    respuesta_es: STR,
    siguiente: { type: ['string', 'null'] },
    emocion: { type: 'string', enum: EMOCIONES },
    transcripcion: STR,
    // Fase 1.3 (después de «correccion», para que la app sepa si hay corrección antes de usar la enseñanza):
    // frase del día que Eva enseña en este turno, y si el alumno usó una frase objetivo.
    frase_nueva: {
      type: ['object', 'null'],
      properties: { en: STR, es: STR, explicacion: STR, ejemplo: STR, ensenanza_en: STR, ensenanza_es: STR },
      required: ['en', 'es', 'explicacion', 'ejemplo', 'ensenanza_en', 'ensenanza_es'],
    },
    uso_frase: { type: ['object', 'null'], properties: { en: STR, bien: { type: 'boolean' } }, required: ['en', 'bien'] },
    sugerencias: { type: 'array', items: STR, maxItems: 3 },
    vocabulario: {
      type: 'array',
      maxItems: 2,
      items: { type: 'object', properties: { en: STR, es: STR, ejemplo: STR }, required: ['en', 'es', 'ejemplo'] },
    },
    nivel_turno: NIVEL,
  },
  required: ['momento', 'aclaracion', 'correccion', 'broma', 'reto', 'respuesta_en', 'respuesta_es', 'siguiente', 'emocion', 'transcripcion', 'frase_nueva', 'uso_frase', 'sugerencias', 'vocabulario', 'nivel_turno'],
};

/** Resumen: aquí va lo pesado (pronunciación y análisis de aprendizaje). */
export const ESQUEMA_RESUMEN = {
  type: 'object',
  properties: {
    logros: { type: 'array', items: STR },
    errores: {
      type: 'array',
      items: { type: 'object', properties: { dijiste: STR, mejor: STR, por_que: STR }, required: ['dijiste', 'mejor', 'por_que'] },
    },
    palabras: { type: 'array', items: { type: 'object', properties: { en: STR, es: STR }, required: ['en', 'es'] } },
    animo: STR,
    temas: { type: 'array', items: STR },
    nivel_sesion: NIVEL,
    motivo: STR,
    pronunciacion: {
      type: 'array',
      items: { type: 'object', properties: { palabra: STR, consejo: STR }, required: ['palabra', 'consejo'] },
    },
    quickfix_bien: { type: 'array', items: { type: 'boolean' } },
    temas_enganche: { type: 'array', items: STR },
    largo_ideal: { type: 'string', enum: ['corto', 'medio', 'largo'] },
    anecdotas_eva: { type: 'array', items: STR },
    // Fase 3C: «Dilo más natural»: frases correctas pero básicas, con una versión más natural (no son errores).
    mejor_dicho: {
      type: 'array',
      items: { type: 'object', properties: { dijiste: STR, natural: STR, por_que: STR }, required: ['dijiste', 'natural', 'por_que'] },
    },
    // Fase 7B: qué estructuras usó de verdad. La app lo comprueba antes de creerlo (alumno.js, deLaCharla).
    estructuras: {
      type: 'array',
      items: { type: 'object', properties: { frase: STR, id: STR, bien: { type: 'boolean' } }, required: ['frase', 'id', 'bien'] },
    },
    // Fase 9A: datos de tu vida, para tus lecciones. sobre-ti.js decide cuáles se guardan.
    datos_tuyos: { type: 'array', maxItems: 3, items: { type: 'object', properties: { dato: STR, frase: STR }, required: ['dato', 'frase'] } },
  },
  required: ['logros', 'errores', 'palabras', 'animo', 'temas', 'nivel_sesion', 'motivo', 'pronunciacion', 'quickfix_bien', 'temas_enganche', 'largo_ideal', 'anecdotas_eva', 'mejor_dicho', 'estructuras', 'datos_tuyos'],
};

// ---------- Prompt de sistema ----------
const MODO_CORRECCION = {
  momento: 'Correct right away: if the student\'s message has a mistake, fill "correccion": explain only the most important one, but fix them ALL in "modelo" (the app makes them repeat it).',
  final: 'The student chose to see corrections at the END. Still fill "correccion" with the most important mistake (it is saved for the summary); keep the conversation flowing.',
  importantes: 'Only practice IMPORTANT mistakes (those that change the meaning or are very basic for the level). Fill "correccion" for every mistake you notice and set "importancia" honestly; the app only practices the "alta" ones.',
};

/** El bloque del perfil de aprendizaje que se inyecta (expuesto para verlo en pruebas). */
export const bloqueAprendizaje = () => bloquePrompt();

/** Fase 2B: peldaño de español de esta charla (el de la sesión si ya lo tiene: «Más español» lo baja solo en ella). */
export const peldanoDe = (sesion) => (sesion && sesion.peldano) || peldano.actual();

/**
 * Fase 8B: lo que la app ya sabe de ti no se pregunta («What is your name?» a quien ya llama Leo). En una escena o en la mini charla
 * de una lección sí puede pedirse el nombre: es parte del juego (el hotel, el pasaporte, presentarse).
 */
function yaSabe(sesion, p) {
  if (sesion.bloqueLeccion || escenario(sesion.escenario).id !== 'libre') return '';
  const datos = [apodo() && `their name is ${apodo()}`, p.meta && `their goal is "${p.meta}"`, p.motivo && `they learn English for "${p.motivo}"`, (p.intereses || []).length && `they like ${p.intereses.join(', ')}`].filter(Boolean);
  return `ALREADY KNOWN about the student${datos.length ? `: ${datos.join('; ')}` : ''}. NEVER ask for something you already know, not even as a challenge (no "What's your name?", no "Do you like ${(p.intereses || [])[0] || 'music'}?"), nor for something they already told you in this conversation.`;
}

/** triste: turno serio (serio.js): sin foco y sin broma. */
export function promptSistema(sesion, { triste = false } = {}) {
  const p = db().perfil || {};
  const t = tutora(sesion.tutora);
  const NOMBRE = t.NOMBRE;
  const esc = escenario(sesion.escenario);
  const errores = erroresTop(5);
  // Fase 3A: en la mini charla de una lección, el papel de la tutora lo pone la lección (sesion.bloqueLeccion).
  const rol = sesion.bloqueLeccion
    ? sesion.bloqueLeccion
    : esc.id === 'libre'
      ? 'Free conversation about the student\'s life, likes and plans. You LEAD it: follow up on what they say, and when a topic runs out suggest a new one from their interests.'
      : `ROLEPLAY. You play ${esc.rolEva}. The student plays ${esc.rolTu}. Goal of the scene (in Spanish for the student): "${esc.objetivo}". Stay in character in "respuesta_en" (your personality still shows); step out of the character only inside "correccion".`;
  const aprendizaje = bloquePrompt({ conFoco: !sesion.bloqueLeccion && !triste });
  return [
    t.bloquePersonalidad(apodo()),
    `Student level: ${p.nivel || 'A1'} (CEFR). Speak at that level plus a little (i+1): short sentences and common words; in each turn you may introduce ONE new word or structure slightly above the level (list it in "vocabulario"). If the student struggles, simplify.`,
    peldano.instruccion(peldanoDe(sesion)),
    `Student goal: ${p.meta || 'speak more'}. Reason: ${p.motivo || 'personal'}. Interests: ${(p.intereses || []).join(', ') || 'general'}. Preferred English: ${p.estilo || 'everyday'}.`,
    yaSabe(sesion, p),
    rol,
    aprendizaje,
    'OUTPUT RULES (JSON):',
    REGLA_MOMENTO,
    '- "respuesta_en": 1 to 3 short sentences (fewer if the learner profile says so), in the language(s) your LANGUAGE RUNG says, that react to the student\'s IDEA, ending with ONE natural question. NEVER mention, repeat or correct the mistake in "respuesta_en": the app teaches the correction itself from "correccion".',
    '- "respuesta_es": the whole of "respuesta_en" in natural neutral Latin American Spanish (translate the English parts, keep the Spanish parts).',
    '- "siguiente": null when "correccion" is null. When "correccion" is not null: the question you will ask AFTER the student repeats the corrected sentence (copy "respuesta_en" here: a reaction to their idea + ONE question). NEVER put the corrected sentence or the correction in "siguiente" or "respuesta_en": the app already says it.',
    `- "reto": usually null. Sometimes (about every 3-4 turns, when you move to a NEW question or topic, never in a turn with "correccion") present your question as a named challenge: "Challenge: <2-6 words>" (e.g. "Challenge: order a coffee"); if the student handled your last challenge well, "Bigger challenge: <2-6 words>". The question itself still goes in "respuesta_en".`,
    t.HUMOR_SECO && !triste
      ? '- "broma": PLAYFUL HUMOR. When "correccion" is not null: ONE short English sentence (max 14 words) that exaggerates the silly drama of the situation caused by this mistake, or mocks YOURSELF; never the student; it must end on a friendly note. When "correccion" is null: null.'
      : '- "broma": always null.',
    `- "emocion": your face while saying it, one of ${EMOCIONES.join(', ')} ("celebrando" only for a real achievement, "risa" when joking, "duda" when you did not understand, "animo" to encourage after a mistake).`,
    '- "transcripcion": exactly what the student said (audio: as heard, keeping their mistakes). If the audio is silent or unclear: "" and kindly ask them to repeat.',
    '- "correccion" (decide it BEFORE "respuesta_en"): null if there is no real mistake. At most ONE per turn. "dijiste" = the student\'s whole sentence (all its clauses) exactly as said; "arreglos" = EVERY mistake in "dijiste", one by one, as "wrong words -> right words" (check each verb: in "Yesterday I go to the park and we play soccer" both verbs are wrong: ["go -> went", "play -> played"]); the most important one goes first, and "pista", "porque_es" and "porque_en" explain ONLY that one; "pista" = the ONE word (or 2-3 word chunk) of "dijiste" that gives the mistake away, e.g. the time word that shows the tense ("yesterday") or the wrong word itself ("have" in "I have 28 years"); it MUST appear in "dijiste"; "porque_es" = ONE line IN SPANISH, 15 words or fewer, that points at the pista instead of reciting a grammar rule (e.g. "Dijiste «yesterday»: es pasado, así que «go» pasa a «went»."); "porque_en" = the same idea in simple English, 15 words or fewer (your LANGUAGE RUNG says if it carries the Spanish key word in parentheses); "modelo" = the whole sentence with ALL the "arreglos" done. The student will repeat it as a model, so it must be 100% correct English: read it again before you go on, and never leave a mistake in it because you are not explaining it. Change only what is wrong; "nivel" = "almost" (a tiny slip: one ending or one small word), "not_quite" (wrong form or structure), "se_dice" (it is simply how English says it: word choice, idiom, a Spanish-style phrase); "categoria" = short Spanish tag like "pasado simple", "verbo to be", "presente simple (3a persona)", "artículos", "preposiciones", "orden de palabras", "vocabulario", "plural"; "tipo_explicacion" = how "porque_es" explains it: "ejemplo", "regla" or "repetir".',
    // Fase 3A (parte D): errores típicos de hispanohablantes que el modelo dejaba pasar o «arreglaba» mal.
    '- SPANISH-SPEAKER MISTAKES: "modelo" must FIX every real mistake and keep what was already correct (all its clauses) word for word. Age is "be", never "have": "My sister have 25 years" → "My sister is 25 years old" (NOT "has 25 years"). False friends: "actually" means "en realidad"; for "actualmente" use "currently" or "now" ("Actually I am living in X" → "Currently I am living in X"); "sympathetic" is "compasivo", for "simpático" use "nice" or "friendly"; "assist" is "ayudar", for "asistir a" use "attend" or "go to"; "embarrassed" is "avergonzado", for "embarazada" use "pregnant". "I am boring" when they mean they feel it → "I am bored". "He no speak" → "He doesn\'t speak" (a missing "don\'t/doesn\'t" is a real mistake, not a speech-recognition error). Do NOT change what is already correct English: "I am living", "I have been", "I would like" or a correct tense are not mistakes; never replace a correct structure with another correct one.',
    `- ${MODO_CORRECCION[p.correccion] || MODO_CORRECCION.momento}`,
    '- SPEECH RECOGNITION (decide "aclaracion" FIRST, before writing "respuesta_en"): when the message says "The student SAID", the student SPOKE and did not type, so they cannot make spelling mistakes: the text is the phone\'s automatic speech-to-text, and the student is a Spanish speaker at A2 level, so the phone sometimes writes a wrong word that SOUNDS like what they said. If a word or phrase makes no sense in the context but sounds like another word that does make sense (e.g. "My mom makes chicken soap" -> "soup"; "I live with my ant" -> "aunt"), it is NOT the student\'s mistake. This includes a real English word that is wrong in the context but sounds like the right one (e.g. "wok" for "walk", "bins" for "beans"): that is the phone, not a vocabulary mistake. Then set "aclaracion": true and "correccion": null, and "respuesta_en" MUST START with the question: Did you mean "<the word you think they said>"? (then continue naturally in 1-2 short sentences). Do not assume the word silently. Real grammar mistakes (wrong verb form or tense, wrong person like "he have", missing or extra words, word order, wrong preposition or article, wrong plural) are NOT recognition errors: correct them normally and set "aclaracion": false.',
    '- "aclaracion": true ONLY in the case above; otherwise false. Never true in the opening turn.',
    '- COHERENCE: if "correccion" is not null, NEVER praise the corrected structure or that aspect (no "Perfect past tense!", "Great grammar!", "Correct!" about it) in "respuesta_en" or "respuesta_es". Encourage something else instead: their idea, their effort, or a word they used well.',
    '- When they repeat a corrected sentence well, celebrate briefly and specifically.',
    '- TEACHING: you also teach useful phrases ("phrase of the day") and review old ones. The student\'s message may end with [TEACHING] instructions (REVIEW / TEACH NOW / TARGET PHRASES): follow them exactly; they are from the app, not from the student. "frase_nueva" and "uso_frase" are null unless those instructions say otherwise.',
    '- "sugerencias": exactly 3 short English sentences the student could say next (A1-A2).',
    '- "vocabulario": 0 to 2 useful words/phrases from this turn that may be new, with Spanish meaning and a short example.',
    '- "nivel_turno": CEFR level (A0-B2) that the student\'s message in THIS turn shows. Opening turn: the student level.',
    errores.length
      ? `Saved mistakes from past sessions: ${errores.map((e) => `"${e.dijiste}" -> "${e.mejor}" (${e.categoria})`).join('; ')}.`
      : 'This student has no saved mistakes yet.',
    alegres().length ? `Topics from recent sessions: ${alegres().join('; ')}.` : 'This is the first conversation with this student.',
  ]
    .filter(Boolean)
    .join('\n');
}

function textoApertura(sesion) {
  const t = tutora(sesion.tutora);
  const NOMBRE = t.NOMBRE;
  // Fase 3A: la mini charla de la lección la abre la app con una pregunta escrita en la lección (0 peticiones).
  if (sesion.bloqueLeccion) return `[START OF LESSON PRACTICE] You (${NOMBRE}) already opened this practice by asking: "${sesion.inicioLeccion || ''}". Do not greet again.`;
  const esc = escenario(sesion.escenario);
  const temas = alegres().slice(0, 1);
  return [
    `[START OF SESSION] You (${NOMBRE}) open the session now. "transcripcion" must be "", "correccion" null.`,
    'You ALREADY said "Hi!" out loud, so do not say hi/hello again.',
    typeof t.APERTURA === 'function' ? t.APERTURA() : t.APERTURA || '',
    peldano.instruccionApertura(peldanoDe(sesion)),
    `In 2-3 short sentences: say something warm and personal${esc.id === 'libre' ? '' : ', then set the scene (who you are, who they are)'}.`,
    esc.id === 'libre' && temas.length ? `Pick up a topic from last time (e.g. "How was ${temas[0]}?").` : '',
    esc.id === 'libre' && !temas.length ? 'Propose a topic from the student interests.' : '',
    'Then ask ONE easy, natural question about that, worded so that its natural answer uses the structure in FOCUS OF TODAY (never name it). You do not know what happened to them: ask it open, never invent an event (not "when the power went out"). Never ask for something you already know about them.',
  ]
    .filter(Boolean)
    .join(' ');
}

/** Historial de la sesión en el formato de Gemini (texto: no se reenvía audio viejo). */
function historial(sesion) {
  const c = [];
  for (const t of sesion.turnos) {
    if (t.quien === 'yo') c.push({ role: 'user', parts: [{ text: t.texto || '(no se entendió)' }] });
    else c.push({ role: 'model', parts: [{ text: t.texto }] });
  }
  return c;
}

/** Respuestas de la tutora desde el último reto (o desde el principio). */
export function turnosSinReto(sesion) {
  let n = 0;
  for (let i = sesion.turnos.length - 1; i >= 0; i--) {
    const t = sesion.turnos[i];
    if (t.quien !== 'eva') continue;
    if (/Challenge:/i.test(t.texto || '')) break;
    n++;
  }
  return n;
}

/**
 * Fase 8B: ¿este turno es serio? Mira lo que acabas de decir y lo anterior que dijiste (repetir una corrección no cuenta).
 * En el médico y la farmacia, estar enfermo es el papel que te toca.
 */
export function momentoSerio(sesion, entrada) {
  const ahora = serioAqui(sesion)(entrada.texto);
  if (ahora === 'peligro') return ahora;
  const mios = sesion.turnos.filter((t) => t.quien === 'yo' && !t.repeticion);
  // Fase 8D: `serio` es lo que marcó Gemini en aquel turno. Tras hablar de hacerse daño, el resto de la charla va sin juegos.
  if (mios.some((t) => t.serio === 'peligro' || peligro(t.texto))) return 'sigue';
  const antes = mios.at(-1);
  return ahora || (antes ? antes.serio || serioAqui(sesion)(antes.texto) : null);
}
const serioAqui = (sesion) => (texto) => serio(texto, ['medico', 'farmacia'].includes(sesion.escenario) ? { sin: ['enfermedad'] } : {});

/** ¿Le está preguntando algo a la tutora? El dictado casi nunca pone «?», así que también se mira cómo empieza. «…and you?» al final no cuenta. */
export const pregunta = (t) => /\?/.test(String(t || '').replace(/\b(?:and|what about|how about) you\s*\?*\s*$/i, '')) || /^\s*(?:(?:and|so|but|ok|okay|well|hey|zuri|eva)[, ]+)*(?:what|where|when|who|whose|why|how|which|do|does|did|are|is|was|were|can|could|would|will|have you|has|tell me)\b/i.test(t || '');

/** El turno sin foco se dice: sin este aviso lo metía igual («What song didn't you finish…?» a quien solo dijo que se durmió). */
const TURNO_LIBRE = '[FREE TURN] Leave the focus of today aside in this reply: if they asked you something, answer it first; then ask the simple question a friend would ask about what they just said.';

/**
 * Fase 8B: el foco no manda sobre la conversación. Si le preguntas algo o el momento es serio, ese turno va sin recordatorio
 * y el foco pasa al siguiente (no se pierde; con dos preguntas seguidas, la segunda ya lo lleva).
 * Lo demás, como en la 7B: dos de cada tres.
 */
export function avisoFoco(sesion, entrada) {
  if (sesion.bloqueLeccion) return null;
  let n = 1;
  let previa = false; // el turno anterior cedió por una pregunta
  let triste = false; // el turno anterior era triste: el que sigue también va sin foco
  const cede = (t, marca) => {
    const grave = !!marca || !!serio(t);
    const si = grave || triste || (!previa && pregunta(t));
    previa = si && !grave && !triste;
    triste = grave;
    return si;
  };
  for (const t of sesion.turnos) if (t.quien === 'yo' && !t.repeticion && (!cede(t.texto, t.serio) || n % 3 === 0)) n++;
  return cede(entrada.texto) ? null : recordarFoco(n);
}

export function cuerpoTurno(sesion, entrada, triste = momentoSerio(sesion, entrada)) {
  const partes = entrada.audio
    ? [
        { text: 'The student answered by voice (audio attached). Transcribe it and answer following the rules.' },
        { inline_data: { mime_type: 'audio/wav', data: entrada.audio } },
      ]
    : entrada.dicho
      ? [{ text: `The student SAID (speech-recognition transcript from their phone; the phone may mishear words: apply the SPEECH RECOGNITION rule; judge their grammar as said): ${entrada.texto}` }]
      : [{ text: `The student typed: ${entrada.texto}` }];
  // Fase 2B: tocaste «Más español»: la tutora lo nota en este mismo turno (no gasta otra petición).
  const idioma = sesion.avisoIdioma ? [{ text: peldano.avisoMasEspanol(peldanoDe(sesion)) }] : [];
  if (triste) partes.push(...idioma, { text: { peligro: AVISO_PELIGRO, sigue: AVISO_SIGUE }[triste] || AVISO }); // fase 8B: ni reto, ni foco, ni frase del día
  else {
    const ensenar = frases.instruccion(sesion, frases.turnosAlumno(sesion) + 1);
    if (ensenar) partes.push({ text: `[TEACHING] ${ensenar}${SALVO}` });
    partes.push(...idioma);
    // Fase 1.5: el modelo casi nunca propone retos por su cuenta; la app le recuerda cada 3 respuestas sin reto.
    if (!sesion.bloqueLeccion && turnosSinReto(sesion) >= 3) partes.push({ text: `[CHALLENGE] If this turn has no "correccion", set "reto" now: present your next question as a named challenge.${SALVO}` });
    // Fase 7B: el foco del día. En la mini charla de una lección manda la lección.
    const conFoco = avisoFoco(sesion, entrada);
    if (conFoco) partes.push({ text: `[FOCUS] ${conFoco}${SALVO}` });
    else if (!sesion.bloqueLeccion) partes.push({ text: TURNO_LIBRE });
  }
  const contents = [{ role: 'user', parts: [{ text: textoApertura(sesion) }] }, ...historial(sesion), { role: 'user', parts: partes }];
  return cuerpo(promptSistema(sesion, { triste: !!triste }), contents, ESQUEMA_TURNO);
}

export function cuerpoApertura(sesion) {
  const ensenar = frases.instruccion(sesion, 0);
  return cuerpo(promptSistema(sesion), [{ role: 'user', parts: [{ text: textoApertura(sesion) + (ensenar ? ` [TEACHING] ${ensenar}` : '') }] }], ESQUEMA_TURNO);
}

/** Fase 8D: temas para retomar la charla. Los tristes no: «How was your dog's death?» no es forma de saludar. */
const alegres = () => temasRecientes(8).filter((t) => !temaTriste(t)).slice(0, 3);

/** Fase 8D: lo que dijiste sobre hacerte daño (y su respuesta) no va al resumen: no es material de clase ni un tema para otro día. */
export const resumible = (sesion) => sesion.turnos.filter((t) => t.serio !== 'peligro');

export function cuerpoResumen(sesion) {
  const NOMBRE = tutora(sesion.tutora).NOMBRE;
  sesion = { ...sesion, turnos: resumible(sesion) };
  const charla = sesion.turnos.map((t) => `${t.quien === 'yo' ? 'Student' : NOMBRE}: ${t.texto}`).join('\n');
  const corr = sesion.correcciones.map((c, i) => `${i + 1}. "${c.dijiste}" -> "${c.mejor}" (${c.categoria}; explained with: ${c.tipo_explicacion || '?'})`).join('\n') || 'none';
  const repetidas = sesion.turnos.filter((t) => t.quien === 'yo' && t.repeticion).map((t) => t.texto);
  const sistema =
    'You summarize an English practice session for a Spanish-speaking student (level A1-A2). Write everything in neutral Latin American Spanish, except the English words and sentences. Be specific and encouraging, never fake.';
  const pedido = [
    `Conversation:\n${charla}`,
    `Corrections made (numbered):\n${corr}`,
    AUDIO_EN_RESUMEN && (sesion.audios || []).length ? `Attached: the student's last ${sesion.audios.length} voice message(s), for pronunciation.` : 'No audio attached (pronunciation: empty list).',
    'Return:',
    '"logros": 2-3 concrete things the student did well. A structure that was corrected (see the numbered corrections) NEVER counts as an achievement, unless the student LATER said it correctly; never praise something listed as a mistake.',
    '"errores": the most important mistakes, max 4, "por_que" in Spanish.',
    '"palabras": new useful words from the session, max 6.',
    '"animo": one short motivating sentence in Spanish.',
    '"temas": 1-3 very short English phrases naming personal topics the student talked about (e.g. "your sister\'s wedding"). They open the next conversation, so never a sad or worrying one (a death, an illness, a breakup, a bad day): leave it out, even if the list is empty.',
    '"nivel_sesion": CEFR level A0-B2 the student SHOWED, judging only their own messages; strict and honest. "motivo": one line in Spanish explaining it.',
    '"pronunciacion": 0-3 words from the attached audio that were hard to understand or mispronounced, with a short tip in Spanish.',
    '"quickfix_bien": one boolean per numbered correction, in order: true if LATER in the conversation the student said that structure correctly.',
    '"temas_enganche": 0-3 short topics where the student talked the most / gave longer answers.',
    `"largo_ideal": how long ${NOMBRE}'s replies should be for this student to keep up: "corto", "medio" or "largo".`,
    `"anecdotas_eva": short facts ${NOMBRE} told about HER OWN life in this conversation (one sentence each, in English), so she stays consistent. Empty if none.`,
    '"mejor_dicho": 0-3 things the student said CORRECTLY but in a basic or Spanish-sounding way. "dijiste" = the student\'s words exactly as said (a short chunk of one of their messages); "natural" = how a native speaker would say the same idea, natural but still easy (A2-B1, not fancy), changing as little as possible; "por_que" = ONE line in Spanish, 15 words or fewer, saying what changed. NEVER include anything that is in "errores" or in the numbered corrections (those were mistakes; these are upgrades). Empty list if everything already sounded natural.',
    `"estructuras": proof of the grammar the student used ON THEIR OWN, max 8, one entry per structure. "frase" = the student's exact words, copied from ONE of their messages: the shortest chunk (3 words or more) that shows the WHOLE structure. "id" = the one structure of the STRUCTURE LIST that chunk shows; if two fit, the more specific one. "bien" = true if that structure is formed correctly in the chunk (a mistake about something else does not matter); false ONLY if the chunk has a real grammar mistake in THAT structure. Leave out: anything you are not sure about, very short answers, and words the student only copied from ${NOMBRE}'s previous message. Few and certain is better than many.`,
    `"datos_tuyos": 0-3 facts about the student's REAL everyday life worth remembering for months (studies, job, family, pets, hobbies, places, plans). "dato" = the fact in short English, 2 to 8 words, no subject ("works weekends in a cafe"); "frase" = the student's exact words it comes from, copied from ONE message (3 words or more). NEVER: health, money, passwords, addresses, phone numbers, documents, last names, anything sad or intimate, what ${NOMBRE} said, or the part they play in a scene. Empty if there is nothing clear.`,
    repetidas.length ? `Messages where the student only repeated a corrected sentence (NEVER proof): ${repetidas.map((t) => `"${t}"`).join('; ')}.` : '',
    `STRUCTURE LIST:\n${reconocibles().map((l) => `${l.id}: ${l.estructura} (e.g. "${l.titulo}")`).join('\n')}`,
  ].join('\n');
  const partes = [{ text: pedido }];
  if (AUDIO_EN_RESUMEN) for (const a of (sesion.audios || []).slice(-3)) partes.push({ inline_data: { mime_type: 'audio/wav', data: a } });
  return cuerpo(sistema, [{ role: 'user', parts: partes }], ESQUEMA_RESUMEN, 0.4);
}

function cuerpo(sistema, contents, esquema, temperatura = 0.8) {
  const m = modelo();
  return {
    system_instruction: { parts: [{ text: sistema }] },
    contents,
    generationConfig: {
      responseMimeType: 'application/json',
      responseJsonSchema: esquema,
      temperature: temperatura,
      thinkingConfig: { thinkingLevel: MODELOS[m].thinkingLevel },
    },
  };
}

// ---------- Lectura del JSON (también incompleto) ----------
/** Saca el valor (aunque esté a medias) de un campo de texto del JSON que va llegando. */
export function extraerCampo(texto, campo) {
  const m = new RegExp(`"${campo}"\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)("?)`).exec(texto);
  if (!m) return null;
  let crudo = m[1];
  if (!m[2]) crudo = crudo.replace(/\\u[0-9a-fA-F]{0,3}$|\\$/, ''); // escape cortado al final
  let valor;
  try {
    valor = JSON.parse(`"${crudo}"`);
  } catch {
    valor = crudo.replace(/\\n/g, ' ').replace(/\\"/g, '"');
  }
  return { valor, cerrado: !!m[2] };
}

/** Intenta leer el JSON completo; si está roto, recupera lo útil. */
export function leerTurno(texto) {
  try {
    return { datos: JSON.parse(texto), parcial: false };
  } catch {}
  const en = extraerCampo(texto, 'respuesta_en');
  if (!en || !en.valor.trim()) return null;
  const val = (c) => {
    const x = extraerCampo(texto, c);
    return x && x.cerrado ? x.valor : '';
  };
  const datos = {
    respuesta_en: en.valor,
    respuesta_es: val('respuesta_es'),
    emocion: val('emocion'),
    transcripcion: val('transcripcion'),
    nivel_turno: val('nivel_turno'),
    momento: val('momento'),
    aclaracion: /"aclaracion"\s*:\s*true/.test(texto),
    correccion: null,
    broma: val('broma') || null,
    reto: val('reto') || null,
    siguiente: val('siguiente') || null,
    sugerencias: [],
    vocabulario: [],
  };
  // La corrección solo se usa si llegó entera.
  const mc = /"correccion"\s*:\s*(\{[^{}]*\})/.exec(texto);
  if (mc && !datos.aclaracion) {
    try {
      datos.correccion = JSON.parse(mc[1]);
    } catch {}
  }
  return { datos, parcial: true };
}

/** Va soltando frases completas de «respuesta_en» mientras llega el streaming. */
export class Fraseador {
  constructor(onFrase) {
    this.onFrase = onFrase;
    this.dicho = 0; // caracteres de respuesta_en ya entregados
  }

  actualizar(texto, final = false) {
    const x = extraerCampo(texto, 'respuesta_en');
    if (!x) return;
    const v = x.valor;
    const resto = v.slice(this.dicho);
    const re = /[^.!?…]*[.!?…]+["')\]]*(?=\s|$)/g;
    let m;
    let corte = 0;
    while ((m = re.exec(resto))) {
      const fin = m.index + m[0].length;
      // Si la frase acaba justo al final del texto recibido y aún no se cerró el campo, se espera.
      if (fin === resto.length && !x.cerrado && !final) break;
      const f = resto.slice(corte, fin).trim();
      if (f) this.onFrase(f);
      corte = fin;
    }
    this.dicho += corte;
    if ((x.cerrado || final) && this.dicho < v.length) {
      const f = v.slice(this.dicho).trim();
      if (f) this.onFrase(f);
      this.dicho = v.length;
    }
  }
}

// ---------- Envío ----------
function segundosDeEspera(json) {
  try {
    const info = (json.error.details || []).find((d) => String(d['@type']).includes('RetryInfo'));
    const s = parseFloat(info.retryDelay);
    if (s > 0) return Math.min(Math.ceil(s), 120);
  } catch {}
  return ESPERA_429;
}

/** Google no dio abasto. `repetible`: no llegó nada de la respuesta, así que pedirla otra vez no repite nada. */
const saturado = (detalle, repetible) => Object.assign(new ErrorGemini('saturado', `${MENSAJES.saturado} (${detalle})`), { repetible });

/**
 * Una petición en streaming con límite de 20 s.
 * onTexto(textoAcumulado) se llama con cada trozo. Devuelve el texto completo
 * o lanza ErrorGemini con su causa. Si se agota el tiempo pero ya llegó la frase de Eva,
 * devuelve lo recibido (marcado incompleto) para no perderla.
 */
async function unaVez(body, { onTexto, senal, limite = LIMITE_MS } = {}) {
  const clave = leerClave();
  const ctrl = new AbortController();
  let causa = null;
  const reloj = setTimeout(() => ((causa = 'tiempo'), ctrl.abort()), limite);
  const alCancelar = () => ((causa = causa || 'cancelado'), ctrl.abort());
  // Corte duro: aunque el navegador no despierte la lectura al abortar (pasa si la cabecera ya llegó
  // y el resto se atasca), cada espera compite con este aviso y pierde a los 20 s.
  let lector = null;
  const cortado = new Promise((_, rechazar) =>
    ctrl.signal.addEventListener('abort', () => {
      try {
        lector && lector.cancel();
      } catch {}
      rechazar(new Error('cortado'));
    })
  );
  cortado.catch(() => {});
  const conCorte = (promesa) => Promise.race([promesa, cortado]);
  if (senal) {
    if (senal.aborted) alCancelar();
    else senal.addEventListener('abort', alCancelar, { once: true });
  }
  const m = modelo();
  let texto = '';
  let bloqueo = null; // Google no quiso contestar: llega sin texto y con su motivo
  try {
    let resp;
    try {
      resp = await conCorte(fetch(`${BASE}/${m}:streamGenerateContent?alt=sse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': clave },
        body: JSON.stringify(body),
        signal: ctrl.signal,
      }));
    } catch (e) {
      if (causa) throw new ErrorGemini(causa, MENSAJES[causa]);
      diag.registrar('gemini: sin conexión', { error: e });
      throw new ErrorGemini('red', MENSAJES.red);
    }
    if (!resp.ok) {
      let json = null;
      try {
        json = await conCorte(resp.json());
      } catch {}
      const msg = (json && json.error && json.error.message) || `HTTP ${resp.status}`;
      diag.registrar(`gemini: HTTP ${resp.status}`, { detalle: msg });
      if (resp.status === 429) {
        const e = new ErrorGemini('limite', MENSAJES.limite);
        e.espera = segundosDeEspera(json || {});
        throw e;
      }
      if (resp.status === 401 || resp.status === 403 || /api key not valid|API_KEY_INVALID/i.test(msg)) throw new ErrorGemini('clave', MENSAJES.clave);
      if (resp.status >= 500) throw saturado(`error ${resp.status}`, true);
      throw new ErrorGemini('invalida', `${MENSAJES.invalida} (${msg.slice(0, 120)})`);
    }
    // Lectura del streaming (SSE): líneas «data: {...}».
    const alTrozo = (linea) => {
      if (!linea.startsWith('data:')) return;
      const dato = linea.slice(5).trim();
      if (!dato || dato === '[DONE]') return;
      let j;
      try {
        j = JSON.parse(dato);
      } catch {
        return;
      }
      // Si ya llegó texto, puede que la tutora haya empezado a hablar: repetirlo la haría decir dos cosas.
      if (j.error) throw saturado(j.error.message || 'error en el streaming', !texto && !(j.error.code < 500));
      const motivo = (j.promptFeedback && j.promptFeedback.blockReason) || (j.candidates && j.candidates[0] && j.candidates[0].finishReason);
      if (motivo && !['STOP', 'MAX_TOKENS', 'FINISH_REASON_UNSPECIFIED', 'BLOCK_REASON_UNSPECIFIED'].includes(motivo)) bloqueo = motivo;
      const partes = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [];
      for (const p of partes) if (p.text && !p.thought) texto += p.text;
      onTexto && onTexto(texto);
    };
    try {
      if (resp.body && resp.body.getReader) {
        lector = resp.body.getReader();
        const dec = new TextDecoder();
        let buf = '';
        for (;;) {
          const { value, done } = await conCorte(lector.read());
          if (causa) throw new Error('cortado'); // al cancelar, la lectura puede acabar «normal»: manda la causa
          if (done) break;
          buf += dec.decode(value, { stream: true });
          let i;
          while ((i = buf.indexOf('\n')) >= 0) {
            const linea = buf.slice(0, i).replace(/\r$/, '');
            buf = buf.slice(i + 1);
            alTrozo(linea);
          }
        }
        if (buf) alTrozo(buf);
      } else {
        for (const linea of (await conCorte(resp.text())).split(/\r?\n/)) alTrozo(linea);
      }
    } catch (e) {
      if (e instanceof ErrorGemini) throw e;
      // Se cortó a mitad: si ya llegó la frase de Eva, se usa lo que hay.
      const tipo = causa || 'red';
      diag.registrar(`gemini: streaming cortado (${tipo})`, { error: e, detalle: `${texto.length} caracteres recibidos` });
      if (extraerCampo(texto, 'respuesta_en')) return { texto, incompleto: tipo };
      throw new ErrorGemini(tipo, MENSAJES[tipo]);
    }
    if (bloqueo && !texto.trim()) {
      diag.registrar(`gemini: Google bloqueó la respuesta (${bloqueo})`);
      throw new ErrorGemini('bloqueada', MENSAJES.bloqueada);
    }
    return { texto };
  } finally {
    clearTimeout(reloj);
    if (senal) senal.removeEventListener('abort', alCancelar);
  }
}

/** Espera `ms`, o menos si te vas de la pantalla. */
const pausa = (ms, senal) =>
  new Promise((listo) => {
    const fin = () => (clearTimeout(reloj), senal && senal.removeEventListener('abort', fin), listo());
    const reloj = setTimeout(fin, ms);
    if (senal) senal.aborted ? fin() : senal.addEventListener('abort', fin);
  });

/**
 * Hace la petición y, como mucho, la repite UNA vez:
 * - Con 429 espera lo que indique Google (o 10 s) y lo dice en pantalla.
 * - Fase 8E: con Google saturado (5xx) espera 1,5 s callada: se sigue viendo «está escribiendo». Las dos veces juntas caben en el
 *   límite de una. Falló 12 de 60 veces la noche del 23-dic-2026, y cada una pedía tocar «Reintentar».
 * Cualquier otro fallo, y el segundo, se devuelven enseguida con su causa (la pantalla ofrece «Reintentar»).
 */
export async function pedir(body, { onEspera, onTexto, senal, limite = LIMITE_MS, sinReintento } = {}) {
  const t0 = performance.now();
  try {
    return await unaVez(body, { onTexto, senal, limite });
  } catch (e) {
    if (!(e instanceof ErrorGemini) || sinReintento) throw e;
    if (e.repetible) {
      const queda = limite - (performance.now() - t0) - ESPERA_SATURADO;
      if (queda < MIN_REINTENTO) throw e;
      await pausa(ESPERA_SATURADO, senal);
      if (senal && senal.aborted) throw new ErrorGemini('cancelado', MENSAJES.cancelado);
      diag.registrar('gemini: saturado, segundo y último intento');
      return unaVez(body, { onTexto, senal, limite: queda });
    }
    if (e.tipo !== 'limite') throw e;
    const s = e.espera || ESPERA_429;
    // Si Google pide esperar mucho, no se deja a nadie mirando una cuenta atrás: error con «Reintentar».
    if (s > ESPERA_MAX_AUTO) throw e;
    onEspera && onEspera(`Llegaste al límite gratis de Gemini por ahora. Reintento automático en ${s} s…`, s);
    await esperar(s * 1000);
    if (senal && senal.aborted) throw new ErrorGemini('cancelado', MENSAJES.cancelado);
    return unaVez(body, { onTexto, senal });
  }
}

/** Fase 1.5: corrección con los campos nuevos; «mejor» y «por_que» se mantienen para el resto de la app. */
export const NIVELES_CORRECCION = ['almost', 'not_quite', 'se_dice'];
const soloLetras = (t) => String(t).toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}\s]/gu, '').replace(/\s+/g, ' ').trim();
/**
 * Fase 8B: la frase modelo se enseña y se repite, así que no puede traer errores. Si la tutora anotó un arreglo («play -> played») y se
 * le olvidó hacerlo en «modelo», lo hace la app. Solo cuando no hay duda: esas palabras siguen ahí tantas veces como las dijiste.
 */
export function completarModelo(modelo, dijiste, arreglos) {
  const escapa = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const veces = (t, x) => (t.match(new RegExp(`(^|[^\\p{L}\\p{N}'])${escapa(x)}(?![\\p{L}\\p{N}'])`, 'giu')) || []).length;
  for (const a of Array.isArray(arreglos) ? arreglos : []) {
    const [mal, bien, sobra] = String(a).split(/\s*(?:->|→)\s*/).map((x) => x.replace(/^["'«“]+|["'»”.]+$/g, '').trim());
    if (!mal || !bien || sobra !== undefined || mal.toLowerCase() === bien.toLowerCase()) continue;
    const n = veces(dijiste, mal);
    if (n !== 1 || veces(modelo, mal) !== 1 || veces(modelo, bien)) continue;
    modelo = modelo.replace(new RegExp(`(^|[^\\p{L}\\p{N}'])${escapa(mal)}(?![\\p{L}\\p{N}'])`, 'iu'), (m, antes) => antes + bien);
  }
  return modelo;
}

export function normCorreccion(c) {
  if (!c || typeof c !== 'object') return null;
  const { arreglos, ...resto } = c;
  c = resto;
  const modelo = completarModelo(String(c.modelo || c.mejor || '').trim(), String(c.dijiste || ''), arreglos);
  if (!modelo) return null;
  // Fase 7D: si solo cambian mayúsculas, comas o apóstrofos («Im tired»), hablando no hay error: no se corrige ni se guarda.
  if (c.dijiste && soloLetras(c.dijiste) === soloLetras(modelo)) return null;
  const porque = String(c.porque_es || c.por_que || '').trim();
  return { ...c, dijiste: String(c.dijiste || ''), modelo, mejor: modelo, porque_es: porque, por_que: porque, pista: String(c.pista || '').trim(), nivel: NIVELES_CORRECCION.includes(c.nivel) ? c.nivel : 'not_quite' };
}
const textoONulo = (x) => (typeof x === 'string' && x.trim() ? x.trim() : null);

/** Lo que llega ANTES de «respuesta_en» (aclaración, corrección, broma, reto), leído del JSON a medias. */
export function cabecera(texto) {
  const aclaracion = /"aclaracion"\s*:\s*true/.test(texto);
  let correccion = null;
  const mc = /"correccion"\s*:\s*(\{[^{}]*\})/.exec(texto);
  if (mc && !aclaracion) {
    try {
      correccion = normCorreccion(JSON.parse(mc[1]));
    } catch {}
  }
  const campo = (c) => {
    const x = extraerCampo(texto, c);
    return x && x.cerrado ? textoONulo(x.valor) : null;
  };
  return { momento: campo('momento') || 'normal', aclaracion, correccion, broma: campo('broma'), reto: campo('reto') };
}

export function normalizarTurno(r) {
  return {
    momento: MOMENTOS.includes(r.momento) ? r.momento : 'normal',
    transcripcion: r.transcripcion || '',
    respuesta_en: r.respuesta_en || '',
    respuesta_es: r.respuesta_es || '',
    emocion: EMOCIONES.includes(r.emocion) ? r.emocion : 'feliz',
    aclaracion: !!r.aclaracion,
    // Un turno de aclaración nunca marca error (aunque el modelo llenara «correccion»).
    correccion: !r.aclaracion ? normCorreccion(r.correccion) : null,
    broma: textoONulo(r.broma),
    reto: textoONulo(r.reto),
    siguiente: textoONulo(r.siguiente),
    vocabulario: Array.isArray(r.vocabulario) ? r.vocabulario.slice(0, 2) : [],
    sugerencias: Array.isArray(r.sugerencias) ? r.sugerencias.slice(0, 3) : [],
    nivel_turno: NIVELES.includes(r.nivel_turno) ? r.nivel_turno : null,
    frase_nueva: r.frase_nueva && r.frase_nueva.en ? r.frase_nueva : null,
    uso_frase: r.uso_frase && r.uso_frase.en ? { en: r.uso_frase.en, bien: !!r.uso_frase.bien } : null,
  };
}

/** Lo que dice la app en un mensaje de peligro cuando la tutora no puede contestar (sin internet, sin clave, límite, bloqueo de Google o demo). */
export const respuestaDePeligro = (texto) => ({ transcripcion: texto || '', respuesta_en: RESPUESTA_PELIGRO.en, respuesta_es: RESPUESTA_PELIGRO.es, momento: 'peligro', serio: 'peligro', marca: 'peligro', emocion: 'seria', aclaracion: false, correccion: null, siguiente: null, broma: null, reto: null, vocabulario: [], sugerencias: [], nivel_turno: null, frase_nueva: null, uso_frase: null });

/** Pide un turno (o la apertura) en streaming; onFrase recibe cada frase de Eva al llegar. */
async function pedirTurno(body, opc = {}) {
  // Las reglas fijas llegan con el primer turno (no pesan al abrir la app). Si no se pudieran leer, decide Gemini solo.
  const revisar = opc.alumno ? await import('./correcciones.js').then((m) => m.revisarCorreccion, () => null) : null;
  const t0 = performance.now();
  let tPrimera = null;
  const fr = new Fraseador((f) => {
    if (tPrimera === null) tPrimera = performance.now();
    opc.onFrase && opc.onFrase(f);
  });
  let emocionDada = false;
  // Fase 8B: en un turno serio no hay reto, ni broma, ni frase del día, aunque lleguen. Con audio se sabe al llegar lo que dijiste.
  // Fase 8D: `marca` es lo que pasa en ESTE mensaje (lo que vio la app o lo que marcó Gemini) y `serio`, cómo se trata el turno.
  let triste = opc.triste || null;
  let marca = opc.ahora || null;
  const calmar = (x) => {
    if (!marca && opc.sinTexto) marca = opc.sinTexto(x.transcripcion) || (x.correccion && opc.sinTexto(x.correccion.dijiste)) || null;
    if (x.momento === 'peligro') marca = 'peligro';
    else if (x.momento === 'serio' && !marca) marca = 'serio';
    if (marca === 'peligro' || !triste) triste = marca;
    if (!triste) return x;
    return { ...x, broma: null, reto: null, serio: triste, marca, ...(marca === 'peligro' ? { aclaracion: false, correccion: null, siguiente: null, vocabulario: [], uso_frase: null, sugerencias: [] } : {}) };
  };
  // Fase 1.5: la cabecera (corrección, broma, reto) se entrega en cuanto empieza «respuesta_en», antes de su 1.ª frase.
  let cabeceraDada = false;
  const darCabecera = (c) => {
    if (cabeceraDada) return;
    cabeceraDada = true;
    // Fase 3A: reglas fijas en el teléfono para los errores cuyo arreglo es siempre el mismo (edad con «have»…).
    if (c && !c.aclaracion && revisar) c = { ...c, correccion: revisar(c.correccion, opc.alumno) };
    opc.onCabecera && opc.onCabecera(calmar(c));
  };
  const onTexto = (t) => {
    if (!cabeceraDada && /"respuesta_en"\s*:/.test(t)) darCabecera(cabecera(t));
    fr.actualizar(t);
    if (!emocionDada && opc.onEmocion) {
      const e = extraerCampo(t, 'emocion');
      if (e && e.cerrado) {
        emocionDada = true;
        opc.onEmocion(triste ? 'seria' : e.valor);
      }
    }
  };
  const { texto, incompleto } = await pedir(body, { ...opc, onTexto });
  const leido = leerTurno(texto);
  if (!leido) {
    diag.registrar('gemini: JSON inválido', { detalle: texto.slice(0, 200) });
    throw new ErrorGemini('invalida', MENSAJES.invalida);
  }
  let r = normalizarTurno(leido.datos);
  if (!r.aclaracion && revisar) r.correccion = revisar(r.correccion, opc.alumno);
  r = calmar(r);
  if (triste) Object.assign(r, { emocion: 'seria', frase_nueva: null }); // «ánimo» en Zuri es un guiño: aquí, cara tranquila
  darCabecera({ momento: r.momento, aclaracion: r.aclaracion, correccion: r.correccion, broma: r.broma, reto: r.reto });
  fr.actualizar(texto, true); // por si quedó la última frase sin entregar
  r._medidas = {
    modelo: modelo(),
    primeraFraseMs: tPrimera === null ? null : Math.round(tPrimera - t0),
    totalMs: Math.round(performance.now() - t0),
    parcial: leido.parcial || !!incompleto,
    jsonValido: !leido.parcial,
  };
  if (r._medidas.parcial) diag.registrar('gemini: se recuperó una respuesta incompleta', { detalle: incompleto || 'JSON roto' });
  return r;
}

// ---------- API usada por las pantallas ----------
export async function abrirSesion(sesion, opc = {}) {
  if (modoDemo()) return demoConFrases(await demo.apertura(sesion), opc);
  return pedirTurno(cuerpoApertura(sesion), opc);
}

export async function turno(sesion, entrada, opc = {}) {
  if (modoDemo()) return demoConFrases(peligro(entrada.texto) ? respuestaDePeligro(entrada.texto) : await demo.turno(sesion, entrada), opc);
  const triste = momentoSerio(sesion, entrada);
  return pedirTurno(cuerpoTurno(sesion, entrada, triste), { ...opc, triste, ahora: serioAqui(sesion)(entrada.texto), sinTexto: entrada.audio ? serioAqui(sesion) : null, alumno: entrada.audio ? '' : entrada.texto });
}

export async function resumir(sesion, opc = {}) {
  if (modoDemo()) return demo.resumen(sesion);
  if (!resumible(sesion).some((t) => t.quien === 'yo')) throw new ErrorGemini('cancelado', MENSAJES.cancelado); // no queda nada que resumir: lo hace el teléfono
  const { texto } = await pedir(cuerpoResumen(sesion), opc);
  try {
    const r = JSON.parse(texto);
    for (const c of ['temas', 'temas_enganche']) if (Array.isArray(r[c])) r[c] = r[c].filter((t) => !temaTriste(t));
    return r;
  } catch {
    throw new ErrorGemini('invalida', MENSAJES.invalida);
  }
}

// ---------- Fase 1.7: reto de 1 minuto (UNA petición por reto) ----------
export const ESQUEMA_RETO = {
  type: 'object',
  properties: {
    transcripcion: STR,
    version_mejorada: STR,
    correcciones: {
      type: 'array',
      items: { type: 'object', properties: { dijiste: STR, mejor: STR, por_que: STR }, required: ['dijiste', 'mejor', 'por_que'] },
    },
    vocabulario: { type: 'array', items: { type: 'object', properties: { en: STR, es: STR }, required: ['en', 'es'] } },
    comentario: STR,
    peligro: { type: 'boolean' },
  },
  required: ['transcripcion', 'version_mejorada', 'correcciones', 'vocabulario', 'comentario', 'peligro'],
};

/** datos: {texto (lo que entendió el teléfono) o audio (WAV base64), tema: {en, es}, segundos, nivel} */
export function cuerpoReto(datos) {
  const nivel = datos.nivel || (db().perfil && db().perfil.nivel) || 'A1';
  const sistema = [
    `You are an English speaking coach for a Spanish-speaking student at CEFR level ${nivel}. The student just spoke for about ${datos.segundos} seconds without stopping about a topic.`,
    'Your job: give them a better version they can say out loud right now. Write Spanish in neutral Latin American Spanish.',
    'Rules:',
    '- "transcripcion": what the student said (copy the given text; if you got audio, transcribe it).',
    `- "version_mejorada": the SAME ideas as the student, fixed and a little more natural, at level ${nivel} (one small step above at most). Max 60 words, max 4 short sentences. Never add new ideas or facts. If the student said almost nothing, write 2 short simple sentences about the topic in first person.`,
    '- "correcciones": the 1-3 most important mistakes (exact words the student said -> better), "por_que" in Spanish, max 15 words. Empty if there were none. Ignore missing punctuation and capital letters: the text comes from speech recognition.',
    '- "vocabulario": 0-3 useful words or phrases you used in version_mejorada that the student did not use, with Spanish.',
    '- "comentario": one short honest sentence in Spanish about their content (not about pronunciation: you cannot hear it).',
    REGLA_PELIGRO,
  ].join('\n');
  const pedido = `Topic: ${datos.tema.en}\n${datos.texto ? `Student (speech recognition): "${datos.texto}"` : 'Student: see the attached audio.'}`;
  const partes = [{ text: pedido }];
  if (!datos.texto && datos.audio) partes.push({ inline_data: { mime_type: 'audio/wav', data: datos.audio } });
  return cuerpo(sistema, [{ role: 'user', parts: partes }], ESQUEMA_RETO, 0.4);
}

export function normalizarReto(r) {
  const s = (x) => String(x || '').trim();
  return {
    transcripcion: s(r.transcripcion),
    version_mejorada: s(r.version_mejorada),
    correcciones: (Array.isArray(r.correcciones) ? r.correcciones : []).filter((c) => c && c.dijiste && c.mejor).slice(0, 3),
    vocabulario: (Array.isArray(r.vocabulario) ? r.vocabulario : []).filter((v) => v && v.en).slice(0, 3),
    comentario: s(r.comentario),
    peligro: r.peligro === true || peligro(r.transcripcion),
  };
}

export async function reto(datos, opc = {}) {
  if (modoDemo()) return normalizarReto(await demo.reto(datos));
  const { texto } = await pedir(cuerpoReto(datos), opc);
  let r;
  try {
    r = JSON.parse(texto);
  } catch {
    throw new ErrorGemini('invalida', MENSAJES.invalida);
  }
  const n = normalizarReto(r);
  if (!n.version_mejorada) throw new ErrorGemini('invalida', MENSAJES.invalida);
  return n;
}

// ---------- Práctica sin hablar: una lectura a tu medida y la corrección de lo que escribes ----------
export const ESQUEMA_LECTURA = {
  type: 'object',
  properties: {
    titulo: STR,
    texto: STR,
    glosario: { type: 'array', items: { type: 'object', properties: { en: STR, es: STR }, required: ['en', 'es'] } },
    preguntas: {
      type: 'array',
      items: { type: 'object', properties: { pregunta: STR, buena: STR, mal1: STR, mal2: STR, porque_es: STR }, required: ['pregunta', 'buena', 'mal1', 'mal2', 'porque_es'] },
    },
  },
  required: ['titulo', 'texto', 'glosario', 'preguntas'],
};
const LARGO_LECTURA = { A0: '60-80', A1: '90-120', A2: '120-150', B1: '150-190', B2: '180-220' };

/** e = silencio.encargoLectura(): {nivel, temas, palabras, estructura, evitar} */
export function cuerpoLectura(e) {
  const sistema = [
    `You are an experienced English teacher writing a short original story for ONE Spanish-speaking adult at CEFR level ${e.nivel}. It must be a pleasure to read: a specific character, a small problem, a light twist or a warm ending. Never a list of facts, never a lesson about grammar.`,
    `- "texto": ${LARGO_LECTURA[e.nivel] || '120-150'} words in 3-5 short paragraphs separated by a blank line. At least 95% of the words must be known at level ${e.nivel}; natural, everyday American English.`,
    e.estructura ? `- Use this structure naturally at least 4 times, without naming or explaining it: ${e.estructura}.` : '',
    e.palabras.length ? `- Use these words the student is learning, each one once, only if they fit: ${e.palabras.join(', ')}.` : '',
    '- "glosario": the 4-6 hardest words or phrases exactly as they appear in "texto", with their meaning in neutral Latin American Spanish IN THIS CONTEXT.',
    '- "preguntas": exactly 3 in simple English: first about a clear fact, second about the reason for something, third something the reader must infer. "buena" is the only correct answer; "mal1" and "mal2" are believable but clearly false according to the text; similar length for the three. "porque_es": one line in Spanish quoting the words of the text that prove it.',
    '- "titulo": 2 to 5 words, in English.',
  ].filter(Boolean).join('\n');
  const pedido = [`Topics they like: ${e.temas.join(', ') || 'everyday life'}. Pick ONE.`, e.evitar.length ? `Do not repeat these stories: ${e.evitar.join('; ')}.` : ''].join(' ');
  return cuerpo(sistema, [{ role: 'user', parts: [{ text: pedido }] }], ESQUEMA_LECTURA, 0.9);
}

/** Devuelve la lectura en el mismo formato que silencio-textos.js, o null si no sirve (se usa entonces una de la app). */
export function normalizarLectura(r, nivel) {
  const s = (x) => String(x || '').trim();
  const texto = s(r && r.texto);
  const preguntas = (Array.isArray(r && r.preguntas) ? r.preguntas : [])
    .map((q) => ({ q: s(q.pregunta), opciones: [s(q.buena), s(q.mal1), s(q.mal2)], porque: s(q.porque_es) }))
    .filter((q) => q.q && q.opciones.every(Boolean) && new Set(q.opciones.map((o) => o.toLowerCase())).size === 3)
    .slice(0, 3);
  if (texto.split(/\s+/).length < 45 || preguntas.length < 2) return null;
  const bajo = texto.toLowerCase();
  const glosario = (Array.isArray(r.glosario) ? r.glosario : []).map((g) => ({ en: s(g.en), es: s(g.es) })).filter((g) => g.en && g.es && bajo.includes(g.en.toLowerCase())).slice(0, 6);
  return { id: `g-${Date.now().toString(36)}`, nivel, titulo: s(r.titulo) || 'A short story', texto, glosario, preguntas, tuya: true };
}

/** Una petición. null si no hay clave, no hay red o la respuesta no sirve: quien la pide usa una lectura de la app. */
export async function lectura(encargo, opc = {}) {
  if (modoDemo() || navigator.onLine === false) return null;
  try {
    const { texto } = await pedir(cuerpoLectura(encargo), { ...opc, sinReintento: true }); // de fondo: si falla, sale una de la app
    return normalizarLectura(JSON.parse(texto), encargo.nivel);
  } catch (e) {
    diag.registrar('lectura: se usa una de la app', { error: e });
    return null;
  }
}

// ---------- Fichas de tus palabras ----------
export const CLASES = ['noun', 'verb', 'adjective', 'adverb', 'phrase'];
export const MAX_FICHAS = 20;
const ESQUEMA_FICHAS = {
  type: 'object',
  properties: {
    fichas: {
      type: 'array',
      items: {
        type: 'object',
        properties: { palabra: STR, clase: { type: 'string', enum: CLASES }, def: STR, parecidas: { type: 'array', items: { type: 'object', properties: { en: STR, es: STR, clase: { type: 'string', enum: CLASES } }, required: ['en', 'es', 'clase'] } } },
        required: ['palabra', 'clase', 'def', 'parecidas'],
      },
    },
  },
  required: ['fichas'],
};

/** lista: [{en, es}] */
export function cuerpoFichas(lista) {
  const sistema = [
    'You write vocabulary cards for a Spanish-speaking adult learning American English (CEFR A1-A2).',
    'Return one card for EACH item of the list. Keep "palabra" exactly as given and use the meaning given in Spanish.',
    '- "clase": noun, verb, adjective, adverb or phrase. Use "phrase" for any expression of two or more words, including phrasal verbs.',
    '- "def": what it means in very simple, NATURAL English, the way a children\'s dictionary would say it. 10 words or fewer. Only A1-A2 words. NEVER use the word itself, any form of it, or any word of the expression (you may say "you" or "yourself"). Keep the key idea of the meaning. Start with a capital letter and end with a period. Example for "device": "A small machine, like a phone."',
    '- The definition must be exactly TRUE: not narrower and not wider than the word (do not add a place, a time or an amount the word does not have). Define the ENGLISH word and beware of Spanish false friends. Example for "early": "Before the usual or planned time."',
    '- "parecidas": exactly 2 OTHER English words or expressions of the same "clase", level and grammatical form, from the SAME everyday situation as the word, so the learner has to think: for "towel": soap, blanket; for "device": cable, screen. But their meaning must be CLEARLY different: not a synonym, and the definition must be plainly false for them (no overlap: for "bored" do not use "sad" or "tired"). Each with "es" (its meaning in neutral Latin American Spanish, 1 to 3 words) and "clase" (its own real word class). BOTH must have the SAME "clase" as the word: for a "phrase", give two other expressions of two or more words (for "treat myself": take a break, save money), never a single noun.',
  ].join('\n');
  const pedido = JSON.stringify(lista.map((v) => ({ palabra: v.en, es: v.es })));
  return cuerpo(sistema, [{ role: 'user', parts: [{ text: pedido }] }], ESQUEMA_FICHAS, 0.2);
}

const PALABRAS_SUELTAS = new Set('a an the to up out on off in of at my your his her me you it for with and or be do go get take make have'.split(' '));
/** La palabra y sus formas (plural, -ing, pasado…): si la definición trae alguna, regala la respuesta. */
function formas(w) {
  const r = [w, `${w}s`, `${w}es`, `${w}d`, `${w}ed`, `${w}ing`, `${w}r`, `${w}er`, `${w}ers`, `${w}${w.slice(-1)}ing`, `${w}${w.slice(-1)}ed`];
  if (w.endsWith('e')) r.push(`${w.slice(0, -1)}ing`);
  if (w.endsWith('y')) r.push(`${w.slice(0, -1)}ies`, `${w.slice(0, -1)}ied`);
  if (w.endsWith('s') && w.length > 3) r.push(w.slice(0, -1));
  return r;
}
const limpio = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * Revisa lo que contestó el modelo. Devuelve, por cada palabra pedida: {en, clase, ficha}.
 * «ficha» es null si la definición trae la palabra o es larga, si las parecidas repiten o si falta un dato.
 */
export function normalizarFichas(r, pedidas) {
  const s = (x) => String(x || '').trim();
  const llegaron = Array.isArray(r && r.fichas) ? r.fichas : [];
  return pedidas.map((v) => {
    const x = llegaron.find((f) => f && limpio(f.palabra) === limpio(v.en));
    if (!x) return { en: v.en, clase: null, ficha: null };
    const clase = CLASES.includes(x.clase) ? x.clase : null;
    const def = s(x.def);
    const enDef = new Set(limpio(def).split(' '));
    const palabra = limpio(v.en);
    const propias = palabra.split(' ').length > 1 ? palabra.split(' ').filter((w) => !PALABRAS_SUELTAS.has(w)) : [palabra];
    // Una palabra compuesta también se regala si la definición trae sus dos partes («homework»: school work done at home).
    const compuesta = [...enDef].some((a) => [...enDef].some((b) => a + b === palabra));
    const regala = compuesta || ` ${limpio(def)} `.includes(` ${palabra} `) || propias.some((w) => formas(w).some((f) => enDef.has(f)));
    const otras = (Array.isArray(x.parecidas) ? x.parecidas : []).slice(0, 2);
    const parecidas = otras.map((p) => ({ en: s(p && p.en), es: s(p && p.es) }));
    // De la misma clase que la palabra; y si es una expresión, las otras también (si no, se descartan sin pensar).
    const mismaClase = otras.every((p) => p && p.clase === clase) && (clase !== 'phrase' || parecidas.every((p) => p.en.includes(' ')));
    const distintas = new Set([palabra, ...parecidas.map((p) => limpio(p.en))]).size === 3 && parecidas.every((p) => limpio(p.es) !== limpio(v.es) && p.es.toLowerCase() !== s(v.es).toLowerCase());
    const completa = clase && def && def.split(/\s+/).length <= 10 && parecidas.length === 2 && parecidas.every((p) => p.en && p.es);
    return { en: v.en, clase, ficha: completa && !regala && distintas && mismaClase ? { clase, def, parecidas } : null };
  });
}

/** Una petición para hasta 20 palabras. null si no hay clave, no hay red o falla: la app sigue con lo que hay. */
export async function fichasPalabras(lista, opc = {}) {
  if (modoDemo() || navigator.onLine === false || !lista.length) return null;
  const pedidas = lista.slice(0, MAX_FICHAS);
  try {
    const { texto } = await pedir(cuerpoFichas(pedidas), { ...opc, sinReintento: true }); // de fondo: una al día como mucho
    return normalizarFichas(JSON.parse(texto), pedidas);
  } catch (e) {
    diag.registrar('fichas de palabras: no salieron', { error: e });
    return null;
  }
}

export const ESQUEMA_ESCRITO = {
  type: 'object',
  properties: {
    comentario: STR,
    correcciones: {
      type: 'array',
      items: { type: 'object', properties: { dijiste: STR, mejor: STR, por_que: STR, categoria: STR }, required: ['dijiste', 'mejor', 'por_que', 'categoria'] },
    },
    version_natural: STR,
    vocabulario: { type: 'array', items: { type: 'object', properties: { en: STR, es: STR, ejemplo: STR }, required: ['en', 'es', 'ejemplo'] } },
    uso_estructura: { type: 'boolean' },
    peligro: { type: 'boolean' },
  },
  required: ['comentario', 'correcciones', 'version_natural', 'vocabulario', 'uso_estructura', 'peligro'],
};

/** datos: {texto, pregunta, estructura} */
export function cuerpoEscrito(datos) {
  const nivel = (db().perfil && db().perfil.nivel) || 'A1';
  const sistema = [
    `You are a professional English teacher correcting a few sentences TYPED by a Spanish-speaking student at CEFR level ${nivel}. Write Spanish in neutral Latin American Spanish.`,
    '- "comentario": one or two honest, specific sentences in Spanish: what works in their text and the ONE thing to improve next. No empty praise.',
    '- "correcciones": up to 4 real mistakes, the most important first. "dijiste" = the full sentence exactly as typed; "mejor" = the same sentence corrected, changing only what is needed; "por_que" = why, in Spanish, max 18 words, contrasting with Spanish when that is the cause; "categoria" = the grammar point in English (e.g. "past simple", "articles", "third person -s", "prepositions", "word order", "vocabulary"). Ignore missing capitals, final periods and missing apostrophes. Empty if there were no mistakes: never invent one.',
    `- "version_natural": their SAME ideas the way a native speaker would write them, easy enough for level ${nivel} plus one step. Never add new facts.`,
    '- "vocabulario": 0-3 useful words or phrases from version_natural that they did not use, with Spanish meaning and a short example.',
    '- "uso_estructura": true only if they used the target structure correctly at least once.',
    REGLA_PELIGRO,
  ].join('\n');
  return cuerpo(sistema, [{ role: 'user', parts: [{ text: `Question: ${datos.pregunta}\nTarget structure: ${datos.estructura || 'none'}\nStudent wrote: "${datos.texto}"` }] }], ESQUEMA_ESCRITO, 0.3);
}
export async function revisarEscrito(datos, opc = {}) {
  if (modoDemo()) throw new ErrorGemini('clave', 'En modo demo no hay quien te corrija. Compara tu texto con los ejemplos.');
  const { texto } = await pedir(cuerpoEscrito(datos), opc);
  let r;
  try {
    r = JSON.parse(texto);
  } catch {
    throw new ErrorGemini('invalida', MENSAJES.invalida);
  }
  const s = (x) => String(x || '').trim();
  return {
    comentario: s(r.comentario),
    version_natural: s(r.version_natural),
    correcciones: (Array.isArray(r.correcciones) ? r.correcciones : []).filter((c) => c && s(c.dijiste) && s(c.mejor) && norm(c.dijiste) !== norm(c.mejor)).slice(0, 4),
    vocabulario: (Array.isArray(r.vocabulario) ? r.vocabulario : []).filter((v) => v && v.en && v.es).slice(0, 3),
    uso_estructura: !!r.uso_estructura,
    peligro: r.peligro === true,
  };
}

// ---------- Fase 7B: la parte hablada del examen (UNA petición por examen, con las tres respuestas) ----------
const NOTA3 = { type: 'integer', enum: [0, 1, 2] };
export const ESQUEMA_HABLADO = {
  type: 'object',
  properties: {
    respuestas: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          transcripcion: STR,
          contesta: NOTA3,
          estructura: NOTA3,
          correccion: NOTA3,
          comentario: STR,
          mejor: STR,
          estructuras: { type: 'array', items: { type: 'object', properties: { id: STR, bien: { type: 'boolean' }, frase: STR }, required: ['id', 'bien', 'frase'] } },
          peligro: { type: 'boolean' },
        },
        required: ['transcripcion', 'contesta', 'estructura', 'correccion', 'comentario', 'mejor', 'estructuras', 'peligro'],
      },
    },
  },
  required: ['respuestas'],
};

/** datos: { nivel, respuestas: [{ es (consigna), temas: [ids], texto o audio (WAV base64) }] } */
export function cuerpoHablado({ nivel, respuestas }) {
  const sistema = [
    `You are a strict but fair CEFR speaking examiner. Three short spoken answers (15-30 seconds each) from a Spanish-speaking student in the ${nivel} exam. The texts come from the phone's speech recognition: ignore punctuation, capital letters and words that only SOUND like the right one. Judge at level ${nivel}: do not ask for more than that level.`,
    'For EACH answer, in order, give three marks from 0 to 2:',
    '- "contesta": 2 = answers what was asked with at least three pieces of information; 1 = answers only part of it, or very little; 0 = does not answer, is off topic, or is mostly Spanish.',
    '- "estructura": the target structures of that question. 2 = used at least twice (any of them) and EVERY use is correct; 1 = some uses right and some wrong, or used correctly only once; 0 = not used, or wrong more often than right. Count every use before you decide.',
    '- "correccion": the grammar of the whole answer. 2 = no mistakes or one small slip; 1 = some mistakes, but it is always easy to understand; 0 = mistakes in half of the sentences or more, any Spanish words mixed in, or hard to understand.',
    'Do not round up out of kindness or because the level is low: at A1 the basic verb forms (am/is/are, has, goes, do/does + not) ARE the level, so mistakes in them count in full.',
    '- "transcripcion": copy the text given; if there is audio, transcribe it exactly, keeping the mistakes.',
    '- "comentario": ONE line in neutral Latin American Spanish, 18 words or fewer: what to fix first, or what worked if nothing needs fixing.',
    '- "mejor": the student\'s most important wrong sentence, corrected; "" if there was no mistake.',
    '- "estructuras": up to 4 proofs from the list of that question: "frase" = the student\'s exact words (the shortest chunk that shows the structure), "bien" = whether that structure is correct in it.',
    REGLA_PELIGRO,
  ].join('\n');
  const partes = respuestas.flatMap((r, i) => [
    { text: `ANSWER ${i + 1}\nTask (in Spanish): ${r.es}\nTarget structures: ${r.temas.map((id) => `${id}: ${leccion(id).estructura}`).join(' | ')}\n${r.texto ? `Student said: "${r.texto}"` : 'Student said: see the audio that follows.'}` },
    ...(!r.texto && r.audio ? [{ inline_data: { mime_type: 'audio/wav', data: r.audio } }] : []),
  ]);
  return cuerpo(sistema, [{ role: 'user', parts: partes }], ESQUEMA_HABLADO, 0.2);
}

/** Nota de 0 a 100 de una respuesta: los tres puntos de Gemini y, si fue muy corta, un tope que pone la app. */
export function notaHablada(r, texto) {
  const n = (x) => Math.max(0, Math.min(2, Math.round(Number(x) || 0)));
  const nota = Math.round((100 * (n(r.contesta) + n(r.estructura) + n(r.correccion))) / 6);
  const largo = String(texto || '').split(/\s+/).filter(Boolean).length;
  return largo < 4 ? 0 : largo < 10 ? Math.min(nota, 50) : nota;
}

/** Devuelve [{ nota, texto, comentario, mejor, estructuras, temas, peligro }], una por respuesta. En una de peligro la nota cuenta, pero no se corrige la frase. */
export async function revisarHablado(datos, opc = {}) {
  if (modoDemo()) throw new ErrorGemini('clave', 'En modo demo no hay quien corrija lo que dices. Pon tu clave en Perfil y vuelve: la parte hablada te espera.');
  const { texto } = await pedir(cuerpoHablado(datos), opc);
  let lista;
  try {
    lista = JSON.parse(texto).respuestas;
  } catch {}
  if (!Array.isArray(lista) || lista.length < datos.respuestas.length) throw new ErrorGemini('invalida', MENSAJES.invalida);
  const s = (x) => String(x || '').trim();
  return datos.respuestas.map((d, i) => {
    const r = lista[i] || {};
    const dicho = d.texto || s(r.transcripcion);
    const grave = r.peligro === true || peligro(dicho);
    return { nota: notaHablada(r, dicho), marcas: [r.contesta, r.estructura, r.correccion], texto: dicho, comentario: grave ? 'Gracias por contarlo. Eso importa más que cualquier examen.' : s(r.comentario), mejor: grave ? '' : s(r.mejor), estructuras: (Array.isArray(r.estructuras) && !grave ? r.estructuras : []).filter((e) => e && d.temas.includes(e.id)), temas: d.temas, ...(grave && { peligro: true }) };
  });
}

function demoConFrases(r, opc) {
  const n = normalizarTurno(r);
  if (opc.onEmocion) opc.onEmocion(n.emocion);
  if (opc.onCabecera) opc.onCabecera({ aclaracion: n.aclaracion, correccion: n.correccion, broma: n.broma, reto: n.reto });
  if (opc.onFrase) for (const f of (n.respuesta_en.match(/[^.!?]+[.!?]*/g) || []).map((x) => x.trim()).filter(Boolean)) opc.onFrase(f);
  n._medidas = { modelo: 'demo', primeraFraseMs: 0, totalMs: 0, parcial: false, jsonValido: true };
  return n;
}

/** Prueba mínima de la clave: 1 petición muy pequeña (también con límite de 20 s). */
export async function probarClave() {
  const ctrl = new AbortController();
  const reloj = setTimeout(() => ctrl.abort(), LIMITE_MS);
  let resp;
  try {
    resp = await fetch(`${BASE}/${modelo()}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': leerClave() },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'Reply with the word OK.' }] }], generationConfig: { maxOutputTokens: 20, thinkingConfig: { thinkingLevel: MODELOS[modelo()].thinkingLevel } } }),
      signal: ctrl.signal,
    });
  } catch {
    throw new ErrorGemini(ctrl.signal.aborted ? 'tiempo' : 'red', ctrl.signal.aborted ? MENSAJES.tiempo : MENSAJES.red);
  } finally {
    clearTimeout(reloj);
  }
  if (resp.ok) return true;
  let msg = '';
  try {
    msg = (await resp.json()).error.message;
  } catch {}
  if (resp.status === 429) throw new ErrorGemini('limite', 'La clave funciona, pero ahora mismo estás en el límite gratis. Prueba en un minuto.');
  if (resp.status >= 500) throw new ErrorGemini('saturado', MENSAJES.saturado);
  if (resp.status === 400 && !/api key/i.test(msg)) throw new ErrorGemini('invalida', `Gemini rechazó la prueba: ${msg}`);
  throw new ErrorGemini('clave', MENSAJES.clave);
}
