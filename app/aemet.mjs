import { horaLocal } from './src/tiempo.mjs';

const base = 'https://opendata.aemet.es';
const municipio = '40104';
let cache;

function numero(value, min, max) {
  const v = Array.isArray(value) ? value.find(x => x !== '' && x != null) : value;
  if ((typeof v !== 'number' && typeof v !== 'string') || String(v).trim() === '') return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
}

export function normalizarPrevision(datos, desde = horaLocal()) {
  const parte = Array.isArray(datos) && datos.find(p => String(p?.id) === municipio);
  if (typeof parte?.elaborado !== 'string' || !Number.isFinite(Date.parse(parte.elaborado)) ||
      !Array.isArray(parte.prediccion?.dia)) {
    throw new Error('AEMET no devolvió una previsión municipal válida.');
  }
  const tramos = [];
  for (const dia of parte.prediccion.dia) {
    if (!/^\d{4}-\d{2}-\d{2}/.test(dia?.fecha) || !Array.isArray(dia.temperatura)) continue;
    const cielos = new Map((Array.isArray(dia.estadoCielo) ? dia.estadoCielo : [])
      .map(dato => [dato.periodo, /^\d{2}n?$/.test(dato.value) ? dato.value : null]));
    const vientos = new Map();
    for (const dato of Array.isArray(dia.vientoAndRachaMax) ? dia.vientoAndRachaMax : []) {
      const fila = vientos.get(dato.periodo) ?? { viento: null, racha: null };
      fila.viento = numero(dato.velocidad, 0, 300) ?? fila.viento;
      fila.racha = numero(dato.value ?? dato.racha, 0, 300) ?? fila.racha;
      vientos.set(dato.periodo, fila);
    }
    for (const dato of dia.temperatura) {
      if (!/^(?:[01]\d|2[0-3])$/.test(dato.periodo)) continue;
      const fechaHora = `${dia.fecha.slice(0, 10)}T${dato.periodo}:00`;
      const tempExterior = numero(dato.value, -50, 80);
      const viento = vientos.get(dato.periodo);
      if (fechaHora < desde || tempExterior === null || !viento || (viento.viento === null && viento.racha === null)) continue;
      tramos.push({ fechaHora, tempExterior, ...viento, cielo: cielos.get(dato.periodo) ?? null });
    }
  }
  if (!tramos.length) throw new Error('AEMET no devolvió horas futuras con temperatura y viento utilizables.');
  return { elaborado: parte.elaborado, tramos: tramos.sort((a, b) => a.fechaHora.localeCompare(b.fechaHora)) };
}

export async function obtenerPrevision(clave) {
  if (!clave) throw new Error('Configura AEMET_API_KEY en el servidor local para consultar la previsión.');
  if (cache?.vence > Date.now()) return cache.prevision;
  const ruta = `${base}/opendata/api/prediccion/especifica/municipio/horaria/${municipio}`;
  try {
    const primero = await fetch(ruta, { headers: { api_key: clave }, signal: AbortSignal.timeout(6000), redirect: 'error' });
    if (!primero.ok) throw new Error(`HTTP ${primero.status}`);
    const meta = await primero.json();
    const url = new URL(meta.datos);
    if (url.origin !== base || !url.pathname.startsWith('/opendata/')) throw new Error('Origen de datos no válido');
    const segundo = await fetch(url, { signal: AbortSignal.timeout(6000), redirect: 'error' });
    if (!segundo.ok) throw new Error(`HTTP ${segundo.status}`);
    const datos = new TextDecoder('iso-8859-1').decode(await segundo.arrayBuffer());
    const prevision = normalizarPrevision(JSON.parse(datos));
    cache = { prevision, vence: Date.now() + 10 * 60 * 1000 };
    return prevision;
  } catch {
    throw new Error('No se pudo obtener una previsión válida de AEMET. Revisa la clave y la conexión, o usa un escenario manual.');
  }
}
