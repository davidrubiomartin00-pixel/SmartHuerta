const reloj = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit',
});

export function horaLocal(ahora = new Date()) {
  return reloj.format(ahora).replace(' ', 'T');
}

export function tramoActual(tramos, ahora = new Date()) {
  return tramos.find(tramo => tramo.fechaHora === `${horaLocal(ahora)}:00`) ?? null;
}

// Convierte 'YYYY-MM-DDTHH:00' (hora oficial peninsular) en un Date, probando CET y CEST.
export function fechaDeHoraLocal(fechaHora) {
  const utc = Date.parse(`${fechaHora}:00Z`);
  for (const desfase of [1, 2]) {
    const fecha = new Date(utc - desfase * 3600000);
    if (horaLocal(fecha) === fechaHora.slice(0, 13)) return fecha;
  }
  return new Date(utc - 3600000);
}

// Altura y azimut (grados; azimut desde el norte en sentido horario) del sol en Ituero y Lama.
export function posicionSolar(ahora) {
  const dia = Math.floor((Date.UTC(ahora.getUTCFullYear(), ahora.getUTCMonth(), ahora.getUTCDate()) -
    Date.UTC(ahora.getUTCFullYear(), 0, 0)) / 86400000);
  const rad = Math.PI / 180;
  const latitud = 40.8 * rad;
  const inclinacion = -23.44 * rad * Math.cos(2 * Math.PI * (dia + 10) / 365.24);
  const b = 2 * Math.PI * (dia - 81) / 365.24;
  const correccion = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
  const solar = ahora.getUTCHours() + (ahora.getUTCMinutes() + correccion) / 60 - 4.38 / 15;
  const horario = (solar - 12) * 15 * rad;
  const seno = Math.sin(latitud) * Math.sin(inclinacion) + Math.cos(latitud) * Math.cos(inclinacion) * Math.cos(horario);
  const azimut = Math.atan2(Math.sin(horario),
    Math.cos(horario) * Math.sin(latitud) - Math.tan(inclinacion) * Math.cos(latitud)) / rad + 180;
  return { altura: Math.asin(Math.max(-1, Math.min(1, seno))) / rad, azimut: (azimut + 360) % 360 };
}

export function ambienteLocal(modo, ahora, tramo) {
  const noche = modo === 'noche' || (modo === 'auto' && posicionSolar(ahora).altura < -.83);
  const codigo = Number(tramo?.cielo?.slice(0, 2));
  let cielo = 'despejado';
  if ([33, 34, 36, 71, 72, 73].includes(codigo)) cielo = 'nieve';
  else if (codigo >= 23 && codigo < 70) cielo = 'lluvia';
  else if (codigo >= 12) cielo = 'nubes';
  return { noche, cielo };
}

export function aplicarTiempo(tramo) {
  return {
    tempExterior: tramo.tempExterior,
    viento: Math.max(tramo.viento ?? 0, tramo.racha ?? 0),
    helada: tramo.tempExterior <= 0,
  };
}
