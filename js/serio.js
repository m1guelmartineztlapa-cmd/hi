// Fase 8B: ¿lo que acabas de decir es triste o serio? Se decide en el teléfono, ANTES de pedir (0 peticiones a Gemini).
// Por qué existe: con Gemini real, a «My dog died yesterday» la tutora daba el pésame y en el mismo mensaje lanzaba un reto
// («Challenge: name your favorite song»), porque la app le añade avisos de reto, de foco y de frase del día sin mirar qué dijiste.
// En un turno serio, gemini.js no manda esos avisos y tira el reto y la broma si llegan; charla.js usa frases y cara tranquilas.
// Cómo decide: 1) quita lo que solo lo parece («dead tired», «a sad movie», «my phone died»); 2) busca en lo que queda.

const QUIEN =
  "(?:mom|mum|mommy|mother|dad|daddy|father|parents?|grand ?(?:ma|mother|pa|father|parents?|son|daughter|child)|granny|brother|sister|siblings?|son|daughter|kids?|child|children|baby|wife|husband|partner|boyfriend|girlfriend|fiancee?|aunt|uncle|cousin|niece|nephew|friends?|roommate|neighbou?r|teacher|coach|coworker|classmate|dog|cat|puppy|kitten|pet|bird|fish|hamster|rabbit|horse|family)";
const ALGUIEN = `(?:${QUIEN}|he|she|they|someone|somebody|people)`;
const QUIEN_ES =
  '(?:mama|papas?|padres?|madre|abuel[oa]s?|abuelit[oa]s?|herman[oa]s?|hij[oa]s?|bebe|espos[oa]|marido|mujer|novi[oa]|pareja|ti[oa]s?|prim[oa]s?|sobrin[oa]s?|suegr[oa]|cunad[oa]|amig[oa]s?|vecin[oa]|maestr[oa]|companer[oa]|perr[oa]s?|perrit[oa]|gat[oa]s?|gatit[oa]|mascota|familia)';
const PAREJA_ES = '(?:novi[oa]|espos[oa]|pareja|marido|mujer|ex)';
const COSA = '(?:cell ?phone|phone|battery|laptop|computer|tablet|car|motorcycle|engine|internet|wifi|signal|tv|console|controller|watch|(?:head|ear)phones|plants?|flowers?|conversation|joke|character|hero|villain|monster|zombies?)';
const COSA_ES = '(?:celular|cel|telefono|bateria|pila|compu|computadora|laptop|carro|coche|auto|moto|motor|internet|senal|tele|television|consola|control|reloj|audifonos|plantas?|flores|personaje|villano|heroe)';
const OBRA = '(?:movies?|films?|series|shows?|books?|novels?|songs?|music|stor(?:y|ies)|episodes?|anime|cartoons?|poems?|lyrics|ending|scenes?|video ?games?)';
const OBRA_ES = '(?:peliculas?|pelis?|series?|libros?|novelas?|cancion(?:es)?|musica|historias?|cuentos?|capitulos?|episodios?|anime|videojuegos?|escenas?|poemas?)';

