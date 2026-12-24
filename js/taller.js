// Fase 9A: el taller. Escribe la siguiente lección a tu medida: una sola situación, con su diálogo, sus preguntas, sus frases, sus huecos
// y su charla. Dos peticiones por lección: una escribe y otra la resuelve sin ver las respuestas; lo que no coincide se tira.
// Gemini no elige el temario (mapa-curso.js), ni escribe la regla (lecciones-datos.js) ni los porqués (errores-tipicos.js).
// Se carga solo al preparar una: al abrir Inicio o al terminar una lección o una charla, y nunca durante una práctica.
import { db, guardar, modoDemo, norm, apodo } from './store.js';
import { hoyLocal } from './util.js';
import { sumarDias } from './racha.js';
import { leccion, NADA } from './lecciones-datos.js';
import { barajar, rellenar, estadoLecciones } from './lecciones.js';
import { ficha, foco, prioridad, erroresPorTema } from './alumno.js';
import { seVe } from './huellas.js';
import { cargarLista, deLista } from './lista-palabras.js';
import { MAPA, CONVERSACIONES } from './mapa-curso.js';
import { TIPICOS, partirEjemplo, porqueDeError, fabricar } from './errores-tipicos.js';
import { taller, listas, queVuelven, encendida, programar } from './tuyas.js';
import { pedirTurno, preguntar, tambienVale, conocida, presenteSuelto, parecida, otroIdioma, loDeLaApp, plana, texto, cuantas, cuerpo, lista, objeto, STR, NUM, SI } from './generador.js';
import * as diag from './diag.js';

export const GUARDA = 2; // lecciones listas a la vez
export const CADUCA = 14; // días
/** Lo mínimo que debe quedar tras los filtros. Con menos, la lección se tira entera. */
export const MINIMO = { dialogo: 8, preguntas: 3, frases: 3, huecos: 5 };

// ---------- El encargo ----------
/** Quién habla en el diálogo: lo decide la app, así la voz coincide con la persona y nunca lleva tu nombre. */
const ELLAS = [['Maya', 'ava'], ['Nora', 'jenny'], ['Grace', 'aria'], ['Lucy', 'michelle'], ['Hannah', 'jenny'], ['Rosa', 'ava'], ['Julia', 'aria'], ['Emma', 'michelle']];
const ELLOS = [['Daniel', 'brian'], ['Omar', 'guy'], ['Sam', 'christopher'], ['Kevin', 'eric'], ['Victor', 'roger'], ['Ben', 'steffan'], ['Marcus', 'guy'], ['Tony', 'brian']];
const GIROS = ['they are in a hurry', 'they have just met', 'one of them makes a small joke', 'it is raining outside', 'there is a small misunderstanding first', 'one of them is new in the city', 'it is early in the morning', 'it is late and they are tired', 'one of them is worried and the other is calm', 'something has just gone wrong', 'they are waiting in line', 'they have not seen each other for a long time', 'one of them has very good news', 'they are outside, walking', 'one of them needs to leave soon', 'it is a busy, noisy place'];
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
  const caben = pegan.split(' ').filter((c) => suyas.includes(c));
  const conv = caben.length ? CONVERSACIONES[barajar(caben, id)[0]][1] : mia || (suyas.length ? CONVERSACIONES[barajar(suyas, id)[0]][1] : '');
  const libre = ([nombre]) => norm(nombre) !== norm(apodo());
  const [a, b] = [barajar(ELLAS.filter(libre), id)[0], barajar(ELLOS.filter(libre), id)[0]];
  const mismos = n % 3 === 2; // de vez en cuando, dos mujeres o dos hombres
  const otra = mismos ? barajar(ELLAS.filter((x) => libre(x) && x[1] !== a[1]), id)[0] : b;
  const personas = n % 2 ? [otra, a] : [a, otra];
  const datos = barajar(d.sobreTi || [], id).slice(0, 1 + (n % 2)).map((x) => x.dato);
  const err = erroresPorTema()[tema];
  const pendientes = (d.vocabulario || []).filter((v) => v && v.en && !v.dominado && !/\s/.test(v.en)).slice(-20).map((v) => v.en);
  const titulos = [...t.hechas, ...t.listas].map((l) => l.titulo).slice(-20);
  return { id, hoy, tema, meta, meta_es, situacion, conversacion: conv, giro: barajar(GIROS, id)[0], personas, datos, error: err ? { said: err.ejemplo.dijiste, better: err.ejemplo.mejor } : null, palabras: barajar(pendientes, id).slice(0, 3), titulos };
}

