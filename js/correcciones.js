// Fase 3A: reglas fijas para errores típicos de hispanohablante cuyo arreglo es siempre el mismo.
// Gemini Flash Lite a veces los corrige mal («My sister have 25 years» → «My sister has 25 years»: medido el 18-dic).
// Aquí se revisa en el teléfono (0 peticiones): si la frase del alumno tiene uno de estos errores y la corrección de
// Gemini no lo arregla (o no hay corrección), la app pone la corrección buena. Si Gemini ya lo arregló, se respeta.
// Si Gemini arregló otra cosa y dejó este error, la regla se aplica SOBRE su frase modelo (se suman los dos arreglos).
// Fase 7D: como corrigen aunque Gemini no vea error, ante la duda se callan. Antes «corregían» frases buenas: «I have hot
// coffee» → «I am hot coffee», «Meeting new people is fun» → «…people are fun».

const NUM = '(\\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[- ](?:one|two|three|four|five|six|seven|eight|nine))?';
const SUJETO = "((?:\\b(?:my|your|his|her|our|their|the)\\s+)?[a-z']+)";
// «I have two years» suele ser tiempo (llevo dos años), no edad; y una carrera o un contrato no cumplen años.
const NO_ES_EDAD = '(?!(?:I|you|we|they)\\s+(?:have|had)\\s+(?:[1-9]|one|two|three|four|five|six|seven|eight|nine)\\s+years?\\b(?!\\s+old))(?!(?:(?:my|your|his|her|our|their|the)\\s+)?(?:career|course|degree|program|contract|project|job|class|school|relationship|experience|plan|guarantee|warranty)\\b)';

/** «am / is / are» según el sujeto («I» → am; you / we / they / plural → are; lo demás → is). */
export function verboSer(sujeto) {
  const s = String(sujeto).trim().toLowerCase();
  const ultima = s.split(/\s+/).pop();
  if (ultima === 'i') return 'am';
  if (['you', 'we', 'they', 'people', 'children', 'kids'].includes(ultima)) return 'are';
  if (/s$/.test(ultima) && !/(ss|us|is|its|his)$/.test(ultima) && s !== ultima) return 'are'; // «my parents», no «Luis»
  return 'is';
}

const tercera = (suj) => /^(he|she|it)$/i.test(suj);
const sinS = (v) => (/^has$/i.test(v) ? 'have' : /^(does|goes)$/i.test(v) ? v.slice(0, -2) : /ies$/i.test(v) ? v.slice(0, -3) + 'y' : /(ss|sh|ch|x)es$/i.test(v) ? v.slice(0, -2) : /[^s]s$/i.test(v) ? v.slice(0, -1) : v);
const mayus = (t) => t.replace(/^\s*[a-z]/, (c) => c.toUpperCase());

// «no» + verbo: solo con verbos que conocemos en su forma base. Con lo demás («I no went», «it no problem») decide Gemini.
const VERBOS = new Set('want like know have need understand speak work live go think remember eat drink sleep study play watch see feel get make do come buy use write listen cook drive travel smoke believe care find help say tell call wait wake walk run take give bring pay open close start finish stop try learn teach dance sing swim love hate enjoy prefer agree mean look seem sound talk ask answer clean wash wear sell send visit meet leave stay spend earn save win lose worry relax rest exercise practice'.split(' '));
const NEGADOS = { can: "can't", will: "won't", could: "couldn't", would: "wouldn't", should: "shouldn't", must: "mustn't", am: 'am not', is: "isn't", are: "aren't", was: "wasn't", were: "weren't" };
const CON_SER = /^(sure|happy|tired|hungry|thirsty|sleepy|sad|angry|ready|married|single|busy|sick|interested|worried|nervous|afraid|scared|bored|here|there|from)$/i;
const NO_VERBO = /\b(I|you|we|they|he|she|it)\s+no\s+([a-z]+)\b/i;
const partesNo = (t) => {
  const m = String(t).match(NO_VERBO);
  if (!m) return null;
  const [todo, suj, palabra] = m;
  const w = palabra.toLowerCase();
  if (NEGADOS[w]) return { todo, suj, clase: /^(am|is|are|was|were)$/.test(w) ? 'ser' : 'modal', palabra: w, va: NEGADOS[w], queda: `${suj} ${NEGADOS[w]}` };
  if (CON_SER.test(w)) return { todo, suj, clase: 'ser', palabra: w, va: `${verboSer(suj)} not`, queda: `${suj} ${verboSer(suj)} not ${palabra}` };
  const base = tercera(suj) ? sinS(palabra) : palabra;
  const aux = tercera(suj) ? "doesn't" : "don't";
  return VERBOS.has(base.toLowerCase()) ? { todo, suj, clase: 'verbo', palabra: w, va: aux, queda: `${suj} ${aux} ${base}` } : null;
};

