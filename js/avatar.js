// Eva: avatar 2D propio, dibujado en SVG (arte original de «hi»).
// data-estado: reposo · pensando · hablando · escuchando
// data-emocion: neutral · feliz · risa · sorprendida · duda · animo · celebrando
// data-gesto (fase 1.3, gestos de un momento): saludar · asentir · pensar · reir · sorpresa · pulgar ·
//   celebrar · duda · atento · despedirse
// data-boca: la forma de la boca. Con voz de audio se mueve con el volumen real (labios sincronizados);
//   con la voz del sistema, animación genérica de habla.
// Reposo con vida: respira, parpadea, inclina la cabeza y a veces mira a un lado.

const PALMA = (x, y, giro = 0) => `
  <g transform="translate(${x} ${y}) rotate(${giro})">
    <rect x="-9" y="-21" width="4.6" height="13" rx="2.3" class="eva-piel"/>
    <rect x="-4" y="-24" width="4.6" height="15" rx="2.3" class="eva-piel"/>
    <rect x="1" y="-23" width="4.6" height="14" rx="2.3" class="eva-piel"/>
    <rect x="6" y="-19" width="4.2" height="11" rx="2.1" class="eva-piel"/>
    <rect x="-13" y="-8" width="5" height="11" rx="2.5" transform="rotate(-35 -10 -3)" class="eva-piel"/>
    <rect x="-10" y="-11" width="20" height="17" rx="8" class="eva-piel"/>
  </g>`;
const PUNO_PULGAR = (x, y) => `
  <g transform="translate(${x} ${y})">
    <rect x="-3" y="-26" width="7" height="16" rx="3.5" class="eva-piel"/>
    <rect x="-10" y="-12" width="22" height="19" rx="7" class="eva-piel"/>
    <path d="M-7 -4 H9 M-7 1 H9" class="eva-dedos"/>
  </g>`;
const PUNO_BARBILLA = (x, y) => `
  <g transform="translate(${x} ${y})">
    <rect x="-3" y="-17" width="6" height="13" rx="3" class="eva-piel"/>
    <rect x="-10" y="-6" width="20" height="17" rx="7" class="eva-piel"/>
    <path d="M-7 1 H8 M-7 5.5 H8" class="eva-dedos"/>
  </g>`;
const BRAZO = (x1, y1, x2, y2) => `<path d="M${x1} ${y1} L${x2} ${y2}" class="eva-brazo"/><path d="M${x1} ${y1} L${x1 + (x2 - x1) * 0.45} ${y1 + (y2 - y1) * 0.45}" class="eva-manga"/>`;