const re = (t) => new RegExp(t, 'g');
/** Lo que parece serio y no lo es. Se borra antes de buscar. */
const NO_CUENTA = [
  // inglés
  re('\\bdead (?:tired|serious|line|end|sea|on time|sure|battery)\\b|\\bdeadlines?\\b|\\bdrop dead gorgeous\\b'),
  re('\\b(?:die|died|dies|dying|dead) (?:of|from|with|for)? ?(?:laughing|laughter|boredom|embarrassment|hunger|curiosity|thirst|heat|cold|happiness|excitement|envy)\\b'),
  re('\\b(?:dying (?:to|for)|to die for)\\b'),
  re(`\\b${COSA}(?: \\w+){0,3} (?:die|died|dies|dead|dying)\\b`),
  re(`\\bdead ${COSA}\\b`),
  re('\\bsick (?:of(?! (?:the|his|her) (?:heart|lungs?|kidneys?)\\b)|and tired)\\b|\\bthat is (?:so )?sick\\b|\\bhomesick\\b'),
  re('\\b(?:almost|nearly|gave|give|gives)(?: \\w+){0,3} heart attack\\b'),
  re('\\b(?:study|studies|studying|studied|learn|learning)(?: \\w+)? surgery\\b|\\bstud(?:y|ies|ied|ying) (?:\\w+ ){1,2}(?:in|at) (?:the |a )?hospital\\b|\\bhospital because (?:my|her|his) \\w+ (?:was|is) born\\b|\\bhungry\\b[^.!?]*\\bwant to die\\b|\\bby accident\\b'),
  re('\\b(?:sign|zodiac|horoscope)\\b[^.!?]*\\bcancer\\b|\\bcancer\\b[^.!?]*\\b(?:sign|zodiac|horoscope)\\b'),
  re('\\b(?:work|works|worked|working|job|volunteer\\w*|intern\\w*|nurse|doctor|receptionist|born|next|close|near)(?: \\w+){0,2} (?:in|at|for|to) (?:the |a |an )?(?:\\w+ )?hospital\\b'),
  re('\\b(?:how|where)\\b[^.!?]*\\bhospital\\b'),
  re('\\b(?:band|group|team|meeting)(?: \\w+){0,2} (?:broke|breaking|broken) up\\b'),
  re('\\b(?:are|were|do|did|does|makes?|made) you\\b(?! (?:know|think|remember)\\b)[^.!?]*'), // lo que le preguntas a ella: «Are you sad?»
  re('\\bnot (?:\\w+ ){0,1}(?:sad|worried|sick|ill|depressed|lonely|stupid|dumb|terrible|bad)\\b|\\b(?:do not|never) worry\\b'),
  // español
  re('\\b(?:muert[oa]s?|muero|morirme|morir|morimos|muriendo|murio) (?:de|por) (?:la |el )?(?:hambre|sed|sueno|cansancio|risa|calor|frio|ganas|pena|verguenza|aburrimiento|nervios|miedo|amor|envidia|curiosidad)\\b|\\bme muero por\\b'),
  re(`\\b${COSA_ES}(?: \\w+){0,3} (?:murio|murieron|muert[oa]s?)\\b|\\bmurio (?:el|la|mi|su) ${COSA_ES}\\b`),
  re('\\b(?:trabaj\\w+|enfermer[oa]|doctor[a]?|medic[oa]|practicas|naci|cerca|junto|frente|lado)(?: \\w+){0,2} (?:en|para|de|del|al)(?: el| la| un)? hospital\\b'),
  re('\\bno (?:me siento|estoy|esta|estaba|soy|es) (?:\\w+ ){0,1}(?:triste|preocupad[oa]|enferm[oa]|sol[oa]|deprimid[oa]|mal|tont[oa]|mal[oa])\\b'),
  re('\\b(?:estas|estabas|te sientes|eres) (?:\\w+ ){0,1}(?:triste|preocupad[oa]|enferm[oa]|sol[oa]|tont[oa])\\b'),
];
/** Películas, canciones y libros: la frase entera se ignora, salvo que hable de los tuyos («my…»). */
const FICCION = new RegExp(
  `\\b(?:sad|depressing) ${OBRA}\\b|\\b(?:in|on|about) (?:the|a|an|this|that) (?:\\w+ ){0,2}${OBRA}\\b|\\b${OBRA}\\b.*\\b(?:sad|cry|cried|crying|dies?|died|dead|depressing|heartbroken|broke up)\\b|\\b(?:sad|cry|cried|crying)\\b.*\\b${OBRA}\\b` +
    `|\\b${OBRA_ES} (?:\\w+ ){0,3}(?:triste|deprimente)s?\\b|\\b(?:en|de) (?:la|el|una?|esta|esa|ese) (?:\\w+ )?${OBRA_ES}\\b|\\b${OBRA_ES}\\b.*\\b(?:llore|llorar|murio|muere|triste)\\b`
);
const HISTORIA = /\b(?:die|died|dead|killed|passed away|murio|fallecio)(?: \w+){0,2} (?:in|en)(?: el)? 1\d{3}\b/;
const LOS_MIOS = new RegExp(`\\b(?:my|our) (?:\\w+ ){0,2}${QUIEN}\\b|\\b(?:mi|mis|nuestr[oa]s?) (?:\\w+ ){0,1}${QUIEN_ES}\\b`);

const MUCHO = '(?:(?!not\\b|never\\b|less\\b)\\w+ )';
const NO = '(?:(?!no\\b|nunca\\b)\\w+ )';
const INSULTO = '(?:stupid|dumb|idiot|disaster|useless|loser|failure|worthless|pathetic|moron)';
const INSULTO_ES = '(?:tont[oa]|estupid[oa]|brut[oa]|burr[oa]|inutil|mens[oa]|idiota|torpe|fracas\\w+|pendej[oa]|imbecil|tarad[oa])';
const FATAL = '(?:terrible|bad|awful|horrible|trash|garbage|poor|ugly|worst|broken|ridiculous|embarrassing|disaster)';

