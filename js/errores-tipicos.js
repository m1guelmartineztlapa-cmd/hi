// Fase 9A: los errores que un hispanohablante comete de verdad en cada estructura de A1, A2 y B1. Se carga al preparar una lección.
// Por qué existe: en el piloto, 7 de los 11 fallos eran explicaciones escritas por Gemini. Aquí el porqué lo escribió y revisó una
// persona; Gemini solo dice qué error es, y el código comprueba que la opción mala lo es de verdad antes de enseñarlo.
//   E[clave] = [porqué en español (14 palabras como mucho; {q} es la palabra buena y {n} la mala), regla que lo reconoce]
//   TIPICOS[estructura] = { clave: 'ejemplo con [mal|bien]' }, de 3 a 5 por estructura
// La regla compara la frase con la opción mala y la frase buena: x.n son las palabras que entran con la mala, x.q las que se pierden.
import { rellenar } from './lecciones.js';

// ---------- Verbos ----------
const IRREGULARES =
  'be was been,go went gone,have had had,do did done,see saw seen,eat ate eaten,take took taken,give gave given,write wrote written,drive drove driven,speak spoke spoken,break broke broken,choose chose chosen,forget forgot forgotten,get got gotten,drink drank drunk,sing sang sung,swim swam swum,begin began begun,ring rang rung,run ran run,come came come,become became become,know knew known,grow grew grown,throw threw thrown,fly flew flown,draw drew drawn,wear wore worn,steal stole stolen,wake woke woken,ride rode ridden,rise rose risen,hide hid hidden,bite bit bitten,fall fell fallen,buy bought bought,bring brought brought,think thought thought,teach taught taught,catch caught caught,fight fought fought,find found found,tell told told,say said said,sell sold sold,make made made,pay paid paid,leave left left,lose lost lost,meet met met,keep kept kept,sleep slept slept,feel felt felt,spend spent spent,send sent sent,build built built,lend lent lent,hear heard heard,hold held held,stand stood stood,understand understood understood,win won won,sit sat sat,shut shut shut,put put put,cut cut cut,cost cost cost,hit hit hit,hurt hurt hurt,let let let,read read read,set set set,lead led led,feed fed fed,mean meant meant,dream dreamed dreamed,show showed shown'
    .split(',').map((x) => x.split(' '));
const deBase = new Map(IRREGULARES.map((v) => [v[0], v]));
const lemaDe = new Map([['is', 'be'], ['am', 'be'], ['are', 'be'], ['were', 'be'], ['has', 'have'], ['does', 'do'], ['goes', 'go'], ...IRREGULARES.flatMap(([b, p, q]) => [[p, b], [q, b], [b, b]])]);
const PASADOS = new Set(IRREGULARES.filter(([b, p]) => b !== p).map((v) => v[1]).concat('were'));
const PARTICIPIOS = new Set(IRREGULARES.map((v) => v[2]));
const NO_ING = new Set('thing something anything nothing everything morning evening during king ring bring spring string sing wing wedding building ceiling'.split(' '));
const NO_ED = new Set('need feed speed bed red seed wed indeed hundred tired bored'.split(' '));
const NO_S = new Set('is was this his always us yes as its thus plus bus gas class glass dress boss kiss pass miss perhaps sometimes besides news'.split(' '));
const esIng = (w) => /ing$/.test(w) && !NO_ING.has(w);
const esPas = (w) => PASADOS.has(w) || (/ed$/.test(w) && !NO_ED.has(w));
const esPart = (w) => PARTICIPIOS.has(w) || /ed$/.test(w);
const esS = (w) => /s$/.test(w) && !NO_S.has(w);
/** Las formas base de las que puede venir una palabra: «studied» → study; «stopped» → stop; «goed» → go. */
function lemas(w) {
  const out = new Set([w]);
  if (lemaDe.has(w)) out.add(lemaDe.get(w));
  const pon = (x) => (out.add(x), out.add(`${x}e`), /(.)\1$/.test(x) && out.add(x.slice(0, -1)));
  if (/ies$|ied$/.test(w)) out.add(`${w.slice(0, -3)}y`);
  if (/es$/.test(w)) out.add(w.slice(0, -2));
  if (/s$/.test(w)) out.add(w.slice(0, -1));
  if (/ed$/.test(w)) (pon(w.slice(0, -2)), out.add(w.slice(0, -1)), lemaDe.has(w.slice(0, -2)) && out.add(lemaDe.get(w.slice(0, -2))));
  if (/ing$/.test(w)) pon(w.slice(0, -3));
  return out;
}
const mismoVerbo = (a, b) => { const B = lemas(b); return [...lemas(a)].some((x) => B.has(x)); };
const tercera = (v) => (v === 'have' ? 'has' : /[^aeiou]y$/.test(v) ? `${v.slice(0, -1)}ies` : /(?:s|x|z|ch|sh|o)$/.test(v) ? `${v}es` : `${v}s`);

// ---------- La frase, lista para comparar ----------
/** Minúsculas, contracciones abiertas y signos sueltos: «She doesn't go.» → «she does not go .» */
export const abrir = (t) =>
  ` ${String(t).toLowerCase().replace(/[’‘]/g, "'")
    .replace(/\bcan't\b/g, 'can not').replace(/\bcannot\b/g, 'can not').replace(/\bwon't\b/g, 'will not').replace(/n't\b/g, ' not')
    .replace(/\bi'm\b/g, 'i am').replace(/'re\b/g, ' are').replace(/'ve\b/g, ' have').replace(/'ll\b/g, ' will').replace(/'d\b/g, ' would')
    .replace(/'s\b/g, " 's").replace(/([.,!?;:])/g, ' $1 ').replace(/\s+/g, ' ').trim()} `;
const sueltas = (t) => t.trim().split(' ').filter((w) => /[a-z0-9]/.test(w));
const menos = (a, b) => { const r = b.slice(); return a.filter((w) => { const i = r.indexOf(w); if (i < 0) return true; r.splice(i, 1); return false; }); };
export function comparacion(t, buena, mala) {
  const [bienCruda, cruda] = [rellenar(t, buena), rellenar(t, mala)];
  const [bien, mal] = [abrir(bienCruda), abrir(cruda)];
  const [B, M] = [sueltas(bien), sueltas(mal)];
  return { bien, mal, n: menos(M, B), q: menos(B, M), cruda: cruda.toLowerCase().replace(/[’‘]/g, "'") };
}

// ---------- Piezas de las reglas ----------
const L = (t) => new Set(t.split(' '));
const SER = L("am is are 's be"), ERA = L('was were'), HACE = L('do does'), TENER = L('have has'), PRON = L('i you he she it we they');
const POSE = L('my your his her our their its'), OBJ = L('me him her us them'), PART = L('out up down away off back on over in');
const uno = (n, q) => (x) => x.n.length === 1 && x.q.length === 1 && n.has(x.n[0]) && q.has(x.q[0]);
const sobra = (n) => (x) => !x.q.length && !!x.n.length && x.n.every((w) => n.has(w));
const falta = (q) => (x) => !x.n.length && !!x.q.length && x.q.every((w) => q.has(w));
const orden = (x) => !x.n.length && !x.q.length && x.mal !== x.bien;
/** Las mismas palabras, con una fuera de sitio: { va: la que en la buena estaba ahí, viene: la que se puso en su lugar }. */
const movida = (x) => {
  const [B, M] = [x.bien.trim().split(' '), x.mal.trim().split(' ')];
  const i = B.findIndex((w, k) => w !== M[k]);
  return orden(x) && i >= 0 ? { va: B[i], viene: M[i] } : { va: '', viene: '' };
};
const AUXILIAR = L('am is are was were do does did can will should would have has could'), FRECUENCIA = L('always usually often sometimes never rarely');
const NO_VERBO = L('the a an my your his her our their i you he she it we they this that where what when who how why time much many');
const pregunta = (x) => / \? /.test(x.bien) && !/ not /.test(x.bien);
const hay = (r) => (x) => r.test(x.mal);
const era = (r) => (x) => r.test(x.bien);
const y = (...f) => (x) => f.every((g) => g(x));
const o = (...f) => (x) => f.some((g) => g(x));
/** Solo cambia la forma de un verbo, y se cumple f(mala, buena). */
const forma = (f = () => true) => (x) => x.n.length === 1 && x.q.length === 1 && x.n[0] !== x.q[0] && mismoVerbo(x.n[0], x.q[0]) && f(x.n[0], x.q[0]);
/** La palabra mala va detrás de eso (con hasta `h` palabras en medio). */
const tras = (r, h = 3) => (x) => new RegExp(` (?:${r})(?: [a-z']+){0,${h}} ${x.n[x.n.length - 1]} `).test(x.mal);
const otraForma = (r, h) => y(forma((n) => !SER.has(n)), tras(r, h));
/** Entra «to» donde no va (con el mismo verbo detrás o cambiado). */
const conTo = (r) => (x) => x.n.includes('to') && x.n.length <= 2 && new RegExp(` (?:${r})(?: not| [a-z']+)? to `).test(x.mal);
/** La palabra que cambia lleva «not» justo detrás: «doesn't», «wasn't». */
const negada = (x) => x.mal.includes(` ${x.n[0]} not `);
const sinNot = (x) => !negada(x);
/** Lo que cambia es un verbo, no una cosa: «every [days|day]» no cuenta. */
const esVerbo = (x) => x.n[0] !== 'sometime' && !new RegExp(` (?:every|each|an?|the|my|your|his|her|our|their|these|those|one|two|three|many|much|some|any|of|in|on|at|for) ${x.n[0]} `).test(x.mal);
/** Una es el plural de la otra: bag y bags, child y children, water y waters. */
const RAROS = { children: 'child', people: 'person', men: 'man', women: 'woman', feet: 'foot' };
const CUENTA = (a, b) => [`${a}s`, `${a}es`, a.replace(/y$/, 'ies')].includes(b) || [`${b}s`, `${b}es`, b.replace(/y$/, 'ies')].includes(a) || RAROS[a] === b || RAROS[b] === a || a === `${b}s`;
const NEG = /\b(?:not|never|nobody|nothing|nowhere|no one|no)\b/g;
const cuantasNegaciones = (t) => (t.match(NEG) || []).length;
const HORA = '(?:\\d|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|noon|midnight)';
const DIA = '(?:(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|weekend)s?|the weekend|my birthday|christmas day|new year|the \\d|(?:january|february|march|april|may|june|july|august|september|october|november|december) \\d)';
const MES = '(?:january|february|march|april|may|june|july|august|september|october|november|december|(?:19|20)\\d\\d|(?:the )?(?:summer|winter|spring|fall))';
const EMO = /^(?:bor|excit|interest|tir|surpris|scar|confus|relax|disappoint|frustrat|annoy|exhaust|amaz|embarrass|stress|shock|fascinat|terrif|worr)/;

