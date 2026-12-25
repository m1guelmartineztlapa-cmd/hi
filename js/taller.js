// Fase 9A: el taller. Arma la siguiente lección a tu medida: una sola situación, con su diálogo, sus preguntas, sus frases y sus huecos.
// El diálogo, la escena, las preguntas, la regla y la charla los escribió Claude y se leyeron enteros antes de usarlos (dialogos-a1.js,
// dialogos-a2.js, lecciones-datos.js, mapa-curso.js). La app elige cuál toca, y con los ejercicios del banco (ejercicios.js) la lección ya está completa:
// sale al momento, sin internet y sin clave.
// Después, en los niveles donde está encendido (DE_GEMINI, en tuyas.js), Gemini escribe frases y huecos con la escena, tus datos, tus palabras y tu error reciente. Dos peticiones: una los
// escribe y otra los resuelve sin ver las respuestas. Los que coinciden cambian a los del banco; los que no, se tiran. Los porqués son
// siempre los de errores-tipicos.js.
// Se carga solo al preparar una: al abrir Inicio, al terminar una lección o una charla, o al tocar una que aún no está armada.
import { db, guardar, modoDemo, norm } from './store.js';
import { hoyLocal } from './util.js';
import { sumarDias } from './racha.js';
import { leccion, NADA } from './lecciones-datos.js';
import { barajar, rellenar, estadoLecciones } from './lecciones.js';
import { ficha, foco, prioridad, erroresPorTema } from './alumno.js';
import { seVe } from './huellas.js';
import { cargarLista, deLista } from './lista-palabras.js';
import { MAPA, CHARLAS, CONVERSACIONES } from './mapa-curso.js';
import { TIPICOS, partirEjemplo, porqueDeError, fabricar } from './errores-tipicos.js';
import { taller, listas, queVuelven, encendida, programar, porMejorar } from './tuyas.js';
import { pedirTurno, preguntar, pendientes, marcar, retirar as retirarSuyo, tambienVale, conocida, presenteSuelto, parecida, otroIdioma, loDeLaApp, plana, texto, cuantas, cuerpo, lista, objeto, STR, NUM, SI } from './generador.js';
import * as diag from './diag.js';

export const GUARDA = 2; // lecciones listas a la vez
export const CADUCA = 14; // días
/** Lo que lleva cada lección. */
export const LLEVA = { frases: 3, huecos: 5 };
export const TUYOS = 2; // de los 5 huecos, los que como mucho salen de tus fallos

// ---------- El diálogo que toca ----------
const INTERES = { viajes: 'viajar', comida: 'comer', trabajo: 'equipo', compras: 'comprar', salud: 'medico', amigos: 'gente' };

/** Las conversaciones que quieres dominar; sin elegir ninguna, tus intereses del cuestionario. */
export function conversaciones() {
  const t = taller();
  const suyas = t.conv.filter((c) => CONVERSACIONES[c]);
  if (suyas.length || t.mia) return { suyas, mia: t.mia || '' };
  return { suyas: ((db().perfil || {}).intereses || []).map((i) => INTERES[i]).filter(Boolean), mia: '' };
}

/** Los cuatro diálogos de una estructura, o null si su nivel aún no los tiene. */
async function dialogosDe(tema) {
  const { nivel } = leccion(tema) || {};
  const m = nivel === 'A1' ? await import('./dialogos-a1.js') : nivel === 'A2' ? await import('./dialogos-a2.js') : null;
  return (m && m.DIALOGOS[tema]) || null;
}

/** Uno que no hayas oído, mejor si va de lo que quieres dominar. Cuando ya oíste los cuatro, el que hace más tiempo que no sale. */
export function elegirDialogo(ds, oidos, suyas, semilla) {
  const todos = ds.map((_, i) => i);
  const nuevos = todos.filter((i) => !oidos.includes(i));
  if (!nuevos.length) return todos.sort((a, b) => oidos.lastIndexOf(a) - oidos.lastIndexOf(b))[0];
  const orden = barajar(nuevos, semilla);
  return orden.find((i) => ds[i].c.split(' ').some((c) => suyas.includes(c))) ?? orden[0];
}

