// Service worker: guarda la interfaz para que abra rápido y sin conexión.
// Nunca guarda ni intercepta las llamadas a Gemini ni a la voz de Edge (son de otro dominio).
const VERSION = 'hi-v2-1-0';
const ARCHIVOS = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/app.js', 'js/diag.js', 'js/util.js', 'js/store.js', 'js/datos.js', 'js/gemini.js', 'js/demo.js',
  'js/grabadora.js', 'js/voz.js', 'js/tts-google.js', 'js/tts-edge.js', 'js/frases.js', 'js/avatar.js', 'js/eva.js', 'js/aprendizaje.js', 'js/reconocimiento.js', 'js/homofonos.js', 'js/sabrina.js', 'js/tutoras.js',
  'js/iconos.js', 'js/repeticion.js', 'js/fluidez.js', 'js/pronunciacion.js', 'js/ui-pronunciacion.js', 'js/repaso.js', 'js/rutina.js', 'js/racha.js', 'js/practica.js', 'js/componentes.js', 'js/celebracion.js', 'js/idioma.js', 'js/peldano.js', 'js/tunivel.js',
  'js/pantallas/onboarding.js', 'js/pantallas/inicio.js', 'js/pantallas/hablar.js',
  'js/pantallas/charla.js', 'js/pantallas/resumen.js', 'js/pantallas/perfil.js', 'js/pantallas/reto.js', 'js/pantallas/repaso.js', 'js/pantallas/progreso.js',
  'css/lecciones.css', 'js/correcciones.js', 'js/lecciones-datos.js', 'js/lecciones.js', 'js/pantallas/leccion.js', 'js/pantallas/lecciones.js', 'js/pantallas/palabras.js',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

// Red primero (para recibir actualizaciones), caché si no hay conexión.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(req)
      .then((resp) => {
        if (resp.ok) {
          const copia = resp.clone();
          caches.open(VERSION).then((c) => c.put(req, copia));
        }
        return resp;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('index.html')))
  );
});
