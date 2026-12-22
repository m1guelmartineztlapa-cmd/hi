// Service worker: guarda la interfaz para que abra rápido y sin conexión.
// Nunca guarda ni intercepta las llamadas a Gemini ni a la voz de Edge (son de otro dominio).
const VERSION = 'hi-v3-4-0';
const ARCHIVOS = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/app.js', 'js/diag.js', 'js/util.js', 'js/store.js', 'js/datos.js', 'js/gemini.js', 'js/demo.js',
  'js/grabadora.js', 'js/voz.js', 'js/tts-google.js', 'js/tts-edge.js', 'js/frases.js', 'js/avatar.js', 'js/eva.js', 'js/aprendizaje.js', 'js/reconocimiento.js', 'js/homofonos.js', 'js/tutoras.js',
  'js/iconos.js', 'js/repeticion.js', 'js/fluidez.js', 'js/pronunciacion.js', 'js/ui-pronunciacion.js', 'js/repaso.js', 'js/rutina.js', 'js/racha.js', 'js/practica.js', 'js/componentes.js', 'js/celebracion.js', 'js/idioma.js', 'js/peldano.js', 'js/tunivel.js',
  'js/pantallas/onboarding.js', 'js/pantallas/inicio.js', 'js/pantallas/hablar.js',
  'js/pantallas/charla.js', 'js/pantallas/resumen.js', 'js/pantallas/perfil.js', 'js/pantallas/reto.js', 'js/pantallas/repaso.js', 'js/pantallas/progreso.js',
  'css/lecciones.css', 'css/negro.css', 'css/movimiento.css', 'js/movimiento.js', 'js/fin-de-frase.js', 'js/correcciones.js', 'js/lecciones-datos.js', 'js/lecciones.js', 'js/pantallas/leccion.js', 'js/pantallas/lecciones.js', 'js/pantallas/palabras.js',
  'js/avatar3d.js', 'js/zuri.js', // fase 3B: faltaban (los importa app.js al arrancar)
  // Fase 5: Zuri en capas (Eva sigue en 3D: su modelo y three.js se guardan la primera vez que se usan).
  'css/pantallas.css', 'css/temas.css', 'js/tema.js', 'js/anfitriona.js', 'js/avatar-capas.js', 'js/zuri-capas.js', 'modelos/zuri.webp', 'modelos/eva.webp',
  'modelos/zuri/fondo.webp', 'modelos/zuri/cuerpo.webp', 'modelos/zuri/brazo.webp', 'modelos/zuri/cabeza.webp', 'modelos/zuri/cara.webp', 'modelos/zuri/micro.webp', 'modelos/zuri/escena.webp', 'modelos/zuri/feliz.webp',
  'js/hojas.js', // fase 3B
  'js/sonidos.js', 'js/curva-palabras.js', // fase 3C
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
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
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION && k !== 'hi-voz-fija').map((k) => caches.delete(k)))).then(() => self.clients.claim())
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
