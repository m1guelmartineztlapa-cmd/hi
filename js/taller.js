// Fase 9A: el taller. Escribe la siguiente lección a tu medida: una sola situación, con su diálogo, sus preguntas, sus frases y sus huecos.
// Dos peticiones por lección. La primera escribe dos versiones del diálogo. La segunda las mira frase a frase, resuelve los ejercicios sin
// ver las respuestas y se queda la mejor; lo que no coincide se tira.
// Gemini no elige el temario ni la charla (mapa-curso.js), ni escribe la regla (lecciones-datos.js) ni los porqués (errores-tipicos.js).
// Se carga solo al preparar una: al abrir Inicio o al terminar una lección o una charla, y nunca durante una práctica.
import { db, guardar, modoDemo, norm, apodo } from './store.js';
import { hoyLocal } from './util.js';
import { sumarDias } from './racha.js';
import { leccion, NADA } from './lecciones-datos.js';
import { barajar, rellenar, estadoLecciones } from './lecciones.js';
import { ficha, foco, prioridad, erroresPorTema } from './alumno.js';
import { seVe } from './huellas.js';
import { cargarLista, deLista } from './lista-palabras.js';
import { MAPA, CHARLAS, CONVERSACIONES } from './mapa-curso.js';
import { TIPICOS, partirEjemplo, porqueDeError, fabricar } from './errores-tipicos.js';
import { taller, listas, queVuelven, encendida, programar } from './tuyas.js';
import { pedirTurno, preguntar, tambienVale, conocida, presenteSuelto, parecida, otroIdioma, loDeLaApp, plana, texto, cuantas, cuerpo, lista, objeto, STR, NUM, SI } from './generador.js';
import * as diag from './diag.js';

export const GUARDA = 2; // lecciones listas a la vez
export const CADUCA = 14; // días
const DESCANSA = 3; // días que espera una estructura cuya lección se tiró
/** Lo mínimo que debe quedar tras los filtros. Con menos, la lección se tira entera. */
export const MINIMO = { dialogo: 8, preguntas: 3, frases: 3, huecos: 5 };

// ---------- El encargo ----------
/** Quién habla en el diálogo: lo decide la app, así la voz coincide con la persona y nunca lleva tu nombre. */
const ELLAS = [['Maya', 'ava'], ['Nora', 'jenny'], ['Grace', 'aria'], ['Lucy', 'michelle'], ['Hannah', 'jenny'], ['Rosa', 'ava'], ['Julia', 'aria'], ['Emma', 'michelle']];
const ELLOS = [['Daniel', 'brian'], ['Omar', 'guy'], ['Sam', 'christopher'], ['Kevin', 'eric'], ['Victor', 'roger'], ['Ben', 'steffan'], ['Marcus', 'guy'], ['Tony', 'brian']];
/** Un detalle para que dos lecciones de la misma meta no se parezcan. Los que cambian lo que se conocen A y B solo van donde caben. */
const GIROS = ['they are in a hurry', 'one of them makes a small joke', 'one of them is new in the city', 'it is early in the morning', 'it is late and they are tired', 'one of them is worried and the other is calm', 'something has just gone wrong', 'they are waiting in line', 'one of them has very good news', 'they are outside, walking', 'one of them needs to leave soon'];
const HACE_TIEMPO = 'they are old friends and have not seen each other for a long time';
const caben = (situacion) => (/\b(?:two|old) friends?\b|\bto a friend\b|\ba friend\b/.test(situacion) ? [...GIROS, HACE_TIEMPO] : GIROS);
const INTERES = { viajes: 'viajar', comida: 'comer', trabajo: 'equipo', compras: 'comprar', salud: 'medico', amigos: 'gente' };

/** Las conversaciones que quieres dominar; sin elegir ninguna, tus intereses del cuestionario. */
export function conversaciones() {
  const t = taller();
  const suyas = t.conv.filter((c) => CONVERSACIONES[c]);
  if (suyas.length || t.mia) return { suyas, mia: t.mia || '' };
  return { suyas: ((db().perfil || {}).intereses || []).map((i) => INTERES[i]).filter(Boolean), mia: '' };
}

/** La meta de esta vez: una que no haya salido, mejor si encaja con lo que quieres dominar. Cuando salieron las tres, vuelta a empezar. */
function elegirMeta(tema, suyas, semilla) {
  const usadas = ((taller().agenda[tema] || {}).metas || []).slice(-(((taller().agenda[tema] || {}).metas || []).length % 3 || 3));
  const quedan = [0, 1, 2].filter((i) => usadas.length === 3 || !usadas.includes(i));
  const libres = quedan.filter((i) => i !== usadas.at(-1));
  const pega = (i) => MAPA[tema][i][2].split(' ').some((c) => suyas.includes(c));
  const orden = barajar(libres.length ? libres : quedan, semilla);
  return orden.find(pega) ?? orden[0];
}