// ---------- La lección, con los ejercicios del banco ----------
/** Frases y huecos ya revisados de esa estructura: los que menos han salido las veces anteriores, sin repetir «van» ni lo que quitaste. */
async function delBanco(tema, vez, van) {
  const { completa } = await import('./ejercicios.js');
  const { malas } = taller();
  const { frases, huecos } = completa(leccion(tema));
  const deF = (f) => plana(f.en);
  const deH = (h) => plana(rellenar(h.t, h.opciones[0]));
  const veces = new Map();
  const toma = (xs, cuantos, en, usadas) => {
    const orden = xs.filter((x) => !malas.includes(en(x))).sort((a, b) => (veces.get(en(a)) || 0) - (veces.get(en(b)) || 0));
    const salen = [];
    // Primero, que no se parezcan entre sí; si no alcanza, basta con que no sean la misma.
    for (const igual of [parecida, () => false])
      for (const x of orden) if (salen.length < cuantos && !usadas.some((u) => u === en(x) || igual(u, en(x)))) (usadas.push(en(x)), salen.push(x));
    salen.forEach((x) => veces.set(en(x), (veces.get(en(x)) || 0) + 1));
    return salen;
  };
  let fs = [];
  let hs = [];
  // Se rehace la cuenta desde la primera vez: así no hay que guardar qué salió en cada una.
  for (let v = 0; v <= vez; v++) {
    const usadas = [...van];
    fs = toma(frases, LLEVA.frases, deF, usadas);
    hs = toma(huecos, LLEVA.huecos, deH, usadas);
  }
  return {
    frases: fs.map(({ en, es }) => ({ en, es })),
    huecos: hs.map(({ t, opciones, porques }) => ({ t, opciones, porques: opciones.slice(1).map((o) => (porques || {})[o] || '') })),
  };
}

/** Una lección completa sin pedir nada a nadie, o null si esa estructura no tiene diálogos. */
export async function conBanco(tema, hoy = hoyLocal()) {
  const ds = await dialogosDe(tema);
  if (!ds || !encendida(tema)) return null;
  const t = taller();
  let n = t.hechas.length + t.listas.length;
  const conN = () => `t-${hoy.replaceAll('-', '')}-${tema}-${n}`;
  while ([...t.hechas, ...t.listas].some((x) => x.id === conN())) n++; // al rehacerlas hay menos listas, y el número podría repetirse
  const id = conN();
  const oidos = (t.agenda[tema] || {}).metas || [];
  const meta = elegirDialogo(ds, oidos, conversaciones().suyas, id);
  const d = ds[meta];
  const dialogo = d.d.map((en, i) => ({ v: 'AB'[i % 2], en }));
  return {
    id, tema, meta, metaEs: MAPA[tema][meta][0], titulo: d.t, escena: d.e, personas: d.p, dialogo, vistas: d.v.map((n) => n - 1),
    preguntas: d.q.map(([q, buena, mal1, mal2, n]) => ({ q, opciones: [buena, mal1, mal2], linea: n - 1 })).filter((x) => !t.malas.includes(plana(x.q))),
    ...(await delBanco(tema, vecesDe(tema), dialogo.map((x) => plana(x.en)))),
    charla: charlaDe(tema, meta), banco: true, dia: hoy, vence: sumarDias(hoy, CADUCA),
  };
}
const vecesDe = (tema) => taller().hechas.filter((x) => x.tema === tema).length;

/** La de esa estructura, lista para abrir ahora mismo: la guardada o una con el banco. Devuelve su id, o null si no hay diálogos. */
export async function alMomento(tema, hoy = hoyLocal()) {
  const ya = listas(hoy).find((l) => l.tema === tema);
  if (ya) return ya.id;
  const l = await conBanco(tema, hoy);
  if (!l) return null;
  const t = taller();
  t.listas = [...listas(hoy), l];
  guardar();
  return l.id;
}