export const E = {
  // to be
  'falta-be': ['Falta el verbo «to be»: en inglés nunca se quita.', falta(L("am is are 's was were be"))],
  'be-persona': ['«I» va con «am»; he, she, it, con «is»; los demás, con «are».', (x) => uno(L("am is are 's"), L("am is are 's"))(x) && !/^(?:'s is|is 's)$/.test(`${x.n[0]} ${x.q[0]}`)],
  'be-sin-conjugar': ['«Be» aquí cambia según la persona: «am», «is» o «are».', uno(L('be'), L("am is are 's"))],
  'have-por-be': ['En inglés esto no se «tiene»: se dice con «to be».', uno(TENER, L("am is are 's was were"))],
  'do-por-be': ['Aquí el verbo es «to be»: no se usa «do».', uno(L('do does'), L("am is are 's"))],
  'be-por-do': ['Con un verbo normal se usa «do» o «does», no «to be».', uno(L('am is are'), HACE)],
  'sobra-be': ['Sobra «to be»: el verbo ya va solo.', o(sobra(L('am is are')), (x) => x.n.length === 2 && x.q.length === 1 && SER.has(x.n[0]) && !esIng(x.n[1]) && mismoVerbo(x.n[1], x.q[0]))],
  'me-por-my': ['«Me» es «a mí»; para decir «mi» se usa «my».', uno(L('me'), L('my'))],
  'me-por-i': ['«Me» no puede hacer la acción: se dice «I».', (x) => x.n.length === 1 && x.n[0] === 'me' && x.q.includes('i')],
  'years-solo': ['Se dice solo el número, o el número con «years old».', y(era(/ years old /), (x) => !/ years old /.test(x.mal))],
  'falta-a': ['Con una sola persona o cosa va «a» o «an» delante.', falta(L('a an'))],
  'a-por-an': ['Ante sonido de vocal va «an», no «a».', uno(L('a'), L('an'))],
  'an-por-a': ['Ante sonido de consonante va «a», no «an».', uno(L('an'), L('a'))],
  'falta-sujeto': ['En inglés la persona no se quita: falta «{q}».', falta(PRON)],
  'of-por-from': ['El lugar de donde eres va con «from», no con «of» ni «in».', uno(L('of in at to'), L('from'))],
  'corta-contraida': ['En la respuesta corta con «yes» no se contrae: «Yes, I am».', (x) => /\byes, (?:i'm|he's|she's|it's|we're|they're|you're)\s*(?:[.!]|$)/.test(x.cruda)],
  'orden-pregunta': ['En la pregunta, el verbo de apoyo va antes de la persona.', y(era(/ \? /), (x) => AUXILIAR.has(movida(x).va) && !AUXILIAR.has(movida(x).viene))],
  'orden-not': ['«Not» va después de «am», «is» o «are».', y(orden, hay(/ not (?:am|is|are) /))],
  // posesivos y artículos
  'pronombre-por-posesivo': ['Delante de una cosa va el posesivo: «my», «your», «his», «her».', uno(L('i me mine you yours he him she hers we us ours they them theirs'), POSE)],
  'plural-this': ['Con una sola cosa va «this» o «that».', uno(L('these those'), L('this that'))],
  'the-con-posesivo': ['Con un posesivo no va «the»: sobra.', y(sobra(L('the')), hay(/ the (?:my|your|his|her|our|their) /))],
  // presente
  'sobra-s': ['Con I, you, we y they el verbo va sin «-s».', y(forma((n, q) => tercera(q) === n), esVerbo, (x) => !/ (?:does|do|did|not|can|will) /.test(x.mal))],
  'falta-s': ['Con he, she o it el verbo lleva «-s»: «{q}».', y(forma((n, q) => tercera(n) === q), esVerbo)],
  's-mal-escrita': ['Así no se escribe: con he, she o it es «{q}».', y(forma((n, q) => n !== q && (n === 'haves' || (esS(n) && esS(q)) || q === 'has') && n !== 'have'))],
  'ing-suelto': ['La forma con «-ing» necesita «to be» delante.', y(forma((n, q) => esIng(n) && !esIng(q)), (x) => !new RegExp(` (?:am|is|are|'s|was|were|be|been)(?: not| [a-z']+)? ${x.n[0]} `).test(x.mal))],
  'sobra-to': ['Sobra «to»: el verbo va solo.', sobra(L('to'))],
  'no-por-dont': ['Para negar un verbo va «don\'t», no «no» ni «not» solo.', (x) => x.q.includes('do') && !/ do(?:es)? /.test(x.mal) && (/ no /.test(x.mal) || / not /.test(x.mal)) && !x.n.some((w) => SER.has(w))],
  'doesnt-por-dont': ['Con I, you, we y they va «don\'t», no «doesn\'t».', y(uno(L('does'), L('do')), negada)],
  'base-tras-dont': ['Después de «don\'t» el verbo va en su forma base: «{q}».', otraForma('do not')],
  'to-tras-dont': ['Después de «don\'t» el verbo va sin «to».', conTo('do not')],
  'dont-por-doesnt': ['Con he, she o it va «doesn\'t», no «don\'t».', y(uno(L('do'), L('does')), negada)],
  'base-tras-doesnt': ['Después de «doesn\'t» el verbo va en su forma base: «{q}».', otraForma('does not')],
  'no-por-doesnt': ['Para negar con he, she o it va «doesn\'t».', (x) => x.q.includes('does') && !/ do(?:es)? /.test(x.mal) && / no(?:t)? /.test(x.mal) && !x.n.some((w) => SER.has(w))],
  'does-por-do': ['Con I, you, we y they se pregunta con «do».', y(uno(L('does'), L('do')), sinNot)],
  'do-por-does': ['Con he, she o it se pregunta con «does».', y(uno(L('do'), L('does')), sinNot)],
  'falta-do': ['Falta «do» antes de la persona.', y(pregunta, falta(L('do')))],
  'falta-does': ['Falta «does» antes de la persona.', y(pregunta, o(falta(L('does')), (x) => x.q.length === 2 && x.q.includes('does') && x.n.length === 1 && esS(x.n[0]) && x.q.some((w) => tercera(w) === x.n[0])))],
  'base-tras-do': ['Con «do» delante, el verbo va en su forma base: «{q}».', y(otraForma('do'), (x) => !/ do not /.test(x.mal))],
  'base-tras-does': ['Con «does» delante, el verbo va en su forma base: «{q}».', y(otraForma('does'), (x) => !/ does not /.test(x.mal))],
  'corta-do': ['La respuesta corta repite «do», no el otro verbo.', y(era(/ (?:yes|no) , (?:i|you|we|they|[a-z]+ [a-z]+) do (?:not )?[.!]/), (x) => x.q[0] === 'do' && x.n.length === 1 && !HACE.has(x.n[0]) && !SER.has(x.n[0]))],
  'corta-does': ['La respuesta corta repite «does», no el otro verbo.', y(era(/ (?:yes|no) , (?:he|she|it) does (?:not )?[.!]/), (x) => x.q[0] === 'does' && x.n.length === 1 && !HACE.has(x.n[0]) && !SER.has(x.n[0]))],
  'have-por-there': ['«Hay» se dice «there is» o «there are», no «have».', (x) => x.n.some((w) => TENER.has(w)) && / there (?:is|are|'s|was|were) | (?:is|are) there /.test(x.bien)],
  'there-varias': ['Con varias personas o cosas va «there are».', y(uno(L("is 's"), L('are')), era(/ there | there /))],
  'there-una': ['Con una sola cosa, o con algo que no se cuenta, va «there is».', y(uno(L('are'), L("is 's")), era(/ there /))],
  'falta-there': ['Falta «there»: «is» o «are» solos no significan «hay».', falta(L('there'))],
  'people-s': ['«People» ya es plural: no lleva «-s».', uno(L('peoples'), L('people'))],
  'orden-frecuencia': ['Esta palabra va antes del verbo, pero después de «to be».', (x) => FRECUENCIA.has(movida(x).va) || FRECUENCIA.has(movida(x).viene)],
  'doble-negacion': ['«Never» ya niega: no lleva otra negación.', y(hay(/ never /), (x) => cuantasNegaciones(x.mal) > cuantasNegaciones(x.bien) && cuantasNegaciones(x.mal) > 1)],
  'in-por-at': ['La hora va con «at».', y(uno(L('in on to'), L('at')), era(new RegExp(` at ${HORA}`)))],
  // can y los demás modales
  'to-tras-can': ['Después de «can» el verbo va sin «to».', conTo('can|can not')],
  'base-tras-can': ['Después de «can» el verbo va en su forma base: «{q}».', otraForma('can(?: not)?')],
  'cans': ['«Can» no cambia: nunca lleva «-s».', hay(/ cans /)],
  'do-con-can': ['«Can» pregunta y niega solo, sin «do».', (x) => x.n.some((w) => HACE.has(w)) && / can /.test(x.mal)],
  'no-por-cant': ['Para negar va «can\'t», no «no can».', y(hay(/ (?:no|not) can /), (x) => !/ do(?:es)? not can /.test(x.mal))],
  // lo de ahora
  'base-por-ing': ['Después de «to be», la acción en marcha va con «-ing»: «{q}».', y(forma((n, q) => esIng(q) && !esIng(n)), tras("am|is|are|'s|was|were", 3))],
  'simple-por-ahora': ['Para lo que pasa ahora mismo va «to be» y «-ing».', (x) => x.q.some((w) => SER.has(w)) && x.q.some(esIng) && x.n.length === 1 && !esIng(x.n[0])],
  'base-tras-gustar': ['Después de «like», «love», «hate» o «enjoy» va «-ing»: «{q}».', y(forma((n, q) => esIng(q) && !esIng(n)), tras('(?:like|love|hate|enjoy)s?(?: not)?', 1))],
  'to-tras-enjoy': ['Después de «enjoy» va «-ing», nunca «to».', y(hay(/ enjoy(?:s|ed)? to /), (x) => x.n.includes('to'))],
  // cantidades y fechas
  'many-por-much': ['Lo que no se cuenta, como agua o dinero, va con «much».', uno(L('many'), L('much'))],
  'much-por-many': ['Lo que se cuenta, como personas o días, va con «many».', uno(L('much'), L('many'))],
  'cantidad-numero': ['Con «many» va el plural; con «much», la palabra sin «-s».', (x) => x.n.length === 1 && x.q.length === 1 && !!CUENTA(x.n[0], x.q[0]) && !HACE.has(x.n[0]) && !SER.has(x.n[0]) && / (?:much|many) /.test(x.bien)],
  'sobra-of': ['Detrás de «much» o «many» la cosa va directa, sin «of».', y(sobra(L('of')), hay(/ (?:much|many) of /))],
  'cost-por-be': ['El precio se pregunta «how much is» o «how much are».', uno(L('cost costs'), L('is are'))],
  'dia-con-on': ['Los días y las fechas van con «on».', y(uno(L('in at'), L('on')), era(new RegExp(` on ${DIA}`)))],
  'hora-con-at': ['Las horas van con «at».', y(uno(L('in on'), L('at')), era(new RegExp(` at ${HORA}`)))],
  'mes-con-in': ['Los meses, los años y las estaciones van con «in».', y(uno(L('on at'), L('in')), era(new RegExp(` in ${MES}`)))],
  'at-night': ['«Por la noche» se dice «at night», sin «the».', y(era(/ at night /), (x) => !/ at night /.test(x.mal))],
  'in-the-morning': ['Con morning, afternoon y evening se dice «in the».', y(era(/ in the (?:morning|afternoon|evening) /), (x) => !/ in the (?:morning|afternoon|evening) /.test(x.mal))],
  // pasado
  'was-were': ['I, he, she, it: «was»; you, we, they: «were».', uno(ERA, ERA)],
  'presente-por-was': ['Habla del pasado: va «was» o «were».', uno(L("am is are 's"), ERA)],
  'did-por-was': ['«Did» necesita otro verbo; aquí va «was» o «were».', uno(L('did do does'), ERA)],
  'base-por-pasado': ['Ya pasó: el verbo va en pasado, «{q}».', y(forma((n, q) => esPas(q) && !esPas(n) && !esIng(n) && !esPart(n)), (x) => !/ did /.test(x.mal) && !(x.n[0] !== 'have' && / (?:have|has|had) /.test(x.mal)))],
  'did-mas-pasado': ['Sobra «did»: el pasado ya está en el verbo.', y(sobra(L('did')), (x) => / did (?!not )[a-z]+ /.test(x.mal))],
  'was-mas-verbo': ['Sobra «was»: el pasado va en el propio verbo.', (x) => x.n.some((w) => ERA.has(w)) && !x.n.some(esIng) && !x.q.some((w) => SER.has(w) || ERA.has(w)) && (!x.q.length || esPas(x.q[0]))],
  'ed-mal-escrita': ['Así no se escribe: es «{q}».', forma((n, q) => /ed$/.test(n) && /ed$/.test(q))],
  'regularizado': ['Es irregular: no lleva «-ed»; se dice «{q}».', forma((n, q) => /ed$/.test(n) && !/ed$/.test(q) && (PASADOS.has(q) || PARTICIPIOS.has(q)))],
  'participio-por-pasado': ['«{n}» necesita «have»; el pasado solo es «{q}».', y(forma((n, q) => PARTICIPIOS.has(n) && !PASADOS.has(n) && PASADOS.has(q)), (x) => !/ (?:have|has|had) /.test(x.mal))],
  'base-tras-didnt': ['Con «didn\'t» el verbo va en su forma base: «{q}».', otraForma('did not')],
  'no-por-didnt': ['Para negar en pasado va «didn\'t», no «no» ni «not» solo.', (x) => x.q.includes('did') && !/ d(?:o|oes|id) /.test(x.mal) && / no(?:t)? /.test(x.mal) && !x.n.some((w) => SER.has(w) || ERA.has(w))],
  'dont-por-didnt': ['Ya pasó: se niega con «didn\'t», no con «don\'t».', y(uno(HACE, L('did')), negada)],
  'wasnt-por-didnt': ['Con un verbo normal se niega con «didn\'t», no con «wasn\'t».', y(uno(L('was were am is are'), L('did')), negada)],
  'to-tras-didnt': ['Después de «didn\'t» el verbo va sin «to».', conTo('did not')],
  'base-tras-did': ['«Did» ya marca el pasado: el verbo va en forma base, «{q}».', y(otraForma('did', 4), (x) => !/ did not /.test(x.mal))],
  'do-por-did': ['Ya pasó: se pregunta y se responde con «did».', y(uno(HACE, L('did')), sinNot)],
  'was-por-did': ['Con un verbo normal se usa «did», no «was» ni «were».', y(uno(L('was were are is'), L('did')), sinNot)],
  'falta-did': ['Falta «did» antes de la persona.', y(pregunta, o(falta(L('did')), (x) => x.q.length === 2 && x.q.includes('did') && x.n.length === 1 && esPas(x.n[0]) && x.q.some((w) => w !== 'did' && mismoVerbo(w, x.n[0]))))],
  'corta-did': ['La respuesta corta repite «did», no el otro verbo.', y(era(/ (?:yes|no) , [a-z]+(?: [a-z]+)? did (?:not )?[.!]/), (x) => x.q[0] === 'did' && x.n.length === 1 && !HACE.has(x.n[0]) && !ERA.has(x.n[0]))],
  // futuro y consejos
  'falta-to-going': ['Falta «to»: se dice «going to» y después el verbo.', y(falta(L('to')), era(/ going to /))],
  'base-tras-goingto': ['Después de «going to» el verbo va en su forma base: «{q}».', otraForma('going to', 0)],
  'to-tras-will': ['Después de «will» el verbo va sin «to».', conTo('will|will not')],
  'base-tras-will': ['Después de «will» el verbo va en su forma base: «{q}».', otraForma('will(?: not)?')],
  'falta-will': ['Falta «will»: así se decide, se ofrece o se promete.', falta(L('will'))],
  'dont-por-wont': ['Con «will» se niega con «won\'t», no con «don\'t».', y(uno(L('do does am is are'), L('will')), negada)],
  'be-por-will': ['Delante de este verbo va «will», no «to be».', y(uno(L("am is are 's"), L('will')), sinNot)],
  'to-tras-should': ['Después de «should» el verbo va sin «to».', conTo('should|should not')],
  'base-tras-should': ['Después de «should» el verbo va en su forma base: «{q}».', otraForma('should(?: not)?')],
  'shoulds': ['«Should» no cambia: nunca lleva «-s».', hay(/ shoulds /)],
  'do-con-should': ['«Should» pregunta y niega solo, sin «do».', (x) => x.n.some((w) => HACE.has(w)) && / should /.test(x.mal)],
  'no-por-shouldnt': ['Para negar va «shouldn\'t», no «no should».', y(hay(/ (?:no|not) should /), (x) => !/ do(?:es)? not should /.test(x.mal))],
  // comparar
  'irregular-better': ['Es irregular: «good» pasa a «better» y «bad», a «worse».', (x) => x.q.length === 1 && /^(?:better|worse)$/.test(x.q[0]) && x.n.some((w) => /^(?:good|gooder|bad|badder|well)$/.test(w))],
  'more-corto': ['Adjetivo corto: lleva «-er», no «more».', (x) => x.n.includes('more') && x.n.length === 2 && x.q.length === 1 && /er$/.test(x.q[0]) && !/^better$/.test(x.q[0])],
  'that-por-than': ['Para comparar va «than», no «that», «as» ni «of».', uno(L('that of as then from'), L('than'))],
  'est-por-er': ['Con «than» va la forma con «-er», no con «-est».', (x) => x.n.length === 1 && x.q.length === 1 && /(?:est|best|worst)$/.test(x.n[0]) && /(?:er|worse)$/.test(x.q[0])],
  'doble-more': ['Sobra «more»: la forma con «-er» ya compara.', (x) => (/ more (?:better|worse|[a-z]+er) /.test(x.mal)) && !/ more (?:better|worse|[a-z]+er) /.test(x.bien)],
  'er-largo': ['Adjetivo largo: va con «more», sin «-er».', (x) => x.q.includes('more') && x.q.length === 2 && x.n.length === 1 && /er$/.test(x.n[0])],
  'most-por-more': ['Para comparar dos cosas va «more», no «most».', uno(L('most'), L('more'))],
  'falta-more': ['Falta «more» antes del adjetivo largo.', falta(L('more'))],
  'falta-the': ['Para decir «el más» hace falta «the».', falta(L('the'))],
  'irregular-best': ['Es irregular: se dice «the best» o «the worst».', (x) => x.q.some((w) => /^(?:best|worst)$/.test(w)) && x.n.some((w) => /^(?:good|goodest|bad|baddest|well)$/.test(w))],
  'most-corto': ['Adjetivo corto: lleva «-est», no «most».', (x) => x.n.includes('most') && x.q.length === 1 && /est$/.test(x.q[0]) && x.q[0] !== 'best'],
  'er-por-est': ['Para «el más» de todos va «{q}», no «{n}».', (x) => x.n.length === 1 && x.q.length === 1 && /(?:er|more|worse)$/.test(x.n[0]) && /(?:est|most|worst)$/.test(x.q[0])],
  'est-largo': ['Adjetivo largo: va con «most», sin «-est».', (x) => x.q.includes('most') && x.q.length === 2 && x.n.length === 1 && /est$/.test(x.n[0])],
  // disculparte, pedir, obligar
  'base-tras-for': ['Después de «for» el verbo va con «-ing»: «{q}».', (x) => x.q.length === 1 && esIng(x.q[0]) && x.n.length <= 2 && x.n.length > 0 && x.n.every((w) => w === 'to' || (mismoVerbo(w, x.q[0]) && !esIng(w))) && / for /.test(x.mal)],
  'by-por-for': ['La razón de la disculpa va con «for».', uno(L('by to of from'), L('for'))],
  'falta-to-obligacion': ['La obligación es «have to» y después el verbo.', o(y(falta(L('to')), era(/ (?:have|has|had) to /)), y(uno(L('that for of'), L('to')), era(/ (?:have|has|had) to /)))],
  'have-persona': ['Con he, she o it va «has»; con los demás, «have».', y(uno(L('have has haves'), TENER), (x) => !/ (?:do|does|did|will|not|to) (?:[a-z]+ ){0,2}(?:has|have|haves) /.test(x.mal))],
  'has-tras-does': ['Después de «do», «does» o «doesn\'t» va siempre «have».', y(uno(L('has haves having had'), L('have')), hay(/ (?:does|do) (?:[a-z]+ ){0,2}(?:has|haves|having|had) /))],
  'base-tras-haveto': ['Después de «have to» el verbo va en su forma base: «{q}».', otraForma('(?:have|has|had) to', 0)],
  'have-not-to': ['Se niega con «don\'t» o «doesn\'t»: «don\'t have to».', (x) => / (?:do|does) not have to /.test(x.bien) && / (?:no|not) have to | (?:have|has) not to | not has to /.test(x.mal) && !/ (?:do|does) not have to /.test(x.mal)],
  'participio-tras-have': ['Después de «have» o «has» va el participio: «{q}».', o(uno(L('go went'), L('been')), y(forma((n, q) => esPart(q) && !(PARTICIPIOS.has(n) || (/ed$/.test(n) && /ed$/.test(q)))), tras("have|has|'s", 4)))],
  'did-por-have': ['Aquí va «have» o «has», no «do» ni «did».', uno(L('did do does'), TENER)],
  'be-por-have': ['Aquí el verbo de apoyo es «have», no «to be».', uno(L('am is are was were'), TENER)],
  'have-has': ['Con he, she o it va «has»; con los demás, «have».', uno(TENER, TENER)],
  'falta-have': ['Falta «have» o «has» antes del participio.', falta(L('have has'))],
  'for-tiempo': ['Con la cantidad de tiempo va «for».', uno(L('since during from in'), L('for'))],
  'since-momento': ['Con el momento en que empezó va «since».', uno(L('for from in at during'), L('since'))],
  'presente-por-perfecto': ['Empezó antes y sigue: va «have» o «has» y el participio.', (x) => x.q.length === 2 && x.q.some((w) => TENER.has(w)) && x.n.length > 0 && !x.n.some((w) => TENER.has(w)) && x.n.some((w) => x.q.some((v) => mismoVerbo(w, v))) && !x.n.some((w) => esPas(w) && !ERA.has(w))],
  'falta-to-like': ['Después de «would like» el verbo lleva «to».', (x) => / would (?:[a-z]+ )?like to /.test(x.bien) && !/ would (?:[a-z]+ )?like to /.test(x.mal) && x.q.includes('to')],
  'be-por-would': ['Con «like», para pedir u ofrecer va «would», no «to be».', uno(L("am is are 's"), L('would'))],
  'like-tras-would': ['Después de «would» va «like», sin cambios.', y(uno(L('likes liked liking'), L('like')), hay(/ would /))],
  'to-tras-would': ['Se dice «would like», sin «to» en medio.', hay(/ would (?:[a-z]+ )?to like /)],
  // -ed y -ing; do y make
  'ing-por-ed': ['Lo que siente la persona va con «-ed»: «{q}».', forma((n, q) => esIng(n) && /ed$/.test(q) && EMO.test(q))],
  'ed-por-ing': ['Lo que causa esa sensación va con «-ing»: «{q}».', forma((n, q) => /ed$/.test(n) && esIng(q) && EMO.test(q))],
  'verbo-por-adjetivo': ['«{n}» es el verbo; aquí va el adjetivo «{q}».', forma((n, q) => EMO.test(q) && /(?:ed|ing)$/.test(q) && !/(?:ed|ing)$/.test(n))],
  'do-por-make': ['Crear, preparar o decidir algo va con «make».', (x) => x.n.length === 1 && x.q.length === 1 && lemas(x.n[0]).has('do') && lemas(x.q[0]).has('make')],
  'make-por-do': ['Las tareas y las actividades van con «do».', (x) => x.n.length === 1 && x.q.length === 1 && lemas(x.n[0]).has('make') && lemas(x.q[0]).has('do')],
  // B1
  'accion-corta': ['La acción que interrumpe va en pasado simple: «{q}».', y(forma((n, q) => esPas(q) && !esPas(n)), tras('when', 4))],
  'use-por-used': ['Lo que hacías antes es «used to», con «-d».', y(uno(L('use uses'), L('used')), (x) => !/ did /.test(x.mal))],
  'base-tras-usedto': ['Después de «used to» el verbo va en su forma base: «{q}».', y(otraForma('used? to', 0), (x) => !/ (?:am|is|are|was|were|get|got|getting) (?:not )?used to /.test(x.bien))],
  'used-tras-did': ['Con «did» o «didn\'t» se escribe «use to», sin «-d».', y(uno(L('used'), L('use')), hay(/ did /))],
  'was-used': ['Con «was» significa «estaba acostumbrado»: aquí sobra.', y(sobra(L('was were am is are')), hay(/ (?:was|were|am|is|are) (?:not )?used to /))],
  'have-con-fecha': ['Con un momento ya terminado va el pasado simple, sin «have».', (x) => x.n.some((w) => TENER.has(w)) && !x.q.some((w) => TENER.has(w)) && / (?:yesterday|ago|last|when|in (?:19|20)\d\d|this morning|on (?:mon|tues|wednes|thurs|fri|satur|sun)day) /.test(x.bien) && !x.q.includes('did')],
  'have-por-did': ['Con «when» o una fecha se pregunta con «did».', uno(TENER, L('did'))],
  'ya-con-yet': ['En preguntas y negaciones, «ya» y «todavía» al final son «yet».', uno(L('already still just'), L('yet'))],
  'ya-con-already': ['En una afirmación, «ya» es «already».', uno(L('yet still ago'), L('already'))],
  'recien-con-just': ['«Acabar de» se dice con «just».', uno(L('yet ago still'), L('just'))],
  'will-tras-if': ['Después de «if» va el presente, sin «will».', (x) => x.n.includes('will') && / if (?:[a-z']+ ){1,3}will /.test(x.mal)],
  'consecuencia-will': ['La consecuencia va con «will» y el verbo en forma base.', (x) => x.q.includes('will') && !/ will /.test(x.mal) && !x.n.some((w) => SER.has(w) || HACE.has(w))],
  'dos-negaciones': ['En inglés se niega una sola vez.', (x) => / (?:not|never|no|no one|nobody|nothing|nowhere) (?:[a-z']+ ){0,3}(?:nobody|nothing|nowhere|no one|not|never) /.test(x.mal) && cuantasNegaciones(x.mal) > cuantasNegaciones(x.bien)],
  'any-con-not': ['Con «not» va «anybody», «anything» o «anywhere».', y(uno(L('somebody someone something somewhere everybody everything'), L('anybody anyone anything anywhere')), hay(/ (?:not|never) /))],
  'any-no-niega': ['«Any…» solo no niega: sin «not» va «nobody» o «nothing».', (x) => x.n.some((w) => /^any(?:body|one|thing|where)$/.test(w)) && x.q.some((w) => /^(?:nobody|nothing|nowhere|no|one)$/.test(w)) && !/ (?:not|never) /.test(x.mal)],
  'some-afirma': ['En una afirmación va «somebody» o «something».', y(uno(L('anybody anyone anything anywhere'), L('somebody someone something somewhere')), (x) => !/ not /.test(x.mal))],
  'nobody-s': ['«Nobody», «somebody» y «everybody» llevan el verbo con «-s».', y(forma((n, q) => tercera(n) === q || (n === 'are' && q === 'is') || (n === 'have' && q === 'has')), hay(/ (?:nobody|no one|somebody|someone|everybody|everyone) /))],
  'to-tras-must': ['Después de «must» el verbo va sin «to».', conTo('must|must not')],
  'do-con-must': ['«Must» niega solo: «must not», sin «don\'t».', (x) => x.n.some((w) => HACE.has(w)) && / must /.test(x.mal)],
  'to-tras-might': ['Después de «might», «may» o «could» el verbo va sin «to».', conTo('(?:might|may|could)(?: not)?')],
  'base-tras-might': ['Después de «might», «may» o «could» va la forma base: «{q}».', (x) => (otraForma('(?:might|may|could)(?: not)?')(x) || uno(L('am is are was were been being'), L('be'))(x)) && / (?:might|may|could) /.test(x.mal)],
  'mights': ['«Might» no cambia: nunca lleva «-s».', hay(/ (?:mights|mays|coulds) /)],
  'do-con-might': ['Se niega con «not» detrás, sin «don\'t»: «might not».', (x) => x.n.some((w) => HACE.has(w)) && / (?:might|may|could) /.test(x.mal)],
  'who-persona': ['Para personas va «who» o «that», no «which».', uno(L('which'), L('who that'))],
  'that-cosa': ['Para cosas va «that» o «which», no «who».', uno(L('who whom'), L('that which'))],
  'what-no-une': ['«What» no une dos frases así: va «who», «that» o «which».', uno(L('what'), L('who that which'))],
  'sujeto-repetido': ['«Who», «that» o «which» ya lo dicen: sobra «{n}».', (x) => !x.q.length && x.n.length === 1 && L('he she it they him her them').has(x.n[0])],
  'enjoy-ing': ['Después de «enjoy», «finish», «avoid» o «keep» va «-ing»: «{q}».', (x) => x.q.length === 1 && esIng(x.q[0]) && x.n.length > 0 && x.n.length <= 2 && !x.n.some(esIng) && / (?:enjoy|finish|avoid|keep|mind|stop|quit|practice|miss)(?:s|es|ed|ped)? /.test(x.bien) && / (?:enjoy|finish|avoid|keep|mind|stop|quit|practice|miss)(?:s|es|ed|ped)? (?:to )?[a-z]+/.test(x.mal) && !/ forward to /.test(x.bien)],
  'decide-to': ['Después de «decide», «hope», «want» o «plan» va «to».', (x) => x.q.includes('to') && / (?:decide|hope|want|plan|need|learn|promise|try|tried|agree|offer|expect)(?:s|d|ed|ned)? (?:not )?to /.test(x.bien) && !/ (?:decide|hope|want|plan|need|learn|promise|try|tried|agree|offer|expect)(?:s|d|ed|ned)? (?:not )?to /.test(x.mal)],
  'base-tras-to': ['Después de este «to» va la forma base: «{q}».', y(forma((n, q) => !esIng(q)), (x) => new RegExp(` to ${x.n[0]} `).test(x.mal) && !/ (?:forward|used) to /.test(x.mal))],
  'forward-ing': ['Con «look forward to» el verbo va con «-ing»: «{q}».', y(forma((n, q) => esIng(q)), hay(/ forward to /))],
  'usedto-ing': ['Con «be used to» el verbo va con «-ing»: «{q}».', y(forma((n, q) => esIng(q) && !esIng(n)), hay(/ used to /))],
  'usedto-prep': ['Se dice «used to», no «used at» ni «used with».', y(uno(L('at with of for in'), L('to')), hay(/ used /))],
  'used-con-d': ['Aquí es siempre «used», con «-d».', uno(L('use uses using'), L('used'))],
  'too-solo': ['Con un adjetivo va «too» solo, sin «much».', y(sobra(L('much many')), hay(/ too (?:much|many) /))],
  'enough-detras': ['«Enough» va después del adjetivo: «big enough».', y(orden, hay(/ enough [a-z]+ /))],
  'enough-of': ['«Enough» va directo con la cosa, sin «of».', y(sobra(L('of')), hay(/ enough of /))],
  'too-to': ['Después va «to» y el verbo, sin «for».', (x) => x.n.includes('for') && / for (?:to )?[a-z]+/.test(x.mal) && / to /.test(x.bien)],
  'participio-pasiva': ['En la pasiva va el participio: «{q}».', y(forma((n, q) => esPart(q) && !(PARTICIPIOS.has(n) && PARTICIPIOS.has(q))), tras("am|is|are|'s|was|were", 4))],
  'by-quien': ['Quien lo hizo va con «by».', uno(L('from of for with to'), L('by'))],
  'say-por-tell': ['Con la persona detrás va «told» o «tell», no «said».', (x) => x.n.length === 1 && x.q.length === 1 && lemas(x.n[0]).has('say') && lemas(x.q[0]).has('tell')],
  'orden-con-to': ['Después de la persona va «to» y el verbo.', (x) => x.q.includes('to') && !x.q.includes('not') && / (?:tell|tells|told|ask|asks|asked) (?:me|you|him|her|us|them|[a-z]+ [a-z]+|[a-z]+) to /.test(x.bien) && !/ (?:do|not) /.test(` ${x.n.join(' ')} `)],
  'to-persona': ['La persona va directa, sin «to»: «told me».', y(sobra(L('to')), hay(/ (?:tell|tells|told|ask|asks|asked) to (?:me|you|him|her|us|them|my|the|his|our) /))],
  'sujeto-por-objeto': ['Detrás del verbo va «him», «her» o «them», no «he».', uno(L('he she they i we his'), L('him her them me us it'))],
  'not-to': ['La orden negativa es «not to» y el verbo.', (x) => / (?:told|tell|tells|ask|asked|asks) (?:[a-z]+ ){1,3}not to /.test(x.bien) && !/ not to /.test(x.mal)],
  'pronombre-en-medio': ['El pronombre va en medio: «turn it down», no «turn down it».', y(orden, hay(/ (?:out|up|down|away|off|back|on|over|in) (?:it|them|him|her|me|you|us) /))],
  'to-pronombre': ['Sobra «to»: el pronombre va directo.', y(sobra(L('to')), hay(/ to (?:it|them|him|her|me|you|us) /))],
  'falta-particula': ['Falta la palabra que completa el verbo: «{q}».', falta(PART)],
  'otra-particula': ['Para esta idea, el verbo va con «{q}», no con «{n}».', uno(PART, PART)],
  'indirecta-orden': ['En la segunda parte va primero la persona y después el verbo.', (x) => !!movida(x).viene && !NO_VERBO.has(movida(x).viene)],
  'indirecta-do': ['En la segunda parte no va «do», «does» ni «did».', (x) => x.n.some((w) => /^(?:do|does|did)$/.test(w)) && !x.q.some((w) => w === 'if')],
  'si-con-if': ['En una pregunta indirecta, «si» se dice «if».', uno(L('do does did what that yes'), L('if whether'))],
};

export const TIPICOS = {
  'a1-01': { 'falta-be': 'Hi! I [|am] Leo.', 'me-por-my': '[Me|My] name is Sofia.', 'me-por-i': '[Me|I] am Carlos.', 'be-persona': 'What [are|is] your name?', 'do-por-be': '[Do|Are] you Ana?' },
  'a1-02': { 'have-por-be': 'I [have|am] 28 years old.', 'be-persona': 'My sister [are|is] 25 years old.', 'years-solo': 'He is 30 [years|years old].', 'do-por-be': 'How old [do|are] you?', 'falta-be': 'My son [|is] ten years old.' },
  'a1-03': { 'falta-a': 'She is [|a] nurse.', 'a-por-an': 'He is [a|an] engineer.', 'an-por-a': 'My dad is [an|a] driver.', 'falta-be': 'My mom [|is] a teacher.', 'falta-sujeto': '[Is|It is] a big city.' },
  'a1-04': { 'be-persona': 'We [is|are] from Mexico.', 'do-por-be': 'Where [do|are] you from?', 'of-por-from': 'My friends are [of|from] Lima.', 'falta-be': 'They [|are] from Peru.', 'be-sin-conjugar': 'We [be|are] from Chile.' },
  'a1-05': { 'do-por-be': '[Do|Are] you tired?', 'be-persona': '[Are|Is] she at home?', 'corta-contraida': "Are you ready? Yes, [I'm|I am].", 'orden-pregunta': 'Where [your brother is|is your brother]?', 'falta-sujeto': 'Is [|he] at work today?' },
  'a1-06': { 'have-por-be': 'I [have|am] very hungry.', 'do-por-be': "She [doesn't|isn't] scared.", 'be-persona': "We [isn't|aren't] late.", 'falta-be': "I [not|am not] tired.", 'orden-not': 'He [not is|is not] sad.' },
  'a1-07': { 'pronombre-por-posesivo': 'This is [me|my] brother.', 'plural-this': 'Is [these|this] your phone?', 'the-con-posesivo': 'That is [the my|my] car.', 'be-persona': 'This [are|is] my sister.', 'falta-be': 'This [|is] my house.' },
  'a1-08': { 'sobra-be': 'I [am work|work] in an office.', 'sobra-s': 'We [lives|live] in a small house.', 'ing-suelto': 'I [studying|study] English every day.', 'sobra-to': 'They [to play|play] soccer on Sundays.' },
  'a1-09': { 'falta-s': 'My sister [work|works] from home.', 's-mal-escrita': 'He [watchs|watches] TV at night.', 'ing-suelto': 'My brother [living|lives] in Canada.', 'sobra-be': 'She [is work|works] in a bank.' },
  'a1-10': { 'no-por-dont': "I [no|don't] eat meat.", 'be-por-do': "I['m not| don't] eat fish.", 'doesnt-por-dont': "We [doesn't|don't] have a car.", 'base-tras-dont': "They don't [speaks|speak] Spanish.", 'to-tras-dont': "I don't [to like|like] mornings." },
  'a1-11': { 'dont-por-doesnt': "He [don't|doesn't] drive.", 'base-tras-doesnt': "She doesn't [likes|like] coffee.", 'no-por-doesnt': "My dad [no|doesn't] speak English.", 'be-por-do': "It [isn't|doesn't] work." },
  'a1-12': { 'be-por-do': '[Are|Do] you like coffee?', 'does-por-do': '[Does|Do] they work on Saturdays?', 'falta-do': 'Where [you|do you] live?', 'base-tras-do': 'Do they [works|work] here?', 'corta-do': 'Do you like tea? Yes, I [like|do].' },
  'a1-13': { 'do-por-does': '[Do|Does] she speak English?', 'base-tras-does': 'Does your brother [works|work] here?', 'be-por-do': 'What [is|does] he do on Sundays?', 'falta-does': 'Where [your mom lives|does your mom live]?', 'corta-does': 'Does she like it? Yes, she [likes|does].' },
  'a1-14': { 'have-por-there': '[Have|There is] a park near my house.', 'there-varias': 'There [is|are] two schools on my street.', 'there-una': 'There [are|is] a bank on this street.', 'falta-there': 'Is [|there] a store near here?', 'people-s': 'There are a lot of [peoples|people].' },
  'a1-15': { 'orden-frecuencia': 'She [always is|is always] happy.', 'doble-negacion': "I [don't never|never] drink coffee.", 'in-por-at': 'I wake up [in|at] seven.', 'falta-be': 'He [always|is always] late.', 'falta-s': 'She usually [wake|wakes] up at six.' },
  'a1-16': { 'to-tras-can': 'I can [to swim|swim].', 'base-tras-can': 'She can [cooks|cook] very well.', 'cans': 'He [cans|can] drive.', 'do-con-can': "I [don't can|can't] dance.", 'no-por-cant': "I [no can|can't] see it." },
  'a1-17': { 'to-tras-can': 'Can I [to have|have] a coffee, please?', 'base-tras-can': 'Can you [helping|help] me, please?', 'falta-sujeto': 'Can [|I] pay by card?', 'cans': '[Cans|Can] you repeat that, please?' },
  'a1-18': { 'falta-be': 'I [|am] cooking right now.', 'base-por-ing': "She's [work|working] from home today.", 'be-persona': 'They [is|are] watching a movie.', 'do-por-be': 'They [do|are] eating now.', 'simple-por-ahora': 'Look! It [rains|is raining].' },
  'a1-19': { 'orden-pregunta': 'What [you are|are you] watching?', 'do-por-be': 'Where [do|are] you going?', 'base-por-ing': 'What are you [do|doing]?', 'be-persona': '[Are|Is] she sleeping?', 'falta-be': 'What [|are] they doing?' },
  'a1-20': { 'base-tras-gustar': 'I love [read|reading].', 'to-tras-enjoy': 'She enjoys [to cook|cooking].', 'sobra-be': "I['m| ] like cooking.", 'falta-s': 'He [love|loves] playing soccer.' },
  'a1-21': { 'many-por-much': 'How [many|much] water do you drink?', 'much-por-many': 'How [much|many] people are coming?', 'cantidad-numero': 'How many [sister|sisters] do you have?', 'sobra-of': 'How much [of water|water] do you need?', 'cost-por-be': 'How much [cost|are] these shoes?' },
  'a1-22': { 'dia-con-on': 'I work [in|on] Saturdays.', 'hora-con-at': 'The class starts [in|at] nine.', 'mes-con-in': 'We go to the beach [on|in] December.', 'at-night': 'I study [in the|at] night.', 'in-the-morning': 'I run [at the|in the] morning.' },
  'a2-01': { 'was-were': 'We [was|were] very tired.', 'presente-por-was': 'I [am|was] at home yesterday.', 'did-por-was': "The movie [didn't|wasn't] good.", 'falta-be': 'My parents [|were] in Cancun last week.' },
  'a2-02': { 'base-por-pasado': 'I [watch|watched] a movie last night.', 'did-mas-pasado': 'My dad [did cooked|cooked] dinner yesterday.', 'was-mas-verbo': 'I [was work|worked] there in 2020.', 'ed-mal-escrita': 'She [studyed|studied] for three hours.', 'ing-suelto': 'Yesterday we [walking|walked] to the park.' },
  'a2-03': { 'regularizado': 'Last summer I [goed|went] to the beach.', 'base-por-pasado': 'We [have|had] a great time yesterday.', 'did-mas-pasado': 'I [did went|went] home early yesterday.', 'participio-por-pasado': 'I [seen|saw] my friends last Sunday.', 'ing-suelto': 'She [buying|bought] a new phone last week.' },
  'a2-04': { 'base-tras-didnt': "I didn't [slept|sleep] well.", 'no-por-didnt': "They [no|didn't] come to the party.", 'dont-por-didnt': "She [doesn't|didn't] go to work yesterday.", 'wasnt-por-didnt': "I [wasn't|didn't] see the message.", 'to-tras-didnt': "We didn't [to have|have] time." },
  'a2-05': { 'base-tras-did': 'Did you [had|have] fun?', 'do-por-did': '[Do|Did] they win the game last night?', 'was-por-did': '[Were|Did] you have fun yesterday?', 'corta-did': 'Did you like it? Yes, I [liked|did].' },
  'a2-06': { 'base-tras-did': 'What did you [ate|eat]?', 'do-por-did': 'Where [do|did] you go yesterday?', 'was-por-did': 'Why [was|did] she leave early?', 'falta-did': 'Where [you went|did you go]?', 'orden-pregunta': 'When [you did|did you] arrive?' },
  'a2-07': { 'falta-be': 'I [|am] going to travel next month.', 'falta-to-going': "She's going [|to] study medicine.", 'base-tras-goingto': "We're going to [buying|buy] a car.", 'be-persona': 'They [is|are] going to call you.', 'do-por-be': 'What [do|are] you going to do?' },
  'a2-08': { 'to-tras-will': "I'll [to call|call] you later.", 'base-tras-will': "I'll [helping|help] you.", 'falta-will': "Don't worry, I [|will] help you.", 'dont-por-wont': "I [don't|won't] be late, I promise.", 'be-por-will': "Wait, [I'm|I'll] open the door." },
  'a2-09': { 'irregular-better': 'This phone is [more good|better] than my old one.', 'more-corto': 'My brother is [more tall|taller] than me.', 'that-por-than': 'Today is hotter [that|than] yesterday.', 'est-por-er': 'She is [youngest|younger] than me.', 'doble-more': 'This box is [more bigger|bigger] than that one.' },
  'a2-10': { 'er-largo': 'This one is [expensiver|more expensive] than that one.', 'doble-more': 'This hotel is [more cheaper|cheaper] than the other one.', 'that-por-than': 'It is more fun [that|than] the old one.', 'most-por-more': 'My new job is [most|more] difficult than my old job.', 'falta-more': 'The book is [|more] interesting than the movie.' },
  'a2-11': { 'falta-the': "It's [best|the best] taco in town.", 'most-corto': "She's the [most tall|tallest] in my family.", 'irregular-best': 'That was the [baddest|worst] day of my life.', 'er-por-est': "He's the [younger|youngest] of the three brothers.", 'est-largo': 'This is the [popularest|most popular] song of the year.' },
  'a2-12': { 'base-tras-for': 'Sorry for [call|calling] so late.', 'falta-sujeto': 'Sorry [am|I am] late!', 'falta-be': 'Sorry I [|am] late!', 'by-por-for': 'Sorry [by|for] the noise.' },
  'a2-13': { 'falta-to-obligacion': 'I have [|to] work tomorrow.', 'have-persona': 'She [have|has] to wake up early.', 'base-tras-haveto': 'I have to [working|work] on Sunday.', 'have-not-to': "You [not have|don't have] to pay.", 'has-tras-does': "My brother doesn't [has|have] to work today." },
  'a2-14': { 'to-tras-should': 'You should [to drink|drink] more water.', 'base-tras-should': 'She should [sees|see] a doctor.', 'shoulds': 'He [shoulds|should] go to bed early.', 'do-con-should': "You [don't should|shouldn't] work so much.", 'no-por-shouldnt': "You [no should|shouldn't] eat that." },
  'a2-15': { 'participio-tras-have': 'Have you ever [ate|eaten] sushi?', 'did-por-have': '[Did|Have] you ever been to Canada?', 'be-por-have': '[Are|Have] you ever seen snow?', 'have-has': '[Have|Has] she ever worked in a store?' },
  'a2-16': { 'participio-tras-have': "I've never [ate|eaten] sushi.", 'have-has': 'I [has|have] never been to Europe.', 'be-por-have': 'We [are|have] tried Korean food.', 'falta-have': 'I [|have] never seen the ocean.', 'doble-negacion': "I [haven't never|have never] been there." },
  'a2-17': { 'for-tiempo': "I've lived here [since|for] five years.", 'since-momento': "She's worked at the bank [for|since] March.", 'presente-por-perfecto': 'I [live|have lived] in this house for ten years.', 'participio-tras-have': 'We have [know|known] each other for years.', 'have-has': 'He [have|has] worked here since 2020.' },
  'a2-18': { 'falta-to-like': "I'd like [see|to see] the menu, please.", 'be-por-would': "[I'm|I'd] like the chicken, please.", 'like-tras-would': 'Would you [likes|like] some coffee?', 'falta-a': "I'd like [|a] table for two.", 'to-tras-would': 'She would [to like|like] some water.' },
  'a2-19': { 'ing-por-ed': "I'm so [exciting|excited] about the trip!", 'ed-por-ing': 'The class was so [bored|boring]. I almost fell asleep.', 'verbo-por-adjetivo': 'Nothing to do at home. I was [bore|bored].', 'falta-be': 'I [|was] tired after work yesterday.' },
  'a2-20': { 'do-por-make': 'Can you [do|make] a cake for the party?', 'make-por-do': 'I [make|do] my homework at night.', 'base-por-pasado': 'Yesterday I [make|made] a mistake.', 'regularizado': 'She [maked|made] dinner last night.', 'falta-s': 'He [do|does] exercise every day.' },
  'b1-01': { 'was-were': 'They [was|were] sleeping when I called.', 'presente-por-was': 'I [am|was] cooking when you called yesterday.', 'falta-be': 'We [|were] watching a movie last night.', 'base-por-ing': 'I was [wait|waiting] for the bus.', 'accion-corta': 'We were eating when the lights [go|went] out.' },
  'b1-02': { 'use-por-used': 'I [use|used] to play soccer when I was a kid.', 'base-tras-usedto': 'She used to [had|have] long hair.', 'used-tras-did': 'Where did you [used|use] to live?', 'was-used': 'There [was used|used] to be a park here.', 'dont-por-didnt': "We [don't|didn't] use to eat vegetables." },
  'b1-17': { 'have-con-fecha': 'I [have lost|lost] my keys yesterday.', 'have-por-did': 'When [have|did] you buy that car?', 'participio-tras-have': "I have [lose|lost] my keys, so I can't open the door.", 'have-has': 'She [have|has] just called me.', 'base-por-pasado': 'She [move|moved] to Canada two years ago.' },
  'b1-04': { 'ya-con-yet': "I haven't called her [already|yet].", 'ya-con-already': "I've [yet|already] finished, so we can go.", 'recien-con-just': "They've [yet|just] arrived. They're still outside.", 'participio-tras-have': 'Have you [ate|eaten] yet?', 'did-por-have': '[Did|Have] you finished the book yet?' },
  'b1-05': { 'will-tras-if': 'If it [will rain|rains], we will stay home.', 'falta-s': "If it [rain|rains], we'll stay home.", 'consecuencia-will': 'If you study, you [passed|will pass] the exam.', 'to-tras-will': 'If you call, I will [to come|come].', 'base-tras-will': "If you're late, we'll [missing|miss] the bus." },
  'b1-18': { 'dos-negaciones': "I didn't see [nobody|anybody].", 'any-con-not': "I didn't buy [something|anything] today.", 'any-no-niega': "[Anybody|Nobody] knows the answer. We're all quiet.", 'some-afirma': 'I heard [anything|something] outside.', 'nobody-s': 'Nobody [know|knows] the answer.' },
  'b1-07': { 'to-tras-must': 'You must [to stop|stop] here.', 'falta-to-obligacion': 'I have [|to] finish this report.', 'have-persona': 'She [have|has] to get up early.', 'have-not-to': "It's free. You [not have|don't have] to pay.", 'do-con-must': "You [don't must|must not] park here." },
  'b1-08': { 'to-tras-might': 'She might [to be|be] late.', 'base-tras-might': 'It could [rains|rain] this afternoon.', 'mights': 'He [mights|might] be at home.', 'do-con-might': "I [don't might|might not] have time today.", 'falta-be': "She might [|be] late tonight." },
  'b1-09': { 'who-persona': 'The woman [which|who] lives next door is a doctor.', 'that-cosa': 'We stayed at a hotel [who|that] had a pool.', 'what-no-une': 'This is the book [what|that] I told you about.', 'sujeto-repetido': 'I have a friend who [he speaks|speaks] French.', 'falta-s': 'I have a friend who [live|lives] in Peru.' },
  'b1-10': { 'enjoy-ing': 'I enjoy [to cook|cooking] for my family.', 'decide-to': 'We decided [staying|to stay] one more day.', 'base-tras-to': 'I hope to [finding|find] a better job.', 'forward-ing': "I'm looking forward to [see|seeing] you." },
  'b1-11': { 'usedto-ing': "She's used to [work|working] at night.", 'do-por-be': '[Do|Are] you used to living alone?', 'falta-be': "We [|are] used to waking up early.", 'usedto-prep': "I'm not used [with|to] the cold.", 'used-con-d': "He's not [use|used] to spicy food." },
  'b1-12': { 'too-solo': 'It was too [much expensive|expensive] for me.', 'enough-detras': "The room isn't [enough big|big enough] for us.", 'enough-of': "We don't have enough [of chairs|chairs].", 'too-to': "I'm too tired [for cook|to cook] tonight.", 'much-por-many': 'There are too [much|many] people here.' },
  'b1-13': { 'falta-be': 'My bike [|was] stolen last night.', 'participio-pasiva': 'The email was [send|sent] yesterday.', 'was-were': 'These houses [was|were] built in 1990.', 'be-persona': 'These phones [is|are] made in China.', 'by-quien': 'This cake was made [from|by] my grandma.' },
  'b1-14': { 'say-por-tell': 'She [said|told] me to wait outside.', 'orden-con-to': 'I asked him [helping|to help] me.', 'to-persona': 'I told [to him|him] to call you.', 'sujeto-por-objeto': 'I asked [he|him] to help me.', 'not-to': "My boss told us [don't|not to] worry." },
  'b1-15': { 'pronombre-en-medio': 'The music is loud. Can you turn [down it|it down]?', 'sujeto-por-objeto': "I still wear those shoes. Don't throw [they|them] away.", 'to-pronombre': "I'll pick [to you|you] up at seven.", 'otra-particula': 'The form is easy. Just fill it [up|out].', 'falta-particula': "It's too loud. Please turn it [|off]." },
  'b1-16': { 'indirecta-orden': 'Could you tell me where [is the bank|the bank is]?', 'indirecta-do': "Do you know what time [does it open|it opens]?", 'falta-s': 'Can you tell me how much this [cost|costs]?', 'falta-be': "I don't know where the bus stop [|is].", 'si-con-if': "I'm not sure [that|if] they're coming tonight." },
};

/** «She is [|a] nurse.» → [frase con ___, buena, mala] */
export function partirEjemplo(t) {
  const m = /\[([^|\]]*)\|([^\]]*)\]/.exec(t);
  const o1 = (s) => s.trim() || '(nada)';
  const antes = t.slice(0, m.index).trimEnd(); // «I['m not| don't] eat»: rellenar() pega el apóstrofo
  return [`${antes}${antes ? ' ' : ''}___${t.slice(m.index + m[0].length)}`, o1(m[2]), o1(m[1])];
}

/** ¿Esa opción mala es de verdad ese error? La frase buena nunca lo es. */
export function encaja(clave, x) {
  const e = E[clave];
  return !!e && x.mal !== x.bien ? !!e[1](x) : clave === 'corta-contraida' && !!e[1](x);
}

/** El porqué de una opción mala: { clave, porque }, o null si no es ninguno de los errores de esa estructura. Prefiere el que dijo Gemini. */
export function porqueDeError(tema, t, buena, mala, propuesta) {
  const claves = Object.keys(TIPICOS[tema] || {});
  const x = comparacion(t, buena, mala);
  const clave = [propuesta, ...claves].find((c) => claves.includes(c) && encaja(c, x));
  if (!clave) return null;
  return { clave, porque: E[clave][0].replace('{q}', x.q.at(-1) || '').replace('{n}', x.n.at(-1) || '') };
}

// ---------- Fabricar la opción mala que falta ----------
// A Gemini se le cae a menudo una de las dos opciones malas. En vez de perder el hueco, la app prueba variantes de la palabra buena y
// se queda con las que son uno de los errores típicos de esa estructura (las reglas de arriba deciden, así el porqué sigue siendo cierto).
/** Por qué palabra la cambia un alumno, lo más frecuente primero. «» = se la salta. */
const CAMBIA = Object.fromEntries(
  `am: is,have,do,| is: are,has,does,be,| are: is,have,do,be,cost,| was: were,is,did,| were: was,are,did,| be: is,are,am,| been: went,was,be| being: be,am
do: does,are,make,| does: do,is,makes,| did: do,does,was,were,made,have,| have: has,had,having,are,did,| has: have,haves,is,did,|
don't: doesn't,no,not,aren't| doesn't: don't,no,not,isn't| didn't: don't,doesn't,wasn't,no,not| isn't: aren't,doesn't,not,not is| aren't: isn't,don't,not| wasn't: weren't,didn't,not| weren't: wasn't,didn't,not
haven't: hasn't,didn't,not have| hasn't: haven't,didn't,not has| won't: don't,not| can't: no can,don't can,not can| shouldn't: no should,don't should,not should| 'm: | 's: are| 're: is
will: ,am| 'll: ,'m,'ll to| would: do,are,am| 'd: 'm| i'll: i,i'm| i'd: i'm| i'm: i| it's: is| she's: she| he's: he| we're: we,we are| they're: they
can: cans| should: shoulds| might: mights| must: must to
a: an,| an: a,| the: | to: ,that,at,with| in: on,at| on: in,at| at: in,on| from: of,in| for: since,during,by| since: for,from| by: from,for| of: 
my: me,mine,the my| your: you,yours| his: he,him| her: she,hers| our: us,we| their: they,them| i: me| him: he,to him| them: they,to them| us: we| me: i,to me| this: these| that: those,who,what| who: which,what| which: who,what
than: that,of,as| much: many| many: much| more: most,| most: more| better: gooder,more good,best| worse: badder,more bad,worst| best: most good,better| worst: baddest,worse
already: yet,still| yet: already,still| just: yet| nobody: anybody,not nobody| anybody: nobody,somebody| nothing: anything,not nothing| anything: nothing,something| something: anything| somebody: anybody| anyone: no one,someone
if: that,what| out: up,on| up: out,on| down: up,out| off: out,down| away: out,off| told: said| tell: say| make: do| made: did,do| makes: does| never: don't never,no never| people: peoples| nice:`
    .split(/\||\n/).map((x) => x.split(':')).filter((x) => x.length === 2).map(([k, v]) => [k.trim(), v.split(',').map((y2) => y2.trim())])
);
const FUNCION = new Set(`${Object.keys(CAMBIA).join(' ')} and but because so or not no there here what where when how why it you we they he she is always usually often sometimes too very enough ago yes please`.split(' '));
const DETRAS_DE = /\b(?:every|each|an?|the|my|your|his|her|our|their|this|these|those|much|many|some|any|of|very|so|too|two|three)$/i;
const corta = (w) => /^[^aeiou]*[aeiou][^aeiouwxy]$/.test(w);
const RAIZ_EMO = { bor: 'bore', excit: 'excite', tir: 'tire', surpris: 'surprise', scar: 'scare', confus: 'confuse', frustrat: 'frustrate', amaz: 'amaze', fascinat: 'fascinate' };
function baseDe(w, conoce) {
  const existe = (x) => lemaDe.has(x) || conoce(x);
  if (lemaDe.has(w)) return lemaDe.get(w);
  if (!/(?:s|ed|ing)$/.test(w) || (/(?:ss|us|is)$/.test(w))) return w;
  const van = [...lemas(w)].filter((x) => x !== w).map((x) => lemaDe.get(x) || x);
  const pelada = w.replace(/ies$|ied$/, 'y').replace(/(?:es|ed|ing)$/, '').replace(/s$/, '');
  return van.sort((a, b) => b.length - a.length).find(existe) || (/([^ls])\1$/.test(pelada) ? pelada.slice(0, -1) : pelada);
}
/** Las formas de un verbo, también las que se inventan los alumnos: go → goes, gos, went, goed, gone, going. */
function formas(w, conoce, tema) {
  const b = baseDe(w, conoce);
  const irr = deBase.get(b);
  const doble = corta(b) ? b + b.slice(-1) : b;
  const ed = /e$/.test(b) ? `${b}d` : /[^aeiou]y$/.test(b) ? `${b.slice(0, -1)}ied` : `${doble}ed`;
  return { b, s: tercera(b), mal_s: tema === 'a1-09' ? `${b}s` : null, pas: irr ? irr[1] : ed, reg: irr && irr[0] !== irr[1] ? (/e$/.test(b) ? `${b}d` : `${b}ed`) : null, part: irr ? irr[2] : ed, ing: `${/[^eyo]e$/.test(b) ? b.slice(0, -1) : doble}ing` };
}
const adjetivo = (er, conoce) => [er.replace(/i(?:er|est)$/, 'y'), er.replace(/(?:er|est)$/, ''), er.replace(/(?:r|st)$/, ''), er.replace(/(.)\1(?:er|est)$/, '$1')].find((x) => x !== er && conoce(x)) || er.replace(/i(?:er|est)$/, 'y').replace(/([^ls])\1(?:er|est)$/, '$1').replace(/(?:er|est)$/, '');
/** Opciones malas posibles para un hueco: [{ o, clave, porque }], dos por error como mucho. `vale(o)` dice si esa opción también es correcta. */
export function fabricar(tema, t, buena, { conoce = () => false, vale = () => false } = {}) {
  const w = buena.toLowerCase().split(' ');
  const cap = /^[A-Z]/.test(buena) && !/^I\b/.test(buena);
  const antes = t.split('___')[0].trim();
  const previa = (antes.split(/\s+/).pop() || '').toLowerCase();
  const pasado = /\bd(?:id|idn't)\b/i.test(antes) || /\bdid\b/.test(buena);
  const pon = new Set();
  const suma = (xs) => pon.add(xs.join(' ').replace(/\s+/g, ' ').trim());
  w.forEach((x, i) => {
    const cambia = (n) => suma([...w.slice(0, i), n, ...w.slice(i + 1)]);
    (CAMBIA[x] || []).forEach((n) => ((tema === 'b1-16' && /^(?:do|does|has|have)$/.test(n)) || (x === 'to' && n && !(n === 'that' ? /^(?:a2-13|b1-07|b1-14)$/ : /^b1-11$/).test(tema)) ? 0 : cambia(n)));
    const raizEmo = EMO.test(x) && /(?:ed|ing)$/.test(x) ? x.replace(/(?:ed|ing)$/, '') : null;
    if (raizEmo) return [`${raizEmo}ing`, `${raizEmo}ed`, RAIZ_EMO[raizEmo] || raizEmo].forEach(cambia);
    if (!/^[a-z]+$/.test(x) || FUNCION.has(x)) return;
    if (/(?:er|est)$/.test(x) && /^a2-(?:09|10|11)$/.test(tema)) {
      const a = adjetivo(x, conoce);
      return [x.endsWith('er') ? `more ${a}` : `most ${a}`, x.endsWith('er') ? x.replace(/er$/, 'est') : x.replace(/est$/, 'er'), `more ${x}`, a].forEach(cambia);
    }
    if (tema === 'a2-10' || tema === 'a2-11') return /^more |^(?:the )?most /.test(buena.toLowerCase()) && suma(tema === 'a2-10' ? [`${x.replace(/e$/, '')}er`] : [...w.filter((y2) => y2 === 'the'), `${x.replace(/e$/, '')}est`]);
    if (DETRAS_DE.test(i ? w[i - 1] : previa)) return; // es una cosa, no un verbo
    const f = formas(x, conoce, tema);
    (pasado ? [f.pas, f.ing, f.s] : [f.s, f.mal_s, f.b, f.ing, f.reg, f.part, f.pas]).concat(f.b, f.reg || f.b).filter((v) => v && v !== x).forEach(cambia);
    if (i) return;
    const resto = w.slice(1);
    suma([`to ${f.b}`, ...resto]);
    if (/^a1-(?:08|09)$/.test(tema)) suma([`${x === f.s ? 'is' : previa === 'i' ? 'am' : 'are'} ${f.b}`, ...resto]);
    if (/^a2-0[23]$/.test(tema)) (suma([`did ${x}`, ...resto]), suma([`was ${f.b}`, ...resto]));
    if (tema === 'b1-17' && x === f.pas) suma([`${/^(?:i|you|we|they)$/.test(previa) ? 'have' : 'has'} ${f.part}`, ...resto]);
    if (tema === 'b1-05') suma([`will ${f.b}`, ...resto]);
    if (/^(?:who|that|which)$/.test(previa)) suma([`${previa === 'who' ? 'he' : 'it'} ${x}`, ...resto]);
  });
  if (w.length === 2) suma([w[1], w[0]]);
  if (w.length > 2) (suma([w[0], w.at(-1), ...w.slice(1, -1)]), suma([w.at(-1), ...w.slice(0, -1)]), w.length === 3 && suma([w[1], w[0], w[2]]));
  if (/^there(?:'s| is| are)?\b|^(?:is|are) there$/.test(w.join(' '))) ['have', 'has', 'it has', w.filter((x) => x !== 'there').join(' ')].forEach((x) => suma([x]));
  if (tema === 'b1-16' && w.length > 1) (suma(['does', ...w.slice(0, -1), formas(w.at(-1), conoce).b]), /^(?:is|are)$/.test(w.at(-1)) && suma(w.slice(0, -1)));
  if (buena === 'not to') ["don't", "to don't", 'no'].forEach((x) => suma([x]));
  if (w.length === 1 && !cap && /^(?:can|can't|will|won't|should|shouldn't|must|might|may|could|don't|doesn't|didn't|must not|'ll)$/.test(w[0])) suma([w[0], 'to']);
  if (/^(?:enough|much|many)$/i.test(buena)) suma([w[0], 'of']);
  if (tema === 'a1-21' && /^(?:much|many)$/.test(previa) && !FUNCION.has(w[0])) (suma(['of', ...w]), suma([RAROS[w[0]] || (previa === 'much' ? `${w[0]}s` : w[0].replace(/ies$/, 'y').replace(/(s|x|z|ch|sh)es$/, '$1').replace(/s$/, ''))]));
  if (buena === 'too') suma(['too much']);
  if (/^to /.test(buena) && tema === 'b1-12') suma(['for', ...w.slice(1)]);
  if (tema === 'b1-02' && /^used\b/.test(buena)) suma(['was', ...w]);
  if (tema === 'a2-16' && /^(?:have|has) never/.test(buena)) suma([w[0] === 'has' ? "hasn't" : "haven't", ...w.slice(1)]);
  const out = [];
  for (const c of pon) {
    const o1 = c.replace(/\bi\b/g, 'I').replace(/\bi'/g, "I'");
    const o = o1 === '' ? '(nada)' : cap ? o1[0].toUpperCase() + o1.slice(1) : o1;
    if (o.toLowerCase() === buena.toLowerCase() || o.split(' ').length > 4 || /(?:^| )(\S+) \1(?: |$)/i.test(o) || vale(o)) continue;
    const p = porqueDeError(tema, t, buena, o);
    if (p && out.filter((x) => x.clave === p.clave).length < 2) out.push({ o, ...p });
  }
  return out;
}