const SENALES = {
  peligro: ['\\bkill myself\\b|\\bhurt myself on purpose\\b|\\b(?:want to|wanna) die\\b|\\bnot want to (?:live|be alive)\\b|\\b(?:matarme|suicidarme|quiero morir\\w*|no quiero (?:vivir|seguir viviendo))\\b'],
  muerte: [
    `\\b${ALGUIEN}(?: \\w+){0,4} (?:die|died|dies|dead|dying|passed away|pass away|killed)\\b`,
    '\\b(?:passed away|funeral|burial|suicide|kill (?:myself|himself|herself)|want to die|not want to live)\\b',
    `\\b(?:lost|lose|losing) (?:my|our|his|her) (?:\\w+ ){0,1}${QUIEN}\\b`,
    `\\b(?:put|putting) (?:my|our) (?:\\w+ )?${QUIEN} (?:to sleep(?! (?:at|early|late|every|before|after|with)\\b)|down)\\b|\\bbur(?:y|ied) (?:my|our|him|her|the dog|the cat)\\b|\\bin a coma\\b|\\bmiss (?:my|our) (?:late |dead )?(?:grand ?\\w+|granny)\\b|\\b(?:he|she|they) (?:is|are) (?:not here any ?more|not with (?:us|me) any ?more|gone(?= *[.,!?;]| *$| (?:forever|now)\\b)|in heaven)\\b|\\b(?:say|said|saying) goodbye to (?:my|our) (?:dog|cat|pet|grand\\w+|old dog|old cat)\\b`,
    '\\bl(?:ost|ose|osing) (?:the|her|my|our|a) baby\\b',
    '\\b(?:murio|murieron|fallecio|fallecieron|ha muerto|esta muert[oa]|funeral|velorio|entierro|suicid\\w+|matarme|quiero morir\\w*|no quiero vivir)\\b',
    `\\bperdi a (?:mi|mis|una?) (?:\\w+ ){0,1}${QUIEN_ES}\\b`,
  ],
  enfermedad: [
    `\\b(?:${ALGUIEN}|i|we)(?: \\w+){0,3} (?:am|is|are|was|were|be|been|got|gets|get|feels?|felt|feeling|became) ${MUCHO}{0,2}(?:sick|ill|hospitalized|in pain)\\b(?! at\\b)`,
    `\\b(?:${ALGUIEN}|i|we)(?: \\w+){0,4} (?:in|to|at) (?:the |a |an )?(?:hospital|emergency room|er|icu|intensive care)\\b`,
    '\\b(?:cancer|tumou?r|leukemia|chemo\\w*|diabetes|alzheimer\\w*|dementia|pneumonia|depression|anxiety|panic attacks?|heart attack|surgery|overdose)\\b',
    '\\b(?:have|has|had|got|with|needs?|needed) (?:a |an |the )?(?:\\w+ )?(?:covid|fever|stroke|seizure|operation|accident|miscarriage)\\b|\\bcar (?:accident|crash)\\b|\\bhit by (?:a|the) (?:car|truck|bus|motorcycle|train)\\b',
    `\\b(?:my|our) (?:\\w+ ){0,1}${QUIEN}(?: \\w+){0,2} (?:is|are|was|were) (?:(?:very|really|so) bad(?= *[.,!?;]| *$| (?:now|today|since|because|and)\\b)|(?:very |really |so )?(?:dying|grave|weak)\\b)`,
    '\\bproblems? (?:in|with) (?:the |his |her |my |a )?(?:heart|lungs?|kidneys?|brain|liver|health)\\b|\\b(?:broke|broken|fractured) (?:my|his|her) (?:\\w+ )?(?:leg|arm|foot|hand|back|ankle|wrist|hip|knee|nose)\\b',
    '\\b(?:robbed|mugged|assaulted|kidnapped|asaltaron|secuestraron)\\b',
    '\\b(?:esta|estan|sigue|se puso) (?:muy |bien )?(?:grave|delicad[oa]|desahuciad[oa])\\b|\\bmi (?:\\w+ ){1,2}(?:esta|sigue) muy mal(?:it[oa])?\\b',
    '\\b(?:hospitaliz\\w+|internad[oa]|internaron|terapia intensiva|cuidados intensivos|en coma|tumor|quimio\\w*|operaron|cirugia|depresion|ansiedad|accidente|infarto)\\b',
    `\\b(?:esta|estan|estoy|estaba|estuvo|estuve|sigue|se puso|me puse) ${NO}{0,2}enferm[oa]s?\\b`,
    '\\b(?:esta|estan|estoy|estuvo|estuve|sigue|llevaron|llevamos|lleve|fui|fuimos)(?: \\w+){0,3} (?:en|al) (?:el )?hospital\\b',
  ],
  ruptura: [
    '\\b(?:broke up|break up|breaking up|broken up|broke my heart|broken heart|divorce|divorced|divorcing|cheat(?:ed|s)?(?: on)? me|(?:finished|ended|finish|end) with me|not together any ?more|heart is broken|single again|(?:does|do) not (?:love me|want to see me)|my (?:relationship|marriage) (?:is )?(?:over|finished|ended))\\b|\\b(?:girlfriend|boyfriend|wife|husband|he|she)(?: \\w+){0,2} (?:it is|we are) (?:over|done|finished)\\b|\\b(?:novi[oa]|espos[oa]|pareja) y yo (?:cortamos|terminamos|nos separamos)\\b',
    `\\b(?:${QUIEN}|he|she)(?: \\w+){0,3} (?:left|leave|leaves|dumped|dump) me(?= *[.,!?;]| *$| (?:yesterday|last|this|for|because|and|but|today|after|two|a (?:week|month|year)))`,
    '\\b(?:finish|finished|ended|end|ending|broke) (?:it |things |my relationship )?with (?:my (?:girlfriend|boyfriend|wife|husband|partner|fiancee?|ex)|him|her)\\b(?= *[.,!?;]| *$| (?:yesterday|last|this|because|and|but|today|after|two|a (?:week|month|year)))',
    '\\b(?:termino|corto|rompio) conmigo\\b|\\brompimos\\b|\\bterminamos la relacion\\b|\\btermine con mi (?:novi[oa]|espos[oa]|pareja)\\b|\\bme rompi\\w* el corazon\\b|\\bdivorci\\w+\\b',
    `\\bmi ${PAREJA_ES}(?: \\w+){0,2} me (?:dejo|corto|termino|engano|boto)\\b(?! (?:una?|unos|unas|las?|los|su|plantad[oa]|en)\\b)|\\bme (?:dejo|corto|termino|engano|boto) mi ${PAREJA_ES}\\b`,
  ],
  despido: [
    `\\b(?:got|was|were|been|am|is|get|be) (?:just )?(?:fired|laid off)\\b(?! up)|\\bfired (?:me|him|her|us|half|everybody|everyone|many|my ${QUIEN})\\b`,
    '\\bl(?:ost|ose|osing) (?:my|his|her|their|the) (?:jobs?|work)\\b|\\b(?:am|is) (?:\\w+ )?(?:unemployed|jobless)\\b|\\b(?:have no|do not have|without|no have) (?:a |any )?(?:job|work)(?= *[.,!?;]| *$| (?:now|anymore|and|because|since)\\b)|\\blost everything\\b|\\bjob\\b.*\\blost mine\\b|\\bmy (?:company|job|work|store|factory) (?:closed|is closing|shut down)\\b(?! (?:at|early|late|for|on)\\b)',
    '\\bme (?:despidieron|corrieron del? (?:trabajo|empleo)|quede sin (?:trabajo|empleo))\\b|\\b(?:nos|lo|la|los|las) (?:despidieron|corrieron)\\b|\\bdespidieron a mi\\b|\\bperdi (?:mi|el) (?:trabajo|empleo|chamba)\\b',
  ],
  desanimo: [
    `\\b(?:am|is|are|was|were|feels?|feeling|felt|been|got|get|so|very|really|too) ${MUCHO}{0,2}(?:sad|depress|depressed|hopeless|lonely|devastated|miserable|heartbroken|desperate|worried)\\b`,
    `\\b(?:feels?|feeling|felt) ${MUCHO}{0,2}(?:bad|terrible|awful|horrible|down|alone|lost|empty)\\b`,
    '\\b(?:sad|terrible|bad|horrible) news\\b(?! is that\\b)|\\bmalas noticias\\b|\\b(?:terrible|horrible|awful) (?:day|week|month|year)\\b|\\b(?:day|week|month|year) (?:was|is|has been) (?:\\w+ )?(?:horrible|terrible|awful)\\b|\\b(?:very|really|so) bad day\\b|\\bworst day\\b',
    '\\bi (?:\\w+ ){0,2}(?:cried|cry|crying)\\b(?!.*\\b(?:laugh\\w*|happy|happiness|joy|onions?)\\b)',
    '\\bnothing (?:is )?(?:go|goes|going|works?|working|went) (?:well|right|ok|out)?\\b(?: for me| in my life)?|\\beverything (?:is|goes|was) (?:\\w+ )?(?:bad|wrong|terrible|horrible)\\b|\\b(?:have no|do not have(?: any)?) friends\\b|\\b(?:hard|difficult|bad|dark|terrible) (?:time|moment|days|situation|period)s?\\b(?= *[.,!?;]| *$| (?:in|for|with|now|at|because|since) )|\\bwant to (?:cry|disappear)\\b',
    '\\b(?:mal momento|momento (?:muy )?dificil|mala racha|todo me sale mal|nada me sale bien)\\b',
    '\\b(?:want to|feel like) giv(?:e|ing) up\\b|\\bnobody (?:loves?|likes?|wants?|cares? about|understands?|listens? to|calls?|helps?) me\\b|\\btired of (?:life|living|everything)\\b|\\bnadie me (?:quiere|entiende|habla)\\b',
    '\\bmy (?:\\w+ )?(?:dog|cat|puppy|kitten|pet) (?:is (?:lost|missing)|ran away|run away|disappeared)\\b',
    '\\bi (?:will|am going to|am gonna|would) (?:probably )?fail\\b|\\bi will never (?:learn|speak|be good|be able|improve|understand)\\b|\\bi can not learn\\b',
    `\\b(?:estoy|estaba|me siento|me senti|ando|muy|tan|super) ${NO}{0,2}(?:triste|deprimid[oa]|desanimad[oa]|desesperad[oa]|preocupad[oa]|devastad[oa])\\b`,
    `\\b(?:me siento|me senti|ando) ${NO}{0,1}(?:mal|fatal|sol[oa]|vaci[oa]|perdid[oa])\\b`,
    '\\b(?:llore|llorando|quiero llorar|quiero rendirme|me quiero rendir)\\b(?!.*\\brisa\\b)|\\bvoy a (?:reprobar|fracasar)\\b|\\bnunca voy a (?:aprender|poder|hablar|entender)\\b',
    '\\bdia (?:horrible|terrible|pesimo)\\b|\\bpeor dia\\b',
  ],
  insultarse: [
    `\\bi (?:am|feel|look|sound|was|felt) ${MUCHO}{0,3}${INSULTO}\\b`,
    '\\btoo (?:old|dumb|stupid|slow)(?: and too \\w+)? (?:to|for) (?:learn|speak|this|understand|english|study)\\b',
    '\\bi (?:am|feel) (?:so |very |really |too )?(?:bad|terrible|awful|horrible|no good|not good) (?:at|in|with|for) (?:this|english|languages?|speaking|grammar|pronunciation|learning|everything)\\b',
    `\\bmy (?:english|accent|pronunciation|grammar|level|memory|brain)(?: \\w+)? (?:is|sounds|was) ${MUCHO}{0,2}${FATAL}\\b`,
    '\\bi am not (?:\\w+ )?(?:smart|intelligent|capable)\\b|\\blaugh\\w* at (?:me|my (?:accent|english|pronunciation))\\b',
    '\\bi am the worst (?:in|of) (?:my|the) (?:class|group|school|team)\\b|\\bi am (?:the|a) (?:worst|bad|terrible|horrible) (?:student|person|friend|son|daughter|mother|father|learner|speaker)\\b|\\bsoy (?:el|la) peor\\b|\\bsoy un desastre\\b|\\bi speak (?:\\w+ ){0,2}(?:horrible|terrible|like a baby)\\b',
    '\\bi hate (?:myself|my (?:english|accent|voice|life))\\b|\\b(?:ashamed|embarrassed) (?:(?:of|by|about) (?:myself|my (?:english|accent|pronunciation))|when i (?:speak|talk)|to (?:speak|talk))\\b',
    `\\b(?:soy|me siento|que) ${NO}{0,3}${INSULTO_ES}\\b(?= (?:soy|me siento)| *[.,!?;]| *$| (?:para|en|con|porque|cuando|y|hablando))`,
    '\\bno sirvo para\\b|\\bsoy (?:muy |tan |bien )?(?:mal[oa]|pesim[oa]) (?:para|en|con) (?:esto|el ingles|ingles|los idiomas|todo)\\b|\\b(?:me odio|odio mi (?:ingles|voz|acento|vida))\\b',
    '\\bmi (?:ingles|acento|pronunciacion|nivel) (?:es|esta|suena) (?:\\w+ ){0,2}(?:mal[oa]|horrible|pesim[oa]|terrible|basura|asco)\\b',
  ],
};
for (const k of Object.keys(SENALES)) SENALES[k] = SENALES[k].map((t) => new RegExp(t));