// «I have hungry», pero no «I have hot coffee»: detrás del adjetivo no puede venir el nombre al que acompaña.
const ESTADO = new RegExp(
  '\\b(I|you|we|they|he|she)\\s+(have|has|had)\\s+((?:very|so|really|too)\\s+)?(hungry|thirsty|cold|hot|sleepy|scared|afraid|tired|bored)\\b(?!\\s+(?:and|or)\\s+(?:cold|hot|warm)\\b)' +
    '(?=\\s*(?:$|[.,!?;:]|(?:and|but|or|so|because|now|today|tonight|right|when|if|at|in|on|of|after|before|all|too|again|already|always|sometimes|yesterday|this|every|since|while|with|from|during|for|then|here|there|also)\\b))',
  'i'
);

// «People is nice», pero no «Helping people is important» ni «the number of people is growing»: ahí el sujeto es otro.
const PEOPLE = /\bpeople\s+(is|was|has|doesn't|does)\b/i;
const DELANTE = '(?:(?:the|some|many|most|other|these|those|all|my|your|our|their|favorite|new|old|young|good|bad|rich|poor)\\s+)*$';
const OTRO_SUJETO = new RegExp(`\\b(?:\\w+ing|of|to|with|for|about|from|by|between|(?:help|meet|know|see|teach|make|understand|love|like|hate|visit|invite|call|find|watch)(?:s|es|ed)?)\\s+${DELANTE}`, 'i');
const CUANTA = new RegExp(`\\b(?:a lot|lots|most|some|many|all|half)\\s+of\\s+${DELANTE}`, 'i');
const peopleSujeto = (t) => {
  const m = String(t).match(PEOPLE);
  return !!m && !OTRO_SUJETO.test(t.slice(0, m.index).replace(CUANTA, ''));
};

/**
 * Reglas: hay(frase) = ¿está el error?; arreglar(frase) = la frase con el error arreglado; bien(modelo) = ¿la frase modelo
 * ya está bien en eso?; datos(frase) = pista, porqué, categoría.
 */
export const REGLAS = [
  {
    id: 'edad',
    // «My sister have 25 years», «I have 28 years old», «he has twenty years»; NO «I have 3 years of experience» ni «She has 10 years working here».
    re: new RegExp(`\\b${NO_ES_EDAD}${SUJETO}\\s+(have|has|had)\\s+${NUM}\\s+years?(\\s+old)?(?=\\s*(?:$|[.,!?;]|and\\b|but\\b|too\\b))`, 'i'),
    hay(t) {
      return this.re.test(t);
    },
    arreglar(t) {
      return t.replace(this.re, (m, suj, verbo) => {
        const pasado = /had/i.test(verbo);
        const be = verboSer(suj);
        const ser = pasado ? (be === 'are' ? 'were' : 'was') : be;
        const num = m.match(new RegExp(NUM, 'i'))[0];
        return `${suj} ${ser} ${num} years old`;
      });
    },
    bien: (modelo) => !/\b(have|has|had)\s+\S+\s+years?\b/i.test(modelo) && /\b(am|is|are|was|were|'m|'s|'re)\s+\S+(\s+years\s+old)?\b/i.test(modelo),
    datos(t) {
      const m = t.match(this.re);
      const verbo = m ? m[2].toLowerCase() : 'have';
      const be = m ? verboSer(m[1]) : 'is';
      const ser = /had/.test(verbo) ? (be === 'are' ? 'were' : 'was') : be;
      const num = m ? m[0].match(new RegExp(NUM, 'i'))[0] : '25';
      return {
        pista: m ? m[2] : 'have',
        porque_es: `La edad va con «${ser}»: «${ser} ${num} (years old)», no con «${verbo}».`,
        porque_en: `Age uses "${ser}": "${ser} ${num} (years old)", not "${verbo}".`,
        categoria: 'verbo to be',
        nivel: 'se_dice',
      };
    },
  },
  {
    id: 'no-verbo',
    // «He no speak English», «I no can go», «I no sure». NO «I no longer…», «you no doubt…», «it no problem».
    hay: (t) => !!partesNo(t),
    arreglar(t) {
      const p = partesNo(t);
      return p ? t.replace(p.todo, () => p.queda) : t;
    },
    bien: (modelo) => !partesNo(modelo),
    datos(t) {
      const p = partesNo(t);
      if (p.clase === 'modal') return { pista: 'no', porque_es: `«${p.palabra}» se niega solo: «${p.va}».`, porque_en: `The negative of "${p.palabra}" is "${p.va}".`, categoria: 'verbos modales', nivel: 'not_quite' };
      if (p.clase === 'ser') return { pista: 'no', porque_es: `Aquí se niega con «${p.va}», no con «no».`, porque_en: `Use "${p.va}" here, not "no".`, categoria: 'verbo to be', nivel: 'not_quite' };
      return {
        pista: 'no',
        porque_es: `Para negar un verbo no basta «no»: va «${p.va}» antes del verbo.`,
        porque_en: `To say no with a verb, use "${p.va}" before it, not "no".`,
        categoria: 'negación (presente)',
        nivel: 'not_quite',
      };
    },
  },
  {
    id: 'estado-con-have',
    // «I have hungry / very cold / thirsty…» → «I'm hungry»
    hay: (t) => ESTADO.test(t),
    arreglar(t) {
      return t.replace(ESTADO, (m, suj, verbo, muy, adj) => {
        const be = verboSer(suj);
        const ser = /had/i.test(verbo) ? (be === 'are' ? 'were' : 'was') : be;
        return `${suj} ${ser} ${muy || ''}${adj}`;
      });
    },
    bien: (modelo) => !ESTADO.test(modelo),
    datos(t) {
      const [, suj, verbo, , adj] = t.match(ESTADO);
      const be = verboSer(suj);
      const ser = /had/i.test(verbo) ? (be === 'are' ? 'were' : 'was') : be;
      return {
        pista: verbo,
        porque_es: `En inglés «${adj}» se «es»: va con «${ser}», no con «${verbo.toLowerCase()}».`,
        porque_en: `"${adj}" goes with "${ser}", not "${verbo.toLowerCase()}".`,
        categoria: 'verbo to be',
        nivel: 'se_dice',
      };
    },
  },
  {
    id: 'am-agree',
    // «I am agree», «I'm not agree», «she is agree»
    re: /\b(I|you|we|they|he|she)\s*(?:am|are|is|'m|'re|'s)\s+(not\s+)?agree\b/i,
    hay(t) {
      return this.re.test(t);
    },
    arreglar(t) {
      return t.replace(this.re, (m, suj, no) => {
        const tercera = /^(he|she)$/i.test(suj);
        if (no) return `${suj} ${tercera ? "doesn't" : "don't"} agree`;
        return `${suj} ${tercera ? 'agrees' : 'agree'}`;
      });
    },
    bien: (modelo) => !/\b(am|are|is|'m|'re|'s)\s+(not\s+)?agree\b/i.test(modelo) && /\bagrees?\b/i.test(modelo),
    datos(t) {
      const m = t.match(this.re);
      return {
        pista: m ? m[0].replace(/\s+(not\s+)?agree$/i, '').split(/\s+/).pop() : 'am',
        porque_es: '«Agree» ya es verbo («estar de acuerdo»): sobra «am / is / are».',
        porque_en: '"Agree" is already a verb: no "am / is / are" before it.',
        categoria: 'verbos',
        nivel: 'almost',
      };
    },
  },
  {
    id: 'people-is',
    hay: peopleSujeto,
    arreglar(t) {
      const CAMBIO = { is: 'are', was: 'were', has: 'have', "doesn't": "don't", does: 'do' };
      return t.replace(PEOPLE, (m, v) => `people ${CAMBIO[v.toLowerCase()]}`);
    },
    bien: (modelo) => !peopleSujeto(modelo),
    datos(t) {
      const m = t.match(PEOPLE);
      return {
        pista: m ? m[1] : 'is',
        porque_es: '«People» es plural (las personas): va con «are», no con «is».',
        porque_en: '"People" is plural: use "are", not "is".',
        categoria: 'concordancia',
        nivel: 'almost',
      };
    },
  },
];

/** Fase 8B: pasa TODAS las reglas a la frase modelo, las veces que haga falta («She have 20 years and my brother have 25 years»). */
function sinFallos(modelo) {
  for (const r of REGLAS) for (let i = 0; i < 4 && r.hay(modelo); i++) modelo = r.arreglar(modelo);
  return modelo;
}

/**
 * Revisa la corrección de Gemini contra las reglas fijas.
 * @param correccion la corrección ya normalizada (o null)
 * @param frase lo que dijo el alumno
 * @returns la corrección buena (la de Gemini si ya estaba bien), con «regla» = id si la app la cambió.
 */
export function revisarCorreccion(correccion, frase) {
  const t = String((correccion && correccion.dijiste) || frase || '').replace(/[’‘]/g, "'").trim();
  if (!t) return correccion;
  const regla = REGLAS.find((r) => r.hay(t));
  // Lo que explica Gemini ya está bien, pero su frase modelo aún puede traer otro error de estos: se arregla sin cambiar la explicación.
  const pulida = () => {
    const m = sinFallos(correccion.modelo);
    return m === correccion.modelo ? correccion : { ...correccion, modelo: mayus(m), mejor: mayus(m), regla: correccion.regla || 'modelo' };
  };
  if (!regla) return correccion && correccion.modelo ? pulida() : correccion;
  if (correccion && correccion.modelo && regla.bien(correccion.modelo) && !regla.hay(correccion.modelo)) return pulida();
  // Si la frase modelo de Gemini aún trae el error, se arregla sobre ella (conserva sus otros arreglos); si no, sobre la del alumno.
  const base = correccion && correccion.modelo && regla.hay(correccion.modelo) ? correccion.modelo : t;
  let modelo = sinFallos(regla.arreglar(base));
  modelo = mayus(modelo.trim());
  if (!/[.!?]$/.test(modelo)) modelo += '.';
  const d = regla.datos(t);
  return {
    ...(correccion || { importancia: 'alta', tipo_explicacion: 'regla' }),
    dijiste: t,
    modelo,
    mejor: modelo,
    pista: d.pista,
    porque_es: d.porque_es,
    por_que: d.porque_es,
    porque_en: d.porque_en,
    categoria: d.categoria,
    nivel: d.nivel,
    importancia: 'alta',
    regla: regla.id,
  };
}

/**
 * Fase 7D: quita del repaso los «errores» que las reglas de antes marcaron en frases que estaban bien.
 * Solo toca los que llevan el texto de esas dos reglas y que hoy ya no se corregirían. Devuelve cuántos quitó.
 */
export function quitarFalsos(d) {
  const falso = (e) => /^(En inglés «.+» se «es»: va con «|«People» es plural)/.test(e.por_que || '') && !!e.dijiste && !revisarCorreccion(null, e.dijiste);
  const antes = (d.errores || []).length;
  if (antes) d.errores = d.errores.filter((e) => !falso(e));
  return antes - (d.errores || []).length;
}