const SVG = `
<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs><clipPath id="eva-corte"><rect x="-40" y="-40" width="280" height="238"/></clipPath></defs>
  <circle cx="100" cy="100" r="96" class="eva-fondo"/>
  <g class="eva-chispas">
    <path d="M30 52 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4 Z" class="eva-chispa"/>
    <path d="M168 86 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 Z" class="eva-chispa"/>
    <path d="M150 28 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 Z" class="eva-chispa eva-chispa-b"/>
    <path d="M44 150 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 Z" class="eva-chispa eva-chispa-b"/>
  </g>
  <g class="eva-cuerpo">
    <g class="eva-hombros">
      <path d="M48 200 C52 162 76 150 100 150 C124 150 148 162 152 200 Z" class="eva-ropa"/>
      <path d="M84 152 L100 170 L116 152" class="eva-cuello-ropa"/>
    </g>
    <g class="eva-cabeza">
      <rect x="89" y="128" width="22" height="26" rx="10" class="eva-piel"/>
      <path d="M44 100 C40 50 70 30 100 30 C130 30 160 50 156 100 C158 122 152 140 140 146 C142 128 140 116 136 108 L64 108 C60 116 58 128 60 146 C48 140 42 122 44 100 Z" class="eva-pelo"/>
      <ellipse cx="100" cy="96" rx="41" ry="45" class="eva-piel"/>
      <path d="M58 86 C60 56 84 44 108 48 C124 50 138 60 142 80 C128 70 112 64 96 66 C80 68 68 76 58 86 Z" class="eva-pelo"/>
      <rect x="120" y="54" width="18" height="7" rx="3.5" transform="rotate(-24 129 57)" class="eva-pinza"/>
      <circle cx="59" cy="100" r="7" class="eva-piel"/>
      <circle cx="141" cy="100" r="7" class="eva-piel"/>
      <circle cx="59" cy="108" r="2.6" class="eva-arete"/>
      <circle cx="141" cy="108" r="2.6" class="eva-arete"/>
      <g class="eva-cejas">
        <path d="M69 82 Q79 77 89 81" class="eva-ceja eva-ceja-i"/>
        <path d="M111 81 Q121 77 131 82" class="eva-ceja eva-ceja-d"/>
      </g>
      <g class="eva-ojos">
        <g data-ojos="abiertos">
          <g class="eva-ojo"><ellipse cx="80" cy="96" rx="5.5" ry="7" class="eva-tinta"/><circle cx="82" cy="93" r="1.8" class="eva-brillo"/></g>
          <g class="eva-ojo eva-ojo-d"><ellipse cx="120" cy="96" rx="5.5" ry="7" class="eva-tinta"/><circle cx="122" cy="93" r="1.8" class="eva-brillo"/></g>
        </g>
        <g data-ojos="cerrados">
          <path d="M73 98 Q80 89 87 98" class="eva-linea"/>
          <path d="M113 98 Q120 89 127 98" class="eva-linea"/>
        </g>
        <g data-ojos="guino">
          <g class="eva-ojo"><ellipse cx="80" cy="96" rx="5.5" ry="7" class="eva-tinta"/><circle cx="82" cy="93" r="1.8" class="eva-brillo"/></g>
          <path d="M113 97 Q120 101 127 97" class="eva-linea"/>
        </g>
      </g>
      <circle cx="69" cy="113" r="6.5" class="eva-mejilla"/>
      <circle cx="131" cy="113" r="6.5" class="eva-mejilla"/>
      <g class="eva-boca">
        <path data-forma="sonrisa" d="M89 119 Q100 127 111 119" class="eva-linea"/>
        <path data-forma="sonrisa-grande" d="M86 117 Q100 131 114 117" class="eva-linea"/>
        <path data-forma="risa" d="M85 116 Q100 116 115 116 Q112 134 100 134 Q88 134 85 116 Z" class="eva-tinta"/>
        <ellipse data-forma="o" cx="100" cy="124" rx="6" ry="7.5" class="eva-tinta"/>
        <path data-forma="torcida" d="M90 124 Q100 121 112 118" class="eva-linea"/>
        <path data-forma="pensando" d="M92 124 Q100 121 108 123" class="eva-linea"/>
        <path data-forma="cerrada" d="M91 121 Q100 124 109 121" class="eva-linea"/>
        <ellipse data-forma="media" cx="100" cy="122" rx="8" ry="4.5" class="eva-tinta"/>
        <g data-forma="abierta"><ellipse cx="100" cy="123" rx="9" ry="8" class="eva-tinta"/><ellipse cx="100" cy="127" rx="5.5" ry="3" class="eva-lengua"/></g>
      </g>
    </g>
    <!-- Manos: cada gesto tiene su brazo y su mano; aparecen deslizándose desde abajo (recortadas al borde). -->
    <g clip-path="url(#eva-corte)">
    <g class="eva-mano" data-mano="ola">${BRAZO(176, 214, 162, 128)}<g class="eva-palma-ola">${PALMA(162, 122, 12)}</g></g>
    <g class="eva-mano" data-mano="barbilla">${BRAZO(138, 214, 114, 152)}${PUNO_BARBILLA(112, 148)}</g>
    <g class="eva-mano" data-mano="pulgar">${BRAZO(170, 214, 156, 160)}${PUNO_PULGAR(156, 156)}</g>
    <g class="eva-mano" data-mano="arriba">${BRAZO(58, 214, 38, 92)}${PALMA(38, 86, -14)}${BRAZO(142, 214, 162, 92)}${PALMA(162, 86, 14)}</g>
    <g class="eva-mano" data-mano="mejillas">${BRAZO(54, 214, 64, 142)}${PALMA(64, 136, -8)}${BRAZO(146, 214, 136, 142)}${PALMA(136, 136, 8)}</g>
    <g class="eva-mano" data-mano="palmas">${BRAZO(52, 214, 40, 176)}${PALMA(38, 170, -60)}${BRAZO(148, 214, 160, 176)}${PALMA(162, 170, 60)}</g>
    <g class="eva-mano" data-mano="oreja">${BRAZO(170, 214, 150, 118)}${PALMA(148, 108, -18)}</g>
    </g>
  </g>
  <g class="eva-burbuja">
    <circle cx="160" cy="44" r="16" class="eva-nube"/>
    <circle cx="153" cy="44" r="2.6" class="eva-punto"/><circle cx="160" cy="44" r="2.6" class="eva-punto"/><circle cx="167" cy="44" r="2.6" class="eva-punto"/>
  </g>
</svg>`;

