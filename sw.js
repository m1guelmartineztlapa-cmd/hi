// Service worker: guarda la interfaz para que abra rápido y sin conexión.
// Nunca guarda ni intercepta las llamadas a Gemini ni a la voz de Edge (son de otro dominio).
const VERSION = 'hi-v4-4-0';
const ARCHIVOS = [
  // lista:inicio (node dev/preparar.mjs)
  './',
  'index.html',
  'manifest.webmanifest',
  'js/tema.js',
  'js/app.js',
  'css/escucha.css',
  'css/nivel.css',
  'css/taller.css',
  'js/actualizar.js',
  'js/alumno.js',
  'js/anfitriona.js',
  'js/aprendizaje.js',
  'js/audios.js',
  'js/avatar-capas.js',
  'js/avatar.js',
  'js/avatar3d.js',
  'js/ayuda.js',
  'js/celebracion.js',
  'js/componentes.js',
  'js/correcciones.js',
  'js/curva-palabras.js',
  'js/datos.js',
  'js/demo.js',
  'js/diag.js',
  'js/dialogos-a1.js',
  'js/dialogos-a2.js',
  'js/ejercicios-a1.js',
  'js/ejercicios-a2.js',
  'js/ejercicios.js',
  'js/errores-tipicos.js',
  'js/escucha.js',
  'js/eva.js',
  'js/examen-datos.js',
  'js/explicar.js',
  'js/fichas.js',
  'js/fin-de-frase.js',
  'js/fluidez.js',
  'js/formas.js',
  'js/frases.js',
  'js/gemini.js',
  'js/generador.js',
  'js/grabadora.js',
  'js/hablado.js',
  'js/hojas.js',
  'js/homofonos.js',
  'js/huellas.js',
  'js/iconos.js',
  'js/idioma.js',
  'js/lecciones-datos.js',
  'js/lecciones.js',
  'js/lecturas-a1a2.js',
  'js/lista-palabras.js',
  'js/mapa-curso.js',
  'js/meta.js',
  'js/microfono.js',
  'js/movimiento.js',
  'js/nivel.js',
  'js/nube.js',
  'js/oir-primero.js',
  'js/palabras-diario.js',
  'js/palabras-motor.js',
  'js/palabras-ngsl-2.js',
  'js/palabras-ngsl.js',
  'js/palabras-todas.js',
  'js/pantallas/calculo.js',
  'js/pantallas/charla.js',
  'js/pantallas/conversacion.js',
  'js/pantallas/escucha.js',
  'js/pantallas/examen.js',
  'js/pantallas/hablar.js',
  'js/pantallas/inicio.js',
  'js/pantallas/leccion-tuya.js',
  'js/pantallas/leccion.js',
  'js/pantallas/lecciones.js',
  'js/pantallas/marco.js',
  'js/pantallas/nube.js',
  'js/pantallas/onboarding.js',
  'js/pantallas/oral.js',
  'js/pantallas/palabras.js',
  'js/pantallas/perfil.js',
  'js/pantallas/progreso.js',
  'js/pantallas/prueba-palabras.js',
  'js/pantallas/prueba.js',
  'js/pantallas/repaso.js',
  'js/pantallas/resumen.js',
  'js/pantallas/reto.js',
  'js/pantallas/semana.js',
  'js/pantallas/silencio.js',
  'js/pantallas/ubicacion.js',
  'js/peldano.js',
  'js/pistas-ingles.js',
  'js/practica.js',
  'js/preguntas.js',
  'js/pronunciacion.js',
  'js/prueba-palabras.js',
  'js/pruebas.js',
  'js/racha.js',
  'js/reconocimiento.js',
  'js/repaso.js',
  'js/repeticion.js',
  'js/respaldo.js',
  'js/retiradas.js',
  'js/rutina.js',
  'js/semana.js',
  'js/serio.js',
  'js/silencio-textos.js',
  'js/silencio.js',
  'js/sobre-ti.js',
  'js/sonidos.js',
  'js/store.js',
  'js/taller.js',
  'js/tts-edge.js',
  'js/tts-google.js',
  'js/tunivel.js',
  'js/tutoras.js',
  'js/tuyas.js',
  'js/ui-pronunciacion.js',
  'js/util.js',
  'js/version.js',
  'js/voz.js',
  'js/zuri-capas.js',
  'js/zuri.js',
  'css/app.css',
  'css/lecciones.css',
  'css/negro.css',
  'css/movimiento.css',
  'css/pantallas.css',
  'css/listas.css',
  'css/silencio.css',
  'css/pruebas.css',
  'css/temas.css',
  'modelos/zuri.webp',
  'modelos/eva.webp',
  'modelos/zuri/cabeza.webp',
  'modelos/zuri/cara.webp',
  'modelos/zuri/cuerpo.webp',
  'modelos/zuri/escena.webp',
  'modelos/zuri/feliz.webp',
  'modelos/zuri/fondo.webp',
  'modelos/zuri/piezas.webp',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
  // lista:fin
];

// Fase 3B: se guarda todo de una vez al instalar (pidiendo a la red, sin la caché del navegador), para que una
// versión nunca quede a medias.
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(VERSION).then((c) => c.addAll(ARCHIVOS.map((a) => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION && !k.startsWith('hi-voz')).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

// Fase 3B: lo guardado primero (abre al instante aunque la red vaya mal, como una app de App Store). La versión nueva
// llega cuando cambia VERSION: el navegador ve un sw.js distinto, guarda la versión entera y js/app.js recarga sola la
// app (nunca a media práctica). Lo que no está en la lista (modelo 3D, three.js…) se guarda la primera vez que se pide.
// Sin conexión y sin nada guardado: index.html para las pantallas.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(
      (guardado) =>
        guardado ||
        fetch(req)
          .then((resp) => {
            if (resp.ok && resp.status === 200) {
              const copia = resp.clone();
              caches.open(VERSION).then((c) => c.put(req, copia));
            }
            return resp;
          })
          .catch(() => (req.mode === 'navigate' ? caches.match('index.html') : Response.error()))
    )
  );
});
