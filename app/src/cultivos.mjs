const clemson = 'https://hgic.clemson.edu/factsheet/';
const alabama = 'https://www.aces.edu/blog/topics/crop-production/greenhouse-tomato-production/';
const rango = (minimo, maximo, unidad, contexto, url, fuente = 'Clemson Extension') =>
  ({ minimo, maximo, unidad, contexto, url, fuente });

export const perfiles = {
  cebolla: {
    nombre: 'Cebolla',
    temperatura: rango(13, 24, '°C', 'Desarrollo de la planta en clima templado; no es el rango de semillero.',
      'https://plantvillage.psu.edu/topics/onion/infos', 'PlantVillage · Penn State'),
    humedadAire: null,
    ph: rango(6.2, 6.5, 'pH', 'Suelo de cultivo para cebolla de bulbo.', `${clemson}onion-leek-shallot-garlic/`),
    suelo: 'Durante el crecimiento, evita que se seque la zona superficial de las raíces; revisa el riego al comenzar la maduración.',
    sueloUrl: 'https://extension.usu.edu/yardandgarden/research/onions-in-the-garden',
  },
  tomate: {
    nombre: 'Tomate',
    temperatura: rango(21.1, 26.7, '°C', 'Temperatura diurna de crecimiento; no corresponde a la noche.', `${clemson}tomato/`),
    humedadAire: rango(60, 70, '% HR', 'Humedad al polinizar a mediodía en invernadero; no es una consigna para todo el día.', alabama, 'Alabama Extension'),
    ph: rango(6, 6.5, 'pH', 'Suelo de cultivo; no es el pH del agua de riego.', `${clemson}tomato/`),
    suelo: 'Evita alternar sequedad acusada y riegos abundantes; revisa la humedad con especial atención durante la fructificación.',
    sueloUrl: `${clemson}tomato/`,
  },
  pimiento: {
    nombre: 'Pimiento',
    temperatura: rango(21.1, 29.4, '°C', 'Temperatura diurna de crecimiento; no corresponde a la noche.', `${clemson}pepper/`),
    humedadAire: null,
    ph: rango(6, 6.5, 'pH', 'Suelo de cultivo para Capsicum annuum.', `${clemson}pepper/`),
    suelo: 'Mantén uniforme la humedad de la zona radicular, sobre todo al cuajar y crecer los frutos.',
    sueloUrl: `${clemson}pepper/`,
  },
};

export function evaluarRango(valor, referencia) {
  if (!referencia) return 'sin-referencia';
  if (valor < referencia.minimo) return 'bajo';
  if (valor > referencia.maximo) return 'alto';
  return 'en-rango';
}
