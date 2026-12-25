// Fase 9C: 300 palabras de la vida diaria que la NGSL no trae y 300 expresiones de uso diario (verbos con partícula y frases hechas).
// Las eligió y las escribió Claude para hi, sin medir su frecuencia: la app no dice que sean «las más usadas».
// Salen una al día, aparte de las nuevas de siempre. Se carga con palabras-motor.js. Se construye con plan/fuentes/usadas/construir-usadas.mjs.

/** Fase 9C: se parecen tanto que una podría valer por otra. Se suman a las de palabras-ngsl.js y solo se usan con las fichas nuevas. */
export const PARECIDAS_2 = `
couch,chair,seat,furniture,bed
trash,waste
scared,afraid,nervous,anxious,shy,worry
angry,mad,upset,grumpy,annoying
sick,ill,weak,tired,pale
wealthy,rich,fortunate,lucky
huge,enormous,massive,vast,giant,large,big,great,grand,extensive,considerable,substantial,extreme,intense
tiny,small,little,slight,minor,thin,narrow,brief
awful,terrible,horrible,bad,ugly,severe,evil
brilliant,smart,wise,intellectual,creative,capable
strange,odd,weird,unusual,rare,unique,extraordinary,remarkable,curious
glad,happy,proud,grateful,excited,excite,satisfy,fortunate,lucky
sad,lonely,upset,ashamed,guilty,bored,jealous
silent,quiet,calm,shy,gentle
awesome,fantastic,wonderful,great,excellent,impressive,brilliant,extraordinary,remarkable,lovely,cute,perfect,beautiful,fascinate,ideal,good,nice,pleasant
delicious,tasty,sweet,fresh,good
attractive,beautiful,lovely,cute,pretty,charm,beauty
crucial,vital,essential,critical,fundamental,prime,important,necessary,main,key,major,significant,primary,central,valuable
wonderful,lovely,pleasant,nice
funny,silly,fun,crazy,stupid
rude,selfish,mad,aggressive,violent,stubborn,strict
honest,polite,gentle,friendly,reliable,helpful,kind,confident,mature,fair,responsible
lazy,clumsy,messy,silly,stupid
yell,scream,shout,cry,call
hug,kiss,embrace
jump,leap
jog,run,walk,wander,march,rush,hurry,crawl
stare,gaze,glance,look,watch,see,observe,notice
purchase,buy,acquire
hire,employ,recruit,appoint,elect
fix,repair,restore,recover,improve,adjust,modify,edit,revise,enhance
destroy,ruin,damage,burst,break,collapse,burn,wound,hurt,injure,harm,kill
construct,build,manufacture,produce,create,compose,invent,establish,found,generate
convince,persuade,urge,insist,recommend,advise,suggest,counsel,encourage,promote,motivate,inspire
refuse,reject,deny,dismiss,oppose,resist,disagree,decline,ban,exclude
help,assist,aid,support,serve,rescue,save,protect,defend,guard
confirm,assure,guarantee,swear,promise,insist,declare,announce,state,claim,allege,emphasize,acknowledge,admit
complain,criticize,blame,accuse,threaten,argue
explain,illustrate,demonstrate,describe,summarize,specify,interpret,outline,point out,define
imply,suggest,indicate,hint
remind,recall,remember,forget
decide,determine,conclude,resolve,settle,choose
evaluate,assess,analyze,investigate,examine,study,explore,review,judge,test,monitor
suspect,assume,reckon,believe,think,guess,predict,anticipate,forecast,expect,suppose,imagine,perceive
solve,resolve,figure out,overcome,tackle,cope
expand,extend,increase,grow,boost,strengthen,enhance,rise,raise,stretch,exceed
decrease,reduce,decline,fade,drop,fall,cut down,go down,withdraw
gather,collect,get together,unite,combine,connect,integrate,join,meet,incorporate,attach,bind,tie,mix
divide,split,separate,distribute,share,isolate
abandon,leave,escape,retire,resign,withdraw
transform,convert,alter,modify,adapt,change,switch,vary,evolve,adjust,transition,reverse
tour,trip,journey,flight,travel,adventure,route,vacation,passage,ride
bag,backpack,purse,suitcase,luggage,wallet,package,box,pocket
path,trail,road,street,route,sidewalk,way,track
sea,ocean,lake,river,stream,coast,shore,beach,harbor,port,wave,pool
mountain,hill,peak,slope,valley
forest,tree,branch,log,wood
boat,ship,vessel,sail
plane,airplane,aircraft,flight,airline
bike,bicycle,motorcycle
car,vehicle,truck,van,taxi,bus
army,troop,soldier,military,force,veteran
battle,war,fight,conflict,dispute,attack,violence
crime,murder,offense,violence,abuse,threat
prison,jail,cell
lawyer,judge,jury
law,legislation,regulation,rule,reform,policy,amendment,guideline,restriction,clause
citizen,resident,neighbor,immigrant,civilian,native,population
king,president,governor,minister,mayor,politician,boss,leader,chairman,owner,master
salary,wage,income,revenue,pension,payment,compensation,tip,commission,profit
fee,cost,price,expense,expenditure,tax,rent,bill,charge,payment,debt,loan,mortgage,penalty
money,cash,coin,currency,dollar,cent
prize,award,reward,victory,championship,title
wealth,fortune,property,asset,estate,possession,luxury
job,employment,work,profession,career,task,duty,position
worker,employee,colleague,coworker,staff,personnel,assistant,partner,crew,peer
company,corporation,enterprise,business,firm,establishment,organization,partnership,manufacturer,maker,supplier,producer,competitor,publisher,factory
buyer,customer,consumer,dealer,investor
analyst,consultant,adviser,expert,specialist,scholar,researcher,scientist
teacher,professor,coach
student,pupil,classmate,graduate
exam,quiz,test,examination,evaluation,assessment,exercise
lesson,class,lecture,course,session,module,education
story,tale,novel,fiction,narrative,episode,plot,chapter,book,literature,poem,poetry
play,drama,comedy,opera,theater,movie,show
portrait,illustration,picture,photo,image,selfie,art,screenshot,landscape
song,tune,music,album,composition,band
singer,musician,actor,artist,poet,writer,author
reporter,journalist,editor,writer,publisher
document,letter,essay,report,note,article,journal,publication,text,paragraph,passage,summary,draft,outline,mail
belief,faith,opinion,notion,concept,idea,theory,hypothesis,assumption,premise,view,perspective,perception,principle,philosophy
aim,goal,objective,purpose,target,intention,mission,priority
proof,evidence,fact,trace,indication,symptom,sign,signal,hint
result,outcome,consequence,effect,implication
reason,cause,motivation,origin,source,excuse,explanation,root
error,mistake,fault,failure,weakness
mystery,secret,puzzle,trick
joke,humor,comedy,fun,laughter
fear,panic,anxiety,shock,scare
joy,happiness,delight,pleasure,satisfaction,excitement,pride,comfort,relief,fun
depression,regret
anger,hate,tension
passion,desire,love,emotion,mood
trust,confidence,faith,hope
stress,pressure,strain,tension,burden,anxiety
illness,disease,infection,cancer,virus,disorder,injury,wound,flu,fever,allergy,cold,health,cough
pain,headache,stomachache,injury,harm
medicine,drug,pill,treatment,therapy,surgery,recovery
doctor,nurse,dentist,specialist
strength,power,energy,force
bottom,floor,ground,base,basis,foundation
gap,hole,space,crack
border,boundary,edge,limit,barrier,margin,fence
zone,area,region,district,territory,land,province,county,neighborhood,place,location,site,spot
house,home,apartment,household,shelter,castle,tower
hall,entrance,entry,gate,door
yard,garden,field,park,grass
kitchen,bathroom,bedroom,room,garage
closet,drawer,shelf,furniture,desk,table,counter
cup,glass,bowl,plate,dish,pot,pan,bottle
stove,oven,microwave,kettle,toaster
soap,shampoo
broom,mop,vacuum,sponge
wash,clean,wipe,sweep
fork,spoon,knife
meal,breakfast,lunch,dinner,lunchtime,snack,dessert,food,dish
soda,juice,drink,beer,wine,alcohol
sauce,ketchup,mustard,mayonnaise,cream,butter
beef,pork,ham,bacon,sausage,steak,meat,chicken,turkey,burger,shrimp
lemon,lime,orange,grape,fruit
cookie,candy,cake,dessert,chocolate,pancake,sugar,honey,jam
fries,potato,chip,snack
pasta,noodle
bread,sandwich,burger,pancake
sweater,sweatshirt,jacket,coat,shirt,t-shirt,clothing,clothes
pants,jeans,shorts,skirt,underwear,pajamas
shoe,sneaker,boot,sock
hat,cap,helmet
necklace,bracelet,earring,chain,ring
rope,string,wire,cable,chain,tape
hammer,nail,tool
cloud,storm,rain,snow,thunder,lightning,flood,weather
sun,moon,star,planet,sky,earth,universe,space
light,lamp,candle,bulb,flashlight
rock,stone,sand,soil,ground
rainy,cloudy,windy,humid,wet
dirty,messy,ugly
broad,wide,comprehensive,extensive
certain,sure,confident
real,actual,genuine,true
exact,precise,accurate,correct,right,proper,suitable,appropriate,adequate,reasonable
useful,helpful,practical,effective,efficient,functional
tough,difficult,hard,strict,severe,rough,complex
easy,simple,plain,basic
possible,likely,potential
obvious,apparent,clear,visible,distinct
constant,permanent,continuous,frequent,regular,steady,stable,consistent
sudden,immediate,rapid,quick,fast,brief
usual,typical,ordinary,common,normal,conventional,everyday,traditional,regular,familiar,standard
former,previous,prior,past,ancient,historic,historical,old
recent,contemporary,modern,current,new,fresh
initial,original,first,early
subsequent,next
domestic,internal,national,local,native,civil
foreign,external,overseas,international,remote,distant
entire,whole,total,absolute,complete,full
multiple,numerous,several,various,many
additional,extra,spare
strong,powerful,solid,firm,tough,intense
healthy,fit,well,active
free,independent
alone,lonely,single
dangerous,violent,aggressive,wild
keen,curious,interest
dead,alive
loud,noisy
smooth,soft,flat,tender,gentle
tight,narrow,close,strict
formal,official,proper
cheap,reasonable
abroad,overseas,elsewhere,somewhere,away
nearby,near,close,next to,beside,alongside
extremely,very,highly,deeply,greatly,truly,totally,absolutely,completely,entirely,perfectly,strongly,heavily,seriously,badly,definitely,significantly,dramatically,quite,really
fairly,quite,rather,somewhat,relatively,reasonably,pretty,slightly
hardly,barely,rarely,nearly,almost
mainly,mostly,largely,primarily,especially,particularly,basically,generally,typically,normally,usually
frequently,often,regularly,constantly,always,usually,normally,typically,forever
occasionally,sometimes,rarely
currently,now,nowadays,recently,newly,tonight,today
previously,originally,initially,before,once,first,firstly
subsequently,secondly,then,meanwhile
ultimately,finally,eventually,altogether,at last
immediately,quickly,suddenly,rapidly,soon,briefly
gradually,slowly,increasingly
approximately,roughly,about,around,nearly,almost
exactly,precisely,specifically,literally,equally
possibly,maybe,perhaps,probably,potentially,presumably,apparently,hopefully,surely,definitely,certainly
unfortunately,surprisingly,hopefully
therefore,consequently,hence,thus,so
moreover,furthermore,besides,also,too,plus
nevertheless,however,regardless,although,whereas,yet,still,but,though,instead
carefully,closely,gently,properly,firmly,faithfully,effectively,successfully
quietly,gently,slowly
similarly,equally,respectively
differently,otherwise
beneath,under,below,behind
beside,near,by,alongside
onto,on,over,upon
till,until,before
via,through,by
unlike,without,except,versus,against
neither,none,nobody,nothing
anybody,somebody,someone,everybody,anyone
plenty,much,many,enough,several
hi,hello,goodbye,bye,wow,oops,thanks,yes,yeah,please
aunt,uncle,cousin,niece,nephew,relative
grandma,grandmother,mom,mother
grandpa,grandfather,dad,father
baby,infant,toddler,child,kid,twins,teenager,puppy,kitten
guest,visitor,tourist,host,stranger,passenger,resident
lady,gentleman,sir,woman,man
fan,supporter,lover,advocate,sponsor
enemy,opponent,rival,competitor
hero,champion,winner,athlete
fool,criminal,terrorist,victim,witness
race,competition,contest,tournament,championship,match,game,league,battle
mistake,accident,disaster,incident,crash,emergency,crisis
event,occasion,celebration,ceremony,festival,party,concert
habit,custom,tradition,routine,tendency
piece,slice,portion,segment,fragment,section,component,share,layer,strip,part,bit
amount,quantity,volume,capacity,sum,total,maximum,proportion,ratio
length,height,depth,dimension,size,distance,measurement,weight
bunch,pile,cluster,collection,selection,mixture,combination,group,dozen
mind,brain,soul,spirit,intelligence,imagination
face,chin,cheek,forehead,nose
skin,muscle,bone,nerve
throat,neck
stomach,chest
finger,thumb,toe
wrist,ankle,elbow,knee,shoulder
chat,talk,speak,whisper,communicate,greet,discuss
expression,phrase,quote,word,verb,noun,term
speech,presentation,lecture,announcement,talk
introduction,preparation
website,web,blog,online,app,profile
code,password,username,formula
upload,download,attach,install,update,scroll,click,tap,scan
switch,button
keyboard,screen,monitor,printer,laptop,mouse,device
machine,motor,engine,mechanism,equipment,device,gear
fuel,gasoline,gas,oil,coal,electricity
steel,iron,metal,concrete,plastic
gold,silver
capture,catch,arrest,trap
chase,hunt,follow,pursue
throw,kick,hit
grab,take,hold,pull,drag,pick,snap
transport,carry,deliver,bring,ship
hide,cover,bury,wrap,seal
lock,shut,close
fold,bend,twist,turn,spin
slide,slip,fall
shake,swing,stir
float,sail,swim,surf
climb,mount,rise,go up,lift
abuse,neglect,damage
stop,cancel,suspend,prevent,pause
delay,put off
continue,proceed,sustain,maintain,carry on,go on,keep on,retain,preserve
begin,start,arise,emerge,trigger,prompt,launch
disappear,fade
occur,happen,take place
belong,belong to,possess,own
owe,borrow,lend,pay back
earn,make money,gain,win
invest,spend,save,save money
allow,permit,enable,approve,entitle,let
force,impose,insist,regulate,restrict,ban,limit
deserve,earn,qualify
rely,trust,depend,count on
want,desire,wish,hope
admire,respect,praise,appreciate,love,honor
regret,apologize
bother,disturb,upset
frighten,scare,shock,alarm,threaten
amaze,impress,surprise,fascinate,delight,entertain
bore,tire,exhaust
embarrass,disappoint,depress
relax,rest,sleep
behave,act,pretend
breathe,blow,sigh
sneeze,cough
chew,swallow,bite,eat,consume,taste
fry,boil,bake,cook
peel,slice,cut
tear,cry
swear,promise
register,sign up,apply
submit,hand in,present
get up,wake up,stand up,stay up
sit down,put down
come in,get in,enter
come back,go back,get back,return
bring back,give back,take back,pay back
go out,get out,move out,go away,get off,check out,eat out
come over,show up,get together,come in,come back
hang out,go out,have fun,have a good time,get together
look for,find out,look up,figure out,look at,check out
look after,take care of,deal with
turn on,plug in,set up,log in,turn up
turn off,shut down,log out,turn down,take off
put on,try on,get dressed
pick up,clean up,put away,take out
throw away,get rid of,give away,take out,leave out
go on,carry on,keep on,move on,hold on
hurry up,come on,go ahead
write down,fill out,sign up
wait for,hold on,look forward to
grow up,settle down
work on,work out,warm up
calm down,slow down,settle down,take it easy
give up,cut down
check in,get in,move in,sign up,show up
fall asleep,sleep in,go to bed,take a nap
run into,deal with,get together
end up,turn out,turn into
think about,talk about,look at,go over
drop off,pick up,put down
break up,break down,fall down
make up,come up with,bring up,point out
get over,go through,put up with,move on,cheer up
get along,fall in love,get together
make sure,find out,go over,check in
take over,take up,carry out
come from,belong to
catch up,go over,look up
get on,get in,get off
watch out,look at,hold on
call back,hang up
of course,no problem,you're welcome,go ahead,for sure,sounds good,me too,I guess
right now,right away,as soon as,for now,at the same time
at least,at last,at first
in the end,at last,at the end of,sooner or later
see you later,good luck,take it easy
how about,what about
excuse me,I'm afraid
not really,no way,not yet,at all,I guess,sort of,kind of,it depends
on time,in time,in advance
in time,right away
all day,every day,most of the time,as usual
last night,the day before yesterday
next time,from now on,the day after tomorrow,sooner or later
first of all,at first,step by step
a little bit,a bit,a few,a couple of,kind of,sort of
a lot of,most of the time,the rest of,a few,a couple of
so far,for now,no longer,not yet
as well,me too,as well as
even though,even if,no matter what,as long as,in case
so that,in order to
because of,due to,according to
instead of,rather than
more or less,pretty much,kind of,sort of,in general,most of the time
in front of,next to,over there
once in a while,for a while,most of the time
day off,on vacation
by mistake,on purpose
on my own,by myself
each other,one another,in common
have fun,have a good time,take it easy
have a look,take a look
take a break,take a nap,take your time,have a seat,take it easy
take a shower,get dressed,get ready
take a walk,go for a walk,on foot
make a mistake,make sense
make a decision,change your mind
make the bed,do the dishes,do the laundry
on sale,for sale,for free
out of date,out of order,up to date
on the way,in the way
get lost,in trouble
get better,catch a cold
get married,in love with
spend time,waste time
pay attention,keep in mind
able to,about to,supposed to,had better,would rather,get used to
afraid of,interested in,proud of,good at
be careful,watch out
I mean,you know,by the way,to be honest,in fact,in my opinion
I see,I guess,of course
never mind,it depends,it's up to you,no problem
what a shame,what's up
in fact,for example,and so on,such as,in particular
in particular,in general
on the other hand,rather than
for good,from now on,no longer
all of a sudden,right away
in charge of,take part in
let me know,keep in touch
no matter what,sooner or later
do your best,make a difference
that's it,I see
as if,such as`;

