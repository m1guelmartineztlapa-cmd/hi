// Servidor local para desarrollo: sirve app/ bajo /hi/ (igual que GitHub Pages).
// Uso: node dev/servidor.mjs  →  http://localhost:5173/hi/
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const PUERTO = Number(process.env.PORT) || 5173;
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.wav': 'audio/wav' };

createServer(async (req, res) => {
  let ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (ruta === '/' ) { res.writeHead(302, { Location: '/hi/' }); return res.end(); }
  if (!ruta.startsWith('/hi/')) { res.writeHead(404); return res.end('404'); }
  ruta = ruta.slice(4) ? normalize(ruta.slice(4)).replace(/^[\/]+/, '') : '';
  if (ruta.includes('..') || ruta.startsWith('dev') || ruta.startsWith('.')) { res.writeHead(403); return res.end(); }
  let archivo = join(RAIZ, ruta || 'index.html');
  try { if ((await stat(archivo)).isDirectory()) archivo = join(archivo, 'index.html'); } catch {}
  try {
    const datos = await readFile(archivo);
    res.writeHead(200, { 'Content-Type': TIPOS[extname(archivo)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(datos);
  } catch { res.writeHead(404); res.end('404'); }
}).listen(PUERTO, () => console.log(`hi en http://localhost:${PUERTO}/hi/`));
