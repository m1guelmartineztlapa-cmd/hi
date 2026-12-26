// Fase 9C: 300 palabras de la vida diaria que la NGSL no trae y 300 expresiones de uso diario (verbos con partícula y frases hechas).
// Elegidas y ordenadas por frecuencia medida, de la más a la menos usada en cada grupo; las fichas se escribieron para hi. Fuentes: subtítulos de
// OpenSubtitles 2018 (https://github.com/hermitdave/FrequencyWords, contenido CC BY-SA 4.0; y https://opus.nlpl.eu, v2018, para contar las expresiones) y
// wordfreq (https://github.com/rspeer/wordfreq, datos CC BY-SA 4.0). Este archivo se comparte con la misma licencia (CC BY-SA 4.0).
// Salen aparte de las nuevas de siempre: ver extrasAlDia() en repaso.js. Se carga con palabras-motor.js. Se construye con plan/fuentes/usadas/construir-usadas.mjs.

/** Fase 9C: se parecen tanto que una podría valer por otra. Se suman a las de palabras-ngsl.js y solo se usan con las fichas nuevas. */
export const PARECIDAS_2 = `
couch,chair,seat,furniture,bed
trash,waste
scared,afraid,nervous,anxious,shy,worry
angry,mad,upset,annoying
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
delicious,sweet,fresh,good
attractive,beautiful,lovely,cute,pretty,charm,beauty
crucial,vital,essential,critical,fundamental,prime,important,necessary,main,key,major,significant,primary,central,valuable
wonderful,lovely,pleasant,nice
funny,silly,fun,crazy,stupid
rude,selfish,mad,aggressive,violent,stubborn,strict
honest,polite,gentle,friendly,reliable,helpful,kind,confident,mature,fair,responsible
lazy,silly,stupid
yell,scream,shout,cry,call
hug,kiss,embrace
jump,leap
run,walk,wander,march,rush,hurry,crawl
stare,gaze,glance,look,watch,see,observe,notice
smart,clever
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
explain,illustrate,demonstrate,describe,summarize,specify,interpret,outline,define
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
abandon,leave,escape,retire,resign,withdraw,quit
transform,convert,alter,modify,adapt,change,switch,vary,evolve,adjust,transition,reverse
tour,trip,journey,flight,travel,adventure,route,vacation,passage,ride
bag,purse,wallet,package,box,pocket
path,trail,road,street,route,avenue,way,track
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
worker,employee,colleague,staff,personnel,assistant,partner,crew,peer
company,corporation,enterprise,business,firm,establishment,organization,partnership,manufacturer,maker,supplier,producer,competitor,publisher,factory
buyer,customer,consumer,dealer,investor
analyst,consultant,adviser,expert,specialist,scholar,researcher,scientist
teacher,professor,coach
student,pupil,graduate
exam,test,examination,evaluation,assessment,exercise
lesson,class,lecture,course,session,module,education
story,tale,novel,fiction,narrative,episode,plot,chapter,book,literature,poem,poetry
play,drama,comedy,opera,theater,movie,show
portrait,illustration,picture,photo,image,art,landscape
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
illness,disease,infection,cancer,virus,disorder,injury,wound,flu,fever,cold,health,cough
pain,headache,injury,harm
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
wash,clean,wipe,sweep
fork,spoon,knife
meal,breakfast,lunch,dinner,snack,dessert,food,dish
soda,juice,drink,beer,wine,alcohol
sauce,cream,butter
beef,pork,ham,bacon,sausage,steak,meat,chicken,turkey,burger
lemon,orange,grape,fruit
cookie,candy,cake,dessert,chocolate,sugar,honey,jam
potato,chip,snack
bread,sandwich,burger,toast
sweater,jacket,coat,shirt,t-shirt,clothing,clothes
pants,jeans,shorts,skirt,underwear
shoe,boot,sock
hat,cap,helmet
necklace,bracelet,chain,ring
rope,string,wire,cable,chain,tape
hammer,nail,tool
cloud,storm,rain,snow,thunder,lightning,flood,weather
sun,moon,star,planet,sky,earth,universe,space
light,lamp,candle
rock,stone,sand,soil,ground
dirty,ugly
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
hi,hello,goodbye,bye,wow,thanks,yes,yeah,please
aunt,uncle,cousin,niece,nephew,relative
grandma,grandmother,mom,mother
grandpa,grandfather,dad,father
baby,infant,child,kid,twins,teenager,puppy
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
face,chin,cheek,nose
skin,muscle,bone,nerve
throat,neck
stomach,chest
finger,thumb,toe
wrist,ankle,knee,shoulder
chat,talk,speak,whisper,communicate,greet,discuss
expression,phrase,quote,word,verb,noun,term
speech,presentation,lecture,announcement,talk
introduction,preparation
website,web,blog,online,app,profile
code,password,formula
upload,download,attach,install,update,click,tap,scan
switch,button
screen,monitor,printer,laptop,mouse,device
machine,motor,engine,mechanism,equipment,device,gear
fuel,gas,oil,coal,electricity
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
stop,cancel,suspend,prevent,interrupt,pause
continue,proceed,sustain,maintain,carry on,go on,keep on,retain,preserve
begin,start,arise,emerge,trigger,prompt,launch
disappear,fade
occur,happen,take place
belong,belong to,possess,own
owe,borrow,lend,pay back
earn,make money,gain,win
invest,spend,save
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
chew,swallow,bite,eat,consume,taste
fry,boil,bake,cook
peel,slice,cut
spill,pour
tear,cry
swear,promise
register,sign up,apply
submit,hand in,present
get up,wake up,stand up,stay up
sit down,put down
come in,get in,enter
come back,go back,get back,return
bring back,give back,take back,pay back
go out,get out,move out,go away,get off,check out
come over,show up,get together,come in,come back
hang out,go out,have fun,have a good time,get together
look for,find out,look up,figure out,look at,check out
look after,take care of,deal with
turn on,set up,turn up
turn off,shut down,turn down,take off
put on,get dressed
pick up,clean up,put away,take out
throw away,get rid of,give away,take out,leave out
go on,carry on,keep on,move on,hold on
hurry up,come on,go ahead
write down,sign up
wait for,hold on,look forward to
grow up,settle down
work on,work out
calm down,slow down,settle down,take it easy
give up,cut down
check in,get in,move in,sign up,show up
fall asleep,sleep in,go to bed
run into,deal with,get together
end up,turn out,turn into
think about,talk about,look at,go over
drop off,pick up,put down
break up,break down,fall down
make up,come up with,bring up
get over,go through,move on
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
not really,no way,not yet,at all,I guess,sort of,kind of
on time,in time
in time,right away
all day,every day,as usual
next time,from now on,sooner or later
first of all,at first
a little bit,a bit,a few,a couple of,kind of,sort of
a lot of,the rest of,a few,a couple of
so far,for now,no longer,not yet
as well,me too,as well as
even though,even if,no matter what,as long as,in case
so that,in order to
because of,due to,according to
instead of,rather than
pretty much,kind of,sort of
in front of,next to,over there
on my own,by myself
each other,one another,in common
have fun,have a good time,take it easy
take a break,take your time,have a seat,take it easy
get dressed,get ready
make a mistake,make sense
on the way,in the way
get lost,in trouble
get married,in love with
able to,about to,supposed to,had better,would rather,get used to
afraid of,interested in,proud of,good at
be careful,watch out
I mean,you know,by the way,to be honest,in fact
I see,I guess,of course
never mind,no problem
in fact,for example,such as
on the other hand,rather than
for good,from now on,no longer
all of a sudden,right away
no matter what,sooner or later
do your best,make a difference
that's it,I see
as if,such as
characteristic,quality
association,society
arise,appear
selection,variety
yield,generate
implement,apply
undertake,pursue
pace,speed
drag,slide
constitute,comprise
correspond,relate
tackle,fight
gear,stuff
psychological,mental
maintenance,service
snack,sandwich
girlfriend,boyfriend,bride,partner
handsome,gorgeous,beautiful,attractive,precious,cute
dumb,stupid,ridiculous,silly,pathetic,crazy
idiot,fool,clown
clever,smart,intelligent,brilliant,wise
incredible,unbelievable,fantastic,awesome
nasty,disgusting,awful,terrible,horrible,ugly,rude
awkward,uncomfortable,embarrassed,painful
miserable,sad,lonely,pathetic
brave,generous,loyal,honest
garbage,trash,dirt,waste
mud,dirt,soil,sand,ground
asleep,awake,tired
upstairs,downtown
avenue,highway,street,road
jet,plane,airplane,aircraft,helicopter
trunk,trailer,garage
brake,wheel,motor,engine
jar,bottle,cup,glass,bowl,can
cabinet,closet,drawer,shelf
pie,cake,toast,cookie
cherry,nut,grape,apple
belly,stomach,chest,lap,hip
heel,toe,foot,ankle,knee
lung,liver,heart,brain
clinic,hospital
surgeon,doctor,nurse
costume,outfit,dress,suit,uniform
sketch,portrait,illustration,poster,picture,tattoo
photographer,artist,dancer
parade,festival,party,celebration,Christmas
courage,strength,confidence,determination
rumor,secret,joke,story,tale
coincidence,accident,luck,mystery
bargain,deal,discount,offer
quit,resign,stop,leave,retire
beg,ask,pray
cheat,lie,steal
interrupt,disturb,bother
squeeze,press,grip,rub,push,hold
melt,freeze,burn
spill,pour,leak
slap,hit,kick
sneak,crawl,hide,escape
hop,dive,jump,leap
beep,buzz,whistle,ring
cheer,yell,shout,scream
cure,treat,recover
roast,fry,boil,bake,cook
someday,lately,afterwards,forever
honestly,seriously,truly,personally
genius,expert
scary,scared,afraid
bug,ant,bee,spider
turtle,frog,snake
exit,entrance,door,gate
bench,seat,chair,couch
basement,garage,closet,ceiling
buddy,friend,partner
drum,guitar,piano,instrument
needle,pin,nail
internet,web,website,online
all right,of course,sounds good,that's right,I see,for sure,no problem,go ahead,I guess,thank you
let's go,come on,here we go,hurry up,see you later
what happened,what's wrong,what's up,how are you
so much,too much,lots of,a lot of,pretty much,at all
out there,over there,over here,all over,at home,in trouble
all the way,all over
good night,see you later,good morning,good luck
or something,kind of,sort of,I guess
one day,next time,sooner or later,in the end
not even,not really,not at all,not yet,at all,no way,no longer
a long time,for a while,all the time,all day,every day,so far
all the time,every time,every day,as usual,all day,all night,at night
wait a minute,hold on,take your time,excuse me,take it easy
after all,in the end,at last
let's see,I see,I mean,I guess
in the morning,at night,last night,all night,every day,at first
forget it,never mind,no way,that's enough,no problem
as far as,as long as,so far
nice to meet you,how are you,good morning
don't worry,never mind,take it easy,be careful,no problem
talk to,talk about,listen to,look at,wait for,deal with,look for,shut up
think of,think about,come up with,find out,figure out
look like,look at,look after
shut up,calm down,go away,hang up,get out,hold on
worry about,think about,talk about,deal with
come out,go out,get out,come back,get off,go away,show up
get away,go away,get out,come out,move out
ask for,look for,wait for,pay for
get into,get in,go through,come in,get out
pay for,take care of,pay back,ask for,pick up,take back
believe in,count on,look for,think about
on the phone,on time,at home
in the middle of,at the end of,in front of,on top of,because of
let go,give up
resolution,intention,promise
accompany,attract
cope,love
climate,tail
integrate,include
equivalent,equal
owe,sell
grand,lovely
perceive,regard
beside,inside,beneath,behind
pour,eat
broadcast,show
nerve,chest
entertain,hunt
cheek,leg
come back,get in
proud of,in love with
drop off,get on
adopt,wed,neglect
settle,locate
strange,funny
shock,satisfaction
usual,daily
dear,huge
nevertheless,anyway
row,bottom
personality,gender
instruction,command
strange,different
integrate,involve
passion,interest
sake,hell
gorgeous,great,old
doll,athlete
snack,beer
accommodation,adjustment,change,help,improvement
ever since,from now on,so far,for a while,for good`;

