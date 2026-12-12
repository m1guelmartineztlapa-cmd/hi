// Conexión con Gemini. Cada turno = UNA sola petición que devuelve todo en un JSON.
// Verificado en la documentación oficial el 2026-12-11 (ver plan/INFORME-EJECUCION-FASE-1.md).
import { leerClave, modoDemo, erroresTop, db, temasRecientes, NIVELES } from './store.js';
import { escenario } from './datos.js';
import { esperar } from './util.js';
import * as demo from './demo.js';
import * as diag from './diag.js';

/** Único lugar donde se nombra el modelo. */
export const MODELO = 'gemini-3.8-flash';
export const URL_API = `https://generativelanguage.googleapis.com/v1beta/models/${MODELO}:generateContent`;
const ESPERA_POR_DEFECTO = 20; // segundos, si Google no indica otra

export class ErrorGemini extends Error {
  constructor(tipo, mensaje) {
    super(mensaje);
    this.tipo = tipo; // 'limite' | 'red' | 'clave' | 'otro'
    this.name = `ErrorGemini(${tipo})`;
  }
}

// ---------- Esquemas de respuesta ----------
const S = (type, extra = {}) => ({ type, ...extra });
const STR = S('STRING');
const NIVEL = S('STRING', { enum: NIVELES });

export const ESQUEMA_TURNO = S('OBJECT', {
  properties: {
    transcripcion: STR,
    respuesta_en: STR,
    respuesta_es: STR,
    correccion: S('OBJECT', {
      nullable: true,
      properties: {
        dijiste: STR,
        mejor: STR,
        por_que: STR,
        categoria: STR,
        importancia: S('STRING', { enum: ['alta', 'media', 'baja'] }),
      },
      required: ['dijiste', 'mejor', 'por_que', 'categoria', 'importancia'],
    }),
    vocabulario: S('ARRAY', {
      items: S('OBJECT', { properties: { en: STR, es: STR, ejemplo: STR }, required: ['en', 'es', 'ejemplo'] }),
    }),
    sugerencias: S('ARRAY', { items: STR }),
    pronunciacion: S('ARRAY', {
      items: S('OBJECT', { properties: { palabra: STR, consejo: STR }, required: ['palabra', 'consejo'] }),
    }),
    nivel_turno: NIVEL,
  },
  required: ['transcripcion', 'respuesta_en', 'respuesta_es', 'correccion', 'vocabulario', 'sugerencias', 'pronunciacion', 'nivel_turno'],
});

export const ESQUEMA_RESUMEN = S('OBJECT', {
  properties: {
    logros: S('ARRAY', { items: STR }),
    errores: S('ARRAY', {
      items: S('OBJECT', { properties: { dijiste: STR, mejor: STR, por_que: STR }, required: ['dijiste', 'mejor', 'por_que'] }),
    }),
    palabras: S('ARRAY', { items: S('OBJECT', { properties: { en: STR, es: STR }, required: ['en', 'es'] }) }),
    animo: STR,
    temas: S('ARRAY', { items: STR }),
    nivel_sesion: NIVEL,
    motivo: STR,
  },
  required: ['logros', 'errores', 'palabras', 'animo', 'temas', 'nivel_sesion', 'motivo'],
});

// ---------- Prompt de sistema (comportamiento de Mía) ----------
const MODO_CORRECCION = {
  momento: 'Correct right away: after each student message, if there is a mistake, fill "correccion" with the single most important one.',
  final: 'The student chose to see corrections at the END. Still fill "correccion" with the most important mistake (it is saved for the summary), but do NOT mention the mistake or ask to repeat in "respuesta_en": keep the conversation flowing.',
  importantes: 'Only correct IMPORTANT mistakes (those that change the meaning or are very basic for the level). Fill "correccion" for every mistake you notice but set "importancia" honestly; only ask to repeat when importancia is "alta".',
};

