// Las 1.200 palabras más frecuentes del inglés, en su orden de frecuencia.
// La lista viene de «New General Service List» (NGSL) 1.2, de Browne, C., Culligan, B. y Phillips, J.
// (https://www.newgeneralservicelist.com), con licencia Creative Commons Attribution-ShareAlike 4.0 International
// (https://creativecommons.org/licenses/by-sa/4.0/). Cambios: se tomaron las 1.200 primeras y se les añadió español,
// clase, tema, definición y ejemplo, escritos para hi. Este archivo se comparte con la misma licencia (CC BY-SA 4.0).
// Pesa: se carga solo al usarlo (lista-palabras.js). Se construye con plan/fuentes/palabras/construir.mjs.

/** Las que ya enseñan las lecciones: no salen como tarjeta. */
export const DE_LECCIONES = 'the a be have do will would can could should may might must shall I you he she it we they this that in on at of to for from with by and or but not no than as what which who when where how why much many';

/** Se parecen tanto que una podría valer por otra: nunca son opciones de la misma pregunta. */
export const PARECIDAS = `
begin start finish complete
big large huge wide high long deep
small little short low
speak talk say tell express mention
store shop market
kid child baby boy girl
film movie video scene series
job career position role task labor project skill
answer response reply respond comment
choose pick select decide prefer
hard difficult complex serious heavy
simple easy basic clear
correct right true appropriate perfect fair
happen occur appear exist
total whole entire full
everybody everyone
somebody someone anyone
nobody none nothing
something anything everything whatever
nice pretty beautiful wonderful great excellent perfect good fine okay positive special famous popular
road street track block
town city village community place
country nation state region area
company firm business agency organization institution industry sector department office
worker employee staff member
leader chief president manager director executive management administration expert
mistake problem trouble difficulty issue challenge concern risk
type sort kind category style class group
part piece section element item bit factor feature unit instance example case
amount number total figure score percentage percent rate average degree level
picture image photograph art design
aim purpose goal target plan strategy reason
result effect solution conclusion success progress growth development change advance
usually generally often always sometimes ever
now immediately soon recently already then finally eventually suddenly once yet still
completely absolutely fully exactly really very highly quite particularly especially clearly obviously certainly indeed simply slightly almost nearly probably maybe perhaps even just only too rather
however therefore thus otherwise instead anyway actually overall also then
because since so as
although though while but whether if unless until nor
grow increase develop improve spread rise extend raise lift advance
reduce decline
provide offer give serve deliver share send
receive get accept gain earn achieve win
want wish hope need expect prefer intend
love like enjoy care
think believe suppose assume consider imagine guess wonder regard associate relate mean
see look watch observe notice search seek find discover recognize identify realize understand know examine determine check remember
hear listen
show display indicate reveal express prove represent
create make build produce develop establish form design prepare organize cook draw paint write
hold keep carry take catch have bring pull
stay remain wait continue maintain
come arrive reach approach enter return meet join
go leave move travel walk run turn cross ride drive fly follow
let allow accept agree invite
help support encourage protect save treat trust respect
avoid prevent stop
use operate handle manage control conduct lead
hit beat attack fight touch push press strike kill shoot argue struggle
fix replace change improve remove clean
put set lay hang fill add mix cover
announce inform warn suggest recommend propose claim describe explain define refer argue discuss admit promise demand ask require call contact report advertise encourage
pain stress disease damage pressure loss death fear doubt concern
power energy force ability skill potential influence
law rule policy principle limit
house home room
parent mother father relative family
man boy guy person adult
woman girl
friend partner couple member relationship
story history speech article report text statement document letter message note email paper news newspaper magazine book page post review comment
word sentence term language name title
discussion conversation argument debate communication speech conference interview talk contact
fact truth reality evidence information data detail knowledge
situation condition status context environment
field land ground site spot space farm garden park area
center middle base surface top front side edge corner end line point
moment minute period hour pause time
season summer
holiday weekend
cost price value bill charge tax budget income profit money fund credit investment dollar cent sale deal trade purchase
opportunity chance possibility option choice alternative decision
attention interest focus
opinion view idea theory point sense
way method approach procedure process system pattern structure
team group band club crowd audience committee
game match race competition sport activity event party fun exercise performance
trip tour movement direction
phone telephone
computer machine equipment technology software network screen television radio
school college university library
course class education
test survey research analysis study
attempt effort action
relation relationship connection link
difference contrast variety range
benefit advantage quality
version model copy form
attitude behavior character
leg arm foot hand body
rest sleep
learn study read practice teach
lose miss forget
drop fall throw
spend cost pay charge buy
separate different individual independent single own personal private particular specific special
alone apart
normal common regular standard average general traditional popular simple natural
main major important significant primary central chief serious necessary
recent new modern current late last final former past previous next due original
daily annual regular
fast quick
rich expensive
poor cheap
successful effective useful available able possible likely ready
aware sure certain
happy excite satisfy interest
cool cold
warm hot
legal official fair responsible
national federal local international foreign global public political military social economic financial
additional extra another other more
outside out away off
inside into within through throughout
above over upon
below under down
behind beyond
between among around near
across along through over
toward to
despite against without except
during throughout until since before after
each every all both either any some most many much few several half enough less more such
agreement contract deal promise
court trial judge law
security defense
animal dog horse fish bear
wind air weather heat
sea river water wave
plant tree stick
box stuff thing object material
wall floor door window
bed chair table
image picture
view scene
clock time
date day
statement claim
reader student user
writer author artist
player
customer consumer
officer police
secretary employee
president director
song music
voice sound
gas oil fire
hotel restaurant bar club
train bus taxi car ship
driver guide agent
shape style pattern
himself herself itself themselves yourself myself
collection list series set
notice sign mark
source basis
order request demand
position place spot
importance value
success
generation population community society
culture society
health treatment operation
supply stock store
conflict war attack strike crime
peace agreement
campaign election vote
candidate president leader
unclear difficult complex
positive negative
physical medical
suit dress clothes
print copy draw write
appeal interest
advice help
responsibility role task
direct straight
yes yeah okay
percent percentage quarter half pound mile dollar`;