// ---------- Tus fallos, dentro de la lección ----------
/**
 * Al abrirla: hasta 2 de los 5 huecos se cambian por los que la app ya hizo sobre tus fallos (generador.js), y quedan guardados en la lección.
 * Se pone al abrirla, no al armarla, porque se arma hasta 14 días antes. visto: por qué hueco vas; los que ya viste no cambian.
 * Uno tuyo que mientras tanto hiciste en «En silencio» o quitaste deja su sitio al del banco.
 */
export function ponerTuyos(l, visto = 0, hoy = hoyLocal()) {
  const tocan = pendientes({ hoy, tema: l.tema, en: 'leccion' }).filter((e) => e.tipo === 'hueco');
  const sigue = (x) => tocan.some((e) => e.clave === x.clave);
  l.huecos = l.huecos.map((x, i) => (x.clave && i >= visto && !sigue(x) ? x.banco : x));
  const van = [...l.dialogo, ...l.frases, ...l.huecos.map((x) => ({ en: rellenar(x.t, x.opciones[0]) }))].map((x) => plana(x.en));
  const nuevos = tocan.filter((e) => !van.some((u) => parecida(u, plana(e.en))));
  for (const i of [1, 3]) {
    const banco = l.huecos[i];
    if (!banco || banco.clave || i <= visto && visto || !nuevos.length || l.huecos.filter((x) => x.clave).length >= TUYOS) continue;
    const { clave, t, buena, porques } = nuevos.shift();
    l.huecos[i] = { t, opciones: [buena, ...Object.keys(porques)], porques: Object.values(porques), clave, banco };
  }
  l.huecos.forEach((x, i) => x.clave && i >= visto && marcar(x.clave, 'leccion', hoy));
  l.abierta = hoy;
  guardar();
}

/** «Vívela con Zuri»: la escena es la de esa meta, ya escrita (mapa-curso.js). */
export function charlaDe(tema, meta) {
  const c = (CHARLAS[tema] || [])[meta];
  if (!c) return null;
  const [escena, en, es, preguntas] = c;
  return { tema: escena, inicio_en: en, inicio_es: es, pide: `Act out this scene with the student: "${escena}" You play the OTHER person in it, never the student's part, and you opened it saying "${en}". Stay in the scene, react like that person and talk about one thing at a time. ${preguntas ? 'Here the STUDENT asks: answer each question or request in one short sentence as that person, and give them something else to ask about.' : 'Ask about their situation in words whose natural answer uses the structure.'}` };
}

// ---------- El encargo a Gemini: solo frases y huecos ----------
/** Qué se pide para esa lección: todo lo decide la app. De lo que has contado van uno o dos datos, nunca la lista. */
export function encargo(l) {
  const d = db();
  const { suyas, mia } = conversaciones();
  const n = taller().hechas.length;
  const err = erroresPorTema()[l.tema];
  const pendientes = (d.vocabulario || []).filter((v) => v && v.en && !v.dominado && !/\s/.test(v.en)).slice(-20).map((v) => v.en);
  const conv = suyas.length ? CONVERSACIONES[barajar(suyas, l.id)[0]][1] : '';
  return {
    id: l.id, tema: l.tema, metaEs: l.metaEs, situacion: MAPA[l.tema][l.meta][1], personas: l.personas, dialogo: l.dialogo, conversacion: mia || conv,
    datos: barajar(d.sobreTi || [], l.id).slice(0, 1 + (n % 2)).map((x) => x.dato),
    error: err ? { said: err.ejemplo.dijiste, better: err.ejemplo.mejor } : null,
    palabras: barajar(pendientes, l.id).slice(0, 3),
  };
}

const LARGO = { A1: '3 to 9', A2: '4 to 11', B1: '5 to 14' };
const ejemploTipico = (t) => { const [frase, buena, mal] = partirEjemplo(t); return `${rellenar(frase, mal)} -> ${rellenar(frase, buena)}`; };

