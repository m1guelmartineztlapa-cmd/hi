// Fase 1.7: fluidez MEDIDA en el teléfono (sin Gemini, sin internet).
// Del audio que ya se graba salen los tramos de voz (energía cada 20 ms); del texto reconocido, las palabras.
// Con eso: palabras por minuto, pausas (huecos ≥ 0,5 s entre la primera y la última voz) y muletillas.
// Las muletillas son «al menos»: el reconocedor del iPhone suele borrar «um» y «eh».

const VENTANA_S = 0.02; // 20 ms
const UNIR_S = 0.25; // huecos más cortos son el espacio normal entre palabras
export const PAUSA_S = 0.5; // a partir de aquí, cuenta como pausa
export const PAUSA_LARGA_S = 1.2;
export const UMBRAL = 0.012; // = el del recorte de silencios de grabadora.js (UMBRAL_VOZ × 0,6)

/**
 * Tramos de voz del audio. Devuelve {tramos: [[ini, fin]…] en s, hablaS (de la 1.ª a la última voz),
 * arranqueS (silencio antes de empezar), pausas: [duración en s…]}.
 */
export function analizarAudio(muestras, tasa, umbral = UMBRAL) {
  const n = Math.max(1, Math.round(tasa * VENTANA_S));
  const voz = [];
  for (let i = 0; i < muestras.length; i += n) {
    let s = 0;
    const fin = Math.min(muestras.length, i + n);
    for (let j = i; j < fin; j++) s += muestras[j] * muestras[j];
    voz.push(Math.sqrt(s / Math.max(1, fin - i)) > umbral);
  }
  const crudos = [];
  let ini = -1;
  voz.forEach((v, k) => {
    if (v && ini < 0) ini = k;
    if (!v && ini >= 0) (crudos.push([ini * VENTANA_S, k * VENTANA_S]), (ini = -1));
  });
  if (ini >= 0) crudos.push([ini * VENTANA_S, voz.length * VENTANA_S]);
  // Unir tramos separados por huecos cortos y quitar chasquidos sueltos (< 60 ms).
  const tramos = [];
  for (const t of crudos) {
    const u = tramos[tramos.length - 1];
    if (u && t[0] - u[1] < UNIR_S) u[1] = t[1];
    else tramos.push([...t]);
  }
  const limpios = tramos.filter((t) => t[1] - t[0] >= 0.06);
  if (!limpios.length) return { tramos: [], hablaS: 0, arranqueS: 0, pausas: [] };
  const pausas = [];
  for (let k = 1; k < limpios.length; k++) {
    const p = limpios[k][0] - limpios[k - 1][1];
    if (p >= PAUSA_S) pausas.push(+p.toFixed(2));
  }
  return {
    tramos: limpios.map(([a, b]) => [+a.toFixed(2), +b.toFixed(2)]),
    hablaS: +(limpios[limpios.length - 1][1] - limpios[0][0]).toFixed(2),
    arranqueS: +limpios[0][0].toFixed(2),
    pausas,
  };
}

// Muletillas en inglés y en español (si se cuela el español). Frases de 2 palabras primero.
const MULETILLAS_2 = ['you know', 'i mean', 'o sea'];
const MULETILLAS_1 = ['um', 'umm', 'uh', 'uhh', 'uhm', 'er', 'erm', 'ah', 'eh', 'ehh', 'hmm', 'mm', 'mmm', 'este', 'pues', 'bueno'];

export function contarMuletillas(texto) {
  let t = ` ${String(texto || '').toLowerCase().replace(/[^a-záéíóúñ' ]+/g, ' ').replace(/\s+/g, ' ')} `;
  let n = 0;
  const lista = [];
  for (const m of MULETILLAS_2) {
    const k = t.split(` ${m} `).length - 1;
    if (k) (n += k, lista.push(m), (t = t.split(` ${m} `).join(' ')));
  }
  for (const w of t.trim().split(' ')) if (MULETILLAS_1.includes(w)) (n++, lista.includes(w) || lista.push(w));
  return { n, lista };
}

