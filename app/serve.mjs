import { createServer } from 'node:http';
import { readFile, readdir, stat } from 'node:fs/promises';
import { extname } from 'node:path';
import { obtenerPrevision } from './aemet.mjs';
import { esquemaMontaje } from './src/montaje-svg.mjs';

const port = Number(process.env.SMARTHUERTA_PORT ?? 8080);
const permitidas = new Set([
  '/index.html', '/src/simulador.mjs', '/src/cultivos.mjs', '/src/montaje.mjs',
  '/src/recomendaciones.mjs', '/src/tiempo.mjs', '/src/serie.mjs', '/src/montaje-svg.mjs',
]);
const tipos = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml; charset=utf-8' };

// Firmware ESP-IDF ya compilado (idf.py build) que la guía de montaje graba desde el navegador.
const firmware = new URL('../firmware/SmartHuertaIdf/', import.meta.url);
const binarios = { 'bootloader.bin': 'bootloader', 'partition-table.bin': 'partition-table', 'smarthuerta_v1.bin': 'app' };

async function manifiestoFirmware(base = firmware) {
  const args = JSON.parse(await readFile(new URL('build/flasher_args.json', base), 'utf8'));
  const partes = [];
  let compilado = 0;
  for (const [archivo, clave] of Object.entries(binarios)) {
    const { offset, file } = args[clave];
    const info = await stat(new URL('build/' + file, base));
    compilado = Math.max(compilado, info.mtimeMs);
    partes.push({ nombre: clave, url: '/firmware/' + archivo, direccion: Number(offset), bytes: info.size });
  }
  const fuentes = await readdir(new URL('main/', base));
  const editado = Math.max(...await Promise.all(fuentes.map(async f => (await stat(new URL('main/' + f, base))).mtimeMs)));
  return {
    chip: args.extra_esptool_args?.chip ?? 'esp32',
    ajustes: args.flash_settings,
    partes,
    compilado: new Date(compilado).toISOString(),
    desactualizado: editado > compilado,
  };
}

createServer(async (req, res) => {
  const ruta = (req.url ?? '').split('?')[0];
  const archivo = ruta === '/' ? '/index.html' : ruta;
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end('Método no permitido.');
    return;
  }
  if (ruta === '/api/tiempo/ituero-y-lama') {
    const clave = process.env.AEMET_API_KEY?.trim();
    const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
    try {
      const prevision = await obtenerPrevision(clave);
      res.writeHead(200, headers).end(req.method === 'HEAD' ? undefined : JSON.stringify(prevision));
    } catch (error) {
      console.warn(error.message);
      res.writeHead(clave ? 502 : 503, headers).end(req.method === 'HEAD' ? undefined : JSON.stringify({ error: error.message }));
    }
    return;
  }
  if (ruta === '/firmware/manifest.json') {
    const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
    try {
      const cuerpo = JSON.stringify(await manifiestoFirmware());
      res.writeHead(200, headers).end(req.method === 'HEAD' ? undefined : cuerpo);
    } catch {
      res.writeHead(404, headers).end(req.method === 'HEAD' ? undefined : JSON.stringify({
        error: 'No hay firmware compilado. Ejecuta idf.py build en firmware/SmartHuertaIdf.' }));
    }
    return;
  }
  const bin = ruta.match(/^\/firmware\/([\w.-]+\.bin)$/);
  if (bin && binarios[bin[1]]) {
    try {
      const args = JSON.parse(await readFile(new URL('build/flasher_args.json', firmware), 'utf8'));
      const datos = await readFile(new URL('build/' + args[binarios[bin[1]]].file, firmware));
      res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': datos.length,
        'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }).end(req.method === 'HEAD' ? undefined : datos);
    } catch {
      res.writeHead(404).end('Firmware no compilado.');
    }
    return;
  }
  if (ruta === '/montaje-v1.svg' || ruta === '/assets/montaje-guiado.svg') {
    const montaje = new URL(req.url ?? '/', 'http://x').searchParams.get('m') === 'dos' ? 'dos' : 'una';
    const svg = esquemaMontaje({ montaje, guiado: ruta === '/assets/montaje-guiado.svg' });
    res.writeHead(200, {
      'Content-Type': tipos['.svg'],
      'Content-Length': Buffer.byteLength(svg),
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    }).end(req.method === 'HEAD' ? undefined : svg);
    return;
  }
  if (!permitidas.has(archivo)) {
    res.writeHead(404).end('Archivo no encontrado.');
    return;
  }
  try {
    const datos = await readFile(new URL('.' + archivo, import.meta.url));
    res.writeHead(200, {
      'Content-Type': tipos[extname(archivo)],
      'Content-Length': datos.length,
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    }).end(req.method === 'HEAD' ? undefined : datos);
  } catch (error) {
    console.error(`No se pudo servir ${archivo}:`, error);
    res.writeHead(500).end('No se pudo leer el recurso local.');
  }
}).on('error', error => {
  console.error(`No se pudo abrir SmartHuerta en el puerto ${port}: ${error.message}`);
  process.exitCode = 1;
}).listen(port, '127.0.0.1', () => console.log(`SmartHuerta: http://127.0.0.1:${port}`));
