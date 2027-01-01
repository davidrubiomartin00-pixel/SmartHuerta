export const lecturasIniciales = {
  tempInterior: 26, tempExterior: 18, humedadAire: 65, viento: 10,
  helada: false, ph: 6.4, humedadSuelo: 48, nivel: 72,
};

export const umbralesIniciales = {
  tempAbre: 28, tempCierra: 25, aireAbre: 85, aireCierra: 75,
  frio: 5, vientoMax: 35, sueloSeco: 35, sueloHumedo: 45, tanqueMin: 20,
};

export const camposLectura = {
  tempInterior: ['Temperatura interior', '°C', -50, 80],
  tempExterior: ['Temperatura exterior', '°C', -50, 80],
  humedadAire: ['Humedad ambiental', '% HR', 0, 100],
  viento: ['Velocidad del viento', 'km/h', 0, 300],
  ph: ['pH del suelo', 'pH', 0, 14],
  humedadSuelo: ['Humedad del suelo', '% sim.', 0, 100],
  nivel: ['Nivel del depósito', '%', 0, 100],
};

export const camposUmbral = {
  tempAbre: ['Abrir por encima de', '°C', -50, 80],
  tempCierra: ['Cerrar por temperatura a', '°C', -50, 80],
  aireAbre: ['Abrir por humedad superior a', '% HR', 0, 100],
  aireCierra: ['Cerrar por humedad a', '% HR', 0, 100],
  frio: ['Bloquear ventilación por frío exterior a', '°C', -50, 80],
  vientoMax: ['Bloquear por viento desde', 'km/h', 1, 300],
  sueloSeco: ['Regar por debajo de', '% sim.', 0, 100],
  sueloHumedo: ['Detener goteo al llegar a', '% sim.', 0, 100],
  tanqueMin: ['Alerta de depósito a partir de este mínimo', '%', 0, 100],
};

function validar(valores, campos) {
  for (const [clave, [nombre, unidad, min, max]] of Object.entries(campos)) {
    const valor = valores[clave];
    if (!Number.isFinite(valor) || valor < min || valor > max) {
      throw new RangeError(`${nombre}: introduce un valor entre ${min} y ${max} ${unidad}.`);
    }
  }
}

export function evaluarSimulacion(l, u, anterior = {}) {
  validar(l, camposLectura);
  validar(u, camposUmbral);
  if (typeof l.helada !== 'boolean') throw new RangeError('Indica si hay aviso de helada.');
  if (u.tempCierra >= u.tempAbre || u.aireCierra >= u.aireAbre || u.sueloSeco >= u.sueloHumedo) {
    throw new RangeError('El umbral inferior debe ser menor que el superior en cada par.');
  }

  let ventilacion = anterior.ventilacion === true;
  let motivoVentilacion = 'Dentro de la banda: se mantiene la posición anterior.';
  if (l.helada || l.tempExterior <= u.frio || l.viento >= u.vientoMax) {
    ventilacion = false;
    const bloqueos = [l.helada && 'aviso de helada', l.tempExterior <= u.frio && 'frío exterior',
      l.viento >= u.vientoMax && 'viento fuerte'].filter(Boolean);
    motivoVentilacion = `Cerrada por ${bloqueos.join(', ')}.`;
  } else if (l.tempInterior > u.tempAbre || l.humedadAire > u.aireAbre) {
    ventilacion = true;
    motivoVentilacion = l.tempInterior > u.tempAbre ? 'Temperatura interior alta.' : 'Humedad ambiental alta.';
  } else if (l.tempInterior <= u.tempCierra && l.humedadAire <= u.aireCierra) {
    ventilacion = false;
    motivoVentilacion = 'Temperatura y humedad por debajo de sus umbrales de cierre.';
  }

  const alertaDeposito = l.nivel <= u.tanqueMin;
  let riego = anterior.riego === true;
  let motivoRiego = 'Dentro de la banda: se mantiene el estado anterior.';
  if (alertaDeposito || l.helada) {
    riego = false;
    motivoRiego = alertaDeposito ? 'Bloqueado: nivel bajo en el depósito.' : 'Bloqueado: aviso de helada.';
  } else if (l.humedadSuelo < u.sueloSeco) {
    riego = true;
    motivoRiego = 'Suelo por debajo del umbral de humedad simulada.';
  } else if (l.humedadSuelo >= u.sueloHumedo) {
    riego = false;
    motivoRiego = 'El suelo ha alcanzado el umbral de parada.';
  }
  return { ventilacion, riego, alertaDeposito, motivoVentilacion, motivoRiego };
}

export const hitosFisicos = [
  'Estructura del invernadero', 'Prototipo del circuito', 'Sensores de campo',
  'Depósito y medición de nivel', 'Riego por goteo', 'Ventilación motorizada', 'Prueba integrada',
];

export function porcentajeAvance(hitos) {
  return Math.round(100 * hitos.filter(valor => valor === true).length / hitosFisicos.length);
}
