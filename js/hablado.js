// Fase 7B: el examinador de lo hablado, en el examen y (9B) en la ubicación. UNA petición por prueba, con todas las respuestas.
// Fase 9B: cuánto hay que hablar depende del nivel. Se carga solo al terminar de hablar (gemini.js, revisarHablado).
import { modoDemo } from './store.js';
import { leccion } from './lecciones-datos.js';
import { peligro, REGLA_PELIGRO } from './serio.js';
import { cuerpo, pedir, STR, ErrorGemini, MENSAJES } from './gemini.js';

/** Segundos que se piden (de, a) y palabras mínimas: con menos, la respuesta saca 50 como mucho. */
export const HABLADO = { A1: { de: 15, a: 30, palabras: 10 }, A2: { de: 20, a: 40, palabras: 20 }, B1: { de: 40, a: 75, palabras: 45 }, B2: { de: 60, a: 90, palabras: 70 } };
/** Lo que pide una prueba. Un examen empezado antes de la 9B termina con las reglas con las que empezó, iguales en todos los niveles. */
export const loQuePide = ({ nivel, porNivel }) => (porNivel ? { ...HABLADO[nivel], unir: nivel > 'B' } : HABLADO.A1);
const LIMITE_AUDIO_MS = 45000; // sin texto del teléfono, Gemini tiene que oír hasta tres audios de 90 s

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

/** datos: { nivel, porNivel, respuestas: [{ es (consigna), temas: [ids], texto o audio (WAV base64) }] } */
export function cuerpoHablado({ nivel, porNivel, respuestas }) {
  const pide = loQuePide({ nivel, porNivel });
  const sistema = [
    `You are a strict but fair CEFR speaking examiner. ${respuestas.length === 2 ? 'Two' : 'Three'} short spoken answers (${pide.de}-${pide.a} seconds each) from a Spanish-speaking student in the ${nivel} exam. The texts come from the phone's speech recognition: ignore punctuation, capital letters and words that only SOUND like the right one. Judge at level ${nivel}: do not ask for more than that level.`,
    'For EACH answer, in order, give three marks from 0 to 2:',
    pide.unir
      ? '- "contesta": 2 = answers what was asked with at least three pieces of information, links its ideas (because, so, although, when, which, that...) and gives at least one reason or example; 1 = answers only part of it, or very little, or as a list of loose sentences with no links or no reasons; 0 = does not answer, is off topic, or is mostly Spanish.'
      : '- "contesta": 2 = answers what was asked with at least three pieces of information; 1 = answers only part of it, or very little; 0 = does not answer, is off topic, or is mostly Spanish.',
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
export function notaHablada(r, texto, minimo = HABLADO.A1.palabras) {
  const n = (x) => Math.max(0, Math.min(2, Math.round(Number(x) || 0)));
  const nota = Math.round((100 * (n(r.contesta) + n(r.estructura) + n(r.correccion))) / 6);
  const largo = String(texto || '').split(/\s+/).filter(Boolean).length;
  return largo < 4 ? 0 : largo < minimo ? Math.min(nota, 50) : nota;
}

/** Devuelve [{ nota, texto, comentario, mejor, estructuras, temas, peligro }], una por respuesta. En una de peligro la nota cuenta, pero no se corrige la frase. */
export async function revisarHablado(datos, opc = {}) {
  if (modoDemo()) throw new ErrorGemini('clave', 'En modo demo no hay quien corrija lo que dices. Pon tu clave en Perfil y vuelve: la parte hablada te espera.');
  const { texto } = await pedir(cuerpoHablado(datos), { ...(datos.respuestas.some((d) => !d.texto) && { limite: LIMITE_AUDIO_MS }), ...opc });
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
    return { nota: notaHablada(r, dicho, loQuePide(datos).palabras), marcas: [r.contesta, r.estructura, r.correccion], texto: dicho, comentario: grave ? 'Gracias por contarlo. Eso importa más que cualquier examen.' : s(r.comentario), mejor: grave ? '' : s(r.mejor), estructuras: (Array.isArray(r.estructuras) && !grave ? r.estructuras : []).filter((e) => e && d.temas.includes(e.id)), temas: d.temas, ...(grave && { peligro: true }) };
  });
}
