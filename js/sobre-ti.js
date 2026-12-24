// Fase 9A: lo que cuentas de tu vida, para que la tutora se acuerde y tus lecciones se parezcan a ti. Se carga al terminar una charla.
// El resumen de Gemini propone de 0 a 3 datos con la frase exacta de la que salen (0 peticiones más). Aquí se decide si se guardan:
// la frase tiene que haber salido de tu boca, en una charla libre, y no puede ser nada delicado. La frase no se guarda, solo el dato.
// db().sobreTi = [{dato, fecha}] (30 como mucho) · db().sobreTiNo = [dato que borraste] (no vuelve)
import { db, guardar } from './store.js';
import { hoyLocal } from './util.js';
import { palabras } from './repeticion.js';
import { serio } from './serio.js';
import { deLista } from './lista-palabras.js';

export const TOPE = 30;
const re = (...t) => new RegExp(`\\b(?:${t.join('|')})\\b`, 'i');
const NUM = '(?:\\d|zero|one|two|three|four|five|six|seven|eight|nine|ten|cero|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve)';
/** Lo que nunca se guarda, en inglés y en español (en la charla se mezclan). */
const DELICADO = {
  salud: re('sick', 'sickness', 'ill', 'illness', 'disease', 'diabet\\w*', 'cancer', 'tumou?r', 'allerg\\w*', 'alergi\\w*', 'asthma\\w*', 'asma', 'surger\\w*', 'cirugia', 'operation', 'operaron', 'pregnan\\w*', 'embaraz\\w*', 'medications?', 'medicamentos?', '(?<!stud(?:y|ies|ying) )medicine', 'medicina', 'pills?', 'pastillas?', 'therap(?:y|ist)', 'terapia', 'psychiatr\\w*', 'depress\\w*', 'depresion', 'anxi\\w*', 'ansiedad', 'pains?', 'dolor', 'hurts?', 'injur\\w*', 'blood', 'hiv', 'covid', 'fever', 'overweight', 'insomnia', 'migraines?', 'headaches?', 'wheelchair', 'disab\\w*', 'autis\\w*', 'adhd', 'epilep\\w*', 'addict\\w*', 'alcoholic', 'weighs?', 'broke(?:n)? (?:my|his|her|a) (?:leg|arm|foot|hand|back|ankle|wrist|nose|hip|knee)', '(?:see|sees|saw|seeing|visit\\w*|went to|goes to|go to) (?:a |the |my |his |her )?(?:doctor|psychologist|hospital|clinic)', '(?:in|to) the hospital(?! as\\b)', 'enferm[oa]', 'enfermedad'),
  dinero: re('money', 'dinero', 'salary', 'salario', 'sueldo', 'wages?', 'earns?', 'earned', 'gano', 'owes?', 'owed', 'debo', 'debts?', 'deudas?', 'loans?', 'prestamo', 'mortgage', 'savings?', 'ahorr\\w*', 'dollars?', 'dolares', 'pesos', 'euros', 'bucks', 'bank account', 'cuenta', 'credit', 'debit', 'tarjeta', 'afford', 'income', 'tax(?:es)?', 'poor', 'rich', 'pays? (?:\\d|a lot|rent)'),
  clave: re('passwords?', 'passcode', 'pin', 'contrasena', 'claves?', 'code is', 'username', 'usuario'),
  direccion: re('address', 'direccion', '\\d{1,5} \\w+(?: \\w+)? (?:street|st|avenue|ave|road|rd|boulevard|lane|drive)', '(?:on|at|in) (?:\\w+ ){1,3}(?:street|avenue|boulevard|road)', 'calle', 'avenida', 'colonia', 'fraccionamiento', '(?:apartment|house|room|floor|departamento|casa) (?:number |numero )?\\d+', 'zip code', 'postal'),
  telefono: new RegExp(`\\d[\\d\\s().-]{5,}\\d|(?:\\b${NUM}\\b[ ,.-]*){6,}|\\b(?:phone|telephone|cell|whatsapp|celular|telefono) (?:number|numero|is|es)\\b|\\bnumero de\\b|@|\\bemail\\b|\\bcorreo\\b`, 'i'),
  documento: re('passports?', 'pasaporte', 'visas?', 'curp', 'rfc', 'ine', 'social security', 'licen[sc]e (?:number|plate)', 'license', 'licencia', 'id (?:card|number)', 'green card', 'immigra\\w*', 'undocumented', 'documentos?', 'documents?'),
};
const sinAcentos = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'");
/** Qué clase de dato delicado es («salud», «dinero»…) o null. */
export const delicado = (t) => { const x = sinAcentos(t); return Object.keys(DELICADO).find((k) => DELICADO[k].test(x)) || (apellido(t) ? 'apellido' : null); };