const LARGO = { A1: '3 to 9', A2: '4 to 11', B1: '5 to 14' };
const ejemploTipico = (t) => { const [frase, buena, mal] = partirEjemplo(t); return `${rellenar(frase, mal)} -> ${rellenar(frase, buena)}`; };

export function cuerpoEscribir(enc) {
  const l = leccion(enc.tema);
  const claves = Object.keys(TIPICOS[enc.tema]);
  const clave = { type: 'string', enum: claves };
  const quien = { type: 'string', enum: ['A', 'B'] };
  const esquema = objeto({
    titulo: STR,
    escena_es: STR,
    dialogo: lista({ quien, en: STR }),
    preguntas: lista({ q: STR, buena: STR, mal1: STR, mal2: STR }),
    frases: lista({ en: STR, es: STR }),
    huecos: lista({ frase: STR, buena: STR, clave1: clave, mal1: STR, clave2: clave, mal2: STR }),
    charla: objeto({ escena_es: STR, pide: STR, inicio_en: STR, inicio_es: STR }),
  });
  const sistema = [
    `You are an expert teacher of American English writing ONE short lesson for ONE Spanish-speaking adult (Latin America) at CEFR level ${l.nivel}. A wrong sentence does harm, so a simple and safe one is always better than a clever one.`,
    'You get one grammar "structure" (rule and sentences already checked by a teacher: never explain it), a "goal", a "situation", the kind of "conversation" the student wants to master, a small "twist", two "people" and the catalog of "mistakes" that Spanish speakers make. Everything in the lesson happens in ONE concrete scene that comes from the situation. If the conversation or the twist does not fit the situation, ignore it: never force it.',
    'The people in the dialogue are A and B, with the names you get. They are NOT the student. "about_student" is only an idea to make the scene feel close to them: use at most one of those facts, changed a little, or none if it does not fit; never mention the student.',
    '',
    `"titulo": 2 to 6 words, a short sentence that somebody says in the dialogue. It must be different from "used_titles". "escena_es": one line in natural Latin American Spanish (max 18 words) that says who they are, where they are and what is going on, without telling how it ends.`,
    `"dialogo": exactly 10 turns, A and B in turns, ${LARGO[l.nivel]} words each. It must sound like two real people today, not like a textbook: a reason to talk, a small problem or surprise, and an end that closes the conversation. Every turn answers or continues the one before; nobody asks for something that was already said, and names, places, times and numbers never contradict each other. Use the structure ONLY where a native speaker would really use it, in 3 or 4 of the turns; in the others use other simple structures. Use contractions as people do when they speak (I'm, that's, don't, it's). Say a name once or twice at most, and always the name of the OTHER person: A never says A's own name to call B.`,
    '"preguntas": 4 questions in simple English about the dialogue (what, who, why, where, how…), each one about a different turn. The answer must be SAID in one turn of the dialogue. "buena" is the only true answer; "mal1" and "mal2" are about the same thing but clearly false in this dialogue, not just "not mentioned". The three have a similar length, 2 to 9 words.',
    `"frases": 6 sentences with the structure that the student could say about their own life in a scene like this one, ${LARGO[l.nivel]} words, each one complete and natural when said alone, all different from the dialogue. "es": how people in Latin America really say the same thing, with the same person and tense.`,
    '"huecos": 10 items to complete. "frase": natural American English, 4 to 14 words, with exactly one gap ___ in the place of the answer (never write the answer in it). The gap tests the structure, not vocabulary. People, verbs and topics of the scene, but do not copy the dialogue. "buena": the only correct option.',
    '  "mal1" and "mal2": two different wrong options. Each one is the mistake of the catalog named in "clave1" / "clave2", made with the words of THIS sentence, never the words of the example. Write only what goes in the gap, never the words that are already next to it. Each one must be UNGRAMMATICAL there: put it in the gap and read the whole sentence; if a native speaker could say it with any meaning or tense, change the option or the sentence. If two tenses are possible, the sentence must say when (yesterday, every day, right now, last year): "When ___ she arrive?" is bad, because did and does are both possible; "When ___ she arrive last night?" is good. The options cannot be different helper verbs, pronouns or time words that also make a correct sentence. Use as many different mistakes of the catalog as you can along the 10 items.',
    '"charla": a 3-turn speaking practice where the student LIVES the same kind of scene and the tutor plays the other person. "escena_es": in Spanish, with «tú», one line (max 16 words) that tells the student where they are and what they need. "pide": written in ENGLISH, orders for the tutor: "You are <who the tutor plays>. First ask…, then ask…, at the end ask…", so that the student needs the structure in every answer. "inicio_en": the first thing the tutor says in that scene, one or two short sentences ending in ONE open question whose natural answer needs the structure; it must make sense without knowing anything about the student. "inicio_es": its natural translation.',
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
  }, esquema, 0.9, 'medium');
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

