// La marca que deja cada estructura en una frase. Sirve de segundo control: si el resumen dice que usaste bien el pasado
// negativo, en tu frase tiene que verse «did not + verbo». El texto llega en minúsculas, sin signos y con las
// contracciones abiertas («didn't» → «did not»), como lo deja palabras() de repeticion.js.
const IRR = '(?:went|had|ate|saw|bought|came|did|made|took|got|gave|said|told|found|left|slept|knew|thought|wrote|drank|ran|met|spent|felt|brought|broke|began|chose|drove|fell|flew|forgot|grew|heard|held|kept|lost|paid|sang|sat|sold|sent|spoke|stood|swam|taught|understood|woke|won|wore|became|built|caught|fought|hid|led|rode|rose|shook|stole|threw)';
const ED = '(?!(?:need|feed|speed|bed|red|bleed|breed|indeed|seed|wed)\\b)[a-z]+ed';
const PART = `(?:been|gone|done|seen|eaten|had|made|taken|got|gotten|given|said|told|found|left|slept|known|thought|written|drunk|run|met|spent|felt|brought|broken|begun|chosen|driven|fallen|flown|forgotten|grown|heard|held|kept|lost|paid|sung|sold|sent|spoken|stood|swum|taught|understood|woken|won|worn|become|built|caught|hidden|ridden|stolen|thrown|cut|put|read|hit|hurt|come|${ED})`;
const YO = '(?:i|you|we|they|people|my [a-z]+s|the [a-z]+s)';
const QUIEN = '(?:i|you|he|she|it|we|they|this|that|there|(?:my|your|his|her|our|their|the) [a-z]+|[a-z]+)';
const ADV = '(?:(?:always|usually|sometimes|never|often|really|also|only|just) )?';
const AUX = '(?:am|are|is|was|were|did|do|does|will|would|can|could|should|may|might|must|not|have to)';
const MES = '(?:january|february|march|april|may|june|july|august|september|october|november|december)';
const DIA = '(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|weekend)s?';
const EMO = '(?:bor|excit|interest|tir|surpris|scar|confus|relax|disappoint|frustrat|annoy|exhaust|amaz|embarrass|stress|shock|fascinat|terrif|worr)';

