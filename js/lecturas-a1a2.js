// 23 lecturas más de A1 y A2 (con las 7 de silencio-textos.js son 30). Se cargan solo al entrar en «En silencio».
// Escritas para hi. Cada una usa al menos 4 veces la estructura de su primer tema, para que salga el día que esa es tu foco.
// Preguntas: [pregunta, buena, mal, mal, porqué], en orden: un dato, un motivo y algo que hay que deducir. La pantalla baraja las opciones.
const T = (id, temas, titulo, texto, glosario, preguntas) => ({
  id, temas, titulo, texto,
  nivel: id.startsWith('l-a1') ? 'A1' : 'A2',
  glosario: glosario.map(([en, es]) => ({ en, es })),
  preguntas: preguntas.map(([q, bien, mal1, mal2, porque]) => ({ q, opciones: [bien, mal1, mal2], porque })),
});

/** Estructuras que ya usaban a fondo las lecturas de siempre. */
export const TEMAS_DE = { 'l-a1-1': ['a1-09'], 'l-a1-2': ['a1-09'], 'l-a1-3': ['a1-09'], 'l-a2-1': ['a2-03'], 'l-a2-2': ['a2-02'], 'l-a2-3': ['a2-02'] };

export const LECTURAS_A1A2 = [
  T('l-a1-4', ['a1-02'], 'Too many candles',
    `Today is Grandma Rose's birthday. The family is in the kitchen with a big cake. "How old is she?" asks Ben. Ben is six years old, and he has the candles.

"She is seventy," says his mother.

"No, she is seventy-one," says his father.

Nobody is sure! They call Aunt Julia. "How old is Grandma?" they ask.

"I am forty-five," she says, "so Grandma is... seventy-two?"

Finally, Ben goes to the living room. "Grandma, how old are you?"

She smiles. "Today I am twenty-one," she says.

Ben runs back to the kitchen and puts twenty-one candles on the cake. Grandma is very happy. She takes a photo of it and sends it to all her friends.`,
    [['candles', 'velas'], ['cake', 'pastel'], ['Aunt', 'tía'], ['Grandma', 'abuela'], ['Nobody', 'nadie']],
    [
      ['How old is Ben?', 'He is six.', 'He is seven.', 'He is twenty-one.', 'Lo dice al principio: «Ben is six years old».'],
      ['Why does the family call Aunt Julia?', "They don't know Grandma's age.", "They don't have a cake.", "She has the candles.", 'Uno dice 70 y otro 71: «Nobody is sure!».'],
      ['Why is Grandma so happy with the cake?', 'It says she is young.', 'It is very big.', 'Aunt Julia is there.', 'Tiene más de setenta años, y en el pastel hay solo 21 velas.'],
    ]),
  T('l-a1-5', ['a1-03'], 'A family of doctors',
    `In Nora's family, everybody works in a hospital. Her father is a doctor. Her mother is a doctor. Her brother is a dentist, and he says it is almost the same.

Nora is a cook in a small restaurant. At family dinners, they talk about hospitals, and she doesn't say much.

One Sunday, her brother is sick. He is in bed, and he doesn't want to eat. His father brings him medicine. His mother brings him more medicine. Nora brings him hot chicken soup.

He eats it all and asks for more. "I feel better!" he says.

"Maybe Nora is a doctor, too," says her father.

"No," she says. "I'm a cook. But my soup is a good doctor."`,
    [['dentist', 'dentista'], ['cook', 'cocinera'], ['sick', 'enfermo'], ['soup', 'sopa'], ['almost', 'casi']],
    [
      ["What is Nora's job?", 'She is a cook.', 'She is a doctor.', 'She is a dentist.', '«Nora is a cook in a small restaurant».'],
      ["Why doesn't Nora say much at family dinners?", 'They talk about hospitals.', 'She is always sick.', "She doesn't like the food.", 'Hablan de hospitales, y ella trabaja en un restaurante.'],
      ['What does her father learn that Sunday?', 'Her work helps people, too.', 'Medicine is always better.', 'Hospitals need more doctors like his son.', 'Dice que quizá Nora también es doctora: su sopa curó más que las medicinas.'],
    ]),
  T('l-a1-6', ['a1-05'], 'Are you Sam?',
    `Kate is at the airport with a sign in her hands. The sign says SAM. Sam is a new student from Canada, and Kate doesn't know his face.

A tall boy walks out. "Are you Sam?" she asks.

"No, I'm not. Sorry!"

A man with a guitar walks out. "Excuse me, are you Sam?"

"No, I'm Peter."

An hour later, the airport is almost empty. There is only a girl with a red bag. She looks sad.

"Are you okay?" asks Kate. "Are you lost?"

"Yes, I am," says the girl. "My name is Samantha. My friends call me Sam."

Kate looks at her sign and laughs. "Welcome, Sam! Are you hungry? I am!"`,
    [['airport', 'aeropuerto'], ['sign', 'letrero'], ['tall', 'alto'], ['empty', 'vacío'], ['lost', 'perdida']],
    [
      ['Where is Sam from?', 'From Canada', 'From the airport', 'From a small town', '«Sam is a new student from Canada».'],
      ["Why doesn't Kate talk to the girl first?", 'She is looking for a boy.', 'The girl is with Peter.', 'She is very hungry.', 'Cree que Sam es un chico («his face») y pregunta a dos hombres.'],
      ['How does Kate feel at the end?', 'Happy: she has the right Sam', 'Angry: the girl is one hour late', 'Sad: Sam is not there', 'Se ríe, le da la bienvenida y la invita a comer.'],
    ]),
  T('l-a1-7', ['a1-06'], 'A very big dog',
    `Rocky is a very big dog. People in the street are afraid of him, but Rocky is not dangerous. He is afraid of everything! He is not happy in the rain. He is afraid of the cat next door, and the cat is not big. It is a baby.

One night, there is a noise at the window. Emma, his owner, is not calm. "Rocky, help!" she says.

Rocky is not in his bed. He is under the table.

The window opens. It's the baby cat! It is wet and cold, but it is not afraid of Rocky. It walks under the table and sleeps next to him.

Now Rocky is not alone at night, and he is not afraid.`,
    [['afraid of', 'con miedo de'], ['dangerous', 'peligroso'], ['noise', 'ruido'], ['owner', 'dueña'], ['wet', 'mojado']],
    [
      ['Where is Rocky when the window opens?', 'Under the table', 'In his bed', 'At the window with Emma', '«He is under the table».'],
      ['Why are people afraid of Rocky?', 'He is very big.', 'He makes a lot of noise.', 'He is dangerous.', 'Es enorme, pero el texto aclara: «Rocky is not dangerous».'],
      ["Why isn't Rocky afraid at the end?", 'He has a friend now.', 'He has a new bed.', 'The cat goes back to its house.', '«Rocky is not alone at night»: el gatito duerme con él.'],
    ]),
  T('l-a1-8', ['a1-07'], 'Two hundred photos',
    `Carlos is on a plane. He shows his phone to the woman next to him. "This is my house," he says. "This is my garden, and that is my old car."

The woman smiles, but she is tired. She wants to sleep.

"This is my daughter. That is her husband. And this is their dog."

There are two hundred photos! After thirty minutes, the woman takes out her phone.

"Now it's my turn," she says. "This is my bed. I love it. This is my pillow. And this is my favorite photo."

In the last photo, there is a paper on a door. It says: "Quiet, please. I'm sleeping."

Carlos laughs and closes his phone. "Good night," he says.`,
    [['garden', 'jardín'], ['husband', 'esposo'], ['turn', 'turno'], ['pillow', 'almohada'], ['Quiet', 'silencio']],
    [
      ['How many photos does Carlos have?', 'Two hundred', 'Thirty', 'Twenty', '«There are two hundred photos!» Treinta son los minutos.'],
      ['Why does the woman show photos of her bed?', 'She wants to sleep.', 'She wants to sell it.', 'She has a new house.', 'Está cansada: es su forma amable de decirlo.'],
      ['What does Carlos understand at the end?', 'He talks too much.', 'She likes his photos.', 'The plane is late.', 'Se ríe, guarda el teléfono y le da las buenas noches.'],
    ]),
  T('l-a1-9', ['a1-10'], 'The perfect roommate',
    `Lucy has a big apartment, and she needs a roommate. Victor comes to see it.

"I don't smoke, and I don't like parties," says Lucy.

"Perfect," says Victor. "I don't smoke, and I don't have many friends here."

"I don't eat meat."

"I don't cook meat. I don't cook anything!"

Lucy is happy. "You are the perfect roommate! But I have a small problem. I don't sleep much, and I play the drums at night."

Victor looks at the big drums in the living room. Then he smiles.

"That's okay," he says. "I don't hear well with my left ear. And I have a small problem, too."

He opens his bag. Inside, there is a trumpet.`,
    [['roommate', 'compañero de apartamento'], ['smoke', 'fumar'], ['drums', 'batería'], ['ear', 'oído'], ['trumpet', 'trompeta']],
    [
      ['What does Lucy do at night?', 'She plays the drums.', 'She cooks meat.', 'She goes to parties.', '«I play the drums at night».'],
      ["Why are the drums okay for Victor?", "He doesn't hear well.", "He never sleeps in his apartment.", 'He likes parties.', 'Oye mal de un oído: «I don\'t hear well with my left ear».'],
      ["What is Victor's small problem?", 'He makes noise, too.', "He doesn't have money.", "He can't find the bag with his things.", 'En la bolsa lleva una trompeta: él también hace ruido.'],
    ]),
  T('l-a1-10', ['a1-11'], 'The old blue car',
    `Frank has an old blue car. It doesn't have a radio, and on cold mornings it doesn't start. "Buy a new car, Dad," his son Tony says every week. But Frank doesn't listen.

One morning, Tony has a problem with his new car. The screen is black. The door doesn't open, and the car doesn't move. He has an important meeting at nine, so he calls his father.

Ten minutes later, the old blue car arrives. It makes a lot of noise, but it works.

"Thank you," says Tony. "But your car doesn't look good, Dad."

"No, it doesn't look good," says Frank. "But it doesn't need a password."`,
    [['start', 'arrancar'], ['screen', 'pantalla'], ['meeting', 'reunión'], ['noise', 'ruido'], ['password', 'contraseña']],
    [
      ["What doesn't Frank's car have?", 'A radio', 'A door', 'A screen', '«It doesn\'t have a radio».'],
      ['Why does Tony call his father?', "His new car doesn't work.", 'He wants to buy the old blue car.', 'He is at a meeting.', 'La puerta no abre, el coche no se mueve y tiene una reunión a las nueve.'],
      ['What does Frank think about new cars?', 'They are too difficult.', 'They are better than old cars.', 'They are too small.', 'Su broma lo dice: el suyo es feo, pero no necesita contraseña.'],
    ]),
  T('l-a1-11', ['a1-13'], 'A gift for Olivia',
    `Olivia's birthday is on Saturday, and her boyfriend, Jack, needs a gift. He calls her sister.

"Does she like flowers?"

"No. They make her sick."

"Does she drink wine?"

"No, she doesn't."

"Does she like books?"

"Yes, she does, but she has too many!"

Jack is worried. "Does she need anything?" he asks.

Her sister thinks for a moment. "She has three children," she says. "She needs to sleep."

On Saturday, Olivia opens a small card. It says: "Go back to bed. The kids and I are at the park. There is food for you on the table."

Olivia almost cries. She calls her sister and tells her everything.

"Really?" says her sister. "Does he have a brother?"`,
    [['gift', 'regalo'], ['boyfriend', 'novio'], ['sick', 'enferma'], ['worried', 'preocupado'], ['almost cries', 'casi llora']],
    [
      ["Why doesn't Jack buy flowers?", 'Flowers make Olivia sick.', 'Olivia has flowers in her garden.', 'Flowers are expensive.', 'Su hermana lo avisa: «They make her sick».'],
      ["What is Jack's gift?", 'Time to sleep', 'A new book', 'A dinner in the park', 'Se lleva a los niños y le dice que vuelva a la cama.'],
      ['Why does her sister ask about a brother?', 'She wants a boyfriend like Jack.', 'She wants to call his family.', "She doesn't know the name of her sister's boyfriend.", 'Es una broma: Jack es tan bueno que ella quiere uno igual.'],
    ]),
  T('l-a1-12', ['a1-14'], 'The smallest museum',
    `In my town, there is a very small museum. There is only one room, and there are nine things in it. There is an old chair. There are two broken plates. There is a picture of a man with a horse. There aren't many visitors.

My uncle Henry works there. Every day he opens the door at nine and waits.

One day, a woman from Germany comes in. She looks at the picture for ten minutes. Then she starts to cry.

"That man is my grandfather," she says.

My uncle brings her some water. They talk until six.

Now there is a new picture in the museum. There are two people in it: my uncle and his wife from Germany.`,
    [['museum', 'museo'], ['broken plates', 'platos rotos'], ['visitors', 'visitantes'], ['uncle', 'tío'], ['until', 'hasta']],
    [
      ['How many rooms are there in the museum?', 'One', 'Two', 'Nine', '«There is only one room». Nueve son las cosas que hay.'],
      ['Why does the woman cry?', 'She sees her grandfather.', "There aren't any visitors in the museum.", 'She breaks a plate.', '«That man is my grandfather»: el hombre de la imagen es su abuelo.'],
      ['What happens after that day?', 'My uncle and the woman get married.', 'The museum closes.', 'The woman buys the old picture.', 'En la imagen nueva está mi tío con «his wife from Germany».'],
    ]),
  T('l-a1-13', ['a1-15'], 'Two cups of coffee',
    `Every Tuesday, an old man comes to Sara's café. He always sits at table four. He always buys two cups of coffee, and he never drinks the second one. He usually leaves at five.

Sara often thinks about it, but she never asks.

One Tuesday, there is a young man at table four. "I'm sorry," says Sara, "but a man always sits here at this time."

The old man arrives. He sees the young man and stops. Then he smiles.

"It's okay," he tells Sara. "This is my son. He lives in Australia. I always buy a coffee for him."

He sits down. Today, for the first time, the second cup is empty.`,
    [['cups', 'tazas'], ['second', 'segundo'], ['leaves', 'se va'], ['arrives', 'llega'], ['empty', 'vacía']],
    [
      ['What time does the old man usually leave?', 'At five', 'At four', 'At two', '«He usually leaves at five». Cuatro es el número de la mesa.'],
      ['Why does he always buy two cups?', 'He thinks about his son.', 'He drinks a lot of coffee.', 'One is for Sara.', '«I always buy a coffee for him»: su hijo vive lejos.'],
      ['Why is the second cup empty today?', 'His son drinks it.', 'Sara makes a mistake.', 'The café has no coffee.', 'Hoy su hijo está con él, y el café ya no se queda sin tomar.'],
    ]),
  T('l-a1-14', ['a1-16'], 'The parrot and the keys',
    `Daniel has a green parrot. Her name is Kiwi, and she can talk. She can say "hello" and "good night." She can sing, too. But she can't say Daniel's name.

He teaches her every day. "Can you say Daniel?" he asks.

"Good night," says Kiwi.

One morning, Daniel can't find his keys. He looks in the kitchen, in the bedroom and in the car. "I can't believe it!" he says. "I'm late!"

"Daniel!" says Kiwi.

He looks up. The parrot is on top of the door with the keys in her foot.

"You can say my name!" he shouts. He is so happy that he isn't angry.

Now Kiwi can say "Daniel," and she can hide his phone, too.`,
    [['parrot', 'loro'], ['teaches', 'enseña'], ['keys', 'llaves'], ['shouts', 'grita'], ['hide', 'esconder']],
    [
      ['Where are the keys?', 'With the parrot', 'In the car', 'On the kitchen table', '«with the keys in her foot», encima de la puerta.'],
      ["Why isn't Daniel angry?", 'Kiwi says his name.', 'He has more keys.', "He doesn't work that day.", 'Llevaba tiempo enseñándole: «He is so happy that he isn\'t angry».'],
      ['What does Kiwi learn that day?', 'Daniel listens when she takes his things.', 'Keys are more dangerous than she thinks.', 'She can open the door and go out alone.', 'Después le esconde también el teléfono: ha visto que funciona.'],
    ]),
  T('l-a1-15', ['a1-18', 'a1-19'], 'A very serious video call',
    `It's Monday morning, and Grace is talking to her boss on a video call. "I'm working on the report," she says.

It isn't true. She is sitting on the sofa, and she is eating pancakes.

"Good," says her boss. "I'm working, too. I'm reading your emails at my desk."

Then Grace hears a strange sound. It's the sea! Behind her boss, a child is running and laughing.

"Dad, are you coming?" says the child. "The water is great!"

There is a long silence.

"Grace," says her boss, "are you eating pancakes?"

"Yes. Are you sitting on the beach?"

"Yes." They look at each other and laugh.

"We are working very hard today," he says.`,
    [['boss', 'jefe'], ['report', 'informe'], ['pancakes', 'panqueques'], ['desk', 'escritorio'], ['strange', 'raro']],
    [
      ['What is Grace really doing?', 'She is eating.', 'She is writing a report.', 'She is running.', '«She is eating pancakes». Lo del informe no es verdad.'],
      ['How does Grace know that her boss is at the beach?', 'She hears the sea.', 'He tells her in an email.', 'She sees his desk.', '«Then Grace hears a strange sound. It\'s the sea!»'],
      ["Why aren't they angry?", 'They are both doing the same.', 'They are good friends from school.', 'The report is ready.', 'Los dos dicen que trabajan y ninguno lo hace.'],
    ]),
  T('l-a2-5', ['a2-01', 'a2-03'], 'The night without lights',
    `Last Friday, there was a big storm in our city. At eight o'clock, the power went out. The TV was off, and our phones were almost dead. My kids, Adam and Zoe, were bored. "This is the worst night of my life," said Adam.

Then we heard a knock. It was Mrs. Kim from the second floor. She was alone, and she was a little afraid.

We sat around a candle, and she told us stories about her childhood. Her house was very small, and there were nine people in it. There was only one bed for all the children! Adam and Zoe were quiet for two hours.

At eleven, the lights came back. Everybody was happy except Zoe. She stood up and turned off the light.

"Please, Mrs. Kim," she said. "What happened next?"`,
    [['storm', 'tormenta'], ['the power went out', 'se fue la luz'], ['bored', 'aburridos'], ['candle', 'vela'], ['childhood', 'infancia']],
    [
      ["How many people lived in Mrs. Kim's house?", 'Nine', 'Two', 'Eleven', '«there were nine people in it».'],
      ['Why did Mrs. Kim come to their apartment?', "She didn't want to be alone.", 'She wanted to watch TV.', 'She was angry about the noise.', '«She was alone, and she was a little afraid».'],
      ['Why did Zoe turn off the light?', 'She wanted to hear more stories.', 'She wanted to go to bed.', 'She was afraid of the storm.', 'Pregunta qué pasó después: no quería que acabaran las historias.'],
    ]),
  T('l-a2-6', ['a2-03'], 'The photo in the wallet',
    `Kevin found a wallet in the park. Inside, he saw sixty dollars and an old photo of a girl. There was no name, but someone wrote on the back: "Ruth's Bakery, 1974."

Kevin went to the bakery. An old woman stood behind a table full of bread. He gave her the photo, and she sat down.

"This is me," she said. "I gave this photo to a boy fifty years ago. Then he left the city. I thought he forgot me."

"Well, he kept it," said Kevin.

The next morning, a man with white hair came to the bakery. "Excuse me," he said. "Did somebody find a wallet?"

Ruth brought two cups of coffee, and they spoke for four hours. He never asked about the sixty dollars.`,
    [['wallet', 'cartera'], ['Bakery', 'panadería'], ['bread', 'pan'], ['forgot', 'olvidó'], ['kept', 'guardó']],
    [
      ['What did Kevin find in the wallet?', 'Money and a photo', 'A photo and a long letter', 'Money and a key', '«he saw sixty dollars and an old photo of a girl».'],
      ['Why did Kevin go to the bakery?', 'The name was on the photo.', 'He wanted to buy bread.', 'He knew Ruth very well.', 'En la parte de atrás decía «Ruth\'s Bakery».'],
      ["Why didn't the man ask about the money?", 'Ruth was more important.', 'He was a very rich man.', 'Kevin took the money.', 'Guardó su foto cincuenta años y hablaron cuatro horas: lo que buscaba no era el dinero.'],
    ]),
  T('l-a2-7', ['a2-04', 'a2-03'], 'The shoe in the sea',
    `Our vacation had a bad start. The taxi didn't come, so we walked to the station with all our things. Then the sun didn't come out for five days. My husband didn't sleep well because the bed was too small, and our daughter Lily lost a shoe in the sea. I didn't take any photos. I didn't want to remember that week!

On the last day, we sat next to the sea and ate a cold dinner in the rain. Nobody said anything. Then a big wave came, and it brought back Lily's shoe! We laughed until we cried.

Last summer, we went to a beautiful hotel. The weather was perfect, and we didn't have any problems. But we didn't talk about it for long. When friends come to dinner, we always tell them about the shoe.`,
    [['vacation', 'vacaciones'], ['shoe', 'zapato'], ['wave', 'ola'], ['until', 'hasta que'], ['weather', 'clima']],
    [
      ['What did Lily lose?', 'A shoe', 'A bag', 'Her phone', '«our daughter Lily lost a shoe in the sea».'],
      ["Why didn't the mother take photos?", "She wasn't having a good time.", "She didn't have a phone.", 'Her husband took them.', '«I didn\'t want to remember that week!»'],
      ['Which vacation do they remember more?', 'The one with the lost shoe', 'The one at the beautiful hotel', 'They talk a lot about both of them', 'De la perfecta casi no hablaron; la del zapato la cuentan siempre.'],
    ]),
  T('l-a2-8', ['a2-07', 'a2-03'], 'One piece of paper',
    `"This year is going to be different," said Oscar on January first. He made a list. "I'm going to run every morning. I'm going to learn Italian. I'm going to eat vegetables."

His wife, Helen, read the list. "What are you going to do today?" she asked.

"Today I'm going to rest," he said. "I'm going to start on Monday."

On Monday it was cold. On Tuesday he was tired. In February, Helen found the list under the sofa. She cut it into small pieces and put them in a cup.

"Every day, you are going to take one piece," she said. "Only one."

Oscar took a piece of paper. It said, "Eat a vegetable." He ate a carrot. It was easy!

In June, they went to a restaurant, and Oscar asked for a pizza in Italian.`,
    [['vegetables', 'verduras'], ['rest', 'descansar'], ['pieces', 'pedazos'], ['cup', 'taza'], ['carrot', 'zanahoria']],
    [
      ['Where did Helen find the list?', 'Under the sofa', 'In a cup', 'In a restaurant', '«Helen found the list under the sofa».'],
      ['Why did Helen cut the list?', 'One small thing a day is easier.', "She didn't like any of his plans.", 'She was angry and wanted to throw it away.', 'Le hace tomar un solo papel al día: «Only one».'],
      ["Did Helen's idea work?", 'Yes, because he learned some Italian.', 'No, because he ate pizza.', 'No, because he never took a paper.', 'En junio pidió la pizza en italiano: iba cumpliendo la lista.'],
    ]),
  T('l-a2-9', ['a2-08', 'a2-02', 'a2-03'], 'Ten minutes',
    `There was a problem with Nina's kitchen sink. "I'll fix it," said her neighbor Paul. "It will take ten minutes."

He got under the sink. Soon there was water on the floor. "Don't worry, I'll dry it," he said. He turned something, and the water came out faster. "I'll call my brother. He'll know what to do."

His brother came with a big box of tools. Now there was no water in the whole building.

"I think I'll call a plumber," said Nina.

"Good idea," said Paul. "I'll pay for it."

The plumber was a young woman. She fixed everything in five minutes. Then she looked at Paul, who was completely wet. "Will he be okay?" she asked.

"He will," said Nina. "I'll make him some coffee. But I'll never let him touch my car."`,
    [['sink', 'fregadero'], ['fix', 'arreglar'], ['tools', 'herramientas'], ['plumber', 'plomero o plomera'], ['wet', 'mojado']],
    [
      ['Who fixed the sink?', 'The plumber', 'Paul', "Paul's brother", '«She fixed everything in five minutes»: la plomera.'],
      ['Why did Nina call a plumber?', 'Paul and his brother made it worse.', 'Paul went home before he finished.', 'She wanted to change the whole kitchen.', 'Primero salió más agua, y después no hubo agua en todo el edificio.'],
      ['What does Nina think about Paul?', "He is nice, but he can't fix things.", 'He is a bad person, and she is angry.', 'He is an excellent plumber.', 'Le hace un café, pero no le dejará tocar su coche.'],
    ]),
  T('l-a2-10', ['a2-09', 'a2-01'], 'The tomato war',
    `Alex and Max are brothers, and they live on the same street. Alex is older than Max, and he never forgets it. When Max bought a car, Alex bought a bigger one. When Max got a dog, Alex got two.

Last spring, Max planted tomatoes. A week later, Alex planted some, too. "Mine will be better than yours," he said.

In August, Alex's tomatoes were smaller than eggs. Max's were bigger than apples, and they were sweeter than the ones at the store. Alex didn't say a word for a week.

One morning, he found a box at his door. It was full of tomatoes, and there was a note: "You are older than me. You are stronger than me. But please, let me win once."

Alex laughed. That night, the brothers made a very big salad.`,
    [['planted', 'sembró'], ['sweeter', 'más dulces'], ['note', 'nota'], ['once', 'una vez'], ['salad', 'ensalada']],
    [
      ['Who had better tomatoes?', 'Max', 'Alex', 'The store', 'Las de Max eran más grandes y más dulces.'],
      ['Why did Alex plant tomatoes?', 'He wanted to win.', 'He loved salad.', 'Max asked him for help.', 'Siempre quiere superar a su hermano: «Mine will be better than yours».'],
      ['What did Max want to say with the box?', "Let's stop fighting.", 'Buy my tomatoes.', 'You should move away.', 'Le regala tomates y le dice cosas buenas: es una forma de hacer las paces.'],
    ]),
  T('l-a2-11', ['a2-11', 'a2-02', 'a2-03'], 'The worst food in town',
    `There is a small restaurant on my street with a strange sign: "The worst food in town." My friend Rita and I went there last Saturday.

The owner was a very serious man. "What is the best thing on the menu?" asked Rita.

"Nothing," he said. "The soup is the worst. And the fish is the oldest in the city."

We asked for the soup. It was the most delicious soup of my life!

"Why do you have that sign?" I asked him.

"Ten years ago, my sign said: The best food in town," he explained. "People came and always found a problem. Now they expect the worst dinner of their lives, and they go home happy."

Then, for the first time, he smiled. "Please don't tell anybody," he said. "This is already the busiest place on the street."`,
    [['strange', 'raro'], ['sign', 'letrero'], ['owner', 'dueño'], ['soup', 'sopa'], ['delicious', 'deliciosa']],
    [
      ['What did they eat?', 'The soup', 'The fish', 'Nothing', '«We asked for the soup».'],
      ['Why did the owner change his sign?', 'People expected too much before.', 'The food is really bad now.', 'Rita asked him to do it.', 'Con «The best food in town», la gente siempre encontraba un problema.'],
      ['Is the food really bad?', 'No, and the owner knows it.', 'Yes, but it is cheap.', 'Yes, only the soup is bad.', 'La sopa estaba buenísima y el lugar siempre está lleno.'],
    ]),
  T('l-a2-12', ['a2-13', 'a2-03'], 'A song for Duke',
    `When my sister went on a trip, I stayed at her apartment with her cat, Duke. She left me a list: "You have to give him food at six. You have to open the window at seven. You have to sing before he goes to sleep."

The first night, I didn't sing. At two in the morning, Duke sat on my face. The second night, I sang a short song. He looked at me and didn't move. I had to sing it three times!

On Friday, my sister called. "Your cat has to learn to sleep without music," I told her.

There was a long silence. "Music?" she said. "You don't have to sing! That was a joke."

I looked at Duke. It was nine o'clock, and he was waiting next to the bed. I closed the door and started to sing.`,
    [['trip', 'viaje'], ['silence', 'silencio'], ['joke', 'broma'], ['face', 'cara'], ['without', 'sin']],
    [
      ['What did Duke do the first night?', 'He sat on her face.', 'He opened the window.', 'He slept all night.', '«At two in the morning, Duke sat on my face».'],
      ['Why did the person sing the first song?', 'It was on the list.', 'The cat was sick.', 'The sister was on the phone.', 'La lista decía «You have to sing before he goes to sleep».'],
      ['Why did the person sing again at the end?', 'Now Duke likes it.', 'The sister asked for it.', 'The window was open.', 'Ya sabe que era una broma, pero Duke está esperando su canción.'],
    ]),
  T('l-a2-13', ['a2-14', 'a2-02'], 'Eleven opinions',
    `Tina wanted a new haircut, so she asked her friends. "You should cut it very short," said Amy. "You shouldn't touch it," said Ryan. "You should change the color," said her cousin. "You should wait until summer," said her mother.

After a week, Tina had eleven different opinions and a headache. She went to the hairdresser and sat down. "What should I do?" she asked.

The hairdresser was a quiet woman. She looked at Tina in the mirror for a minute. "Do you like your hair?" she asked.

Tina thought about it. "Yes," she said. "I really like it."

"Then you should buy me a coffee and go home."

They had the coffee together, and they talked about everything except hair. The next day, all her friends said the same thing: "You look great! You see? I was right!"`,
    [['haircut', 'corte de pelo'], ['cousin', 'primo o prima'], ['headache', 'dolor de cabeza'], ['hairdresser', 'peluquera'], ['mirror', 'espejo']],
    [
      ['What did her mother say?', 'Wait until summer.', 'Cut it very short.', 'Change the color.', '«You should wait until summer», said her mother.'],
      ["Why didn't the hairdresser cut Tina's hair?", 'Tina liked it that way.', 'She was too busy.', "Tina didn't have any money.", 'Le preguntó si le gustaba su pelo, y Tina dijo que sí.'],
      ['What is funny about her friends?', "They didn't see that nothing changed.", 'They all went to the same hairdresser.', 'They were angry with Tina.', 'Todos creen que siguió su consejo, y no se cortó nada.'],
    ]),
  T('l-a2-14', ['a2-16', 'a2-02'], 'The first snow',
    `Mateo is sixty-eight years old. He has worked on a farm in a hot country all his life, and he has never seen snow. He has never been on a plane, and he has never slept in another country. "I have never needed it," he always says.

In December, his granddaughter Elena sent him a ticket to Canada. He was nervous, and he didn't close his eyes on the plane.

When he arrived, everything was white. Elena was waiting with a big coat, but Mateo walked past her. He opened his hands and stood in the snow without a word.

"Grandpa, are you okay?" she asked. "Come inside! It's very cold."

"I have never been so cold in my life," he said, and he laughed. Then he put some snow in a cup. "Can we send this to my friends?"`,
    [['farm', 'granja'], ['snow', 'nieve'], ['granddaughter', 'nieta'], ['coat', 'abrigo'], ['past her', 'de largo, sin parar junto a ella']],
    [
      ['Who sent Mateo the ticket?', 'His granddaughter', 'His friends', 'His boss', '«his granddaughter Elena sent him a ticket to Canada».'],
      ["Why didn't he stop to put on the coat?", 'He wanted to touch the snow.', "He didn't like the coat.", "He didn't see Elena's face.", 'Pasa de largo, abre las manos y se queda en la nieve.'],
      ["What doesn't Mateo understand about snow?", "He can't send it to his friends.", 'It is very cold.', 'It is white.', 'Quiere mandarla en una taza: se derretiría en el camino.'],
    ]),
  T('l-a2-15', ['a2-18', 'a2-02', 'a2-03'], 'One dance, please',
    `It was Eric's first day as a waiter. A family sat down at his table. "I'd like the chicken," said the father. "I'd like a salad," said the mother. "I'd like some ice cream," said the boy.

The grandmother didn't say anything. "Would you like something to drink?" Eric asked her.

"I'd like to dance," she said.

Eric wrote it down: "One dance." In the kitchen, the cook read the paper and laughed. "We don't have that," she said. But there was an old radio next to the window.

When the food was ready, Eric turned on the radio. He went back and gave the grandmother his hand. They danced slowly between the tables, and everybody stopped eating to watch.

The family left a note: "Next Sunday, we would like the same table, the same waiter and the same song."`,
    [['waiter', 'mesero'], ['salad', 'ensalada'], ['ice cream', 'helado'], ['cook', 'cocinera'], ['note', 'nota']],
    [
      ['What did the boy want?', 'Ice cream', 'Chicken', 'A salad', '«I\'d like some ice cream», said the boy.'],
      ['Why did the cook laugh?', "A dance isn't food.", 'Eric danced badly.', 'The radio was very old.', 'En el papel decía «One dance», y eso no está en el menú.'],
      ['What did the family think about Eric?', 'They loved him.', 'They wanted a faster waiter.', 'They were angry about the food.', 'Quieren volver el domingo con el mismo mesero.'],
    ]),
];