/** palabra | español | clase | tema | definición | ejemplo */
export const DIARIO = `
thanks|gracias|adv|comunicacion|What you say when someone does something nice for you.|Thanks for the gift! I love it.
hungry|con hambre, hambriento|adj|cuerpo|When you need to eat something.|What's for dinner? I'm really hungry.
tired|cansado|adj|cuerpo|When you need to rest or sleep.|I'm too tired to go out tonight.
thirsty|con sed, sediento|adj|cuerpo|When you need to drink some water.|I'm thirsty. Can I have some water?
bathroom|baño|n|casa|The room where you go to clean your body and your teeth.|Excuse me, where's the bathroom?
homework|tarea|n|estudio|Work from school that you do at home.|I can't go out. I have a lot of homework.
birthday|cumpleaños|n|tiempo|The day when you become one year older.|Happy birthday! How old are you today?
goodbye|adiós|adv|comunicacion|What you say when you leave.|She said goodbye and got on the train.
bye|adiós (informal)|adv|comunicacion|A short word friends say when they leave.|Bye, Tom! See you tomorrow.
airport|aeropuerto|n|viaje|The place where people go to fly to another city.|We have to be at the airport two hours before the flight.
supermarket|supermercado|n|ciudad|A big store where you buy food and things for the house.|I bought milk and eggs at the supermarket.
grocery|de comestibles (grocery store)|adj|ciudad|About a store that sells food.|There's a small grocery store on the corner.
soup|sopa|n|comida|Hot, liquid food that you often eat when you have a cold.|My mom makes chicken soup when I'm sick.
salad|ensalada|n|comida|Cold food made of green plants, with a little oil on top.|I'll have a green salad with my fish.
sandwich|sándwich|n|comida|Two pieces of bread with some other food between them.|I had a cheese sandwich for lunch.
apple|manzana|n|comida|A round, red or green food that grows on a tree.|She eats an apple every morning.
banana|plátano, banana|n|comida|A long, yellow food; you open it before you eat it.|The monkey is eating a banana.
pizza|pizza|n|comida|Flat, round food with cheese on top, cut in eight pieces.|Let's order a pizza and watch a movie.
juice|jugo|n|comida|A drink that you make by pressing fruit very hard.|I have a glass of orange juice every morning.
soda|refresco|n|comida|A cold drink with a lot of sugar and gas.|Would you like water or soda with your burger?
butter|mantequilla|n|comida|It comes from milk, and people cook with it like oil.|I like bread with butter and jam.
snack|refrigerio, bocadillo|n|comida|A little food you have when it is not yet dinner time.|I always bring a snack to school.
pants|pantalones, pantalón|n|objeto|They cover both of your legs.|These pants are too long for me.
jeans|jeans, pantalones de mezclilla|n|objeto|Strong, blue clothes for your legs.|He wears jeans and a T-shirt every day.
sock|calcetín|n|objeto|You wear it on your foot to keep it warm.|I found one sock, but where's the other?
wallet|cartera, billetera|n|dinero|You keep your money and cards in it.|Someone stole my wallet on the subway.
backpack|mochila|n|objeto|You carry your books in it on your back.|His backpack is full of books.
password|contraseña|n|tecnologia|A private word or number that opens your email or phone.|I forgot my password, so I can't read my email.
laptop|computadora portátil, laptop|n|tecnologia|A small computer that you can carry with you.|She takes her laptop to every class.
notebook|cuaderno, libreta|n|estudio|A book with white pages where you write.|Write the new words in your notebook.
pencil|lápiz|n|estudio|You draw with it, and its marks are easy to remove.|Please use a pencil, not a pen, for the test.
bicycle|bicicleta|n|viaje|You sit on it and move it with your legs.|He goes to work by bicycle, even in winter.
subway|metro (tren subterráneo)|n|ciudad|A train that runs under a city.|It's faster to take the subway than a taxi.
grandma|abuelita|n|familia|What children call the mother of their mother or father.|Grandma, can you tell me a story?
grandpa|abuelito|n|familia|What children call the father of their mother or father.|Grandpa always falls asleep in his chair after lunch.
niece|sobrina|n|familia|The daughter of your brother or sister.|My niece is five, and she calls me Uncle Leo.
nephew|sobrino|n|familia|The son of your brother or sister.|My sister had a baby boy, so I have a nephew!
grandfather|abuelo|n|familia|The father of your mother or father.|My grandfather was born in 1935.
scared|asustado, con miedo|adj|sentimiento|Feeling that something bad could happen to you.|My son is scared of the dark.
excited|emocionado, entusiasmado|adj|sentimiento|Very happy because something good is going to happen.|I'm so excited about our trip to New York!
bored|aburrido (que siente aburrimiento)|adj|sentimiento|Not interested because you have nothing fun to do.|The kids are bored because it's raining.
sleepy|con sueño, adormilado|adj|cuerpo|When you want to close your eyes and go to bed.|I always feel sleepy after a big lunch.
sunny|soleado|adj|naturaleza|With a lot of natural light during the day.|It's a sunny day, so let's go to the beach.
rainy|lluvioso|adj|naturaleza|When water falls outside all day.|I like to stay in bed on a rainy day.
cloudy|nublado|adj|naturaleza|When you cannot see any blue above you, only white.|It's cloudy today, but it isn't cold.
windy|con mucho viento|adj|naturaleza|When the air outside moves fast.|It's so windy that my hat flew away.
vacation|vacaciones|n|viaje|Days when you do not work or study, and often travel.|We're going to the beach on our vacation.
toilet|inodoro, escusado|n|casa|You sit on it in the smallest room of the house.|The toilet is broken, so don't use it.
soap|jabón|n|casa|You use it with water to clean your hands.|Wash your hands with soap and water.
towel|toalla|n|casa|You use it to dry your body.|There's a clean towel next to the shower.
shampoo|champú|n|cuerpo|You use it with water to clean your hair.|This shampoo smells like coconut.
toothbrush|cepillo de dientes|n|cuerpo|You use it every morning and night to clean your teeth.|I forgot to pack my toothbrush.
toothpaste|pasta de dientes|n|cuerpo|White stuff that you use every morning to clean your teeth.|There's no more toothpaste in the bathroom.
fork|tenedor|n|comida|You pick up pieces of food with it, but not soup.|The fork goes on the left of the plate.
spoon|cuchara|n|comida|You use it to eat soup or to mix your drink.|I need a spoon for my soup.
napkin|servilleta|n|comida|A piece of paper to clean your mouth or hands during dinner.|There's sauce on your face. Here's a napkin.
fridge|refrigerador, refri|n|casa|A machine in the house that keeps your food cold.|Put the milk back in the fridge.
stove|estufa|n|casa|A machine with fire or heat on top, used for cooking.|The soup is on the stove.
oven|horno|n|casa|You put food inside this machine to cook it with dry heat.|The cake has to stay in the oven for an hour.
microwave|microondas|n|casa|A small machine that heats food in a minute or two.|You can heat your coffee in the microwave.
pan|sartén|n|comida|You cook eggs or fish in it, with a little oil.|Heat some oil in the pan, and then add the eggs.
couch|sofá|n|casa|A long seat for two or three people.|He fell asleep on the couch in front of the TV.
lamp|lámpara|n|casa|It gives light in a room.|Turn on the lamp if you want to read.
pillow|almohada|n|casa|You put your head on it when you sleep.|I can't sleep without my pillow.
blanket|cobija, manta|n|casa|It covers you in bed and keeps you warm.|It's cold tonight. Do you want another blanket?
stairs|escaleras|n|casa|You walk up or down them to get to another floor.|The elevator is broken, so we have to take the stairs.
garage|cochera, garaje|n|casa|The part of a house where you keep the car.|Please put the car in the garage.
closet|clóset, armario|n|casa|A small space in a room where you hang your clothes.|Your black dress is in the closet.
bedtime|hora de dormir|n|tiempo|The hour when a child has to go to sleep.|Read me a story, Mom! It's almost bedtime.
dentist|dentista|n|salud|A doctor who fixes your teeth when they cause you pain.|I hate going to the dentist.
pharmacy|farmacia|n|salud|A store where you buy what the doctor ordered for you.|Is there a pharmacy near here? I need some aspirin.
fever|fiebre, calentura|n|salud|When your body is too hot because of a disease.|The baby has a fever, so we called the doctor.
headache|dolor de cabeza|n|salud|A pain above your eyes or in your head.|Turn off the music, please. I have a headache.
flu|gripe, influenza|n|salud|A disease like a bad cold that many people get every winter.|She's in bed with the flu.
pill|pastilla|n|salud|A small, round thing from the doctor that you take with water.|Take one pill every eight hours.
allergy|alergia|n|salud|When a food or an animal makes your body feel bad.|I can't have a cat because of my allergy.
stomachache|dolor de estómago|n|salud|A pain you get when you eat too much.|He ate six tacos, and now he has a stomachache.
thumb|pulgar|n|cuerpo|The short, wide part of your hand that stands apart.|The baby is sucking his thumb.
toe|dedo del pie|n|cuerpo|You have five of these on each foot.|Ouch! I hit my toe on the table.
elbow|codo|n|cuerpo|The middle part of your arm.|Take your elbow off the table while we eat.
chin|barbilla, mentón|n|cuerpo|The lowest part of your face.|He has a small cut on his chin.
beard|barba|n|cuerpo|The hair that some men have on their face.|My dad has a long, gray beard.
ankle|tobillo|n|cuerpo|The part of your body between your foot and your leg.|She hurt her ankle when she was running.
wrist|muñeca (de la mano)|n|cuerpo|The part of your body between your hand and your arm.|He wears a gold watch on his left wrist.
forehead|frente|n|cuerpo|The part of your face above your eyes.|She kissed her son on the forehead.
purple|morado|adj|arte|The color you get when you mix red and blue.|Grapes can be green or purple.
t-shirt|playera, camiseta|n|objeto|You wear it on your body in summer; it has short arms.|He's wearing jeans and a white T-shirt.
shorts|pantalones cortos, shorts|n|objeto|Summer clothes that cover only the top part of your legs.|It's too cold to wear shorts today.
sweater|suéter|n|objeto|Warm clothes for the top part of your body.|Put on a sweater if you're cold.
sweatshirt|sudadera|n|objeto|You wear it on top to exercise on a cold day.|He's wearing a gray sweatshirt with his school's name on it.
sneaker|tenis (calzado)|n|objeto|You wear it on your foot to run or do sports.|There's a hole in my left sneaker.
glove|guante|n|objeto|It covers your hand when it is cold.|I lost a glove, and now my hand is freezing.
scarf|bufanda|n|objeto|You wear it around your neck when it is cold.|My aunt made me a long, red scarf for Christmas.
pajamas|pijama|n|objeto|The clothes you sleep in.|The children are in their pajamas, ready for bed.
underwear|ropa interior|n|objeto|The clothes you wear under your other clothes.|I packed three shirts and some clean underwear.
umbrella|paraguas|n|objeto|You carry it over your head so that you stay dry.|Take an umbrella. It's going to rain.
purse|bolsa (de mujer)|n|objeto|Women carry their phone, money and keys in it.|She keeps a small mirror in her purse.
necklace|collar|n|objeto|Something beautiful that women wear below their face, often in gold.|He gave her a pearl necklace.
earring|arete|n|objeto|Something small and beautiful that you hang from your ear.|I lost an earring at the party last night.
bracelet|pulsera|n|objeto|A beautiful ring that women wear around their arm, not their hand.|She has a silver bracelet on her wrist.
sunglasses|lentes de sol|n|objeto|You wear them so that strong light does not hurt your eyes.|I can't drive without my sunglasses on a day like this.
suitcase|maleta|n|viaje|A big box with clothes that you take on a trip.|My suitcase is too heavy to carry.
luggage|equipaje|n|viaje|Everything you carry with you when you travel.|We left our luggage at the hotel and went for a walk.
passport|pasaporte|n|viaje|A small book you need to enter another country.|Don't forget your passport! We're flying to Canada.
airplane|avión|n|viaje|It carries people through the air.|It was my first time on an airplane, and I was nervous.
motorcycle|motocicleta, moto|n|viaje|It is faster than a car in traffic, but you sit outside.|He rides his motorcycle to work.
sidewalk|banqueta, acera|n|ciudad|The part of the street where people walk.|Don't walk in the street. Use the sidewalk.
mall|centro comercial|n|ciudad|A big building with many stores inside.|We went to the mall to buy some shoes.
bakery|panadería|n|ciudad|A store that makes and sells bread early every morning.|I love the smell of fresh bread from the bakery.
waiter|mesero|n|trabajo|A man who brings food to your table.|We asked the waiter for the check.
waitress|mesera|n|trabajo|A woman who brings food to your table.|The waitress brought us two coffees.
receipt|recibo, ticket de compra|n|dinero|The paper you get after you pay in a store.|Keep the receipt in case you want to return the shoes.
refund|reembolso|n|dinero|When a store gives your money back.|The phone didn't work, so I asked for a refund.
cashier|cajero|n|trabajo|The person who takes your money when you pay in a store.|The cashier gave me the wrong change.
downtown|centro de la ciudad|n|ciudad|The central part of a city, with many offices and stores.|The traffic is terrible in downtown Chicago.
elevator|elevador, ascensor|n|ciudad|It carries people up and down inside a tall building.|Take the elevator to the tenth floor.
escalator|escalera eléctrica|n|ciudad|You stand on it, and it moves you up in a store.|Hold my hand when we get on the escalator.
tomato|jitomate, tomate|n|comida|A round, red food that people cut and put on a burger.|Put some lettuce and tomato on my sandwich, please.
onion|cebolla|n|comida|White, round food that makes you cry when you cut it.|I don't like raw onion in my salad.
carrot|zanahoria|n|comida|A long, orange food that grows under the ground; horses love it.|The horse ate a carrot from my hand.
lettuce|lechuga|n|comida|The green, flat leaves that people put in a salad.|Wash the lettuce before you make the salad.
garlic|ajo|n|comida|A small, white food so strong that you need only a little.|This pasta has too much garlic. Don't kiss me!
corn|maíz, elote|n|comida|Tortillas are made from this plant, which is as high as you.|I love grilled corn with chili and lime.
bean|frijol|n|comida|Small, black or red food often eaten with rice in Mexico.|There was only one bean left on his plate.
avocado|aguacate|n|comida|It is green inside and out, and people make guacamole with it.|I put some avocado on my sandwich.
cucumber|pepino|n|comida|A long, green food, full of water, that goes in salads.|I'd like a salad with tomato and cucumber.
mushroom|champiñón, hongo|n|comida|It grows in dark places, and some kinds can kill you.|Don't eat that mushroom! It could be poisonous.
gasoline|gasolina|n|viaje|What most cars need to run.|The price of gasoline went up again this week.
haircut|corte de pelo|n|cuerpo|When someone makes your hair shorter.|You look great! Did you get a haircut?
parking|estacionamiento|n|ciudad|The act of leaving your car in a place for some time.|Parking is free after six o'clock.
makeup|maquillaje|n|cuerpo|Color that many women put on their face.|She never wears makeup to work.
perfume|perfume|n|cuerpo|People put it on their body so that others like being near.|What perfume are you wearing? It smells wonderful.
comb|peine|n|cuerpo|You use it to make your hair look nice.|Can I use your comb? My hair is a mess.
sunscreen|protector solar|n|cuerpo|You put it on your body before a day at the beach.|Put on some sunscreen, or you'll burn.
flashlight|linterna|n|tecnologia|A small light that you carry in your hand at night.|The lights went out, so I looked for a flashlight.
helmet|casco|n|objeto|A hard thing that protects your head.|Wear a helmet when you ride your bike.
twins|gemelos|n|familia|Two children born to the same mother on the same day.|The twins look so similar that I can't tell who is who.
toddler|niño pequeño (de 1 a 3 años)|n|familia|A very young child who is learning to walk.|The toddler fell down, but he didn't cry.
rainbow|arcoíris|n|naturaleza|A line of many colors that you see when it stops raining.|Look at that rainbow over the mountains!
puzzle|rompecabezas|n|ocio|A game where you join many small pieces to form a picture.|We finished a puzzle with a thousand pieces.
humid|húmedo|adj|naturaleza|When the air is hot and full of water.|It's so hot and humid here in August.
grape|uva|n|comida|A small, round, green or red food that wine is made from.|She ate one grape and gave me the rest.
lemon|limón (amarillo)|n|comida|A small, yellow food that people often press over their fish.|I like tea with a little lemon.
lime|limón (verde)|n|comida|A small, green food that people put on tacos in Mexico.|Would you like some lime on your tacos?
strawberry|fresa|n|comida|A small, red food that grows near the ground.|I'd like a strawberry ice cream, please.
pineapple|piña|n|comida|A big food from hot countries, yellow inside and hard outside.|Some people love pineapple on pizza.
watermelon|sandía|n|comida|A very big summer food, green outside and red inside.|A cold slice of watermelon is perfect in summer.
peach|durazno|n|comida|A round, soft summer food with one hard thing in its center.|This peach is so sweet and juicy!
mango|mango|n|comida|A soft food from hot countries that grows on high trees.|I love mango with chili and lime.
beef|carne de res|n|comida|The red meat that we get from a large farm animal.|Do you want beef or chicken in your tacos?
pork|carne de cerdo|n|comida|The meat people get from the farm animal that eats almost anything.|She doesn't eat pork because of her religion.
ham|jamón|n|comida|Cold, light red meat that is sold in flat, round pieces.|I'll have a ham and cheese sandwich.
bacon|tocino|n|comida|Long, flat pieces of meat that some people cook every morning.|He had bacon and eggs for breakfast.
sausage|salchicha|n|comida|A long, round piece of meat; a hot dog has one inside.|He put a sausage in the bread and added mustard.
steak|bistec, filete|n|comida|A large piece of red meat that you cook over a fire.|How would you like your steak, sir?
shrimp|camarón|n|comida|A very small sea animal that turns pink when you cook it.|I'd like rice with shrimp, please.
turkey|pavo|n|comida|A big farm animal that American families eat in November.|We always have turkey for Thanksgiving dinner.
yogurt|yogur|n|comida|Cold, white food from milk that many people eat for their health.|I have yogurt with fruit every morning.
cereal|cereal|n|comida|Dry food that children eat with cold milk in the morning.|The kids want cereal and milk for breakfast.
pasta|pasta|n|comida|You cook it in water and eat it with red sauce.|My favorite pasta is spaghetti with tomato and basil.
noodle|fideo, tallarín|n|comida|A long piece of food that you cook in hot water.|He had a noodle on his chin, and everyone laughed.
sauce|salsa|n|comida|Something you put on food so that it is less dry.|This sauce is too spicy for me.
ketchup|cátsup|n|comida|A red sauce that kids put on everything they eat.|Can I have some ketchup for my fries?
mustard|mostaza|n|comida|A strong sauce that people put on a hot dog.|I'd like mustard but no onion, please.
mayonnaise|mayonesa|n|comida|A rich, white sauce made with oil and other things.|I'd like my sandwich without mayonnaise, please.
pepper|pimienta|n|comida|Black stuff that is on the table next to the salt.|This soup needs a little pepper.
honey|miel|n|comida|People put it in hot drinks, and very small animals produce it.|I put honey in my tea when I have a cold.
jam|mermelada|n|comida|Fruit that was cooked so long that it is easy to spread.|She likes bread with butter and strawberry jam.
cookie|galleta|n|comida|A small, flat, round food that children love with milk.|Would you like a chocolate cookie?
candy|dulces, caramelos|n|comida|Small, sweet things that kids always want to buy in stores.|Too much candy is bad for your teeth.
dessert|postre|n|comida|The sweet food that you eat at the end of dinner.|We had ice cream for dessert.
pancake|panqueque, hot cake|n|comida|A flat, round, warm food that Americans eat in the morning.|He put butter on his last pancake.
popcorn|palomitas|n|comida|The white food that people eat while they watch a movie.|Let's buy some popcorn before the movie starts.
fries|papas fritas (a la francesa)|n|comida|Long pieces of potato, cooked in oil, that many kids love.|I'll have a burger and fries, please.
burger|hamburguesa|n|comida|Round, hot fast food with bread on top and below.|He ordered a burger with extra cheese.
taco|taco|n|comida|Food from Mexico that you eat with your hands, on a tortilla.|I ate only one taco because I wasn't hungry.
lunchtime|hora de comer, mediodía|n|tiempo|The hour in the middle of the day when people eat.|The café is always full at lunchtime.
recipe|receta (de cocina)|n|comida|A list of steps that tells you how to cook something.|This is my grandmother's recipe for chicken soup.
fry|freír|v|comida|To cook something in hot oil.|First, fry the onion in a little oil.
boil|hervir|v|comida|To make water so hot that it moves and becomes gas.|Boil the water before you add the pasta.
bake|hornear|v|comida|To cook something, like bread, with dry heat inside a machine.|Let's bake some cookies this afternoon.
peel|pelar|v|comida|To take the outside part off a banana, for example.|Can you peel an orange for me?
spicy|picante|adj|comida|Like food so strong that you need water after eating it.|I can't eat this salsa. It's too spicy!
salty|salado|adj|comida|Like the water in the sea.|These fries are too salty. I need some water.
sour|agrio, ácido|adj|comida|Like a lemon, or like food that is too old.|This milk is sour. Don't drink it.
delicious|delicioso|adj|comida|Very, very good to eat.|This cake is delicious! Can I have some more?
tasty|sabroso, rico|adj|comida|Good to eat.|The street food here is cheap and tasty.
frozen|congelado|adj|comida|So cold that it is completely hard.|We bought frozen fish at the supermarket.
wow|¡guau!, ¡órale!|adv|comunicacion|You say this when something surprises you in a good way.|Wow! What a beautiful house!
oops|¡uy!|adv|comunicacion|You say this when you make a small mistake.|Oops! I dropped your phone. Sorry!
awesome|increíble, genial|adj|cualidad|A word young people use for something very, very good.|The concert was awesome! I want to go again.
boring|aburrido (que aburre)|adj|cualidad|Not interesting or fun at all.|The movie was so boring that I fell asleep.
annoying|molesto, irritante|adj|cualidad|Like a sound or a person you want to get away from.|That noise is so annoying! Make it stop.
embarrassed|avergonzado, apenado|adj|sentimiento|When your face goes red because people saw your mistake.|I was so embarrassed when I forgot her name.
jealous|celoso, envidioso|adj|sentimiento|Not happy because another person has what you want.|He gets jealous when his girlfriend talks to other boys.
lonely|solo, solitario (que se siente solo)|adj|sentimiento|Not happy because you have no friends or family with you.|She felt lonely when she moved to a new city.
grumpy|gruñón, de mal humor|adj|persona|Not happy, and quick to say bad things to everyone.|My brother is always grumpy in the morning.
cute|lindo, tierno|adj|cualidad|Nice to look at, like a baby or a small dog.|Look at that puppy! It's so cute!
messy|desordenado|adj|casa|With everything out of its place.|Your room is so messy that I can't see the floor.
noisy|ruidoso|adj|cualidad|With too much sound.|This street is very noisy at night.
rude|grosero, maleducado|adj|persona|Not showing respect to other people.|It's rude to talk with your mouth full.
polite|educado, cortés|adj|persona|Showing respect when you speak to other people.|He's very polite. He always says "please" and "thank you."
shy|tímido|adj|persona|Nervous when you have to talk to people you do not know.|She's too shy to speak in front of the class.
selfish|egoísta|adj|persona|Thinking only about yourself and never about others.|Don't be selfish. Share your candy with your sister.
stubborn|terco|adj|persona|Never changing your mind, even when you are wrong.|My grandfather is so stubborn! He never listens to anyone.
clumsy|torpe|adj|persona|Often dropping or breaking things without wanting to.|I'm so clumsy! I broke another glass.
yell|gritar|v|comunicacion|To speak in a very, very big voice.|Don't yell at me! I'm right here.
hug|abrazar|v|sentimiento|To put your arms around someone.|My kids always hug me when I get home.
sneeze|estornudar|v|salud|To send air out suddenly through your nose when you feel bad.|Cats make me sneeze.
yawn|bostezar|v|cuerpo|To open your mouth wide because you need to sleep.|When I see someone yawn, I do it too.
snore|roncar|v|cuerpo|To make a lot of sound while you sleep.|I can't sleep because my husband snores. Does yours snore too?
blink|parpadear|v|cuerpo|To close and open your eyes very quickly.|Try not to blink when I take the photo.
chew|masticar|v|comida|To break food with your teeth before it goes down.|Chew your food slowly.
swallow|tragar|v|comida|To make food or drink go down from your mouth.|My throat hurts when I swallow.
scratch|rascar, rascarse|v|cuerpo|To move your hand over your body because something bothers you there.|Don't scratch that mosquito bite!
crawl|gatear|v|movimiento|To move on your hands and legs, like a baby.|The baby is learning to crawl.
gym|gimnasio|n|ocio|A building where people pay to exercise.|I go to the gym three times a week.
workout|sesión de ejercicio|n|ocio|A period of exercise to get strong.|I take a shower after every workout.
soccer|futbol|n|ocio|The most popular sport in Mexico, played with your feet.|My son plays soccer in the park every Sunday.
basketball|basquetbol, baloncesto|n|ocio|A sport where you throw a ball up through a ring.|He's very tall, so he's good at basketball.
baseball|beisbol|n|ocio|A sport where you hit a ball with a stick and run.|My dad took me to a baseball game last night.
volleyball|voleibol|n|ocio|A sport where you hit a ball up with your hands.|They're playing volleyball on the beach.
swimming|natación|n|ocio|The sport of moving through water.|Swimming is good exercise for your whole body.
hiking|senderismo|n|ocio|The activity of walking for hours in nature.|We went hiking in the mountains last weekend.
skate|patinar|v|ocio|To move over ice with something special on your feet.|I want to learn to skate this winter.
surf|surfear|v|ocio|To stand on something flat and ride the waves of the sea.|He learned to surf in Hawaii.
jog|trotar|v|ocio|To run at a slow speed for exercise.|I jog around the park every morning.
sweat|sudar|v|cuerpo|To lose water from your body because you are hot.|I always sweat a lot when I run.
keyboard|teclado|n|tecnologia|The part of a computer that you use to write.|I spilled coffee on my keyboard.
charger|cargador|n|tecnologia|You connect it to your phone to give it more power.|My phone is dying. Do you have a charger?
headphones|audífonos|n|tecnologia|You wear them so that only you can hear your music.|Use your headphones, please. I'm trying to work.
selfie|selfi|n|tecnologia|A picture you take of yourself with your phone.|Let's take a selfie in front of the castle!
upload|subir (a internet)|v|tecnologia|To put a picture or video online, for others to see.|I'm going to upload the photos from the party.
download|descargar, bajar|v|tecnologia|To take music or a program from a page and keep it.|You can download the app for free.
screenshot|captura de pantalla|n|tecnologia|A picture of what you see on your phone.|Take a screenshot of the map and send it to me.
app|aplicación|n|tecnologia|A small program on your phone.|This app helps you learn English.
username|nombre de usuario|n|tecnologia|The name you use to enter a page on a computer.|Enter your username and password.
scroll|desplazarse (por la pantalla)|v|tecnologia|To move up or down a page on your phone.|Scroll down to see more photos.
emoji|emoji|n|tecnologia|A small face or picture that you send in a message.|She answered with a heart emoji.
offline|sin conexión|adv|tecnologia|Without using a connection to other computers.|You can use this app offline, even on a plane.
eraser|borrador, goma|n|estudio|You use it to remove what you wrote on paper.|I made a mistake. Can I use your eraser?
scissors|tijeras|n|objeto|You use them to cut paper or hair.|I need some scissors to open this package.
ruler|regla|n|estudio|You use it to draw straight lines or to measure something short.|Use a ruler to draw a straight line.
glue|pegamento|n|objeto|You use it to stick two things together.|I fixed the broken plate with glue.
marker|marcador, plumón|n|estudio|You write with it, and its lines are wide and strong.|The teacher wrote on the board with a red marker.
folder|carpeta|n|trabajo|You keep your papers together in it.|All the documents are in this blue folder.
dictionary|diccionario|n|estudio|A book that explains what words mean.|If you don't know the word, look in the dictionary.
spelling|ortografía|n|estudio|The right letters of a word, in the right order.|My spelling is terrible. I always forget the double letters.
quiz|examen corto, cuestionario|n|estudio|A short test.|We have a quiz on Fridays, but it's only five questions.
classmate|compañero de clase|n|estudio|A person who studies in the same room as you.|She's a classmate from my English course.
roommate|compañero de cuarto|n|casa|A person who shares a house or room with you.|My roommate never washes the dishes.
coworker|compañero de trabajo|n|trabajo|A person in the same office as you.|I'm having lunch with a coworker today.
babysitter|niñera|n|trabajo|A person you pay to take care of your kids at night.|We need a babysitter for Saturday night.
plumber|plomero|n|trabajo|A person who fixes the water system in your house.|There's water all over the bathroom. Call a plumber!
electrician|electricista|n|trabajo|A person who fixes the lights and the power in a building.|The electrician fixed the lights in the kitchen.
mechanic|mecánico|n|trabajo|A person who fixes cars.|The mechanic says my car needs new brakes.
firefighter|bombero|n|trabajo|A person whose job is to stop fires and save people.|The firefighter carried the boy out of the burning house.
hairdresser|peluquero, estilista|n|trabajo|A person who cuts and styles people's hair.|My hairdresser knows exactly how I like my hair.
barber|barbero, peluquero|n|trabajo|A man who cuts other men's hair.|My dad goes to the same barber every month.
chef|chef, cocinero|n|trabajo|The person who prepares the food in a restaurant.|The chef came out to ask if we liked our dinner.
cleaner|persona de limpieza|n|trabajo|A person who is paid to clean an office or a house.|She works as a cleaner in a big hotel.
broom|escoba|n|casa|A long stick that you use to clean the floor without water.|There's glass on the floor. Get the broom!
mop|trapeador|n|casa|A long stick that you use to clean the floor with water.|I spilled my juice. Where's the mop?
vacuum|aspiradora|n|casa|A machine that cleans the floor and makes a lot of sound.|My cat is afraid of the vacuum.
trash|basura|n|casa|Old things that you throw away.|Don't forget to take out the trash tonight.
bucket|cubeta, balde|n|casa|You fill it with water to clean the floor.|He filled the bucket with water and soap.
sponge|esponja|n|casa|It holds a lot of water, and you clean things with it.|Use this sponge to wash the dishes.
laundry|ropa sucia, lavado de ropa|n|casa|All the clothes that you need to clean.|I do my laundry on Sundays.
faucet|llave del agua, grifo|n|casa|You turn it, and water comes out.|Turn off the faucet while you brush your teeth.
drawer|cajón|n|casa|A box in a table that you pull out to open.|The forks are in the top drawer.
ceiling|techo (por dentro)|n|casa|The top of a room, above your head.|There's a spider on the ceiling!
doorbell|timbre|n|casa|You press it so people know you are outside their house.|The doorbell rang, but nobody was there.
blender|licuadora|n|casa|A machine that mixes food or cuts it into very small pieces.|Put the milk and the strawberries in the blender.
kettle|tetera, hervidor|n|casa|You put it on the fire to heat water for tea.|I'll put the kettle on and make some tea.
toaster|tostador|n|casa|A small machine that makes your bread hot in the morning.|Put two pieces of bread in the toaster.
candle|vela|n|casa|You light it when there is no power, or at a party.|She lit a candle because the lights went out.
battery|pila, batería|n|tecnologia|It gives power to a phone or a clock.|My phone battery only lasts four hours.
bulb|foco, bombilla|n|casa|The round glass part of a lamp that gives light.|The bulb in the kitchen is broken. It's so dark!
hammer|martillo|n|trabajo|You hit things with it when you build a table.|Be careful with that hammer! You'll hit your thumb.
nail|clavo|n|trabajo|You hit it into a wall to hang a picture.|He put a nail in the wall to hang the photo.
rope|cuerda, soga|n|objeto|A long, strong thing that you use to pull something heavy.|They tied the boat to the dock with a rope.
rabbit|conejo|n|naturaleza|A small animal with long ears that runs very, very fast.|The rabbit ran away when it saw the dog.
monkey|mono, chango|n|naturaleza|An animal like a small, funny person, that lives in trees.|The monkey stole my banana!
lion|león|n|naturaleza|A big animal with a lot of hair around its head.|We heard a lion at the zoo.
tiger|tigre|n|naturaleza|A big, strong animal with black lines on its body.|A tiger can swim very well.
elephant|elefante|n|naturaleza|The biggest animal that lives on land.|The elephant picked up the apple with its nose.
snake|serpiente, víbora|n|naturaleza|A long animal without legs.|I saw a green snake in the grass.
frog|rana|n|naturaleza|A small, green animal that lives near water and jumps.|The frog jumped into the water.
butterfly|mariposa|n|naturaleza|A very small flying animal with beautiful colors, often seen on flowers.|A yellow butterfly landed on my hand.
bee|abeja|n|naturaleza|A small animal that can fly and that makes honey.|A bee was flying around the flowers.
ant|hormiga|n|naturaleza|A very, very small animal that lives and works in big groups.|There's an ant in the sugar!
spider|araña|n|naturaleza|A small animal with eight legs that eats flies.|There's a big, black spider in the bathtub!
mosquito|mosquito, zancudo|n|naturaleza|A very small flying animal that drinks your blood.|A mosquito bit me last night.
duck|pato|n|naturaleza|An animal that can fly and also move well on water.|A duck and her babies are swimming on the lake.
goat|cabra, chivo|n|naturaleza|A farm animal that eats anything and has hair on its face.|The goat ate my hat!
puppy|cachorro (de perro)|n|naturaleza|A baby dog.|We got a puppy for Christmas.
kitten|gatito|n|naturaleza|A baby animal that grows up to be a cat.|The kitten is sleeping on my lap.
zoo|zoológico|n|ciudad|A place where you pay to see lions and other animals.|The children saw a lion and two bears at the zoo.
thunder|trueno|n|naturaleza|A big sound that comes after a strong light in a storm.|My dog hides under the bed when he hears thunder.
lightning|relámpago, rayo|n|naturaleza|The strong light that you see for a second in a storm.|The tree was hit by lightning during the storm.`;

