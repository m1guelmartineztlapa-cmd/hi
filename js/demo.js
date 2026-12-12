// Modo demo: respuestas de ejemplo locales, sin clave y sin internet.
// Sirve para probar la app; no es una conversación real.
import { escenario } from './datos.js';
import { erroresTop, temasRecientes, db } from './store.js';
import { esperar } from './util.js';

const FRASES_VOZ = [
  'Yesterday I go to the park with my friends.',
  'I have 20 years old.',
  'I like very much the pizza.',
  'She work in a hospital.',
  'I am agree with you.',
];

// Reglas sencillas para que el demo muestre correcciones creíbles.
const REGLAS = [
  { re: /\byesterday i go\b/i, mejor: (t) => t.replace(/\bgo\b/i, 'went'), cat: 'pasado simple', por: 'Con «yesterday» hablamos del pasado: «go» cambia a «went».', imp: 'alta' },
  { re: /\bi have (\d+) years( old)?\b/i, mejor: (t) => t.replace(/i have (\d+) years( old)?/i, 'I am $1 years old'), cat: 'verbo to be', por: 'La edad se dice con «to be»: «I am 20 years old», no con «have».', imp: 'alta' },
  { re: /\bi like very much the (\w+)/i, mejor: (t) => t.replace(/i like very much the (\w+)/i, 'I really like $1'), cat: 'orden de palabras', por: 'En inglés «very much» va al final o se usa «really like». Y sin «the» al hablar en general.', imp: 'media' },
  { re: /\b(he|she|it) (work|live|like|want)\b/i, mejor: (t) => t.replace(/\b(he|she|it) (work|live|like|want)\b/i, (_, a, b) => `${a} ${b}s`), cat: 'presente simple', por: 'Con he/she/it el verbo lleva «s» en presente: «she works».', imp: 'alta' },
  { re: /\bi am agree\b/i, mejor: (t) => t.replace(/i am agree/i, 'I agree'), cat: 'verbo to be', por: '«Agree» ya es verbo: se dice «I agree», sin «am».', imp: 'media' },
  { re: /(^|[^a-z])i($|[^a-z'])/, mejor: (t) => t.replace(/(^|[^a-z])i($|[^a-z'])/g, '$1I$2'), cat: 'mayúsculas', por: '«I» (yo) siempre se escribe con mayúscula.', imp: 'baja' },
];

const RESPUESTAS = [
  ['That sounds nice! What did you do there?', '¡Suena bien! ¿Qué hiciste ahí?'],
  ['Oh, interesting. Can you tell me more about it?', 'Oh, interesante. ¿Me cuentas más?'],
  ['Great! And what do you usually do on weekends?', '¡Genial! ¿Y qué haces normalmente los fines de semana?'],
  ['I see. How do you feel about that?', 'Ya veo. ¿Cómo te sientes con eso?'],
  ['Nice job! What would you like to talk about next?', '¡Buen trabajo! ¿De qué te gustaría hablar ahora?'],
];

const VOCAB = [
  { en: 'weekend', es: 'fin de semana', ejemplo: 'I relax on the weekend.' },
  { en: 'usually', es: 'normalmente', ejemplo: 'I usually wake up at 7.' },
  { en: 'tell me more', es: 'cuéntame más', ejemplo: 'Tell me more about your trip.' },
  { en: 'feel', es: 'sentir(se)', ejemplo: 'I feel happy today.' },
  { en: 'next', es: 'siguiente / después', ejemplo: 'What do we do next?' },
];

const SUGERENCIAS = [
  ['I went to the park.', 'I like to cook.', 'I am tired today.'],
  ['I work in an office.', 'I study at the university.', 'I live with my family.'],
  ['I play soccer on weekends.', 'I watch movies at home.', 'I visit my friends.'],
  ['I feel good, thank you.', 'I am a little nervous.', 'I am happy today.'],
  ['Can we talk about travel?', 'I want to practice food words.', 'Tell me about you.'],
];