const RELACION = '(?:boss|friend|teacher|professor|neighbor|roommate|coworker|classmate|brother|sister|mother|father|mom|dad|cousin|uncle|aunt|girlfriend|boyfriend|wife|husband|son|daughter|partner|doctor|manager|amig[oa]|jef[ea]|maestr[oa]|herman[oa]|prim[oa]|novi[oa]|espos[oa]|vecin[oa])';
const LUGAR = /\b(?:in|to|from|at|near|of|visit(?:s|ed|ing)?|around|through|the|like|likes|love|loves|watch(?:es)?|play(?:s)?|play(?:s)? for|en|de|a) $/i;
/** ¿Lleva nombre y apellido de alguien? Dos mayúsculas seguidas que no sean un lugar o, sin mayúsculas, dos palabras raras tras «my boss…». */
function apellido(t) {
  const x = String(t || '');
  for (const m of x.matchAll(/\b[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+ (?:(?:de|del|la|de la) )?[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+/g)) if (m.index > 0 && !LUGAR.test(x.slice(0, m.index))) return true;
  const tras = new RegExp(`\\b(?:${RELACION}|named|called|name is|se llama)(?:'s name)?(?: is| es|,)? ([a-z]+) ([a-z]+)`, 'gi');
  for (const m of sinAcentos(x).toLowerCase().matchAll(tras)) if ([m[1], m[2]].every((w) => w.length > 2 && !COMUN.has(w) && !deLista(w) && !deLista(w.replace(/(?:s|ed|ing)$/, '')))) return true;
  return false;
}
const COMUN = new Set('and from who that this with but because when has have had his her their the for not very was were lives works studies likes plays wants named called name are is am my your our she him them they you'.split(' '));

// ---------- Parecido ----------
const HUECAS = new Set('a an the i am is are was were be been to of in on at for with and or my his her their our your he she it they we has have had do does did not no very really also who that this student they'.split(' '));
const raices = (t) => new Set(palabras(sinAcentos(t)).filter((w) => !HUECAS.has(w)).map((w) => (w.length > 5 ? w.slice(0, 5) : w.replace(/(?:es|s)$/, ''))));
/** El mismo dato dicho de otra manera: «works in a cafe» y «works at a cafe on weekends». */
export function mismoDato(a, b) {
  const [A, B] = [raices(a), raices(b)];
  const comunes = [...A].filter((w) => B.has(w)).length;
  return comunes > 0 && comunes / Math.min(A.size, B.size) >= 0.67;
}

/** Los datos del resumen que se pueden guardar. */
export function aceptar(sesion, propuestos) {
  const mios = sesion.turnos.filter((t) => t.quien === 'yo' && t.texto);
  // Una escena es un juego (lo que dices ahí no es tu vida) y de una charla con un momento de peligro no se guarda nada.
  if (sesion.escenario !== 'libre' || mios.some((t) => t.serio === 'peligro' || serio(t.texto) === 'peligro')) return [];
  const plano = (t) => ` ${palabras(t).join(' ')} `;
  const turnos = mios.filter((t) => !t.repeticion && !t.serio && !serio(t.texto)).map((t) => ({ texto: t.texto, plano: plano(t.texto), raices: raices(t.texto) }));
  const no = db().sobreTiNo || [];
  const out = [];
  for (const x of (Array.isArray(propuestos) ? propuestos : []).slice(0, 3)) {
    const dato = String((x && x.dato) || '').replace(/\s+/g, ' ').replace(/[.!]+$/, '').trim();
    const frase = plano((x && x.frase) || '');
    if (!dato || dato.split(' ').length > 12 || dato.length > 80 || frase.trim().split(' ').length < 3) continue;
    const t = turnos.find((y) => y.plano.includes(frase));
    if (!t) continue; // esa frase no la dijiste, o fue en un momento serio
    if (delicado(dato) || delicado(x.frase) || serio(dato)) continue;
    const suyas = [...raices(dato)];
    if (!suyas.length || suyas.filter((w) => t.raices.has(w)).length * 2 < suyas.length) continue; // el dato dice más de lo que dijiste
    if (no.some((y) => mismoDato(y, dato)) || out.some((y) => mismoDato(y, dato))) continue;
    out.push(dato);
  }
  return out;
}

/** Guarda lo aceptado. Un dato que ya estaba se pone al día y pasa a ser el más reciente. */
export function guardarDatos(sesion, propuestos, hoy = hoyLocal()) {
  const d = db();
  const nuevos = aceptar(sesion, propuestos);
  if (!nuevos.length) return [];
  d.sobreTi = [...(d.sobreTi || []).filter((x) => !nuevos.some((y) => mismoDato(x.dato, y))), ...nuevos.map((dato) => ({ dato, fecha: hoy }))].slice(-TOPE);
  guardar();
  return nuevos;
}

/** Lo borras en Perfil y no vuelve, aunque lo cuentes otra vez. */
export function olvidarDato(dato) {
  const d = db();
  d.sobreTi = (d.sobreTi || []).filter((x) => x.dato !== dato);
  d.sobreTiNo = [...new Set([...(d.sobreTiNo || []), dato])].slice(-200);
  guardar();
}
