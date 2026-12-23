// Contenido fijo: preguntas del cuestionario, roleplays y reglas de «tu plan».

export const PREGUNTAS = [
  {
    id: 'nivel',
    titulo: '¿Cuánto inglés sabes hoy?',
    ayuda: 'Elige la que más se parezca a ti. Después lo compruebas con una prueba corta.',
    opciones: [
      { v: 'A0', t: 'Casi nada', d: 'Conozco algunas palabras sueltas.' },
      { v: 'A1', t: 'Lo básico', d: 'Saludo, me presento y digo frases muy cortas.' },
      { v: 'A2', t: 'Me defiendo', d: 'Hablo de mi día y de cosas simples, con errores.' },
      { v: 'B1', t: 'Conversación sencilla', d: 'Mantengo una charla si me hablan despacio.' },
      { v: 'B2', t: 'Bastante bien', d: 'Hablo con soltura de muchos temas.' },
    ],
  },
  {
    id: 'meta',
    titulo: '¿Qué quieres lograr?',
    opciones: [
      { v: 'perder_miedo', t: 'Perder el miedo a hablar' },
      { v: 'fluidez', t: 'Hablar con más fluidez' },
      { v: 'gramatica', t: 'Cometer menos errores' },
      { v: 'vocabulario', t: 'Aprender más palabras' },
    ],
  },
  {
    id: 'motivo',
    titulo: '¿Para qué lo necesitas?',
    opciones: [
      { v: 'trabajo', t: 'Trabajo' },
      { v: 'escuela', t: 'Escuela o universidad' },
      { v: 'viajar', t: 'Viajar' },
      { v: 'personal', t: 'Crecimiento personal' },
    ],
  },
  {
    id: 'minutos',
    titulo: '¿Cuántos minutos al día?',
    ayuda: 'Poco y diario funciona mejor que mucho de vez en cuando.',
    opciones: [
      { v: 5, t: '5 minutos', d: 'Ligero' },
      { v: 10, t: '10 minutos', d: 'Constante' },
      { v: 15, t: '15 minutos', d: 'En serio' },
      { v: 20, t: '20 minutos', d: 'Intenso' },
    ],
  },
  {
    id: 'intereses',
    titulo: '¿De qué te gusta hablar?',
    ayuda: 'Elige todos los que quieras.',
    multiple: true,
    opciones: [
      { v: 'viajes', t: 'Viajes' },
      { v: 'comida', t: 'Comida' },
      { v: 'trabajo', t: 'Trabajo' },
      { v: 'compras', t: 'Compras' },
      { v: 'salud', t: 'Salud' },
      { v: 'tecnologia', t: 'Tecnología' },
      { v: 'cine_musica', t: 'Cine y música' },
      { v: 'deportes', t: 'Deportes' },
      { v: 'amigos', t: 'Amigos y vida social' },
    ],
  },
  {
    id: 'apodo',
    titulo: '¿Cómo quieres que te llamemos?',
    ayuda: 'Tu nombre o un apodo. Tu tutora lo usará de vez en cuando, con naturalidad.',
    texto: true,
    placeholder: 'Por ejemplo: Miguel',
  },
  {
    id: 'correccion',
    titulo: '¿Cómo quieres que te corrija?',
    opciones: [
      { v: 'momento', t: 'Al momento', d: 'Una corrección después de cada frase.' },
      { v: 'final', t: 'Al final', d: 'Sin interrupciones; las ves en el resumen.' },
      { v: 'importantes', t: 'Solo lo importante', d: 'Solo los errores graves.' },
    ],
  },
  {
    id: 'hora',
    titulo: '¿A qué hora te queda mejor practicar?',
    opciones: [
      { v: 'manana', t: 'En la mañana' },
      { v: 'mediodia', t: 'Al mediodía' },
      { v: 'tarde', t: 'En la tarde' },
      { v: 'noche', t: 'En la noche' },
    ],
  },
  {
    id: 'estilo',
    titulo: '¿Qué inglés te sirve más?',
    opciones: [
      { v: 'cotidiano', t: 'Cotidiano', d: 'Para la vida diaria y los amigos.' },
      { v: 'viajes', t: 'De viaje', d: 'Aeropuertos, hoteles, restaurantes.' },
      { v: 'trabajo', t: 'De trabajo', d: 'Entrevistas, llamadas, reuniones.' },
    ],
  },
];