export function promptSistema(sesion) {
  const p = db().perfil || {};
  const esc = escenario(sesion.escenario);
  const errores = erroresTop(5);
  const rol =
    esc.id === 'libre'
      ? 'Free conversation. You are Mía, a warm and patient English tutor. Talk about the student\'s life, likes and plans.'
      : `ROLEPLAY. You play ${esc.rolMia}. The student plays ${esc.rolTu}. Goal of the scene (in Spanish for the student): "${esc.objetivo}". Stay in character in "respuesta_en"; you may only step out of the character inside "correccion".`;
  return [
    'You are Mía, the English tutor inside the app "hi". The student is a Spanish speaker.',
    `Student level: ${p.nivel || 'A1'} (CEFR). Speak at that level plus a little (i+1): short sentences and common words, and in each turn introduce exactly ONE new word or structure slightly above the level (list it in "vocabulario"). If the student struggles, simplify.`,
    `Student goal: ${p.meta || 'speak more'}. Reason: ${p.motivo || 'personal'}. Interests: ${(p.intereses || []).join(', ') || 'general'}. Preferred English: ${p.estilo || 'everyday'}.`,
    rol,
    'RULES:',
    '- "respuesta_en": 1 to 3 short sentences in English, ALWAYS ending with a question to keep the student talking.',
    '- "respuesta_es": a natural Spanish (neutral Latin American) translation of "respuesta_en".',
    '- "transcripcion": exactly what the student said (if audio, transcribe it as heard, keeping their mistakes). If the audio is silent or unclear, write "" and kindly ask them to repeat.',
    '- At most ONE correction per turn: the most important one. "correccion" is null if there is no real mistake. "dijiste" = what they said, "mejor" = the corrected sentence, "por_que" = a short explanation IN SPANISH, "categoria" = a short Spanish tag like "pasado simple", "verbo to be", "artículos", "preposiciones", "orden de palabras", "vocabulario", "plural".',
    `- ${MODO_CORRECCION[p.correccion] || MODO_CORRECCION.momento}`,
    '- When you correct (and the mode allows it), ask the student to say the correct sentence. When they repeat it well, celebrate briefly ("Great job!").',
    '- "vocabulario": 0 to 3 useful words or phrases from this turn that may be new for the student, with Spanish meaning and a short example.',
    '- "sugerencias": exactly 3 short English sentences the student could say next (A1-A2), to help if they get stuck.',
    '- "nivel_turno": the CEFR level (A0, A1, A2, B1 or B2) that the student\'s message in THIS turn shows (grammar, vocabulary, fluency). For the opening turn use the student level.',
    '- "pronunciacion": 0 to 2 words from the student\'s audio that may be hard to pronounce, with a short tip in Spanish. Empty if the input was text.',
    errores.length
      ? `Mistakes this student made in past sessions (practice them): ${errores
          .map((e) => `"${e.dijiste}" -> "${e.mejor}" (${e.categoria})`)
          .join('; ')}.`
      : 'This student has no saved mistakes yet.',
    temasRecientes().length ? `Topics from recent sessions: ${temasRecientes().join('; ')}.` : 'This is the first conversation with this student.',
    esc.id === 'libre' ? 'You LEAD the free conversation: keep it about the student\'s life, ask simple open questions, follow up on what they say, and suggest a new topic from their interests when one runs out.' : '',
  ].filter(Boolean).join('\n');
}