// Fase 1.5: Sabrina, la zorra (arte original de «hi», plano 2D como Eva). Usa las MISMAS piezas con nombre
// (eva-cabeza, eva-ojos, eva-ceja, eva-boca [data-forma], eva-mano…) para heredar todos los gestos, estados y la boca
// sincronizada; solo cambian la forma y los colores (clases sab-*). Extra: el antifaz (modo picante).
const PATA = (x, y, giro = 0) => PALMA(x, y, giro); // las patas usan la clase eva-piel, que en .sabrina es marrón oscuro
const SVG_SABRINA = `
<svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs><clipPath id="sab-corte"><rect x="-40" y="-40" width="280" height="238"/></clipPath></defs>
  <circle cx="100" cy="100" r="96" class="eva-fondo"/>
  <g class="eva-chispas">
    <path d="M30 52 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4 Z" class="eva-chispa"/>
    <path d="M168 86 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 Z" class="eva-chispa"/>
    <path d="M150 28 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 Z" class="eva-chispa eva-chispa-b"/>
    <path d="M44 150 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 Z" class="eva-chispa eva-chispa-b"/>
  </g>
  <g class="eva-cuerpo">
    <g class="sab-cola">
      <path d="M126 200 C152 196 180 182 188 154 C194 132 186 104 168 96 C154 90 144 102 150 116 C164 136 158 170 124 186 Z" class="sab-pelaje"/>
      <path d="M168 96 C154 90 144 102 150 116 C156 110 166 110 174 114 L170 106 L178 108 Z" class="sab-blanco"/>
      <path d="M156 132 Q164 150 156 168 M168 122 Q178 142 170 166" class="sab-mechon"/>
    </g>
    <g class="eva-hombros">
      <path d="M46 200 C50 164 74 150 100 150 C126 150 150 164 154 200 Z" class="sab-panuelo"/>
      <path d="M78 151 L100 190 L122 151 Z" class="sab-blanco"/>
      <path d="M78 151 L100 190 L122 151" class="sab-solapa"/>
      <circle cx="120" cy="164" r="3.4" class="eva-pinza"/>
      <path d="M66 140 L76 154 L84 145 L92 159 L100 148 L108 159 L116 145 L124 154 L134 140 Q100 154 66 140 Z" class="sab-blanco"/>
    </g>
    <g class="eva-cabeza">
      <g class="sab-orejas">
        <path d="M64 80 L48 16 Q78 28 96 58 Z" class="sab-pelaje"/>
        <path d="M67 70 L55 30 Q74 40 88 58 Z" class="sab-oreja-dentro"/>
        <path d="M48 16 L54 41 Q62 31 70 27 Z" class="sab-punta"/>
        <path d="M136 80 L152 16 Q122 28 104 58 Z" class="sab-pelaje"/>
        <path d="M133 70 L145 30 Q126 40 112 58 Z" class="sab-oreja-dentro"/>
        <path d="M152 16 L146 41 Q138 31 130 27 Z" class="sab-punta"/>
      </g>
      <path d="M60 98 L38 118 L66 121 Z" class="sab-pelaje"/>
      <path d="M140 98 L162 118 L134 121 Z" class="sab-pelaje"/>
      <path d="M100 52 C126 52 142 68 143 90 C144 104 137 116 126 124 C118 131 109 141 100 150 C91 141 82 131 74 124 C63 116 56 104 57 90 C58 68 74 52 100 52 Z" class="sab-pelaje"/>
      <path d="M100 101 C94 101 88 104 80 106 C70 108 62 112 60 116 C70 124 82 132 92 142 C95 145 98 148 100 148 C102 148 105 145 108 142 C118 132 130 124 140 116 C138 112 130 108 120 106 C112 104 106 101 100 101 Z" class="sab-blanco"/>
      <path d="M138 66 C120 44 80 46 62 90 C67 87 73 87 77 89 C79 77 89 68 102 65 C98 71 99 76 103 79 C110 70 124 66 140 72 Z" class="sab-flequillo"/>
      <path d="M128 58 C108 52 84 62 70 84 M134 64 C114 60 98 66 88 74 M120 66 C112 68 106 72 103 77" class="sab-flequillo-linea"/>
      <g class="sab-flor" transform="translate(134 62)">
        <circle cx="0" cy="-5" r="4" class="sab-panuelo"/><circle cx="5" cy="-1" r="4" class="sab-panuelo"/><circle cx="3" cy="5" r="4" class="sab-panuelo"/>
        <circle cx="-3" cy="5" r="4" class="sab-panuelo"/><circle cx="-5" cy="-1" r="4" class="sab-panuelo"/><circle cx="0" cy="1" r="2.6" class="eva-pinza"/>
      </g>
      <g class="eva-ojos">
        <g data-ojos="abiertos">
          <g class="eva-ojo"><ellipse cx="80" cy="95" rx="6.5" ry="7" class="sab-iris"/><ellipse cx="80.5" cy="95.5" rx="3" ry="4.6" class="eva-tinta"/><circle cx="82.6" cy="93.4" r="1.6" class="eva-brillo"/><path d="M72 90 Q80 84 89 89 L89 93.6 Q80 90 72 94.4 Z" class="sab-pelaje"/><path d="M89 93 Q80 89.4 72 94 L65.5 89.5" class="sab-delineado"/></g>
          <g class="eva-ojo eva-ojo-d"><ellipse cx="120" cy="95" rx="6.5" ry="7" class="sab-iris"/><ellipse cx="120.5" cy="95.5" rx="3" ry="4.6" class="eva-tinta"/><circle cx="122.6" cy="93.4" r="1.6" class="eva-brillo"/><path d="M128 90 Q120 84 111 89 L111 93.6 Q120 90 128 94.4 Z" class="sab-pelaje"/><path d="M111 93 Q120 89.4 128 94 L134.5 89.5" class="sab-delineado"/></g>
        </g>
        <g data-ojos="cerrados">
          <path d="M72 96 Q80 90 88 96 M72 96 L67 93" class="sab-delineado"/>
          <path d="M112 96 Q120 90 128 96 M128 96 L133 93" class="sab-delineado"/>
        </g>
        <g data-ojos="guino">
          <g class="eva-ojo"><ellipse cx="80" cy="95" rx="6.5" ry="7" class="sab-iris"/><ellipse cx="80.5" cy="95.5" rx="3" ry="4.6" class="eva-tinta"/><circle cx="82.6" cy="93.4" r="1.6" class="eva-brillo"/><path d="M72 90 Q80 84 89 89 L89 93.6 Q80 90 72 94.4 Z" class="sab-pelaje"/><path d="M89 93 Q80 89.4 72 94 L65.5 89.5" class="sab-delineado"/></g>
          <path d="M112 95 Q120 99 128 95 M128 95 L133 92" class="sab-delineado"/>
        </g>
      </g>
      <g class="sab-antifaz">
        <path fill-rule="evenodd" d="M60 92 C61 80 76 78 90 83 Q100 87 110 83 C124 78 139 80 140 92 C141 106 128 110 117 106 Q107 102 100 101 Q93 102 83 106 C72 110 59 106 60 92 Z M70.5 95 a9.5 9 0 1 0 19 0 a9.5 9 0 1 0 -19 0 Z M110.5 95 a9.5 9 0 1 0 19 0 a9.5 9 0 1 0 -19 0 Z" class="sab-antifaz-tela"/>
        <path d="M61 90 L46 82 L49 92 L44 100 L61 96 Z" class="sab-antifaz-tela"/>
        <path d="M139 90 L154 82 L151 92 L156 100 L139 96 Z" class="sab-antifaz-tela"/>
        <path d="M70 84 Q78 81 86 84" class="sab-antifaz-brillo"/>
      </g>
      <g class="eva-cejas">
        <path d="M69 81 Q76 74 89 78" class="eva-ceja eva-ceja-i"/>
        <path d="M111 76 Q124 68 132 79" class="eva-ceja eva-ceja-d"/>
      </g>
      <circle cx="70" cy="112" r="5" class="eva-mejilla"/>
      <circle cx="130" cy="112" r="5" class="eva-mejilla"/>
      <path d="M94 121 Q100 117 106 121 Q104 127 100 128 Q96 127 94 121 Z" class="eva-tinta"/>
      <g class="eva-boca">
        <path data-forma="sonrisa" d="M92 134 Q100 140 108 134" class="eva-linea"/>
        <path data-forma="sonrisa-grande" d="M89 132 Q100 144 111 132" class="eva-linea"/>
        <path data-forma="risa" d="M89 132 Q100 132 111 132 Q108 145 100 145 Q92 145 89 132 Z" class="eva-tinta"/>
        <ellipse data-forma="o" cx="100" cy="138" rx="4.5" ry="6" class="eva-tinta"/>
        <path data-forma="torcida" d="M92 138 Q100 136 109 132" class="eva-linea"/>
        <path data-forma="pensando" d="M93 138 Q100 135 107 137" class="eva-linea"/>
        <path data-forma="cerrada" d="M93 135 Q100 138 107 135" class="eva-linea"/>
        <ellipse data-forma="media" cx="100" cy="136.5" rx="6" ry="3.8" class="eva-tinta"/>
        <g data-forma="abierta"><ellipse cx="100" cy="137.5" rx="7" ry="6.5" class="eva-tinta"/><ellipse cx="100" cy="140.5" rx="4" ry="2.3" class="eva-lengua"/></g>
      </g>
    </g>
    <g clip-path="url(#sab-corte)">
    <g class="eva-mano" data-mano="ola">${BRAZO(176, 214, 162, 128)}<g class="eva-palma-ola">${PATA(162, 122, 12)}</g></g>
    <g class="eva-mano" data-mano="barbilla">${BRAZO(138, 214, 114, 152)}${PUNO_BARBILLA(112, 148)}</g>
    <g class="eva-mano" data-mano="pulgar">${BRAZO(170, 214, 156, 160)}${PUNO_PULGAR(156, 156)}</g>
    <g class="eva-mano" data-mano="arriba">${BRAZO(58, 214, 38, 92)}${PATA(38, 86, -14)}${BRAZO(142, 214, 162, 92)}${PATA(162, 86, 14)}</g>
    <g class="eva-mano" data-mano="mejillas">${BRAZO(54, 214, 64, 142)}${PATA(64, 136, -8)}${BRAZO(146, 214, 136, 142)}${PATA(136, 136, 8)}</g>
    <g class="eva-mano" data-mano="palmas">${BRAZO(52, 214, 40, 176)}${PATA(38, 170, -60)}${BRAZO(148, 214, 160, 176)}${PATA(162, 170, 60)}</g>
    <g class="eva-mano" data-mano="oreja">${BRAZO(170, 214, 150, 118)}${PATA(148, 108, -18)}</g>
    </g>
  </g>
  <g class="eva-burbuja">
    <circle cx="160" cy="44" r="16" class="eva-nube"/>
    <circle cx="153" cy="44" r="2.6" class="eva-punto"/><circle cx="160" cy="44" r="2.6" class="eva-punto"/><circle cx="167" cy="44" r="2.6" class="eva-punto"/>
  </g>
</svg>`;