export function filtro1(r, enc) {
  const l = leccion(enc.tema);
  const t = taller();
  const fuera = [];
  const no = (tipo, motivo, x) => (fuera.push({ tipo, motivo, x }), null);
  const mias = new Set([...(db().vocabulario || []).flatMap((v) => (v && v.en ? norm(v.en).split(' ') : [])), ...enc.personas.map(([n]) => n.toLowerCase()), ...enc.datos.flatMap((x) => plana(x).split(' '))]);
  const yo = norm(apodo());
  const usadas = [];
  const repetida = (en) => { const p = plana(en); return t.malas.includes(p) || usadas.some((u) => u === p || parecida(u, p)); };
  // El diálogo: si no llega entero, no hay lección.
  const dialogo = (Array.isArray(r && r.dialogo) ? r.dialogo : []).map((x) => ({ v: x && x.quien === 'B' ? 'B' : 'A', en: ingles(x && x.en) })).filter((x) => x.en);
  const todo = dialogo.map((x) => x.en).join(' ');
  const mal =
    dialogo.length < MINIMO.dialogo ? 'diálogo corto'
    : dialogo.some((x) => cuantas(x.en) > 20 || deEspanol(x.en) || /[_*[\]{}]/.test(x.en) || !/[.?!…"']$/.test(x.en)) ? 'frase del diálogo mal escrita'
    : dialogo.filter((x) => x.v === 'A').length < 3 || dialogo.filter((x) => x.v === 'B').length < 3 ? 'solo habla una persona'
    : new Set(dialogo.map((x) => plana(x.en))).size < dialogo.length ? 'frases repetidas en el diálogo'
    : dialogo.filter((x) => seVe(enc.tema, plana(x.en))).length < 2 ? 'no se ve la estructura en el diálogo'
    : yo && ` ${plana(todo)} `.includes(` ${plana(yo)} `) ? 'usa tu nombre'
    : raras(todo, mias).length > TOPE_RARAS[l.nivel] ? `palabras difíciles: ${raras(todo, mias).join(', ')}`
    : [...t.hechas, ...t.listas].some((x) => x.huella === huella(dialogo)) ? 'diálogo repetido'
    : [...t.hechas, ...t.listas].slice(-20).some((x) => norm(x.titulo) === norm(r.titulo)) ? 'título repetido'
    : !texto(r.titulo) || !texto(r.escena_es) || cuantas(texto(r.escena_es)) > 26 || otroIdioma(texto(r.escena_es)) ? 'sin título o sin escena'
    : null;
  if (mal) return { leccion: null, fuera: [{ tipo: 'dialogo', motivo: mal }] };

  const preguntas = (r.preguntas || []).map((x) => {
    const q = texto(x.q);
    const op = [x.buena, x.mal1, x.mal2].map((y) => texto(y));
    if (!/\?$/.test(q) || op.some((y) => !y || cuantas(y) > 14) || new Set(op.map(plana)).size < 3) return no('pregunta', 'mal escrita', x);
    if (repetida(q)) return no('pregunta', 'repetida', x);
    return { q, opciones: op, linea: -1 }; // la línea que lo prueba la dice quien la resuelve
  }).filter(Boolean);

  const comun = (tipo, en, x, max) => {
    if (/[_()[\]*/]/.test(en) || !/[.?!]$/.test(en) || !/^[A-Z"']/.test(en) || deEspanol(en)) return no(tipo, 'mal escrita', x);
    if (cuantas(en) < 2 || cuantas(en) > max) return no(tipo, 'corta o larga', x);
    if (!seVe(enc.tema, plana(en))) return no(tipo, 'no se ve la estructura', x);
    if (l.nivel !== 'B1' && presenteSuelto(en)) return no(tipo, 'presente simple para algo de hoy', x);
    if (loDeLaApp().frases.has(plana(en)) || repetida(en)) return no(tipo, 'repetida', x);
    if (raras(en, mias).length > (l.nivel === 'B1' ? 2 : 1)) return no(tipo, `palabras difíciles: ${raras(en, mias).join(', ')}`, x);
    usadas.push(plana(en));
    return true;
  };
  const frases = (r.frases || []).map((x) => {
    const [en, es] = [ingles(x.en), texto(x.es)];
    if (!es || cuantas(es) > 18 || otroIdioma(es)) return no('frase', 'español raro', x);
    return comun('frase', en, x, 15) && { en, es };
  }).filter(Boolean);
  const huecos = (r.huecos || []).map((x) => {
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
      const otras = fabricar(enc.tema, tx, buena, { conoce: (w) => !!deLista(w), vale: (o) => seVale(tx, buena, o) }).filter((m) => !van.includes(llano(m.o)) && !malas.some((y) => y.clave === m.clave));
      malas.push(...barajar(otras, enc.id + tx));
    }
    if (cuantas(buena) > 5 || malas.length < 2) return no('hueco', 'sin dos opciones malas que sean errores típicos', x);
    // Mejor dos errores distintos que el mismo dos veces.
    const dos = [malas[0], malas.slice(1).find((m) => m.clave !== malas[0].clave) || malas[1]];
    const op = [buena, ...dos.map((m) => m.o)];
    return comun('hueco', rellenar(tx, op[0]), x, 16) && { t: tx, opciones: op, claves: dos.map((p) => p.clave), porques: dos.map((p) => p.porque) };
  }).filter(Boolean);

  const c = r.charla || {};
  const ch = { tema: texto(c.escena_es), pide: texto(c.pide), inicio_en: texto(c.inicio_en), inicio_es: texto(c.inicio_es) };
  const charla = ch.tema && cuantas(ch.tema) <= 24 && ch.pide && /\?$/.test(ch.inicio_en) && cuantas(ch.inicio_en) <= 28 && ch.inicio_es && !otroIdioma(ch.tema + ch.inicio_es) ? ch : null;
  const sale = { id: enc.id, tema: enc.tema, meta: enc.meta, metaEs: enc.meta_es, titulo: texto(r.titulo).replace(/^["']|["']$/g, ''), escena: texto(r.escena_es), personas: enc.personas, dialogo, preguntas, frases, huecos, charla, dia: enc.hoy, vence: sumarDias(enc.hoy, CADUCA) };
  return { leccion: alcanza(sale) ? sale : null, fuera, cuantas: cuenta(sale) };
}
const cuenta = (l) => Object.fromEntries(Object.keys(MINIMO).map((k) => [k, l[k].length]));
const alcanza = (l) => Object.keys(MINIMO).every((k) => l[k].length >= MINIMO[k]);

// ---------- Filtro 2: otra petición la resuelve sin ver las respuestas ----------
const mezcla = (l, x, i) => barajar(x.opciones, `${l.id}${i}${x.q || x.t}`);

export function cuerpoRevisar(l) {
  const esquema = objeto({
    dialogo: lista({ n: NUM, bien: SI, arreglo: STR }),
    preguntas: lista({ n: NUM, respuesta: { type: 'string', enum: ['a', 'b', 'c', 'none', 'several'] }, linea: NUM }),
    frases: lista({ n: NUM, en_bien: SI, es_natural: SI, equivale: SI }),
    huecos: lista({ n: NUM, a: SI, b: SI, c: SI, natural: SI }),
    muestran: { type: 'array', items: NUM },
    escena_bien: SI,
    charla_bien: SI,
  });
  const sistema = [
    'You are a strict teacher of American English checking a lesson written by someone else. Many of its items are wrong, and your job is to find out which. Answer every item with its "n".',
    '"dialogo": read it from beginning to end. For each turn, "bien" is true only if it is grammatically correct, a real American would say it exactly like that in this scene, it follows logically from the turns before, and it does not contradict them. A stiff textbook sentence is false. If it is false, "arreglo" = the same turn fixed, changing as little as possible, so that the whole conversation works; if it is true, "arreglo" = "".',
    '"muestran": the numbers of the 2 or 3 turns where the "structure" is easiest to see, the clearest first. Look at the examples: only turns that really have THAT structure, not another one that looks similar; if there are none, an empty list.',
    '"preguntas": answer each one ONLY with what the dialogue says: a, b, c, "none" (the dialogue does not say it or no option is right) or "several". "linea": the number of the turn that proves it.',
    '"frases": "en_bien" = correct and natural American English when said alone; "es_natural" = a Latin American would really say the Spanish exactly like that; "equivale" = both say the same thing, with the same person and the same tense.',
    '"huecos": each item has a sentence with a gap ___ and three options (a, b, c). "(nada)" means that nothing goes in the gap. Put each option in the gap and judge it ON ITS OWN, as if the other two did not exist: true if the whole text is grammatically correct standard American English that a native speaker could say, with any meaning or tense; false if not. Be careful with time: if the sentence does not say when, "When did you finish?" and "When do you finish?" are both true, and so are "He works here" and "He worked here". There can be one, two, three or no correct options. "natural": read the whole text with the correct option: true only if it makes complete sense and Americans really say it that way in daily life; false if anything is odd, forced, contradictory, or a better verb or preposition is usual.',
    '"escena_bien": the Spanish line "escena" is natural Latin American Spanish and true for this dialogue. "charla_bien": the Spanish line and the first line of the tutor are natural and correct, they belong to the same scene, and the question can be answered by anybody without knowing what happened to them before.',
  ].join('\n');
  const [A, B] = l.personas.map(([n]) => n);
  const fija = leccion(l.tema);
  return cuerpo(sistema, {
    structure: { name: fija.estructura, examples: fija.frases.map((f) => f.en) },
    escena: l.escena,
    dialogo: l.dialogo.map((d, i) => ({ n: i + 1, who: d.v === 'A' ? A : B, says: d.en })),
    preguntas: l.preguntas.map((q, i) => { const [a, b, c] = mezcla(l, q, i); return { n: i + 1, q: q.q, a, b, c }; }),
    frases: l.frases.map((f, i) => ({ n: i + 1, ...f })),
    huecos: l.huecos.map((h, i) => { const [a, b, c] = mezcla(l, h, i); return { n: i + 1, frase: h.t, a, b, c }; }),
    charla: l.charla ? { escena: l.charla.tema, tutor_says: l.charla.inicio_en, traduccion: l.charla.inicio_es } : undefined,
  }, esquema, 0, 'high');
}

const ARREGLOS = 2; // frases del diálogo que se pueden arreglar; con más, no era buen diálogo
export function filtro2(l, r) {
  const fuera = [];
  const no = (tipo, motivo, x) => (fuera.push({ tipo, motivo, x }), false);
  const de = (k, i) => ((r && Array.isArray(r[k]) && r[k]) || []).find((y) => y && y.n === i + 1);
  const tira = (motivo) => ({ leccion: null, fuera: [...fuera, { tipo: 'dialogo', motivo }] });
  if (!r) return tira('sin respuesta');
  // El diálogo es una cadena: lo flojo se arregla (dos frases como mucho) o se corta por el final. Si no, se tira todo.
  let dialogo = l.dialogo.map((d) => ({ ...d }));
  let arreglos = 0;
  for (let i = 0; i < dialogo.length; i++) {
    const x = de('dialogo', i);
    if (x && x.bien) continue;
    const a = ingles(x && x.arreglo);
    if (a && ++arreglos <= ARREGLOS && cuantas(a) <= 20 && !deEspanol(a) && /[.?!…"']$/.test(a)) {
      fuera.push({ tipo: 'arreglada', motivo: a, x: dialogo[i].en });
      dialogo[i].en = a;
    } else {
      no('dialogo', 'no suena natural', dialogo[i].en);
      dialogo = dialogo.slice(0, i);
    }
  }
  if (dialogo.length < MINIMO.dialogo) return tira('el diálogo no se sostiene');
  const vistas = [...new Set((Array.isArray(r.muestran) ? r.muestran : []).map((n) => n - 1))].filter((i) => dialogo[i] && seVe(l.tema, plana(dialogo[i].en)));
  if (vistas.length < 2) return tira('no se ve la estructura en el diálogo');
  const preguntas = l.preguntas.filter((q, i) => {
    const x = de('preguntas', i);
    if (!x || mezcla(l, q, i)['abc'.indexOf(x.respuesta)] !== q.opciones[0]) return no('pregunta', 'la contesta distinto', q);
    q.linea = x.linea - 1;
    return !!dialogo[q.linea] || no('pregunta', 'no hay frase que la pruebe', q);
  });
  const frases = l.frases.filter((f, i) => { const x = de('frases', i); return (x && x.en_bien && x.es_natural && x.equivale) || no('frase', 'no suena natural o no dice lo mismo', f); });
  const huecos = l.huecos.filter((h, i) => {
    const x = de('huecos', i);
    if (!x) return no('hueco', 'sin respuesta', h);
    const valen = mezcla(l, h, i).filter((_, k) => x['abc'[k]]);
    if (valen.length !== 1 || valen[0] !== h.opciones[0]) return no('hueco', `valen: ${valen.join(' + ') || 'ninguna'}`, h);
    return !!x.natural || no('hueco', 'no suena natural', h);
  });
  // Si la escena de la charla no convence, va la de siempre para esa estructura: esa ya está revisada.
  const charla = l.charla && r.charla_bien ? l.charla : null;
  if (!charla) no('charla', 'va la de la lección fija', l.charla);
  if (!r.escena_bien) return tira('la escena no cuadra');
  const sale = { ...l, dialogo, vistas: vistas.slice(0, 2), preguntas: preguntas.slice(0, MINIMO.preguntas).sort((a, b) => a.linea - b.linea), frases: frases.slice(0, MINIMO.frases), huecos: variados(huecos).slice(0, MINIMO.huecos), charla, huella: huella(dialogo) };
  return alcanza(sale) ? { leccion: sale, fuera } : { leccion: null, fuera: [...fuera, { tipo: 'todo', motivo: `quedan ${JSON.stringify(cuenta({ ...sale, preguntas, frases, huecos }))}` }] };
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
  const fila = [...vuelven.filter((x) => x.mal).map((x) => x.id), !hechas[f] && f, focoDe(manana), ...vuelven.map((x) => x.id), ...prioridad(manana).map((x) => x.id)];
  const ya = new Set(listas(hoy).map((l) => l.tema));
  return [...new Set(fila)].filter((id) => id && MAPA[id] && encendida(id) && !ya.has(id));
}

const EN_PRACTICA = /^#\/(?:charla|leccion|reto|repaso|examen|ubicacion|silencio|escucha)/;
let enMarcha = false;

/** Deja listas hasta dos lecciones. Si te vas a practicar a la mitad, sigue la próxima vez. Devuelve cuántas salieron. */
export async function preparar({ hoy = hoyLocal(), preguntarA = preguntar, aqui = null } = {}) {
  const t = taller();
  const practicando = () => EN_PRACTICA.test((globalThis.location && location.hash) || '') && location.hash !== aqui; // aqui: la pantalla final de una lección ya no es practicar
  if (enMarcha || modoDemo() || navigator.onLine === false || practicando() || !db().perfil) return 0;
  enMarcha = true;
  let salieron = 0;
  try {
    t.listas = listas(hoy);
    if (t.crudo && (!encendida(t.crudo.tema) || t.crudo.vence < hoy)) t.crudo = null;
    await cargarLista();
    while (listas(hoy).length < GUARDA && !practicando()) {
      if (!t.crudo) {
        const tema = proximas(hoy)[0];
        if (!tema || !pedirTurno('taller', hoy)) break;
        const enc = encargo(tema, hoy);
        const { leccion: l, fuera } = filtro1(await preguntarA(cuerpoEscribir(enc), practicando), enc);
        diag.registrar(`lección para ti (${tema}): ${l ? 'pasa las reglas' : 'se tira'}; fuera ${fuera.length}${l ? '' : ` · ${fuera.map((x) => x.motivo).slice(0, 4).join(' · ')}`}`);
        if (!l) continue;
        t.crudo = l;
        guardar();
      }
      if (practicando() || !pedirTurno('taller', hoy)) break;
      const { leccion: l, fuera } = filtro2(t.crudo, await preguntarA(cuerpoRevisar(t.crudo), practicando));
      diag.registrar(`lección para ti (${t.crudo.tema}): ${l ? `lista, «${l.titulo}»` : 'se tira al revisarla'}; fuera ${fuera.length}`);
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