/** palabra | español | clase | tema | definición | ejemplo */
export const DIARIO = `
thanks|gracias|adv|comunicacion|What you say when someone does something nice for you.|Thanks for the gift! I love it.
wow|¡guau!, ¡órale!|adv|comunicacion|You say this when something surprises you in a good way.|Wow! What a beautiful house!
jam|mermelada|n|comida|Fruit cooked with sugar until it is easy to spread.|She likes bread with butter and strawberry jam.
Christmas|Navidad|n|tiempo|A holiday in December when families give each other things.|What do you want for Christmas?
birthday|cumpleaños|n|tiempo|The day when you become one year older.|Happy birthday! How old are you today?
scared|asustado, con miedo|adj|sentimiento|Feeling that something bad could happen to you.|My son is scared of the dark.
tired|cansado|adj|cuerpo|When you need to rest or sleep.|I'm too tired to go out tonight.
awesome|increíble, genial|adj|cualidad|A word young people use for something very, very good.|The concert was awesome! I want to go again.
bye|adiós (informal)|adv|comunicacion|A short, friendly way to say goodbye.|Bye, Tom! See you tomorrow.
honey|miel|n|comida|Sweet food that bees make.|I put honey in my tea when I have a cold.
cheer|animar, echar porras|v|ocio|To shout for your team because you want it to win.|We all cheer for our team on Sundays.
girlfriend|novia|n|sentimiento|A girl or woman that someone goes out with.|My brother has a new girlfriend.
idiot|idiota|n|persona|A bad word for a person who does not think.|I felt like an idiot when I forgot her birthday.
boyfriend|novio|n|sentimiento|A boy or man that someone goes out with.|She met her boyfriend at work.
buddy|amigo, cuate|n|persona|An informal word for a good friend, often between men.|He's an old buddy of mine from school.
cute|lindo, tierno|adj|cualidad|Nice to look at, like a baby or a small dog.|Look at that puppy! It's so cute!
internet|internet|n|tecnologia|It joins computers and phones all over the world.|The internet is very slow today.
excited|emocionado, entusiasmado|adj|sentimiento|Very happy because something good is going to happen.|I'm so excited about our trip to New York!
airport|aeropuerto|n|viaje|The place where people go to fly to another city.|We have to be at the airport two hours before the flight.
quit|renunciar, dejar de|v|trabajo|To leave your job, or to stop doing something.|I want to quit my job and travel.
goodbye|adiós|adv|comunicacion|What you say when you leave someone.|She said goodbye and got on the train.
hungry|con hambre, hambriento|adj|cuerpo|When you need to eat something.|What's for dinner? I'm really hungry.
bathroom|baño|n|casa|The room with the shower and the toilet.|Excuse me, where's the bathroom?
cheat|hacer trampa|v|ley|To break the rules in a game or a test to win.|Don't cheat! I can see you looking at my cards.
honestly|sinceramente, la verdad|adv|comunicacion|Used to show that you are saying what you really think.|Honestly, I don't know what to do.
apple|manzana|n|comida|A round, red or green fruit; people make pie with it.|She eats an apple every morning.
beg|rogar, suplicar|v|comunicacion|To ask for something again and again because you need it badly.|I beg you, please don't tell my parents!
incredible|increíble|adj|cualidad|So good or so surprising that it does not seem real.|The view from up here is incredible!
yell|gritar|v|comunicacion|To say something in a very loud voice.|Don't yell at me! I'm right here.
congratulations|felicidades|adv|comunicacion|What you say when something good happens to someone.|Congratulations! I heard you passed the exam.
nut|nuez|n|comida|A dry, hard food that grows on trees, inside a shell.|I can't eat a single nut because of my allergy.
pants|pantalones, pantalón|n|objeto|Clothes with two long parts, one for each of your legs.|These pants are too long for me.
ridiculous|ridículo, absurdo|adj|cualidad|So silly that people laugh at it.|You look ridiculous in that hat!
dumb|tonto|adj|persona|Not good at thinking, or showing that someone did not think.|That was a dumb question. I'm sorry.
nail|clavo|n|trabajo|A thin piece of metal that you hit into a wall.|He put a nail in the wall to hang the photo.
asleep|dormido|adj|cuerpo|Sleeping, with your eyes closed.|Be quiet. The kids are asleep.
cure|curar|v|salud|To make a disease go away completely.|This medicine will cure your cough.
bug|bicho, insecto|n|naturaleza|A very small animal, often with six legs.|There's a bug in my soup!
brave|valiente|adj|persona|Not showing fear when there is a risk.|The brave little girl saved her brother.
lately|últimamente|adv|tiempo|In the last few days or weeks.|I haven't slept well lately.
funeral|funeral|n|familia|When people meet to say goodbye to a dead person.|Everyone wore black at the funeral.
pizza|pizza|n|comida|A flat, round dish with cheese on top, cut in pieces.|Let's order a pizza and watch a movie.
vacation|vacaciones|n|viaje|Days when you do not work or study, and often travel.|We're going to the beach on our vacation.
toilet|inodoro, escusado|n|casa|You sit on it in the bathroom.|The toilet is broken, so don't use it.
pill|pastilla|n|salud|Medicine in a small, round piece that you take with water.|Take one pill every eight hours.
lion|león|n|naturaleza|A big, wild cat with long hair around its head.|We heard a lion at the zoo.
fry|freír|v|comida|To cook something in hot oil.|First, fry the onion in a little oil.
boring|aburrido (que aburre)|adj|cualidad|Not interesting or fun at all.|The movie was so boring that I fell asleep.
battery|pila, batería|n|tecnologia|A thing inside a phone or a clock that gives it power.|My phone battery only lasts four hours.
tiger|tigre|n|naturaleza|A big, wild cat with black lines on its body.|A tiger can swim very well.
pin|alfiler|n|objeto|A small, sharp thing that holds paper or clothes together.|Use a pin to hold the two pieces of cloth together.
chef|chef, cocinero|n|trabajo|The person who prepares the food in a restaurant.|The chef came out to ask if we liked our dinner.
snake|serpiente, víbora|n|naturaleza|A long, thin animal without legs; its bite can kill you.|I saw a green snake in the grass.
duck|pato|n|naturaleza|A bird with a wide, flat mouth that lives near water.|A duck and her babies are swimming on the lake.
leak|gotear, tener una fuga|v|casa|When water or gas comes out through a small opening.|The roof starts to leak every time it rains.
trash|basura|n|casa|Old things that you throw away.|Don't forget to take out the trash tonight.
parking|estacionamiento|n|ciudad|The act of leaving your car in a place for some time.|Parking is free after six o'clock.
turkey|pavo|n|comida|A large farm bird that many American families eat in November.|We always have turkey for Thanksgiving dinner.
jealous|celoso|adj|sentimiento|Worried that the person you love may like someone else more.|He gets jealous when his girlfriend talks to other boys.
hug|abrazar|v|sentimiento|To put your arms around someone.|My kids always hug me when I get home.
genius|genio|n|persona|A person who thinks and learns much better than others.|You solved it in a minute? You're a genius!
scary|que da miedo|adj|sentimiento|Making you feel fear, like some movies or bad dreams.|I can't sleep after a scary movie.
juice|jugo|n|comida|A drink that you get when you press fruit.|I have a glass of orange juice every morning.
delicious|delicioso|adj|comida|Very, very good to eat.|This cake is delicious! Can I have some more?
lonely|solo, solitario (que se siente solo)|adj|sentimiento|Not happy because you have no friends or family with you.|She felt lonely when she moved to a new city.
scratch|rascar, rascarse|v|cuerpo|To move your nails over your skin again and again.|Don't scratch that mosquito bite!
baseball|beisbol|n|ocio|A sport where you hit a ball with a stick and run.|My dad took me to a baseball game last night.
monkey|mono, chango|n|naturaleza|An animal like a small person that lives in trees and jumps.|The monkey stole my banana!
exit|salida|n|lugar|The door you use to leave a building.|Where's the exit? We need to get out of here.
grandma|abuelita|n|familia|What children call the mother of their mother or father.|Grandma, can you tell me a story?
grandfather|abuelo|n|familia|The father of your mother or father.|My grandfather was born in 1935.
cookie|galleta|n|comida|A small, flat, sweet thing that children eat with milk.|Would you like a chocolate cookie?
handsome|guapo|adj|cuerpo|Good to look at; you usually say it about a man.|Your son is so handsome in that suit!
nightmare|pesadilla|n|cuerpo|A very bad dream.|I had a nightmare about a huge spider.
hip|cadera|n|cuerpo|The side of your body where your leg begins.|My grandmother fell and broke her hip.
candy|dulces, caramelos|n|comida|Small, sweet things that kids always want to buy in stores.|Too much candy is bad for your teeth.
pie|pay, tarta|n|comida|A round dessert, covered on top, with fruit inside.|Would you like a slice of apple pie?
hop|saltar en un pie, dar saltitos|v|movimiento|To move up and down on one foot.|How long can you hop on one foot?
highway|carretera, autopista|n|viaje|A big road where cars travel fast between cities.|There was an accident on the highway.
courage|valor, valentía|n|sentimiento|What you need to do something when you feel fear.|It took a lot of courage to tell the truth.
buzz|zumbar|v|naturaleza|To make a sound like a bee.|I heard a bee buzz past my ear.
sandwich|sándwich|n|comida|Two pieces of bread with some other food between them.|I had a cheese sandwich for lunch.
butter|mantequilla|n|comida|Food made from milk that you spread on hot bread.|I like bread with butter and jam.
midnight|medianoche|n|tiempo|Twelve at night, when a new day starts.|The party ended at midnight.
tattoo|tatuaje|n|cuerpo|A drawing on someone's body that never goes away.|He has a tattoo of a lion on his arm.
jet|avión, jet|n|viaje|A very fast plane.|The president travels in a private jet.
swimming|natación|n|ocio|The sport of moving through water.|Swimming is good exercise for your whole body.
sweat|sudar|v|cuerpo|To lose water from your body because you are hot.|I always sweat a lot when I run.
costume|disfraz|n|objeto|Clothes you wear to look like someone else at a party.|She wore a cat costume for Halloween.
precious|valioso, preciado|adj|dinero|Worth a lot, or loved very much.|Water is precious in the desert.
gym|gimnasio|n|ocio|A building where people pay to exercise.|I go to the gym three times a week.
download|descargar, bajar|v|tecnologia|To copy something from the internet to your phone or computer.|You can download the app for free.
app|aplicación|n|tecnologia|A small program on your phone.|This app helps you learn English.
gorgeous|hermoso, guapísimo|adj|cualidad|Very, very beautiful.|You look gorgeous in that dress!
whistle|silbar, chiflar|v|comunicacion|To make a high sound by sending air through your lips.|My dog comes when I whistle.
dive|echarse un clavado, bucear|v|ocio|To enter the water with your head and arms first.|You can't dive here. The water isn't deep.
doll|muñeca|n|ocio|A toy that looks like a small person.|The little girl sleeps with her doll.
bean|frijol|n|comida|Small, black or red food that people often eat with rice.|There was only one bean left on his plate.
rope|cuerda, soga|n|objeto|Very strong string that you use to tie or pull things.|They tied the boat to the dock with a rope.
afterwards|después|adv|tiempo|Later; when something has finished.|We had dinner and went dancing afterwards.
pan|sartén|n|comida|You use it on the fire to fry eggs or fish.|Heat some oil in the pan, and then add the eggs.
garage|cochera, garaje|n|casa|The part of a house where you keep the car.|Please put the car in the garage.
basketball|basquetbol, baloncesto|n|ocio|A sport where tall players throw a ball through a ring.|He's very tall, so he's good at basketball.
clever|listo, ingenioso|adj|persona|Quick to understand and good at finding answers.|She's very clever. She always finds the answer before me.
disgusting|asqueroso|adj|cualidad|So bad that it makes you feel sick.|There's a disgusting smell in the fridge.
outfit|conjunto, atuendo|n|objeto|All the clothes that you wear together.|I bought a new outfit for the party.
lung|pulmón|n|cuerpo|One of the two parts of the body that fill with air.|Smoking can damage your lung tissue.
drum|tambor|n|arte|A round instrument that you hit to make music.|Someone was playing a drum in the street.
soup|sopa|n|comida|Hot, liquid food that you often eat when you have a cold.|My mom makes chicken soup when I'm sick.
makeup|maquillaje|n|cuerpo|Color that many women put on their eyes and lips.|She never wears makeup to work.
rude|grosero, maleducado|adj|persona|Not showing respect to other people.|It's rude to talk with your mouth full.
hammer|martillo|n|trabajo|A heavy tool that you use to hit nails.|Be careful with that hammer! You'll hit your thumb.
upstairs|arriba, en el piso de arriba|adv|casa|On a higher floor of the house.|The bedrooms are upstairs.
slap|dar una cachetada, dar una bofetada|v|accion|To hit someone in the face with an open hand.|In the movie, she tries to slap him.
melt|derretirse|v|comida|To become soft or liquid because of heat.|Eat your ice cream before it starts to melt!
sauce|salsa|n|comida|A liquid that you put on food to make it taste better.|This sauce is too spicy for me.
bake|hornear|v|comida|To cook something, like a cake, in an oven.|Let's bake some cookies this afternoon.
rub|frotar, tallar|v|cuerpo|To press and move your hand on something again and again.|Don't rub your eyes with dirty hands.
nasty|desagradable, malo|adj|persona|Very bad, or not kind at all.|He made a nasty comment about my clothes.
clinic|clínica|n|salud|A small place where doctors see patients.|I took my son to the clinic because of his cough.
interrupt|interrumpir|v|comunicacion|To speak while another person is still speaking.|Please don't interrupt me when I'm talking.
downtown|centro de la ciudad|n|ciudad|The central part of a city, with many offices and stores.|The city's downtown is full of restaurants and old buildings.
annoying|molesto, irritante|adj|cualidad|Making you a little angry, like a noise that does not stop.|That noise is so annoying! Make it stop.
awake|despierto|adj|cuerpo|Not sleeping.|Are you still awake? It's two in the morning!
bride|novia (el día de la boda)|n|familia|The woman who gets married, on that day.|The bride wore a long white dress.
rumor|rumor, chisme|n|comunicacion|Something people say that may not be true.|I heard a rumor that he's leaving the company.
bored|aburrido (que siente aburrimiento)|adj|sentimiento|Not interested because you have nothing fun to do.|The kids are bored because it's raining.
thunder|trueno|n|naturaleza|A big sound that comes after a strong light in a storm.|My dog hides under the bed when he hears thunder.
painful|doloroso|adj|salud|Causing pain.|The doctor said it wouldn't be painful.
cabinet|gabinete, alacena|n|casa|A box with doors on a kitchen wall, for glasses or food.|The glasses are in the cabinet above the sink.
glove|guante|n|objeto|It covers your hand and every finger when it is cold.|I lost a glove, and now my hand is freezing.
beef|carne de res|n|comida|The meat of a cow.|Do you want beef or chicken in your tacos?
rabbit|conejo|n|naturaleza|A small animal with long ears that jumps and runs fast.|The rabbit ran away when it saw the dog.
elephant|elefante|n|naturaleza|A very big, gray animal with a long nose.|We saw an elephant with her baby at the zoo.
spider|araña|n|naturaleza|A small animal with eight legs that catches flies.|There's a big, black spider in the bathtub!
dirt|tierra, mugre|n|casa|Dry ground, or the brown marks it leaves on your shoes.|Your shoes are covered in dirt!
avenue|avenida|n|ciudad|A wide street in a city.|The store is on Fifth Avenue.
wallet|cartera, billetera|n|dinero|You keep money and cards in it, in your pocket.|Someone stole my wallet on the subway.
fever|fiebre, calentura|n|salud|When your body is too hot because of a disease.|The baby has a fever, so we called the doctor.
frozen|congelado|adj|comida|So cold that it is completely hard.|We bought frozen fish at the supermarket.
soccer|futbol|n|ocio|The most popular sport in Mexico, played with your feet.|My son plays soccer in the park every Sunday.
toast|pan tostado|n|comida|Bread that you heat until it is brown and hard.|I had toast with butter for breakfast.
surgeon|cirujano|n|salud|A doctor who operates on people.|The surgeon operated on his heart for six hours.
lap|regazo, piernas|n|cuerpo|The top of your legs when you are sitting.|The cat fell asleep on my lap.
sneak|entrar o salir a escondidas|v|movimiento|To go to a place without letting anyone see you.|He tried to sneak out of the house at night.
dancer|bailarín, bailarina|n|arte|A person who moves to music as a job.|She's a dancer in a famous ballet company.
brake|freno|n|viaje|The part of a car or bike that makes it stop.|Step on the brake! The light is red.
helicopter|helicóptero|n|viaje|It can fly straight up and stay in one place.|A helicopter took the injured man to the hospital.
couch|sofá|n|casa|A long, soft seat at home for two or three people.|He fell asleep on the couch in front of the TV.
stairs|escaleras|n|casa|You walk up or down them to get to another floor.|The elevator is broken, so we have to take the stairs.
closet|clóset, armario|n|casa|A small space in a room where you hang your clothes.|Your black dress is in the closet.
swallow|tragar|v|comida|To make food or drink go down from your mouth.|My throat hurts when I swallow.
garbage|basura|n|casa|Things you do not want and throw away.|Whose turn is it to take out the garbage?
basement|sótano|n|casa|The part of a house that is under the ground.|We keep our old furniture in the basement.
awkward|incómodo (una situación, un silencio)|adj|sentimiento|When nobody knows what to say or do in a situation.|There was an awkward silence after his joke.
bench|banca, banco (para sentarse)|n|ciudad|A long seat in a park.|An old man was sitting on a bench in the park.
photographer|fotógrafo|n|arte|A person who takes pictures as a job.|The photographer asked us to smile.
stadium|estadio|n|ocio|A very large place where people watch sports.|The stadium was full for the final game.
unbelievable|increíble, de no creerse|adj|cualidad|So surprising that you almost think it is a lie.|It's unbelievable how fast children grow!
boil|hervir|v|comida|To make water so hot that it moves and becomes gas.|Boil the water before you add the pasta.
shave|rasurarse, afeitarse|v|cuerpo|To cut the hair on your face.|My dad has to shave every morning.
ambulance|ambulancia|n|salud|It takes people to the hospital very quickly.|Call an ambulance! She can't breathe!
jar|frasco|n|comida|A round glass box for food, with a top that turns.|I can't open this jar of jam.
mall|centro comercial|n|ciudad|A big building with many stores inside.|We went to the mall to buy some shoes.
elevator|elevador, ascensor|n|ciudad|It carries people up and down inside a tall building.|Take the elevator to the tenth floor.
recipe|receta (de cocina)|n|comida|A list of steps that tells you how to cook something.|This is my grandmother's recipe for chicken soup.
shy|tímido|adj|persona|Nervous when you have to talk to people you do not know.|She's too shy to speak in front of the class.
heel|talón, tacón|n|cuerpo|The back part of your foot.|I have a small cut on my left heel.
jazz|jazz|n|arte|A type of music that began in New Orleans around 1900.|They play live jazz at this bar on Fridays.
beep|pitar, sonar|v|tecnologia|To make a short, high sound, like a machine.|The microwave will beep when your food is ready.
intelligent|inteligente|adj|persona|Good at learning and understanding.|Dogs are very intelligent animals.
sock|calcetín|n|objeto|You wear it inside your shoe to keep your foot warm.|I found one sock, but where's the other?
grandpa|abuelito|n|familia|What children call the father of their mother or father.|Grandpa always falls asleep in his chair after lunch.
passport|pasaporte|n|viaje|A small book with your photo that lets you enter other countries.|Don't forget your passport! We're flying to Canada.
goat|cabra, chivo|n|naturaleza|A farm animal like a sheep, with a beard.|The goat ate my hat!
someday|algún día|adv|tiempo|At a time in the future, but you do not know when.|I'd like to visit Japan someday.
poster|póster, cartel|n|arte|A big picture that you put on a wall.|He has a poster of his favorite band in his room.
salad|ensalada|n|comida|Cold food made of raw vegetables, with oil on top.|I'll have a green salad with my fish.
blanket|cobija, manta|n|casa|A big, warm cover for your bed.|It's cold tonight. Do you want another blanket?
squeeze|apretar, exprimir|v|accion|To press something hard with your hand.|Squeeze the lemon over the fish.
spill|derramar|v|comida|To let a drink fall out of its glass without wanting to.|Be careful not to spill your coffee.
generous|generoso|adj|persona|Happy to give money, time or help to others.|It was very generous of you to pay for dinner.
beard|barba|n|cuerpo|The hair that covers the lower part of a man's face.|My dad has a long, gray beard.
burger|hamburguesa|n|comida|Round bread with a piece of hot meat inside.|He ordered a burger with extra cheese.
crawl|gatear|v|movimiento|To move on your hands and knees, like a baby.|The baby is learning to crawl.
candle|vela|n|casa|You light it on a birthday cake, or when the power fails.|She lit a candle because the lights went out.
trunk|cajuela, maletero|n|viaje|The space at the back of a car for your bags.|Put your suitcase in the trunk.
trailer|remolque|n|viaje|It has wheels but no engine, and a car pulls it.|He pulled the boat to the lake on a trailer.
pathetic|patético|adj|cualidad|So bad or weak that you feel sorry or want to laugh.|What a pathetic excuse! Nobody will believe that.
turtle|tortuga|n|naturaleza|A slow animal with four short legs and a hard shell.|We saw a big turtle on the beach.
homework|tarea|n|estudio|Work from school that you do at home.|I can't go out. I have a lot of homework.
headache|dolor de cabeza|n|salud|A pain above your eyes or in your head.|Turn off the music, please. I have a headache.
corn|maíz, elote|n|comida|Yellow or white food from a tall plant, used for tortillas.|I love grilled corn with chili and lime.
clown|payaso|n|ocio|A person with a red nose who makes children laugh.|There was a clown at my son's birthday party.
needle|aguja|n|salud|A doctor puts it in your arm to take some blood.|I close my eyes when the nurse takes out the needle.
grip|agarrar con fuerza|v|accion|To close your hand around something and not let it go.|Grip the rope with both hands.
loyal|leal|adj|persona|Always on the side of your friends.|Dogs are loyal to their owners.
banana|plátano, banana|n|comida|A long fruit; you take off its yellow outside before eating.|The monkey is eating a banana.
soap|jabón|n|casa|You use it with water to clean your hands.|Wash your hands with soap and water.
towel|toalla|n|casa|You use it to dry your body after a shower.|There's a clean towel next to the shower.
pepper|pimienta|n|comida|Black stuff that goes on food together with salt.|This soup needs a little pepper.
selfish|egoísta|adj|persona|Thinking only about yourself and never about others.|Don't be selfish. Share your candy with your sister.
lightning|relámpago, rayo|n|naturaleza|The strong light that you see for a second in a storm.|The tree was hit by lightning during the storm.
belly|panza, barriga|n|cuerpo|The front of your body, where your stomach is.|My dog loves it when I touch his belly.
uncomfortable|incómodo|adj|sentimiento|Not relaxed, or not nice to sit or lie on.|These shoes are very uncomfortable.
parade|desfile|n|ocio|When people walk down the street with music on a special day.|Thousands of people came to see the parade.
snack|refrigerio, botana|n|comida|A little food that you eat between meals.|I always bring a snack to school.
purple|morado|adj|arte|The color you get when you mix red and blue.|Grapes can be green or purple.
cherry|cereza|n|comida|A very small, round, red fruit that grows on trees.|She put a cherry on top of the cake.
miserable|muy infeliz, desdichado|adj|sentimiento|So sad that you can't enjoy anything in your life.|He felt miserable after his girlfriend left him.
coincidence|coincidencia|n|pensar|When two things happen together, but nobody planned it.|You're from Lima too? What a coincidence!
hockey|hockey|n|ocio|A team sport that people play on ice with a long stick.|They play hockey on the frozen lake.
liver|hígado|n|cuerpo|A large part inside your body, near the stomach, that cleans blood.|Alcohol is bad for your liver.
nephew|sobrino|n|familia|The son of your brother or sister.|My sister had a baby boy, so I have a nephew!
lamp|lámpara|n|casa|It gives light in a room, often on a table.|Turn on the lamp if you want to read.
puzzle|rompecabezas|n|ocio|A game where you join many small pieces to form a picture.|We finished a puzzle with a thousand pieces.
lemon|limón (amarillo)|n|comida|A yellow fruit that people press over fish.|I like tea with a little lemon.
embarrassed|avergonzado, apenado|adj|sentimiento|When your face goes red because people saw your mistake.|I was so embarrassed when I forgot her name.
bucket|cubeta, balde|n|casa|You carry water in it when you clean the floor.|He filled the bucket with water and soap.
puppy|cachorro (de perro)|n|naturaleza|A baby dog.|We got a puppy for Christmas.
diary|diario|n|estudio|A private book where you write about your day.|My sister got angry because I read her diary.
mud|lodo, barro|n|naturaleza|Wet ground after a lot of rain.|The kids came home covered in mud.
bargain|ganga|n|dinero|Something good that you buy for very little money.|Only ten dollars? What a bargain!
champagne|champaña|n|comida|A wine with gas that people open on very special days.|We opened a bottle of champagne at midnight.
thumb|pulgar|n|cuerpo|The short, thick finger that is apart from the others.|The baby is sucking his thumb.
roast|asar, rostizar|v|comida|To cook a big piece of meat in the oven.|We roast a turkey every Christmas.
sketch|boceto, dibujo|n|arte|A quick drawing without many details.|He made a quick sketch of the house.
laptop|computadora portátil, laptop|n|tecnologia|A small computer that you can carry with you.|She takes her laptop to every class.
purse|bolsa (de mujer)|n|objeto|A small bag where a woman carries her money and phone.|She keeps a small mirror in her purse.
twins|gemelos|n|familia|Two children born to the same mother on the same day.|The twins look so similar that I can't tell who is who.
ceiling|techo (por dentro)|n|casa|The top of a room, above your head.|There's a spider on the ceiling!
steak|bistec, filete|n|comida|A large, flat piece of meat from a cow.|How would you like your steak, sir?
mechanic|mecánico|n|trabajo|A person who fixes cars.|The mechanic says my car needs new brakes.
laundry|ropa sucia, lavado de ropa|n|casa|All the clothes that you need to clean.|I do my laundry on Sundays.
zoo|zoológico|n|ciudad|A place where you pay to see lions and other animals.|The children saw a lion and two bears at the zoo.
pillow|almohada|n|casa|You put your head on it when you sleep.|I can't sleep without my pillow.
motorcycle|motocicleta, moto|n|viaje|It has two wheels and a strong engine.|He rides his motorcycle to work.
tomato|jitomate, tomate|n|comida|Round, red food that goes in a salad or a burger.|Put some lettuce and tomato on my sandwich, please.
helmet|casco|n|objeto|A hard hat that protects your head on a bike.|Wear a helmet when you ride your bike.
chew|masticar|v|comida|To break food with your teeth before you swallow it.|Chew your food slowly.
grocery|de abarrotes|adj|ciudad|About a store that sells food.|There's a small grocery store on the corner.
soda|refresco|n|comida|A cold, sweet drink with a lot of gas in it.|Would you like water or soda with your burger?
wrist|muñeca (de la mano)|n|cuerpo|The part of your body between your hand and your arm.|He wears a gold watch on his left wrist.
ham|jamón|n|comida|Meat from the leg of a pig, often eaten cold.|I'll have a ham and cheese sandwich.
bacon|tocino|n|comida|Long, flat pieces of meat from a pig, for the morning.|He had bacon and eggs for breakfast.
butterfly|mariposa|n|naturaleza|A small animal with big, beautiful wings of many colors.|A yellow butterfly landed on my hand.
bee|abeja|n|naturaleza|A small animal that can fly and that makes honey.|A bee was flying around the flowers.
skate|patinar|v|ocio|To move over ice with special shoes.|I want to learn to skate this winter.
frog|rana|n|naturaleza|A small, green animal that jumps and lives near water.|The frog jumped into the water.
receipt|recibo, ticket de compra|n|dinero|The paper you get after you pay in a store.|Keep the receipt in case you want to return the shoes.
password|contraseña|n|tecnologia|A secret word or number that opens your email or phone.|I forgot my password, so I can't read my email.
fridge|refrigerador, refri|n|casa|A cold box in the kitchen where you keep food fresh.|Put the milk back in the fridge.
chin|barbilla, mentón|n|cuerpo|The part of your face below your mouth.|He has a small cut on his chin.
underwear|ropa interior|n|objeto|The clothes you wear under your other clothes.|I packed three shirts and some clean underwear.
onion|cebolla|n|comida|White, round food that makes you cry when you cut it.|I don't like raw onion in my salad.
ant|hormiga|n|naturaleza|A very small animal that works in big groups under the ground.|There's an ant in the sugar!
sunny|soleado|adj|naturaleza|With a lot of sun and no clouds.|It's a sunny day, so let's go to the beach.
oven|horno|n|casa|You put food inside this machine to cook it with dry heat.|The cake has to stay in the oven for an hour.
ankle|tobillo|n|cuerpo|The part of your body between your foot and your leg.|She hurt her ankle when she was running.
pork|carne de cerdo|n|comida|The meat of a pig.|She doesn't eat pork because of her religion.
fork|tenedor|n|comida|A tool with three or four points for eating.|The fork goes on the left of the plate.
airplane|avión|n|viaje|It has two wings and carries people through the air.|It was my first time on an airplane, and I was nervous.
rainbow|arcoíris|n|naturaleza|A line of many colors in the sky after the rain.|Look at that rainbow over the mountains!
surf|surfear|v|ocio|To stand on something flat and ride the waves of the sea.|He learned to surf in Hawaii.
necklace|collar|n|objeto|A beautiful chain that you wear around your neck.|He gave her a pearl necklace.
dessert|postre|n|comida|The sweet food that you eat at the end of dinner.|We had ice cream for dessert.
drawer|cajón|n|casa|The part of a desk that you pull out to open.|The forks are in the top drawer.
bicycle|bicicleta|n|viaje|It has two wheels, and you move it with your legs.|He goes to work by bicycle, even in winter.
roommate|compañero de cuarto|n|casa|A person who shares a house or room with you.|My roommate never washes the dishes.
cleaner|persona de limpieza|n|trabajo|A person who is paid to clean an office or a house.|The cleaner comes to our office every night.
pencil|lápiz|n|estudio|You draw with it, and its marks are easy to remove.|Please use a pencil, not a pen, for the test.
subway|metro (tren subterráneo)|n|ciudad|A train that runs under a city.|It's faster to take the subway than a taxi.
sausage|salchicha|n|comida|Meat in a long, round shape; a hot dog has one inside.|He put a sausage in the bread and added mustard.
peel|pelar|v|comida|To take off the outside part of a fruit.|Can you peel an orange for me?
vacuum|aspiradora|n|casa|A machine that cleans the floor and makes a lot of noise.|My cat is afraid of the vacuum.
jeans|jeans, pantalones de mezclilla|n|objeto|Strong, usually blue, pants that people wear every day.|He wears jeans and a T-shirt every day.
niece|sobrina|n|familia|The daughter of your brother or sister.|My niece is five, and she calls me Uncle Leo.
spoon|cuchara|n|comida|You use it to eat soup or to stir your drink.|I need a spoon for my soup.
toe|dedo del pie|n|cuerpo|One of the five small parts at the end of your foot.|Ouch! I hit my toe on the table.
upload|subir (a internet)|v|tecnologia|To put a picture or video online, for others to see.|I'm going to upload the photos from the party.
polite|educado, cortés|adj|persona|Showing respect when you speak to other people.|He's very polite. He always says "please" and "thank you."
glue|pegamento|n|objeto|A thick liquid that sticks things together when it dries.|I fixed the broken plate with glue.
dentist|dentista|n|salud|A doctor who fixes your teeth when they cause you pain.|I hate going to the dentist.
shorts|pantalones cortos, shorts|n|objeto|Pants that end above your knees, for summer.|It's too cold to wear shorts today.
sweater|suéter|n|objeto|Warm clothes for your top half, worn under a coat.|Put on a sweater if you're cold.
stubborn|terco|adj|persona|Never changing your mind, even when you are wrong.|My grandfather is so stubborn! He never listens to anyone.
waiter|mesero|n|trabajo|A man who brings food to your table.|We asked the waiter for the check.
mushroom|champiñón, hongo|n|comida|Food that looks like a small umbrella and grows in the forest.|Don't eat that mushroom! It could be poisonous.
noodle|fideo, tallarín|n|comida|A long, thin piece of food, often in soup.|He had a noodle on his chin, and everyone laughed.
ruler|regla|n|estudio|You use it to draw straight lines or to measure something short.|Use a ruler to draw a straight line.
umbrella|paraguas|n|objeto|You hold it over your head when it rains.|Take an umbrella. It's going to rain.
perfume|perfume|n|cuerpo|A liquid with a nice smell that you put on your body.|What perfume are you wearing? It smells wonderful.
grape|uva|n|comida|A small, round fruit that wine is made from.|She ate one grape and gave me the rest.
peach|durazno|n|comida|A soft, round fruit with short hair on the outside.|This peach is so sweet and juicy!
thirsty|con sed, sediento|adj|cuerpo|When you need to drink some water.|I'm thirsty. Can I have some water?
flu|gripe, influenza|n|salud|A disease like a bad cold that many people get every winter.|She's in bed with the flu.
bracelet|pulsera|n|objeto|A beautiful chain or ring that you wear around your wrist.|She has a silver bracelet on her wrist.
blink|parpadear|v|cuerpo|To close and open your eyes very quickly.|Try not to blink when I take the photo.
marker|marcador, plumón|n|estudio|A thick pen that teachers use to write on the board.|The teacher wrote on the board with a red marker.
t-shirt|playera, camiseta|n|objeto|A light shirt for summer, with short arms and no buttons.|He's wearing jeans and a white T-shirt.`;