export const etiqueta = (preguntaId, valor) => {
  const p = PREGUNTAS.find((x) => x.id === preguntaId);
  const o = p && p.opciones.find((x) => String(x.v) === String(valor));
  return o ? o.t : valor;
};

export const ESCENARIOS = [
  {
    id: 'restaurante', minutos: 6, categoria: 'Comida', icono: '🍽️', nombre: 'Restaurante',
    objetivo: 'Pedir comida y bebida, preguntar por un plato y pedir la cuenta.',
    eva: 'mesera de un restaurante',
    tu: 'cliente que quiere cenar',
    rolEva: 'a friendly waitress at a casual restaurant',
    rolTu: 'a customer who wants to have dinner',
  },
  {
    id: 'aeropuerto', minutos: 5, categoria: 'Viajes', icono: '✈️', nombre: 'Aeropuerto',
    objetivo: 'Documentar tu maleta, pedir tu asiento y preguntar por la puerta de embarque.',
    eva: 'empleada del mostrador de la aerolínea',
    tu: 'pasajero que va a documentar',
    rolEva: 'an airline check-in agent',
    rolTu: 'a passenger checking in for a flight',
  },
  {
    id: 'hotel', minutos: 5, categoria: 'Viajes', icono: '🏨', nombre: 'Hotel',
    objetivo: 'Registrarte, preguntar por el desayuno y resolver un problema en tu cuarto.',
    eva: 'recepcionista del hotel',
    tu: 'huésped que llega',
    rolEva: 'a hotel receptionist',
    rolTu: 'a guest arriving at the hotel',
  },
  {
    id: 'entrevista', minutos: 8, categoria: 'Trabajo', icono: '💼', nombre: 'Entrevista de trabajo',
    objetivo: 'Presentarte, hablar de tu experiencia y de tus fortalezas.',
    eva: 'entrevistadora',
    tu: 'candidato al puesto',
    rolEva: 'a job interviewer for an entry-level position',
    rolTu: 'a job candidate',
  },
  {
    id: 'medico', minutos: 6, categoria: 'Salud', icono: '🩺', nombre: 'Médico',
    objetivo: 'Explicar qué te duele, desde cuándo, y entender las indicaciones.',
    eva: 'doctora',
    tu: 'paciente',
    rolEva: 'a kind doctor at a clinic',
    rolTu: 'a patient who feels sick',
  },
  {
    id: 'compras', minutos: 5, categoria: 'Compras', icono: '🛍️', nombre: 'Compras',
    objetivo: 'Preguntar precios y tallas, y pagar en una tienda de ropa.',
    eva: 'vendedora de una tienda de ropa',
    tu: 'cliente',
    rolEva: 'a shop assistant in a clothing store',
    rolTu: 'a customer looking for clothes',
  },
  {
    id: 'llamada', minutos: 6, categoria: 'Trabajo', icono: '📞', nombre: 'Llamada telefónica',
    objetivo: 'Hacer una cita por teléfono: decir tu nombre, deletrearlo y elegir día y hora.',
    eva: 'recepcionista que contesta el teléfono',
    tu: 'persona que llama para hacer una cita',
    rolEva: 'a receptionist answering the phone at a dental office',
    rolTu: 'a caller who wants to book an appointment',
  },
  {
    id: 'smalltalk', minutos: 4, categoria: 'Social', icono: '☕', nombre: 'Small talk',
    objetivo: 'Charlar con alguien que acabas de conocer: de dónde eres, a qué te dedicas, tus gustos.',
    eva: 'persona que conoces en una fiesta',
    tu: 'tú mismo',
    rolEva: 'a friendly person you just met at a party',
    rolTu: 'yourself',
  },
  // ----- Fase 3C: más situaciones (escritas por Claude), 3-5 por categoría -----
  {
    id: 'cafeteria', minutos: 4, categoria: 'Comida', icono: '🥐', nombre: 'Cafetería',
    objetivo: 'Pedir un café a tu gusto (tamaño, leche, azúcar) y algo de comer para llevar.',
    eva: 'barista de una cafetería', tu: 'cliente con prisa',
    rolEva: 'a friendly barista at a busy coffee shop', rolTu: 'a customer ordering coffee to go',
  },
  {
    id: 'comida_rapida', minutos: 4, categoria: 'Comida', icono: '🍔', nombre: 'Comida rápida',
    objetivo: 'Pedir un combo, cambiar algo del pedido y decir si es para comer aquí o para llevar.',
    eva: 'cajera de un restaurante de comida rápida', tu: 'cliente con hambre',
    rolEva: 'a cashier at a fast food restaurant', rolTu: 'a hungry customer ordering a meal',
  },
  {
    id: 'receta', minutos: 6, categoria: 'Comida', icono: '🥘', nombre: 'Tu plato favorito',
    objetivo: 'Explicar qué lleva tu plato favorito y cómo se prepara, paso a paso.',
    eva: 'amiga que quiere aprender a cocinarlo', tu: 'quien sabe la receta',
    rolEva: "a curious friend who wants to learn to cook the student's favorite dish", rolTu: 'a friend explaining a recipe',
  },
  {
    id: 'taxi', minutos: 4, categoria: 'Viajes', icono: '🚕', nombre: 'Taxi',
    objetivo: 'Decir a dónde vas, preguntar cuánto tarda y cuánto cuesta, y pagar.',
    eva: 'taxista', tu: 'pasajero recién llegado a la ciudad',
    rolEva: 'a chatty taxi driver', rolTu: 'a passenger who just arrived in the city',
  },
  {
    id: 'direcciones', minutos: 5, categoria: 'Viajes', icono: '🗺️', nombre: 'Pedir direcciones',
    objetivo: 'Preguntar cómo llegar a un lugar y entender «a la derecha, todo derecho, en la esquina».',
    eva: 'persona que vive en la ciudad', tu: 'turista perdido',
    rolEva: 'a local person on the street who knows the city well', rolTu: 'a lost tourist asking for directions',
  },
  {
    id: 'migracion', minutos: 4, categoria: 'Viajes', icono: '🛂', nombre: 'Control de pasaportes',
    objetivo: 'Responder a qué vienes, cuántos días te quedas y dónde te vas a hospedar.',
    eva: 'agente de migración', tu: 'viajero que llega al país',
    rolEva: 'an immigration officer at the airport (serious but polite)', rolTu: 'a traveler arriving in the country',
  },
  {
    id: 'primer_dia', minutos: 5, categoria: 'Trabajo', icono: '👋', nombre: 'Primer día de trabajo',
    objetivo: 'Presentarte con una compañera nueva, decir qué vas a hacer y preguntar cómo funciona todo.',
    eva: 'compañera de trabajo', tu: 'empleado nuevo',
    rolEva: 'a friendly coworker meeting the new employee', rolTu: 'a new employee on their first day',
  },
  {
    id: 'reunion', minutos: 6, categoria: 'Trabajo', icono: '🗓️', nombre: 'Reunión de equipo',
    objetivo: 'Contar en qué trabajaste esta semana, qué te falta y pedir ayuda con algo.',
    eva: 'jefa del equipo', tu: 'miembro del equipo',
    rolEva: 'a team leader running a short weekly meeting', rolTu: 'a team member giving an update',
  },
  {
    id: 'clase', minutos: 4, categoria: 'Escuela', icono: '🎓', nombre: 'Primer día de clase',
    objetivo: 'Presentarte ante la clase: qué estudias, de dónde eres y qué te gusta.',
    eva: 'profesora del curso', tu: 'estudiante nuevo',
    rolEva: 'a university teacher on the first day of class', rolTu: 'a new student introducing themselves',
  },
  {
    id: 'profesor', minutos: 5, categoria: 'Escuela', icono: '📝', nombre: 'Hablar con tu profesora',
    objetivo: 'Explicar por qué no terminaste una tarea y pedir más tiempo con cortesía.',
    eva: 'profesora', tu: 'estudiante que necesita más tiempo',
    rolEva: 'a university teacher in her office hours', rolTu: 'a student asking for more time for an assignment',
  },
  {
    id: 'biblioteca', minutos: 4, categoria: 'Escuela', icono: '📚', nombre: 'Biblioteca',
    objetivo: 'Buscar un libro, preguntar por cuántos días te lo prestan y reservar una sala.',
    eva: 'bibliotecaria', tu: 'estudiante',
    rolEva: 'a helpful librarian at a university library', rolTu: 'a student looking for a book',
  },
  {
    id: 'equipo', minutos: 6, categoria: 'Escuela', icono: '🤝', nombre: 'Trabajo en equipo',
    objetivo: 'Repartir las partes de un proyecto con una compañera y quedar en un día para juntarse.',
    eva: 'compañera de clase', tu: 'compañero del proyecto',
    rolEva: 'a classmate planning a group project', rolTu: 'a classmate in the same project group',
  },
  {
    id: 'farmacia', minutos: 4, categoria: 'Salud', icono: '💊', nombre: 'Farmacia',
    objetivo: 'Pedir algo para el dolor o la gripa y entender cada cuánto tomarlo.',
    eva: 'farmacéutica', tu: 'cliente que se siente mal',
    rolEva: 'a pharmacist at a drugstore', rolTu: 'a customer with a cold who needs medicine',
  },
  {
    id: 'gimnasio', minutos: 5, categoria: 'Salud', icono: '🏋️', nombre: 'Gimnasio',
    objetivo: 'Inscribirte: preguntar horarios, precios y qué clases hay.',
    eva: 'recepcionista del gimnasio', tu: 'persona que quiere inscribirse',
    rolEva: 'a receptionist at a gym', rolTu: 'someone who wants to join the gym',
  },
  {
    id: 'supermercado', minutos: 4, categoria: 'Compras', icono: '🛒', nombre: 'Supermercado',
    objetivo: 'Preguntar dónde está algo, cuánto cuesta y pagar en la caja.',
    eva: 'empleada del supermercado', tu: 'cliente haciendo el súper',
    rolEva: 'a supermarket employee', rolTu: 'a customer doing the weekly shopping',
  },
  {
    id: 'devolucion', minutos: 5, categoria: 'Compras', icono: '📦', nombre: 'Devolver algo',
    objetivo: 'Explicar qué tiene de malo lo que compraste y pedir un cambio o tu dinero.',
    eva: 'encargada de atención a clientes', tu: 'cliente con un producto que falla',
    rolEva: 'a customer service agent at an electronics store', rolTu: 'a customer returning a broken product',
  },
  {
    id: 'celular', minutos: 5, categoria: 'Compras', icono: '📱', nombre: 'Plan de celular',
    objetivo: 'Comparar dos planes, preguntar qué incluye cada uno y elegir.',
    eva: 'vendedora de una tienda de celulares', tu: 'cliente que busca un plan',
    rolEva: 'a salesperson at a phone store', rolTu: 'a customer choosing a phone plan',
  },
  {
    id: 'vecino', minutos: 4, categoria: 'Social', icono: '🏡', nombre: 'Tu vecina nueva',
    objetivo: 'Saludar a tu vecina, presentarte y contarle algo del barrio.',
    eva: 'vecina que acaba de mudarse', tu: 'vecino de toda la vida',
    rolEva: 'a new neighbor who just moved in next door', rolTu: 'a neighbor welcoming them',
  },
  {
    id: 'planes', minutos: 5, categoria: 'Social', icono: '🎬', nombre: 'Planes del fin de semana',
    objetivo: 'Proponer un plan, ponerse de acuerdo en el día y la hora, y decir que no con cortesía.',
    eva: 'amiga', tu: 'amigo que organiza',
    rolEva: 'a good friend making plans for the weekend', rolTu: 'a friend organizing the plan',
  },
  {
    id: 'intercambio', minutos: 6, categoria: 'Social', icono: '🌎', nombre: 'Intercambio de idiomas',
    objetivo: 'Contar de tu país y tus costumbres a alguien que aprende español.',
    eva: 'persona de otro país que aprende español', tu: 'tú mismo',
    rolEva: 'a person from another country at a language exchange meetup who is learning Spanish', rolTu: 'yourself',
  },
  {
    id: 'banco', minutos: 5, categoria: 'Vida diaria', icono: '🏦', nombre: 'Banco',
    objetivo: 'Abrir una cuenta: decir tus datos, preguntar comisiones y pedir una tarjeta.',
    eva: 'ejecutiva del banco', tu: 'cliente que abre una cuenta',
    rolEva: 'a bank employee helping open an account', rolTu: 'a customer opening a bank account',
  },
  {
    id: 'paqueteria', minutos: 4, categoria: 'Vida diaria', icono: '📮', nombre: 'Enviar un paquete',
    objetivo: 'Mandar un paquete: decir a dónde va, qué lleva y cuándo llega.',
    eva: 'empleada de la oficina de correos', tu: 'cliente que envía un paquete',
    rolEva: 'a post office clerk', rolTu: 'a customer sending a package',
  },
  {
    id: 'renta', minutos: 6, categoria: 'Vida diaria', icono: '🔑', nombre: 'Rentar un departamento',
    objetivo: 'Preguntar el precio, qué incluye, si aceptan mascotas y cuándo lo puedes ver.',
    eva: 'dueña del departamento', tu: 'persona que busca dónde vivir',
    rolEva: 'a landlord showing an apartment for rent', rolTu: 'someone looking for an apartment',
  },
  {
    id: 'peluqueria', minutos: 4, categoria: 'Vida diaria', icono: '💇', nombre: 'Corte de pelo',
    objetivo: 'Explicar cómo quieres tu corte: más corto, de los lados, no tanto arriba.',
    eva: 'estilista', tu: 'cliente',
    rolEva: 'a hairdresser at a hair salon', rolTu: 'a customer getting a haircut',
  },
];