/** Personajes: el dibujo y el nombre para lectores de pantalla. */
export const PERSONAJES = {
  eva: { svg: SVG, etiqueta: 'Eva, tu tutora' },
  sabrina: { svg: SVG_SABRINA, etiqueta: 'Sabrina, tu tutora zorra' },
};

/** Boca en reposo y ojos de cada emoción. */
const CARA = {
  neutral: { boca: 'sonrisa', ojos: 'abiertos' },
  feliz: { boca: 'sonrisa-grande', ojos: 'abiertos' },
  risa: { boca: 'risa', ojos: 'cerrados' },
  sorprendida: { boca: 'o', ojos: 'abiertos' },
  duda: { boca: 'torcida', ojos: 'abiertos' },
  animo: { boca: 'sonrisa-grande', ojos: 'guino' },
  celebrando: { boca: 'risa', ojos: 'cerrados' },
};

/**
 * Gestos de un momento: qué mano muestran, cuánto duran y qué cara ponen mientras tanto.
 * (Los movimientos de cabeza y cuerpo están en el CSS: .eva[data-gesto='…'].)
 */
export const GESTOS = {
  saludar: { mano: 'ola', ms: 1900, emocion: 'feliz' },
  asentir: { mano: null, ms: 1100 },
  pensar: { mano: 'barbilla', ms: 1800 },
  reir: { mano: null, ms: 1500, emocion: 'risa' },
  sorpresa: { mano: 'mejillas', ms: 1400, emocion: 'sorprendida' },
  pulgar: { mano: 'pulgar', ms: 1500, emocion: 'feliz' },
  celebrar: { mano: 'arriba', ms: 2200, emocion: 'celebrando' },
  duda: { mano: 'palmas', ms: 1500, emocion: 'duda' },
  atento: { mano: 'oreja', ms: 1600 },
  despedirse: { mano: 'ola', ms: 2000, emocion: 'feliz', ojos: 'cerrados' },
  // Fase 1.5 (propio de Sabrina): ceja levantada para la ironía.
  ceja: { mano: null, ms: 1700, emocion: 'duda' },
};