/** palabra | español | clase | tema | definición | ejemplo */
export const FILAS = `
the|el, la, los, las|det|gramatica|Used before a person or thing people already know about.|Close the door, please.
be|ser, estar|v|gramatica|To have a name, a job, a place or a feeling.|I want to be a teacher.
and|y|conj|gramatica|Used to put two words or ideas together.|I have a brother and a sister.
of|de|prep|gramatica|Used before the whole when you name a part.|It's the last day of the month.
to|a, hacia|prep|gramatica|Used before the place where someone goes.|We walk to school every day.
a|un, una|det|gramatica|Used before one thing you name for the first time.|I need a new phone.
in|en, dentro de|prep|gramatica|Inside a place, a month or a year.|My keys are in the car.
have|tener|v|gramatica|To own something or keep it with you.|I have two brothers.
it|lo, eso (cosa o animal)|pron|gramatica|The thing or animal we are talking about.|This is my phone. I love it.
you|tú, usted, ustedes|pron|gramatica|The person or people I am talking to.|Do you live near here?
he|él|pron|gramatica|The man or boy we are talking about.|This is Leo, and he is my son.
for|para, por|prep|gramatica|Used to say who will get something or why.|This gift is for my mother.
they|ellos, ellas|pron|gramatica|The people or things we are talking about.|My parents are old, but they are strong.
not|no (con verbo)|adv|gramatica|Used to make a sentence negative.|I'm not hungry.
that|ese, esa, aquello|pron|gramatica|The person or thing over there, far from you.|Who is that man over there?
we|nosotros, nosotras|pron|gramatica|You and I, or I and other people.|My wife and I are happy because we are home.
on|sobre, en|prep|gramatica|Touching the top of something.|Your phone is on the table.
with|con|prep|gramatica|Together, in the same place or group.|I live with my parents.
this|este, esta, esto|pron|gramatica|The person or thing near me.|Is this your bag?
I|yo|pron|gramatica|The person who is speaking now.|My sister and I like music.
do|hacer|v|gramatica|To complete an action or a job.|I do my homework at night.
as|como|conj|gramatica|Used to say what job or purpose something has.|She works as a nurse.
at|en, a (hora o lugar)|prep|gramatica|Used to give the hour or the place of something.|The class starts at nine.
she|ella|pron|gramatica|The woman or girl we are talking about.|This is Ana, and she is my sister.
but|pero|conj|gramatica|Used to add an idea that is different.|I'm tired but happy.
from|de, desde|prep|gramatica|Used to show the place where something starts.|I'm from Mexico.
by|por, junto a|prep|gramatica|Used to show who did or made something.|This song is by a young singer.
will|(marca el futuro)|v|gramatica|Used to talk about the future.|I will call you tomorrow.
or|o|conj|gramatica|Used to give another choice.|Do you want tea or coffee?
say|decir|v|comunicacion|To use your voice to give words.|How do you say this word in English?
go|ir|v|movimiento|To move from here to another place.|I go to work by bus.
so|así que, tan|conj|conectores|For that reason.|It was late, so we took a taxi.
all|todo, todos|det|cantidad|Every one, or the whole of something.|I know all the students in my class.
if|si|conj|conectores|Used to talk about a thing that may happen.|Call me if you need help.
one|uno, una|det|cantidad|The number before two.|I have one brother and two sisters.
would|(marca lo que uno haría)|v|gramatica|Used to talk about something you only imagine.|I would like a table for two.
about|sobre, acerca de|prep|conectores|Used to say what someone is talking or thinking of.|This book is about a boy and his dog.
can|poder, saber hacer|v|gramatica|To be able to act in some way.|My son can swim very well.
which|cuál, qué|pron|gramatica|Used to ask someone to choose from a group.|Here are three shirts. Which one do you like?
there|ahí, allí|adv|lugar|In that place, not here.|Look over there! It's my old school.
know|saber, conocer|v|pensar|To have information in your head.|I don't know the answer.
more|más|det|cantidad|A larger number or amount.|Can I have some more water, please?
get|conseguir, recibir|v|accion|To buy, receive or find something.|I need to get some milk at the store.
who|quién|pron|gramatica|Used to ask about a person's name.|Who is that woman?
like|gustar|v|sentimiento|To think that something is good or nice.|I like this song a lot.
when|cuándo, cuando|adv|gramatica|Used to ask about a day or an hour.|When is your birthday?
think|pensar, creer|v|pensar|To use your mind; to have an opinion.|I think this movie is great.
make|hacer, crear|v|accion|To build, cook or produce something new.|I want to make a cake for her birthday.
time|tiempo, hora|n|tiempo|It is measured in minutes, hours, days and years.|What time is it?
see|ver|v|cuerpo|To use your eyes.|I can't see the board from here.
what|qué, cuál|pron|gramatica|Used to ask for information about something.|What is your name?
up|arriba, hacia arriba|adv|lugar|To a higher place.|Put your hand up if you have a question.
some|algunos, un poco de|det|cantidad|A number or an amount, but not all.|I need some money for the bus.
other|otro, otros|adj|cualidad|Not this one; a different one.|This shoe is here. Where is the other one?
out|afuera, fuera|adv|lugar|Not inside; away from a place.|Take the dog out for a walk.
good|bueno, buena|adj|cualidad|Of high quality; not bad.|This soup is very good.
people|gente, personas|n|persona|Men, women and children.|There are a lot of people on the bus.
year|año|n|tiempo|A period of twelve months.|I was born in the year 1998.
take|tomar, llevar|v|accion|To carry something with you to another place.|Take your coat with you. It's cold.
no|no, ningún|det|gramatica|What you say when you don't agree.|No, thank you. I'm not hungry.
well|bien|adv|cualidad|In a good way.|She sings very well.
because|porque|conj|conectores|Used to give the reason for something.|I'm tired because I didn't sleep.
very|muy|adv|grado|Used before a word to make it stronger.|It's very cold today.
just|solo, justo|adv|grado|Only; no more than that.|I don't want lunch, just a coffee.
come|venir|v|movimiento|To move to the place where I am.|Can you come to my house tonight?
could|podría, podía|v|gramatica|Used to ask for help in a nice way.|Could you help me, please?
work|trabajar|v|trabajo|To do a job, usually for money.|I work in a big office.
use|usar|v|accion|To do a job with the help of something.|Can I use your phone?
than|que (al comparar)|conj|gramatica|Used to compare two people or things.|My brother is taller than me.
now|ahora|adv|tiempo|At this moment.|I can't talk now. I'm driving.
then|entonces, luego|adv|tiempo|After that; next.|We had dinner, and then we watched a movie.
also|también|adv|conectores|Used to add one more thing.|She speaks English, and she also speaks French.
into|dentro de, hacia adentro|prep|lugar|From the outside to the inside of a place.|She walked into the room and sat down.
only|solo, solamente|adv|grado|No more than this number or amount.|I have only five dollars.
look|mirar|v|cuerpo|To turn your eyes to see something.|Look at this photo of my dog.
want|querer|v|sentimiento|To wish to have or do something.|I want a glass of water.
give|dar|v|accion|To put something in another person's hands.|Can you give me your number?
first|primero|adj|tiempo|Before all the others.|Today is my first day at this school.
new|nuevo, nueva|adj|cualidad|Bought or made a short time ago.|I love your new car!
way|manera, camino|n|lugar|How to do something, or the road to a place.|What's the best way to learn English?
find|encontrar|v|accion|To see or get something after you look for it.|I can't find my keys.
over|encima de, más de|prep|lugar|Above something, or from one side to the other.|The plane is flying over the city.
any|algún, ningún|det|cantidad|Used in a question about an amount; it doesn't matter which.|Do you have any questions?
after|después de|prep|tiempo|Later than something.|I go home after work.
day|día|n|tiempo|A period of 24 hours.|Sunday is my favorite day.
where|dónde|adv|gramatica|Used to ask about a place.|Where do you live?
thing|cosa|n|objeto|An object, an idea or an action.|What is that thing on the table?
most|la mayoría, el más|det|cantidad|Almost all of a group.|Most people like music.
should|debería|v|gramatica|Used to say what is a good idea.|You should see a doctor.
need|necesitar|v|sentimiento|To be in a situation where you must have something.|I need a pen. Can I use yours?
much|mucho, mucha|det|cantidad|A large amount of something.|I don't have much money.
right|correcto, derecha|adj|cualidad|True, with no mistakes.|Yes, that's the right answer.
how|cómo|adv|gramatica|Used to ask the way something is done.|How do you go to work?
back|de vuelta, atrás|adv|lugar|To the place where you were before.|I'll be back in ten minutes.
mean|significar|v|comunicacion|To have an idea behind it, like a word or sign does.|What does this word mean?
even|incluso, hasta|adv|grado|Used when something is a surprise.|It's so easy that even a child can do it.
may|puede que, tal vez|v|gramatica|Used to say that something is possible.|Take a coat. It may be cold tonight.
here|aquí|adv|lugar|In this place.|I live here with my family.
many|muchos, muchas|det|cantidad|A large number of people or things.|How many brothers do you have?
such|tan, tal|det|grado|Used to make an idea about someone or something stronger.|She is such a nice person!
last|último, pasado|adj|tiempo|After all the others.|This is the last bus. There are no more tonight.
child|niño, niña|n|familia|A very young person.|Their child is three years old.
tell|decir, contar|v|comunicacion|To give information to a person.|Please tell me your name.
really|de verdad, realmente|adv|grado|Very much, or in fact.|I really like your new house.
call|llamar|v|comunicacion|To speak to someone by phone.|I'll call you after dinner.
before|antes de|prep|tiempo|Earlier than something.|Wash your hands before dinner.
company|empresa, compañía|n|trabajo|A business where people work to make money.|She works for a big phone company.
through|a través de|prep|lugar|From one side of something to the other side.|The train goes through a mountain.
down|abajo, hacia abajo|adv|lugar|To a lower place.|Please sit down on this chair.
show|mostrar, enseñar|v|comunicacion|To let someone see something.|Can you show me your photos?
life|vida|n|persona|The time between when you are born and when you die.|My grandfather had a long and happy life.
man|hombre|n|persona|A boy when he is an adult.|The man in the blue shirt is my uncle.
change|cambiar|v|cambio|To become different or make something different.|I want to change my password.
place|lugar, sitio|n|lugar|A town, a building or a point on the map.|This café is my favorite place to study.
long|largo, larga|adj|cualidad|Far from one end to the other; not short.|She has long black hair.
between|entre (dos)|prep|lugar|With one thing on each side.|The bank is between the school and the hotel.
feel|sentir, sentirse|v|sentimiento|To be happy, cold, or in pain, for example.|I feel tired today.
too|demasiado, también|adv|grado|More than is good or needed.|This coffee is too hot. I can't drink it.
still|todavía, aún|adv|tiempo|Used when something has not changed or stopped.|It's noon, and he is still in bed.
problem|problema|n|pensar|A bad situation that you need to fix.|I have a problem with my computer.
write|escribir|v|comunicacion|To put words on paper or on a screen.|Please write your name here.
same|mismo, igual|adj|cualidad|Not different.|We go to the same school.
lot|mucho, montón|n|cantidad|A large number or amount.|I have a lot of work today.
great|genial, muy bueno|adj|cualidad|Very, very good.|Thanks for the party. We had a great time!
try|intentar, probar|v|accion|To do your best, even when something is difficult.|The box is heavy, but I'll try to lift it.
leave|irse, dejar|v|movimiento|To go away from a place.|I leave the house at seven every morning.
number|número|n|cantidad|You use it to count, like 5 or 20.|What's your phone number?
both|ambos, los dos|det|cantidad|The two of them together.|I have two sisters, and both live in Canada.
own|propio|adj|cualidad|Used to say that something is yours and nobody else's.|She wants to have her own room.
part|parte|n|cantidad|One piece of something, not the whole.|The best part of the movie was the end.
point|punto, idea principal|n|pensar|The main idea of what someone says.|I understand your point, but I don't agree.
little|pequeño, poco|adj|cualidad|Small or young.|Look at that little baby!
help|ayudar|v|accion|To make a job easier for another person.|Can you help me with these heavy boxes?
ask|preguntar, pedir|v|comunicacion|To say something because you want an answer.|Can I ask you a question?
meet|conocer, reunirse con|v|persona|To see and talk to someone, sometimes for the first time.|Let's meet at the station at six.
start|empezar, comenzar|v|cambio|To do the first part of something.|The movie will start in five minutes.
talk|hablar, platicar|v|comunicacion|To say things to another person.|I need to talk to my boss.
something|algo|pron|objeto|A thing, when you don't say its name.|I'm hungry. I want something to eat.
put|poner|v|accion|To move a thing to a place and leave it there.|Put your bag on the chair.
another|otro, uno más|det|cantidad|One more of the same kind.|This tea is good. Can I have another cup?
become|convertirse en, llegar a ser|v|cambio|To begin to be something.|He studied for years to become a doctor.
interest|interés|n|sentimiento|The feeling that you want to know more about something.|He has a great interest in art.
country|país|n|lugar|A large area with its own government, like France or Mexico.|Brazil is a very big country.
old|viejo, antiguo|adj|cualidad|Not young or not new.|My car is very old. It's from 1995.
each|cada, cada uno|det|cantidad|Every one, seen one by one.|There are three children, and each child has a toy.
school|escuela|n|estudio|A place where children learn.|My kids go to school by bus.
late|tarde|adj|tiempo|After the right hour.|Hurry! We're late for class.
high|alto, elevado|adj|cualidad|Far above the ground.|The wall is very high. I can't climb it.
different|diferente, distinto|adj|cualidad|Not the same.|My sister and I are very different.
off|apagado, fuera|adv|lugar|Not working because nobody is using it.|Please turn off the light.
next|próximo, siguiente|adj|tiempo|Coming after this one.|I'm going to visit you next week.
end|fin, final|n|tiempo|The last part of something.|I cried at the end of the movie.
live|vivir|v|casa|To have your home in a place.|I live in a small town.
why|por qué|adv|gramatica|Used to ask for the reason.|Why are you late?
while|mientras|conj|tiempo|During the same time as something else.|I listen to music while I cook.
world|mundo|n|naturaleza|All the countries, seas and people together.|She wants to travel around the world.
week|semana|n|tiempo|A period of seven days.|I go to the gym three times a week.
play|jugar, tocar (música)|v|ocio|To do something for fun, like a game or sport.|The children play soccer in the park.
might|podría ser que, quizá|v|gramatica|Used when you are not sure about the future.|I'm not sure, but I might go to the party.
must|deber, tener que|v|gramatica|Used when there is a rule and no choice.|You must stop at a red light.
home|casa, hogar|n|casa|The place where you live.|I'm tired. I want to go home.
never|nunca|adv|tiempo|Not at any time.|I never drink coffee at night.
include|incluir|v|grupo|To have something as one of its parts.|Does the price include breakfast?
course|curso|n|estudio|A number of classes about one subject.|I'm taking an English course online.
house|casa|n|casa|A building where a family lives.|They have a big house with a garden.
report|informe, reporte|n|trabajo|Something you write to give facts about a subject.|I have to finish this report for my boss.
group|grupo|n|grupo|Several people or things together.|A group of students is waiting outside.
case|caso|n|ley|One example of a problem or situation.|In that case, let's stay home.
woman|mujer|n|persona|A girl when she is an adult.|That woman is my English teacher.
around|alrededor de|prep|lugar|On every side of something.|There are trees all around the house.
book|libro|n|estudio|It has pages, and you read it.|I'm reading a good book about history.
family|familia|n|familia|Your parents, brothers, sisters and children.|I have dinner with my family on Sundays.
seem|parecer|v|pensar|To look or feel a certain way to someone.|You seem tired. Are you okay?
let|dejar, permitir|v|accion|To say yes when someone wants to do something.|My parents don't let me drive at night.
again|otra vez, de nuevo|adv|tiempo|One more time.|I didn't hear you. Can you say it again?
kind|tipo, clase|n|grupo|A group of things that are the same in some way.|What kind of music do you like?
keep|guardar, quedarse con|v|accion|To continue to have something and not give it back.|You can keep the book. I don't need it.
hear|oír|v|cuerpo|To notice a sound.|Can you hear that music?
system|sistema|n|tecnologia|Many parts that work together.|Our school has a new computer system.
every|cada, todos los|det|cantidad|All of them, one by one.|I drink coffee every morning.
question|pregunta|n|estudio|What you ask when you want an answer.|I have a question about the homework.
during|durante|prep|tiempo|From the beginning to the end of a period.|Please don't talk during the movie.
always|siempre|adv|tiempo|Every time.|He always wakes up at six.
big|grande|adj|cualidad|Not small.|They live in a big house with ten rooms.
set|poner, fijar|v|accion|To choose a date, price or limit for something.|Let's set a date for the party.
small|pequeño, chico|adj|cualidad|Not big.|My apartment is small, but I like it.
study|estudiar|v|estudio|To spend time with books to learn something.|I have to study for my exam.
follow|seguir|v|movimiento|To go behind someone.|Follow me, please. Your table is this way.
begin|empezar, iniciar|v|cambio|To do the first part of something.|Let's begin the class. Open your books.
important|importante|adj|cualidad|That matters a lot.|This meeting is very important for my job.
since|desde, desde que|conj|tiempo|From a time in the past until now.|I've lived here since 2015.
run|correr|v|movimiento|To move very fast on your feet.|I run in the park every morning.
under|debajo de|prep|lugar|Below something.|The cat is under the bed.
turn|girar, dar vuelta|v|movimiento|To move and look the other way or go another way.|Turn left at the next corner.
few|pocos, pocas|det|cantidad|Not many.|I have few friends here because I'm new in town.
bring|traer|v|accion|To come to a place with something.|Can you bring some drinks to the party?
early|temprano|adv|tiempo|Before the planned hour.|I go to bed early because I work at six.
hand|mano|n|cuerpo|The part of your body at the end of your arm.|She has a ring on her left hand.
state|estado|n|politica|A part of a country, like Texas or California.|Texas is a very big state.
move|mover, mudarse|v|movimiento|To go or put something in a different place.|Can you move your car, please?
money|dinero|n|dinero|You use it to buy things.|I don't have enough money for a taxi.
fact|hecho, dato|n|pensar|Something that is true and can be proved.|It's a fact that water is good for you.
however|sin embargo|adv|conectores|Used to add an idea that is a surprise after the first.|The hotel was cheap. However, it was very clean.
area|zona, área|n|lugar|One part of a town, a country or the world.|There are many good restaurants in this area.
provide|proporcionar, dar|v|accion|To give people something they need.|Schools provide books for the students.
name|nombre|n|persona|The word people use to call you.|My name is Laura.
read|leer|v|estudio|To look at words and understand them.|I read the news on my phone every morning.
friend|amigo, amiga|n|persona|A person you like and know well.|Tom is my best friend from school.
month|mes|n|tiempo|One of the twelve parts of a year.|My birthday is next month, on May 5th.
large|grande, amplio|adj|cualidad|Not small in size or amount.|I'd like a large pizza, please.
business|negocio|n|dinero|A company, or the work of buying and selling.|He started a small business from home.
without|sin|prep|conectores|Not having something.|I drink my coffee without sugar.
information|información|n|comunicacion|Facts about someone or something.|I need more information about the trip.
open|abrir|v|accion|To move a door, window or box so it isn't closed.|Can you open the window, please? It's hot.
order|pedir, ordenar|v|comida|To ask for food in a restaurant.|Are you ready to order, or do you need a minute?
government|gobierno|n|politica|The group of people who lead a country.|The government wants to build new roads.
word|palabra|n|comunicacion|A group of letters that means something.|How do you spell this word?
issue|asunto, problema|n|pensar|A problem or subject that people talk about.|We need to talk about an important issue at work.
market|mercado|n|dinero|A place where people buy and sell food and other things.|I buy fresh fruit at the market.
pay|pagar|v|dinero|To give money for something.|Can I pay by card?
build|construir|v|accion|To make a house, a road or a wall.|They want to build a new hospital here.
hold|sostener, tener en la mano|v|accion|To have something in your hands or arms.|Can you hold my bag for a minute?
service|servicio|n|trabajo|Help that a business gives to its customers.|The food was good, but the service was very slow.
against|contra|prep|conectores|Not in favor of a person or an idea.|I'm against this plan. It's a bad idea.
believe|creer|v|pensar|To think that something is true.|I don't believe his story.
second|segundo|adj|cantidad|Coming after the first.|This is my second visit to New York.
though|aunque|conj|conectores|Used to add a fact that makes the first a surprise.|We went to the beach, though it was cold.
yes|sí|adv|comunicacion|What you say when you agree.|Yes, I'd love to go with you.
love|amar, encantar|v|sentimiento|To like someone or something very, very much.|I love my children.
increase|aumentar|v|cambio|To become or make bigger in number or size.|The company wants to increase prices next year.
job|empleo, trabajo|n|trabajo|What you do every day to earn money.|She has a new job at a bank.
plan|plan|n|pensar|What you have decided to do in the future.|What's your plan for the weekend?
result|resultado|n|cambio|What happens because of something else.|We're waiting for the result of the test.
away|lejos, a distancia|adv|lugar|Not here, or far from here.|The beach is two miles away.
example|ejemplo|n|estudio|One thing that shows what others are like.|Can you give me an example, please?
happen|pasar, ocurrir|v|cambio|To take place.|Accidents happen every day on this road.
offer|ofrecer|v|accion|To ask someone if they would like something.|They offer free coffee to their customers.
young|joven|adj|persona|Not old.|She is too young to drive.
close|cerrar|v|accion|To move a door so nobody can go in.|Please close the door. It's cold outside.
program|programa|n|ocio|A show on television or radio.|My favorite program is on TV tonight.
lead|dirigir, guiar|v|trabajo|To go first and show others the way.|She is going to lead the new team.
buy|comprar|v|dinero|To give money and get something for it.|I need to buy some bread at the store.
understand|entender|v|pensar|To know what something means.|Sorry, I don't understand. Can you repeat that?
thank|agradecer|v|comunicacion|To tell someone that you are happy with their help.|I want to thank you for your help.
far|lejos|adv|lugar|A long way from here.|Is the airport far from here?
today|hoy|adv|tiempo|On this day.|I'm not working today. It's Sunday.
hour|hora|n|tiempo|A period of sixty minutes.|The flight takes one hour.
student|estudiante|n|estudio|A person who learns at a school or college.|He is a student at my school.
face|cara|n|cuerpo|The front of your head, with your eyes.|Wash your face before you go to bed.
hope|esperar, tener esperanza|v|sentimiento|To want something good to happen.|I hope you feel better soon.
idea|idea|n|pensar|A thought or plan in your mind.|I have a great idea for the party!
cost|costar|v|dinero|To have a price.|How much do these shoes cost?
less|menos|det|cantidad|Not as much as before or as another.|I want to spend less money this month.
room|habitación, cuarto|n|casa|A part of a house, with walls and a door.|My house has a big living room.
until|hasta, hasta que|conj|tiempo|Up to that hour or day, and then no more.|The store is open until nine.
reason|razón, motivo|n|pensar|Why something happens or why you do it.|What's the reason for your trip?
form|formulario|n|comunicacion|A paper where you write your name and other information.|Please complete this form with your address.
spend|gastar|v|dinero|To use money to buy things.|I spend a lot of money on food.
head|cabeza|n|cuerpo|The top part of your body, where your eyes and hair are.|He has a hat on his head.
car|coche, carro|n|viaje|It travels on the road, and four or five people fit inside.|My car is old, but it works.
learn|aprender|v|estudio|To get new knowledge.|I want to learn English to travel.
level|nivel|n|estudio|How high or how good something is.|What's your level of English?
person|persona|n|persona|A man, a woman or a child.|She's the nicest person in the office.
experience|experiencia|n|trabajo|What you know because you have done something many times.|Do you have any experience in sales?
once|una vez|adv|tiempo|One time only.|I visit my grandparents once a week.
member|miembro, socio|n|grupo|One of the people in a group or club.|Are you a member of this gym?
enough|suficiente, bastante|det|cantidad|As much as you need.|We don't have enough chairs for everybody.
bad|malo, mala|adj|cualidad|Not good.|I had a bad day at work.
city|ciudad|n|ciudad|A very large town.|Tokyo is a huge city.
night|noche|n|tiempo|When it is dark and people sleep.|I can't sleep at night when it's hot.
able|capaz|adj|cualidad|Having the power or skill to do something.|I'm sorry, but I won't be able to come tomorrow.
support|apoyar|v|accion|To help someone and be on their side.|My parents always support me.
whether|si (una cosa u otra)|conj|conectores|Used to talk about a choice between two things.|I don't know whether to stay or go.
line|línea, fila|n|lugar|People who stand one behind the other and wait.|There's a long line at the bank.
present|regalo|n|ocio|Something nice you buy or make for another person.|I bought a present for my sister's birthday.
side|lado|n|lugar|The left or the right of something.|The pharmacy is on the other side of the street.
quite|bastante|adv|grado|More than a little, but not very.|The test was quite easy.
although|aunque, a pesar de que|conj|conectores|Used to join two facts when the second is a surprise.|Although it was raining, we went for a walk.
sure|seguro|adj|pensar|Having no doubt about something.|Are you sure this is the right bus?
term|término, palabra|n|comunicacion|A special word used in a subject.|What does this medical term mean?
least|el menos, mínimo|det|cantidad|The smallest amount.|This is the least expensive phone in the store.
age|edad|n|persona|How old someone is.|We are the same age. We're both 28.
low|bajo|adj|cualidad|Near the ground; not high.|This table is too low for me.
speak|hablar (un idioma)|v|comunicacion|To use a language with your voice.|Do you speak French?
within|dentro de (un tiempo)|prep|tiempo|Before the end of a period.|We'll answer your email within two days.
process|proceso|n|cambio|The steps you follow to get a result.|Learning a language is a long process.
public|público|adj|ciudad|Open to all people, not private.|The city has a big public library.
often|a menudo, con frecuencia|adv|tiempo|Many times.|How often do you go to the gym?
train|tren|n|viaje|It carries many people between cities, but not on a road.|The train to Boston leaves at noon.
possible|posible|adj|pensar|That can happen or can be done.|Is it possible to change my ticket?
actually|en realidad|adv|conectores|Used to say what is true, when people think something different.|He looks young, but he's actually fifty.
rather|más bien, preferir (would rather)|adv|grado|Used with "would" to say what you prefer.|I'd rather stay home tonight.
view|vista|n|lugar|What you can see from a window or a high place.|Our hotel room has a beautiful view of the sea.
together|juntos|adv|grupo|With each other.|My friends and I have lunch together on Fridays.
consider|considerar|v|pensar|To think about something before you decide.|You should consider all the options first.
price|precio|n|dinero|How much money you pay for something.|What's the price of this shirt?
parent|padre o madre|n|familia|Your mother or your father.|Every parent worries about their children.
hard|difícil, duro|adj|cualidad|Not easy.|This exercise is very hard. I need help.
party|fiesta|n|ocio|Friends come together to eat, drink, dance and have fun.|We're having a birthday party on Saturday.
local|local, del lugar|adj|lugar|From the area where you are.|We ate at a small local restaurant.
control|controlar|v|accion|To make something do what you want.|I can't control my dog. He never listens.
already|ya|adv|tiempo|Before now.|I've already seen that movie.
concern|preocupación|n|sentimiento|Something that worries you.|Safety is our biggest concern.
product|producto|n|dinero|Something made to be sold.|This company has a new product for dry hair.
lose|perder|v|accion|To not have something anymore and not know where it is.|Be careful. Don't lose your passport.
story|historia, cuento|n|comunicacion|You tell it to say what happened to someone, real or not.|Tell me a story before I go to sleep.
almost|casi|adv|grado|Very near, but not completely.|I'm almost ready. Give me two minutes.
continue|continuar|v|cambio|To not stop.|Let's continue the lesson after the break.
stand|estar de pie|v|movimiento|To be on your feet, not sitting.|The bus was full, so I had to stand.
whole|entero, todo|adj|cantidad|All of something, with no part missing.|He ate the whole pizza!
yet|todavía (no), aún|adv|tiempo|Until now, in questions and negative sentences.|Don't eat the cake yet. It's still hot.
rate|tasa, ritmo|n|cantidad|How fast or how often something happens.|The birth rate in this country is very low.
care|importar, preocuparse|v|sentimiento|To think that someone or something is important.|I really care about my friends.
expect|esperar (algo probable)|v|pensar|To think that something will happen.|I expect him to arrive at about six.
effect|efecto|n|cambio|A change that something causes.|Coffee has a strong effect on me.
sort|tipo, clase|n|grupo|A kind of thing.|What sort of books do you read?
ever|alguna vez|adv|tiempo|At any time in your life.|Have you ever been to Canada?
anything|algo, cualquier cosa, nada|pron|objeto|Used in questions, when it doesn't matter which thing.|Do you need anything from the store?
cause|causar|v|cambio|To make something happen.|Phones cause a lot of accidents on the road.
fall|caer, caerse|v|movimiento|To suddenly go down to the ground.|Be careful on the ice. Don't fall!
deal|trato, acuerdo|n|dinero|An agreement in business.|It's a deal! I'll buy your car for two thousand dollars.
water|agua|n|comida|You drink it, and fish live in it.|Can I have a glass of water, please?
send|enviar, mandar|v|comunicacion|To make a letter or message go to someone.|I'll send you an email tomorrow.
allow|permitir|v|ley|To let someone do something.|They don't allow dogs in this restaurant.
soon|pronto|adv|tiempo|A short time from now.|Dinner will be ready soon.
watch|ver, mirar|v|ocio|To look at something that moves, like a movie or a game.|I watch TV after dinner.
base|base|n|lugar|The lowest part, which holds everything above it.|The base of the lamp is made of wood.
probably|probablemente|adv|grado|Almost certainly.|It'll probably rain tomorrow. Look at the sky.
suggest|sugerir|v|comunicacion|To tell someone about a plan or an idea you have.|I suggest we take a taxi. It's late.
past|pasado|n|tiempo|All the years before now.|In the past, people wrote a lot of letters.
power|poder, energía|n|politica|What you have when you can control people or things.|The president has a lot of power.
test|examen, prueba|n|estudio|Questions that show how much you know.|I have a math test tomorrow.
visit|visitar|v|viaje|To go to see a person or a place for some time.|I want to visit my grandmother this weekend.
center|centro|n|lugar|The middle of something.|Our hotel is in the center of the city.
grow|crecer, cultivar|v|cambio|To get bigger with time.|Children grow very fast.
nothing|nada|pron|objeto|Not one thing.|There's nothing in the box. It's empty.
return|regresar, devolver|v|movimiento|To come or go back.|We'll return home on Sunday night.
mother|madre, mamá|n|familia|A woman who has a child.|My mother taught me to cook.
walk|caminar|v|movimiento|To go to a place on foot.|I walk to work because it's near my house.
matter|importar|v|sentimiento|To be important.|Don't worry. It doesn't matter.
mind|mente|n|pensar|The part of you that thinks.|You have to keep your mind open to new ideas.
value|valor|n|dinero|How much something is worth.|The value of this house is going up.
office|oficina|n|trabajo|A room where people work with computers and phones.|I work in an office with ten other people.
record|récord|n|ocio|The best result that anyone has ever had in a sport.|He broke the world record for the 100 meters.
stay|quedarse|v|movimiento|To not leave a place.|I want to stay home tonight.
force|fuerza|n|ciencia|Physical power.|The force of the wind broke the window.
stop|parar, detenerse|v|movimiento|To not move or not continue.|Please stop the car here.
several|varios, varias|det|cantidad|More than two, but not very many.|I've been to London several times.
light|luz|n|casa|You need it to see when it is dark.|Turn on the light, please. I can't see.
develop|desarrollar|v|cambio|To grow or become better over time.|We want to develop a new app.
remember|recordar|v|pensar|To keep something in your mind and not forget it.|I can't remember her name.
bit|poco, pedacito|n|cantidad|A small amount.|I'm a bit tired today.
share|compartir|v|accion|To let another person use or have part of something.|Let's share this dessert. It's too big for me.
real|real, verdadero|adj|cualidad|Not imagined; true.|Is that a real diamond or just glass?
answer|respuesta|n|comunicacion|What you say or write after a question.|I don't know the answer to question five.
sit|sentarse, estar sentado|v|movimiento|To rest your body on a chair.|Can I sit here, or is this chair taken?
figure|cifra, figura|n|cantidad|A number in a report.|This figure is too high. Check the report again.
letter|carta, letra|n|comunicacion|A message on paper that you send to someone.|My grandmother wrote me a letter.
decide|decidir|v|pensar|To choose after thinking.|I can't decide which shoes to buy.
language|idioma, lengua|n|comunicacion|The words that the people of a country speak and write.|Spanish is my first language.
subject|tema, materia|n|estudio|Something you study at school, like history or science.|My favorite subject is history.
class|clase|n|estudio|A group of students who learn with the same teacher.|There are twenty students in my class.
development|desarrollo|n|cambio|When something grows or gets better.|Sleep is important for a child's development.
town|pueblo, ciudad pequeña|n|ciudad|A place with streets and houses, smaller than a city.|I grew up in a small town near the sea.
half|mitad|n|cantidad|One of two parts of the same size.|I'm not very hungry. Do you want half of my sandwich?
minute|minuto|n|tiempo|Sixty seconds.|Wait a minute, please.
food|comida|n|comida|What you eat.|Mexican food is my favorite.
break|romper|v|accion|To make something go into pieces.|Be careful with that glass. Don't break it!
clear|claro|adj|cualidad|Easy to understand or see.|Your explanation was very clear. Thank you.
future|futuro|n|tiempo|All the days and years after now.|In the future, I want to live near the beach.
either|cualquiera de los dos|det|cantidad|One or the other of two.|Tea or coffee? Either one is fine.
ago|hace (tiempo atrás)|adv|tiempo|Back in time from now.|I moved here three years ago.
per|por (cada)|prep|cantidad|For each.|The room costs eighty dollars per night.
remain|permanecer, quedar|v|cambio|To stay the same or in the same place.|Please remain in your seats until the plane stops.
top|parte de arriba, cima|n|lugar|The highest part of something.|We climbed to the top of the mountain.
among|entre (varios)|prep|lugar|In the middle of a group of people or things.|I saw my teacher among the people at the concert.
win|ganar|v|ocio|To finish first in a game or race.|I hope our team can win tonight.
color|color|n|arte|Red, blue or green, for example.|What color is your car?
involve|implicar, incluir|v|grupo|To have something as a necessary part.|Does the job involve a lot of travel?
reach|alcanzar, llegar a|v|movimiento|To be able to touch something with your hand.|The box is too high. I can't reach it.
social|social|adj|grupo|About people and how they live together.|He's shy, so he doesn't like social events.
period|período|n|tiempo|An amount of time with a beginning and an end.|She lived in Spain for a short period.
across|al otro lado de|prep|lugar|From one side to the other side.|The kids swam across the river.
note|nota|n|comunicacion|A short message on paper.|I left you a note on the kitchen table.
history|historia (materia)|n|estudio|The study of what happened many years ago.|We learned about the war in history class.
create|crear|v|arte|To make something new.|I want to create my own website.
drive|manejar, conducir|v|viaje|To control a car.|I can't drive, so I take the bus.
along|a lo largo de|prep|lugar|From one end of a road or river toward the other.|We walked along the beach for an hour.
type|tipo|n|grupo|A group of things that have something in common.|What type of music do you listen to?
sound|sonido|n|cuerpo|Something that you hear.|What's that strange sound in the kitchen?
eye|ojo|n|cuerpo|You see with it.|There's something in my left eye.
music|música|n|arte|You listen or dance to it.|I listen to music on my way to work.
game|juego, partido|n|ocio|You play it to have fun, and it has rules.|Do you want to play a card game?
political|político|adj|politica|About the government and power.|They belong to different political parties.
free|gratis, libre|adj|dinero|You don't have to pay for it.|The museum is free on Sundays.
receive|recibir|v|accion|To get something that someone gives or sends you.|Did you receive my message?
moment|momento|n|tiempo|A very short period.|Can you wait a moment, please?
sale|venta, rebaja|n|dinero|When a store has lower prices for a few days.|These shoes were on sale for ten dollars.
policy|política, norma|n|politica|A plan or rule of a company or government.|The store has a new policy: no returns without a receipt.
further|más lejos, más|adv|lugar|At a bigger distance.|I'm tired. I can't walk any further.
body|cuerpo|n|cuerpo|Your head, arms, legs and all the rest of you.|Swimming is good for your whole body.
require|requerir, exigir|v|ley|To say that something is necessary.|Most jobs require some experience.
wait|esperar|v|tiempo|To stay in a place until something happens.|I'll wait for you outside.
general|general|adj|cualidad|About most things or people, without details.|I have a general idea of the plan, but no details.
appear|aparecer|v|cambio|To begin to be seen.|Stars appear in the sky at night.
toward|hacia|prep|lugar|In the direction of something.|A big dog was running toward me.
team|equipo|n|ocio|A group of people who play or work together.|Our soccer team has eleven players.
easy|fácil|adj|cualidad|Not difficult.|This recipe is easy. Anyone can make it.
individual|individual|adj|persona|For only one person.|Each student gets individual help from the teacher.
full|lleno|adj|cantidad|With no space for more.|The bus is full. Let's wait for the next one.
black|negro|adj|arte|The color of night when there is no light.|He's wearing a black suit and white shoes.
sense|sentido|n|pensar|A meaning that you can understand; a good reason.|This sentence doesn't make sense.
perhaps|quizás, tal vez|adv|grado|Maybe.|Perhaps we can meet next week instead.
add|agregar, añadir|v|cantidad|To put one thing together with another.|Add some salt to the soup.
rule|regla|n|ley|It says what you can and cannot do.|The first rule of this game is easy.
pass|pasar, aprobar|v|estudio|To get a good enough result in a test.|I studied a lot because I want to pass the exam.
produce|producir|v|trabajo|To make or grow something in large amounts.|These farms produce milk and cheese.
sell|vender|v|dinero|To give something to a person who pays for it.|I want to sell my old bike.
short|corto, bajo|adj|cualidad|Not long.|It's a short walk. Only five minutes.
agree|estar de acuerdo|v|pensar|To have the same opinion as another person.|You're right. I agree with you.
law|ley|n|ley|A rule made by the government of a country.|There's a law against using your phone while driving.
everything|todo|pron|objeto|All the things.|Thank you for everything!
research|investigación|n|ciencia|Study that is done to discover new facts.|She does research on sleep at the university.
cover|cubrir, tapar|v|accion|To put one thing over another to protect it.|Cover the food so it stays warm.
paper|papel|n|objeto|You write or print on it.|I need a piece of paper and a pen.
position|posición, puesto|n|trabajo|A job in a company.|She has an important position in the company.
near|cerca de|prep|lugar|Not far from.|I live near the station. It's a two-minute walk.
human|humano|adj|persona|About people, not animals or machines.|The human body needs water every day.
computer|computadora|n|tecnologia|A machine you use to write, work and visit websites.|I work on my computer all day.
situation|situación|n|pensar|Everything that is happening at one time and place.|I'm in a difficult situation at work.
staff|personal, empleados|n|trabajo|All the people who work in a place.|The hotel staff is very friendly.
activity|actividad|n|ocio|Something you do, often for fun.|Swimming is my favorite summer activity.
film|película|n|arte|A story you watch on a big screen.|We saw a French film at the theater.
morning|mañana (parte del día)|n|tiempo|The early part of the day.|I have coffee every morning.
war|guerra|n|politica|When countries fight each other for a long time.|Many people died in the war.
account|cuenta (de banco, de internet)|n|dinero|You have it at a bank to keep your money.|I want to open an account at this bank.
shop|tienda|n|ciudad|A small place that sells things.|There's a nice coffee shop on the corner.
major|importante, principal|adj|cualidad|Very big or very important.|Traffic is a major problem in this city.
someone|alguien|pron|persona|A person, when you don't know the name.|There's someone at the door.
above|arriba de, por encima de|prep|lugar|Higher than something.|The clock is above the door.
design|diseño|n|arte|A plan or picture that shows how something will look.|I love the design of this chair.
event|evento|n|ocio|Something important that happens, like a big party or concert.|The concert is the biggest event of the year.
special|especial|adj|cualidad|Not like the others; better or more important.|Today is a special day. It's our wedding anniversary.
sometimes|a veces|adv|tiempo|Not always, but more than never.|I sometimes work on Saturdays, but not every week.
condition|condición, estado|n|salud|How good or bad something is.|The car is old, but it's in good condition.
carry|cargar, llevar|v|movimiento|To hold something and take it with you.|Can you help me carry these bags?
choose|elegir, escoger|v|pensar|To decide which thing you want.|You can choose any dessert you like.
father|padre, papá|n|familia|A man who has a child.|My father is a taxi driver.
decision|decisión|n|pensar|What you have after you choose what to do.|I have to make a decision before Friday.
table|mesa|n|casa|It has four legs, and you eat at it.|Dinner is on the table!
certain|seguro, cierto|adj|pensar|Completely sure.|I'm certain that I locked the door.
forward|hacia adelante|adv|movimiento|Toward the front.|Please move forward. There's space at the front.
main|principal|adj|cualidad|Most important.|The main reason for my trip is work.
die|morir|v|salud|To stop living.|Plants die without water.
bear|oso|n|naturaleza|A large, heavy animal with a lot of hair.|We saw a brown bear in the forest.
cut|cortar|v|accion|To make one piece into two or more, usually with a knife.|Cut the bread with this knife.
describe|describir|v|comunicacion|To say what someone or something is like.|Can you describe the man you saw?
himself|él mismo, se|pron|persona|A word for a man when he does something alone.|He taught himself to play the guitar.
available|disponible|adj|cualidad|Free and ready to be used or to meet you.|Is this table available?
especially|especialmente, sobre todo|adv|grado|More than others.|I love fruit, especially apples.
strong|fuerte|adj|cuerpo|With a lot of power in the body.|He's very strong. He can lift a table alone.
rise|subir, elevarse|v|cambio|To go up.|House prices rise every year.
girl|niña, chica|n|persona|A young woman or a female child.|The little girl is playing with her doll.
maybe|quizás, a lo mejor|adv|grado|Used when you are not sure.|Maybe I'll go, but I'm not sure.
community|comunidad|n|grupo|All the people who live in one area.|Everyone knows each other in our small community.
else|otro, más (algo más)|adv|conectores|Different from what we said before, or added to it.|Would you like anything else to drink?
particular|en particular, específico|adj|cualidad|This one and not any other.|Are you looking for a particular color?
role|papel, función|n|trabajo|The part that a person plays in a film or a group.|She has the main role in the movie.
join|unirse a|v|grupo|To become a member of a group.|I want to join a gym this year.
difficult|difícil|adj|cualidad|Not easy to do or understand.|Math is difficult for me, but I like it.
please|por favor|adv|comunicacion|You say it when you ask for something in a nice way.|Can I have the bill, please?
detail|detalle|n|comunicacion|One small fact about something.|She told me every detail of her trip.
difference|diferencia|n|cualidad|The way in which two things are not the same.|What's the difference between these two phones?
action|acción|n|accion|Something you do.|We need action, not just words.
health|salud|n|salud|How well your body and mind are.|Walking is good for your health.
eat|comer|v|comida|To take food into your body.|I don't eat meat.
step|paso, escalón|n|movimiento|You take one with your foot each time you walk.|The baby took her first step yesterday!
true|verdadero, cierto|adj|pensar|Agreeing with the facts; right.|Is it true that you're moving to Spain?
phone|teléfono|n|tecnologia|You call and send messages with it.|My phone is ringing. It's my mom.
themselves|ellos mismos, se|pron|persona|A word for several people who do something alone.|The kids made dinner themselves.
draw|dibujar|v|arte|To make a picture without using paint.|My daughter loves to draw animals.
white|blanco|adj|arte|The color of new paper.|She got married in a white dress.
date|fecha|n|tiempo|The day, month and year.|What's the date today? The fifth?
practice|practicar|v|estudio|To do something many times to get better at it.|I practice my English every day.
model|modelo|n|tecnologia|One type of car, phone or machine.|This is the newest model of the phone.
raise|levantar, subir|v|movimiento|To move something up.|Raise your hand if you know the answer.
customer|cliente|n|dinero|A person who buys in a store.|The customer wants his money back.
front|frente, parte delantera|n|lugar|The part of something that you see first.|The front of the house is painted white.
explain|explicar|v|comunicacion|To say something so that others can understand it.|Can you explain this rule again?
door|puerta|n|casa|You open it to go into a room.|Someone is knocking at the door.
outside|afuera|adv|lugar|Not in a building.|It's sunny. Let's eat outside.
behind|detrás de|prep|lugar|At the back of something.|The cat is hiding behind the sofa.
economic|económico (de la economía)|adj|dinero|About the money and business of a country.|The country has serious economic problems.
site|sitio, terreno|n|lugar|A place where something is built or was built.|This is the site of the new hospital.
approach|acercarse|v|movimiento|To come near.|Slow down when you approach a school.
teacher|maestro, profesor|n|estudio|A person who gives classes.|Our math teacher is very patient.
land|tierra, terreno|n|naturaleza|The part of the world that is not sea.|After two weeks on the ship, we finally saw land.
charge|cobrar|v|dinero|To ask someone to pay an amount.|They charge five dollars for a coffee here!
finally|por fin, finalmente|adv|tiempo|After a long time.|We waited for an hour, and the bus finally came.
sign|letrero, señal|n|comunicacion|It gives information or rules on a street or a wall.|The sign says "No parking."
claim|afirmar, asegurar|v|comunicacion|To say something is true when you can't prove it.|They claim this cream makes you look younger.
relationship|relación|n|sentimiento|How two people or groups feel about each other.|I have a good relationship with my boss.
travel|viajar|v|viaje|To go to other towns or countries.|I love to travel by train.
enjoy|disfrutar|v|sentimiento|To like doing something and have fun.|I hope you enjoy your vacation!
death|muerte|n|salud|The end of life.|The death of his dog made him very sad.
nice|amable, agradable|adj|cualidad|Good to others; easy to like.|Your sister is very nice. She helped me a lot.
amount|cantidad|n|cantidad|How much there is of something.|You only need a small amount of sugar.
improve|mejorar|v|cambio|To get better.|I want to improve my English this year.
picture|imagen, foto|n|arte|You take one with your phone or draw one.|Let me take a picture of you two.
boy|niño, chico|n|persona|A young man or a male child.|The boy in the red shirt is my son.
regard|considerar|v|pensar|To think of someone or something in a certain way.|Many people regard him as the best player ever.
organization|organización|n|grupo|A group of people who work together for a purpose.|She works for an organization that helps children.
happy|feliz, contento|adj|sentimiento|Feeling good because something nice happened.|I'm so happy to see you!
couple|pareja|n|persona|Two people who are married or in love.|The young couple is looking for a house.
act|actuar|v|accion|To do something.|We have to act now, before it's too late.
range|gama, variedad|n|cantidad|A number of different things of the same kind.|The store has a wide range of shoes.
quality|calidad|n|cualidad|How good or bad something is.|These shoes are cheap, but the quality is good.
project|proyecto|n|trabajo|A piece of work that needs a plan and some time.|We're working on a new project at the office.
round|redondo|adj|cualidad|With the shape of a clock or a ring.|We have a round table in the kitchen.
opportunity|oportunidad|n|trabajo|A moment when you can do something you want.|This job is a great opportunity for you.
road|carretera, camino|n|ciudad|Cars and buses travel on it.|Look both ways before you cross the road.
accord|concordar, acuerdo|v|politica|To agree with or match something.|These results accord with what we expected.
list|lista|n|comunicacion|Names or things written one under the other.|Milk isn't on the shopping list.
wish|desear|v|sentimiento|To want something that is not easy to have.|I wish I had a bigger kitchen.
therefore|por lo tanto|adv|conectores|For this reason.|He was sick and therefore couldn't come.
wear|llevar puesto, usar (ropa)|v|casa|To have clothes on your body.|I wear a suit to work.
fund|fondo (dinero reservado)|n|dinero|Money that people save for one purpose.|We have a small fund for emergencies.
rest|descansar|v|salud|To stop working because you need more energy.|You look tired. You should rest.
kid|niño, chico|n|familia|A child.|When I was a kid, I loved cartoons.
industry|industria|n|trabajo|All the companies that make the same kind of product.|He works in the car industry.
education|educación|n|estudio|Teaching and learning in schools.|A good education opens many doors.
measure|medir|v|ciencia|To find out how long or big something is.|Let's measure the wall before we buy the shelf.
kill|matar|v|salud|To end the life of someone or something.|Too much sun can kill this plant.
serve|servir|v|comida|To bring food or drinks to people.|They serve breakfast until ten.
likely|probable|adj|pensar|That will probably happen.|It's likely to rain, so take an umbrella.
certainly|por supuesto, sin duda|adv|grado|Without any doubt.|That was certainly the best pizza of my life.
national|nacional|adj|politica|Of a whole country.|July 4th is a national holiday in the U.S.
itself|sí mismo, solo|pron|objeto|A word for a thing that acts without help.|The door closes by itself.
teach|enseñar|v|estudio|To give classes.|My aunt can teach you to drive.
field|campo|n|naturaleza|An open area of land without trees.|The cows are eating in the field.
security|seguridad|n|ley|People and things that protect you from danger or crime.|Airport security checked my bag twice.
air|aire|n|naturaleza|It is all around us, and we need it to live.|Open the window. I need some fresh air.
benefit|beneficio, ventaja|n|cualidad|A good effect that something has.|One benefit of this job is the free lunch.
trade|comercio|n|dinero|Buying and selling between countries.|Trade between the two countries is growing.
risk|riesgo|n|pensar|The chance that something bad will happen.|Is there any risk in this operation, doctor?
news|noticias|n|comunicacion|What a newspaper tells you every day.|Have you heard the news? They're getting married!
standard|estándar, normal|adj|cualidad|Normal; like most others.|A standard room costs ninety dollars.
vote|votar|v|politica|To choose a new president, for example.|You can vote when you're eighteen.
percent|por ciento|n|cantidad|Out of every hundred.|Only ten percent of the students passed.
focus|concentrarse, enfocarse|v|pensar|To give all your attention to one thing.|Turn off the TV. I need to focus.
stage|escenario|n|arte|The place in front of an audience where people sing or act.|The singer walked onto the stage and everybody screamed.
space|espacio, lugar libre|n|lugar|An area with nothing in it that you can use.|There's no space for a sofa in this room.
instead|en su lugar, en vez de eso|adv|conectores|In place of something else.|They didn't have tea, so I had coffee instead.
realize|darse cuenta de|v|pensar|To suddenly understand or notice something.|I didn't realize it was so late!
usually|normalmente, por lo general|adv|tiempo|Most of the time.|I usually get up at seven, but today I got up at nine.
data|datos|n|ciencia|Facts and numbers that a computer can use.|We need more data before we decide.
single|soltero|adj|persona|Not married.|My brother is single, but he wants to get married.
address|dirección, domicilio|n|ciudad|The number of your house and the name of your street.|What's your address? I'll send you a letter.
performance|actuación, función|n|arte|When people act, dance or play music for others.|The band gave a great performance last night.
chance|posibilidad, oportunidad|n|pensar|How possible it is that something will happen.|There's a good chance of rain tomorrow.
accept|aceptar|v|accion|To say yes to something that someone offers.|Do you accept credit cards?
society|sociedad|n|grupo|All the people who live together with the same laws.|Phones have changed our society.
technology|tecnología|n|tecnologia|New machines and computers, and how we use them.|My grandfather doesn't like new technology.
mention|mencionar|v|comunicacion|To say something quickly, without details.|Did he mention the party to you?
choice|opción, elección|n|pensar|When you can take one thing or another.|You have a choice: soup or salad.
save|ahorrar, salvar|v|dinero|To keep money and not use it now.|I want to save money for a trip.
common|común|adj|cualidad|Found in many places; happening a lot.|Garcia is a very common name in Mexico.
culture|cultura|n|arte|The art, food, music and ideas of a country.|I'm interested in Japanese culture.
total|total|adj|cantidad|With everything counted together.|The total price is fifty dollars with tax.
demand|exigir|v|comunicacion|To ask for something in a very strong way.|I demand an answer right now!
material|material|n|objeto|What something is made of.|What material is this shirt made of? Cotton?
limit|límite|n|ley|The most that is allowed.|The speed limit here is 30 miles per hour.
listen|escuchar|v|cuerpo|To give attention to a sound or a person.|Listen to this song. It's beautiful!
due|que vence, para entregar|adj|tiempo|That must be paid or finished by a certain date.|The rent is due on the first of the month.
wrong|equivocado, incorrecto|adj|cualidad|Not right.|Sorry, you have the wrong number.
foot|pie|n|cuerpo|The part of your body at the end of your leg.|My left foot hurts. I can't walk.
effort|esfuerzo|n|accion|The physical or mental energy you use to do something.|Learning a language takes time and effort.
attention|atención|n|pensar|When you watch, listen or think about one thing with interest.|Please pay attention. This is important.
upon|sobre, al (formal)|prep|lugar|Another word for "on", used in old stories.|Once upon a time, there was a king.
check|revisar, comprobar|v|accion|To look at something to be sure that it is right.|Check your answers before you finish.
complete|completar|v|accion|To finish something, with no part missing.|Please complete this form.
lie|mentir|v|comunicacion|To say something that is not true.|Don't lie to me! I know you were there.
pick|escoger, recoger|v|accion|To take the one you want from a group.|Pick a card, but don't show it to me.
reduce|reducir|v|cambio|To make something smaller or less.|I'm trying to reduce my coffee to one cup.
personal|personal|adj|persona|About your own private life.|Can I ask you a personal question?
ground|suelo, tierra|n|naturaleza|What you walk on when you are outside.|The ground is wet because it rained.
animal|animal|n|naturaleza|A dog, a horse or a bear, for example.|The elephant is a very big animal.
arrive|llegar|v|viaje|To get to a place at the end of a trip.|What time does your flight arrive?
patient|paciente|n|salud|A person that a doctor helps.|The doctor is with another patient now.
current|actual|adj|tiempo|Happening or used now.|What's your current address?
century|siglo|n|tiempo|A period of one hundred years.|This church was built in the 18th century.
evidence|prueba, evidencia|n|ley|Facts or objects that show what really happened.|The police don't have any evidence against him.
exist|existir|v|pensar|To be real, not imagined.|Do you think ghosts exist?
similar|parecido, similar|adj|cualidad|Almost the same.|Your phone is similar to mine, but newer.
fight|pelear|v|accion|To try to hit someone or cause them pain.|My two cats fight every night.
leader|líder|n|politica|A person who tells a group what to do.|She's a good leader. Everyone listens to her.
fine|bien|adj|salud|Well and happy, with no problems.|Don't worry about me. I'm fine.
street|calle|n|ciudad|It has houses or stores on both sides.|I live on a quiet street with a lot of trees.
former|anterior, ex|adj|tiempo|In the past, but not now.|The former president lives in this house.
contact|contactar|v|comunicacion|To call or write to someone.|You can contact me by email.
particularly|en especial, particularmente|adv|grado|More than normal, or more than others.|I'm not particularly hungry. Just a salad, please.
wife|esposa|n|familia|The woman that a person is married to.|My wife and I have two kids.
sport|deporte|n|ocio|A game or activity where you move your body to win.|Tennis is my favorite sport.
prepare|preparar|v|accion|To get something ready.|I have to prepare dinner for six people.
discuss|hablar de, discutir (un tema)|v|comunicacion|To talk about a subject with other people.|Let's discuss the plan at the meeting.
response|respuesta, reacción|n|comunicacion|What someone says or does after you ask or do something.|I called twice, but there was no response.
voice|voz|n|cuerpo|The sound you make when you speak or sing.|She has a beautiful voice. She should sing.
piece|pedazo, trozo|n|cantidad|One part that is cut or broken from something bigger.|Can I have a piece of cake?
finish|terminar, acabar|v|cambio|To get to the end of something you are doing.|I have to finish my homework before dinner.
suppose|suponer|v|pensar|To think something is probably true.|I suppose you're right.
apply|solicitar|v|trabajo|To write to a company and ask for a job.|I want to apply for a job at the airport.
president|presidente|n|politica|The person who leads a country like France or Mexico.|The country has a new president.
fire|fuego, incendio|n|casa|It is hot, it gives light, and it can burn a house.|Everybody get out! There's a fire in the kitchen!
compare|comparar|v|pensar|To look at two things and see how they are different.|Compare the prices before you buy.
court|tribunal, corte|n|ley|The place where a judge decides if someone broke the law.|She has to go to court on Monday.
police|policía|n|ley|You call them when someone breaks the law.|Someone took my car! Call the police!
store|tienda|n|dinero|A place where you can buy things.|I bought these shoes at a store downtown.
poor|pobre|adj|dinero|Without much money.|His family was poor, but they were happy.
knowledge|conocimiento|n|pensar|All that you know about a subject.|Her knowledge of history is amazing.
laugh|reír, reírse|v|sentimiento|To make a sound because something is fun.|His jokes always make me laugh.
arm|brazo|n|cuerpo|The part of your body with a hand at the end.|I broke my arm when I was ten.
heart|corazón|n|cuerpo|The part of your body that moves your blood.|My heart beats fast when I run.
source|fuente, origen|n|pensar|The place or thing that something comes from.|The sun is a source of energy.
employee|empleado|n|trabajo|A person who is paid to work for a company.|Every employee gets two weeks of vacation.
manage|dirigir, administrar|v|trabajo|To be the leader of a business or a team.|I manage a team of ten people.
simply|simplemente|adv|grado|Just; in an easy way.|You don't need a password. Simply press this button.
bank|banco|n|dinero|A business that keeps your money safe.|I need to get some cash from the bank.
firm|firma, empresa|n|trabajo|A company, for example, one with people who know the law.|She's a lawyer at a big law firm.
cell|célula|n|ciencia|The smallest living part of any plant or animal.|You can't see a blood cell without a microscope.
article|artículo|n|comunicacion|A piece of writing in a newspaper or magazine.|I read an interesting article about sleep.
fast|rápido|adj|movimiento|Moving at high speed.|This car is very fast.
attack|atacar|v|accion|To start a fight and try to cause someone pain.|Don't worry. My dog doesn't attack people.
foreign|extranjero|adj|lugar|From another country.|How many foreign languages do you speak?
surprise|sorpresa|n|sentimiento|Something that you did not expect.|Don't tell her about the party. It's a surprise!
feature|característica, función|n|tecnologia|An important part of something, like a phone or a car.|The best feature of this phone is the camera.
factor|factor|n|pensar|One of the things that affect a result or decision.|Price is an important factor when I buy a phone.
pretty|bonito, lindo|adj|cualidad|Nice to look at.|What a pretty dress! Where did you buy it?
recently|recientemente, hace poco|adv|tiempo|Not long ago.|I recently moved to a new apartment.
affect|afectar|v|cambio|To make a change in someone or something.|Bad weather can affect your flight.
drop|dejar caer, soltar|v|movimiento|To let something fall.|Hold the baby carefully. Don't drop him!
recent|reciente|adj|tiempo|That happened a short time ago.|Is this a recent photo? You look different.
relate|relacionar|v|pensar|To see or show how two things go together.|Try to relate new words to things you know.
official|oficial|adj|politica|That comes from the government or from a leader.|The official language of Brazil is Portuguese.
financial|financiero|adj|dinero|About money.|The company has financial problems and can't pay its workers.
miss|perder (el autobús), extrañar|v|sentimiento|To feel bad because someone is far away.|I miss my family when I travel.
art|arte|n|arte|Pictures and other beautiful things that people make.|We saw some modern art at the museum.
campaign|campaña|n|politica|Many planned activities to win votes or to sell something.|The president visited ten cities during his campaign.
private|privado|adj|persona|Only for one person or group, not for everyone.|This is a private beach. You can't swim here.
pause|pausa|n|tiempo|A short stop before you continue.|After a short pause, she continued her story.
everyone|todos, todo el mundo|pron|persona|All the people.|Everyone in my family likes pizza.
forget|olvidar|v|pensar|To not remember something.|Don't forget your keys!
page|página|n|estudio|One side of a piece of paper in a book.|Open your books to page twenty.
worry|preocuparse|v|sentimiento|To think all the time about bad things that could happen.|Don't worry. Everything will be fine.
summer|verano|n|tiempo|The hot season of the year.|We go to the beach every summer.
drink|beber, tomar|v|comida|To take water into your body.|I drink two cups of coffee a day.
opinion|opinión|n|pensar|What you think about something.|In my opinion, this is the best restaurant in town.
park|parque|n|ciudad|A green place in the city where people walk and children play.|Let's take the dog to the park.
represent|representar|v|politica|To speak or act for a group of people.|She will represent our country at the Olympics.
key|llave|n|casa|You need it to open a door that is closed.|I lost the key to my apartment.
inside|adentro, dentro de|prep|lugar|In a building or a box, not out of it.|It's raining. Let's wait inside the station.
manager|gerente|n|trabajo|The person who leads a store, an office or a hotel.|I'd like to speak to the manager, please.
international|internacional|adj|viaje|Between two or more countries.|International flights leave from Terminal 2.
contain|contener|v|grupo|To have something inside.|Does this cake contain nuts?
notice|notar, darse cuenta|v|cuerpo|To see or hear something for the first time.|Did you notice her new haircut?
wonder|preguntarse|v|pensar|To want to know something and think about it.|I wonder why she didn't call.
nature|naturaleza|n|naturaleza|Animals, plants, rivers and all that people did not make.|I love nature, so I go hiking every weekend.
structure|estructura|n|objeto|The way the parts of something are put together.|The structure of this sentence is easy.
section|sección|n|grupo|One of the parts of a store, a newspaper or a book.|The sports section is my favorite part of the newspaper.
myself|yo mismo, me|pron|persona|A word for the speaker, when he or she acts alone.|I made this cake myself.
exactly|exactamente|adv|grado|Completely right, not more and not less.|It's exactly ten o'clock.
plant|planta|n|naturaleza|It is green, it grows in the ground, and it needs water.|This plant needs water every day.
paint|pintar|v|arte|To put color on a wall or a picture.|We want to paint the kitchen yellow.
worker|trabajador|n|trabajo|A person who does a job.|Each worker gets an hour for lunch.
press|presionar, oprimir|v|accion|To push something with your hand.|Press this button to start the machine.
whatever|lo que sea, cualquier cosa que|pron|objeto|Anything; it doesn't matter which.|You can eat whatever you want.
necessary|necesario|adj|cualidad|That you must have or do.|Is it necessary to bring my passport?
region|región|n|lugar|A large area of a country.|This region is famous for its wine.
growth|crecimiento|n|cambio|When something gets bigger.|Milk is good for a child's growth.
evening|noche (temprano), tarde|n|tiempo|The hours between the afternoon and the night.|We usually watch TV in the evening.
influence|influencia|n|cambio|The power to change how people think or act.|His older brother is a bad influence on him.
respect|respetar|v|sentimiento|To think someone is important and treat them well.|You should respect your grandparents.
various|varios, diversos|adj|cantidad|Several and different.|The shirt comes in various colors.
catch|atrapar, agarrar|v|movimiento|To stop something in the air with your hands.|I'll throw the ball, and you catch it.
thus|así, por lo tanto|adv|conectores|For this reason; used in serious writing.|The road was closed; thus, we arrived late.
skill|habilidad|n|trabajo|Something you can do well because you practiced it.|Cooking is a useful skill.
attempt|intento|n|accion|When you try to do something.|He passed the driving test on his second attempt.
son|hijo|n|familia|Someone's male child.|Their son is ten and their daughter is six.
simple|sencillo, simple|adj|cualidad|Easy; without many parts.|It's a simple recipe with only three ingredients.
medium|mediano|adj|cualidad|Between small and large.|What size are you? Small, medium or large?
average|promedio|adj|cantidad|Normal for most people or things.|The average person sleeps seven hours a night.
stock|existencias, inventario|n|dinero|All the products a store has ready to sell.|I'm sorry, we don't have your size in stock.
management|dirección, administración|n|trabajo|The people who control a company.|The workers want to talk to management about their pay.
character|personaje|n|arte|A person in a book or a movie.|My favorite character in the movie is the old captain.
bed|cama|n|casa|You sleep in it.|I'm tired. I'm going to bed.
hit|golpear, pegar|v|accion|To touch something quickly and very hard.|Don't hit your brother!
establish|establecer, fundar|v|cambio|To start a company or organization that will last.|They want to establish a new school in this town.
indeed|en efecto, de verdad|adv|grado|Used to say with force that something is true.|Thank you very much indeed.
final|final, último|adj|tiempo|Coming at the end.|This is the final week of classes.
economy|economía|n|dinero|How a country makes and uses its money.|Tourism is good for the economy.
fit|quedar bien (ropa), caber|v|cualidad|To be the right size.|These shoes don't fit. They're too small.
guy|tipo, chico|n|persona|A man, when you talk with friends.|Who's that guy with the long hair?
function|función|n|tecnologia|What something is made to do.|The main function of the heart is to move blood.
yesterday|ayer|adv|tiempo|The day before today.|I didn't work yesterday. It was Sunday.
image|imagen|n|arte|A picture on a screen, or one in your mind.|Click on the image to make it bigger.
size|talla, tamaño|n|cualidad|How big or small something is.|What size are your shoes? Nine?
behavior|comportamiento, conducta|n|persona|How a person acts.|The teacher is happy with my son's good behavior.
addition|adición, suma|n|cantidad|When you put one more thing with others.|The new baby is a wonderful addition to the family.
determine|determinar, averiguar|v|pensar|To find out the facts about something.|The doctors need more tests to determine the problem.
station|estación|n|viaje|The place where you get on a train or bus.|The train leaves from this station at noon.
population|población|n|grupo|How many people live in a place.|The town has a population of five thousand people.
fail|fracasar, reprobar|v|estudio|To not get the result you wanted.|If you don't study, you'll fail the test.
environment|medio ambiente|n|naturaleza|The air, water and land around us.|Plastic bags are bad for the environment.
production|producción|n|trabajo|When things are made to be sold.|The factory stopped production for a week.
contract|contrato|n|ley|A legal paper that two sides sign.|Read the contract before you sign it.
player|jugador|n|ocio|A person in a team or a game.|She's the best player on the team.
comment|comentario|n|comunicacion|A few words that give your opinion.|He made a nice comment about my dress.
enter|entrar|v|movimiento|To go into a place.|Please knock before you enter.
occur|ocurrir, suceder|v|cambio|To happen, in more serious language.|Most accidents occur at home.
alone|solo, sin compañía|adv|persona|Without other people.|I don't like to eat alone. Come with me!
significant|significativo, importante|adj|cualidad|Big or important enough to notice.|There's a significant difference in price between the two cars.
drug|medicamento, droga|n|salud|The doctor gives it to you so you feel better.|This drug helps people with heart problems.
wall|pared, muro|n|casa|One of the sides of a room.|I put a big picture on the wall.
series|serie|n|ocio|Several shows that tell one long story.|I'm watching a new TV series about doctors.
direct|directo|adj|viaje|Going from one place to another without stopping.|Is there a direct flight to Miami?
success|éxito|n|trabajo|When you get the good result you wanted.|The party was a big success. Everybody had fun.
tomorrow|mañana (el día que viene)|adv|tiempo|The day after today.|I have an exam tomorrow, so I'm studying tonight.
director|director|n|trabajo|The person who leads the making of a movie.|The director told the actors to start again.
clearly|claramente|adv|cualidad|In a way that is easy to understand.|Please speak clearly. I'm learning English.
lack|falta, carencia|n|cantidad|When you don't have something, or not enough of it.|The plants died from a lack of water.
review|reseña, repaso|n|comunicacion|An article that says how good a movie or restaurant is.|This hotel has a great review online.
depend|depender|v|pensar|To change with the situation.|I may walk or drive. It will depend on the weather.
race|carrera|n|ocio|The person who runs the fastest wins it.|She came first in the race.
recognize|reconocer|v|pensar|To know who someone is because you saw them before.|I didn't recognize you with short hair!
window|ventana|n|casa|It is made of glass, and it lets light into a room.|It's hot in here. Open the window, please.
purpose|propósito, objetivo|n|pensar|Why you do something or what something is for.|What's the purpose of your visit?
department|departamento, sección|n|trabajo|One part of a big company, school or store.|She works in the sales department.
gain|ganar, obtener|v|cantidad|To get more of something.|I want to gain some experience before I look for another job.
tree|árbol|n|naturaleza|A very tall plant that can live for many years.|There's a big apple tree in the garden.
college|universidad|n|estudio|The place where many students go after high school.|He wants to go to college and study art.
argue|discutir, pelear (con palabras)|v|comunicacion|To speak in a bad way with someone who doesn't agree.|My neighbors argue all the time. I can hear them.
board|pizarra, tablero|n|estudio|The teacher writes on it.|Please look at the board and copy the words.
holiday|día festivo|n|tiempo|A special day when most people don't work.|Schools are closed on Monday because it's a holiday.
mark|marca|n|objeto|A spot or line on something that was clean.|There's a red mark on your shirt. Is it wine?
church|iglesia|n|ciudad|A building where people go to sing and pray on Sundays.|They got married in a small church.
machine|máquina|n|tecnologia|It has parts that move, and it does work for people.|How does this coffee machine work?
achieve|lograr|v|trabajo|To get something good after a lot of work.|You can achieve anything if you work hard.
item|artículo, cosa|n|dinero|One thing on a list or in a store.|The first item on the list is bread.
prove|demostrar, probar|v|ley|To show that something is true.|I can prove that I was at home that night.
cent|centavo|n|dinero|A dollar has 100 of these.|I won't pay one cent for this terrible food!
season|estación (del año), temporada|n|tiempo|Summer is one of the four in a year.|Fall is my favorite season.
floor|piso, suelo|n|casa|What you walk on inside a house.|The baby is playing on the floor.
stuff|cosas|n|objeto|Things, when you don't say exactly what they are.|What's all this stuff on your desk?
wide|ancho|adj|cualidad|With a lot of space from one side to the other.|The river is very wide. We can't swim across it.
anyone|alguien, cualquiera, nadie|pron|persona|Used in questions, when it doesn't matter which person.|Does anyone have a pen?
method|método|n|ciencia|A way of doing something.|This is a good method for learning new words.
analysis|análisis|n|ciencia|A long, close study of something to understand it better.|The analysis of the data took three weeks.
election|elección (política)|n|politica|When people vote to choose their leaders.|Who won the election?
military|militar|adj|politica|About the people who fight for a country in a war.|He spent two years on a military base.
hotel|hotel|n|viaje|You pay to sleep there when you travel.|We stayed at a nice hotel near the beach.
club|club|n|ocio|People with the same interest join it.|I'm in a book club. We meet every month.
below|debajo de, abajo de|prep|lugar|Lower than something.|The temperature is below zero tonight.
movie|película|n|ocio|You watch it at home or on a very big screen.|Let's watch a movie tonight.
doctor|médico, doctor|n|salud|You go to see one when you don't feel well.|You're sick. You should see a doctor.
discussion|conversación, debate|n|comunicacion|When people talk about a subject in a serious way.|We had a long discussion about money.
sorry|lo siento, apenado|adj|sentimiento|You say this when you did something wrong.|I'm sorry I'm late. I missed the bus.
challenge|reto, desafío|n|accion|Something new and difficult that you want to do.|Running ten miles is a real challenge for me.
nation|nación|n|politica|A country and its people.|The president spoke to the nation on TV.
nearly|casi, por poco|adv|grado|Almost.|It's nearly midnight. Go to bed!
statement|declaración|n|comunicacion|Something that a person says or writes in an official way.|The police want a statement from everyone who saw the accident.
link|enlace, vínculo|n|tecnologia|You press it on a screen to go to another page.|Click on this link to see the photos.
despite|a pesar de|prep|conectores|Used before something that did not stop the action.|We went out despite the rain.
introduce|presentar (a alguien)|v|persona|To tell someone another person's name for the first time.|Let me introduce my husband. This is Paul.
advantage|ventaja|n|cualidad|Something that puts you in a better position than others.|One advantage of this phone is its big screen.
ready|listo, preparado|adj|cualidad|Prepared; able to start now.|Are you ready? The taxi is here.
marry|casarse con|v|familia|To become someone's husband or wife.|Will you marry me?
strike|huelga|n|trabajo|When workers stop working to ask for better pay.|There are no trains today because of the strike.
mile|milla|n|cantidad|Road signs in the United States show distance with this.|I live one mile from the station.
seek|buscar (formal)|v|accion|To try to find or get something important.|If the pain continues, seek medical help.
ability|capacidad, habilidad|n|persona|The power or skill to do something.|She has the ability to make people laugh.
unit|unidad|n|estudio|One single part of something larger, like a course or a book.|We're studying unit four this week.
card|tarjeta, carta (de juego)|n|dinero|You can pay with it when you don't have money.|Can I pay by credit card?
hospital|hospital|n|salud|Doctors help people there, day and night.|She broke her leg, and they took her to the hospital.
quickly|rápidamente|adv|movimiento|In very little time.|Come here quickly! You have to see this!
interview|entrevista|n|trabajo|When someone asks you questions before giving you a job.|I have a job interview tomorrow, and I'm nervous.
agreement|acuerdo|n|ley|When two people or groups decide the same thing.|The two companies signed an agreement.
release|lanzar (un producto), soltar|v|accion|To let people buy or see something new.|The band will release a new album in May.
tax|impuesto|n|dinero|Money that you have to pay to the government.|The price doesn't include the tax.
solution|solución|n|pensar|The answer to a problem.|We need to find a solution to this problem.
capital|capital|n|politica|The most important city of a country, with its government.|Paris is the capital of France.
popular|popular|adj|persona|Liked by a lot of people.|Soccer is very popular in Mexico.
specific|específico|adj|cualidad|Clear and with details, not general.|Can you be more specific? What time exactly?
beautiful|hermoso, bello|adj|cualidad|Very nice to look at or listen to.|What a beautiful day! Let's go to the beach.
fear|miedo|n|sentimiento|What you feel when something bad may happen to you.|She has a fear of dogs.
aim|objetivo, meta|n|pensar|What you want to do or get.|My main aim is to speak English well.
television|televisión|n|tecnologia|You watch shows, news and films on it.|We bought a new television for the living room.
serious|serio, grave|adj|cualidad|Very bad; important enough to worry about.|Is it a serious problem, doctor?
target|meta, blanco|n|trabajo|The number or result that you want to reach.|Our sales target for this month is ten cars.
degree|título universitario, grado|n|estudio|You get it when you finish your studies at college.|She has a degree in history.
pull|jalar, tirar de|v|movimiento|To move something toward you.|Don't push the door. Pull it.
red|rojo|adj|arte|The color of blood.|She's wearing a red dress and black shoes.
husband|esposo, marido|n|familia|The man that a person is married to.|Her husband is a cook.
access|acceso|n|tecnologia|The right or power to use or enter something.|Do you have access to the internet at home?
movement|movimiento|n|movimiento|When someone or something goes from one place to another.|I saw a sudden movement behind the tree.
treat|tratar|v|persona|To act in a good or bad way toward someone.|They treat their workers very well.
identify|identificar|v|pensar|To say who someone is or what something is.|Can you identify the man in this photo?
loss|pérdida|n|dinero|When you don't have something that you had before.|The store closed after a big loss of money.
shall|(ofrecer o proponer)|v|gramatica|Used with "I" or "we" to offer or suggest something.|It's late. Shall we go?
modern|moderno|adj|tiempo|Of today, not of the past.|I prefer modern houses with big windows.
pressure|presión|n|sentimiento|What you feel when people want too much from you.|I'm under a lot of pressure at work.
bus|autobús|n|viaje|It carries many people around the city and stops on many streets.|I take the bus to work because I don't drive.
treatment|tratamiento|n|salud|What doctors do to make you better.|The treatment for this disease takes six months.
conference|conferencia, congreso|n|trabajo|A big meeting where many people talk about one subject.|Five hundred teachers came to the conference.
yourself|tú mismo, te|pron|persona|A word for you, when you act alone.|Did you make this cake yourself?
supply|suministro, provisión|n|cantidad|An amount of something that is ready to use.|We have a good supply of food for the winter.
village|pueblo pequeño, aldea|n|ciudad|A few houses in the country, smaller than a town.|Only two hundred people live in this village.
worth|que vale|adj|dinero|Having a certain value in money.|This old car isn't worth much.
natural|natural|adj|naturaleza|Not made by people.|This juice is natural. There's no added sugar.
express|expresar|v|comunicacion|To say or show what you think or feel.|It's hard to express my feelings in English.
indicate|indicar|v|comunicacion|To show or point to something.|Dark clouds indicate that rain is coming.
attend|asistir a|v|estudio|To go to a class, a meeting or an event.|All students must attend class every day.
brother|hermano|n|familia|A boy or man who has the same parents as you.|My brother is two years older than me.
investment|inversión|n|dinero|Money you use now to make more money later.|Buying this apartment was a good investment.
score|puntuación, marcador|n|ocio|The number of points in a game.|The final score was three to one.
organize|organizar|v|trabajo|To plan an event and prepare everything for it.|I want to organize a party for my mom.
trip|viaje|n|viaje|When you go to a place, stay a short time and return.|We're planning a trip to the mountains.
beyond|más allá de|prep|lugar|Farther than something; on the other side of it.|The beach is just beyond those trees.
sleep|dormir|v|salud|To rest at night with your eyes closed.|I sleep eight hours every night.
fish|pez, pescado|n|naturaleza|An animal that lives in water.|He caught a big fish in the river.
promise|prometer|v|comunicacion|To say that you will certainly do something.|I promise I'll call you tonight.
potential|potencial|n|persona|The ability to become very good in the future.|This young player has a lot of potential.
energy|energía|n|cuerpo|The power you need to move, work and play.|I don't have the energy to go out tonight.
trouble|problemas, apuros|n|sentimiento|A difficult situation, often because you did something bad.|You'll be in trouble if you're late again.
relation|relación, vínculo|n|grupo|How two things or countries are to each other.|There's a close relation between sleep and health.
touch|tocar|v|cuerpo|To put your hand on something.|Don't touch the oven! It's hot.
file|archivo|n|tecnologia|You save it on a computer, and it has information in it.|I'll send you the file by email.
middle|medio, centro|n|lugar|The part that is as far from one end as the other.|I was in the middle of dinner when you called.
bar|bar|n|ocio|A place where adults go to drink at night.|We had a beer at a bar after work.
suffer|sufrir|v|salud|To feel pain or be in a very bad situation.|I don't want animals to suffer.
strategy|estrategia|n|pensar|A plan to win or to get what you want.|What's your strategy to win the game?
deep|profundo, hondo|adj|cualidad|Going a long way down.|Be careful. The water is very deep here.
except|excepto, menos|prep|conectores|Not including.|The museum is open every day except Monday.
clean|limpiar|v|casa|To make a place or thing nice again with water or soap.|I clean my room on Saturdays.
tend|tender a, soler|v|tiempo|To usually do something.|I tend to eat a lot when I'm nervous.
advance|avance|n|cambio|When something becomes more modern or gets better.|This drug is a great advance in medicine.
fill|llenar|v|accion|To put things in something until there is no more space.|Can you fill my glass with water?
star|estrella|n|naturaleza|A small light that you see high above you at night.|Look at that bright star in the sky!
network|red|n|tecnologia|Computers that can send information to each other.|I can't connect to the office network from home.
generally|en general, por lo general|adv|tiempo|Usually; in most cases.|I generally go to bed at eleven.
operation|operación|n|salud|When a doctor opens your body to fix a problem.|She needs an operation on her heart.
match|partido|n|ocio|A game between two teams or players, like in tennis.|The tennis match lasted for three hours.
avoid|evitar|v|accion|To stay away from someone or something.|I try to avoid sugar.
seat|asiento|n|viaje|A place where you sit on a train or in a theater.|Excuse me, is this seat free?
throw|lanzar, tirar|v|movimiento|To send something through the air with your hand.|Throw me the ball!
task|tarea|n|trabajo|A piece of work that you have to do.|My first task every morning is to answer emails.
normal|normal|adj|cualidad|As you would expect; like most others.|It's normal to feel nervous before an exam.
goal|gol, meta|n|ocio|What a soccer player wants to score to win the game.|He scored a goal in the last minute!
associate|asociar|v|pensar|To think of one thing when you think of another.|I always associate this song with summer.
blue|azul|adj|arte|The color of the sea.|He has blue eyes, like the sea.
positive|positivo|adj|sentimiento|Thinking about the good things in life.|Try to be positive! You can do it.
option|opción|n|pensar|One of the things that you can choose.|The cheapest option is to go by bus.
box|caja|n|objeto|You put things inside it when you move to another house.|What's in that big box?
huge|enorme|adj|cualidad|Very, very big.|They live in a huge house with twelve bedrooms.
message|mensaje|n|comunicacion|Words that you send to someone or leave for them.|I sent you a message, but you didn't answer.
instance|ejemplo, caso|n|pensar|One example; used after "for".|Many animals, for instance dogs, need company.
style|estilo|n|arte|The way something looks or is done.|I like your style. Where do you buy your clothes?
refer|referirse|v|comunicacion|To talk about someone or something.|Which movie do you refer to?
cold|frío|adj|naturaleza|Like the weather when you need to wear a coat.|It's cold today. Wear a coat.
push|empujar|v|movimiento|To use your hands to move something away from you.|The car stopped, and we had to push it.
quarter|cuarto, cuarta parte|n|cantidad|One of four parts of the same size.|It's a quarter past nine.
assume|suponer, dar por hecho|v|pensar|To think something is true without asking.|I assume you're hungry. You didn't have lunch.
baby|bebé|n|familia|A very young child who cannot walk or talk.|The baby is sleeping. Please be quiet.
successful|exitoso|adj|trabajo|Having the good results you wanted.|She's a very successful writer. Her books are everywhere.
sing|cantar|v|arte|To make music with your voice.|I only sing in the shower.
doubt|duda|n|pensar|What you have when you are not sure.|There's no doubt that she's the best player.
competition|competencia, concurso|n|ocio|An event where people try to win.|She won a dance competition last year.
theory|teoría|n|ciencia|An idea that tries to explain something.|Einstein's theory changed the way we understand time.
propose|proponer|v|comunicacion|To say a plan so that others can decide about it.|I propose that we meet once a week.
reference|recomendación, referencia|n|trabajo|A letter from an old manager that says you work well.|My last boss wrote me a good reference.
argument|discusión, pelea|n|comunicacion|When two people who don't agree say bad things to each other.|We had an argument about money, but now we're fine.
adult|adulto|n|persona|A person who is not a child.|One adult and two children, please.
fly|volar|v|viaje|To move through the air.|Some birds can't fly.
document|documento|n|trabajo|An official paper or a computer file with text.|Please sign this document at the bottom.
pattern|patrón, estampado|n|arte|Lines, shapes or colors that you see again and again.|I love the flower pattern on your dress.
application|solicitud|n|trabajo|What you complete and send when you want a job.|I sent my application for the job yesterday.
hot|caliente, caluroso|adj|naturaleza|Like fire, or like the weather in summer.|Be careful. The soup is very hot.
obviously|obviamente|adv|grado|In a way that everyone can see or understand.|You're obviously tired. You should go home.
unclear|poco claro, confuso|adj|cualidad|Difficult to understand.|The instructions were unclear, so I called the store.
bill|cuenta, recibo|n|dinero|It shows how much you have to pay.|Excuse me, can we have the bill, please?
search|buscar|v|accion|To look in many places for something.|You can search for the address online.
separate|separado|adj|cualidad|Not together.|My brother and I sleep in separate rooms.
central|central|adj|lugar|In the middle of a place.|We want a hotel in central London.
career|carrera (profesional)|n|trabajo|The jobs you have during your life.|She started her career as a nurse.
anyway|de todos modos|adv|conectores|Used to say that a problem did not stop you.|It was raining, but we went out anyway.
speech|discurso|n|comunicacion|When one person talks to a large group.|My father gave a speech at my wedding.
dog|perro|n|naturaleza|This animal lives with people, and they walk it every day.|I walk my dog twice a day.
officer|agente, oficial|n|ley|A member of the police.|A police officer stopped our car.
throughout|durante todo, por todo|prep|tiempo|From the beginning to the end; in every part.|It rained throughout the night.
oil|aceite, petróleo|n|comida|You use a little of it to cook, and it isn't water.|Fry the onions in a little oil.
dress|vestido|n|casa|One piece of clothes for women, open around the legs.|She wore a long white dress at her wedding.
profit|ganancia|n|dinero|The money a business has left after it pays for everything.|The store made a profit of two thousand dollars.
guess|adivinar|v|pensar|To give an answer when you are not sure it's right.|Can you guess how old I am?
fun|diversión, divertido|n|ocio|What you have when you enjoy something a lot.|We had a lot of fun at the party!
protect|proteger|v|accion|To keep someone or something safe.|Sunglasses protect your eyes.
resource|recurso|n|naturaleza|Something useful that a country or a person has.|Water is our most important natural resource.
science|ciencia|n|ciencia|The study of nature and how the world works.|My favorite subject at school was science.
disease|enfermedad|n|salud|It makes people feel very bad, and some die from it.|Doctors are looking for a cure for this disease.
balance|equilibrio|n|cuerpo|What you need so that you don't fall.|I lost my balance and fell off my bike.
damage|daño|n|cambio|What a fire or an accident does to a building or car.|The storm caused a lot of damage to our roof.
basis|base, fundamento|n|pensar|The idea or fact that something is built on.|Trust is the basis of a good friendship.
author|autor|n|arte|A person who has written a book.|Who's the author of this book?
basic|básico|adj|cualidad|Simple; that you need to learn first.|I only know a few basic words in French.
encourage|animar, alentar|v|sentimiento|To tell someone "You can do it!"|My parents always encourage me to study.
hair|pelo, cabello|n|cuerpo|It grows on your head.|She has long brown hair.
male|macho, masculino|adj|persona|Being a man, a boy or an animal like a bull.|Is your cat male or female?
operate|manejar, hacer funcionar|v|tecnologia|To make a machine work.|Do you know how to operate this machine?
reflect|reflejar|v|arte|To send back light or an image, like glass does.|White walls reflect the light.
exercise|ejercicio|n|salud|What you do to keep your body strong.|I do some exercise every morning, usually a short run.
useful|útil|adj|cualidad|That helps you to do something.|This app is very useful when you travel.
restaurant|restaurante|n|comida|A place where you sit, order food and pay for it.|Let's have dinner at that new Italian restaurant.
income|ingresos|n|dinero|All the money you earn.|Her income is about three thousand dollars a month.
property|propiedad|n|dinero|A thing, a house or land that belongs to someone.|This land is private property. You can't walk here.
previous|anterior, previo|adj|tiempo|That came just before this one.|My previous job was closer to home.
dark|oscuro|adj|naturaleza|With little or no light.|It gets dark at six in winter.
imagine|imaginar|v|pensar|To see something in your mind.|Can you imagine life without phones?
okay|está bien, de acuerdo|adj|cualidad|Not bad and not great; all right.|Are you okay? You look tired.
earn|ganar (dinero)|v|dinero|To get money for the work you do.|Teachers should earn more money.
daughter|hija|n|familia|Someone's female child.|Their daughter is six and their son is ten.
post|publicar (en internet)|v|tecnologia|To put a picture or message online for others to see.|I never post photos of my kids online.
newspaper|periódico|n|comunicacion|Big pages with the news of the day.|My grandfather reads the newspaper every morning.
define|definir|v|comunicacion|To say exactly what a word means.|It's hard to define the word "love".
conclusion|conclusión|n|pensar|What you decide after you study all the facts.|I've come to the conclusion that we need a bigger car.
clock|reloj (de pared)|n|casa|It is on the wall, and it shows the hour.|The clock on the kitchen wall says ten.
everybody|todos, todo el mundo|pron|persona|All the people, with no one missing.|Everybody loves ice cream.
weekend|fin de semana|n|tiempo|Saturday and Sunday.|What are you doing this weekend?
perform|actuar, tocar (en público)|v|arte|To act, dance or play music for an audience.|The band will perform tonight at nine.
professional|profesional|adj|trabajo|Doing a sport or activity for money, as a job.|He wants to be a professional soccer player.
mine|mío, mía|pron|persona|Not yours, because I own it.|That's not your coat. It's mine.
debate|debate|n|politica|When people on two sides give their opinions in public.|Did you watch the debate between the two candidates?
memory|memoria, recuerdo|n|pensar|What you use to remember things.|I have a bad memory for names.
green|verde|adj|arte|The color of trees and most plants.|The light is green. You can go.
song|canción|n|arte|Music with words.|This is my favorite song. Let's dance!
object|objeto|n|objeto|A thing that you can see and touch.|There's a strange object in the sky.
maintain|mantener|v|accion|To keep something in good condition.|It's expensive to maintain an old house.
credit|crédito|n|dinero|When you buy now and pay later.|We bought the sofa on credit.
ring|anillo|n|casa|A small, round thing you wear on your hand.|He gave her a gold ring and asked her to marry him.
discover|descubrir|v|ciencia|To find something that nobody knew before.|Scientists discover new kinds of fish every year.
dead|muerto|adj|salud|Not living.|The plant is dead because nobody gave it water.
afternoon|tarde (después de mediodía)|n|tiempo|The part of the day between the morning and the evening.|I have a meeting at three in the afternoon.
prefer|preferir|v|sentimiento|To like one thing more than another.|I prefer tea to coffee.
extend|ampliar, extender|v|cambio|To make something longer or bigger.|Can I extend my stay for two more nights?
possibility|posibilidad|n|pensar|Something that may happen or may be true.|There's a possibility of snow tonight.
direction|dirección, rumbo|n|lugar|The way that someone or something is going.|We're going in the wrong direction. Turn around.
facility|instalación|n|ciudad|A building for one purpose, like sports or health.|The town has a new sports facility with two pools.
variety|variedad|n|cantidad|Many different kinds of something.|The market sells a variety of cheeses.
daily|diario, de cada día|adj|tiempo|Done or happening every day.|Coffee is part of my daily routine.
clothes|ropa|n|casa|You wear them.|I need to buy some warm clothes for winter.
screen|pantalla|n|tecnologia|The front part of a phone or television, where you see pictures.|I dropped my phone and broke the screen.
track|vía, pista|n|viaje|Trains travel on it.|Our train leaves from track number four.
dance|bailar|v|ocio|To move your body to music.|I can't dance salsa, but I want to learn.
completely|completamente|adv|grado|In every way; one hundred percent.|I completely forgot about our meeting!
female|hembra, femenino|adj|persona|Being a woman, a girl or an animal that can have babies.|Is your dog male or female?
responsibility|responsabilidad|n|trabajo|Something that is your job to do or take care of.|Feeding the dog is your responsibility.
original|original|adj|arte|The first one, not a copy.|Is this the original painting or a copy?
sister|hermana|n|familia|A girl or woman who has the same parents as you.|My sister is getting married in June.
rock|roca, piedra|n|naturaleza|A very hard, heavy thing that you find on the ground.|He sat on a big rock by the river.
dream|sueño|n|pensar|What you see in your mind when you sleep.|I had a strange dream last night.
nor|ni|conj|conectores|Used to add one more negative thing.|Neither my wife nor I can cook.
university|universidad|n|estudio|Students go there to get a degree.|She studies law at the university.
easily|fácilmente|adv|cualidad|Without any difficulty.|You can easily walk there in five minutes.
agency|agencia|n|trabajo|A business that plans trips or finds jobs for people.|We booked our trip through a travel agency.
dollar|dólar|n|dinero|It is worth one hundred cents.|This pen cost one dollar.
garden|jardín|n|casa|An area next to a house with trees and other plants.|My mom grows tomatoes in her garden.
fix|arreglar, reparar|v|accion|To make a broken thing work again.|Can you fix my bike? The wheel is broken.
ahead|adelante, por delante|adv|lugar|In front of you; farther along the road.|Go straight ahead and turn left at the bank.
cross|cruzar|v|movimiento|To go from one side of the street to the other.|Look both ways before you cross the street.
yeah|sí (informal)|adv|comunicacion|What friends say when they agree.|Yeah, sure! See you at eight.
candidate|candidato|n|politica|A person who wants to win an election or get a job.|Which candidate are you going to vote for?
weight|peso|n|cuerpo|How heavy someone or something is.|I want to lose some weight before summer.
legal|legal|adj|ley|Allowed by the law.|Is it legal to park here?
proposal|propuesta|n|trabajo|A plan that you show to others so they can decide.|The boss liked my proposal for the new office.
version|versión|n|tecnologia|One form of something that is a little different from others.|This is the latest version of the app.
conversation|conversación|n|comunicacion|When two or more people talk to each other.|I had a nice conversation with my neighbor.
somebody|alguien|pron|persona|A person, but we don't know which one.|Somebody ate my sandwich! Was it you?
pound|libra|n|cantidad|In the United States, people use this to say their weight.|I'd like a pound of apples, please.
magazine|revista|n|comunicacion|It has pictures and articles, and you can buy it every month.|She's reading a fashion magazine.
shape|forma|n|arte|A ring is round, for example, and a box is not.|The cake was in the shape of a heart.
sea|mar|n|naturaleza|A very large area of water, with waves.|I want to live near the sea.
immediately|inmediatamente|adv|tiempo|Now, without waiting.|Call me immediately if there's a problem.
welcome|dar la bienvenida|v|persona|To meet someone who arrives and show that you are happy.|We want to welcome our new neighbors.
smile|sonreír|v|sentimiento|To show with your face that you are happy.|Look at the camera and smile!
communication|comunicación|n|comunicacion|When people share information with each other.|Good communication is important in a team.
agent|agente|n|trabajo|A person who does business for others, like selling their house.|The real estate agent showed us three apartments.
traditional|tradicional|adj|arte|Done in the same way for many years.|She wore a traditional Mexican dress.
replace|reemplazar, cambiar|v|cambio|To take out an old thing and put in a new one.|I need to replace the battery in my phone.
judge|juez|n|ley|The person in court who decides what happens.|The judge sent him to prison for two years.
herself|ella misma, se|pron|persona|A word for a woman, when she does something alone.|She lives by herself in a small apartment.
suddenly|de repente|adv|tiempo|Very quickly, when nobody expected it.|Suddenly, the lights went out.
generation|generación|n|familia|All the people who are about the same age.|My parents' generation didn't have the internet.
estimate|calcular, estimar|v|cantidad|To say about how much something will cost or measure.|They estimate that the work will take a month.
favorite|favorito|adj|sentimiento|That you like more than all the others.|What's your favorite color?
difficulty|dificultad|n|pensar|A problem that makes something hard to do.|I had some difficulty finding your house.
purchase|compra|n|dinero|Something that you buy.|Keep the receipt for your purchase.
shoot|disparar|v|accion|To fire at someone or something.|Don't shoot! We're friends!
announce|anunciar|v|comunicacion|To tell news to a lot of people.|They're going to announce the winner tonight.
unless|a menos que|conj|conectores|If not.|I won't go unless you come with me.
independent|independiente|adj|persona|Not needing the help of others.|My daughter is very independent. She does everything alone.
recommend|recomendar|v|comunicacion|To tell someone that a thing is good.|Can you recommend a good restaurant near here?
survey|encuesta|n|ciencia|Questions that you ask many people to know their opinion.|We did a survey about people's favorite food.
majority|mayoría|n|cantidad|More than half of a group.|The majority of my friends have kids.
stick|palo, vara|n|naturaleza|A long, hard piece that falls from a tree.|The dog ran after the stick.
request|solicitud, petición|n|comunicacion|When you ask for something in a nice way.|I have a special request: no onions, please.
rich|rico|adj|dinero|Having a lot of money.|If I were rich, I'd travel all year.
wind|viento|n|naturaleza|Air that moves outside.|The wind blew my hat off.
none|ninguno|pron|cantidad|Not one of them.|None of my friends can drive.
exchange|intercambio, cambio|n|dinero|When you give one thing and get another for it.|I gave him my bike in exchange for his guitar.
budget|presupuesto|n|dinero|A plan of how much money you can use.|We have a small budget for our vacation.
famous|famoso|adj|persona|Known by many people.|She's a famous singer in my country.
blood|sangre|n|cuerpo|It is red, and it moves through your body.|There's blood on your finger. Did you cut yourself?
appropriate|apropiado, adecuado|adj|cualidad|Right for a certain situation.|Jeans aren't appropriate for a wedding.
block|cuadra, manzana|n|ciudad|The part of a street between two corners.|The bank is one block from here.
warm|cálido, tibio|adj|naturaleza|A little hot, in a nice way.|It's warm today. You don't need a coat.
count|contar (números)|v|cantidad|To say numbers in order: one, two, three.|My son can count to twenty in English.
scene|escena|n|arte|A short part of a movie.|I cried in the last scene of the movie.
writer|escritor|n|arte|A person whose job is to make books.|He's a writer. His new book is about his childhood.
content|contenido|n|objeto|What is inside something.|The alcohol content of this beer is low.
prevent|prevenir, evitar|v|accion|To stop something before it happens.|Brushing your teeth can help prevent problems.
safe|seguro, a salvo|adj|ley|Where nothing bad can happen to you.|This is a safe neighborhood. You can walk at night.
invite|invitar|v|persona|To ask someone to come to your party or house.|I want to invite you to my birthday party.
mix|mezclar|v|comida|To put different things together so they become one.|Mix the eggs with the sugar.
element|elemento|n|ciencia|One important part of something.|Trust is an important element of any relationship.
effective|eficaz, efectivo|adj|cualidad|That works well and gives the result you want.|This is an effective way to learn new words.
correct|correcto|adj|estudio|With no mistakes.|That's the correct answer. Well done!
medical|médico (de la medicina)|adj|salud|About doctors, hospitals and health.|She has a medical problem, so she can't travel.
admit|admitir, reconocer|v|comunicacion|To say that something bad about you is true.|I have to admit that I was wrong.
beat|vencer, ganarle a|v|ocio|To win against someone.|My sister can beat me at chess.
telephone|teléfono (fijo)|n|tecnologia|A machine in a house or office for calling people.|The telephone in the office is ringing.
copy|copia|n|trabajo|Something that is made to look the same as another.|I need a copy of your passport.
committee|comité|n|grupo|A small group chosen by others to study or decide something.|The committee meets on the first Monday of every month.
aware|consciente, enterado|adj|pensar|Knowing about something.|I wasn't aware of the problem until today.
advice|consejo, consejos|n|comunicacion|What you give a friend who asks "What should I do?"|Can you give me some advice about my job?
handle|manejar (una situación), encargarse|v|trabajo|To control a situation and do what is needed.|Don't worry. I can handle this problem.
glass|vaso, vidrio|n|comida|You drink water from it, and you can see through it.|Can I have a glass of water, please?
trial|juicio|n|ley|When a judge listens to both sides in a court.|The trial lasted two weeks, and he went to prison.
stress|estrés|n|salud|How you feel when you have too much work and worry.|Yoga helps me with my stress.
radio|radio|n|tecnologia|You can listen to music or news on it in your car.|I listen to the radio when I drive.
administration|administración|n|trabajo|The work of managing a business, a school or a hospital.|She works in hospital administration.
complex|complejo|adj|cualidad|With many parts, so it is difficult to understand.|The human brain is very complex.
text|texto|n|comunicacion|Written words.|Read the text and answer the questions.
context|contexto|n|comunicacion|The words around a word that help you understand it.|You can guess the meaning from the context.
ride|montar (bici, caballo), ir en|v|viaje|To sit on a horse and travel on it.|I learned to ride a horse when I was six.
directly|directamente|adv|movimiento|Without stopping or going to other places first.|I went directly home after work.
heavy|pesado|adj|cualidad|Difficult to lift or carry.|This box is very heavy. Can you help me?
remove|quitar, eliminar|v|accion|To take something away from a place.|Please remove your shoes before you come in.
conduct|realizar (un estudio)|v|ciencia|To plan and do something, like a survey or a test.|They want to conduct a survey about sleep.
equipment|equipo, material|n|tecnologia|The machines and things you need for a job or sport.|We need special equipment to climb that mountain.
otherwise|si no, de lo contrario|adv|conectores|If you don't do it.|Hurry up! Otherwise, we'll miss the train.
title|título|n|arte|The name of a book, a song or a film.|I can't remember the title of that song.
extra|extra, adicional|adj|cantidad|More than normal; added.|Can I have an extra blanket, please? I'm cold.
executive|ejecutivo|n|trabajo|A person with an important job in a company.|Her mother is an executive at a big bank.
chair|silla|n|casa|One person sits on it, and it has a back.|We need one more chair for the table.
expensive|caro|adj|dinero|That costs a lot of money.|That restaurant is too expensive for me.
sample|muestra|n|ciencia|A small amount that shows what the rest is like.|They gave me a free sample of the cheese.
sex|sexo|n|cuerpo|Being male or female.|Do you know the sex of the baby? Is it a boy?
deliver|entregar, repartir|v|trabajo|To take letters, food or products to a person or a place.|Can you deliver the pizza to my office?
video|video|n|tecnologia|It has moving pictures, and you can make one with your phone.|I watched a funny video about cats.
connection|conexión|n|tecnologia|What joins two things, like your phone and the network.|The internet connection here is very slow.
primary|primario, principal|adj|cualidad|First in importance; main.|My primary goal is to pass the exam.
weather|clima, tiempo (del día)|n|naturaleza|Hot or cold, dry or with a lot of wind, for example.|What's the weather like today? Is it raining?
collect|coleccionar, reunir|v|accion|To get many things of the same type and keep them.|My son likes to collect old coins.
inform|informar|v|comunicacion|To tell someone about something in an official way.|Please inform your teacher if you can't come.
principle|principio (moral)|n|ley|A rule about what is right and wrong.|I never lie. It's a matter of principle.
straight|derecho, recto|adv|lugar|In a line, without turning.|Go straight for two blocks, and then turn left.
appeal|atractivo, encanto|n|sentimiento|What makes people like someone or something.|The appeal of this town is its quiet beaches.
highly|muy, altamente|adv|grado|Very; used before words like "successful".|She's a highly respected doctor.
trust|confiar en|v|sentimiento|To believe that someone is good and will not lie.|You can trust me. I won't tell anyone.
wonderful|maravilloso|adj|sentimiento|Very, very good; that makes you feel happy.|We had a wonderful vacation in Costa Rica.
flat|plano|adj|cualidad|With no high or low parts, like a floor.|The land around here is flat. There are no mountains.
absolutely|totalmente, absolutamente|adv|grado|One hundred percent; completely.|You're absolutely right! I was wrong.
flow|fluir, correr (el agua)|v|naturaleza|To move like a river does.|These rivers flow into the sea.
fair|justo|adj|ley|Treating all people in the same way.|That's not fair! She got more than me.
additional|adicional|adj|cantidad|Added to what you have already.|There's an additional charge for breakfast.
responsible|responsable|adj|persona|Having the job of taking care of someone or something.|Who's responsible for this mess?
farm|granja, finca|n|naturaleza|Land in the country with animals and plants for food.|My uncle has a farm with thirty cows.
collection|colección|n|arte|Many things of one type that a person keeps.|He has a collection of old records.
hang|colgar|v|accion|To put a picture on a wall, for example.|Hang your coat behind the door.
negative|negativo|adj|sentimiento|Thinking only about the bad side.|Don't be so negative! We can still win.
band|banda, grupo musical|n|arte|People who play music together.|My brother plays the guitar in a rock band.
relative|pariente, familiar|n|familia|Someone in your family, like a parent's brother.|Is he a relative of yours? You look alike.
tour|recorrido, visita guiada|n|viaje|A trip to see a place, often with a guide.|We took a tour of the old city.
alternative|alternativa|n|pensar|Another thing that you can choose.|Is there an alternative to meat on the menu?
software|software, programas|n|tecnologia|Programs that make a computer do things.|I need new software to edit my videos.
pair|par|n|cantidad|Two things that go together and are used at the same time.|I need a new pair of shoes.
ship|barco|n|viaje|It carries people or products across the sea.|The ship leaves the port at noon.
attitude|actitud|n|persona|The way you think, feel and act about something.|He has a very positive attitude at work.
cheap|barato|adj|dinero|That costs only a little money.|This phone is cheap, but it works well.
double|doble|adj|cantidad|Two times as much; for two people.|We'd like a double room for two nights.
leg|pierna|n|cuerpo|You have two, and you walk with them.|He broke his leg playing soccer.
observe|observar|v|ciencia|To watch something for some time to learn about it.|Scientists observe the birds from a small house.
sentence|oración, frase|n|estudio|Words that begin with a big letter and end with a period.|Write a sentence with the word "because".
print|imprimir|v|tecnologia|To put words or pictures from a computer on paper.|Can you print these tickets for me?
progress|progreso, avance|n|estudio|When you get closer to what you want to achieve.|You're making great progress in English!
truth|verdad|n|ley|What is real, not a lie.|Tell me the truth. Did you eat my cake?
nobody|nadie|pron|persona|No person.|Nobody was at home, so I left a note.
examine|examinar|v|salud|To look at every part of something to find a problem.|The doctor wants to examine your ear.
lay|poner, colocar (acostado)|v|accion|To put something down in a flat position.|Lay the baby on the bed.
speed|velocidad|n|movimiento|How fast something moves.|What's the speed limit on this road?
politics|política|n|politica|What presidents, parties and governments do.|I don't like to talk about politics at dinner.
reply|responder, contestar|v|comunicacion|To answer someone.|I wrote to him, but he didn't reply.
display|mostrar, exhibir|v|arte|To put something where people can see it.|The museum will display her paintings next month.
transfer|transferir|v|dinero|To move money from one account to another.|I need to transfer some money to my sister.
perfect|perfecto|adj|cualidad|So good that it could not be better.|The weather is perfect for the beach today.
slightly|un poco, ligeramente|adv|grado|A little.|She's slightly taller than her brother.
overall|en general, en conjunto|adv|conectores|When you think about everything together.|The hotel was a bit noisy, but overall, we liked it.
intend|tener la intención de|v|pensar|To plan to do something.|I intend to finish this book tonight.
user|usuario|n|tecnologia|A person who has an account on a computer program.|Each user needs a password.
respond|responder|v|comunicacion|To say or do something after a question or a problem.|He didn't respond to my email.
dinner|cena|n|comida|What you eat in the evening.|We usually have dinner at eight.
slow|lento|adj|movimiento|Taking a long time; not fast.|This bus is so slow! I could walk faster.
regular|regular, habitual|adj|tiempo|Happening again and again, with the same time between.|She goes to the dentist for regular checkups.
physical|físico|adj|cuerpo|About the body, not the mind.|Dancing is good physical exercise.
apart|separados, aparte|adv|lugar|Not together; with space between.|My parents live apart now.
suit|traje|n|casa|Clothes for the office or for an important meeting.|He wore a gray suit and a tie to the interview.
federal|federal|adj|politica|About the government of the whole country, not one state.|The FBI is a federal agency.
reveal|revelar|v|comunicacion|To tell or show something that nobody knew.|She didn't reveal her age.
percentage|porcentaje|n|cantidad|A part of a total, out of a hundred.|What percentage of your money do you save?
peace|paz|n|politica|When there is no war or fight.|After ten years of war, there was finally peace.
status|estado, situación|n|trabajo|How something is going at this moment.|You can check the status of your order online.
crime|delito, crimen|n|ley|Something very bad that is against the law.|There isn't much crime in this town.
decline|disminuir|v|cambio|To become less or lower.|Sales usually decline in January.
decade|década|n|tiempo|Ten years.|I've worked here for a decade.
launch|lanzar (un producto)|v|trabajo|To start selling a new product with a big event.|They will launch the new phone in September.
warn|advertir, avisar|v|comunicacion|To tell someone that something bad could happen.|I have to warn you: the dog bites.
consumer|consumidor|n|dinero|Any person who buys and uses products.|The law protects the consumer from bad products.
favor|favor|n|persona|Something nice that you do to help a friend.|Can you do me a favor and close the window?
dry|seco|adj|naturaleza|With no water in it or on it.|Is the shirt dry, or does it need more sun?
partner|pareja, socio|n|persona|The person you live with and love, or work with.|She lives with her partner and their two cats.
institution|institución|n|politica|A large organization, like a university or a bank.|This hospital is the oldest institution in the city.
spot|lugar, punto|n|lugar|A certain small place.|This is the perfect spot for our picnic.
horse|caballo|n|naturaleza|A large animal that people can ride.|She fell off her horse, but she's fine.
eventually|finalmente, con el tiempo|adv|tiempo|In the end, after a long time or many problems.|It was hard, but eventually I found a job.
heat|calor|n|naturaleza|What a fire gives.|I can't sleep in this heat.
excite|emocionar, entusiasmar|v|sentimiento|To make someone feel very happy about what will happen.|This news will excite the fans.
reader|lector|n|estudio|A person who enjoys books.|My daughter is a fast reader. She loves books.
importance|importancia|n|pensar|How much something matters.|I understand the importance of a good night's sleep.
distance|distancia|n|lugar|How far it is between two places.|What's the distance between your house and the school?
guide|guía|n|viaje|A person who shows a city or a place to others.|Our guide showed us the best parts of the city.
grant|beca, subvención|n|estudio|Money that a government gives you to study.|She got a grant to study in Canada.
taxi|taxi|n|viaje|A car with a driver that you pay to take you places.|It's raining. Let's take a taxi.
feed|alimentar, dar de comer|v|comida|To give food to a person or an animal.|I need to feed the cat before we leave.
pain|dolor|n|salud|What you feel when you break your leg, for example.|I have a pain in my back.
sector|sector|n|dinero|One part of the economy of a country.|Many people here work in the tourism sector.
mistake|error, equivocación|n|estudio|Something that you did wrong.|I made a mistake in the first question.
ensure|asegurar, garantizar|v|accion|To make sure that something happens.|Call the hotel to ensure that they have your booking.
satisfy|satisfacer|v|sentimiento|To give someone what they want or need.|It's impossible to satisfy everybody.
chief|jefe|n|trabajo|The leader of a group, like the police.|The chief of police spoke to the newspapers.
cool|fresco|adj|naturaleza|A little cold, in a nice way.|It's hot today, but the evenings are cool.
expert|experto|n|trabajo|A person who knows a lot about one thing.|Ask Ana. She's an expert on computers.
wave|ola|n|naturaleza|The sea makes them, and some people ride them.|A big wave knocked me down at the beach.
south|sur|n|lugar|On a map, it is usually at the lowest part.|They live in the south of Spain, near Africa.
labor|mano de obra, trabajo físico|n|trabajo|Hard work that people do with their hands.|The materials are cheap, but the labor is expensive.
surface|superficie|n|lugar|The top or outside part of something.|The surface of the table is made of glass.
library|biblioteca|n|estudio|You can read there and take books home for free.|I study at the library because it's quiet.
excellent|excelente|adj|cualidad|Very, very good.|The food was excellent! I want to come back.
edge|borde, orilla|n|lugar|The part of something where it ends.|Don't put your glass near the edge of the table.
camp|campamento|n|ocio|Kids sleep there in summer and do activities outside.|My kids go to a summer camp by the lake.
audience|público, audiencia|n|arte|The people who watch a show.|The audience clapped for five minutes.
lift|levantar|v|movimiento|To move something heavy up with your arms.|I can't lift this suitcase. What's in it?
procedure|procedimiento|n|trabajo|The steps that you must follow to do something.|What's the procedure for getting a visa?
email|correo electrónico|n|tecnologia|A letter that you send with a computer or phone.|I got an email from my teacher.
global|global, mundial|adj|lugar|About the whole world.|Climate change is a global problem.
struggle|luchar, tener dificultades|v|accion|To try very hard because something is difficult.|Many students struggle with math.
advertise|anunciar, hacer publicidad|v|dinero|To tell people about a product so they buy it.|They advertise their products on TV.
select|seleccionar|v|pensar|To choose something from a group, often on a screen.|Select your size and click "Buy now".
surround|rodear|v|lugar|To be on every side of something.|High walls surround the old city.
extent|alcance, grado|n|cantidad|How large, important or serious something is.|We don't know the full extent of the damage yet.
river|río|n|naturaleza|A long line of water that goes to the sea.|We swam in the river near the village.
annual|anual|adj|tiempo|Happening once a year.|The company has an annual dinner in December.
fully|totalmente, por completo|adv|grado|Completely.|The hotel is fully booked this weekend.
contrast|contraste|n|cualidad|A big difference that you can see easily.|There's a big contrast between the two brothers.
roll|rodar|v|movimiento|To move along the ground, turning over and over.|The ball will roll down the hill.
reality|realidad|n|pensar|What is true, not what you imagine or want.|He looks rich, but in reality he has no money.
photograph|fotografía|n|arte|A picture of real people or places, not a drawing.|This is an old photograph of my grandparents.
artist|artista|n|arte|A person who paints or draws.|The artist sold his painting for a million dollars.
conflict|conflicto|n|politica|A serious fight or problem between people or countries.|The conflict between the two countries lasted for years.
entire|entero, completo|adj|cantidad|With no part missing; whole.|I read the entire book in one day.
presence|presencia|n|persona|When someone is in a place.|Your presence at the meeting is very important.
crowd|multitud|n|grupo|A lot of people together in one place.|There was a huge crowd at the concert.
corner|esquina|n|ciudad|Where two streets meet.|The pharmacy is on the corner of Main Street.
gas|gasolina, gas|n|viaje|You put it in your car so it can move.|We need to stop for gas. The tank is almost empty.
shift|turno (de trabajo)|n|trabajo|The hours that a police officer or a doctor works.|I work the night shift at the hospital.
net|red (de pescar), malla|n|objeto|You can catch fish with it.|The ball went into the net. Goal!
category|categoría|n|grupo|A group of things of the same type.|This movie won in the category of best film.
secretary|secretario, secretaria|n|trabajo|A person in an office who answers calls and writes letters.|The secretary will make an appointment for you.
defense|defensa|n|politica|What you do to protect yourself from an attack.|Our team has a very strong defense.
quick|rápido, breve|adj|tiempo|That takes only a short time.|I have a quick question. It'll take a second.
cook|cocinar|v|comida|To make food hot so that you can eat it.|My dad can cook very well.
spread|extenderse, untar|v|cambio|To move to more and more places or people.|News can spread very fast on social media.
nuclear|nuclear|adj|ciencia|Using the energy inside the smallest parts of things.|They closed the nuclear power station last year.
scale|escala|n|cantidad|A set of numbers used to measure something.|On a scale of one to ten, how bad is the pain?
driver|conductor, chofer|n|viaje|A person who controls a bus or a taxi.|Ask the driver if this bus goes to the airport.`;
