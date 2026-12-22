// ¿Terminaste la frase? Se mira en el teléfono, con lo que va escribiendo el reconocimiento (sin internet).
// Si parece completa, la tutora contesta tras una pausa corta; si te quedaste a medias («I went to the…»), te espera
// los segundos de silencio de Perfil, como siempre.
export const PAUSA_LISTA_MS = 1600;
const MINIMO = 4; // con menos palabras se espera más: suele ser un arranque («Yesterday I…»)
// Palabras tras las que casi siempre sigue algo.
const SIGUE = new Set(
  ("and but or so because that which who when where while if then than as like a an the this these those my your his her its our their some any every no very really " +
    "to of in on at for from with about by into onto over under between without after before until during " +
    "i you he she we they it is am are was were be been being do does did don't doesn't didn't have has had can can't could will won't would should must may might i'm i'll i've i'd you're he's she's it's we're they're let's " +
    "want need think say said go going get um uh er hmm well maybe also just more one two").split(' ')
);
export function fraseCompleta(texto) {
  const p = String(texto || '').toLowerCase().replace(/[’]/g, "'").match(/[a-z0-9']+/g) || [];
  return p.length >= MINIMO && !SIGUE.has(p[p.length - 1]);
}
