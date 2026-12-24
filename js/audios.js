// Fase 8C: audios para entrenar y medir el oído. Escritos para hi. Se cargan solo al abrir «Escucha» o la parte de escucha del examen.
//
// Cada línea del guion empieza por la voz que la dice. «^» marca las dos frases que luego se dictan (solo en la práctica).
// Cada frase se pide a la voz por separado: así se resalta justo cuando suena y se puede repetir sola y despacio.
// Preguntas: [pregunta, buena, mal, mal, porqué]. En la práctica: un dato, un motivo y algo que hay que deducir; el examen añade
// otro dato. La pantalla baraja las opciones. El título y el contexto se ven antes de oír: no pueden dar ninguna respuesta.

/** Voces del servicio y si suenan a mujer (f) o a hombre (m), para elegir una parecida en el teléfono si el servicio falla. Emma no está: es la de Zuri.
 * Andrew tampoco: el servicio falló en 9 de 12 peticiones suyas (medido con fiabilidad.mjs). Ava y Brian, sin «Multilingual»: tardan la mitad. */
export const VOCES = {
  ava: ['en-US-AvaNeural', 'f'],
  jenny: ['en-US-JennyNeural', 'f'],
  aria: ['en-US-AriaNeural', 'f'],
  michelle: ['en-US-MichelleNeural', 'f'],
  brian: ['en-US-BrianNeural', 'm'],
  guy: ['en-US-GuyNeural', 'm'],
  christopher: ['en-US-ChristopherNeural', 'm'],
  eric: ['en-US-EricNeural', 'm'],
  roger: ['en-US-RogerNeural', 'm'],
  steffan: ['en-US-SteffanNeural', 'm'],
};

