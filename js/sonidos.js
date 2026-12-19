// Fase 3C: consejos de pronunciación por sonido (lengua, labios, dientes) para los sonidos que más fallan a quien
// habla español. Son REGLAS sobre cómo se escribe la palabra: no hay nota ni medidor de sonidos detrás. Se muestran
// solo cuando el teléfono no entendió una palabra (roja o ámbar) y esa palabra tiene uno de estos sonidos; por eso
// el texto dice «puede ser», no «fallaste este sonido».

const NO_ED = new Set(['need', 'feed', 'seed', 'speed', 'bed', 'red', 'shed', 'hundred', 'sacred', 'naked', 'wicked', 'tired', 'bored', 'used', 'bread', 'breed', 'weed', 'reed', 'indeed', 'proceed', 'exceed', 'succeed', 'freed', 'greed', 'led', 'fed', 'wed', 'sled', 'shred', 'bled']);
const EA_NO_LARGA = new Set(['bread', 'head', 'dead', 'great', 'break', 'steak', 'breakfast', 'weather', 'heavy', 'ready', 'sweater', 'already', 'instead', 'idea', 'area', 'year', 'near', 'hear', 'dear', 'clear', 'learn', 'early', 'earth', 'heart', 'bear', 'wear', 'pear', 'health', 'healthy', 'meant', 'dream', 'read', 'sea']);
const H_MUDA = new Set(['hour', 'hours', 'honest', 'honor', 'heir']);
const SORDAS = /(p|k|f|s|x|sh|ch|c|gh)$/;

/** Cómo suena la -ed de esta palabra: 't', 'd' o 'id' (null si no es una -ed de pasado). */
export function sonidoEd(w) {
  if (!/ed$/.test(w) || w.length < 4 || NO_ED.has(w)) return null;
  const raiz = w.slice(0, -2);
  if (/[td]$/.test(raiz)) return 'id';
  // «liked», «hoped»: la e es de la raíz (like, hope); se mira la consonante de antes.
  const r = raiz.replace(/e$/, '');
  return SORDAS.test(raiz) || SORDAS.test(r) ? 't' : 'd';
}

export const SONIDOS = [
  {
    id: 'th', nombre: 'th',
    hay: (w) => /th/.test(w),
    boca: 'Saca un poquito la punta de la lengua entre los dientes y deja salir el aire. No es «t», ni «d», ni «s».',
    ejemplos: ['think', 'three', 'the', 'mother'],
  },
  {
    id: 'v', nombre: 'v',
    hay: (w) => /v/.test(w),
    boca: 'Apoya los dientes de arriba en el labio de abajo y haz sonar la voz, como una «f» con zumbido. Si juntas los labios, sale «b».',
    ejemplos: ['very', 'seven', 'have', 'visit'],
  },
  {
    id: 's', nombre: 's al empezar',
    hay: (w) => /^s[bcdfgklmnpqtvw]/.test(w),
    boca: 'Empieza directo con un siseo «sss», sin poner una «e» delante: «sss-tudy», no «estudy».',
    ejemplos: ['school', 'study', 'Spain', 'small'],
  },
  {
    id: 'ed', nombre: '-ed',
    hay: (w) => !!sonidoEd(w),
    boca: (w) => {
      const s = sonidoEd(w);
      const como = s === 'id' ? 'suena «id» porque antes hay t o d' : s === 't' ? 'suena «t», sin sílaba extra' : 'suena «d», sin sílaba extra';
      return `En «${w}» la -ed ${como}. La -ed solo suma una sílaba después de t o d (wanted); en lo demás es una consonante pegada (worked = «workt», played = «pleid»).`;
    },
    ejemplos: ['worked', 'played', 'wanted'],
  },
  {
    id: 'sh', nombre: 'sh',
    hay: (w) => /sh|tion|sion|cial/.test(w),
    boca: 'Redondea los labios hacia adelante y sopla sin cerrar la lengua: «shhh», como para pedir silencio. Es más suave que la «ch».',
    ejemplos: ['she', 'shop', 'station'],
  },
  {
    id: 'ch', nombre: 'ch',
    hay: (w) => /ch/.test(w) && !/sch|chr|ache$|^chef|^chem|^chor|^chao|^charact|stomach|technolog|mechanic/.test(w),
    boca: 'Como la «ch» del español, con los labios un poco hacia adelante y un golpe corto. No la alargues en «sh».',
    ejemplos: ['chair', 'cheese', 'watch'],
  },
  {
    id: 'i-larga', nombre: 'i larga',
    hay: (w) => /ee/.test(w) || (/ea/.test(w) && !EA_NO_LARGA.has(w)),
    boca: 'Estira los labios como en una sonrisa y alarga la «i»: «iiit». Si la haces corta, puede salir otra palabra (sheep → ship).',
    ejemplos: ['sheep', 'eat', 'meet', 'please'],
  },
  {
    id: 'i-corta', nombre: 'i corta',
    hay: (w) => /i[bcdfgklmnpstvxz](?![aeiouy])/.test(w) || /^i[ftsn]$/.test(w),
    boca: 'Relaja la boca y hazla muy corta, entre «i» y «e». Si la alargas, dices otra palabra (ship → sheep, live → leave).',
    ejemplos: ['ship', 'sit', 'live', 'big'],
  },
  {
    id: 'h', nombre: 'h',
    hay: (w) => /^h/.test(w) && !H_MUDA.has(w),
    boca: 'Solo un soplo suave, como cuando empañas un espejo. No es muda ni es una «j» fuerte.',
    ejemplos: ['hello', 'house', 'happy'],
  },
  {
    id: 'schwa', nombre: 'vocal floja',
    hay: (w) => w.length >= 4 && (/(er|or|ar)$/.test(w) || /^a[bglwcmn][aeiou]/.test(w)),
    boca: 'La sílaba sin acento casi no suena: una «e» corta y floja. «about» suena «ebáut» y «doctor», «dóctr». Si dices todas las vocales completas, suena a español.',
    ejemplos: ['about', 'doctor', 'banana'],
  },
];

const limpia = (t) => String(t || '').toLowerCase().replace(/[^a-z']/g, '').replace(/'.*$/, '');

/** El primer sonido difícil (por orden de la lista) que tiene la palabra, o null. */
export function sonidoDe(palabra) {
  const w = limpia(palabra);
  if (!w) return null;
  return SONIDOS.find((s) => s.hay(w)) || null;
}

/**
 * Consejos para las palabras que el teléfono no entendió (estado 'falta' o 'parecida'):
 * como mucho `max`, un sonido distinto cada uno. Devuelve [{sonido, palabra, boca, ejemplos}].
 */
export function consejosPara(palabras, max = 2) {
  const out = [];
  for (const p of palabras || []) {
    if (out.length >= max) break;
    const estado = p.estado;
    if (estado && estado !== 'falta' && estado !== 'parecida') continue;
    const texto = p.texto || p.palabra;
    const s = sonidoDe(texto);
    if (!s || out.some((o) => o.sonido === s.id)) continue;
    const w = limpia(texto);
    out.push({ sonido: s.id, nombre: s.nombre, palabra: texto.replace(/^[^A-Za-z']+|[^A-Za-z']+$/g, ''), boca: typeof s.boca === 'function' ? s.boca(w) : s.boca, ejemplos: s.ejemplos.filter((e) => e !== w).slice(0, 3) });
  }
  return out;
}
