// El personaje de cada tutora, con la misma interfaz: estado, gesto, emocion, nivelVoz, nivel, frase y destruir.
// Zuri: capas renderizadas en calidad de cine (avatar-capas.js). Eva: 3D en vivo (avatar3d.js).
// tamano: 'escena' (con su cafetería, solo Zuri) · 'grande' (busto sin fondo) · 'chico' (imagen fija).
import { Avatar3D } from './avatar3d.js';
import { AvatarCapas } from './avatar-capas.js';

export const crearAvatar = (tamano = 'grande', personaje = 'zuri') =>
  personaje === 'zuri' ? new AvatarCapas(tamano, 'zuri') : new Avatar3D(tamano === 'escena' ? 'grande' : tamano, personaje);