const corta = (f) => f.split(/\s+/).length < 3;
/** Un turno en frases. Las de una o dos palabras («Oh, no!») van pegadas a la siguiente: sueltas sonarían a golpes. */
export function enFrases(t) {
  const out = [];
  for (const f of (t.match(/[^.!?…]+(?:[.!?…]+["')\]]*|$)/g) || []).map((x) => x.trim()).filter(Boolean)) {
    if (out.length && corta(out.at(-1))) out.push(`${out.pop()} ${f}`);
    else out.push(f);
  }
  if (out.length > 1 && corta(out.at(-1))) out.push(`${out.splice(-2, 1)[0]} ${out.pop()}`);
  return out;
}

const A = (id, tipo, titulo, contexto, guion, glosario, preguntas) => {
  const frases = [];
  const dictado = [];
  for (const linea of guion.trim().split('\n')) {
    const [, voz, t] = linea.match(/^\s*([a-z]+): (.*)$/);
    for (const f of enFrases(t)) {
      if (f.includes('^')) dictado.push(frases.length);
      frases.push({ voz, t: f.replace('^', '') });
    }
  }
  return {
    id, tipo, titulo, contexto, frases, dictado,
    nivel: id.match(/[ab][12]/)[0].toUpperCase(),
    glosario: glosario.map(([en, es]) => ({ en, es })),
    preguntas: preguntas.map(([q, bien, mal1, mal2, porque]) => ({ q, opciones: [bien, mal1, mal2], porque })),
  };
};

/** Práctica: 12 de A1 y 12 de A2, la mitad diálogos. */
export const AUDIOS = [
  // ---------- A1 ----------
  A('e-a1-1', 'dialogo', 'At the airport', 'Un pasajero habla con una empleada del aeropuerto.',
    `jenny: Good morning. Can I help you?
    eric: Yes, please. Is this the plane to Miami?
    jenny: No, this one goes to Chicago. ^Your plane is at another gate. It's number twenty.
    eric: Twenty? Is it far?
    jenny: It's ten minutes from here. But don't run. Your plane is late today.
    eric: Good! ^Then I can have breakfast first.
    jenny: There's a restaurant next to your gate. The coffee is very bad, but the eggs are great.`,
    [['plane', 'avión'], ['gate', 'puerta de embarque'], ['breakfast', 'desayuno'], ['eggs', 'huevos']],
    [
      ['Which gate does the man need?', 'Gate twenty', 'Gate ten', 'Gate twelve', '«It\'s number twenty». El diez son los minutos que hay que caminar.'],
      ["Why doesn't he need to run?", 'His plane is late.', 'The gate is very near.', 'There is a bus to his gate.', "«Don't run. Your plane is late today». La puerta está a diez minutos."],
      ['What is good at the restaurant?', 'Only the eggs', 'Only the coffee', 'The eggs and the coffee', '«The coffee is very bad, but the eggs are great».'],
    ]),
  A('e-a1-2', 'dialogo', 'A new shirt', 'Una clienta compra ropa para su hijo.',
    `brian: Hi! Can I help you?
    ava: Yes, please. ^How much is this blue shirt?
    brian: It's twenty dollars.
    ava: Do you have it in red? My son loves red.
    brian: Yes, we do. The red shirts are over there, and today they're only fifteen dollars.
    ava: Great! Is this one a good size for him?
    brian: That's a small. How old is your son?
    ava: He's twenty-five, and he plays basketball.
    brian: Oh! ^Then he needs a very big shirt.`,
    [['shirt', 'camisa'], ['size', 'talla'], ['over there', 'por allá'], ['basketball', 'baloncesto']],
    [
      ['How much is a red shirt today?', 'Fifteen dollars', 'Twenty dollars', 'Fifty dollars', 'La azul cuesta veinte; la roja, hoy, quince («fifteen», no «fifty»).'],
      ['Why does the woman ask for red?', 'Her son likes that color.', 'It is for his basketball team.', 'It is cheap today.', '«My son loves red». El precio lo sabe después, y del equipo no dice nada.'],
      ['What does the man think about her son at first?', 'He is a little boy.', 'He is very strong.', 'He plays basketball.', 'Se sorprende («Oh!») al saber que tiene 25 años y juega al baloncesto.'],
    ]),
  A('e-a1-3', 'dialogo', "I can't sleep", 'Un paciente habla con su doctora.',
    `aria: Good afternoon. What's the problem?
    eric: I'm always tired. I can't sleep at night.
    aria: Do you drink coffee?
    eric: Yes, but only in the morning. I have six cups.
    aria: Six! And do you use your phone in bed?
    eric: No, never. ^I work in bed, on my computer.
    aria: Every night?
    eric: Yes, from ten to one.
    aria: Okay. ^Leave your computer in the kitchen, please. And have one cup of coffee, not six.`,
    [['tired', 'cansado'], ['coffee', 'café'], ['cup', 'taza'], ['kitchen', 'cocina']],
    [
      ['How many cups of coffee does the man drink?', 'Six', 'One', 'Four', '«I have six cups». Una es lo que le pide la doctora.'],
      ["Why is the man's bed a problem?", 'He works there.', 'He uses his phone there.', 'He drinks coffee there.', '«I work in bed, on my computer». El teléfono no lo usa nunca en la cama.'],
      ['What does the doctor think about coffee?', 'A little is okay.', "It isn't the problem.", 'He needs to stop today.', 'Le deja una taza al día: no se lo quita del todo.'],
    ]),
  A('e-a1-4', 'dialogo', 'The first day', 'Dos compañeros se conocen en la oficina.',
    `guy: Hi! Are you new here?
    michelle: Yes, it's my first day. I'm Laura.
    guy: Nice to meet you, Laura. I'm Dave. We have lunch at one. The kitchen is on the fourth floor.
    michelle: Great, thanks.
    guy: And one more thing. ^Please don't use the white cups.
    michelle: Why not?
    guy: They're for our boss. She has twelve, and she loves them.
    michelle: Oh, no, the white cups! ^There's one on my table right now!
    guy: Quick! She's in a meeting, but it ends in five minutes.`,
    [['lunch', 'almuerzo'], ['kitchen', 'cocina'], ['cups', 'tazas'], ['boss', 'jefa']],
    [
      ['Where is the kitchen?', 'On the fourth floor', 'On the second floor', 'On the fifth floor', '«The kitchen is on the fourth floor».'],
      ['Why do they have only five minutes?', "Their boss's meeting ends soon.", 'A meeting starts in five minutes.', 'Their lunch ends in five minutes.', 'La jefa está en una reunión, y termina en cinco minutos.'],
      ['What does Laura need to do now?', 'Take something back', 'Go to a meeting', 'Have lunch with her boss', 'Tiene una taza de la jefa en su mesa: hay que devolverla antes de que salga.'],
    ]),
  A('e-a1-5', 'dialogo', 'The guitar', 'Una vecina toca a la puerta de su vecino.',
    `ava: Hello. I'm Grace, from apartment six.
    roger: Hi, Grace. I'm Oscar. Is there a problem?
    ava: Well, I can hear your guitar every night.
    roger: I'm so sorry! Is it very loud?
    ava: No, it isn't. ^But you always play the same song.
    roger: I know. I'm learning it for my wedding. My girlfriend loves it.
    ava: That's nice. When is the wedding?
    roger: In October.
    ava: October? But it's only May! That's five months. ^Can you learn another song, please?`,
    [['guitar', 'guitarra'], ['loud', 'fuerte'], ['wedding', 'boda'], ['apartment', 'apartamento']],
    [
      ['When is the wedding?', 'In October', 'In May', 'In June', '«In October». Mayo es el mes en que hablan.'],
      ['Why is Grace at the door?', 'He only plays one song.', 'His guitar is very loud.', 'She wants to learn with him.', '«You always play the same song». Dice que no suena fuerte.'],
      ['What does Grace think about the date?', 'It is a long time from now.', 'It is a nice month for a wedding.', 'It is very soon.', "«But it's only May!»: le quedan cinco meses de la misma canción."],
    ]),
  A('e-a1-6', 'dialogo', 'Free on Saturday', 'Dos amigos hablan por teléfono.',
    `brian: Hi, Nina! Are you free on Saturday?
    jenny: I work in the morning, but I'm free in the afternoon. Why?
    brian: There's a soccer game at four. I have two tickets.
    jenny: Soccer? Leo, you know me. ^I don't like watching soccer.
    brian: I know. But there's a concert after the game.
    jenny: A concert? Who's singing?
    brian: Your favorite band.
    jenny: Okay! What time can we meet?
    brian: At three. ^You can bring a book for the game.`,
    [['soccer', 'fútbol'], ['tickets', 'boletos'], ['concert', 'concierto'], ['band', 'grupo de música']],
    [
      ['What time is the game?', 'At four', 'At three', 'At two', 'El partido es a las cuatro; quedan a las tres.'],
      ['Why does Nina say yes?', 'She wants to hear the band.', 'She likes soccer games.', 'She is free all day Saturday.', 'El fútbol no le gusta; cambia de idea al oír quién canta.'],
      ['What does Nina probably do during the game?', 'She reads.', 'She sings.', 'She talks to Leo.', 'No le gusta el fútbol, y Leo le dice que lleve un libro para el partido.'],
    ]),
  A('e-a1-7', 'aviso', 'Attention, please', 'Un aviso en el aeropuerto.',
    `christopher: Attention, please. This is a message for the passengers on flight nine to Boston. Your new gate is four, not fourteen. There is a small problem with a door, and we are changing the plane. ^The new plane leaves at six thirty. There is free food and water for you at the gate. Also, we have a black phone here. There is a big white dog in the picture on it. Is it yours? ^Please come and talk to us.`,
    [['passengers', 'pasajeros'], ['flight', 'vuelo'], ['gate', 'puerta de embarque'], ['plane', 'avión']],
    [
      ['What is the new gate?', 'Gate four', 'Gate fourteen', 'Gate nine', '«Your new gate is four, not fourteen». Nueve es el número del vuelo.'],
      ['Why are they changing the plane?', 'It has a bad door.', 'The weather is bad.', 'It is very small.', '«There is a small problem with a door».'],
      ['Who needs to go and talk to them?', 'A person without a phone', 'A person without a seat', 'A person with a child', 'Tienen un teléfono perdido y buscan a su dueño.'],
    ]),
  A('e-a1-8', 'mensaje', 'At the store', 'Una mamá deja un mensaje de voz desde el supermercado.',
    `michelle: Hi, Danny, it's Mom. I'm at the store with your list. I have the eggs, the fish and the water. ^But I can't read number four. Is it rice, or is it ice? Please call me. The store closes at eight thirty, and it's eight now. You aren't answering, so I'm buying rice and ice. ^There is no number five on your list. So number five is chocolate, and it's for me. Bye!`,
    [['eggs', 'huevos'], ['rice', 'arroz'], ['ice', 'hielo'], ['chocolate', 'chocolate']],
    [
      ['What time does the store close?', 'At eight thirty', 'At eight', 'At nine thirty', '«The store closes at eight thirty». Las ocho es la hora del mensaje.'],
      ['Why does Mom call Danny?', "She can't read one word.", "She can't find the eggs.", "She doesn't have his list.", "«I can't read number four»: no sabe si dice «rice» o «ice»."],
      ["How many things are on Danny's list?", 'Four', 'Five', 'Six', '«There is no number five on your list»: el quinto, el chocolate, lo añade ella.'],
    ]),
  A('e-a1-9', 'mensaje', 'A message for Paul', 'Un mensaje de voz del consultorio de la doctora.',
    `aria: Good afternoon. This is a message for Paul Green, from Doctor Lane's office. You have an appointment on Tuesday at ten. ^But she's sick, and she isn't working this week. Can you come next Monday at eleven? You have a blood test that day, so please don't eat breakfast. ^You can only drink water in the morning. Please call us today before six. Doctor Lane also says, "Don't drink cold water." She's sick, but she's still a doctor!`,
    [['sick', 'enferma'], ['blood test', 'análisis de sangre'], ['breakfast', 'desayuno'], ['appointment', 'cita']],
    [
      ['When is the new appointment?', 'Monday at eleven', 'Tuesday at ten', 'Thursday at eleven', 'La del martes a las diez se cambia al próximo lunes.'],
      ['Why is the office changing the day?', "Doctor Lane isn't well.", 'Doctor Lane is on a trip.', 'The office is closed that day.', "«She's sick, and she isn't working this week»."],
      ['Paul is on the bus to his new appointment. What is he probably thinking about?', 'Food', 'Work', 'His bed', 'No puede desayunar por el análisis: llega con el estómago vacío.'],
    ]),
  A('e-a1-10', 'anecdota', 'The night bus', 'Un conductor de autobús habla de su trabajo.',
    `eric: I drive a bus at night. My first passenger is always the same old man. ^He sits behind me with his little dog. He doesn't go to work, and he doesn't visit his family. He goes to the last stop, and then he comes back with me. He can't sleep, and he likes talking. We talk about food, about music and about the dog. ^On Sundays I don't work. My house is very quiet, and I don't like it.`,
    [['passenger', 'pasajero'], ['behind', 'detrás de'], ['stop', 'parada'], ['quiet', 'silenciosa']],
    [
      ['Where does the old man sit?', 'Behind the driver', 'Next to the door', 'At the back of the bus', '«He sits behind me», dice el conductor.'],
      ['Why does the old man take the bus?', "He can't sleep.", 'He comes home from work.', 'He visits his son.', "«He can't sleep, and he likes talking». No va a trabajar ni a ver a nadie."],
      ['What does the driver want on Sundays?', 'Somebody to talk to', 'A very quiet day', 'Time to sleep', 'En casa hay silencio y no le gusta: le falta la charla con el señor.'],
    ]),
  A('e-a1-11', 'aviso', 'Before we close', 'Un aviso en un supermercado.',
    `steffan: Good evening, everybody. This is the store manager. ^We close in fifteen minutes. The fish is half price now, and there is free bread at the door. ^There is also a little boy here with me. His name is Toby, and he's four years old. He isn't sad. He's eating a very big cookie, and he's telling me about his dog. His father is here in the store. Toby says, "My father is always lost."`,
    [['bread', 'pan'], ['half price', 'a mitad de precio'], ['cookie', 'galleta'], ['lost', 'perdido']],
    [
      ['What is half price now?', 'The fish', 'The bread', 'The cookies', '«The fish is half price now». El pan es gratis.'],
      ['Why is Toby happy?', 'He has something to eat.', 'He can see his father.', 'He has a new dog.', "«He isn't sad. He's eating a very big cookie». Su papá no está con él."],
      ['For Toby, who has a problem?', 'His father', 'Toby', 'The manager', 'Toby está tranquilo; para él, el que siempre se pierde es su papá.'],
    ]),
  A('e-a1-12', 'mensaje', 'Are you at home?', 'Una vecina deja un mensaje de voz.',
    `jenny: Hi, it's Rita, your neighbor from the third floor. ^I'm at my sister's house this week. There's a man at my door, and I can see him on my phone. He has a blue jacket and a big box. He isn't leaving. ^Now he's sitting on the floor! Can you go and talk to him, please? Oh, wait. He's looking at the camera. It's my brother! And today is my birthday!`,
    [['neighbor', 'vecina'], ['jacket', 'chaqueta'], ['camera', 'cámara'], ['birthday', 'cumpleaños']],
    [
      ['Where is Rita?', "At her sister's house", 'At home, on the third floor', 'At the office', '«I\'m at my sister\'s house this week». Ve la puerta por el teléfono.'],
      ['Why does Rita need help?', "She doesn't know who is at her door.", "She can't open her door.", 'She has a very big box.', 'Hay un hombre en su puerta que no se va, y todavía no sabe quién es.'],
      ['What is probably in the box?', 'A present for Rita', 'Something from a store', 'Something for the neighbor', 'Es su hermano, y hoy es el cumpleaños de Rita.'],
    ]),

  // ---------- A2 ----------
  A('e-a2-1', 'dialogo', 'The black bag', 'Una pasajera pide ayuda en el aeropuerto.',
    `aria: Hello. I was on the flight from Denver, and my bag didn't arrive.
    guy: I'm sorry about that. What color is it?
    aria: It's black, and it has four wheels.
    guy: I've seen forty black bags today. Is there a name on it?
    aria: No, but there's a lot of cheese in it. My grandmother made it for me.
    guy: Cheese? Then I know where it is. ^The police dog found it an hour ago. He sat down next to it, and he didn't want to leave.
    aria: Oh, no! Are the police angry?
    guy: No, they're laughing. ^But I think your bag is lighter now.`,
    [['bag', 'maleta'], ['flight', 'vuelo'], ['wheels', 'ruedas'], ['cheese', 'queso'], ['lighter', 'más ligera']],
    [
      ['How many black bags did the man see today?', 'Forty', 'Four', 'Fourteen', '«I\'ve seen forty black bags». Cuatro son las ruedas.'],
      ['Why did the dog stop at the bag?', 'It had food in it.', 'It had a lot of money in it.', "It didn't have a name on it.", 'La maleta iba llena de queso.'],
      ['What is the woman probably going to find in her bag?', 'Less than before', "Another person's things", 'A letter from the police', '«Your bag is lighter now»: el perro se comió una parte del queso.'],
    ]),
  A('e-a2-2', 'dialogo', 'The lamp', 'Una clienta vuelve a una tienda.',
    `michelle: Hi. I bought this lamp here last week, and I'd like to return it.
    christopher: Sure. Is it broken?
    michelle: No, it works very well.
    christopher: Is it too big?
    michelle: No, the size is perfect. The problem is my cat. She's afraid of it. ^She hasn't come into the living room for five days.
    christopher: I see. Do you have the receipt?
    michelle: No, I'm sorry. I lost it.
    christopher: Then I can't give you the money, but you can choose another lamp. This one is smaller, but it's ten dollars more.
    michelle: That's fine. ^It's cheaper than a new cat.`,
    [['lamp', 'lámpara'], ['return', 'devolver'], ['receipt', 'recibo'], ['cat', 'gata'], ['afraid of', 'con miedo de']],
    [
      ['When did the woman buy the lamp?', 'Last week', 'Yesterday', 'Last month', '«I bought this lamp here last week».'],
      ["Why doesn't she want the lamp?", "Her cat doesn't like it.", "It doesn't work well.", 'It is too big for her.', 'Funciona y el tamaño es perfecto, pero la gata le tiene miedo.'],
      ['What does the woman do in the end?', 'She pays a little more.', 'She gets her money back.', 'She takes the same lamp home.', 'Acepta otra lámpara que cuesta diez dólares más.'],
    ]),
  A('e-a2-3', 'dialogo', 'A bad foot', 'Un paciente cuenta a su doctora qué le pasó.',
    `ava: So, Hugo, what happened to your foot?
    steffan: I hurt it on Sunday. I played soccer with my kids.
    ava: Did you fall?
    steffan: No. My team won, and I was so happy that I jumped on a chair. The chair was very old.
    ava: I see. Well, your foot isn't broken, but you have to rest for two weeks.
    steffan: Two weeks? But we have another game on Saturday!
    ava: ^You can't play, and you shouldn't drive.
    steffan: Can I go and watch?
    ava: Yes, but please sit on the grass. ^And don't jump when they win.`,
    [['hurt', 'lastimé'], ['won', 'ganó'], ['rest', 'descansar'], ['grass', 'pasto'], ['jump', 'saltar']],
    [
      ['How long does Hugo have to rest?', 'Two weeks', 'Until Saturday', 'Two days', '«You have to rest for two weeks». El sábado es el próximo partido.'],
      ['Why did Hugo hurt his foot?', 'He jumped on a chair.', 'He fell in the game.', 'One of his kids hit him.', 'No se cayó jugando: se subió de un salto a una silla vieja para celebrar.'],
      ['Why does the doctor want him on the grass?', 'It is safer than a chair.', 'It is good for his foot.', 'He can see the game better.', 'Se lastimó al saltar sobre una silla vieja: mejor que se siente en el pasto.'],
    ]),
  A('e-a2-4', 'dialogo', 'The report', 'Dos compañeros hablan en la oficina.',
    `jenny: You look terrible. Did you sleep last night?
    brian: Only two hours. ^I had to finish the report for the meeting.
    jenny: Which meeting?
    brian: Today's meeting, at ten.
    jenny: But it isn't today. It's next Thursday. The boss is in Dallas with a customer.
    brian: What? Are you sure?
    jenny: Yes. She sent us an email yesterday afternoon. Didn't you see it?
    brian: No, I didn't open my email. I was too busy with the report!
    jenny: ^Well, now you have a week to make it better.
    brian: No, thanks. Now I have a week to sleep.`,
    [['terrible', 'fatal'], ['report', 'informe'], ['customer', 'cliente'], ['too busy', 'demasiado ocupado'], ['make it better', 'mejorarlo']],
    [
      ['When is the meeting?', 'Next Thursday', 'Today at ten', 'Tomorrow afternoon', 'Él creía que era hoy a las diez; se cambió al próximo jueves.'],
      ["Why didn't the man know about the change?", "He didn't read a message.", 'His boss forgot to tell him.', "He wasn't at work yesterday.", 'La jefa avisó por correo ayer, pero él no abrió el correo.'],
      ['What is he going to do with the report?', 'Nothing more', 'Make it better', 'Give it to his boss today', 'Ella le propone mejorarlo y él contesta que prefiere dormir.'],
    ]),
  A('e-a2-5', 'dialogo', 'The white box', 'Un vecino toca a la puerta de al lado.',
    `eric: Hi. I live in number eight. I think you have a box for me.
    ava: A small white box? Yes, it came on Monday. I'm sorry, but I opened it. ^I didn't look at the name.
    eric: Don't worry. Is everything okay with it?
    ava: Well, there were twelve cookies in it.
    eric: There were?
    ava: My children found them. There are only three now.
    eric: Oh. My mother makes them for me every December.
    ava: I feel terrible! ^We've just made a chocolate cake. Would you like to come in?
    eric: Chocolate? Then my mother can send you a box every year!`,
    [['cookies', 'galletas'], ['terrible', 'fatal'], ['chocolate', 'chocolate'], ['cake', 'pastel'], ['send', 'mandar']],
    [
      ['How many cookies are there now?', 'Three', 'Eight', 'Twelve', 'Eran doce y quedan tres. Ocho es el número de su casa.'],
      ['Why were the cookies special for the man?', 'They were from his family.', 'They were for his party.', 'They were very expensive.', '«My mother makes them for me every December».'],
      ['What does the man do next?', 'He goes in and has some cake.', 'He takes his box and goes home.', 'He asks for money.', 'Al oír «chocolate» se le pasa el disgusto y acepta la invitación.'],
    ]),
  A('e-a2-6', 'dialogo', 'This weekend', 'Una pareja hace planes para el fin de semana.',
    `roger: So, where are we going this weekend? The beach or the mountains?
    aria: I looked at the weather. It's going to rain at the beach.
    roger: Then let's go to the mountains.
    aria: It's going to snow there, and it's more expensive.
    roger: I love snow!
    aria: You said that last year. ^You didn't leave the hotel for two days.
    roger: They had the best hot chocolate in the world.
    aria: ^I can make hot chocolate, and our bed is better.
    roger: So the plan is no beach and no mountains?
    aria: And no phones.
    roger: That's the best plan we've ever had.`,
    [['beach', 'playa'], ['mountains', 'montañas'], ['weather', 'clima'], ['snow', 'nieve'], ['chocolate', 'chocolate']],
    [
      ['How long were they at the hotel last year?', 'Two days', 'Three days', 'A week', "«You didn't leave the hotel for two days»."],
      ["Why doesn't the woman want to go to the mountains?", 'They are more expensive.', "It's going to rain there.", 'They are very far away.', "«It's going to snow there, and it's more expensive». La lluvia es en la playa."],
      ['Where are they going to be this weekend?', 'At home', 'At the hotel', 'At the beach', 'Ella habla de «our bed» y de hacer el chocolate: se quedan en casa.'],
    ]),
  A('e-a2-7', 'aviso', 'From your captain', 'El piloto habla a los pasajeros durante el vuelo.',
    `christopher: Good afternoon, everybody. This is your captain. We've had a good flight, but we're going to arrive twenty minutes late. There are too many planes over the city right now. ^We have to wait up here. On your right, you can see the airport. You're going to see it three or four times, so take your time with your pictures. It's colder than this morning, only five degrees, so you'll need warm clothes. And a message for the family in row nine. ^You left a toy bear near the door. Don't worry. He's here with us, and he's a very good captain.`,
    [['captain', 'capitán'], ['planes', 'aviones'], ['degrees', 'grados'], ['row', 'fila'], ['toy bear', 'oso de juguete']],
    [
      ['How many degrees is it in the city?', 'Five', 'Nine', 'Twenty', '«Only five degrees». Veinte son los minutos de retraso y nueve, la fila.'],
      ['Why is the plane late?', 'Many planes are arriving.', 'The weather is very bad.', 'Some people arrived late.', '«There are too many planes over the city right now».'],
      ['What is the plane doing now?', "It's flying around the city.", "It's coming down to the airport.", "It's going back.", 'Esperan arriba y van a ver el aeropuerto tres o cuatro veces: dan vueltas.'],
    ]),
  A('e-a2-8', 'mensaje', 'News about Coco', 'Un mensaje de voz del hospital de animales.',
    `jenny: Hello, Martin. This is Doctor Hill, from the animal hospital. I have good news about Coco. She's fine, and you can come for her this afternoon, before six. ^Now we know why she didn't want to eat. There was a car key in her stomach! We took it out this morning, and then she ate two fish. She has to rest for three days, and she shouldn't run or play. So please don't buy a new key. ^I've cleaned yours, and it's here on my table. And next time, don't leave your things next to her food.`,
    [['news', 'noticias'], ['key', 'llave'], ['stomach', 'estómago'], ['took it out', 'la sacamos'], ['rest', 'descansar']],
    [
      ['How many days does Coco have to rest?', 'Three', 'Two', 'Seven', '«She has to rest for three days». Dos son los pescados que se comió.'],
      ["Why didn't Coco want to eat?", 'There was something inside her.', 'She ate some bad fish.', "She didn't like the hospital.", 'Se había tragado una llave. El pescado se lo comió después, ya bien.'],
      ['What was a problem for Martin this week?', "He couldn't use his car.", "He couldn't find Coco.", "He couldn't go into his house.", 'La llave del coche estaba dentro de Coco: no podía arrancarlo.'],
    ]),
  A('e-a2-9', 'anecdota', 'Eleven pairs', 'Un vendedor de zapatos cuenta una historia.',
    `roger: I work in a shoe store. Last Saturday, a man tried on eleven pairs of shoes. He walked, he ran, and he even danced. After an hour, he said, "These are the most comfortable shoes in the world," and he left. He didn't buy anything! ^I had to put all the shoes back in their boxes. I was very angry. But on Monday he came back with nineteen people. ^They were dancers, and he was their teacher. They bought twenty pairs for their next show. Now, when a customer dances in the store, I bring a glass of water.`,
    [['shoes', 'zapatos'], ['tried on', 'se probó'], ['pairs', 'pares'], ['comfortable', 'cómodos'], ['dancers', 'bailarines']],
    [
      ['How many pairs did they buy on Monday?', 'Twenty', 'Nineteen', 'Eleven', 'Once se probó el sábado; el lunes vino con diecinueve personas y compraron veinte.'],
      ['Why was the worker angry on Saturday?', 'He worked a lot for nothing.', 'The man took some shoes.', 'The man broke a glass.', 'Tuvo que guardar once pares y el hombre no compró nada.'],
      ['Why did the man dance in the store?', 'It was important for his job.', 'He wanted to make people laugh.', 'He liked the music in the store.', 'Es maestro de baile: necesitaba saber si servían para bailar.'],
    ]),
  A('e-a2-10', 'mensaje', 'Sorry to call you', 'Un compañero de trabajo deja un mensaje de voz.',
    `guy: Hi, Olga, it's Bruno. I know it's the first day of your vacation, and I'm sorry to call you. We have a small problem here. ^The new customers arrived this morning, a day early. They don't speak English. I tried with my Spanish, and they were very nice about it. But they're from Brazil, and now they think they've bought a truck. You lived there for three years, so you're the only person who can help me. ^Could you call me before twelve? It'll only take ten minutes. And please don't say anything to the boss about the truck.`,
    [['vacation', 'vacaciones'], ['customers', 'clientes'], ['a day early', 'un día antes'], ['truck', 'camión'], ['It\'ll only take', 'solo llevará']],
    [
      ['When did the customers arrive?', 'This morning', 'Yesterday', 'At twelve', '«The new customers arrived this morning, a day early».'],
      ['Why does Bruno need Olga?', 'She can speak to the customers.', "She has the customers' papers.", 'She has the key to the office.', 'Vivió tres años en Brasil, así que habla su idioma.'],
      ['What did Bruno probably do this morning?', 'He used the wrong words.', 'He forgot a meeting.', 'He lost an important paper.', 'Les habló en español a unos brasileños, y ellos creen que compraron un camión.'],
    ]),
  A('e-a2-11', 'anecdota', 'The secret', 'Una mujer habla de su vecino y de su jardín.',
    `michelle: My neighbor Ivan has the biggest tomatoes on our street. I asked him for his secret, and he said, "Water and good music." So I put a radio in my garden, and I played music for my tomatoes every day. They grew, but his were always bigger. ^Then one night I looked out the window. Ivan was in my garden! He gave some water to my plants. ^Then he turned off my radio. In the morning, I asked him why. "Your plants were thirsty," he said, "and I said good music."`,
    [['neighbor', 'vecino'], ['tomatoes', 'tomates'], ['grew', 'crecieron'], ['turned off', 'apagó'], ['thirsty', 'con sed']],
    [
      ['What did the woman put in her garden?', 'A radio', 'A light', 'A chair', '«I put a radio in my garden».'],
      ['Why did Ivan come at night?', 'To help her plants', 'To take some tomatoes', 'To look for his radio', 'Les dio agua porque tenían sed.'],
      ["What does Ivan think about the woman's music?", "It's bad.", "It's good for plants.", "It's the same as his.", 'Le apaga el radio y le recuerda que él dijo «good music».'],
    ]),
  A('e-a2-12', 'mensaje', 'A new plan', 'Una amiga deja un mensaje de voz para sus compañeros.',
    `ava: Hi, everybody, it's Carol. We have to change the plan for Kevin's party. ^We can't have it at the restaurant on Friday. I called them this morning, and Kevin answered the phone! He started working there on Tuesday. I said, "Sorry, wrong number," but he knows my voice very well. So the party is going to be at my house on Saturday, at seven. Please bring something to drink. My husband is going to cook. ^And don't talk about it at work. If Kevin asks you, you don't know anything!`,
    [['answered', 'contestó'], ['started', 'empezó'], ['wrong number', 'número equivocado'], ['voice', 'voz'], ['bring', 'traer']],
    [
      ['When is the party now?', 'On Saturday', 'On Friday', 'On Sunday', 'Era el viernes en el restaurante; ahora es el sábado en su casa.'],
      ['Why did Carol change the place?', 'Kevin works there now.', 'It was too expensive.', 'It was too small for them.', 'Llamó al restaurante y contestó el propio Kevin.'],
      ['What does Carol think after the phone call?', 'Maybe Kevin knows something.', "Maybe Kevin isn't happy with her.", "Maybe Kevin can't come that day.", '«He knows my voice very well»: quizá la reconoció.'],
    ]),
];

/** Examen: 3 por nivel, con 4 preguntas. No salen nunca en la práctica. */
export const AUDIOS_EXAMEN = [
  A('xe-a1-1', 'dialogo', 'A room for Derek', 'Un viajero llega a un hotel pequeño.',
    `roger: Good evening. I have a room for three nights. My name is Derek.
    michelle: Hello, Derek. You're in room thirty, on the third floor.
    roger: Is there an elevator? I have two big boxes.
    michelle: Yes, but it isn't working today. My son can help you.
    roger: Thank you. What time is breakfast?
    michelle: From seven to nine, in the garden.
    roger: In the garden? But it's very cold outside!
    michelle: Don't worry. The garden is always warm in the morning.`,
    [],
    [
      ['How many nights is Derek at the hotel?', 'Three nights', 'Two nights', 'One night', '«I have a room for three nights». Dos son las cajas.'],
      ['Where do people have breakfast?', 'In the garden', 'In their rooms', 'On the first floor', '«From seven to nine, in the garden».'],
      ['Why does Derek need help?', "He can't use the elevator.", "He can't find his room.", 'He has a bad leg.', 'El elevador no funciona hoy y lleva dos cajas grandes.'],
      ['Derek is having breakfast. What is true, probably?', 'He feels warm.', 'He feels cold.', 'He is in his room.', 'El desayuno es en el jardín, y «the garden is always warm in the morning».'],
    ]),
  A('xe-a1-2', 'mensaje', 'Where are you?', 'Un hombre deja un mensaje de voz a una amiga.',
    `brian: Hi, Stella, it's Gordon. I'm in front of your building, but I don't know your apartment number. There are forty names on the door, and I can't find your name. It's very cold, and I have your birthday cake in my hands! I'm calling, but you aren't answering. I can hear music and a lot of people on the second floor. Are you there? Please look out the window. I'm the man with the red nose.`,
    [],
    [
      ['How many names are on the door?', 'Forty', 'Fourteen', 'Four', '«There are forty names on the door».'],
      ['What does he have in his hands?', 'A cake', 'A phone', 'A letter', '«I have your birthday cake in my hands».'],
      ["Why can't he go to her apartment?", "He doesn't know the number.", 'The front door is broken.', 'He is very early.', '«I don\'t know your apartment number», y no encuentra su nombre en la puerta.'],
      ['What is Stella probably doing now?', 'Having a party', 'Coming to the door', 'Sleeping', 'Es su cumpleaños, y en el segundo piso se oye música y mucha gente.'],
    ]),
  A('xe-a1-3', 'dialogo', 'For sale', 'Un hombre llama para comprar algo usado.',
    `guy: Hello. I'm calling about the green bike. How much is it?
    aria: It's sixteen dollars.
    guy: Only sixteen? Is it old?
    aria: It's five years old, but it's always in my kitchen. My daughter doesn't like it. She walks to school.
    guy: It's for my wife. Can I see it today?
    aria: Yes, I'm at home after six.
    guy: Perfect. Is your house near the park?
    aria: Yes. Do you have a big car?
    guy: No, but I have two good legs, and it has two good wheels!`,
    [],
    [
      ['How much is the bike?', 'Sixteen dollars', 'Sixty dollars', 'Six dollars', "«It's sixteen dollars». Las seis es la hora para verla."],
      ['When can the man see it?', 'After six', 'At five', 'On Saturday', "«I'm at home after six». Cinco son los años de la bicicleta."],
      ['Why is the woman selling it?', "Her daughter doesn't use it.", 'Her daughter has a new one.', 'It is small for her daughter.', 'A su hija no le gusta y va a la escuela a pie.'],
      ["How is the man going home from the woman's house?", 'On the bike', 'In his car', 'On the bus', 'No tiene coche; él pone las piernas y la bicicleta, las ruedas: se va pedaleando.'],
    ]),
  A('xe-a2-1', 'aviso', 'Welcome to the museum', 'Una guía recibe a un grupo de visitantes.',
    `jenny: Good morning, and welcome to the city museum. My name is Hannah. We're going to start on the second floor, and the visit takes fifty minutes. You can take pictures, but please don't touch anything. Yesterday, a man was tired, and he sat down on a beautiful old chair. It was a king's chair, and it was three hundred years old. Now it has three legs, and the man had to pay a lot of money. So if you need to rest, look for the red chairs. They're newer, they're uglier, and they're much stronger. Are there any questions? No? Then let's go.`,
    [],
    [
      ['How long does the visit take?', 'Fifty minutes', 'Fifteen minutes', 'Ninety minutes', '«The visit takes fifty minutes».'],
      ['Where does the visit start?', 'On the second floor', 'On the first floor', 'On the third floor', '«We\'re going to start on the second floor».'],
      ['Why did the man sit on the old chair?', 'He was tired.', 'He wanted a picture.', "He didn't see the red chairs.", '«Yesterday, a man was tired, and he sat down on a beautiful old chair».'],
      ['What does Hannah say about the red chairs?', 'People can use them.', "People can't touch them.", 'A king sat on them.', 'Son para descansar: más nuevas, más feas y más fuertes.'],
    ]),
  A('xe-a2-2', 'dialogo', 'The next train', 'Una mujer pregunta en la estación de tren.',
    `ava: Excuse me. Has the train to Portland left?
    brian: Yes, five minutes ago. The next one is at four fifteen.
    ava: Oh, no. My sister is getting married at five!
    brian: Don't worry. The train takes forty minutes.
    ava: But the church is ten minutes from the station.
    brian: You could take the bus. It leaves right now.
    ava: How long does it take?
    brian: An hour and a half.
    ava: That's worse! What can I do?
    brian: Take the train and call your sister. My wife was half an hour late to our wedding, and we've been happy for thirty years.`,
    [],
    [
      ['What time is the next train?', 'At four fifteen', 'At four fifty', 'At five fifteen', '«The next one is at four fifteen».'],
      ['How long does the bus take?', 'An hour and a half', 'Half an hour', 'Forty minutes', 'El autobús tarda hora y media; el tren, cuarenta minutos.'],
      ['Why does the woman need to arrive on time?', 'There is a wedding.', 'She has a job interview.', 'Her meeting starts at five.', '«My sister is getting married at five».'],
      ['She takes the next train. Does she arrive on time?', 'No, but she is only a little late.', 'Yes, and she is a little early.', 'No, she is almost an hour late.', 'Sale 4:15, llega 4:55 y le faltan diez minutos: 5:05.'],
    ]),
  A('xe-a2-3', 'anecdota', 'My first day', 'Un cocinero cuenta su primer día de trabajo.',
    `steffan: When I was twenty, I got a job in a hotel kitchen. On my first day, the cook sent me to the market for fifteen onions. But I didn't read the paper well, and I came back with fifty! I didn't want to lose my job, so I didn't say anything. I made my father's onion soup for everybody. That night, one table asked for it three times. The cook tried it and asked, "Who made this?" I thought it was the end. That was ten years ago. Today I have my own restaurant, and he eats there every Sunday.`,
    [],
    [
      ['How many onions did he buy?', 'Fifty', 'Fifteen', 'Five hundred', 'Le pidieron quince y volvió con cincuenta.'],
      ['Whose soup did he make?', "His father's", "His mother's", "The cook's", "«I made my father's onion soup»."],
      ['Why did he make the soup?', 'He bought too much.', 'The cook told him to do it.', 'A customer asked for it.', 'Volvió con cincuenta cebollas en vez de quince y había que usarlas.'],
      ["Who eats at the man's restaurant every Sunday?", 'The hotel cook', 'His father', 'His first customer', '«He eats there every Sunday»: «he» es el cocinero del hotel que lo mandó por las cebollas.'],
    ]),
  A('xe-b1-1', 'dialogo', 'The apartment', 'Una mujer visita un apartamento en alquiler.',
    `steffan: This is the living room. It gets a lot of sun in the morning.
    jenny: It's lovely. Is the street noisy?
    steffan: Not anymore. There used to be a nightclub on the corner, but it closed last year. Now it's a library.
    jenny: That's a big change! Are pets allowed? I have a bird.
    steffan: Dogs aren't allowed, but nobody has ever asked me about birds. Does it talk?
    jenny: Only when my phone rings. It says "hello" before I can answer.
    steffan: My wife will love it. We live downstairs.
    jenny: And how much is the rent?
    steffan: It's nine hundred dollars a month. If you stay for two years, I'll make it eight hundred.
    jenny: I might have to move for work next summer, so I can only promise one year.
    steffan: That's fine. When would you like to move in?`,
    [],
    [
      ['What is on the corner now?', 'A library', 'A nightclub', 'A coffee shop', 'Antes había un club nocturno; cerró y ahora es una biblioteca.'],
      ['What does the owner say about animals?', 'He only says no to dogs.', 'He says yes to small dogs.', 'He says no to all of them.', 'Los perros no se permiten, pero nadie le había preguntado por aves, y a su esposa le va a encantar.'],
      ["Why doesn't the woman want to stay for two years?", 'Her job may take her to another place.', 'She is getting married next summer.', 'She thinks the rent is too high.', '«I might have to move for work next summer».'],
      ['How much is she going to pay each month?', 'Nine hundred dollars', 'Eight hundred dollars', 'Eight hundred and fifty dollars', 'El precio de ochocientos es solo si se queda dos años; ella promete uno.'],
    ]),
  A('xe-b1-2', 'mensaje', 'While I am away', 'Una mujer deja instrucciones a un amigo que cuidará su casa.',
    `ava: Hi, Simon, it's Wendy. Thanks again for looking after my house. There are a few things I forgot to tell you. The key is under the blue pot, not the red one. The washing machine makes a terrible noise, but you don't have to call anyone. If you open the door and close it again, it stops. The plants need water twice a week, except the big one in the kitchen. It's plastic. My mother watered it every Sunday for two years, and I've never told her the truth. She might visit you this weekend, so please give it some water while she's there. And if a man from the gym knocks on the door, I'm not at home. Well, I'm really not at home, but you know what I mean. I promised to call him in March.`,
    [],
    [
      ['Where is the key?', 'Under the blue pot', 'Under the red pot', 'In the kitchen', '«Under the blue pot, not the red one».'],
      ['What should Simon do when the washing machine makes noise?', 'Open it and close it', 'Put something on it', 'Call someone to fix it', '«If you open the door and close it again, it stops».'],
      ['Why should Simon water the kitchen plant this weekend?', 'Someone might be there to see it.', 'It is going to be a hot weekend.', 'Wendy forgot to water it.', 'La planta es de plástico, pero su madre no lo sabe y puede ir de visita.'],
      ['What do we learn about the man from the gym?', 'Wendy is avoiding him.', 'He is going to fix something.', "He is an old friend of Wendy's.", 'Prometió llamarlo en marzo y no quiere que la encuentre.'],
    ]),
  A('xe-b1-3', 'dialogo', 'The phone call', 'Dos amigos hablan de una oferta de trabajo.',
    `aria: So, did they call you?
    eric: Yes, this morning. They've offered me the job.
    aria: That's fantastic! Why don't you look happy?
    eric: I don't know. The money is about the same, and I'd only work four days a week. But the office is an hour away, and I hate driving.
    aria: Isn't there a train?
    eric: There is, actually. I forgot about that.
    aria: So what's the real problem?
    eric: I've worked with the same people for nine years. We have lunch together every day.
    aria: And do you still enjoy the work?
    eric: Not really. I stopped learning years ago.
    aria: You know you can have lunch with old friends on your free day, right?
    eric: That's true. They want an answer by Friday, but I think I'll call them this afternoon.`,
    [],
    [
      ['How many days a week is the new job?', 'Four', 'Five', 'Three', '«I\'d only work four days a week».'],
      ['What did the man forget about the new office?', 'There is a train to it.', 'It closes on Fridays.', 'It is an hour away.', "«Isn't there a train?». «There is, actually. I forgot about that»."],
      ['What is the main reason he is not sure?', 'He would miss the people there.', "He doesn't trust the new company.", 'He would have to move to a new city.', 'El viaje se resuelve con el tren y el dinero es casi igual. El problema son sus compañeros de nueve años.'],
      ['What is he probably going to say on the phone?', '"Yes, I\'ll take it."', '"I need more time."', '"Thank you, but no."', 'Ya no aprende, resolvió sus dos dudas y no quiere esperar al viernes.'],
    ]),
  A('xe-b2-1', 'anecdota', 'Lost and found', 'Una empleada de la oficina de objetos perdidos habla en la radio.',
    `michelle: I've been running the lost and found at the central station for eleven years. People assume it's all umbrellas, but you'd be amazed at what gets left on trains. We've had a wedding dress, a set of false teeth and, once, a violin. The owner didn't turn up for six months. When he finally did, he told me that he had known all along where it was. His parents had made him play since he was five, and those had been the best six months of his life. So I asked him why he had come back. He said he'd started to miss it, which he had never expected. Most people thank me for finding something. He's the only one who has ever thanked me for taking so long. What I didn't tell him was that we had tried to call him twice. The number on the case didn't exist, and it was in his own handwriting.`,
    [],
    [
      ['How long was the violin at the office?', 'Six months', 'Five weeks', 'Eleven months', "«The owner didn't turn up for six months». Cinco años tenía al empezar a tocar."],
      ['How did the owner feel during that time?', 'Better than ever', 'Very guilty', 'Worried about his violin', '«Those had been the best six months of his life».'],
      ['Why did he finally come back?', 'He wanted to play again.', 'He needed it for a concert.', 'The office had finally found him.', "«He'd started to miss it». Las llamadas nunca le llegaron."],
      ['What does the speaker suggest about the phone number?', 'He wrote a false one on purpose.', 'He had moved and changed it.', 'It was too old to read.', 'No existía y estaba escrito con su propia letra: no quería que lo encontraran.'],
    ]),
  A('xe-b2-2', 'dialogo', 'Ready by Friday', 'Dos compañeros de una imprenta hablan de un encargo.',
    `aria: You told the client it would be ready by Friday?
    christopher: I did. I know I should have checked with you first.
    aria: Leonard, one of the printers broke down on Tuesday. We've been working nights just to catch up.
    christopher: If I'd said three weeks, they would have gone somewhere else.
    aria: Maybe. But if we're late, they'll never come back, and they'll tell everyone why.
    christopher: What if we delivered some of it on Friday and the rest later?
    aria: That depends on what they need first. Did you ask them?
    christopher: Not exactly. They mentioned an event on Saturday, but I assumed it had nothing to do with this.
    aria: An event? Then they don't need five thousand copies by Friday. They need enough for one evening.
    christopher: So five hundred might do.
    aria: Call them. And this time, listen before you promise anything.
    christopher: You're enjoying this, aren't you?
    aria: I'd enjoy it more if I had slept.`,
    [],
    [
      ['When did the printer break down?', 'On Tuesday', 'On Thursday', 'On Monday', '«One of the printers broke down on Tuesday».'],
      ['Why did Leonard give such an early date?', 'He was afraid of losing the client.', 'He had read the order wrong.', 'He wanted to look good to his boss.', "«If I'd said three weeks, they would have gone somewhere else»."],
      ['What had the client told Leonard?', 'They had plans for Saturday.', 'They knew another company.', 'They thought the price was high.', '«They mentioned an event on Saturday», y él supuso que no tenía que ver.'],
      ['What are they probably going to offer the client?', 'A small part of the order on time', 'The whole order a day later', 'A lower price for the whole order', 'Quinientas copias para el sábado y el resto después.'],
    ]),
  A('xe-b2-3', 'mensaje', 'About my stay', 'Una clienta deja un mensaje de voz al director de un hotel.',
    `jenny: Hello, this is Monica Reyes. I stayed at your hotel last weekend, and although I probably have every right to complain, that isn't why I'm calling. The room wasn't the one I had booked, and at six in the morning somebody started making a hole in the wall next door. I was about to ask for my money back when Felix, the young man at the front desk, did something I hadn't expected. Rather than apologize, he gave me the keys to his own car and told me to go and have breakfast with his mother. I ended up spending the whole morning in her kitchen, and I've never eaten so well. Now I've just read your answer to my review, and you say you're going to have a serious conversation with him. Please don't, unless it's about a better salary. If it hadn't been for Felix, you would have received a very different review.`,
    [],
    [
      ["What was the problem with Monica's room?", 'It was the wrong one.', "It wasn't clean.", 'It was too small.', "«The room wasn't the one I had booked»."],
      ['Where did she have breakfast?', 'In a private home', 'In the hotel restaurant', 'In another hotel', 'En la cocina de la madre de Felix.'],
      ['Why is she calling the hotel?', 'To defend an employee', 'To complain about an employee', 'To get her money back', 'El director quiere regañar a Felix y ella le pide que no lo haga.'],
      ['What was her review probably like?', 'It was mostly positive.', 'It was very critical.', 'It was about the breakfast at the hotel.', 'Sin Felix, dice, habría sido «a very different review»: gracias a él fue buena.'],
    ]),
];