export const ESTADOS = ['reposo', 'pensando', 'hablando', 'escuchando'];

export class Avatar {
  /** personaje: 'eva' (por defecto) o 'sabrina'. Misma API para las dos. */
  constructor(tamano = 'grande', personaje = 'eva') {
    const p = PERSONAJES[personaje] ? personaje : 'eva';
    this.personaje = p;
    this.el = document.createElement('div');
    this.el.className = `eva eva-${tamano}${p === 'eva' ? '' : ` ${p}`}`;
    this.el.innerHTML = PERSONAJES[p].svg;
    this.el.setAttribute('role', 'img');
    this.el.setAttribute('aria-label', PERSONAJES[p].etiqueta);
    this.el.dataset.antifaz = 'no';
    this.boca = 'sonrisa';
    this._emocion = 'neutral';
    this.el.dataset.emocion = 'neutral';
    this.el.dataset.ojos = 'abiertos';
    this.el.dataset.mira = 'tu';
    this.estado('reposo');
    this._vivo = true;
    this._programarParpadeo();
    this._programarInclinacion();
  }

  /**
   * reposo · pensando · hablando · escuchando
   * opciones.sincronizada (hablando): la boca la mueve el volumen real de la voz (nivelVoz).
   */
  estado(e, opciones = {}) {
    this.el.dataset.estado = e;
    clearInterval(this._bocaTimer);
    this._sincronizada = false;
    if (e !== 'escuchando') this.nivel(0);
    this.el.dataset.mira = e === 'pensando' ? 'arriba' : 'tu'; // mientras habla o escucha, te mira
    if (e === 'hablando') {
      if (opciones && opciones.sincronizada) {
        this._sincronizada = true;
        this._ponerBoca('cerrada');
      } else {
        const formas = ['media', 'abierta', CARA[this._emocion].boca === 'risa' ? 'risa' : 'sonrisa'];
        this._bocaTimer = setInterval(() => {
          const otras = formas.filter((f) => f !== this.boca);
          this._ponerBoca(otras[Math.floor(Math.random() * otras.length)]);
        }, 130);
        this._ponerBoca('media');
      }
    } else if (e === 'pensando') {
      this._ponerBoca('pensando');
    } else {
      this._ponerBoca(CARA[this._emocion].boca);
    }
  }