function textoApertura(sesion) {
  const esc = escenario(sesion.escenario);
  const hayErrores = erroresTop(1).length > 0;
  const temas = temasRecientes(1);
  return [
    '[START OF SESSION] Open the session now. "transcripcion" must be "", "correccion" null.',
    `In 2-3 short sentences: greet the student, present the goal of this session${esc.id === 'libre' ? '' : ' and the scene (who you are, who they are)'}.`,
    esc.id === 'libre' && temas.length ? `Pick up a topic from last time (for example: "Last time you told me about ${temas[0]}…").` : '',
    esc.id === 'libre' && !temas.length ? 'Propose a topic based on the student interests.' : '',
    hayErrores
      ? 'Then ask ONE question that forces the student to use the correct form of one of their past mistakes listed above.'
      : 'Then ask one easy first question.',
  ].filter(Boolean).join(' ');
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

export function cuerpoTurno(sesion, entrada) {
  const partes = entrada.audio
    ? [
        { text: 'The student answered by voice (audio attached). Transcribe it and answer following the rules.' },
        { inline_data: { mime_type: 'audio/wav', data: entrada.audio } },
      ]
    : [{ text: `The student typed: ${entrada.texto}` }];
  const contents = [{ role: 'user', parts: [{ text: textoApertura(sesion) }] }, ...historial(sesion), { role: 'user', parts: partes }];
  return cuerpo(promptSistema(sesion), contents, ESQUEMA_TURNO);
}

export function cuerpoApertura(sesion) {
  return cuerpo(promptSistema(sesion), [{ role: 'user', parts: [{ text: textoApertura(sesion) }] }], ESQUEMA_TURNO);
}

export function cuerpoResumen(sesion) {
  const charla = sesion.turnos.map((t) => `${t.quien === 'yo' ? 'Student' : 'Mía'}: ${t.texto}`).join('\n');
  const corr = sesion.correcciones.map((c) => `"${c.dijiste}" -> "${c.mejor}"`).join('; ') || 'none';
  const sistema =
    'You summarize an English practice session for a Spanish-speaking student (level A1-A2). Write everything in neutral Latin American Spanish, except the English words and sentences. Be specific and encouraging, never fake.';
  const pedido = `Conversation:\n${charla}\n\nCorrections made: ${corr}\n\nReturn: "logros" (2-3 concrete things the student did well), "errores" (the most important mistakes, max 4, with "por_que" in Spanish), "palabras" (new useful words from the session, max 6) "animo" (one short motivating sentence in Spanish), "temas" (1-3 very short English phrases naming the personal topics the student talked about, e.g. "your sister's wedding"), "nivel_sesion" (the CEFR level A0-B2 the student SHOWED in this session, judging only their own messages; be strict and honest) and "motivo" (one line in Spanish explaining that level).`;
  return cuerpo(sistema, [{ role: 'user', parts: [{ text: pedido }] }], ESQUEMA_RESUMEN);
}

function cuerpo(sistema, contents, esquema) {
  return {
    system_instruction: { parts: [{ text: sistema }] },
    contents,
    generationConfig: { responseMimeType: 'application/json', responseSchema: esquema, temperature: 0.7 },
  };
}

// ---------- Envío con un solo reintento ----------
function segundosDeEspera(json) {
  try {
    const info = (json.error.details || []).find((d) => String(d['@type']).includes('RetryInfo'));
    const s = parseFloat(info.retryDelay);
    if (s > 0) return Math.min(Math.ceil(s), 120);
  } catch {}
  return ESPERA_POR_DEFECTO;
}

async function unaVez(body, clave) {
  let resp;
  try {
    resp = await fetch(URL_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': clave },
      body: JSON.stringify(body),
    });
  } catch (e) {
    diag.registrar('gemini: sin conexión', { error: e });
    return { tipo: 'red', espera: ESPERA_POR_DEFECTO };
  }
  let json = null;
  try {
    json = await resp.json();
  } catch {}
  if (resp.ok) return { json };
  const msg = (json && json.error && json.error.message) || `Error ${resp.status}`;
  diag.registrar(`gemini: HTTP ${resp.status}`, { detalle: msg });
  if (resp.status === 429) return { tipo: 'limite', espera: segundosDeEspera(json || {}) };
  if (resp.status === 401 || resp.status === 403 || /api key not valid|API_KEY_INVALID/i.test(JSON.stringify(json || ''))) {
    return { fatal: new ErrorGemini('clave', 'La clave de Gemini no es válida o no tiene permiso. Revísala en Ajustes.') };
  }
  if (resp.status >= 500) return { tipo: 'red', espera: ESPERA_POR_DEFECTO };
  return { fatal: new ErrorGemini('otro', `Gemini respondió con un error: ${msg}`) };
}