const R = {
  'a1-01': '\\bi am (?!an? |the |not |from |so |very |[a-z]+ing\\b|\\d)[a-z]+|\\bmy name is\\b|\\bwhat is your name\\b|\\bnice to meet you\\b',
  'a1-02': '\\b(?:am|is|are) (?:not )?\\d+\\b|\\bhow old (?:is|are)\\b',
  'a1-03': '\\b(?:am|is|are) an? [a-z]+',
  'a1-04': '\\b(?:am|is|are) (?:not )?from\\b|\\b(?:is|are) (?:you|he|she|they|(?:your|his|her) [a-z]+) from\\b|\\bwhere (?:am|is|are) [a-z]+(?: [a-z]+)? from\\b',
  'a1-05': '\\b(?:is|are|am) (?:i|you|he|she|it|we|they|your|my|his|her|the|this|that)\\b|\\b(?:yes|no) (?:i|he|she|it|we|they) (?:am|is|are)\\b',
  'a1-06': '\\b(?:am|is|are) not\\b',
  'a1-07': '\\b(?:my|your|his|her|our|their) [a-z]+|\\b(?:this|that) is\\b',
  'a1-08': `\\b${YO} ${ADV}(?!${AUX}\\b|${IRR}\\b|${ED}\\b)[a-z]+`,
  'a1-09': `\\b(?:he|she|it|who|(?:my|your|his|her|our|their|the|this|that) [a-z]+|[a-z]+) ${ADV}(?!(?:is|was|this|his|always|sometimes|yes|as|us|its|does)\\b)(?:has|goes|[a-z]{2,}s)\\b`,
  'a1-10': '\\b(?:i|you|we|they|[a-z]+s|people) do not (?!to\\b)[a-z]+',
  'a1-11': '\\bdoes not (?!to\\b)[a-z]+',
  'a1-12': '\\bdo (?:you|i|we|they|your|my|the|people)\\b|\\b(?:yes|no) (?:i|we|they|you) do\\b',
  'a1-13': '\\bdoes (?!not\\b)[a-z]+ [a-z]+|\\b(?:yes|no) (?:he|she|it) does\\b',
  'a1-14': '\\bthere (?:is|are)\\b|\\b(?:is|are) there\\b',
  'a1-15': '\\b(?:always|usually|sometimes|never|often)\\b|\\bat \\d+',
  'a1-16': '\\bcan (?:not )?(?!to\\b)[a-z]+',
  'a1-17': '\\bcan (?:i|you|we)\\b',
  'a1-18': '\\b(?:am|is|are) (?:not |just |still )?(?!going to\\b)[a-z]+ing\\b',
  'a1-19': `\\b(?:am|is|are) (?:not )?${QUIEN} [a-z]+ing\\b`,
  'a1-20': '\\b(?:like|love|hate|enjoy)s? [a-z]+ing\\b',
  'a1-21': '\\bhow (?:much|many)\\b',
  'a1-22': `\\bin (?:the (?:morning|afternoon|evening|summer|winter|spring|fall)|summer|winter|spring|fall|${MES}|\\d{4})\\b|\\bon (?:the weekend|weekends|${DIA}|${MES}|my birthday|the \\d)|\\bat (?:\\d+|night|noon|midnight)\\b`,
  'a2-01': '\\b(?:was|were)\\b',
  'a2-02': `\\b${ED}\\b`,
  'a2-03': `\\b${IRR}\\b(?! not\\b)`,
  'a2-04': `\\bdid not (?!${IRR}\\b|${ED}\\b|to\\b)[a-z]+`,
  'a2-05': `\\bdid (?:i|you|he|she|it|we|they|your|my|the|his|her) (?!${IRR}\\b|${ED}\\b)[a-z]+|\\b(?:yes|no) [a-z]+ did\\b`,
  'a2-06': '\\b(?:what|where|when|why|who|how)(?: [a-z]+)? did\\b',
  'a2-07': '\\b(?:am|is|are) (?:[a-z]+ ){0,2}going to [a-z]+',
  'a2-08': '\\bwill (?:not )?(?!to\\b)[a-z]+',
  'a2-09': '\\b(?:[a-z]+er|worse|less) than\\b',
  'a2-10': '\\bmore [a-z]+',
  'a2-11': '\\b(?:the|my) (?:best|worst|most [a-z]+|[a-z]+est)\\b',
  'a2-12': '\\bsorry\\b',
  'a2-13': '\\b(?:have|has|had) to [a-z]+',
  'a2-14': '\\bshould (?:not )?(?!to\\b)[a-z]+',
  'a2-15': '\\b(?:have|has) [a-z]+(?: [a-z]+)? ever\\b|\\byes i have\\b|\\bno i have not\\b',
  'a2-16': `\\b(?:have|has|is) never ${PART}\\b|\\b(?:have|has) ${PART}\\b`,
  'a2-17': `\\b(?:have|has|is) (?:always |not )?${PART}\\b.*\\b(?:for|since)\\b|\\bhow long (?:have|has)\\b`,
  'a2-18': '\\bwould (?:not |you |he |she |we |they )?(?:like|love)\\b',
  'a2-19': `\\b${EMO}(?:ed|ing|ied|ying)\\b`,
  'a2-20': '\\b(?:do|does|did|doing|done|make|makes|made|making) (?!not\\b|you\\b|i\\b|he\\b|she\\b|it\\b|they\\b|we\\b)[a-z]+',
  'b1-01': '\\b(?:was|were) (?:not |[a-z]+ )?[a-z]+ing\\b',
  'b1-02': '\\buse(?:d)? to [a-z]+',
  'b1-17': `\\b(?:have|has) (?:not |just |already |never |you |he |she |it |we |they )?${PART}\\b|\\b(?:${IRR}|${ED})\\b.*\\b(?:yesterday|ago|last|when|in \\d{4})\\b|\\bwhen did\\b`,
  'b1-04': '\\b(?:already|yet|just)\\b',
  'b1-05': '\\bif\\b.*\\b(?:will|can)\\b|\\b(?:will|can)\\b.*\\bif\\b',
  'b1-18': '\\b(?:some|any|no)(?:body|one|thing|where)\\b|\\bno one\\b',
  'b1-07': '\\b(?:have|has) to [a-z]+|\\bmust (?:not )?[a-z]+',
  'b1-08': '\\b(?:might|may|could) (?:not )?[a-z]+',
  'b1-09': '\\b[a-z]+ (?:who|that|which) [a-z]+',
  'b1-10': '\\b(?:enjoy|finish|avoid|keep|stop|mind|quit)(?:s|es|ed|ped)? [a-z]+ing\\b|\\b(?:decide|hope|want|plan|need|learn|promise|try|tries|tried)(?:s|d|ed|ned)? to [a-z]+|\\bforward to [a-z]+ing\\b',
  'b1-11': '\\b(?:am|is|are|get|gets|getting|got|was|were|be) (?:not |you |he |she |they )?used to\\b',
  'b1-12': '\\btoo [a-z]+|\\benough\\b',
  'b1-13': `\\b(?:am|is|are|was|were) (?:not |it |(?:the|this|that|your) [a-z]+ )?${PART}\\b`,
  'b1-14': '\\b(?:tell|tells|told|ask|asks|asked) (?:me|you|him|her|us|them|(?:my|the|his|her) [a-z]+) (?:not )?to [a-z]+',
  'b1-15': '\\b[a-z]+ (?:it|them|him|her|me|you|us) (?:out|up|down|away|off|on|back)\\b',
  'b1-16': '\\b(?:tell me|you know|not know|not sure|wonder|not remember) (?:what|where|when|who|why|how|if)\\b',
  'b2-01': '\\bif\\b.*\\bwould\\b|\\bwould\\b.*\\bif\\b',
  'b2-02': '\\bwish(?:es)?\\b',
  'b2-03': `\\bwould (?:not |you |he |she |they )?have ${PART}\\b`,
  'b2-04': `\\b(?:should|could) (?:not )?have ${PART}\\b`,
  'b2-05': `\\bhad (?:not |never |already |just )?${PART}\\b`,
  'b2-06': '\\b(?:have|has|is) (?:not |you |he |she |it |they )?been [a-z]+ing\\b',
  'b2-07': '\\b(?:said|told)\\b|\\basked [a-z]+ (?:where|what|when|if|why|how|who)\\b',
  'b2-08': `\\b(?:must|might|may|can not) (?:not )?have ${PART}\\b`,
  'b2-09': `\\b(?:have|has|had|get|gets|got|having|getting) (?:my|the|your|his|her|our|their) [a-z]+ ${PART}\\b`,
  'b2-10': '\\b(?:although|though|despite|in spite of)\\b',
  'b2-11': '\\bwould (?:you )?rather\\b|\\bprefer\\b',
  'b2-12': '\\bthe (?:more|less|worse|[a-z]+er)\\b.*\\bthe (?:more|less|worse|[a-z]+er)\\b',
  'b2-13': '\\bdepends? on\\b|\\byour point\\b|\\bto some extent\\b|\\bin my opinion\\b|\\bas far as\\b',
  'b2-14': '\\bwhat [a-z ]+ (?:is|was)\\b',
};
// Lo que parece esa estructura y no lo es («I'm used to the cold» no es «I used to…»).
const NO = { 'b1-02': /\b(?:am|is|are|get|gets|getting|got|was|were|be) (?:not )?used to\b/ };
const HUELLAS = Object.fromEntries(Object.entries(R).map(([id, r]) => [id, new RegExp(r)]));

/** ¿Se ve esa estructura en la frase? (texto ya pasado por palabras()) */
export const seVe = (id, texto) => !!HUELLAS[id] && HUELLAS[id].test(texto) && !(NO[id] && NO[id].test(texto));
