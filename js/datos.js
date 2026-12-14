// Contenido fijo: preguntas del cuestionario, roleplays y reglas de «tu plan».

export const PREGUNTAS = [
  {
    id: 'nivel',
    titulo: '¿Cuánto inglés sabes hoy?',
    ayuda: 'Elige la que más se parezca a ti. Lo puedes cambiar después.',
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
    titulo: '¿Cómo quieres que te llame Eva?',
    ayuda: 'Tu nombre o un apodo. Eva lo usará de vez en cuando, con naturalidad.',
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
];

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