/** Fase 3C: categorías de las situaciones, en este orden (la pantalla Hablar las muestra como pestañas). */
export const CATEGORIAS = [
  { id: 'Comida', icono: '🍽️' },
  { id: 'Viajes', icono: '✈️' },
  { id: 'Trabajo', icono: '💼' },
  { id: 'Escuela', icono: '🎓' },
  { id: 'Salud', icono: '🩺' },
  { id: 'Compras', icono: '🛍️' },
  { id: 'Social', icono: '🎉' },
  { id: 'Vida diaria', icono: '🏠' },
];

/** Fase 3C: «Al azar»: una situación de la categoría (o de todas), sin repetir la última que hiciste. */
export function alAzar(categoria = null, ultima = null, azar = Math.random) {
  const base = ESCENARIOS.filter((e) => !categoria || e.categoria === categoria);
  const opciones = base.length > 1 ? base.filter((e) => e.id !== ultima) : base;
  return opciones[Math.floor(azar() * opciones.length) % opciones.length];
}

export const LIBRE = {
  id: 'libre', icono: '💬', nombre: 'Charla libre',
  objetivo: 'Hablar de lo que quieras: tu día, tus gustos, tus planes.',
};

export const escenario = (id) => ESCENARIOS.find((e) => e.id === id) || LIBRE;