const contarPalabras = (texto) => (String(texto || '').match(/[A-Za-z0-9']+/g) || []).length;

/**
 * Medida de un turno hablado. null si es muy corto para medir (< 3 palabras o < 1,5 s de voz).
 * @param texto lo que entendió el teléfono
 * @param audio el resultado de analizarAudio
 */
export function medirTurno(texto, audio) {
  const palabras = contarPalabras(texto);
  if (!audio || palabras < 3 || audio.hablaS < 1.5) return null;
  const m = contarMuletillas(texto);
  return {
    palabras,
    hablaS: audio.hablaS,
    ppm: Math.round((palabras / audio.hablaS) * 60),
    pausas: audio.pausas.length,
    pausasLargas: audio.pausas.filter((p) => p >= PAUSA_LARGA_S).length,
    pausaMax: audio.pausas.length ? Math.max(...audio.pausas) : 0,
    muletillas: m.n,
    listaMuletillas: m.lista,
  };
}

/** Línea corta bajo tu burbuja: «≈ 84 palabras/min · 1 pausa larga». */
export function lineaTurno(m) {
  if (!m) return '';
  const partes = [`≈ ${m.ppm} palabras/min`];
  if (m.pausasLargas) partes.push(`${m.pausasLargas} ${m.pausasLargas === 1 ? 'pausa larga' : 'pausas largas'}`);
  else if (m.pausas) partes.push(`${m.pausas} ${m.pausas === 1 ? 'pausa' : 'pausas'}`);
  else partes.push('sin pausas');
  if (m.muletillas) partes.push(`${m.muletillas} ${m.muletillas === 1 ? 'muletilla' : 'muletillas'}`);
  return partes.join(' · ');
}

const mediana = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.floor((s.length - 1) / 2)] : 0;
};

/** Resumen de la sesión a partir de las medidas de cada turno (las null no cuentan). */
export function resumirSesion(medidas) {
  const ms = (medidas || []).filter(Boolean);
  if (!ms.length) return null;
  const hablaS = ms.reduce((t, m) => t + m.hablaS, 0);
  const pausas = ms.reduce((t, m) => t + m.pausas, 0);
  return {
    turnos: ms.length,
    ppm: Math.round(mediana(ms.map((m) => m.ppm))),
    pausasMin: +((pausas / Math.max(hablaS, 1)) * 60).toFixed(1),
    pausaMax: +Math.max(0, ...ms.map((m) => m.pausaMax)).toFixed(1),
    muletillas: ms.reduce((t, m) => t + m.muletillas, 0),
    palabrasTurno: Math.round(ms.reduce((t, m) => t + m.palabras, 0) / ms.length),
  };
}

/** Comparación con la anterior: {ppm: +12, pausasMin: -1.5} (null si no hay anterior). */
export function comparar(actual, anterior) {
  if (!actual || !anterior) return null;
  return { ppm: actual.ppm - anterior.ppm, pausasMin: +(actual.pausasMin - anterior.pausasMin).toFixed(1) };
}

/** Un consejo de reglas simples (en español), el más útil primero. */
export function consejo(r) {
  if (!r) return '';
  if (r.pausaMax >= 3) return 'Tuviste una pausa de más de 3 s. Si te atoras, di «let me think» o usa una palabra fácil y sigue: es mejor que callarte.';
  if (r.muletillas >= 3) return 'Muchos «um / eh». Prueba a hacer una pausa corta en silencio en vez de la muletilla.';
  if (r.ppm < 60) return 'Hablas despacio: normal en tu nivel. Practica frases cortas completas de un tirón, aunque tengan errores.';
  if (r.pausasMin > 12) return 'Muchas pausas cortas. Piensa la idea entera antes de hablar y dila en bloques de 4-6 palabras.';
  if (r.palabrasTurno < 6) return 'Tus respuestas son cortas. Añade un «because…» o un ejemplo a cada respuesta.';
  if (r.ppm > 165) return 'Vas rápido. Baja un poco la velocidad para que se te entienda cada palabra.';
  return 'Buen ritmo. Siguiente paso: respuestas un poco más largas sin pausas de más de 1 s.';
}
