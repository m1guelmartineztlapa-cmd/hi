// Fase 7C: ejercicios hechos para ti. Gemini los escribe sobre tu foco del día y tus errores recientes, el código los revisa
// y una segunda petición los resuelve sin ver la respuesta: lo que no coincide se tira. Como mucho una tanda al día, en
// segundo plano, y nunca durante una charla. Se carga unos segundos después de abrir Inicio si falta la de hoy, al entrar en «En silencio»
// y en las lecciones hechas para ti (hasta 2 de sus 5 huecos salen de aquí: ponerTuyos, en taller.js).
// También lleva la cuenta de las peticiones de fondo del día (lecciones, lectura, fichas de palabras y esto): 5 entre todas.
import { db, guardar, modoDemo, norm } from './store.js';
import { hoyLocal } from './util.js';
import { sumarDias } from './frases.js';
import { palabras } from './repeticion.js';
import { comparar, fichas } from './silencio.js';
import { barajar, rellenar } from './lecciones.js';
import { LECCIONES, leccion, NADA } from './lecciones-datos.js';
import { foco, erroresPorTema } from './alumno.js';
import { completa, expandir } from './ejercicios.js';
import { seVe } from './huellas.js';
import { PREGUNTAS } from './examen-datos.js';
import { cargarLista, deLista } from './lista-palabras.js';
import { pedir } from './gemini.js';
import * as diag from './diag.js';

/** ¿Está encendido? Solo si la muestra leída a mano llegó a 95 buenos de 100 (plan/capturas-hi/fase-7c/muestra-generador.json). */
export const ACTIVO = true; // 98 de 102 el 2026-12-23. Medido sobre todo en A1 y A2; en B1, 8 ejercicios; en B2, ninguno: por eso ahí no se usa
export const DE_FONDO = 5; // peticiones de fondo al día, entre todas (fase 9A: antes 3)
const MIAS = 2; // las que gasta una tanda
export const DE_LECCIONES = 4; // las que pueden gastar las lecciones hechas para ti (taller.js)
const PARA_OTROS = 1; // la lectura y las fichas
export const HUECOS = 8;
export const FRASES = 6;
const MINIMO = 4; // con menos buenos, ese día no se usan
const GUARDA = 60;

// ---------- La cuenta del día ----------
/** «quien» quiere hacer una petición de fondo: devuelve si puede y, si puede, la apunta. */
export function pedirTurno(quien, hoy = hoyLocal(), activo = ACTIVO) {
  const a = db().ajustes;
  if (!a.fondo || a.fondo.dia !== hoy) a.fondo = { dia: hoy, n: 0, mias: 0, lecciones: 0, ultimo: (a.fondo || {}).ultimo || null };
  const f = a.fondo;
  if (f.n >= DE_FONDO) return false;
  if (quien === 'taller') {
    if ((f.lecciones || 0) >= DE_LECCIONES) return false;
    f.lecciones = (f.lecciones || 0) + 1;
  } else if (quien === 'generador') {
    if (f.mias >= MIAS) return false;
    f.mias++;
  } else {
    // Con el generador encendido queda una para los otros dos, por turnos: hoy uno y mañana el otro. Si al que le toca
    // lleva días sin usarla, no se le guarda el sitio.
    const u = f.ultimo;
    const van = f.n - f.mias - (f.lecciones || 0);
    if (van >= (activo ? PARA_OTROS : 3) || (activo && u && u.quien === quien && diasEntre(u.dia, hoy) <= 1)) return false;
    f.ultimo = { quien, dia: hoy };
  }
  f.n++;
  guardar();
  return true;
}

// ---------- Lo guardado ----------
const diasEntre = (f, hoy) => (f ? Math.round((new Date(`${hoy}T12:00:00`) - new Date(`${f}T12:00:00`)) / 864e5) : 99);
/** En B2 no se midió ningún ejercicio: ahí se practica solo con los de la app. */
const medido = (id) => !!leccion(id) && leccion(id).nivel !== 'B2';
const datos = () => {
  const d = db();
  const g = (d.generador = d.generador && typeof d.generador === 'object' ? d.generador : {});
  g.lista = Array.isArray(g.lista) ? g.lista : [];
  g.malos = Array.isArray(g.malos) ? g.malos : []; // los que quitaste: no se repiten
  return g;
};