// ----- Reglas de «tu plan» (simples y a la vista, sin fingir análisis) -----
const POR_INTERES = {
  viajes: ['aeropuerto', 'hotel'],
  comida: ['restaurante'],
  trabajo: ['entrevista', 'llamada'],
  compras: ['compras'],
  salud: ['medico'],
  tecnologia: ['llamada'],
  cine_musica: ['smalltalk'],
  deportes: ['smalltalk'],
  amigos: ['smalltalk'],
};
const POR_ESTILO = {
  cotidiano: ['smalltalk', 'restaurante', 'compras'],
  viajes: ['aeropuerto', 'hotel', 'restaurante'],
  trabajo: ['entrevista', 'llamada', 'smalltalk'],
};
const HORAS = {
  manana: 'en la mañana, por ejemplo con el café',
  mediodia: 'al mediodía, antes o después de comer',
  tarde: 'en la tarde, al terminar tus clases o tu trabajo',
  noche: 'en la noche, antes de dormir',
};
const NIVEL_TXT = {
  A0: 'A0 · Empezamos desde cero, con frases muy cortas.',
  A1: 'A1 · Frases cortas del día a día y mucha práctica de lo básico.',
  A2: 'A2 · Hablar de tu día y de cosas simples con más seguridad.',
  B1: 'B1 · Conversaciones sencillas con más detalle.',
  B2: 'B2 · Conversaciones largas y temas variados.',
};

export function armarPlan(p) {
  const recomendados = [];
  for (const i of p.intereses || []) for (const e of POR_INTERES[i] || []) if (!recomendados.includes(e)) recomendados.push(e);
  for (const e of POR_ESTILO[p.estilo] || POR_ESTILO.cotidiano) if (!recomendados.includes(e)) recomendados.push(e);
  return {
    nivel: NIVEL_TXT[p.nivel] || NIVEL_TXT.A1,
    minutos: p.minutos,
    escenarios: recomendados.slice(0, 3).map(escenario),
    cuando: HORAS[p.hora] || HORAS.tarde,
  };
}