/** Qué se pide: todo lo decide la app. De lo que has contado van uno o dos datos, nunca la lista. */
export function encargo(tema, hoy = hoyLocal()) {
  const d = db();
  const t = taller();
  const n = t.hechas.length + t.listas.length;
  const id = `t-${hoy.replaceAll('-', '')}-${tema}-${n}`;
  const { suyas, mia } = conversaciones();
  const meta = elegirMeta(tema, suyas, id);
  const [meta_es, situacion, pegan] = MAPA[tema][meta];
  const vienen = pegan.split(' ').filter((c) => suyas.includes(c));
  const conv = vienen.length ? CONVERSACIONES[barajar(vienen, id)[0]][1] : mia || (suyas.length ? CONVERSACIONES[barajar(suyas, id)[0]][1] : '');
  const libre = ([nombre]) => norm(nombre) !== norm(apodo());
  const [a, b] = [barajar(ELLAS.filter(libre), id)[0], barajar(ELLOS.filter(libre), id)[0]];
  const mismos = n % 3 === 2; // de vez en cuando, dos mujeres o dos hombres
  const otra = mismos ? barajar(ELLAS.filter((x) => libre(x) && x[1] !== a[1]), id)[0] : b;
  const personas = n % 2 ? [otra, a] : [a, otra];
  const datos = barajar(d.sobreTi || [], id).slice(0, 1 + (n % 2)).map((x) => x.dato);
  const err = erroresPorTema()[tema];
  const pendientes = (d.vocabulario || []).filter((v) => v && v.en && !v.dominado && !/\s/.test(v.en)).slice(-20).map((v) => v.en);
  const titulos = [...t.hechas, ...t.listas].map((l) => l.titulo).slice(-20);
  return { id, hoy, tema, meta, meta_es, situacion, conversacion: conv, giro: barajar(caben(situacion), id)[0], personas, datos, error: err ? { said: err.ejemplo.dijiste, better: err.ejemplo.mejor } : null, palabras: barajar(pendientes, id).slice(0, 3), titulos };
}

const LARGO = { A1: '3 to 9', A2: '4 to 11', B1: '5 to 14' };
const ejemploTipico = (t) => { const [frase, buena, mal] = partirEjemplo(t); return `${rellenar(frase, mal)} -> ${rellenar(frase, buena)}`; };

export function cuerpoEscribir(enc) {
  const l = leccion(enc.tema);
  const claves = Object.keys(TIPICOS[enc.tema]);
  const clave = { type: 'string', enum: claves };
  const quien = { type: 'string', enum: ['A', 'B'] };
  const version = objeto({ trama: STR, titulo: STR, escena_es: STR, dialogo: lista({ quien, en: STR }), preguntas: lista({ q: STR, buena: STR, mal1: STR, mal2: STR }) });
  const esquema = objeto({
    version_a: version,
    version_b: version,
    frases: lista({ en: STR, es: STR }),
    huecos: lista({ frase: STR, buena: STR, clave1: clave, mal1: STR, clave2: clave, mal2: STR }),
  });
  const sistema = [
    `You are an expert teacher of American English writing ONE short lesson for ONE Spanish-speaking adult (Latin America) at CEFR level ${l.nivel}. A wrong sentence does harm, so a simple and safe one is always better than a clever one.`,
    'You get one grammar "structure" (rule and sentences already checked by a teacher: never explain it), a "goal", a "situation", the kind of "conversation" the student wants to master, a small "twist", two "people" and the catalog of "mistakes" that Spanish speakers make. Everything in the lesson happens in that situation. If the conversation or the twist does not fit the situation, ignore it: never force it, and mention the twist in one turn at most.',
    'The people in the dialogue are A and B, with the names you get. They are NOT the student. "about_student" is only an idea to make the scene feel close to them: use at most one of those facts, changed a little, or none if it does not fit; never mention the student.',
    '',
    '"version_a" and "version_b": the same situation written TWICE, as two different conversations between the same two people: another reason to talk, another small problem, another end. Both must be as good as you can; a strict editor will keep only one. For each version:',
    '- "trama": write this first, in English, 3 or 4 short sentences: who A and B are to each other and how well they know each other, what each one wants, what happens and how it ends. Read it again and fix anything that does not make sense in real life. The student never sees it, and the whole version must agree with it.',
    `- "titulo": 2 to 6 words, a short sentence that somebody says in the dialogue. It must be different from "used_titles". "escena_es": one line in natural Latin American Spanish (max 18 words) that says who they are, where they are and what is going on, without telling how it ends.`,
    `- "dialogo": exactly 10 turns, A and B in turns, ${LARGO[l.nivel]} words each. It must sound like two real people today, not like a textbook: a reason to talk, a small problem or surprise, and an end that closes the conversation. Every turn answers or continues the one before and is useful at that moment; nobody asks for something that was already said, a "yes" or "no" agrees with everything around it (never "Every day?" "Yes, on Mondays."), and names, places, times and numbers never contradict each other. Use the structure ONLY where a native speaker would really use it, in 3 or 4 of the turns; in the others use other simple structures. Use contractions as people do when they speak (I'm, that's, don't, it's). Say a name once or twice at most, and always the name of the OTHER person: A never says A's own name to call B.`,
    '- When somebody says "there", "it", "that", "they" or "we", the turns before must make clear what it is. People only talk about things they can know, and only share a home, a job, plans or memories if "trama" says so.',
    '- "preguntas": 5 questions in simple English about that dialogue (what, who, why, where, how…), each one about a different turn. The answer must be SAID in one turn of the dialogue. Ask as if you had been there: never mention the dialogue, its turns or their numbers. "buena" is the only true answer; "mal1" and "mal2" are about the same thing but clearly false in this dialogue, not just "not mentioned", and never another way to say the right answer. The three have a similar length, 2 to 9 words, the three are correct English, and none of them is a question.',
    '"frases" and "huecos" are about the situation in general: they must make sense with any of the two versions.',
    `"frases": 6 sentences with the structure that the student could say about their own life in a scene like this one, ${LARGO[l.nivel]} words, each one complete and natural when said alone, all different from the dialogues. "es": how people in Latin America really say the same thing, with the same person and tense.`,
    '"huecos": 10 items to complete. "frase": natural American English, 4 to 14 words, with exactly one gap ___ in the place of the answer (never write the answer in it). The gap tests the structure, not vocabulary. People, verbs and topics of the scene, but do not copy the dialogues. Each sentence must make sense alone, as something a person would really say: read it with the answer and check that its two halves do not contradict each other ("It is late, but I promise I will not be late" is bad). "buena": the only correct option.',
    '  "mal1" and "mal2": two different wrong options. Each one is the mistake of the catalog named in "clave1" / "clave2", made with the words of THIS sentence, never the words of the example. Write only what goes in the gap, never the words that are already next to it. Each one must be UNGRAMMATICAL there: put it in the gap and read the whole sentence; if a native speaker could say it with any meaning or tense, change the option or the sentence. If two tenses are possible, the sentence must say when (yesterday, every day, right now, last year): "When ___ she arrive?" is bad, because did and does are both possible; "When ___ she arrive last night?" is good. The options cannot be different helper verbs, pronouns or time words that also make a correct sentence. Use as many different mistakes of the catalog as you can along the 10 items.',
    '',
    `WORDS: at least 95 % of the words must be very common ones that a student of level ${l.nivel} knows. No brands, no idioms that need an explanation, no politics, religion, violence, illness of a loved one or death.`,
    enc.palabras.length ? `The student is learning these words: ${enc.palabras.join(', ')}. Use one of them at most, and only where a native speaker would choose that word.` : '',
    enc.error ? 'The student made "recent_mistake" not long ago: make two of the gaps about that same mistake, with other words.' : '',
  ].filter((x, i, a) => x || a[i - 1]).join('\n');
  const [A, B] = enc.personas.map(([nombre]) => `${nombre} (${ELLAS.some(([x]) => x === nombre) ? 'a woman' : 'a man'})`);
  return cuerpo(sistema, {
    structure: { name: l.estructura, rule: l.explicacion_en, warning: l.ojo, correct_sentences: l.frases.map((f) => f.en), model_gaps: barajar(l.huecos, enc.id).slice(0, 3).map((h) => ({ frase: h.t, buena: h.opciones[0], mal1: h.opciones[1], mal2: h.opciones[2] })) },
    mistakes: Object.fromEntries(claves.map((k) => [k, ejemploTipico(TIPICOS[enc.tema][k])])),
    goal: enc.meta_es,
    situation: enc.situacion,
    conversation: enc.conversacion || undefined,
    twist: enc.giro,
    people: { A, B },
    about_student: enc.datos,
    recent_mistake: enc.error || undefined,
    used_titles: enc.titulos,
  }, esquema, 0.7, 'high'); // nadie espera: mejor que lo piense
}