export function cuerpoEscribir(enc) {
  const l = leccion(enc.tema);
  const claves = Object.keys(TIPICOS[enc.tema]);
  const clave = { type: 'string', enum: claves };
  const esquema = objeto({ frases: lista({ en: STR, es: STR }), huecos: lista({ frase: STR, buena: STR, clave1: clave, mal1: STR, clave2: clave, mal2: STR }) });
  const sistema = [
    `You are an expert teacher of American English writing the exercises of ONE short lesson for ONE Spanish-speaking adult (Latin America) at CEFR level ${l.nivel}. A wrong sentence does harm, so a simple and safe one is always better than a clever one.`,
    'You get one grammar "structure" (rule and sentences already checked by a teacher: never explain it), the "scene" of the lesson with its "dialogue" (already written and checked: never copy it or continue it), a "goal" and the catalog of "mistakes" that Spanish speakers make.',
    '"about_student" has one or two true facts about the student: use them in two or three items, changed a little, only where they fit. "conversation" is what the student wants to be able to talk about: use that topic in some items if it fits. Never force either. The people of the dialogue are NOT the student.',
    '',
    `"frases": 6 sentences with the structure that the student could say about their own life in a scene like this one, ${LARGO[l.nivel]} words, each one complete and natural when said alone, all different from the dialogue. "es": how people in Latin America really say the same thing, with the same person and tense.`,
    '"huecos": 10 items to complete. "frase": natural American English, 4 to 14 words, with exactly one gap ___ in the place of the answer (never write the answer in it). The gap tests the structure, not vocabulary. People, verbs and topics of the scene, but do not copy the dialogue. Each sentence must make sense alone, as something a person would really say: read it with the answer and check that its two halves do not contradict each other ("It is late, but I promise I will not be late" is bad). "buena": the only correct option.',
    '  "mal1" and "mal2": two different wrong options. Each one is the mistake of the catalog named in "clave1" / "clave2", made with the words of THIS sentence, never the words of the example. Write only what goes in the gap, never the words that are already next to it. Each one must be UNGRAMMATICAL there: put it in the gap and read the whole sentence; if a native speaker could say it with any meaning or tense, change the option or the sentence. If two tenses are possible, the sentence must say when (yesterday, every day, right now, last year): "When ___ she arrive?" is bad, because did and does are both possible; "When ___ she arrive last night?" is good. The options cannot be different helper verbs, pronouns or time words that also make a correct sentence. Use as many different mistakes of the catalog as you can along the 10 items.',
    '',
    `WORDS: at least 95 % of the words must be very common ones that a student of level ${l.nivel} knows. No brands, no idioms that need an explanation, no politics, religion, violence, illness of a loved one or death.`,
    enc.palabras.length ? `The student is learning these words: ${enc.palabras.join(', ')}. Use one of them at most, and only where a native speaker would choose that word.` : '',
    enc.error ? 'The student made "recent_mistake" not long ago: make two of the gaps about that same mistake, with other words.' : '',
  ].filter((x, i, a) => x || a[i - 1]).join('\n');
  return cuerpo(sistema, {
    structure: { name: l.estructura, rule: l.explicacion_en, warning: l.ojo, correct_sentences: l.frases.map((f) => f.en), model_gaps: barajar(l.huecos, enc.id).slice(0, 3).map((h) => ({ frase: h.t, buena: h.opciones[0], mal1: h.opciones[1], mal2: h.opciones[2] })) },
    mistakes: Object.fromEntries(claves.map((k) => [k, ejemploTipico(TIPICOS[enc.tema][k])])),
    goal: enc.metaEs,
    scene: enc.situacion,
    dialogue: enc.dialogo.map((x) => `${enc.personas['AB'.indexOf(x.v)][0]}: ${x.en}`),
    conversation: enc.conversacion || undefined,
    about_student: enc.datos,
    recent_mistake: enc.error || undefined,
  }, esquema, 0.7, 'high'); // nadie espera: mejor que lo piense
}