/** Clases propias: vp (verbo con partícula) y expr (expresión). */
export const EXPRESIONES = `
of course|claro, por supuesto|expr|comunicacion|Yes, sure; there is no doubt.|"Can I use your phone?" "Of course! Here it is."
get up|levantarse|vp|cuerpo|To leave your bed in the morning.|She has to get up early for work.
a lot of|mucho, muchos|expr|cantidad|A large number or amount of something.|There were a lot of people at the concert.
wake up|despertarse|vp|cuerpo|To stop sleeping.|I wake up at six, even on Sundays.
by the way|por cierto|expr|comunicacion|Used to add something new to a conversation.|By the way, did you call your mother?
right now|ahora mismo|expr|tiempo|At this moment.|I can't talk right now. I'm driving.
sit down|sentarse|vp|movimiento|To put yourself in a chair.|Please come in and sit down.
at least|por lo menos, al menos|expr|cantidad|Not less than a number.|You need to sleep at least seven hours.
stand up|ponerse de pie, pararse|vp|movimiento|To get out of your chair and be on your feet.|Everyone had to stand up when the judge came in.
for example|por ejemplo|expr|conectores|Used before you name one thing to explain your idea.|I like green vegetables, for example, broccoli.
no problem|no hay problema, de nada|expr|comunicacion|What you say when someone thanks you or asks for help.|"Thanks for your help!" "No problem."
come in|entrar, pasar|vp|movimiento|To enter a room or a house.|The door is open. Please come in!
excuse me|disculpe, con permiso|expr|comunicacion|What you say to a stranger before you ask something.|Excuse me, where's the nearest bank?
come back|regresar, volver|vp|movimiento|To return to this place.|When will you come back from your trip?
you're welcome|de nada|expr|comunicacion|What you answer when someone thanks you.|"Thank you so much!" "You're welcome."
see you later|nos vemos, hasta luego|expr|comunicacion|What you say to a friend when you leave.|I have to go now. See you later!
go back|regresar, volver (allá)|vp|movimiento|To return to the place where you were before.|I forgot my keys, so I have to go back home.
good luck|buena suerte|expr|comunicacion|You say this to someone before a test or a game.|Good luck with your exam tomorrow!
go out|salir (a divertirse)|vp|ocio|To leave your house to have fun.|Do you want to go out for dinner tonight?
how about|¿qué tal...?, ¿qué te parece...?|expr|comunicacion|Used to suggest something.|I'm hungry. How about a pizza?
what about|¿y...?, ¿qué hay de...?|expr|comunicacion|Used to ask the same question about another person or thing.|I'm having coffee. What about you?
come on|ándale, vamos|vp|comunicacion|Said to make someone go faster or try harder.|Come on! We're going to miss the bus.
me too|yo también|expr|comunicacion|What you say when the same is true for you.|"I love chocolate." "Me too!"
look for|buscar|vp|accion|To try to find something.|Can you help me look for my glasses?
not really|la verdad no, no mucho|expr|comunicacion|A nice way to say no.|"Are you hungry?" "Not really. I just had lunch."
at home|en casa|expr|lugar|In the place where you live.|I stayed at home all weekend.
find out|averiguar, enterarse de|vp|pensar|To get information about something you did not know.|I want to find out who took my lunch.
on time|a tiempo, puntual|expr|tiempo|Not late.|The train is always on time in Japan.
turn on|encender, prender|vp|casa|To make a light or a machine start working.|Can you turn on the light? I can't see.
in time|a tiempo (antes de que sea tarde)|expr|tiempo|Before it is too late.|The ambulance arrived just in time to save him.
all day|todo el día|expr|tiempo|From morning to night.|It rained all day, so we watched movies.
turn off|apagar|vp|casa|To make a light or a machine stop working.|Turn off the TV and do your homework.
every day|todos los días|expr|tiempo|From Monday to Sunday, always.|I walk my dog every day before work.
put on|ponerse (ropa)|vp|cuerpo|To start wearing clothes.|Put on your coat. It's cold outside.
last night|anoche|expr|tiempo|Yesterday, after it got dark.|I didn't sleep well last night.
next time|la próxima vez|expr|tiempo|When this happens again.|You lost today, but you'll win next time.
take off|quitarse (ropa), despegar|vp|cuerpo|To remove clothes from your body.|Please take off your shoes before you come in.
first of all|antes que nada, primero que todo|expr|conectores|Before anything else.|First of all, I want to thank my family.
pick up|recoger, levantar|vp|accion|To take something from the floor with your hand.|Please pick up your toys from the floor.
at first|al principio|expr|tiempo|In the beginning, before things changed.|At first, I didn't like my new school.
at last|por fin|expr|tiempo|Finally, after a long wait.|At last! I've been waiting for an hour.
go on|seguir, continuar|vp|accion|To continue.|Please go on with your story. I'm listening.
in the end|al final|expr|tiempo|After everything that happened.|We looked at ten houses, and in the end we bought this one.
hurry up|darse prisa, apurarse|vp|tiempo|To do something faster.|Hurry up! The movie starts in ten minutes.
at the end of|al final de|expr|tiempo|In the last part of something.|I get paid at the end of the month.
at the same time|al mismo tiempo|expr|tiempo|When two things happen together.|I can't cook and talk at the same time.
hang out|pasar el rato|vp|ocio|To spend time with friends, doing nothing special.|After school, we hang out at the park.
a little bit|un poquito|expr|cantidad|A small amount; not much.|I speak a little bit of French.
write down|anotar, apuntar|vp|estudio|To put words on paper so you do not forget them.|Write down my phone number.
a couple of|un par de|expr|cantidad|Two, or maybe three.|I'll be back in a couple of minutes.
a few|unos cuantos, algunos|expr|cantidad|Some, but not many.|I have a few questions about the class.
look at|mirar, ver|vp|cuerpo|To turn your eyes to something.|Look at this photo! You were so young.
a bit|un poco|expr|cantidad|To a small degree; not very.|I'm a bit tired. Let's go home.
wait for|esperar (a alguien o algo)|vp|tiempo|To stay in a place until someone comes.|I'll wait for you outside the bank.
kind of|algo, más o menos|expr|grado|To some degree, but not completely.|The movie was kind of boring.
sort of|algo así, más o menos|expr|grado|In some way, but not completely.|"Do you like your job?" "Sort of."
listen to|escuchar|vp|cuerpo|To pay attention to a sound, like music.|I listen to music on the bus.
as well|también|expr|conectores|Also, too.|She speaks English, and French as well.
go away|irse, largarse|vp|movimiento|To leave a person or a place.|Go away! I want to be alone.
at all|para nada, en absoluto|expr|grado|Used to make "not" stronger.|I don't like coffee at all.
in fact|de hecho|expr|conectores|Really; used to add something true and stronger.|I know him well. In fact, he's my cousin.
get back|volver, regresar|vp|movimiento|To return to your house or office after a trip.|What time did you get back from the party?
so far|hasta ahora|expr|tiempo|From the start until this moment.|I've read fifty pages so far, and I love it.
get in|subirse (a un auto), entrar|vp|movimiento|To enter a car or a taxi.|Get in the car! We're late.
as soon as|en cuanto, tan pronto como|expr|tiempo|Immediately after something happens.|Call me as soon as you arrive.
as long as|siempre y cuando|expr|conectores|Only if.|You can go out as long as you finish your homework first.
get out|salir, bajarse|vp|movimiento|To leave a room, a building or a car.|There's a fire! Everybody get out!
as well as|así como, además de|expr|conectores|And also.|She plays the piano as well as the guitar.
get on|subirse (al autobús, al tren)|vp|viaje|To enter a bus or a train.|We have to get on the next bus.
even though|aunque|expr|conectores|Used before a fact that makes something else surprising.|She went to work even though she was sick.
even if|incluso si, aunque|expr|conectores|It does not matter whether something happens or not.|I'll go to the party even if you don't come.
get off|bajarse (del autobús, del tren)|vp|viaje|To leave a bus or a train.|Where do I get off for the museum?
so that|para que|expr|conectores|Used to give the purpose of something.|Speak louder so that everyone can hear you.
grow up|crecer, criarse|vp|familia|To change from a child into an adult.|I want to be a pilot when I grow up.
in case|por si acaso|expr|conectores|Because something might happen.|Take an umbrella in case it rains.
in front of|enfrente de, delante de|expr|lugar|Before someone or something, not behind.|There's a tall man in front of me, and I can't see.
give up|rendirse, darse por vencido|vp|sentimiento|To stop trying.|English is hard, but don't give up!
next to|al lado de|expr|lugar|Very close to something, with nothing between.|The bank is next to the post office.
give back|devolver|vp|accion|To return something to the person who had it first.|Don't forget to give back the book you borrowed.
on top of|encima de, sobre|expr|lugar|Over something and touching it.|Your glasses are on top of the fridge.
out of|fuera de|expr|lugar|From inside a place or thing.|She took a letter out of her bag.
work on|trabajar en|vp|trabajo|To spend time making or improving something.|I have to work on my presentation tonight.
instead of|en vez de, en lugar de|expr|conectores|In place of another person or thing.|I'll have tea instead of coffee.
work out|hacer ejercicio|vp|ocio|To train your body.|I work out at the gym three times a week.
because of|debido a, a causa de|expr|conectores|Used before the thing that made something happen.|We stayed at home because of the storm.
according to|según|expr|conectores|As someone says, or as a book shows.|According to the news, it will rain tomorrow.
figure out|entender, descifrar|vp|pensar|To find an answer by thinking hard.|I can't figure out how this phone works.
due to|debido a|expr|conectores|Used before the reason why something happens.|The flight was late due to bad weather.
hold on|esperar (un momento)|vp|comunicacion|To wait for a short time, often on the phone.|Hold on, please. I'll see if he's here.
in order to|para, con el fin de|expr|conectores|Used before the purpose of an action.|She moved to London in order to learn English.
such as|tales como, como|expr|conectores|Used before one or more examples.|I love fruit such as mangoes and grapes.
clean up|limpiar, recoger|vp|casa|To put everything in its place after a party or a meal.|Let's clean up the kitchen before Mom gets home.
rather than|en lugar de, más que|expr|conectores|Used for the thing you do not choose.|I'd like to walk rather than take the bus.
slow down|ir más despacio|vp|movimiento|To drive or walk at a lower speed.|Slow down! You're driving too fast.
more or less|más o menos|expr|grado|Almost, but not exactly.|The work is more or less finished.
no longer|ya no|expr|tiempo|Used for something that was true before, but not now.|She no longer works here.
calm down|calmarse, tranquilizarse|vp|sentimiento|To become less excited or worried.|Calm down and tell me what happened.
not yet|todavía no|expr|tiempo|The answer when something will happen, but later.|"Are you ready?" "Not yet. Give me five minutes."
sign up|inscribirse|vp|estudio|To put your name on a list for a class or activity.|I want to sign up for a cooking class.
over there|allá, por allá|expr|lugar|In a place that you can see but that is not near.|Do you see that house over there? It's mine.
let me know|avísame|expr|comunicacion|Used to ask someone to give you some information later.|Let me know if you need anything.
fill out|llenar (un formulario)|vp|trabajo|To write your information on an official paper.|Please fill out this form and sign it.
the day after tomorrow|pasado mañana|expr|tiempo|When you have slept two more nights.|Today is Monday, so the day after tomorrow is Wednesday.
check in|registrarse (en un hotel)|vp|viaje|To arrive at a hotel and get the key to your room.|We can check in after three o'clock.
the day before yesterday|antier, anteayer|expr|tiempo|Two nights ago.|I saw her the day before yesterday, not yesterday.
the rest of|el resto de|expr|cantidad|What is left of something.|I'll finish the rest of my sandwich later.
check out|dejar el hotel, echar un vistazo a|vp|viaje|To pay and leave a hotel.|We have to check out before noon.
and so on|etcétera, y así sucesivamente|expr|conectores|Used at the end of a list to say that it continues.|We sell pens, notebooks, folders, and so on.
try on|probarse (ropa)|vp|cuerpo|To see if clothes are the right size before you buy them.|Can I try on these shoes, please?
take it easy|tómatelo con calma|expr|comunicacion|Said to tell someone to relax and not work so hard.|Take it easy! You work too much.
step by step|paso a paso|expr|accion|Doing one thing first, and then another, without going fast.|This video shows you step by step how to make bread.
eat out|comer fuera|vp|comida|To have dinner in a restaurant, not at home.|We eat out every Friday night.
no matter what|pase lo que pase|expr|pensar|In any situation, even a bad one.|I'll always love you, no matter what.
fall asleep|quedarse dormido|vp|cuerpo|When your eyes close and the night begins for you.|I always fall asleep in front of the TV.
would rather|preferiría|expr|pensar|Used to say which thing you prefer.|I would rather stay home than go to the party.
had better|más vale que, sería mejor que|expr|comunicacion|Used to give strong advice.|You had better leave now, or you'll miss your train.
run out of|quedarse sin|vp|cantidad|To use all of something, so there is no more.|We're going to run out of gas soon.
right away|enseguida, de inmediato|expr|tiempo|Immediately.|Call the doctor right away! He can't breathe.
look after|cuidar a|vp|familia|To make sure that a child or an animal is safe.|Can you look after my cat this weekend?
once in a while|de vez en cuando|expr|tiempo|Sometimes, but not often.|We go to the theater once in a while.
from now on|de ahora en adelante|expr|tiempo|Starting today and always after.|From now on, I'm going to eat better.
take care of|cuidar, encargarse de|vp|familia|To give someone or something what they need.|Nurses take care of sick people.
all of a sudden|de repente|expr|tiempo|Very quickly and without any sign before.|All of a sudden, the lights went out.
look forward to|esperar con ganas|vp|sentimiento|To feel happy about something that is going to happen.|I look forward to seeing you next week.
sooner or later|tarde o temprano|expr|tiempo|Some day, but nobody knows when.|Sooner or later, she'll find out the truth.
day off|día libre|expr|trabajo|When you do not have to go to work.|Tomorrow is my day off, so I'm going to sleep late.
get along|llevarse bien|vp|sentimiento|To be friendly with someone and have a good relationship.|My sister and I get along very well.
on vacation|de vacaciones|expr|viaje|Away from work or school, often in another place.|My boss is on vacation in Hawaii this week.
get together|reunirse, juntarse|vp|grupo|To meet with friends or family.|We always get together at Christmas.
on foot|a pie|expr|movimiento|Walking.|The school is so close that I go on foot.
by mistake|por error, sin querer|expr|accion|Without wanting to do it.|Sorry! I took your coat by mistake.
come over|venir (a mi casa)|vp|movimiento|To visit someone at their house.|Do you want to come over for dinner tonight?
on purpose|a propósito|expr|accion|Because you wanted to do it.|He broke my phone on purpose! I saw him.
call back|devolver la llamada|vp|comunicacion|To phone someone who phoned you before.|She's in a meeting. Can you call back later?
by heart|de memoria|expr|estudio|When you remember every word without looking.|I know this song by heart.
in a hurry|con prisa|expr|tiempo|When you have very little time.|I can't stop to talk. I'm in a hurry.
hang up|colgar (el teléfono)|vp|comunicacion|To end a phone call.|Don't hang up! I need to tell you something.
in trouble|en problemas|expr|ley|In a difficult situation because of something you did.|I'm in trouble. I lost my dad's car keys.
pay back|devolver (dinero), pagar una deuda|vp|dinero|To return money that someone gave you.|I'll pay back the money next month.
in charge of|a cargo de|expr|trabajo|Responsible for a person or a job.|She's in charge of the sales department.
in common|en común|expr|sentimiento|When two people share interests or ideas.|My husband and I have a lot in common.
show up|aparecer, presentarse|vp|movimiento|To arrive at a place where people wait for you.|We waited an hour, but he didn't show up.
in general|en general|expr|conectores|In most cases, but not in all of them.|In general, people here are very friendly.
end up|acabar, terminar (en)|vp|cambio|To finally be in a place or situation you did not plan.|If you drive like that, you'll end up in the hospital.
in particular|en particular, en especial|expr|conectores|More than others.|I love fruit, and mangoes in particular.
in advance|con anticipación|expr|tiempo|Before something happens.|You need to buy the tickets in advance.
set up|instalar, montar|vp|tecnologia|To make a machine or a business ready to use.|Can you help me set up my new computer?
in public|en público|expr|persona|Where other people can see you.|He gets nervous when he has to speak in public.
move in|mudarse (a una casa)|vp|casa|To start living in a new house.|We bought the house, and we'll move in next week.
in love with|enamorado de|expr|sentimiento|When you think about one special person all the time.|He's in love with a girl from his class.
on sale|en oferta, rebajado|expr|dinero|When a store asks less money for something.|These shoes were on sale for only twenty dollars.
turn out|resultar|vp|cambio|To be a certain way in the end.|Don't worry. Everything will turn out fine.
for sale|en venta, se vende|expr|dinero|When someone wants to get money for a house or car.|There's a sign on that house. It says "For sale."
turn into|convertirse en|vp|cambio|To become something different.|In the story, the frogs turn into princes.
for free|gratis|expr|dinero|Without paying.|Children under five can enter the museum for free.
out of order|descompuesto, fuera de servicio|expr|tecnologia|When a machine in a public place does not work.|The elevator is out of order, so take the stairs.
hand in|entregar (un trabajo)|vp|estudio|To give your work to the teacher.|You have to hand in your homework on Monday.
out of date|desactualizado, pasado|expr|tiempo|Too old to be useful or correct.|This map is out of date. The new road isn't on it.
leave out|omitir, dejar fuera|vp|accion|To not include something or someone.|Tell me everything, and don't leave out any details.
up to date|actualizado, al día|expr|tiempo|Modern, or with the most recent information.|Is your address up to date in our computer?
on the way|en camino, de camino|expr|movimiento|Moving toward a place, but not there yet.|I'm on the way. I'll be there in five minutes.
move out|mudarse (de una casa)|vp|casa|To stop living in a house.|My son is twenty, and he wants to move out.
in the way|estorbando, en medio|expr|lugar|When something does not let you pass.|I can't get out. Your car is in the way.
move on|seguir adelante, pasar a otra cosa|vp|cambio|To start something new and leave the past behind.|It's been a year since they broke up. She needs to move on.
on my own|solo, por mi cuenta|expr|persona|When nobody helps me or lives with me.|I live on my own in a small apartment.
by myself|yo solo, sin ayuda|expr|persona|When I am alone, or nobody helps me.|I fixed the car by myself.
look up|buscar (en un diccionario o internet)|vp|estudio|To find a word or a fact in a book or online.|If you don't know a word, look up its meaning.
each other|el uno al otro, entre sí|expr|persona|Used when two people do the same thing back.|They love each other very much.
think about|pensar en|vp|pensar|To have someone or something in your mind.|I think about you every day.
one another|unos a otros|expr|persona|Used when all the people in a group do the same back.|The players shook hands with one another after the game.
have fun|divertirse|expr|ocio|To enjoy yourself.|Bye, kids! Have fun at the party!
talk about|hablar de|vp|comunicacion|To say things on a certain subject.|Let's talk about your plans for the summer.
have a good time|pasarla bien|expr|ocio|To enjoy a party, a trip or another event.|Did you have a good time at the beach?
throw away|tirar (a la basura)|vp|casa|To put something you no longer want outside the house for good.|Don't throw away those bottles. We can use them again.
have breakfast|desayunar|expr|comida|To eat something in the morning.|I usually have breakfast at seven.
have a look|echar un vistazo|expr|cuerpo|To see something quickly.|Can I have a look at your new phone?
put away|guardar (en su lugar)|vp|casa|To return things to their right place.|Put away your toys before dinner.
have a seat|tome asiento, siéntese|expr|comunicacion|What a doctor or manager says to a visitor in the office.|Please have a seat. The doctor will see you soon.
take out|sacar|vp|accion|To move something from inside to outside.|Can you take out the trash, please?
have no idea|no tener ni idea|expr|pensar|To not know something at all.|I have no idea where my keys are.
take a shower|bañarse, ducharse|expr|cuerpo|To clean your body under warm water.|I take a shower every morning before work.
drop off|dejar (a alguien en un lugar)|vp|viaje|To take someone by car to a place and leave them there.|I drop off the kids at school at eight.
take a break|tomar un descanso|expr|trabajo|To stop working for a short time.|We've worked for three hours. Let's take a break.
turn around|darse la vuelta|vp|movimiento|To move so that you look the other way.|Turn around and let me see the back of your dress.
take a picture|tomar una foto|expr|arte|To use your phone to keep an image of something.|Can you take a picture of us, please?
take a look|echar un vistazo|expr|cuerpo|To see something for a short time, often to check it.|Take a look at this email. Is it correct?
turn up|subir (el volumen)|vp|tecnologia|To make the sound stronger.|Turn up the radio! I love this song.
take a walk|dar un paseo, caminar|expr|movimiento|To go outside on your feet to enjoy the air.|It's a beautiful evening. Let's take a walk.
turn down|bajar (el volumen), rechazar|vp|tecnologia|To make the sound lower.|Please turn down the music. The baby is asleep.
take a nap|tomar una siesta|expr|cuerpo|To sleep for a short time during the day.|My grandfather likes to take a nap after lunch.
take part in|participar en|expr|grupo|To do an activity with other people.|Two hundred people will take part in the race.
watch out|tener cuidado, ¡cuidado!|vp|comunicacion|Said when something bad is about to happen.|Watch out! There's a car coming!
take place|tener lugar, celebrarse|expr|tiempo|To happen, often about an event with a date.|The concert will take place in the main square.
go ahead|adelante, hágalo|vp|comunicacion|Said to tell someone that they can do it.|"Can I ask you something?" "Sure, go ahead."
take your time|tómate tu tiempo|expr|tiempo|Said to tell someone that they do not need to go fast.|There's no hurry. Take your time.
make a mistake|equivocarse|expr|pensar|To do something wrong without wanting to.|Don't worry if you make a mistake. Just try again.
keep on|seguir (haciendo algo)|vp|accion|To continue doing something.|If you keep on eating like that, you'll get sick.
make a decision|tomar una decisión|expr|pensar|To choose what you are going to do.|I need more time to make a decision.
come from|venir de, ser de|vp|lugar|To have been born in a certain place.|I come from a small town in the north of Mexico.
make friends|hacer amigos|expr|sentimiento|To meet people and start to like each other.|It's easy to make friends at this school.
make money|ganar dinero|expr|dinero|To get paid, or to have a business that goes well.|She wants to make money selling her paintings.
belong to|pertenecer a|vp|dinero|To be the property of someone.|Does this umbrella belong to you?
make sense|tener sentido|expr|pensar|To be clear and easy to understand.|This sentence doesn't make sense. Can you explain it?
break up|terminar (una relación)|vp|sentimiento|To end a love relationship.|They fight all the time. I think they'll break up soon.
make a difference|marcar la diferencia|expr|cambio|To have a good effect on something.|Your help can really make a difference in a child's life.
make the bed|tender la cama|expr|casa|To cover the place where you slept and leave it nice.|I always make the bed before breakfast.
break down|descomponerse|vp|viaje|To stop working, like an old car on the road.|I hope the car doesn't break down on the way.
do the dishes|lavar los platos|expr|casa|To clean everything you used for dinner, with water.|You cooked, so I'll do the dishes.
bring back|traer de vuelta, devolver|vp|accion|To return with something.|What did you bring back from Peru?
do the laundry|lavar la ropa|expr|casa|To clean your clothes with water.|I do the laundry on Saturdays.
do your best|dar lo mejor de ti|expr|accion|To try as hard as you can.|It's a difficult exam. Just do your best.
bring up|mencionar, sacar (un tema)|vp|comunicacion|To start to talk about a subject.|Please don't bring up money at dinner.
do a favor|hacer un favor|expr|accion|To help someone who asks you for something.|Could you do a favor for me and call him?
run into|encontrarse con (por casualidad)|vp|movimiento|To meet someone you know without planning it.|I always run into my old teacher at the supermarket.
get married|casarse|expr|familia|To become husband and wife.|They want to get married in the spring.
get lost|perderse|expr|viaje|To not know where you are.|Take a map so you don't get lost.
deal with|lidiar con, ocuparse de|vp|accion|To do what is necessary to end a problem.|I have to deal with an angry customer.
get ready|prepararse, alistarse|expr|accion|To prepare yourself to go out.|Get ready! The taxi is coming in ten minutes.
get over|superar, recuperarse de|vp|sentimiento|To feel well again after something bad.|It took her a long time to get over the flu.
get dressed|vestirse|expr|cuerpo|To put your clothes on.|Get dressed quickly. We're late!
get better|mejorar, mejorarse|expr|salud|To improve, for example, after a disease.|I hope you get better soon.
get rid of|deshacerse de|vp|casa|To throw or give something you do not want.|I want to get rid of this old sofa.
get used to|acostumbrarse a|expr|cambio|To feel after some time that something is normal.|You'll get used to the cold weather.
give away|regalar|vp|dinero|To let people have something without paying.|She wants to give away all her old clothes.
go shopping|ir de compras|expr|dinero|To visit stores to buy things.|Let's go shopping. I need a new dress.
go to bed|irse a dormir, acostarse|expr|cuerpo|To finish your day and try to sleep.|The kids go to bed at nine.
go through|pasar por (una experiencia)|vp|sentimiento|To live a difficult time.|I don't want to go through that again.
go for a walk|salir a caminar|expr|movimiento|To leave the house and move on your feet for pleasure.|I go for a walk in the park after dinner.
go up|subir|vp|cantidad|To increase or move higher.|Prices go up every year.
pay attention|poner atención|expr|estudio|To watch and listen with interest.|Please pay attention! This will be on the test.
save money|ahorrar dinero|expr|dinero|To keep part of what you earn and not spend it.|We want to save money to buy a house.
go down|bajar|vp|cantidad|To become less or lower.|I hope the price of gas will go down soon.
spend time|pasar tiempo|expr|tiempo|To use hours of your day with someone or doing something.|I like to spend time with my grandparents.
go over|repasar, revisar|vp|estudio|To read or check something again to be sure.|Let's go over your answers together.
waste time|perder el tiempo|expr|tiempo|To use your day in a way that is not useful.|Don't waste time on social media. You have an exam!
keep in touch|mantenerse en contacto|expr|comunicacion|To continue to write or call a friend who lives far away.|Bye, Sara! Let's stay friends and keep in touch.
catch up|ponerse al día, alcanzar|vp|estudio|To reach the level of others when you are behind.|I missed a week of school, so I need to catch up.
keep in mind|tener en cuenta|expr|pensar|To remember something that can be important later.|Keep in mind that the shops close early on Sunday.
cheer up|animarse, alegrarse|vp|sentimiento|To start to feel happy again.|Cheer up! It's not the end of the world.
change your mind|cambiar de opinión|expr|pensar|To make a different decision from the one before.|If you change your mind, call me.
catch a cold|resfriarse|expr|salud|To start to feel bad because the weather is not warm.|Put on a hat, or you'll catch a cold.
stay up|quedarse despierto, desvelarse|vp|cuerpo|To not go to bed until late.|The children can stay up late on Saturdays.
feel like|tener ganas de|expr|sentimiento|To want something, or to want to do something.|I feel like eating pizza tonight.
sleep in|dormir hasta tarde|vp|cuerpo|To stay in bed late in the morning.|Tomorrow is Sunday, so I can sleep in.
able to|capaz de, poder|expr|accion|When you can do something.|Will you be able to come tomorrow?
about to|a punto de|expr|tiempo|Going to do something in a very short time.|Hurry! The train is about to leave.
warm up|calentar, hacer calentamiento|vp|ocio|To do easy exercises before a sport.|Always warm up before you run.
supposed to|se supone que|expr|ley|Used for something that people expect you to do.|You're supposed to be in class right now.
make up|inventar (una historia)|vp|comunicacion|To tell a story that is not true.|Don't make up excuses. Tell me the truth.
afraid of|con miedo a|expr|sentimiento|Feeling fear because of something.|My daughter is afraid of dogs.
good at|bueno para|expr|cualidad|Able to do something well.|She's very good at math.
make sure|asegurarse de|vp|pensar|To check that something is true or done.|Make sure that you lock the door when you leave.
interested in|interesado en|expr|pensar|Wanting to know more about something.|I'm interested in learning Japanese.
come up with|idear, ocurrírsele a uno|vp|pensar|To think of an idea or a plan.|We need to come up with a name for the baby.
proud of|orgulloso de|expr|sentimiento|Very happy because of what someone did.|I'm so proud of my daughter! She won first prize.
late for|tarde para|expr|tiempo|Not at a place at the right hour.|Hurry! You'll be late for school.
take over|tomar el control, hacerse cargo|vp|trabajo|To become the new leader of something.|His son will take over the family business.
be careful|ten cuidado|expr|comunicacion|Said to tell someone that there could be a risk.|Be careful! The floor is wet.
take up|empezar a practicar|vp|ocio|To start a new activity for fun.|I want to take up tennis this summer.
be right|tener razón|expr|pensar|To have the correct opinion or answer.|You may be right, but I'm not sure.
I mean|o sea, quiero decir|expr|comunicacion|Used to explain or correct what you just said.|Let's meet on Tuesday. I mean, Wednesday.
take back|devolver (a la tienda)|vp|dinero|To return something to the store where you bought it.|These pants are too small. I'll take back both pairs.
you know|ya sabes, este...|expr|comunicacion|People say it while they think of the next word.|It was, you know, a really strange night.
put down|dejar, poner (sobre algo)|vp|accion|To stop holding something and leave it on the table or floor.|Put down your phone and talk to me.
I guess|supongo|expr|comunicacion|Used when you are not very sure of your answer.|"Are you coming?" "I guess. I have nothing else to do."
I see|ya veo, entiendo|expr|comunicacion|What you say when you understand something.|"You need to press the red button first." "Oh, I see!"
put off|posponer, aplazar|vp|tiempo|To decide to do something later, not now.|Don't put off your homework until Sunday night.
I'm afraid|me temo que, lamentablemente|expr|comunicacion|A nice way to begin when you give bad news.|I'm afraid we don't have any rooms tonight.
put up with|aguantar, soportar|vp|sentimiento|To accept something bad without doing anything about it.|I can't put up with this noise anymore.
never mind|no importa, olvídalo|expr|comunicacion|Said to tell someone to forget what you just said.|"What did you say?" "Never mind. It wasn't important."
it depends|depende|expr|comunicacion|Your answer when it could be yes or no.|"Do you like spicy food?" "It depends. Not too hot."
point out|señalar, hacer notar|vp|comunicacion|To tell someone a fact they did not notice.|I'd like to point out that we only have ten minutes.
that's it|eso es todo, exacto|expr|comunicacion|Used to say that something is finished or correct.|Add some salt, and that's it! Your soup is ready.
carry on|continuar, seguir|vp|accion|To continue with what you were doing.|Sorry I interrupted you. Please carry on.
what's up|¿qué onda?, ¿qué pasa?|expr|comunicacion|An informal way to ask a friend how things are.|Hey, Mike! What's up?
what a shame|qué lástima|expr|comunicacion|Said when you hear bad news, but nothing too serious.|You can't come to the wedding? What a shame!
carry out|llevar a cabo, realizar|vp|trabajo|To do what was planned or ordered.|The doctors have to carry out more tests.
no way|¡de ninguna manera!, ¡no puede ser!|expr|comunicacion|A strong answer that means you will never do it.|"Will you jump?" "No way! It's too high."
count on|contar con, confiar en|vp|sentimiento|To be sure that someone will help you.|You can always count on me.
sounds good|suena bien, me parece bien|expr|comunicacion|What you say when you like a plan.|"Let's have dinner at eight." "Sounds good!"
it's up to you|depende de ti, tú decides|expr|comunicacion|What you say to let another person choose.|We can go today or tomorrow. It's up to you.
cut down|reducir, talar|vp|salud|To eat, drink or use less of something.|The doctor told me to cut down on salt.
to be honest|la verdad, para ser sincero|expr|comunicacion|Used before you say what you really think.|To be honest, I don't like your new haircut.
fall down|caerse|vp|movimiento|To suddenly drop to the ground.|Be careful on the ice, or you'll fall down.
as usual|como siempre|expr|tiempo|In the same way as always.|He was late again, as usual.
as if|como si|expr|conectores|Used to say what something looks like.|She looked at me as if I were crazy.
fall in love|enamorarse|vp|sentimiento|To start to feel that you want to be with someone forever.|In the movie, they fall in love on a ship.
on the other hand|por otro lado|expr|conectores|Used to give a different side of an argument.|The hotel is cheap. On the other hand, it's far from the beach.
log in|iniciar sesión|vp|tecnologia|To enter a page with your name and a private word.|I can't log in because I forgot my password.
for a while|por un rato|expr|tiempo|During some time, but not very long.|Sit down and rest for a while.
for now|por ahora|expr|tiempo|Until something changes later.|You can sleep on the sofa for now.
log out|cerrar sesión|vp|tecnologia|To leave a page so nobody else can use your name.|Don't forget to log out when you finish.
for good|para siempre|expr|tiempo|Always, with no end or return.|She left the country for good and never came back.
plug in|enchufar, conectar|vp|tecnologia|To connect a machine to the power in the wall.|The TV isn't broken! You just have to plug in the cable.
for sure|con seguridad, seguro|expr|pensar|Without any doubt.|I don't know for sure, but I think she's from Chile.
pretty much|prácticamente, casi|expr|grado|Almost completely.|I'm pretty much ready. I just need my shoes.
shut down|apagar (la computadora), cerrar|vp|tecnologia|To close a business, or to stop a computer completely.|Save your work before you shut down the computer.
most of the time|la mayoría de las veces|expr|tiempo|Usually, but not always.|I work from home most of the time.
settle down|sentar cabeza, establecerse|vp|familia|To start a quiet life in one place, often with a family.|He's forty now, and he wants to settle down.
in my opinion|en mi opinión|expr|comunicacion|Used before you say what you think.|In my opinion, this is the best beach in Mexico.`;