  /** Volumen de la voz (0..1) mientras habla con audio: abre más o menos la boca. */
  nivelVoz(n) {
    if (!this._sincronizada || this.el.dataset.estado !== 'hablando') return;
    const forma = n < 0.08 ? 'cerrada' : n < 0.3 ? 'media' : n < 0.65 ? (this.boca === 'o' ? 'abierta' : Math.random() < 0.15 ? 'o' : 'abierta') : 'abierta';
    if (forma !== this.boca) this._ponerBoca(forma);
  }

  /** Cambia la emoción (cara). Si no se reconoce, queda neutral. */
  emocion(nombre) {
    const e = CARA[nombre] ? nombre : 'neutral';
    this._emocion = e;
    this.el.dataset.emocion = e;
    if (!this.el.dataset.gesto) this.el.dataset.ojos = CARA[e].ojos;
    if (this.el.dataset.estado === 'reposo' || this.el.dataset.estado === 'escuchando') this._ponerBoca(CARA[e].boca);
  }

  get emocionActual() {
    return this._emocion;
  }

  /** Gesto de un momento (saludar, asentir, celebrar…). Vuelve sola a su estado al terminar. */
  gesto(nombre) {
    const g = GESTOS[nombre];
    if (!g) return;
    clearTimeout(this._gestoTimer);
    const antes = this._emocion;
    this.el.dataset.gesto = nombre;
    if (g.mano) this.el.dataset.mano = g.mano;
    else delete this.el.dataset.mano;
    if (g.emocion) this.emocion(g.emocion);
    if (g.ojos) this.el.dataset.ojos = g.ojos;
    this._gestoTimer = setTimeout(() => {
      delete this.el.dataset.gesto;
      delete this.el.dataset.mano;
      if (g.emocion && this._emocion === g.emocion) this.emocion(g.emocion === 'celebrando' ? 'feliz' : antes);
      else this.el.dataset.ojos = CARA[this._emocion].ojos;
    }, g.ms);
  }