// ---------- El encargo ----------
const FORMAS = [['+', 'an affirmative sentence'], ['?', 'a question'], ['-', 'a negative sentence'], ['+', 'an affirmative sentence about a man or a woman'], ['?', 'a question about other people'], ['+', 'an affirmative sentence about "we" or "they"'], ['-', 'a negative sentence about other people']];
const formaDe = (en) => (/\?$/.test(en) ? '?' : /n't\b|\b(?:not|never)\b/i.test(en) ? '-' : '+');
/** Las formas en las que esa estructura se ve de verdad, según los ejemplos de la app. */
const formasDe = (id) => {
  const c = completa(leccion(id));
  const van = new Set([...c.frases.map((f) => f.en), ...c.huecos.map((x) => rellenar(x.t, x.opciones[0]))].flatMap((en) => en.match(/[^.?!]+[.?!]/g) || []).filter((en) => seVe(id, plana(en))).map(formaDe));
  return FORMAS.filter(([f]) => van.has(f)).map(([, t]) => t);
};
const SITUACIONES = ['at work', 'with the family', 'at a store', 'in a restaurant', 'on a trip', 'at home', 'with a friend', 'at school', 'at the doctor', 'on the phone', 'in the street', 'on the weekend'];

/** Qué se pide hoy: 14 ejercicios, más de la mitad del foco y el resto de tus dos errores más recientes. */
export function encargo(hoy = hoyLocal()) {
  const d = db();
  const f = foco(hoy).id;
  const nivel = (d.perfil && d.perfil.nivel) || 'A1';
  const err = erroresPorTema();
  const otros = Object.entries(err).filter(([id, e]) => id !== f && medido(id) && diasEntre(e.ultima, hoy) <= 21).sort((a, b) => b[1].ultima.localeCompare(a[1].ultima) || b[1].veces - a[1].veces).slice(0, 2).map(([id]) => id);
  const reparte = (n) => Array.from({ length: n }, (_, i) => (otros.length && i % 5 >= 3 ? otros[Math.floor(i / 5) % otros.length] : f));
  const gustos = [...((d.aprendizaje || {}).temas || []).map((t) => t.tema), ...((d.perfil || {}).intereses || [])].filter(Boolean);
  const lugares = barajar([...SITUACIONES, ...gustos.slice(0, 6)], `lugar ${hoy}`);
  const formas = Object.fromEntries([f, ...otros].map((id) => [id, barajar(formasDe(id), `forma ${hoy}`)]));
  const plan = (tipo, n, k) => reparte(n).map((id, i) => ({ n: k + i + 1, tipo, id, forma: formas[id][i % formas[id].length], lugar: lugares[(k + i) % lugares.length] }));
  const pendientes = (d.vocabulario || []).filter((v) => v && v.en && !v.dominado && !/\s/.test(v.en)).slice(-20).map((v) => v.en);
  return { hoy, nivel, temas: [...new Set([f, ...otros])], errores: err, plan: [...plan('hueco', HUECOS, 0), ...plan('frase', FRASES, HUECOS)], palabras: barajar(pendientes, hoy).slice(0, 6) };
}

export const STR = { type: 'string' };
export const NUM = { type: 'integer' };
export const SI = { type: 'boolean' };
export const lista = (props) => ({ type: 'array', items: { type: 'object', properties: props, required: Object.keys(props) } });
export const objeto = (props) => ({ type: 'object', properties: props, required: Object.keys(props) });
const ESQUEMA_1 = objeto({
  huecos: lista({ n: NUM, frase: STR, buena: STR, mal1: STR, porque1: STR, mal2: STR, porque2: STR }),
  frases: lista({ n: NUM, es: STR, en: STR }),
});
const ESQUEMA_2 = objeto({
  huecos: lista({ n: NUM, a: SI, b: SI, c: SI, natural: SI }),
  frases: lista({ n: NUM, natural: SI, traducciones: { type: 'array', items: STR } }),
});
export const cuerpo = (sistema, pedido, esquema, temperature, thinkingLevel) => ({
  system_instruction: { parts: [{ text: sistema }] },
  contents: [{ role: 'user', parts: [{ text: JSON.stringify(pedido) }] }],
  generationConfig: { responseMimeType: 'application/json', responseJsonSchema: esquema, temperature, thinkingConfig: { thinkingLevel } },
});

/** Lo que la app ya sabe de una estructura: su regla, sus frases y tres huecos ya revisados, para que copie el estilo. */
function modeloDe(id, enc) {
  const l = leccion(id);
  const { huecos, frases } = completa(l);
  const conPorque = barajar(huecos.filter((x) => x.porques), `${id}${enc.hoy}`).slice(0, 4);
  const e = enc.errores[id];
  return {
    id,
    structure: l.estructura,
    warning: l.ojo,
    correct_sentences: frases.slice(0, 4).map((f) => f.en),
    model_gaps: conPorque.length
      ? conPorque.map((x) => ({ frase: x.t, buena: x.opciones[0], mal1: x.opciones[1], porque1: x.porques[x.opciones[1]], mal2: x.opciones[2], porque2: x.porques[x.opciones[2]] }))
      : huecos.slice(0, 4).map((x) => ({ frase: x.t, buena: x.opciones[0], mal1: x.opciones[1], mal2: x.opciones[2], explanation: x.porque })),
    ...(e ? { student_mistake: { said: e.ejemplo.dijiste, better: e.ejemplo.mejor } } : {}),
  };
}

export function cuerpoCrear(enc) {
  const sistema = [
    `You are an expert teacher of American English writing grammar exercises for ONE Spanish-speaking adult (Latin America) at CEFR level ${enc.nivel}. A wrong exercise does harm, so a simple and safe exercise is always better than a clever one.`,
    'You get "structures" (the grammar, with correct sentences and model exercises already checked by a teacher) and "plan": write exactly one exercise for each item of the plan, with its "n", about its structure "id", in the form it says. Its "situation" is only an idea for the topic: do not force it into the sentence.',
    'Every sentence must be something that a real person says in daily life, and it must make sense alone. Use the simple present only for habits and facts ("She works here", "every day"); for one action of now or today, a native says "She is making a mistake", never "She makes a mistake". Natural and simple first: if the form or the people in it do not fit, use another form. If you write two sentences, the second one must follow logically from the first one, as in a real conversation.',
    '',
    'GAPS ("huecos"):',
    '- "frase": natural American English, 4 to 14 words, normally one sentence, with exactly one gap written ___ in the place of the answer (never write the answer in "frase"). The gap must test the structure, not vocabulary. If more than one answer is possible, add a time word or a short second sentence that makes only one possible.',
    '- "buena": the only correct option. "mal1" and "mal2": two different mistakes that Spanish speakers really make with this structure, like in the model exercises. Each one must be UNGRAMMATICAL in that sentence. Before you write an option, put it in the gap and read the whole sentence: if a native speaker could say it with any meaning or tense (past instead of present, "can" instead of "should", "the" instead of "a"), it is not valid: change the option or the sentence. Watch the tense: "When did you finish?" and "When do you finish?" are both correct, so if two options are different tenses the sentence must say when (yesterday, last week, every day, right now). For example, "not" after a helper verb is correct ("I\'ve not seen it"), so it cannot be the wrong option; "Can you swim?" and "Do you swim?" are both correct too, and so are "in the store" and "at the store", or "his" and "her" when the sentence does not say whose.',
    '- "porque1" and "porque2": in Spanish, one short sentence (at most 13 words) that says what is wrong with THAT option in THAT sentence. Speak to the student with «tú». Put English words between « ». When the mistake is the same as in a model exercise, use the same explanation. It must be completely true; never invent a rule.',
    '- Do not copy the model sentences: other people, other verbs, other situations.',
    '',
    'TRANSLATIONS ("frases"):',
    '- "es": first write a sentence exactly as people in Latin America say it, 3 to 9 words, never a word-for-word copy of the English. "en": its translation in natural American English, 3 to 10 words, with the structure. Choose sentences with ONE obvious translation, and say in the Spanish who does it if it could be he or she («Ella…»).',
    '',
    `WORDS: only very common words that a student of level ${enc.nivel} knows. People: Ana, Luis, Leo, Sofia, my brother, my boss… No brands.`,
    enc.palabras.length ? `Use some of these words the student is learning, only where they are natural: ${enc.palabras.join(', ')}.` : '',
  ].filter((x) => x !== '').join('\n');
  return cuerpo(sistema, { structures: enc.temas.map((id) => modeloDe(id, enc)), plan: enc.plan.map((p) => ({ n: p.n, type: p.tipo === 'hueco' ? 'hueco' : 'frase', id: p.id, form: p.forma, situation: p.lugar })) }, ESQUEMA_1, 0.7, 'medium');
}

// ---------- Filtro 1: reglas ----------
export const plana = (t) => palabras(String(t).replace(/[’‘]/g, "'")).join(' ');
export const texto = (x) => String(x == null ? '' : x).replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
export const cuantas = (t) => t.split(/\s+/).filter(Boolean).length;
const PERSONAS = new Set('ana luis leo sofia carlos maria pedro juan laura diego marta elena mexico canada english spanish american i ok'.split(' '));
let delaApp = null; // { frases: Set, palabras: Set }

export function loDeLaApp() {
  if (delaApp) return delaApp;
  const frases = new Set();
  const van = new Set();
  for (const l of LECCIONES) {
    const c = completa(l);
    for (const t of [...c.huecos.map((x) => rellenar(x.t, x.opciones[0])), ...c.frases.flatMap((x) => x.vale)]) {
      const p = plana(t);
      frases.add(p);
      if (l.nivel < 'B2') for (const w of p.split(' ')) van.add(w);
    }
  }
  for (const [h, f] of Object.values(PREGUNTAS)) for (const t of [rellenar(h[0], h[1]), ...[].concat(f[1]).flatMap(expandir)]) frases.add(plana(t));
  return (delaApp = { frases, palabras: van });
}

/** ¿Es una palabra de tu nivel? Las 1.200 más usadas y sus formas, las de las lecciones, las tuyas, nombres y números. */
export function conocida(w, mias) {
  if (/^\d+$/.test(w) || PERSONAS.has(w) || mias.has(w) || loDeLaApp().palabras.has(w)) return true;
  const base = [w, w.replace(/s$/, ''), w.replace(/es$/, ''), w.replace(/ies$/, 'y'), w.replace(/ied$/, 'y'), w.replace(/ed$/, ''), w.replace(/d$/, ''), w.replace(/ing$/, ''), w.replace(/ing$/, 'e'), w.replace(/(.)\1(?:ed|ing|er|est)$/, '$1'), w.replace(/(?:er|est)$/, ''), w.replace(/(?:r|st)$/, ''), w.replace(/i(?:er|est)$/, 'y'), w.replace(/ly$/, '')];
  return base.some((b) => b.length > 1 && !!deLista(b));
}
/** Trampas conocidas: opciones «malas» que en inglés también valen y que al revisor se le pueden escapar. */
const AUX = /(?:\b(?:am|is|are|was|were|have|has|had|will|would|can|could|should|do|does|did)|'(?:m|s|re|ve|ll|d))\s*$/i;
const PARES = [['got', 'gotten'], ['learned', 'learnt'], ['dreamed', 'dreamt'], ['burned', 'burnt'], ['proved', 'proven'], ['showed', 'shown'], ['much', 'a lot'], ['that', 'which'], ['nobody', 'no one'], ['will', "'ll"], ['cannot', "can't"], ['many', 'a lot of'], ['much', 'a lot of'], ['for', 'about'], ['to', 'with'], ['say', 'tell'], ['a', 'one'], ['very', 'so'], ['very', 'too'], ['during', 'in']];
const MODAL = /^(?:can|could|will|would|should|may|might|must)(?:n't)?$|^(?:can't|won't)$/;
const HACE = /^(?:do|does|did)(?:n't)?$/;
const AHORA = /\b(?:right now|now|at the moment|look|listen|shh)\b/i;
const COSTUMBRE = /\b(?:every|always|usually|often|never|on \w+days)\b/i;
const CONTINUO = /^(?:(?:am|is|are)(?:n't| not)? |\S+'(?:m|s|re) )\w+ing\b/;
const NIEGA = /n't\b|\bnot\b/;
const sinNo = (x) => x.replace(/\b(?:do|does|did)(?: not|n't)\s*/g, '').replace(/n't\b| not\b/g, '').trim();
const CON_Y = /^(?:easy|heavy|happy|busy|early|pretty|funny|dirty|noisy)$/;
const silabas = (w) => (w === 'quiet' ? 2 : 0) || (w.replace(/e$/, '').match(/[aeiouy]+/g) || []).length;
// Palabras que casi siempre se pueden cambiar una por otra sin que la frase quede mal.
const FAMILIAS = ['can could will would should may might must ought need can\'t cannot couldn\'t won\'t wouldn\'t shouldn\'t', 'my your his her our their its', 'i you he she we they it', 'me you him her us them it', 'always usually often sometimes never rarely', 'this that', 'these those', 'some any', 'and but so because', 'before after', 'today tomorrow yesterday'].map((x) => new Set(x.split(' ')));
const IRREGULARES = new Set("did didn't was were wasn't weren't had went made got said saw came took gave found told left felt bought brought thought ate drank slept spoke wrote ran met paid lost won sold sent kept knew taught caught broke began forgot heard drove flew wore sang swam stood sat understood built spent woke rode grew fell chose stole hid rang held led hung swept drew threw could".split(' '));
const pasado = (w) => IRREGULARES.has(w) || /[^e]ed$/.test(w);
const AYUDA = /\b(?:did|do|does|will|can|could|should|would|must|to|have|has|had|be|is|are|am|was|were|never|ever|cannot|not)\b|n't\b|'(?:ll|ve|d|s|re|m)\b/i;
const DICE_PASADO = /\b(?:yesterday|last|ago|this morning|in (?:19|20)\d\d|when (?:i|he|she|we|they|you) (?:was|were))\b/i;
/** ¿Las dos opciones cambian solo el tiempo y la frase no dice cuándo? «When did/do you finish?»: valen las dos. */
function soloCambiaElTiempo(t, b, m) {
  if (AYUDA.test(t.split('___')[0].split(/[.?!;]/).pop())) return false; // «didn't ___»: ahí el verbo no lleva tiempo
  const [pb, pm] = [pasado(b), pasado(m)];
  if (pb === pm || /ing$|^(?:be|no|not|to|gotten|more|been)$/.test(m)) return false; // «I calling» no vale nunca
  return pb ? !DICE_PASADO.test(t) : !/\b(?:right now|since|yet|so far|ever)\b/i.test(t);
}
export function tambienVale(t, buena, malo) {
  const [antes, despues] = t.split('___');
  const [b, m] = [buena, malo].map((x) => x.toLowerCase());
  const [b1, m1] = [b.split(' ')[0], m.split(' ')[0]];
  if (b1 !== m1 && FAMILIAS.some((f) => f.has(b1) && f.has(m1))) return true;
  if (MODAL.test(b1) && HACE.test(m1) && !m.split(' ').some((w) => MODAL.test(w))) return true; // «Can you swim?» y «Do you swim?»
  if (NIEGA.test(b) !== NIEGA.test(m) && sinNo(b) === sinNo(m) && !/^not\b/.test(m)) return true; // «have to» y «don't have to»
  if (CONTINUO.test(b) && !/ing\b|^(?:am|is|are)(?:n't)?\b/.test(m) && !AHORA.test(t)) return true; // «I'm working» y «I work»
  if (CONTINUO.test(m) && !/ing\b/.test(b) && !pasado(b1) && !COSTUMBRE.test(t)) return true;
  if (/\bgoing to\b/.test(b + m) && /(?:^will|^won't|'ll)\b/.test(b1 + ' ' + m1)) return true;
  if ([b, m].sort().join() === 'at,in' && !/^\s*(?:the (?:morning|afternoon|evening|summer|winter)|night|noon|midnight|\d|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|january|february|march|april|may|june|july|august|september|october|november|december)\b/i.test(despues)) return true; // «in the store» y «at the store»
  if (m1 === 'the' && (/^an?$/.test(b1) || b === NADA)) return true; // «a dog» y «the dog», «music» y «the music»
  if (soloCambiaElTiempo(t, b1, m1)) return true;
  if (/\bthe\s*$/i.test(antes) && /est$|^(?:most|best|worst)\b/.test(b) && /er$|^(?:more|better|worse)\b/.test(m) && !/\bof all\b|\bin (?:the|my|this)\b|\bon (?:the|my|this)\b/i.test(t)) return true; // «the taller»
  if (/ed$/.test(b) && m === b.replace(/ed$/, 'ing') && /(?:\b(?:am|is|are|was|were|be|feels?|felt|gets?|got|looks?|looked)|n't|'(?:m|s|re))\b(?:\s+\w+){0,3}\s*$/i.test(antes) && !/^\s*(?:by|about|in|of|at|with|to|because|after|now)\b/i.test(despues) && !/[.?!]\s*\S/.test(t)) return true; // «he is bored» y «he is boring»
  if (m === 'not' && AUX.test(antes)) return true; // «I've not seen it»
  if (PARES.some((p) => p.includes(b) && p.includes(m))) return true;
  if (/\b(?:like|love|hate|prefer|start|begin)(?:s|d|ed)?\s*$/i.test(antes) && /ing$/.test(b) && /^to \w+$/.test(m) && !/ing$/.test(m)) return true; // «I like to read»
  const mas = m.match(/^more (\w+)$/);
  return !!mas && /er$/.test(b) && silabas(mas[1]) > 1 && !/er$/.test(mas[1]) && !CON_Y.test(mas[1]); // «more quiet», «more friendly»
}
/** «They make a reservation today»: para algo de hoy va «are making». */
export const presenteSuelto = (en) => /\b(?:today|tonight|tomorrow|right now|now)\b/i.test(en) && !AYUDA.test(en) && !palabras(en.toLowerCase()).some(pasado) && !/\b(?:want|need|like|love|hate|know|feel|think|let)s?\b/i.test(en);
export const parecida = (a, b) => {
  const A = new Set(a.split(' '));
  const B = new Set(b.split(' '));
  const c = [...A].filter((w) => B.has(w)).length;
  return c / (A.size + B.size - c) >= 0.75;
};

/** Pasa por las reglas lo que contestó Gemini. Devuelve los que valen y por qué se cae cada uno de los demás. */
/** A Gemini se le cuela alguna palabra en portugués («Depois de «didn't»…»). Lo que va entre «» es inglés y no cuenta. */
export const otroIdioma = (q) => /[ãõçêôâà]|(?:^|\s)(?:depois|você|com|em|um|uma|muito|quando|sem|isso|também|então|já|é|são|ele|ela|seu|sua)(?=[\s,.;:]|$)/i.test(q.replace(/«[^»]*»/g, '«»'));
export function filtro1(r, enc) {
  const g = datos();
  const mias = new Set((db().vocabulario || []).flatMap((v) => (v && v.en ? norm(v.en).split(' ') : [])));
  const buenos = [];
  const fuera = [];
  const usadas = [...g.lista.map((x) => plana(x.en)), ...g.malos];
  const por = new Map(enc.plan.map((p) => [`${p.tipo}${p.n}`, p]));
  const mira = (tipo, x) => {
    const p = por.get(`${tipo}${x && x.n}`);
    if (!p) return 'no corresponde a nada de lo pedido';
    por.delete(`${tipo}${x.n}`);
    let en = texto(x.en);
    const e = { tipo, tema: p.id };
    if (tipo === 'hueco') {
      let t = texto(x.frase).replace(/_{2,}/g, '___');
      const op = [x.buena, x.mal1, x.mal2].map((o) => texto(o) || NADA).map((o) => (/^\(?(?:nada|nothing|no word|∅|-)\)?$/i.test(o) ? NADA : o));
      if (!t.includes('___') && op[0] !== NADA) {
        // A veces escribe la frase entera y olvida el hueco: se pone donde está la respuesta, si sale una sola vez.
        const donde = new RegExp(`(^|[^\\w'])${op[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w'])`, 'gi');
        if ((t.match(donde) || []).length === 1) t = t.replace(donde, '$1___');
      }
      if (t.split('___').length !== 2) return 'no trae un solo hueco';
      if (new Set(op.map((o) => plana(o) || o)).size !== 3 || new Set(op.map((o) => o.toLowerCase().replace(/'/g, ''))).size !== 3) return 'opciones iguales';
      if (op.some((o) => cuantas(o) > 5 || /[()_/]/.test(o === NADA ? '' : o))) return 'opción mal escrita';
      if (op[0] === 'than' && op.some((o) => /^more /.test(o))) return 'opción que no pega con la frase'; // «richer more rich their…»
      if (op.slice(1).some((o) => tambienVale(t, op[0], o))) return 'la opción mala también vale';
      const pq = [texto(x.porque1), texto(x.porque2)].map((q) => (/[.!?]$/.test(q) ? q : `${q}.`));
      if (pq.some((q) => cuantas(q) < 3 || cuantas(q) > 16) || pq[0] === pq[1]) return 'explicación corta, larga o repetida';
      if (pq.some((q) => /\b(?:the|is not|because|option|sentence|wrong)\b(?![^«]*»)/i.test(q))) return 'explicación en inglés';
      if (pq.some(otroIdioma)) return 'explicación en otro idioma';
      en = rellenar(t, op[0]);
      Object.assign(e, { t, opciones: op, porques: pq });
    } else {
      e.es = texto(x.es);
      if (cuantas(e.es) < 2 || cuantas(e.es) > 12) return 'español corto o largo';
      if (otroIdioma(e.es)) return 'español en otro idioma';
    }
    if (/[_()[\]*/]/.test(en) || !/[.?!]$/.test(en) || !/^[A-Z"']/.test(en)) return 'mal escrita';
    if (cuantas(en) < 3 || cuantas(en) > 16) return 'corta o larga';
    const pl = plana(en);
    if (presenteSuelto(en)) return 'presente simple para algo de hoy';
    if (!seVe(p.id, pl)) return 'no se ve la estructura';
    if (loDeLaApp().frases.has(pl)) return 'repite una de la app o del examen';
    if ([...usadas, ...buenos.map((b) => plana(b.en))].some((u) => u === pl || parecida(u, pl))) return 'repite otra tuya';
    const raras = [...new Set(pl.split(' '))].filter((w) => !conocida(w, mias));
    if (raras.length > 1) return `palabras difíciles: ${raras.join(', ')}`;
    buenos.push({ ...e, en, n: x.n });
    return null;
  };
  for (const [tipo, xs] of [['hueco', r && r.huecos], ['frase', r && r.frases]])
    for (const x of Array.isArray(xs) ? xs : []) {
      const motivo = mira(tipo, x);
      if (motivo) fuera.push({ tipo, motivo, x });
    }
  return { buenos, fuera };
}

// ---------- Filtro 2: otra petición los resuelve sin ver la respuesta ----------
const mezcladas = (e) => barajar(e.opciones, `ver ${e.en}`);

export function cuerpoResolver(cand) {
  const sistema = [
    'You are a strict teacher of American English checking exercises written by someone else. Many of them are wrong, and your job is to find out which.',
    '"huecos": each item has a sentence with a gap ___ and three options (a, b, c). "(nada)" means that nothing goes in the gap. Put each option in the gap and judge it ON ITS OWN, as if the other two did not exist: true if the whole text is grammatically correct standard American English that a native speaker could say, with any meaning or tense; false if not. Be careful with time: if the sentence does not say when, "When did you finish?" and "When do you finish?" are both true, and so are "He works here" and "He worked here", or "Can you swim?" and "Do you swim?". There can be one, two, three or no correct options. "natural": read the whole text with the correct option: true only if it makes complete sense, its sentences go together, and Americans really say it that way in daily life; false if anything is odd, forced ("There is a good hotel for my brother."), contradictory, in the simple present for one action of today ("They make a reservation today."), or a better verb or preposition is usual.',
    '"frases": each item is a sentence in Latin American Spanish. "natural": true only if a Latin American would really say it exactly like that; false if it is odd, sounds translated from English or, in English, would be a strange thing to say. In "traducciones" give the 1 to 4 most natural translations into American English, the most natural first. Do not explain anything.',
    'Answer every item with its "n".',
  ].join('\n');
  const hs = cand.filter((e) => e.tipo === 'hueco');
  const fs = cand.filter((e) => e.tipo === 'frase');
  return cuerpo(sistema, { huecos: hs.map((e) => { const [a, b, c] = mezcladas(e); return { n: e.n, frase: e.t, a, b, c }; }), frases: fs.map((e) => ({ n: e.n, es: e.es })) }, ESQUEMA_2, 0, 'high');
}

export function filtro2(cand, r) {
  const buenos = [];
  const fuera = [];
  for (const e of cand) {
    const x = ((r && (e.tipo === 'hueco' ? r.huecos : r.frases)) || []).find((y) => y && y.n === e.n);
    let motivo = null;
    if (!x) motivo = 'sin respuesta';
    else if (!x.natural) motivo = 'no suena natural';
    else if (e.tipo === 'hueco') {
      const valen = mezcladas(e).filter((_, i) => x['abc'[i]]);
      if (valen.length !== 1 || valen[0] !== e.opciones[0]) motivo = `valen: ${valen.join(' + ') || 'ninguna'}`;
    } else {
      const otras = (Array.isArray(x.traducciones) ? x.traducciones : []).map(texto).filter(Boolean);
      if (!otras.some((t) => comparar(t, e.en).bien)) motivo = `la traduce distinto: ${otras.join(' / ')}`;
      else e.vale = [e.en, ...otras.filter((t) => !comparar(t, e.en).bien)].slice(0, 5);
    }
    if (motivo) fuera.push({ tipo: e.tipo, motivo, x: e });
    else buenos.push(e);
  }
  return { buenos, fuera };
}

// ---------- La tanda del día ----------
const enCharla = () => /^#\/(?:charla|leccion|reto|repaso|examen|ubicacion|resumen|escucha)/.test((globalThis.location && location.hash) || '');
let enMarcha = false;
const TE_FUISTE = new Set(['cancelado', 'red']);

export async function preguntar(body, ocupado = enCharla) {
  const ctrl = new AbortController();
  const mirar = () => ocupado() && ctrl.abort();
  globalThis.addEventListener && globalThis.addEventListener('hashchange', mirar);
  try {
    const { texto: t } = await pedir(body, { senal: ctrl.signal, limite: 60000, sinReintento: true }); // nadie está esperando
    return JSON.parse(t);
  } finally {
    globalThis.removeEventListener && globalThis.removeEventListener('hashchange', mirar);
  }
}

/**
 * Pide, filtra y guarda los de hoy. Si te vas a una charla a la mitad, lo ya escrito se revisa la próxima vez; si aún no había llegado
 * nada, se intenta otra vez con la petición que queda. aqui: la pantalla final de una lección, que ya no es practicar.
 */
export async function tanda({ hoy = hoyLocal(), activo = ACTIVO, aqui = null } = {}) {
  const ocupado = () => enCharla() && location.hash !== aqui;
  if (!activo || enMarcha || modoDemo() || navigator.onLine === false || ocupado()) return 0; // antes de mirar lo guardado: no deja nada escrito
  const g = datos();
  if (g.dia === hoy && !g.crudos) return 0;
  enMarcha = true;
  try {
    await cargarLista();
    if (!g.crudos) {
      if (!medido(foco(hoy).id)) return 0;
      const enc = encargo(hoy);
      if (!pedirTurno('generador', hoy, activo)) return 0;
      const escrito = await preguntar(cuerpoCrear(enc), ocupado);
      g.dia = hoy;
      guardar();
      const { buenos, fuera } = filtro1(escrito, enc);
      diag.registrar(`ejercicios para ti: ${buenos.length} pasan las reglas, ${fuera.length} no`);
      if (buenos.length < MINIMO) return 0;
      g.crudos = buenos;
      guardar();
    }
    // Si ayer quedaron escritos sin revisar (te fuiste a una charla o Google estaba saturado), hoy solo se revisan.
    if (ocupado() || !pedirTurno('generador', hoy, activo)) return 0;
    g.dia = hoy;
    const { buenos } = filtro2(g.crudos, await preguntar(cuerpoResolver(g.crudos), ocupado));
    g.crudos = null;
    if (buenos.length >= MINIMO) g.lista = [...g.lista, ...buenos.map(({ n, ...e }) => ({ ...e, id: `${hoy}-${e.tipo[0]}${n}`, dia: hoy }))].slice(-GUARDA);
    guardar();
    diag.registrar(`ejercicios para ti: ${buenos.length} buenos`);
    return buenos.length >= MINIMO ? buenos.length : 0;
  } catch (e) {
    diag.registrar('ejercicios para ti: hoy no salieron', { error: e });
    if (!TE_FUISTE.has(e && e.tipo)) (g.dia = hoy), guardar(); // si Google está saturado o se acabó el límite, no se insiste hasta mañana
    return 0;
  } finally {
    enMarcha = false;
  }
}

// ---------- En la práctica ----------
/**
 * Los tuyos que tocan: de una estructura o de cualquiera, los más nuevos primero. Lo que aciertas no vuelve; lo que fallas, sí.
 * en: quién los pide, 'silencio' o 'leccion'. El que hoy ya salió en un sitio no sale en el otro.
 */
export function pendientes({ hoy = hoyLocal(), tema = null, activo = ACTIVO, en = 'silencio' } = {}) {
  if (!activo) return [];
  const tocan = datos().lista.filter((e) => !e.hecho && (!e.vuelve || e.vuelve <= hoy) && !(e.salio && e.salio.dia === hoy && e.salio.en !== en) && leccion(e.tema) && (!tema || e.tema === tema));
  return barajar(tocan, hoy)
    .sort((a, b) => b.dia.localeCompare(a.dia))
    .map((e) => {
      const clave = `g.${e.id}`;
      const base = { clave, tema: e.tema, en: e.en, porque: leccion(e.tema).ojo, paraTi: true };
      if (e.tipo === 'hueco') return { ...base, tipo: 'hueco', t: e.t, buena: e.opciones[0], opciones: barajar(e.opciones, clave + hoy), completa: e.en, porques: { [e.opciones[1]]: e.porques[0], [e.opciones[2]]: e.porques[1] }, modo: 'elegir', seg: 14 };
      // Siempre con fichas: así no se te da por mala una traducción que también vale.
      const intrusas = completa(leccion(e.tema)).huecos.flatMap((x) => x.opciones.slice(1));
      return { ...base, tipo: 'frase', es: e.es, vale: e.vale, modo: 'fichas', fichas: fichas(e.en, barajar(intrusas, clave), clave + hoy), seg: 22 };
    });
}

/** Uno tuyo después de cada dos de la app: nunca más de 1 de cada 3. */
export function mezclar(dela, tuyos) {
  const out = [];
  const van = tuyos.slice();
  dela.forEach((e, i) => {
    out.push(e);
    if (i % 2 === 1 && van.length) out.push(van.shift());
  });
  return out;
}

/** Hoy ha salido ahí ('silencio' o 'leccion'). */
export function marcar(clave, en, hoy = hoyLocal()) {
  const e = datos().lista.find((x) => `g.${x.id}` === clave);
  if (e) (e.salio = { dia: hoy, en }), guardar();
}

export function anotar(clave, bien, hoy = hoyLocal()) {
  const e = datos().lista.find((x) => `g.${x.id}` === clave);
  if (!e) return;
  if (bien) e.hecho = hoy;
  else e.vuelve = sumarDias(hoy, 1);
  guardar();
}

/** «Este está mal»: se quita, no se repite, y si lo habías fallado ese error se borra. */
export function retirar(clave) {
  const g = datos();
  const e = g.lista.find((x) => `g.${x.id}` === clave);
  if (!e) return;
  g.lista = g.lista.filter((x) => x !== e);
  g.malos = [...g.malos, plana(e.en)].slice(-100);
  const d = db();
  d.errores = (d.errores || []).filter((x) => !(x.mejor === e.en && x.categoria === `lección «${leccion(e.tema).titulo}»`)); // la frase es solo suya
  guardar();
}
