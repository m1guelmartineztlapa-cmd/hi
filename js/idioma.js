// Fase 2B: ¿esta frase está en español o en inglés? Se decide en el teléfono, sin pedir nada a nadie.
// Sirve para tres cosas: (1) mandar cada frase a la voz con su idioma (el español suena con acento de español),
// (2) aplicar el peldaño (en los peldaños altos la app no dice frases en español aunque Gemini las escriba) y
// (3) medir el % de español de lo que dice la tutora (la tabla del informe de la 2B usa esta misma función).
//
// Regla (decidida por Claude): se cuentan palabras «muy de español» y «muy de inglés» de dos listas cortas; acentos,
// ñ, ¿ y ¡ suman como español. Gana el que tenga más puntos; empate → inglés (la tutora habla en inglés por defecto).
// Lo que va entre «» o comillas dentro de una frase en español es inglés citado («went»): no cuenta como español.

const ES = new Set(
  ('de la que el en y los se del las por con una su para es al lo como más pero sus le ya este sí porque esta muy sin sobre ' +
    'también hasta hay donde desde todo nos durante todos les ni ese eso ante ellos esto antes qué unos yo otro otra él ' +
    'tanto esa estos mucho nada muchos cual poco ella estar estas algo nosotros mi mis tú te ti tu tus ellas cómo dónde cuál ' +
    'cuándo cuánto hoy ahora vamos puedes quieres tienes eres estás está están hola gracias dime entonces pregunta dijiste ' +
    'dilo así bien muy genial claro casi todavía mira dice decir quiere significa palabra frase pasado presente verbo usa usar ' +
    'cuéntame cuéntanos qué tal fin semana bueno buena buenísimo vale oye ayer mañana tarde noche siempre nunca cuando también ' +
    'aquí allí allá tu tienes hiciste fuiste fue era son soy estoy tengo hago puedo quiero sé sabes inglés español gusta gustan ' +
    'gusto tiempo vez veces cosa cosas día días año años trabajo casa familia amigos comida otra otro cada solo sólo mejor peor ' +
    'pequeño grande nuevo nueva primero primera favorito favorita lugar persona gente').split(/\s+/)
);
const EN = new Set(
  ('the is are you i what do did does how to and of it in that have has my your was were for on with can be this so about ' +
    'like at they we he she his her them our their would could should will just very really there here when where why who ' +
    'which been being am not dont don\'t didn\'t it\'s i\'m you\'re that\'s what\'s let\'s tell say said go went going ' +
    'know think want need make made get got good great nice cool yes yeah okay ok well too also more much many some any ' +
    'one two time day today yesterday tomorrow weekend work home family friends food favorite usually always never sometimes ' +
    'try again it better best close almost perfect exactly challenge phrase word means sound sounds fun love enjoy ' +
    'from by an or but if then than as up out down off into over after before because people thing things').split(/\s+/)
);

const sinCitas = (t) => String(t || '').replace(/«[^»]*»|"[^"]*"|“[^”]*”/g, ' ');
const palabrasDe = (t) => (String(t || '').toLowerCase().match(/[\p{L}']+/gu) || []).map((w) => w.replace(/^'+|'+$/g, '')).filter(Boolean);

/** Puntos de español y de inglés de un texto (sin contar lo citado entre comillas). */
export function puntos(texto) {
  const t = sinCitas(texto);
  let es = (t.match(/[¿¡ñáéíóúü]/gi) || []).length * 2;
  let en = 0;
  for (const w of palabrasDe(t)) {
    if (ES.has(w)) es++;
    if (EN.has(w)) en++;
  }
  return { es, en };
}

/** 'es' o 'en' para una frase (empate → 'en'). */
export function idiomaDe(frase) {
  const { es, en } = puntos(frase);
  return es > en ? 'es' : 'en';
}

export const esEspanol = (frase) => idiomaDe(frase) === 'es';

/** Divide un texto en frases, igual que la voz («Hi! How are you?» → ['Hi!', 'How are you?']). */
export function frasesDe(texto) {
  return (String(texto || '').match(/[^.!?…]+(?:[.!?…]+["')\]»]*|$)/g) || []).map((f) => f.trim()).filter(Boolean);
}

/** Cuántas palabras en español y en total tiene lo que se dice (frase a frase; lo citado en inglés cuenta como inglés). */
export function cuenta(texto) {
  let es = 0;
  let total = 0;
  for (const f of frasesDe(texto)) {
    const n = palabrasDe(f).length;
    total += n;
    if (esEspanol(f)) es += palabrasDe(sinCitas(f)).length;
    // En una frase en inglés, la palabra clave en español entre paréntesis («(ayer)», peldaño 4) sí es español.
    else for (const p of String(f).match(/\(([^)]*)\)/g) || []) es += palabrasDe(p).filter((w) => !EN.has(w)).length;
  }
  return { es, total };
}

/** % de palabras en español (0-100, entero). */
export function porcentajeEspanol(texto) {
  const { es, total } = cuenta(texto);
  return total ? Math.round((100 * es) / total) : 0;
}
