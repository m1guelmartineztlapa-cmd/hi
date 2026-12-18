// Fase 3A: reglas fijas para errores típicos de hispanohablante cuyo arreglo es siempre el mismo.
// Gemini Flash Lite a veces los corrige mal («My sister have 25 years» → «My sister has 25 years»: medido el 18-dic).
// Aquí se revisa en el teléfono (0 peticiones): si la frase del alumno tiene uno de estos errores y la corrección de
// Gemini no lo arregla (o no hay corrección), la app pone la corrección buena. Si Gemini ya lo arregló, se respeta.
// Si Gemini arregló otra cosa y dejó este error, la regla se aplica SOBRE su frase modelo (se suman los dos arreglos).

const NUM = '(\\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[- ](?:one|two|three|four|five|six|seven|eight|nine))?';
const SUJETO = "((?:\\b(?:my|your|his|her|our|their|the)\\s+)?[a-z']+)";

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
const sinS = (v) => (/^(does|goes)$/i.test(v) ? v.slice(0, -2) : /ies$/i.test(v) ? v.slice(0, -3) + 'y' : /(ss|sh|ch|x)es$/i.test(v) ? v.slice(0, -2) : /[^s]s$/i.test(v) ? v.slice(0, -1) : v);
const mayus = (t) => t.replace(/^\s*[a-z]/, (c) => c.toUpperCase());

/**
 * Reglas: re = el error en la frase; arreglar(frase) = la frase con el error arreglado; bien(modelo) = ¿la frase modelo
 * ya está bien en eso?; datos(m) = pista, porqué, categoría.
 */
export const REGLAS = [
  {
    id: 'edad',
    // «My sister have 25 years», «I have 28 years old», «he has twenty years»; NO «I have 3 years of experience» ni «She has 10 years working here».
    re: new RegExp(`${SUJETO}\\s+(have|has|had)\\s+${NUM}\\s+years?(\\s+old)?(?=\\s*(?:$|[.,!?;]|and\\b|but\\b|too\\b))`, 'i'),
    arreglar(t) {
      return t.replace(this.re, (m, suj, verbo, n, n2, old) => {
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
    // «He no speak English», «I no like it» → «He doesn't speak», «I don't like». NO «I no longer…», «you no doubt…».
    re: /\b(I|you|we|they|he|she|it)\s+no\s+(?!longer\b|doubt\b|more\b|less\b|one\b|matter\b)([a-z]+)\b/i,
    arreglar(t) {
      return t.replace(this.re, (m, suj, verbo) => `${suj} ${tercera(suj) ? "doesn't" : "don't"} ${tercera(suj) ? sinS(verbo) : verbo}`);
    },
    bien: (modelo) => !/\b(I|you|we|they|he|she|it)\s+no\s+(?!longer\b|doubt\b|more\b|less\b|one\b|matter\b)[a-z]+\b/i.test(modelo),
    datos(t) {
      const m = t.match(this.re);
      const aux = m && tercera(m[1]) ? "doesn't" : "don't";
      return {
        pista: 'no',
        porque_es: `Para negar un verbo no basta «no»: va «${aux}» antes del verbo.`,
        porque_en: `To say no with a verb, use "${aux}" before it, not "no".`,
        categoria: 'negación (presente)',
        nivel: 'not_quite',
      };
    },
  },
  {
    id: 'estado-con-have',
    // «I have hungry / cold / thirsty…» → «I'm hungry»
    re: /\b(I|you|we|they|he|she)\s+(have|has|had)\s+(hungry|thirsty|cold|hot|sleepy|scared|afraid|tired|bored)\b/i,
    arreglar(t) {
      return t.replace(this.re, (m, suj, verbo, adj) => {
        const be = verboSer(suj);
        const ser = /had/i.test(verbo) ? (be === 'are' ? 'were' : 'was') : be;
        return `${suj} ${ser} ${adj}`;
      });
    },
    bien: (modelo) => !/\b(have|has|had)\s+(hungry|thirsty|cold|hot|sleepy|scared|afraid|tired|bored)\b/i.test(modelo),
    datos(t) {
      const m = t.match(this.re);
      const be = m ? verboSer(m[1]) : 'am';
      return {
        pista: m ? m[2] : 'have',
        porque_es: `En inglés «${m ? m[3] : 'hungry'}» se «es»: va con «${be}», no con «${m ? m[2].toLowerCase() : 'have'}».`,
        porque_en: `"${m ? m[3] : 'hungry'}" goes with "${be}", not "${m ? m[2].toLowerCase() : 'have'}".`,
        categoria: 'verbo to be',
        nivel: 'se_dice',
      };
    },
  },
  {
    id: 'am-agree',
    // «I am agree», «I'm not agree», «she is agree»
    re: /\b(I|you|we|they|he|she)\s*(?:am|are|is|'m|'re|'s)\s+(not\s+)?agree\b/i,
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
    re: /\bpeople\s+(is|was|has|doesn't|does)\b/i,
    arreglar(t) {
      const CAMBIO = { is: 'are', was: 'were', has: 'have', "doesn't": "don't", does: 'do' };
      return t.replace(this.re, (m, v) => `people ${CAMBIO[v.toLowerCase()]}`);
    },
    bien: (modelo) => !/\bpeople\s+(is|was|has|doesn't|does)\b/i.test(modelo),
    datos(t) {
      const m = t.match(this.re);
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

/**
 * Revisa la corrección de Gemini contra las reglas fijas.
 * @param correccion la corrección ya normalizada (o null)
 * @param frase lo que dijo el alumno
 * @returns la corrección buena (la de Gemini si ya estaba bien), con «regla» = id si la app la cambió.
 */
export function revisarCorreccion(correccion, frase) {
  const t = String((correccion && correccion.dijiste) || frase || '').trim();
  if (!t) return correccion;
  const regla = REGLAS.find((r) => r.re.test(t));
  if (!regla) return correccion;
  if (correccion && correccion.modelo && regla.bien(correccion.modelo) && !regla.re.test(correccion.modelo)) return correccion;
  // Si la frase modelo de Gemini aún trae el error, se arregla sobre ella (conserva sus otros arreglos); si no, sobre la del alumno.
  const base = correccion && correccion.modelo && regla.re.test(correccion.modelo) ? correccion.modelo : t;
  let modelo = regla.arreglar(base);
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