// ---------- Filtro 1: reglas ----------
const raras = (t, mias) => [...new Set(plana(t).split(' '))].filter((w) => w && !conocida(w, mias));
const ingles = (x) => texto(x).replace(/é/g, 'e').replace(/\s*—\s*/g, ', '); // «café» se escribe «cafe» en todo el curso
const deEspanol = (t) => /[¿¡ñáéíóú]/i.test(t);
/**
 * ¿La opción mala también vale? Las reglas de generador.js se hicieron para frases sueltas de A1 y A2: con «when I called» o con «if» el
 * tiempo ya está dicho, así que ahí no cuenta que las dos cambien solo el tiempo. Lo que dude, lo decide la segunda petición.
 */
const seVale = (t, buena, o) => tambienVale(/\b(?:when|while) \w+(?: \w+)? \w+(?:ed|ew|ent|ame|ang|oke|aw|eft|ot)\b/i.test(t) ? `${t} yesterday` : /\bif\b/i.test(t) && /^(?:will|'ll)\b/.test(buena) ? `${t} right now` : t, buena, o);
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

/** Palabras que valen aunque no sean de tu nivel: las que guardaste, las del diálogo, los nombres y las de tus datos. */
const sabidas = (enc) => new Set([...(db().vocabulario || []).flatMap((v) => (v && v.en ? norm(v.en).split(' ') : [])), ...enc.personas.map(([n]) => n.toLowerCase()), ...enc.dialogo.flatMap((x) => plana(x.en).split(' ')), ...enc.datos.flatMap((x) => plana(x).split(' '))]);
const filas = (xs) => (Array.isArray(xs) ? xs.filter((x) => x && typeof x === 'object') : []);

/** De lo que escribió Gemini, lo que pasa las reglas: { frases, huecos, fuera }. */
export function filtro1(r, enc) {
  const l = leccion(enc.tema);
  const t = taller();
  const fuera = [];
  const no = (tipo, motivo, x) => (fuera.push({ tipo, motivo, x }), null);
  const mias = sabidas(enc);
  const usadas = enc.dialogo.map((x) => plana(x.en));
  const repetida = (en) => { const p = plana(en); return t.malas.includes(p) || usadas.some((u) => u === p || parecida(u, p)); };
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
  const frases = filas((r || {}).frases).map((x) => {
    const [en, es] = [ingles(x.en), texto(x.es)];
    if (!es || cuantas(es) > 18 || otroIdioma(es)) return no('frase', 'español raro', x);
    return comun('frase', en, x, 15) && { en, es };
  }).filter(Boolean);
  const huecos = filas((r || {}).huecos).map((x) => {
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

  return { frases, huecos, fuera };
}

// ---------- Filtro 2: otra petición los resuelve sin ver las respuestas ----------
const mezcla = (l, x, i) => barajar(x.opciones, `${l.id}${i}${x.t}`);

/** l: la lección, con lo escrito en l.crudo. */
export function cuerpoRevisar(l) {
  const numeros = { type: 'array', items: NUM };
  const esquema = objeto({
    frases: lista({ n: NUM, en_bien: SI, es_natural: SI, equivale: SI }),
    huecos: lista({ n: NUM, a: SI, b: SI, c: SI, natural: SI }),
    mejores_frases: numeros,
    mejores_huecos: numeros,
  });
  const sistema = [
    'You are a strict editor and teacher of American English checking exercises written by someone else for a beginner. Many of them are wrong, and your job is to find out which. A wrong item that you accept does harm; a good item that you reject costs nothing. Answer every item with its "n".',
    '"frases": "en_bien" = correct and natural American English when said alone; "es_natural" = a Latin American would really say the Spanish exactly like that; "equivale" = both say the same thing, with the same person and the same tense.',
    '"huecos": each item has a sentence with a gap ___ and three options (a, b, c). "(nada)" means that nothing goes in the gap. Put each option in the gap and judge it ON ITS OWN, as if the other two did not exist: true if the whole text is grammatically correct standard American English that a native speaker could say, with any meaning or tense; false if not. Be careful with time: if the sentence does not say when, "When did you finish?" and "When do you finish?" are both true, and so are "He works here" and "He worked here". There can be one, two, three or no correct options. "natural": read the whole text with the correct option: true only if it makes complete sense, its parts do not contradict each other, and Americans really say it that way in daily life; false if anything is odd, forced, or a better verb or preposition is usual.',
    '"mejores_frases" and "mejores_huecos": the numbers of ALL the items of each list, ordered from the best (the most natural, clear and useful alone) to the worst. Never leave the order as it came without comparing them.',
  ].join('\n');
  const fija = leccion(l.tema);
  return cuerpo(sistema, {
    structure: { name: fija.estructura, examples: fija.frases.map((f) => f.en) },
    frases: l.crudo.frases.map((f, i) => ({ n: i + 1, ...f })),
    huecos: l.crudo.huecos.map((h, i) => { const [a, b, c] = mezcla(l, h, i); return { n: i + 1, frase: h.t, a, b, c }; }),
  }, esquema, 0, 'high');
}

const deN = (xs, i) => filas(xs).find((y) => y.n === i + 1);
/** Sobran piezas a propósito: quien revisa las ordena de mejor a peor y se queda lo mejor. */
const porOrden = (orden, todas, quedan) => {
  const o = (Array.isArray(orden) ? orden : []).map((n) => todas[n - 1]);
  const lugar = (x) => (o.includes(x) ? o.indexOf(x) : 99);
  return [...quedan].sort((a, b) => lugar(a) - lugar(b));
};
/** De lo escrito, lo que también da por bueno quien revisa, de mejor a peor: { frases, huecos, fuera }. */
export function filtro2(l, r) {
  const { frases, huecos } = l.crudo;
  const fuera = [];
  const no = (tipo, motivo, x) => (fuera.push({ tipo, motivo, x }), false);
  if (!r || typeof r !== 'object') return { frases: [], huecos: [], fuera: [{ tipo: 'todo', motivo: 'sin respuesta' }] };
  const fs = frases.filter((f, i) => { const x = deN(r.frases, i); return !!(x && x.en_bien && x.es_natural && x.equivale) || no('frase', 'no suena natural o no dice lo mismo', f); });
  const hs = huecos.filter((h, i) => {
    const x = deN(r.huecos, i);
    if (!x) return no('hueco', 'sin respuesta', h);
    const valen = mezcla(l, h, i).filter((_, k) => x['abc'[k]]);
    if (valen.length !== 1 || valen[0] !== h.opciones[0]) return no('hueco', `valen: ${valen.join(' + ') || 'ninguna'}`, h);
    return !!x.natural || no('hueco', 'no suena natural', h);
  });
  return { frases: porOrden(r.mejores_frases, frases, fs), huecos: variados(porOrden(r.mejores_huecos, huecos, hs).slice(0, LLEVA.huecos + 1)), fuera };
}
/** Primero los huecos que prueban errores distintos: cinco veces lo mismo no enseña cinco veces más. */
function variados(hs) {
  const van = new Set();
  const [nuevos, otros] = [[], []];
  for (const h of hs) (h.claves.some((c) => !van.has(c)) ? nuevos : otros).push(h), h.claves.forEach((c) => van.add(c));
  return [...nuevos, ...otros];
}

/** Los de Gemini primero y, si no llegan, se completa con los del banco que ya llevaba. Devuelve cuántos entraron. */
export function mejorar(l, { frases, huecos }) {
  const sin = (xs, ys, en) => ys.filter((y) => !xs.some((x) => plana(en(x)) === plana(en(y))));
  const suyos = { frases: frases.slice(0, LLEVA.frases), huecos: huecos.slice(0, LLEVA.huecos).map(({ t, opciones, porques }) => ({ t, opciones, porques })) };
  l.frases = [...suyos.frases, ...sin(suyos.frases, l.frases, (f) => f.en)].slice(0, LLEVA.frases);
  l.huecos = [...suyos.huecos, ...sin(suyos.huecos, l.huecos, (h) => rellenar(h.t, h.opciones[0]))].slice(0, LLEVA.huecos);
  const van = suyos.frases.length + suyos.huecos.length;
  if (van) l.banco = false;
  return van;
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
/** Las estructuras que van a hacer falta, en orden. */
export function proximas(hoy = hoyLocal()) {
  const manana = sumarDias(hoy, 1);
  const hechas = (db().lecciones || {}).hechas || {};
  const f = foco(hoy).id;
  const vuelven = queVuelven(manana);
  const fila = [...vuelven.filter((x) => x.mal).map((x) => x.id), !hechas[f] && f, ...vuelven.map((x) => x.id), focoDe(manana), f, ...prioridad(manana).map((x) => x.id)];
  return [...new Set(fila)].filter((id) => id && MAPA[id] && encendida(id));
}

const empezada = (l) => ((db().lecciones || {}).enCurso || {}).id === l.id;
/** Deja listas, con el banco, las dos que van a hacer falta. Sale lo que ya no toca, salvo lo de hoy, lo empezado y lo que Gemini ya hizo tuyo. */
async function dejarListas(hoy) {
  const t = taller();
  const quiero = proximas(hoy).slice(0, GUARDA);
  const deHoy = ((db().rutina || {}).hoy || {}).tuya;
  const van = listas(hoy);
  const sobran = van.filter((l) => !quiero.includes(l.tema) && l.id !== deHoy && !empezada(l));
  t.listas = van.filter((l) => !sobran.includes(l) || (!l.banco && sobran.indexOf(l) >= sobran.length - GUARDA));
  for (const tema of quiero) {
    const l = !t.listas.some((x) => x.tema === tema) && (await conBanco(tema, hoy));
    if (l) t.listas.push(l);
  }
  guardar();
}

/**
 * Cambiaste lo que quieres dominar: las que aún no has abierto se arman otra vez, con esas escenas primero. La que tienes empezada y la de
 * hoy, si ya la abriste, se quedan. No pide nada a nadie.
 */
export async function rehacer(hoy = hoyLocal()) {
  const t = taller();
  const deHoy = ((db().rutina || {}).hoy || {}).tuya;
  const antes = t.listas;
  t.listas = antes.filter((l) => empezada(l) || (l.id === deHoy && l.abierta));
  guardar();
  if (enMarcha) return; // se están armando ahora mismo; si falta alguna, se arma al volver a Inicio o al tocarla
  enMarcha = true;
  try {
    await dejarListas(hoy);
  } catch (e) {
    t.listas = antes; // sin los diálogos a mano, mejor las de antes que ninguna
    guardar();
    throw e;
  } finally {
    enMarcha = false;
  }
}

const EN_PRACTICA = /^#\/(?:charla|leccion|reto|repaso|examen|ubicacion|silencio|escucha)/;
const SE_ESPERA = new Set(['saturado', 'limite', 'red', 'tiempo', 'cancelado', 'clave']);
let enMarcha = false;

/**
 * Deja listas las dos lecciones siguientes y, donde esté encendido y haya clave e internet, cambia sus ejercicios por otros hechos para ti. Lo ya escrito se
 * guarda: si te vas a practicar o Google está saturado, sigue la próxima vez. Devuelve cuántas quedaron con ejercicios tuyos.
 */
export async function preparar({ hoy = hoyLocal(), preguntarA = preguntar, aqui = null } = {}) {
  const practicando = () => EN_PRACTICA.test((globalThis.location && location.hash) || '') && location.hash !== aqui; // aqui: la pantalla final de una lección ya no es practicar
  if (enMarcha || practicando() || !db().perfil) return 0;
  enMarcha = true;
  let tuyas = 0;
  let l = null;
  try {
    await dejarListas(hoy);
    // El audio queda en el teléfono: la lección suena al tocar y también sin internet.
    if (navigator.onLine !== false) import('./escucha.js').then((m) => listas(hoy).forEach((x) => m.preparar(audioDe(x)))).catch(() => {});
    if (modoDemo() || navigator.onLine === false || !listas(hoy).some(porMejorar)) return 0;
    await cargarLista();
    for (l of listas(hoy)) {
      if (!porMejorar(l) || empezada(l)) continue;
      if (!l.crudo) {
        if (practicando() || !pedirTurno('taller', hoy)) break;
        const enc = encargo(l);
        const { frases, huecos, fuera } = filtro1(await preguntarA(cuerpoEscribir(enc), practicando), enc);
        diag.registrar(`ejercicios para ti (${l.tema}): pasan las reglas ${frases.length} frases y ${huecos.length} huecos; fuera ${fuera.length}`);
        if (!frases.length && !huecos.length) {
          l.probada = true;
          guardar();
          continue;
        }
        l.crudo = { frases, huecos };
        guardar();
      }
      if (practicando() || !pedirTurno('taller', hoy)) break;
      const r = filtro2(l, await preguntarA(cuerpoRevisar(l), practicando));
      delete l.crudo;
      l.probada = true;
      // Si ya la empezaste mientras tanto, se queda como estaba.
      const van = empezada(l) ? 0 : mejorar(l, r);
      diag.registrar(`ejercicios para ti (${l.tema}): entran ${van} de ${LLEVA.frases + LLEVA.huecos}; fuera ${r.fuera.length}`);
      if (van) tuyas++;
      guardar();
    }
  } catch (e) {
    diag.registrar('ejercicios para ti: hoy no salieron', { error: e });
    // Si fue la red o Google, se intenta otra vez. Si la respuesta no se puede leer, esa lección se queda con los del banco.
    if (l && !SE_ESPERA.has(e && e.tipo)) (delete l.crudo, (l.probada = true), guardar());
  } finally {
    enMarcha = false;
  }
  return tuyas;
}

/** El diálogo como lo quiere el reproductor de «Escucha». */
export const audioDe = (l) => ({ id: l.id, titulo: l.titulo, frases: l.dialogo.map((d) => ({ t: d.en, voz: l.personas[d.v === 'A' ? 0 : 1][1] })) });

// ---------- Al terminarla ----------
/** Su estructura queda hecha, la lección sale de la lista y se apunta qué diálogo oíste y cuándo vuelve: { fecha, manana } o null si ya no vuelve. */
export function terminarTuya(l, pct, datos, hoy = hoyLocal()) {
  const t = taller();
  const st = estadoLecciones();
  if (!st.hechas[l.tema]) st.hechas[l.tema] = { fecha: hoy, ...datos, tuya: true };
  st.enCurso = null;
  t.listas = t.listas.filter((x) => x.id !== l.id);
  t.hechas = [...t.hechas, { id: l.id, tema: l.tema, meta: l.meta, titulo: l.titulo, fecha: hoy, pct: Math.round(pct * 100) }].slice(-800);
  const a = (t.agenda[l.tema] = { paso: 0, mal: 0, metas: [], ...t.agenda[l.tema] });
  a.metas = [...a.metas, l.meta].slice(-8);
  programar(l.tema, pct, hoy);
  const fecha = (t.agenda[l.tema] || {}).vuelve;
  return fecha ? { fecha, manana: fecha === sumarDias(hoy, 1) } : null;
}

// ---------- «Esta está mal» ----------
/** Quita una pieza ('preguntas', 'frases' o 'huecos'), no la repite y borra el error si lo había apuntado. */
export function retirar(l, tipo, i) {
  const [x] = l[tipo].splice(i, 1);
  if (!x) return;
  if (x.clave) retirarSuyo(x.clave); // uno hecho sobre tus fallos: tampoco sale en «En silencio»
  const en = x.q || x.en || rellenar(x.t, x.opciones[0]);
  const t = taller();
  t.malas = [...t.malas, plana(en)].slice(-100);
  const d = db();
  d.errores = (d.errores || []).filter((e) => !(e.mejor === en && e.categoria === `lección «${leccion(l.tema).titulo}»`));
  guardar();
}