  /** Fase 1.5: pone o quita el antifaz (solo se ve en Sabrina; animación de 0,3 s en el CSS). */
  antifaz(si) {
    this.el.dataset.antifaz = si ? 'si' : 'no';
  }

  /** Nivel del micrófono (0..1): Eva asiente mientras escucha. */
  nivel(n) {
    this.el.style.setProperty('--nivel', Number(n || 0).toFixed(2));
  }

  _ponerBoca(f) {
    this.boca = f;
    this.el.dataset.boca = f;
  }

  _programarParpadeo() {
    const espera = 2800 + Math.random() * 2600;
    this._parpTimer = setTimeout(() => {
      if (!this._vivo) return;
      if (this._montado && !this.el.isConnected) return this.destruir(); // ya no está en pantalla
      if (this.el.isConnected) this._montado = true;
      if (this.el.dataset.ojos === 'abiertos') {
        this.el.classList.add('parpadea');
        setTimeout(() => this.el.classList.remove('parpadea'), 150);
      }
      this._programarParpadeo();
    }, espera);
  }

  /** Reposo con vida: a ratos inclina la cabeza o mira a un lado y vuelve a mirarte. */
  _programarInclinacion() {
    const espera = 5000 + Math.random() * 5000;
    this._incTimer = setTimeout(() => {
      if (!this._vivo) return;
      if (this.el.dataset.estado === 'reposo' && !this.el.dataset.gesto) {
        const r = Math.random();
        if (r < 0.5) {
          const lado = r < 0.25 ? 'inclina-i' : 'inclina-d';
          this.el.classList.add(lado);
          setTimeout(() => this.el.classList.remove(lado), 1600);
        } else {
          this.el.dataset.mira = r < 0.75 ? 'izq' : 'der';
          setTimeout(() => this.el.dataset.estado === 'reposo' && (this.el.dataset.mira = 'tu'), 1300);
        }
      }
      this._programarInclinacion();
    }, espera);
  }

  destruir() {
    this._vivo = false;
    clearTimeout(this._parpTimer);
    clearTimeout(this._incTimer);
    clearTimeout(this._gestoTimer);
    clearInterval(this._bocaTimer);
  }
}