const MENSAJES = {
  limite: (s) => `Llegaste al límite gratis de Gemini por ahora. Reintento automático en ${s} s…`,
  red: (s) => `No hay conexión con Gemini. Reintento automático en ${s} s…`,
};

/**
 * Hace la petición. Si hay 429 o fallo de red, espera lo que indique Google (o 20 s)
 * y reintenta UNA sola vez. Nunca entra en bucle.
 */
export async function pedir(body, { onEspera } = {}) {
  const clave = leerClave();
  let r = await unaVez(body, clave);
  if (r.fatal) throw r.fatal;
  if (r.tipo) {
    onEspera && onEspera(MENSAJES[r.tipo](r.espera), r.espera);
    await esperar(r.espera * 1000);
    const tipoPrimero = r.tipo;
    r = await unaVez(body, clave);
    if (r.fatal) throw r.fatal;
    if (r.tipo) {
      throw new ErrorGemini(
        r.tipo,
        r.tipo === 'limite' || tipoPrimero === 'limite'
          ? 'Sigue el límite gratis de Gemini. Espera un minuto y toca «Reintentar», o escribe más tarde.'
          : 'Sigue sin haber conexión. Revisa tu internet y toca «Reintentar».'
      );
    }
  }
  return leerJSON(r.json);
}

function leerJSON(json) {
  const partes = json && json.candidates && json.candidates[0] && json.candidates[0].content && json.candidates[0].content.parts;
  const texto = (partes || []).map((p) => p.text || '').join('');
  try {
    return JSON.parse(texto);
  } catch {
    throw new ErrorGemini('otro', 'Gemini devolvió una respuesta incompleta. Toca «Reintentar».');
  }
}

function normalizarTurno(r) {
  return {
    transcripcion: r.transcripcion || '',
    respuesta_en: r.respuesta_en || '',
    respuesta_es: r.respuesta_es || '',
    correccion: r.correccion && r.correccion.mejor ? r.correccion : null,
    vocabulario: Array.isArray(r.vocabulario) ? r.vocabulario : [],
    sugerencias: Array.isArray(r.sugerencias) ? r.sugerencias.slice(0, 3) : [],
    pronunciacion: Array.isArray(r.pronunciacion) ? r.pronunciacion : [],
    nivel_turno: NIVELES.includes(r.nivel_turno) ? r.nivel_turno : null,
  };
}

// ---------- API usada por las pantallas ----------
export async function abrirSesion(sesion, opc) {
  if (modoDemo()) return normalizarTurno(await demo.apertura(sesion));
  return normalizarTurno(await pedir(cuerpoApertura(sesion), opc));
}

export async function turno(sesion, entrada, opc) {
  if (modoDemo()) return normalizarTurno(await demo.turno(sesion, entrada));
  return normalizarTurno(await pedir(cuerpoTurno(sesion, entrada), opc));
}

export async function resumir(sesion, opc) {
  if (modoDemo()) return demo.resumen(sesion);
  return pedir(cuerpoResumen(sesion), opc);
}

/** Prueba mínima de la clave: 1 petición muy pequeña. */
export async function probarClave() {
  const body = {
    contents: [{ role: 'user', parts: [{ text: 'Reply with the word OK.' }] }],
    generationConfig: { maxOutputTokens: 5 },
  };
  const r = await unaVez(body, leerClave());
  if (r.fatal) throw r.fatal;
  if (r.tipo === 'limite') throw new ErrorGemini('limite', 'La clave funciona, pero ahora mismo estás en el límite gratis. Prueba en un minuto.');
  if (r.tipo) throw new ErrorGemini('red', 'No se pudo conectar con Gemini. Revisa tu internet.');
  return true;
}