// ---------- Filtro 1: reglas ----------
/** Una marca corta del diálogo, para no dar nunca dos veces el mismo. */
const huella = (dialogo) => { let h = 2166136261; for (const c of dialogo.map((d) => plana(d.en)).join('|')) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h.toString(36); };
const raras = (t, mias) => [...new Set(plana(t).split(' '))].filter((w) => w && !conocida(w, mias));
const ingles = (x) => texto(x).replace(/é/g, 'e').replace(/\s*—\s*/g, ', '); // «café» se escribe «cafe» en todo el curso
const deEspanol = (t) => /[¿¡ñáéíóú]/i.test(t);
/**
 * ¿La opción mala también vale? Las reglas de generador.js se hicieron para frases sueltas de A1 y A2: con «when I called» o con «if» el
 * tiempo ya está dicho, así que ahí no cuenta que las dos cambien solo el tiempo. Lo que dude, lo decide la segunda petición.
 */
const seVale = (t, buena, o) => tambienVale(/\b(?:when|while) \w+(?: \w+)? \w+(?:ed|ew|ent|ame|ang|oke|aw|eft|ot)\b/i.test(t) ? `${t} yesterday` : /\bif\b/i.test(t) && /^(?:will|'ll)\b/.test(buena) ? `${t} right now` : t, buena, o);
const TOPE_RARAS = { A1: 6, A2: 7, B1: 12 };

/**
 * Lo que un nativo no diría y ya se nos coló al medir. Devuelve el motivo o null. Se mira en todas las frases, también en las arregladas.
 */
const APARATO = '(?:internet|wi-?fi|phone|computer|laptop|printer|car|tv|machine|elevator|door|lights?|heater|shower|app|oven|key|button|screen|radio|it)';
const RAROS = [
  ['se dice «job», no «work»', /\b(?:my|your|his|her|our|their|an?|the) (?:old|new|last|first|next|current|other|previous|second|better|good|great) work\b(?! (?:schedule|phone|email|shift|day|week|clothes|boots|shoes|place|team|space|permit|contract|hours|trip|experience|friend|uniform|computer|project|table|desk))/i],
  ['para algo de ahora, «isn\'t working»', new RegExp(`\\b${APARATO}\\b(?: \\w+){0,2} (?:doesn't|don't|does not|do not) work (?:today|now|right now|at the moment|this morning|tonight)\\b`, 'i')],
  ['compara algo de ahora con «last year»', /\bthan (?:my|your|his|her|our|their|the) (?:old|last|first|previous) \w+ (?:last (?:year|month|week|summer)|yesterday)\b/i],
  ['se contradice', /\blate\b[^.?!]*\b(?:won't|will not|never|am not|'m not) (?:be )?late\b/i],
];
export const raro = (en) => (RAROS.find(([, re]) => re.test(en)) || [])[0] || null;

/** Qué le pasa a un diálogo entero, o null. Lo mira al escribirlo y otra vez con las frases ya arregladas. */
function problemaDialogo(dialogo, l, mias) {
  const nivel = leccion(l.tema).nivel;
  const yo = plana(apodo());
  const todo = dialogo.map((x) => x.en).join(' ');
  const rara = dialogo.map((x) => raro(x.en)).find(Boolean);
  return dialogo.length < MINIMO.dialogo ? 'diálogo corto'
    : dialogo.some((x) => cuantas(x.en) > 20 || deEspanol(x.en) || /[_*[\]{}]/.test(x.en) || !/[.?!…"']$/.test(x.en)) ? 'frase del diálogo mal escrita'
    : dialogo.filter((x) => x.v === 'A').length < 3 || dialogo.filter((x) => x.v === 'B').length < 3 ? 'solo habla una persona'
    : new Set(dialogo.map((x) => plana(x.en))).size < dialogo.length ? 'frases repetidas en el diálogo'
    : dialogo.filter((x) => seVe(l.tema, plana(x.en))).length < 2 ? 'no se ve la estructura en el diálogo'
    : yo && ` ${plana(todo)} `.includes(` ${yo} `) ? 'usa tu nombre'
    : rara ? `en el diálogo: ${rara}`
    : raras(todo, mias).length > TOPE_RARAS[nivel] ? `palabras difíciles: ${raras(todo, mias).join(', ')}`
    : [...taller().hechas, ...taller().listas].some((x) => x.huella === huella(dialogo)) ? 'diálogo repetido'
    : null;
}
/** Palabras que valen aunque no sean de tu nivel: las que guardaste, los nombres de la lección y las de tus datos. */
const sabidas = (l) => new Set([...(db().vocabulario || []).flatMap((v) => (v && v.en ? norm(v.en).split(' ') : [])), ...l.personas.map(([n]) => n.toLowerCase()), ...l.datos.flatMap((x) => plana(x).split(' '))]);
const filas = (xs) => (Array.isArray(xs) ? xs.filter((x) => x && typeof x === 'object') : []);

export function filtro1(r, enc) {
  const l = leccion(enc.tema);
  const t = taller();
  const fuera = [];
  const no = (tipo, motivo, x) => (fuera.push({ tipo, motivo, x }), null);
  const mias = sabidas(enc);
  const usadas = [];
  const repetida = (en) => { const p = plana(en); return t.malas.includes(p) || usadas.some((u) => u === p || parecida(u, p)); };
  /** Una de las dos versiones de la escena, con sus preguntas, o null si no se sostiene. */
  const version = (x) => {
    if (!x || typeof x !== 'object') return no('dialogo', 'no viene', x);
    const dialogo = filas(x.dialogo).map((d) => ({ v: d.quien === 'B' ? 'B' : 'A', en: ingles(d.en) })).filter((d) => d.en);
    const [titulo, escena] = [texto(x.titulo).replace(/^["']|["']$/g, ''), texto(x.escena_es)];
    const mal = problemaDialogo(dialogo, enc, mias)
      || ([...t.hechas, ...t.listas].slice(-20).some((y) => norm(y.titulo) === norm(titulo)) ? 'título repetido' : null)
      || (!titulo || !escena || cuantas(escena) > 26 || otroIdioma(escena) ? 'sin título o sin escena' : null);
    if (mal) return no('dialogo', mal, x);
    const vistas = [];
    const preguntas = filas(x.preguntas).map((y) => {
      const q = texto(y.q);
      const op = [y.buena, y.mal1, y.mal2].map((z) => texto(z));
      if (!/\?$/.test(q) || op.some((z) => !z || cuantas(z) > 14) || new Set(op.map(plana)).size < 3) return no('pregunta', 'mal escrita', y);
      if (/\b(?:turns?|dialogue|conversation|speaker|line \d)\b/i.test([q, ...op].join(' '))) return no('pregunta', 'habla del ejercicio, no de la escena', y);
      if (op.some((z) => /\?$/.test(z) || /^(?:do|does|did|are|is|am|was|were|can|have|has|will|what|where|when|how) (?:you|he|she|they|we|it|i)\b/i.test(z))) return no('pregunta', 'las opciones son preguntas', y);
      if (t.malas.includes(plana(q)) || vistas.some((u) => parecida(u, plana(q)))) return no('pregunta', 'repetida', y);
      vistas.push(plana(q));
      return { q, opciones: op, linea: -1 }; // la línea que lo prueba la dice quien la resuelve
    }).filter(Boolean);
    return preguntas.length < MINIMO.preguntas ? no('dialogo', 'sin preguntas que valgan', x) : { titulo, escena, dialogo, preguntas };
  };
  const versiones = r && typeof r === 'object' ? [version(r.version_a), version(r.version_b)].filter(Boolean) : [];
  if (!versiones.length) return { leccion: null, fuera };

  const comun = (tipo, en, x, max) => {
    if (/[_()[\]*/]/.test(en) || !/[.?!]$/.test(en) || !/^[A-Z"']/.test(en) || deEspanol(en)) return no(tipo, 'mal escrita', x);
    if (cuantas(en) < 2 || cuantas(en) > max) return no(tipo, 'corta o larga', x);
    if (!seVe(enc.tema, plana(en))) return no(tipo, 'no se ve la estructura', x);
    if (raro(en)) return no(tipo, raro(en), x);
    if (l.nivel !== 'B1' && presenteSuelto(en)) return no(tipo, 'presente simple para algo de hoy', x);
    if (loDeLaApp().frases.has(plana(en)) || repetida(en)) return no(tipo, 'repetida', x);
    if (raras(en, mias).length > (l.nivel === 'B1' ? 2 : 1)) return no(tipo, `palabras difíciles: ${raras(en, mias).join(', ')}`, x);
    usadas.push(plana(en));
    return true;
  };
  const frases = filas(r.frases).map((x) => {
    const [en, es] = [ingles(x.en), texto(x.es)];
    if (!es || cuantas(es) > 18 || otroIdioma(es)) return no('frase', 'español raro', x);
    return comun('frase', en, x, 15) && { en, es };
  }).filter(Boolean);
  const huecos = filas(r.huecos).map((x) => {
    const tx = ingles(x.frase).replace(/_{2,}/g, '___');
    const pon = (o) => (/^(?:\((?:nada|nothing|empty|no word)\)|∅|-)?$/i.test(texto(o)) ? NADA : texto(o));
    const buena = pon(x.buena);
    if (tx.split('___').length !== 2) return no('hueco', 'no trae un solo hueco', x);
    if (buena === NADA) return no('hueco', 'la buena está vacía', x);
    // «Yes, it ___» con «it's»: repite la palabra de al lado. Se queda solo lo que va en el hueco.
    const antes = (tx.split('___')[0].trim().split(/\s+/).pop() || '').toLowerCase();
    const llano = (o) => o.toLowerCase().replace(/'/g, '');
    const van = [llano(buena)];
    const malas = [];
    for (const [clave, mal] of [[x.clave1, x.mal1], [x.clave2, x.mal2]]) {
      let o = pon(mal);
      if (antes && o.toLowerCase().startsWith(`${antes}'`)) o = o.slice(antes.length);
      if (van.includes(llano(o)) || cuantas(o) > 5 || /[()_/]/.test(o === NADA ? '' : o) || seVale(tx, buena, o)) continue;
      const p = porqueDeError(enc.tema, tx, buena, o, clave);
      if (p) (van.push(llano(o)), malas.push({ o, ...p }));
    }
    // Si a Gemini se le cayó alguna, la app fabrica la que falta con otro de los errores de esa estructura.
    if (malas.length < 2 || malas[0].clave === malas[1].clave) {
      const otras = fabricar(enc.tema, tx, buena, { conoce: (w) => !!deLista(w), vale: (o) => seVale(tx, buena, o) }).filter((m) => !van.includes(llano(m.o)));
      const nuevas = (m) => !malas.some((y) => y.clave === m.clave);
      malas.push(...barajar(otras.filter(nuevas), enc.id + tx), ...otras.filter((m) => !nuevas(m)));
    }
    if (cuantas(buena) > 5 || malas.length < 2) return no('hueco', 'sin dos opciones malas que sean errores típicos', x);
    // Mejor dos errores distintos que el mismo dos veces.
    const dos = [malas[0], malas.slice(1).find((m) => m.clave !== malas[0].clave) || malas[1]];
    const op = [buena, ...dos.map((m) => m.o)];
    return comun('hueco', rellenar(tx, op[0]), x, 16) && { t: tx, opciones: op, claves: dos.map((p) => p.clave), porques: dos.map((p) => p.porque) };
  }).filter(Boolean);

  const sale = { id: enc.id, tema: enc.tema, meta: enc.meta, metaEs: enc.meta_es, personas: enc.personas, datos: enc.datos, versiones, frases, huecos, dia: enc.hoy, vence: sumarDias(enc.hoy, CADUCA) };
  const cuantas1 = { versiones: versiones.length, frases: frases.length, huecos: huecos.length };
  return { leccion: frases.length >= MINIMO.frases && huecos.length >= MINIMO.huecos ? sale : null, fuera, cuantas: cuantas1 };
}
/** «Vívela con Zuri»: la escena es la de esa meta, escrita por una persona. En B1 aún no hay: va la de la lección fija. */
export function charlaDe(tema, meta) {
  const c = (CHARLAS[tema] || [])[meta];
  if (!c) return null;
  const [escena, en, es, preguntas] = c;
  return { tema: escena, inicio_en: en, inicio_es: es, pide: `Act out this scene with the student: "${escena}" You play the OTHER person in it, never the student's part, and you opened it saying "${en}". Stay in the scene, react like that person and talk about one thing at a time. ${preguntas ? 'Here the STUDENT asks: answer each question or request in one short sentence as that person, and give them something else to ask about.' : 'Ask about their situation in words whose natural answer uses the structure.'}` };
}

// ---------- Filtro 2: otra petición la resuelve sin ver las respuestas ----------
const mezcla = (l, x, i) => barajar(x.opciones, `${l.id}${i}${x.q || x.t}`);
const AB = ['a', 'b'];

export function cuerpoRevisar(l) {
  const numeros = { type: 'array', items: NUM };
  const esquema = objeto({
    versiones: lista({
      v: { type: 'string', enum: AB },
      relacion: STR,
      problemas: STR,
      dialogo: lista({ n: NUM, se_refiere: STR, puede_saberlo: SI, encaja_con_su_trato: SI, viene_a_cuento: SI, natural: SI, arreglo: STR }),
      muestran: numeros,
      preguntas: lista({ n: NUM, respuesta: { type: 'string', enum: ['a', 'b', 'c', 'none', 'several'] }, linea: NUM, bien: SI }),
      mejores_preguntas: numeros,
      escena_bien: SI,
    }),
    mejor: { type: 'string', enum: AB },
    frases: lista({ n: NUM, en_bien: SI, es_natural: SI, equivale: SI }),
    huecos: lista({ n: NUM, a: SI, b: SI, c: SI, natural: SI }),
    mejores_frases: numeros,
    mejores_huecos: numeros,
  });
  const sistema = [
    'You are a strict editor and teacher of American English checking a lesson written by someone else for a beginner. Many of its items are wrong, and your job is to find out which. A wrong item that you accept does harm; a good item that you reject costs nothing. Answer every item with its "n".',
    '"versiones": one or two separate conversations. Judge each one ALONE, with its "v", as if the other did not exist. For each one:',
    '- "relacion": first, in a few words, who the two people are and how well they know each other, only from what they say.',
    '- "problemas": then, in short notes, everything a picky editor would change: turns that contradict another turn, objects, places or facts that come from nowhere, answers that do not answer, lines that no real person would say at that moment.',
    '- "dialogo": now turn by turn, in order:',
    '  "se_refiere": what each "there", "here", "it", "that", "this", "they", "them", "we", "one" of the turn refers to, for example "it = the key; there = the station". Look for it in the turns BEFORE. "There is/are", "it" for the weather or the time, and "that\'s great" about what was just said are fine: say so. If something has nothing clear to refer to, write "NOTHING". If the turn has none of these words, "".',
    '  "puede_saberlo": can this person really know, have or remember what they say, at that moment? False for a home, a plan, a job or a memory that they share only because the writer needed it.',
    '  "encaja_con_su_trato": does it fit how well these two people know each other and who they are (a seller and a customer, two strangers, two roommates…)?',
    '  "viene_a_cuento": does it answer or continue the turn before, in a way that makes sense to a listener? False for a joke or an offer that comes from nowhere, and for a comment that does not match the fact it comments on.',
    '  "natural": is it correct, and would an American say exactly these words here? False for textbook sentences and for a word that is close but not the one people use.',
    '  "arreglo": if any of the four is false or something refers to NOTHING, the same turn fixed, changing as little as possible, so that the whole conversation works. If everything is fine, "".',
    '- "muestran": the numbers of the 2 or 3 turns where the "structure" is easiest to see, the clearest first. Look at the examples: only turns that really have THAT structure, not another one that looks similar; if there are none, an empty list.',
    '- "preguntas": answer each one ONLY with what that conversation says: a, b, c, "none" (it does not say it or no option is right) or "several". "linea": the number of the turn that proves it. "bien": true only if the question is correct and natural, it is about something that really happens there, that option is a sensible answer to exactly that question ("Why was it slow?" - "With the refund." is false), and no other option means almost the same.',
    '- "mejores_preguntas": the numbers of ALL its questions, from the best to the worst. "escena_bien": the Spanish line "escena" is natural Latin American Spanish and everything it says is true for that conversation.',
    '"mejor": the version that you would show to a student: the one that sounds most like two real people and has fewer problems.',
    '"frases": "en_bien" = correct and natural American English when said alone; "es_natural" = a Latin American would really say the Spanish exactly like that; "equivale" = both say the same thing, with the same person and the same tense.',
    '"huecos": each item has a sentence with a gap ___ and three options (a, b, c). "(nada)" means that nothing goes in the gap. Put each option in the gap and judge it ON ITS OWN, as if the other two did not exist: true if the whole text is grammatically correct standard American English that a native speaker could say, with any meaning or tense; false if not. Be careful with time: if the sentence does not say when, "When did you finish?" and "When do you finish?" are both true, and so are "He works here" and "He worked here". There can be one, two, three or no correct options. "natural": read the whole text with the correct option: true only if it makes complete sense, its parts do not contradict each other, and Americans really say it that way in daily life; false if anything is odd, forced, or a better verb or preposition is usual.',
    '"mejores_frases" and "mejores_huecos": the numbers of ALL the items of each list, ordered from the best (the most natural, clear and useful alone) to the worst. Never leave the order as it came without comparing them.',
  ].join('\n');
  const quien = Object.fromEntries(l.personas.map(([n], i) => ['AB'[i], n]));
  const fija = leccion(l.tema);
  return cuerpo(sistema, {
    structure: { name: fija.estructura, examples: fija.frases.map((f) => f.en) },
    versiones: l.versiones.map((x, k) => ({
      v: AB[k],
      escena: x.escena,
      dialogo: x.dialogo.map((d, i) => ({ n: i + 1, who: quien[d.v], says: d.en })),
      preguntas: x.preguntas.map((q, i) => { const [a, b, c] = mezcla(l, q, i); return { n: i + 1, q: q.q, a, b, c }; }),
    })),
    frases: l.frases.map((f, i) => ({ n: i + 1, ...f })),
    huecos: l.huecos.map((h, i) => { const [a, b, c] = mezcla(l, h, i); return { n: i + 1, frase: h.t, a, b, c }; }),
  }, esquema, 0, 'high');
}

const ARREGLOS = 2; // frases del diálogo que se pueden arreglar; con más, no era buen diálogo
const deN = (xs, i) => filas(xs).find((y) => y.n === i + 1);
/** Sobran piezas a propósito: quien revisa las ordena de mejor a peor y se queda lo mejor. */
const porOrden = (orden, todas, quedan) => {
  const o = (Array.isArray(orden) ? orden : []).map((n) => todas[n - 1]);
  const lugar = (x) => (o.includes(x) ? o.indexOf(x) : 99);
  return [...quedan].sort((a, b) => lugar(a) - lugar(b));
};
/** ¿Esa frase del diálogo está bien? Lo tiene que estar en todo. */
const NADA_CLARO = /\bnothing\b|\bunclear\b|\bunknown\b|\bnot clear\b/i;
export const fraseBien = (x) => !!x && x.puede_saberlo === true && x.encaja_con_su_trato === true && x.viene_a_cuento === true && x.natural === true && !NADA_CLARO.test(x.se_refiere || '');

/** Una versión del diálogo ya revisada: { dialogo, vistas, preguntas, tocadas } o { motivo }. */
export function revisada(l, x, r, no = () => false) {
  if (!r) return { motivo: 'sin respuesta' };
  // El diálogo es una cadena: lo flojo se arregla (dos frases como mucho) o se corta por el final. Si no, no sirve.
  const mias = sabidas(l);
  let dialogo = x.dialogo.map((d) => ({ ...d }));
  let tocadas = 0;
  for (let i = 0; i < dialogo.length; i++) {
    const y = deN(r.dialogo, i);
    if (fraseBien(y)) continue;
    const a = ingles(y && y.arreglo);
    // Lo arreglado nadie lo vuelve a mirar: pasa al menos por las mismas reglas que lo escrito.
    if (a && plana(a) !== plana(dialogo[i].en) && ++tocadas <= ARREGLOS && cuantas(a) <= 20 && !deEspanol(a) && /[.?!…"']$/.test(a) && !raro(a) && raras(a, mias).length <= 1) {
      no('arreglada', a, dialogo[i].en);
      dialogo[i].en = a;
    } else {
      no('dialogo', 'no se sostiene', dialogo[i].en);
      tocadas += dialogo.length - i;
      dialogo = dialogo.slice(0, i);
    }
  }
  const mal = problemaDialogo(dialogo, l, mias);
  if (mal) return { motivo: mal };
  if (!r.escena_bien) return { motivo: 'la escena no cuadra' };
  const vistas = [...new Set((Array.isArray(r.muestran) ? r.muestran : []).map((n) => n - 1))].filter((i) => dialogo[i] && seVe(l.tema, plana(dialogo[i].en)));
  if (vistas.length < 2) return { motivo: 'no se ve la estructura en el diálogo' };
  const buenas = x.preguntas.filter((q, i) => {
    const y = deN(r.preguntas, i);
    if (!y || mezcla(l, q, i)['abc'.indexOf(y.respuesta)] !== q.opciones[0]) return no('pregunta', 'la contesta distinto', q);
    if (!y.bien) return no('pregunta', 'mal hecha', q);
    q.linea = y.linea - 1;
    return !!dialogo[q.linea] || no('pregunta', 'no hay frase que la pruebe', q);
  });
  if (buenas.length < MINIMO.preguntas) return { motivo: `quedan ${buenas.length} preguntas` };
  return { dialogo, vistas: vistas.slice(0, 2), tocadas, preguntas: porOrden(r.mejores_preguntas, x.preguntas, buenas).slice(0, MINIMO.preguntas).sort((a, b) => a.linea - b.linea) };
}

export function filtro2(l, r) {
  const fuera = [];
  const no = (tipo, motivo, x) => (fuera.push({ tipo, motivo, x }), false);
  const tira = (motivo) => ({ leccion: null, fuera: [...fuera, { tipo: 'todo', motivo }] });
  if (!r || typeof r !== 'object') return tira('sin respuesta');
  const vs = l.versiones.map((x, k) => {
    const y = revisada(l, x, filas(r.versiones).find((z) => z.v === AB[k]), (...z) => no(`${AB[k]} ${z[0]}`, z[1], z[2]));
    if (y.motivo) no(`${AB[k]} versión`, y.motivo);
    return { ...x, ...y, k };
  }).filter((x) => !x.motivo);
  if (!vs.length) return tira('ninguna de las dos versiones se sostiene');
  // Gana la que menos hubo que tocar; si empatan, la que prefiere quien revisa.
  const [mejor] = vs.sort((a, b) => a.tocadas - b.tocadas || (AB[b.k] === r.mejor) - (AB[a.k] === r.mejor));
  const frases = l.frases.filter((f, i) => { const x = deN(r.frases, i); return (x && x.en_bien && x.es_natural && x.equivale) || no('frase', 'no suena natural o no dice lo mismo', f); });
  const huecos = l.huecos.filter((h, i) => {
    const x = deN(r.huecos, i);
    if (!x) return no('hueco', 'sin respuesta', h);
    const valen = mezcla(l, h, i).filter((_, k) => x['abc'[k]]);
    if (valen.length !== 1 || valen[0] !== h.opciones[0]) return no('hueco', `valen: ${valen.join(' + ') || 'ninguna'}`, h);
    return !!x.natural || no('hueco', 'no suena natural', h);
  });
  if (frases.length < MINIMO.frases || huecos.length < MINIMO.huecos) return tira(`quedan ${frases.length} frases y ${huecos.length} huecos`);
  const { versiones, datos, ...base } = l;
  const { titulo, escena, dialogo, vistas, preguntas } = mejor;
  return { leccion: { ...base, titulo, escena, dialogo, vistas, preguntas, frases: porOrden(r.mejores_frases, l.frases, frases).slice(0, MINIMO.frases), huecos: variados(porOrden(r.mejores_huecos, l.huecos, huecos).slice(0, MINIMO.huecos + 1)).slice(0, MINIMO.huecos), charla: charlaDe(l.tema, l.meta), huella: huella(dialogo) }, fuera, version: AB[mejor.k] };
}
/** Primero los huecos que prueban errores distintos: cinco veces lo mismo no enseña cinco veces más. */
function variados(hs) {
  const van = new Set();
  const [nuevos, otros] = [[], []];
  for (const h of hs) (h.claves.some((c) => !van.has(c)) ? nuevos : otros).push(h), h.claves.forEach((c) => van.add(c));
  return [...nuevos, ...otros];
}

// ---------- Qué lección preparar ----------
/** El foco de mañana, con las mismas reglas de siempre y sin moverlo de sitio. */
function focoDe(dia) {
  const f = ficha();
  const antes = { foco: f.foco && { ...f.foco }, cola: [...f.cola] };
  const id = foco(dia).id;
  Object.assign(f, antes);
  return id;
}
/** Las estructuras que van a hacer falta, en orden y sin las que ya tienen una lección lista. */
export function proximas(hoy = hoyLocal()) {
  const manana = sumarDias(hoy, 1);
  const hechas = (db().lecciones || {}).hechas || {};
  const f = foco(hoy).id;
  const vuelven = queVuelven(manana);
  const fila = [...vuelven.filter((x) => x.mal).map((x) => x.id), !hechas[f] && f, ...vuelven.map((x) => x.id), focoDe(manana), ...prioridad(manana).map((x) => x.id)];
  const ya = new Set(listas(hoy).map((l) => l.tema));
  const van = [...new Set(fila)].filter((id) => id && MAPA[id] && encendida(id) && !ya.has(id));
  // Una que se tiró hace poco cede el turno unos días: si no, gastaría cada día las peticiones de todas.
  const seTiro = (id) => (taller().tiradas || {})[id] > sumarDias(hoy, -DESCANSA);
  return [...van.filter((id) => !seTiro(id)), ...van.filter(seTiro)];
}

const EN_PRACTICA = /^#\/(?:charla|leccion|reto|repaso|examen|ubicacion|silencio|escucha)/;
const SE_ESPERA = new Set(['saturado', 'limite', 'red', 'tiempo', 'cancelado', 'clave']);
let enMarcha = false;

/** Deja listas hasta dos lecciones. Si te vas a practicar a la mitad, sigue la próxima vez. Devuelve cuántas salieron. */
export async function preparar({ hoy = hoyLocal(), preguntarA = preguntar, aqui = null } = {}) {
  const t = taller();
  const practicando = () => EN_PRACTICA.test((globalThis.location && location.hash) || '') && location.hash !== aqui; // aqui: la pantalla final de una lección ya no es practicar
  if (enMarcha || modoDemo() || navigator.onLine === false || practicando() || !db().perfil) return 0;
  enMarcha = true;
  let salieron = 0;
  let tema = null;
  const seTira = (tema) => (t.tiradas = { ...t.tiradas, [tema]: hoy });
  try {
    t.listas = listas(hoy);
    if (t.crudo && (!encendida(t.crudo.tema) || t.crudo.vence < hoy)) t.crudo = null;
    await cargarLista();
    while (listas(hoy).length < GUARDA && !practicando()) {
      if (!t.crudo) {
        tema = proximas(hoy)[0];
        if (!tema || !pedirTurno('taller', hoy)) break;
        const enc = encargo(tema, hoy);
        const { leccion: l, fuera } = filtro1(await preguntarA(cuerpoEscribir(enc), practicando), enc);
        diag.registrar(`lección para ti (${tema}): ${l ? 'pasa las reglas' : 'se tira'}; fuera ${fuera.length}${l ? '' : ` · ${fuera.map((x) => x.motivo).slice(0, 4).join(' · ')}`}`);
        if (!l) {
          seTira(tema);
          continue;
        }
        t.crudo = l;
        guardar();
      }
      if (practicando() || !pedirTurno('taller', hoy)) break;
      tema = t.crudo.tema;
      const { leccion: l, fuera } = filtro2(t.crudo, await preguntarA(cuerpoRevisar(t.crudo), practicando));
      diag.registrar(`lección para ti (${t.crudo.tema}): ${l ? `lista, «${l.titulo}»` : 'se tira al revisarla'}; fuera ${fuera.length}`);
      if (!l) seTira(tema);
      t.crudo = null;
      if (l) {
        const a = (t.agenda[l.tema] = { paso: 0, mal: 0, metas: [], ...t.agenda[l.tema] });
        a.metas = [...a.metas, l.meta].slice(-6);
        t.listas.push(l);
        salieron++;
      }
      guardar();
    }
    // El audio queda en el teléfono: la lección suena al tocar y también sin internet.
    if (listas(hoy).length) import('./escucha.js').then((m) => listas(hoy).forEach((l) => m.preparar(audioDe(l)))).catch(() => {});
  } catch (e) {
    diag.registrar('lección para ti: hoy no salió', { error: e });
    // Si fue la red o Google, lo escrito espera. Si la respuesta no se puede leer, se tira: si no, taparía a las demás.
    if (tema && !SE_ESPERA.has(e && e.tipo)) (seTira(tema), (t.crudo = null), guardar());
  } finally {
    enMarcha = false;
  }
  return salieron;
}

/** El diálogo como lo quiere el reproductor de «Escucha». */
export const audioDe = (l) => ({ id: l.id, titulo: l.titulo, frases: l.dialogo.map((d) => ({ t: d.en, voz: l.personas[d.v === 'A' ? 0 : 1][1] })) });

// ---------- Al terminarla ----------
/** Su estructura queda hecha, la lección sale de la lista y se apunta cuándo vuelve: { fecha, manana } o null si ya no vuelve. */
export function terminarTuya(l, pct, datos, hoy = hoyLocal()) {
  const t = taller();
  const st = estadoLecciones();
  if (!st.hechas[l.tema]) st.hechas[l.tema] = { fecha: hoy, ...datos, tuya: true };
  st.enCurso = null;
  t.listas = t.listas.filter((x) => x.id !== l.id);
  t.hechas = [...t.hechas, { id: l.id, tema: l.tema, titulo: l.titulo, fecha: hoy, pct: Math.round(pct * 100), huella: l.huella }].slice(-800);
  programar(l.tema, pct, hoy);
  const fecha = (t.agenda[l.tema] || {}).vuelve;
  return fecha ? { fecha, manana: fecha === sumarDias(hoy, 1) } : null;
}

// ---------- «Esta está mal» ----------
/** Quita una pieza ('preguntas', 'frases' o 'huecos'), no la repite y borra el error si lo había apuntado. */
export function retirar(l, tipo, i) {
  const [x] = l[tipo].splice(i, 1);
  if (!x) return;
  const en = x.q || x.en || rellenar(x.t, x.opciones[0]);
  const t = taller();
  t.malas = [...t.malas, plana(en)].slice(-100);
  const d = db();
  d.errores = (d.errores || []).filter((e) => !(e.mejor === en && e.categoria === `lección «${leccion(l.tema).titulo}»`));
  guardar();
}