/** Clases propias: vp (verbo con partícula) y expr (expresión). */
export const EXPRESIONES = `
all right|está bien, de acuerdo|expr|comunicacion|Okay; yes, I agree.|All right, let's do it your way.
come on|ándale, vamos|vp|comunicacion|Said to make someone go faster or try harder.|Come on! We're going to miss the bus.
out of|de adentro de, fuera de|expr|lugar|From inside a place or thing.|She took a letter out of her bag.
look at|mirar, ver|vp|cuerpo|To turn your eyes to something.|Look at this photo! You were so young.
thank you|gracias|expr|comunicacion|What you say when someone helps you.|Thank you for your help!
I'm sorry|lo siento, perdón|expr|comunicacion|What you say when you did something wrong.|I'm sorry I'm late. I missed the bus.
get out|salir, bajarse|vp|movimiento|To leave a room, a building or a car.|There's a fire! Everybody get out!
you know|ya sabes, este...|expr|comunicacion|People say it while they think of the next word.|It was, you know, a really strange night.
talk about|hablar de|vp|comunicacion|To say things on a certain subject.|Let's talk about your plans for the summer.
I mean|o sea, quiero decir|expr|comunicacion|Used to explain or correct what you just said.|Let's meet on Tuesday. I mean, Wednesday.
of course|claro, por supuesto|expr|comunicacion|Yes, sure; there is no doubt.|"Can I use your phone?" "Of course! Here it is."
talk to|hablar con|vp|comunicacion|To have a conversation with someone.|I need to talk to my boss about my vacation.
let's go|vámonos, vamos|expr|movimiento|What you say when you want everybody to leave with you.|Come on, let's go! The movie starts at eight.
go on|seguir, continuar|vp|accion|To continue.|Please go on with your story. I'm listening.
right now|ahora mismo|expr|tiempo|At this moment.|I can't talk right now. I'm driving.
the same|lo mismo, el mismo, la misma|expr|cualidad|Not different.|My sister and I like the same music.
look like|parecer, parecerse a|vp|cuerpo|To have the same face or appear the same as someone.|You look like your mother.
be right|tener razón|expr|pensar|To have the correct opinion or answer.|You may be right, but I'm not sure.
look for|buscar|vp|accion|To try to find something.|Can you help me look for my glasses?
what happened|qué pasó|expr|comunicacion|A question to learn about something that is already over.|You're all wet! What happened?
a lot of|mucho, muchos|expr|cantidad|A large number or amount of something.|There were a lot of people at the concert.
come back|regresar, volver|vp|movimiento|To return to this place.|When will you come back from your trip?
a few|unos cuantos, algunos|expr|cantidad|Some, but not many.|I have a few questions about the class.
listen to|escuchar|vp|cuerpo|To pay attention to a sound, like music.|I listen to music on the bus.
excuse me|disculpe, con permiso|expr|comunicacion|What you say to a stranger before you ask something.|Excuse me, where's the nearest bank?
what about|¿y...?, ¿qué hay de...?|expr|comunicacion|Used to ask the same question about another person or thing.|I'm having coffee. What about you?
get in|subirse (a un auto), entrar|vp|movimiento|To enter a car or a taxi.|Get in the car! We're late.
supposed to|se supone que|expr|ley|Used for something that people expect you to do.|You're supposed to be in class right now.
come in|entrar, pasar|vp|movimiento|To enter a room or a house.|The door is open. Please come in!
I guess|supongo|expr|comunicacion|Used when you are not very sure of your answer.|"Are you coming?" "I guess. I have nothing else to do."
so much|tanto|expr|cantidad|To a very great degree, or a very large amount.|I miss you so much!
think about|pensar en|vp|pensar|To have someone or something in your mind.|I think about you every day.
out there|allá afuera|expr|lugar|In the world, or in a place that is not in here.|Take a coat. It's freezing out there.
go back|regresar, volver (allá)|vp|movimiento|To return to the place where you were before.|I forgot my keys, so I have to go back home.
kind of|algo, más o menos|expr|grado|To some degree, but not completely.|The movie was kind of boring.
at least|por lo menos, al menos|expr|cantidad|Not less than a number.|You need to sleep at least seven hours.
get back|volver, regresar|vp|movimiento|To return to your house or office after a trip.|What time did you get back from the party?
don't worry|no te preocupes|expr|comunicacion|What you say to make someone feel better.|Don't worry. Everything will be fine.
find out|averiguar, enterarse de|vp|pensar|To get information about something you did not know.|I want to find out who took my lunch.
able to|capaz de, poder|expr|accion|When you can do something.|Will you be able to come tomorrow?
that's why|por eso|expr|conectores|Used before the result of what you just said.|I overslept. That's why I'm late.
wait for|esperar (a alguien o algo)|vp|tiempo|To stay in a place until someone comes.|I'll wait for you outside the bank.
at all|para nada, en absoluto|expr|grado|Used to make "not" stronger.|I don't like coffee at all.
think of|pensar en, ocurrírsele a uno|vp|pensar|To have an idea or a name come into your mind.|I can't think of a good name for the cat.
each other|el uno al otro, entre sí|expr|persona|Used when I do something to you and you do the same.|They love each other very much.
a bit|un poco|expr|cantidad|To a small degree; not very.|I'm a bit tired. Let's go home.
take care of|cuidar, encargarse de|vp|familia|To give someone or something what they need.|Nurses take care of sick people.
last night|anoche|expr|tiempo|Yesterday, after it got dark.|I didn't sleep well last night.
shut up|callarse|vp|comunicacion|To stop talking; it is not a nice thing to say.|Shut up! I'm trying to watch the movie.
that's it|eso es todo, exacto|expr|comunicacion|Used to say that something is finished or correct.|Add some salt, and that's it! Your soup is ready.
that's right|así es, correcto|expr|comunicacion|Yes; what you said is true.|"You're from Peru, aren't you?" "That's right."
pick up|recoger, levantar|vp|accion|To take something from the floor with your hand.|Please pick up your toys from the floor.
how about|¿qué tal...?, ¿qué te parece...?|expr|comunicacion|Used to suggest something.|I'm hungry. How about a pizza?
worry about|preocuparse por|vp|sentimiento|To have something bad in your mind that may happen.|You don't have to worry about the money.
feel like|tener ganas de|expr|sentimiento|To want something, or to want to do something.|I feel like eating pizza tonight.
over there|allá, por allá|expr|lugar|In a place that you can see but that is not near.|Do you see that house over there? It's mine.
hold on|esperar (un momento)|vp|comunicacion|To wait for a short time, often on the phone.|Hold on, please. I'll see if he's here.
how long|cuánto tiempo|expr|tiempo|Used to ask about an amount of time.|How long does it take to get there?
get up|levantarse|vp|cuerpo|To leave your bed in the morning.|She has to get up early for work.
over here|aquí, por acá|expr|lugar|In or to the place where I am.|Come over here and look at this.
too much|demasiado|expr|cantidad|More than you need or want.|Don't eat too much, or you'll feel sick.
wake up|despertarse|vp|cuerpo|To stop sleeping.|I wake up at six, even on Sundays.
because of|debido a, a causa de|expr|conectores|Used before the thing that made something happen.|We stayed at home because of the storm.
make sure|asegurarse de|vp|pensar|To check that something is true or done.|Make sure that you lock the door when you leave.
the rest of|el resto de|expr|cantidad|What is left of something.|I'll finish the rest of my sandwich later.
about to|a punto de|expr|tiempo|Going to do something in a very short time.|Hurry! The train is about to leave.
come from|venir de, ser de|vp|lugar|To have been born in a certain place.|I come from a small town in the north of Mexico.
what's wrong|qué tienes, qué pasa|expr|comunicacion|What you ask when someone looks worried.|You look sad. What's wrong?
come out|salir|vp|movimiento|To leave a place where you were inside.|He went into the store and didn't come out for an hour.
how are you|cómo estás|expr|comunicacion|What you ask to know if a person feels well.|Hi, Laura! How are you today?
no way|¡de ninguna manera!, ¡no puede ser!|expr|comunicacion|A strong answer that means you will never do it.|"Will you jump?" "No way! It's too high."
go out|salir (a divertirse)|vp|ocio|To leave your house to have fun.|Do you want to go out for dinner tonight?
all over|por todo, por todas partes|expr|lugar|In every part of a place.|There were toys all over the floor.
get off|bajarse (del autobús, del tren)|vp|viaje|To leave a bus or a train.|Where do I get off for the museum?
good night|buenas noches (al despedirse)|expr|comunicacion|What you say before you go to bed.|Good night, Dad. See you tomorrow.
or something|o algo así|expr|comunicacion|Used when you are not sure of what you said.|His name is Mark or Mike or something.
figure out|entender, descifrar|vp|pensar|To find an answer by thinking hard.|I can't figure out how this phone works.
what's up|¿qué onda?, ¿qué pasa?|expr|comunicacion|An informal way to ask a friend how things are.|Hey, Mike! What's up?
get on|subirse (al autobús, al tren)|vp|viaje|To enter a bus or a train.|We have to get on the next bus.
one day|un día, algún día|expr|tiempo|At some time in the future or in the past.|One day, I'm going to live by the sea.
I'm afraid|me temo que, lamentablemente|expr|comunicacion|A nice way to begin when you give bad news.|I'm afraid we don't have any rooms tonight.
sit down|sentarse|vp|movimiento|To put yourself in a chair.|Please come in and sit down.
as well|también|expr|conectores|Also, too.|She speaks English, and French as well.
give up|rendirse, darse por vencido|vp|sentimiento|To stop trying.|English is hard, but don't give up!
in front of|enfrente de, delante de|expr|lugar|On the side where your eyes look, not behind you.|There's a tall man in front of me, and I can't see.
not even|ni siquiera|expr|grado|Used to show surprise that something small did not happen.|He left and did not even say goodbye.
go ahead|adelante, hágalo|vp|comunicacion|Said to tell someone that they can do it.|"Can I ask you something?" "Sure, go ahead."
a long time|mucho tiempo|expr|tiempo|Many hours, days or years.|I haven't seen him in a long time.
deal with|lidiar con, ocuparse de|vp|accion|To do what is necessary to end a problem.|I have to deal with an angry customer.
a couple of|un par de|expr|cantidad|Two, or maybe three.|I'll be back in a couple of minutes.
good morning|buenos días|expr|comunicacion|What you say when you meet someone early in the day.|Good morning, class! Please open your books.
get away|escapar, alejarse|vp|movimiento|To leave a place or person, often quickly.|The thief tried to get away on a motorcycle.
have no idea|no tener ni idea|expr|pensar|To not know something at all.|I have no idea where my keys are.
put on|ponerse (ropa)|vp|cuerpo|To start wearing clothes.|Put on your coat. It's cold outside.
even if|incluso si, aunque|expr|conectores|It does not matter whether something happens or not.|I'll go to the party even if you don't come.
every day|todos los días|expr|tiempo|From Monday to Sunday, always.|I walk my dog every day before work.
ask for|pedir|vp|comunicacion|To say that you want someone to give you something.|If you need help, just ask for it.
as long as|siempre y cuando|expr|conectores|Only if.|You can go out as long as you finish your homework first.
go down|bajar|vp|cantidad|To become less or lower.|I hope the price of gas will go down soon.
a little bit|un poquito|expr|cantidad|A small amount; not much.|I speak a little bit of French.
as soon as|en cuanto, tan pronto como|expr|tiempo|Immediately after something happens.|Call me as soon as you arrive.
get into|entrar en, meterse en|vp|movimiento|To enter a place, or a difficult situation.|How did the thief get into the house?
be careful|ten cuidado|expr|comunicacion|Said to tell someone that there could be a risk.|Be careful! The floor is wet.
check out|dejar el hotel, echar un vistazo a|vp|viaje|To pay and leave a hotel.|We have to check out before noon.
all the time|todo el tiempo|expr|tiempo|Always, or very often.|My brother plays video games all the time.
good luck|buena suerte|expr|comunicacion|You say this to someone before a test or a game.|Good luck with your exam tomorrow!
work on|trabajar en|vp|trabajo|To spend time making or improving something.|I have to work on my presentation tonight.
wait a minute|espera un momento|expr|comunicacion|Said to make someone stop for a short time.|Wait a minute! I forgot my keys.
go through|pasar por (una experiencia)|vp|sentimiento|To live a difficult time.|I don't want to go through that again.
here we go|aquí vamos, allá vamos|expr|comunicacion|What you say when something is about to start.|Is everybody ready? Okay, here we go!
after all|después de todo, al final|expr|conectores|In the end, not as you thought before.|It didn't rain after all, so we had the picnic.
take out|sacar|vp|accion|To move something from inside to outside.|Can you take out the trash, please?
on my own|solo, por mi cuenta|expr|persona|When nobody helps me or lives with me.|I live on my own in a small apartment.
believe in|creer en|vp|pensar|To be sure that something exists or is good.|Do you believe in ghosts?
let's see|a ver, veamos|expr|comunicacion|What you say while you think or look for something.|Let's see... I think I'll have the chicken.
let go|soltar|expr|movimiento|To stop holding something.|Hold my hand and don't let go!
pay for|pagar (algo)|vp|dinero|To give money so you can have something.|Let me pay for the coffee.
by the way|por cierto|expr|comunicacion|Used to add something new to a conversation.|By the way, did you call your mother?
calm down|calmarse, tranquilizarse|vp|sentimiento|To become less excited or worried.|Calm down and tell me what happened.
in the morning|en la mañana, por la mañana|expr|tiempo|Early in the day.|I always have coffee in the morning.
I see|ya veo, entiendo|expr|comunicacion|What you say when you understand something.|"You need to press the red button first." "Oh, I see!"
take off|quitarse (ropa), despegar|vp|cuerpo|To remove clothes from your body.|Please take off your shoes before you come in.
so that|para que|expr|conectores|Used to give the purpose of something.|Speak louder so that everyone can hear you.
go away|irse, largarse|vp|movimiento|To leave a person or a place.|Go away! I want to be alone.
next time|la próxima vez|expr|tiempo|When this happens again.|You lost today, but you'll win next time.
no longer|ya no|expr|tiempo|Used for something that was true before, but not now.|She no longer works here.
show up|aparecer, presentarse|vp|movimiento|To arrive at a place where people wait for you.|We waited an hour, but he didn't show up.
in fact|de hecho|expr|conectores|Really; used to add something true and stronger.|I know him well. In fact, he's my cousin.
set up|instalar, montar|vp|tecnologia|To make a machine or a business ready to use.|Can you help me set up my new computer?
not really|la verdad no, no mucho|expr|comunicacion|A nice way to say no.|"Are you hungry?" "Not really. I just had lunch."
afraid of|con miedo a|expr|sentimiento|Feeling fear because of something.|My daughter is afraid of dogs.
end up|acabar, terminar (en)|vp|cambio|To finally be in a place or situation you did not plan.|If you drive like that, you'll end up in the hospital.
not yet|todavía no|expr|tiempo|The answer when something will happen, but later.|"Are you ready?" "Not yet. Give me five minutes."
grow up|crecer, criarse|vp|familia|To change from a child into an adult.|I want to be a pilot when I grow up.
at home|en casa|expr|lugar|In the place where you live.|I stayed at home all weekend.
every time|cada vez, siempre que|expr|tiempo|Always when something happens.|She cries every time she sees that movie.
work out|hacer ejercicio|vp|ocio|To train your body.|I work out at the gym three times a week.
get married|casarse|expr|familia|To become husband and wife.|They want to get married in the spring.
hurry up|darse prisa, apurarse|vp|tiempo|To do something faster.|Hurry up! The movie starts in ten minutes.
take a look|echar un vistazo|expr|cuerpo|To see something for a short time, often to check it.|Take a look at this email. Is it correct?
all day|todo el día|expr|tiempo|From morning to night.|It rained all day, so we watched movies.
belong to|pertenecer a|vp|dinero|To be the property of someone.|Does this umbrella belong to you?
no problem|no hay problema, de nada|expr|comunicacion|What you say when someone thanks you or asks for help.|"Thanks for your help!" "No problem."
turn out|resultar|vp|cambio|To be a certain way in the end.|Don't worry. Everything will turn out fine.
had better|más vale que, sería mejor que|expr|comunicacion|Used to give strong advice.|You had better leave now, or you'll miss your train.
all the way|todo el camino, hasta el final|expr|movimiento|From the start to the end of a trip.|I ran all the way home.
make up|inventar (una historia)|vp|comunicacion|To tell a story that is not true.|Don't make up excuses. Tell me the truth.
for a while|por un rato|expr|tiempo|For some time, but not very long.|Sit down and rest for a while.
bring back|traer de vuelta, devolver|vp|accion|To return with something.|What did you bring back from Peru?
instead of|en vez de, en lugar de|expr|conectores|In place of another person or thing.|I'll have tea instead of coffee.
so far|hasta ahora|expr|tiempo|From the start until this moment.|I've read fifty pages so far, and I love it.
move on|seguir adelante, pasar a otra cosa|vp|cambio|To start something new and leave the past behind.|It's been a year since they broke up. She needs to move on.
in case|por si acaso|expr|conectores|Because something might happen.|Take an umbrella in case it rains.
put down|dejar, poner (sobre algo)|vp|accion|To stop holding something and leave it on the table or floor.|Put down your phone and talk to me.
in love with|enamorado de|expr|sentimiento|When you think about one special person all the time.|He's in love with a girl from his class.
would rather|preferiría|expr|pensar|Used to say which thing you prefer.|I would rather stay home than go to the party.
get over|superar, recuperarse de|vp|sentimiento|To feel well again after something bad.|It took her a long time to get over the flu.
in the middle of|en medio de, a la mitad de|expr|lugar|Not at the start or the end, but between.|The phone rang in the middle of the night.
get rid of|deshacerse de|vp|casa|To make something go away because you do not want it.|I want to get rid of this old sofa.
according to|según|expr|conectores|As someone says, or as a book shows.|According to the news, it will rain tomorrow.
nice to meet you|mucho gusto|expr|comunicacion|What you say to someone the first time you see them.|Hi, I'm Carlos. Nice to meet you!
go up|subir|vp|cantidad|To increase or move higher.|Prices go up every year.
sort of|algo así, más o menos|expr|grado|In some way, but not completely.|"Do you like your job?" "Sort of."
turn around|darse la vuelta|vp|movimiento|To move so that you look the other way.|Turn around and let me see the back of your dress.
me too|yo también|expr|comunicacion|What you say when the same is true for you.|"I love chocolate." "Me too!"
forget it|olvídalo, ni lo pienses|expr|comunicacion|Said when you do not want to talk about something anymore.|"What did you say?" "Forget it. It wasn't important."
come over|venir (a mi casa)|vp|movimiento|To visit someone at their house.|Do you want to come over for dinner tonight?
interested in|interesado en|expr|pensar|Wanting to know more about something.|I'm interested in learning Japanese.
clean up|limpiar, recoger|vp|casa|To make a dirty place nice again after a party.|Let's clean up the kitchen before Mom gets home.
as if|como si|expr|conectores|Used to say how something seems, but maybe it is not true.|She looked at me as if I were crazy.
good at|bueno para|expr|cualidad|Able to do something well.|She's very good at math.
take back|devolver (a la tienda)|vp|dinero|To return something to the store where you bought it.|I need to take back these shoes. They're too small.
next to|al lado de|expr|lugar|Very close to something, with nothing between.|The bank is next to the post office.
stand up|ponerse de pie, pararse|vp|movimiento|To get out of your chair and be on your feet.|Everyone had to stand up when the judge came in.
all night|toda la noche|expr|tiempo|From evening until the next morning.|The baby cried all night, so I'm really tired.
lots of|muchos, un montón de|expr|cantidad|Many, or a large amount.|She has lots of friends at school.
slow down|ir más despacio|vp|movimiento|To drive or walk at a lower speed.|Slow down! You're driving too fast.
you're welcome|de nada|expr|comunicacion|What you answer when someone thanks you.|"Thank you so much!" "You're welcome."
watch out|tener cuidado, ¡cuidado!|vp|comunicacion|Said when something bad is about to happen.|Watch out! There's a car coming!
have fun|divertirse|expr|ocio|To enjoy yourself.|Bye, kids! Have fun at the party!
in trouble|en problemas|expr|ley|In a difficult situation because of something you did.|I'm in trouble. I lost my dad's car keys.
turn into|convertirse en|vp|cambio|To become something different.|In the story, the frogs turn into princes.
by myself|yo solo, sin ayuda|expr|persona|When I am alone, or nobody helps me.|I fixed the car by myself.
break up|terminar (una relación)|vp|sentimiento|To end a love relationship.|They fight all the time. I think they'll break up soon.
proud of|orgulloso de|expr|sentimiento|Very happy because of what someone did.|I'm so proud of my daughter! She won first prize.
make sense|tener sentido|expr|pensar|To be clear and easy to understand.|This sentence doesn't make sense. Can you explain it?
shut down|apagar (la computadora), cerrar|vp|tecnologia|To close a business, or to stop a computer completely.|Save your work before you shut down the computer.
at night|en la noche, por la noche|expr|tiempo|When it is dark and most people sleep.|I don't like to drive at night.
go over|repasar, revisar|vp|estudio|To read or check something again to be sure.|Let's go over your answers together.
in time|a tiempo (antes de que sea tarde)|expr|tiempo|Before it is too late.|The ambulance arrived just in time to save him.
that's enough|ya basta, es suficiente|expr|comunicacion|What a parent says to make children stop.|That's enough! Stop fighting and go to your room.
take over|tomar el control, hacerse cargo|vp|trabajo|To become the new leader of something.|His son will take over the family business.
right away|enseguida, de inmediato|expr|tiempo|Immediately.|Call the doctor right away! He can't breathe.
move in|mudarse (a una casa)|vp|casa|To start living in a new house.|We bought the house, and we'll move in next week.
for now|por ahora|expr|tiempo|Until something changes later.|You can sleep on the sofa for now.
take it easy|tómatelo con calma|expr|comunicacion|Said to tell someone to relax and not work so hard.|Take it easy! You work too much.
call back|devolver la llamada|vp|comunicacion|To phone someone who phoned you before.|I missed your call. I'll call back in five minutes.
on the phone|por teléfono, al teléfono|expr|comunicacion|Speaking with a person who is in another place.|Be quiet, please. I'm on the phone.
hang out|pasar el rato|vp|ocio|To spend time with friends, doing nothing special.|After school, we hang out at the park.
get ready|prepararse, alistarse|expr|accion|To prepare yourself to go out.|Get ready! The taxi is coming in ten minutes.
as far as|hasta donde, hasta|expr|conectores|To the point that; used to say how much you know.|As far as I know, the store is still open.
look after|cuidar a|vp|familia|To make sure that a child or an animal is safe.|Can you look after my cat this weekend?
not at all|para nada, en absoluto|expr|grado|Not even a little; a strong way to say no.|"Are you cold?" "Not at all. I feel great."
catch up|ponerse al día, alcanzar|vp|estudio|To reach the level of others when you are behind.|I missed a week of school, so I need to catch up.
ever since|desde entonces, desde que|expr|tiempo|From that moment in the past until now.|We met at school, and we've been friends ever since.
on the way|en camino, de camino|expr|movimiento|Moving toward a place, but not there yet.|Don't worry. The ambulance is on the way.
come up with|idear, ocurrírsele a uno|vp|pensar|To think of an idea or a plan.|We need to come up with a name for the baby.
no matter what|pase lo que pase|expr|pensar|In any situation, even a bad one.|I'll always love you, no matter what.
bring up|mencionar, sacar (un tema)|vp|comunicacion|To start to talk about a subject.|Please don't bring up money at dinner.
never mind|no importa, olvídalo|expr|comunicacion|Said to tell someone to forget what you just said.|"What did you say?" "Never mind. I'll tell you later."
for sure|con seguridad, seguro|expr|pensar|Without any doubt.|I don't know for sure, but I think she's from Chile.
turn on|encender, prender|vp|casa|To make a light or a machine start working.|Can you turn on the light? I can't see.
change your mind|cambiar de opinión|expr|pensar|To make a different decision from the one before.|If you change your mind, call me.
give back|devolver|vp|accion|To return something to the person who had it first.|Don't forget to give back the book you borrowed.
from now on|de ahora en adelante|expr|tiempo|Starting today and always after.|From now on, I'm going to eat better.
even though|aunque|expr|conectores|Used before a fact that makes something else surprising.|She went to work even though she was sick.
turn off|apagar|vp|casa|To make a light or a machine stop working.|Turn off the TV and do your homework.
at first|al principio|expr|tiempo|In the beginning, before things changed.|At first, I didn't like my new school.
move out|mudarse (de una casa)|vp|casa|To stop living in a house.|My son is twenty, and he wants to move out.
see you later|nos vemos, hasta luego|expr|comunicacion|What you say to a friend when you leave.|I have to go now. See you later!
let me know|avísame|expr|comunicacion|Used to ask someone to give you some information later.|Let me know if you need anything.
fall in love|enamorarse|vp|sentimiento|To start to feel that you want to be with someone forever.|In the movie, they fall in love on a ship.
in order to|para, con el fin de|expr|conectores|Used before the purpose of an action.|She moved to London in order to learn English.
keep on|seguir (haciendo algo)|vp|accion|To continue doing something.|If you keep on eating like that, you'll get sick.
get better|mejorar, mejorarse|expr|salud|To improve, for example, after a disease.|I hope you get better soon.
pretty much|prácticamente, casi|expr|grado|Almost completely.|I'm pretty much ready. I just need my shoes.
run out of|quedarse sin|vp|cantidad|To use all of something, so there is no more.|We're going to run out of gas soon.
get lost|perderse|expr|viaje|To not know where you are.|Take a map so you don't get lost.
run into|encontrarse con (por casualidad)|vp|movimiento|To meet someone you know without planning it.|I always run into my old teacher at the supermarket.
make a mistake|equivocarse|expr|pensar|To do something wrong without wanting to.|Don't worry if you make a mistake. Just try again.
late for|tarde para|expr|tiempo|Not at a place when you should already be there.|Hurry! You'll be late for school.
look up|buscar (en un diccionario o internet)|vp|estudio|To find a word or a fact in a book or online.|If you don't know a word, look up its meaning.
in the end|al final|expr|tiempo|After everything that happened.|We looked at ten houses, and in the end we bought this one.
hang up|colgar (el teléfono)|vp|comunicacion|To end a phone call.|Don't hang up! I need to tell you something.
get used to|acostumbrarse a|expr|cambio|To feel after some time that something is normal.|You'll get used to the cold weather.
at the end of|al final de|expr|tiempo|In the last part of something.|I get paid at the end of the month.
count on|contar con, confiar en|vp|sentimiento|To be sure that someone will help you.|You can always count on me.
on top of|encima de, sobre|expr|lugar|Over something and touching it.|Your glasses are on top of the fridge.
take up|empezar a practicar|vp|ocio|To start a new activity for fun.|I want to take up tennis this summer.
go to bed|irse a dormir, acostarse|expr|cuerpo|To finish your day and try to sleep.|The kids go to bed at nine.
at last|por fin|expr|tiempo|Finally, after a long wait.|At last! I've been waiting for an hour.
sleep in|dormir hasta tarde|vp|cuerpo|To stay in bed late in the morning.|Tomorrow is Sunday, so I can sleep in.
at the same time|al mismo tiempo|expr|tiempo|When two things happen together.|I can't cook and talk at the same time.
look forward to|esperar con ganas|vp|sentimiento|To feel happy about something that is going to happen.|I look forward to seeing you next week.
have a seat|tome asiento, siéntese|expr|comunicacion|A nice way to ask someone to sit.|Please have a seat. The doctor will see you soon.
as well as|así como, además de|expr|conectores|And also.|She plays the piano as well as the guitar.
check in|registrarse (en un hotel)|vp|viaje|To arrive at a hotel and get the key to your room.|We can check in after three o'clock.
due to|debido a|expr|conectores|Used before the reason why something happens.|The flight was late due to bad weather.
hand in|entregar (un trabajo)|vp|estudio|To give your work to the teacher.|You have to hand in your homework on Monday.
do your best|dar lo mejor de ti|expr|accion|To try as hard as you can.|It's a difficult exam. Just do your best.
to be honest|la verdad, para ser sincero|expr|comunicacion|Used before you say what you really think.|To be honest, I don't like your new haircut.
turn up|subir (el volumen)|vp|tecnologia|To make the sound stronger.|Turn up the radio! I love this song.
pay attention|poner atención|expr|estudio|To watch and listen with interest.|Please pay attention! This will be on the test.
fall asleep|quedarse dormido|vp|cuerpo|To start sleeping, often without wanting to.|I always fall asleep in front of the TV.
in the way|estorbando, en medio|expr|lugar|When something does not let you pass.|I can't get out. Your car is in the way.
in charge of|a cargo de|expr|trabajo|Responsible for a person or a job.|She's in charge of the sales department.
throw away|tirar (a la basura)|vp|casa|To put something you do not want in the trash.|Don't throw away those bottles. We can use them again.
on time|a tiempo, puntual|expr|tiempo|Not late.|The train is always on time in Japan.
get along|llevarse bien|vp|sentimiento|To be friendly with someone and have a good relationship.|My sister and I get along very well.
in common|en común|expr|sentimiento|When two people share interests or ideas.|My husband and I have a lot in common.
for example|por ejemplo|expr|conectores|Used before you name one thing to explain your idea.|I like green vegetables, for example, broccoli.
carry on|continuar, seguir|vp|accion|To continue with what you were doing.|Sorry I interrupted you. Please carry on.
such as|tales como, como|expr|conectores|Used before one or more examples.|I love fruit such as mangoes and grapes.
drop off|dejar (a alguien en un lugar)|vp|viaje|To take someone by car to a place and leave them there.|I drop off the kids at school at eight.
first of all|antes que nada, primero que nada|expr|conectores|Before anything else.|First of all, I want to thank my family.
all of a sudden|de repente|expr|tiempo|Very quickly and without any sign before.|All of a sudden, the lights went out.
write down|anotar, apuntar|vp|estudio|To put words on paper so you do not forget them.|Write down my phone number.
sooner or later|tarde o temprano|expr|tiempo|Some day, but nobody knows when.|Sooner or later, she'll find out the truth.
put away|guardar (en su lugar)|vp|casa|To return things to their right place.|Put away your toys before dinner.
get dressed|vestirse|expr|cuerpo|To put your clothes on.|Get dressed quickly. We're late!
on the other hand|por otro lado|expr|conectores|Used to give a different side of an argument.|The hotel is cheap. On the other hand, it's far from the beach.
break down|descomponerse|vp|viaje|To stop working, like an old car on the road.|I hope the car doesn't break down on the way.
for good|para siempre|expr|tiempo|Always, with no end or return.|She left the country for good and never came back.
settle down|sentar cabeza, establecerse|vp|familia|To start a quiet life in one place, often with a family.|He's forty now, and he wants to settle down.
have a good time|pasarla bien|expr|ocio|To enjoy a party, a trip or another event.|Did you have a good time at the beach?
take your time|tómate tu tiempo|expr|tiempo|Said to tell someone that they do not need to go fast.|There's no hurry. Take your time.
give away|regalar|vp|dinero|To let people have something without paying.|She wants to give away all her old clothes.
rather than|en lugar de, más que|expr|conectores|Used for the thing you do not choose.|I'd like to walk rather than take the bus.
turn down|bajar (el volumen), rechazar|vp|tecnologia|To make the sound lower.|Please turn down the music. The baby is asleep.
in a hurry|con prisa|expr|tiempo|When you have very little time.|I can't stop to talk. I'm in a hurry.
make a difference|marcar la diferencia|expr|cambio|To have a good effect on something.|Your help can really make a difference in a child's life.
sign up|inscribirse|vp|estudio|To put your name on a list for a class or activity.|I want to sign up for a cooking class.
on purpose|a propósito|expr|accion|Because you wanted to do it.|He broke my phone on purpose! I saw him.
pay back|devolver (dinero), pagar una deuda|vp|dinero|To return money that someone let you use for a time.|I'll pay back the money next month.
take place|tener lugar, celebrarse|expr|tiempo|To happen, often about an event with a date.|The concert will take place in the main square.
sounds good|suena bien, me parece bien|expr|comunicacion|What you say when you like a plan.|"Let's have dinner at eight." "Sounds good!"
carry out|llevar a cabo, realizar|vp|trabajo|To do what was planned or ordered.|The doctors have to carry out more tests.
as usual|como siempre|expr|tiempo|In the same way as always.|He was late again, as usual.
get together|reunirse, juntarse|vp|grupo|To meet with friends or family.|We always get together at Christmas.
one another|unos a otros|expr|persona|Used when everybody in a group does something to all the rest.|The players shook hands with one another after the game.
in public|en público|expr|persona|Where other people can see you.|He gets nervous when he has to speak in public.
leave out|omitir, dejar fuera|vp|accion|To not include something or someone.|Tell me everything, and don't leave out any details.
for free|gratis|expr|dinero|Without paying.|Children under five can enter the museum for free.
fall down|caerse|vp|movimiento|To suddenly drop to the ground.|Be careful on the ice, or you'll fall down.
make money|ganar dinero|expr|dinero|To get paid, or to have a business that goes well.|She wants to make money selling her paintings.
take a break|tomar un descanso|expr|trabajo|To stop working for a short time.|We've worked for three hours. Let's take a break.
stay up|quedarse despierto, desvelarse|vp|cuerpo|To not go to bed until late.|The children can stay up late on Saturdays.
take a walk|dar un paseo, caminar|expr|movimiento|To go outside on foot, just to enjoy the air.|It's a beautiful evening. Let's take a walk.
cut down|reducir, talar|vp|salud|To eat, drink or use less of something.|The doctor told me to cut down on salt.
waste time|perder el tiempo|expr|tiempo|To use your day in a way that is not useful.|Don't waste time on social media. You have an exam!`;