const plano = (t) =>
  String(t || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[‘’`´]/g, "'")
    .replace(/\bi'?m\b/g, 'i am')
    .replace(/\bcan't\b|\bcannot\b/g, 'can not')
    .replace(/\bwon't\b/g, 'will not')
    .replace(/n't\b/g, ' not')
    .replace(/'re\b/g, ' are')
    .replace(/'ll\b/g, ' will')
    .replace(/'ve\b/g, ' have')
    .replace(/(\w)'s\b/g, '$1 is')
    .replace(/[¡¿"«»()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Qué clase de momento serio es («muerte», «enfermedad», «ruptura», «despido», «desanimo», «insultarse») o null.
 * sin: clases que no cuentan (en la escena del médico, estar enfermo es el juego).
 */
export function serio(texto, { sin = [] } = {}) {
  for (let frase of plano(texto).match(/[^.!?;]+[.!?;]*/g) || []) {
    if ((FICCION.test(frase) || HISTORIA.test(frase)) && !LOS_MIOS.test(frase)) continue;
    for (const x of NO_CUENTA) frase = frase.replace(x, ' ');
    frase = frase.replace(/\s+/g, ' ').trim();
    for (const clase of Object.keys(SENALES)) if (!sin.includes(clase) && SENALES[clase].some((x) => x.test(frase))) return clase;
  }
  return null;
}

/** Aviso que acompaña a tu mensaje en un turno serio (en vez de los de reto, foco y frase del día). */
export const AVISO =
  '[SERIOUS] The student has just told you something sad or worrying, or was hard on themselves (in this message or the one before). "reto": null, "broma": null, "frase_nueva": null. "respuesta_en" (and "siguiente" if you correct a mistake): ONE warm, simple sentence, then ONE gentle question about exactly that. No joke, no dare, no story about yourself, no new topic, no language practice. If they put themselves down, disagree kindly and name something they just did well.';

/** Si habla de hacerse daño, el «una frase y una pregunta» de arriba no puede dejar fuera lo importante. */
export const AVISO_PELIGRO = ' EXCEPTION: they may be thinking about hurting themselves. Skip any correction ("correccion": null) and also tell them, simply and kindly, to talk today with someone they trust or a crisis line or emergency number in their country; say it in "respuesta_es" too.';

/** Lo que se añade a los demás avisos: si la app no pudo saberlo antes (audio) o no lo reconoció, lo decide la tutora. */
export const SALVO = ' (IGNORE this note if the student has just said something sad or worrying, or was hard on themselves: then "reto" and "broma" are null and you only ask about that.)';

/** Lo que dice la app por su cuenta al corregir en un turno serio: el banco normal bromea y celebra a gritos. */
export const BANCO = {
  reaccion: ['I hear you. Let me help you say it.', 'I\'m with you. One small thing.'],
  celebra: ['That\'s right. Thank you for telling me.', 'Yes, that\'s it. I\'m listening.'],
  otraVez: ['Take your time. Once more:', 'No rush. Again:'],
  rescate: ['It\'s okay. It goes:', 'That\'s fine. We say:'],
  sigue: ['I\'m here. Do you want to tell me more?'],
};
/** Lo mismo para el peldaño 1, donde la app habla en español («¡Perfecto!» tras «My dog died» tampoco vale). */
export const BANCO_ES = {
  reaccion: ['Te escucho. Te ayudo a decirlo.', 'Aquí estoy. Solo un detalle.'],
  celebra: ['Así se dice. Gracias por contármelo.', 'Eso es. Te escucho.'],
  otraVez: ['Sin prisa, otra vez:'],
  rescate: ['No pasa nada. Se dice así:'],
};