const pulir = (t) => t.replace(/(^|[^a-z])i(?=$|[^a-z'])/g, '$1I').replace(/^./, (c) => c.toUpperCase());

function corregir(texto) {
  for (const r of REGLAS) {
    if (r.re.test(texto)) {
      return { dijiste: texto, mejor: pulir(r.mejor(texto)), por_que: r.por, categoria: r.cat, importancia: r.imp, tipo_explicacion: 'regla' };
    }
  }
  return null;
}

export async function apertura(sesion) {
  await esperar(500);
  const esc = escenario(sesion.escenario);
  const err = erroresTop(1)[0];
  const tema = temasRecientes(1)[0];
  let en = esc.id === 'libre' ? "I'm Eva! Today we just talk, nice and easy." : `I'm Eva! Today I am ${esc.rolEva} and you are ${esc.rolTu}.`;
  let es = esc.id === 'libre' ? '¡Soy Eva! Hoy solo platicamos, tranquilo.' : `¡Soy Eva! Hoy yo soy ${esc.eva} y tú eres ${esc.tu}.`;
  if (esc.id === 'libre' && tema) {
    en += ` Last time you told me about ${tema}. How is it going?`;
    es += ` La última vez me contaste sobre ${tema}. ¿Cómo va?`;
  } else if (err && /pasado/.test(err.categoria)) {
    en += ' Tell me: what did you do yesterday?';
    es += ' Cuéntame: ¿qué hiciste ayer?';
  } else if (err && /to be/.test(err.categoria)) {
    en += ' Tell me: how old are you?';
    es += ' Cuéntame: ¿cuántos años tienes?';
  } else {
    en += ' How are you today?';
    es += ' ¿Cómo estás hoy?';
  }
  return { transcripcion: '', respuesta_en: en, respuesta_es: es, emocion: 'feliz', correccion: null, vocabulario: [], sugerencias: SUGERENCIAS[0], nivel_turno: null };
}


export async function turno(sesion, entrada) {
  await esperar(700);
  const n = sesion.turnos.filter((t) => t.quien === 'yo').length; // turnos ya hechos
  const texto = entrada.audio ? FRASES_VOZ[n % FRASES_VOZ.length] : entrada.texto;
  const correccion = corregir(texto);
  const [en, es] = RESPUESTAS[n % RESPUESTAS.length];
  const previo = sesion.correcciones[sesion.correcciones.length - 1];
  const repitioBien = previo && texto.trim().toLowerCase().replace(/[.!?]$/, '') === previo.mejor.trim().toLowerCase().replace(/[.!?]$/, '');
  return {
    transcripcion: texto,
    respuesta_en: correccion ? `Almost! Can you say: "${correccion.mejor}"?` : repitioBien ? `Great job! ${en}` : en,
    respuesta_es: correccion ? `¡Casi! ¿Puedes decir: "${correccion.mejor}"?` : repitioBien ? `¡Muy bien! ${es}` : es,
    emocion: correccion ? 'animo' : repitioBien ? 'celebrando' : ['feliz', 'sorprendida', 'risa', 'duda'][n % 4],
    correccion,
    vocabulario: [VOCAB[n % VOCAB.length]],
    sugerencias: SUGERENCIAS[(n + 1) % SUGERENCIAS.length],
    nivel_turno: (db().perfil && db().perfil.nivel) || 'A1',
    ...fraseDemo(sesion, n + 1, texto),
  };
}

/** Demo de la frase del día: se enseña en el 2.º turno y se reconoce si el texto la contiene. */
function fraseDemo(sesion, turnoN, texto) {
  const sf = sesion.frases || { repaso: [], nuevas: [] };
  const obj = [...sf.repaso, ...sf.nuevas].find((x) => texto.toLowerCase().includes(x.en.toLowerCase().replace(/…|\.\.\./g, '').trim()));
  const nueva = turnoN >= 2 && !sf.nuevas.length ? { en: 'look forward to', es: 'tener muchas ganas de', explicacion: 'Para algo que esperas con ilusión; va con -ing.', ejemplo: 'I look forward to seeing you.', ensenanza_en: 'Here is a useful phrase: look forward to. It means you are excited about something. Can you make a sentence with it?', ensenanza_es: 'Una frase útil: look forward to. Significa que algo te ilusiona. ¿Puedes hacer una oración con ella?' } : null;
  return { frase_nueva: nueva, uso_frase: obj ? { en: obj.en, bien: true } : null };
}

export async function resumen(sesion) {
  await esperar(500);
  const yo = sesion.turnos.filter((t) => t.quien === 'yo').length;
  return {
    logros: [`Respondiste ${yo} veces en inglés sin rendirte.`, 'Usaste frases completas para hablar de ti.'],
    errores: sesion.correcciones.slice(0, 4).map((c) => ({ dijiste: c.dijiste, mejor: c.mejor, por_que: c.por_que })),
    palabras: sesion.vocabulario.slice(0, 6).map((v) => ({ en: v.en, es: v.es })),
    temas: ['your weekend plans'],
    nivel_sesion: (db().perfil && db().perfil.nivel) || 'A1',
    motivo: '(Modo demo) El nivel real lo calcula Eva con tu clave.',
    animo: '(Modo demo) Así se ve el resumen. Con tu clave, Eva lo escribe sobre tu conversación real.',
    pronunciacion: [{ palabra: 'yesterday', consejo: 'Marca la primera sílaba: YES-ter-day.' }],
    quickfix_bien: sesion.correcciones.map((_, i) => i % 2 === 0),
    temas_enganche: ['your weekend plans'],
    largo_ideal: 'corto',
    anecdotas_eva: ['Eva has an orange cat called Mango.'],
  };
}
