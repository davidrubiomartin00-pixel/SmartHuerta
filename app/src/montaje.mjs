// Montaje físico de la maqueta V1 sobre protoboards de 400 puntos.
//
// Protoboard de 400 puntos: 30 columnas (1 a 30, de izquierda a derecha) y filas a–e | f–j, con el
// canal central entre e y f. Cada columna une sus cinco agujeros de una misma mitad (a–e o f–j).
// Tiene dos rieles arriba (+ y −, junto a la fila a) y dos abajo (junto a la j), de 25 agujeros
// en grupos de 5. Solo se usan los rieles superiores.
//
// Notación de agujeros: 'A.a4' (placa A, fila a, columna 4), 'A.+1' y 'A.-1' (riel superior + o −
// de la placa A, agujero 1 empezando por la izquierda). Los pines de módulos: 'ESP32.D25', 'DHT.S',
// 'OLED.SDA'. Los nombres D25, D34… son los de la serigrafía del ESP32 DevKit V1 (GPIO25, GPIO34…).

export const PROTOBOARD = { columnas: 30, filas: 'abcdefghij', riel: 25 };

export const coloresCable = {
  rojo: '#ec5450', negro: '#192129', azul: '#4ea7f6', morado: '#bd8af0',
  naranja: '#f5ad48', amarillo: '#f6d85b', turquesa: '#4ad5bc',
};

// ESP32 DevKit V1 (DOIT, 30 pines) visto desde arriba con el USB a la izquierda: la fila superior
// corresponde al lado izquierdo de la serigrafía (VIN…EN) y la inferior al derecho (3V3…D23).
export const pinesEsp32 = {
  superior: ['VIN', 'GND', 'D13', 'D12', 'D14', 'D27', 'D26', 'D25', 'D33', 'D32', 'D35', 'D34', 'VN', 'VP', 'EN'],
  inferior: ['3V3', 'GND', 'D15', 'D2', 'D4', 'RX2', 'TX2', 'D5', 'D18', 'D19', 'D21', 'RX0', 'TX0', 'D22', 'D23'],
};

// Columna en la que queda el primer pin (VIN / 3V3) cuando el ESP32 va a caballo entre dos placas.
const COLUMNA_ESP = 4;

export const montajes = {
  una: {
    id: 'una',
    nombre: '1 protoboard',
    resumen: 'ESP32 fuera de la placa; 17 cables',
    placas: ['A'],
    esp: null,
    piezas: { resistencia: ['A.c4', 'A.c8'], led: ['A.d8', 'A.d9'], potenciometro: ['A.c12', 'A.c13', 'A.c14'] },
    cables: [
      ['rojo', 'ESP32.3V3', 'A.+1', 'Alimenta el riel + con 3,3 V. No uses VIN ni 5V.'],
      ['negro', 'ESP32.GND', 'A.-1', 'Conecta el riel − a masa.'],
      ['naranja', 'ESP32.D25', 'A.a4', 'Lleva la salida GPIO25 a R1.'],
      ['negro', 'A.a9', 'A.-2', 'Lleva el cátodo del LED a GND.'],
      ['rojo', 'A.a12', 'A.+2', 'Alimenta un extremo del potenciómetro.'],
      ['turquesa', 'ESP32.D34', 'A.a13', 'Conecta el cursor del potenciómetro a GPIO34.'],
      ['negro', 'A.a14', 'A.-3', 'Conecta el otro extremo del potenciómetro a GND.'],
      ['amarillo', 'ESP32.D27', 'A.a17', 'Lleva GPIO27 a la columna 17, la de datos del DHT11.'],
      ['amarillo', 'DHT.S', 'A.c17', 'Une la señal del DHT11 con GPIO27 por la columna 17.'],
      ['rojo', 'DHT.+', 'A.+3', 'Alimenta el DHT11 con 3,3 V.'],
      ['negro', 'DHT.-', 'A.-4', 'Conecta el DHT11 a GND.'],
      ['azul', 'ESP32.D21', 'A.a20', 'Lleva GPIO21 (SDA) a la columna 20.'],
      ['azul', 'OLED.SDA', 'A.c20', 'Une SDA de la pantalla con GPIO21.'],
      ['morado', 'ESP32.D22', 'A.a23', 'Lleva GPIO22 (SCL) a la columna 23.'],
      ['morado', 'OLED.SCL', 'A.c23', 'Une SCL de la pantalla con GPIO22.'],
      ['rojo', 'OLED.VCC', 'A.+4', 'Alimenta la pantalla con 3,3 V.'],
      ['negro', 'OLED.GND', 'A.-5', 'Conecta la pantalla a GND.'],
    ],
  },
  dos: {
    id: 'dos',
    nombre: '2 protoboards',
    resumen: 'ESP32 a caballo entre las dos; 13 cables',
    placas: ['A', 'B'],
    esp: { columna: COLUMNA_ESP },
    piezas: { resistencia: ['A.e11', 'A.f11'], led: ['A.c11', 'A.c12'], potenciometro: ['A.c14', 'A.c15', 'A.c16'] },
    cables: [
      ['rojo', 'B.e4', 'A.+1', 'Lleva 3V3 (columna 4 de B) al riel + de A. Pásalo por el lado del USB.'],
      ['negro', 'A.f5', 'A.-1', 'Lleva GND (columna 5 de A) al riel − de A.'],
      ['negro', 'A.a12', 'A.-2', 'Lleva el cátodo del LED a GND.'],
      ['rojo', 'A.a14', 'A.+2', 'Alimenta un extremo del potenciómetro.'],
      ['turquesa', 'A.e15', 'A.f15', 'Puente corto sobre el canal: une el cursor con D34 (GPIO34).'],
      ['negro', 'A.a16', 'A.-3', 'Conecta el otro extremo del potenciómetro a GND.'],
      ['amarillo', 'DHT.S', 'A.g9', 'Une la señal del DHT11 con D27 (GPIO27, columna 9 de A).'],
      ['rojo', 'DHT.+', 'A.+3', 'Alimenta el DHT11 con 3,3 V.'],
      ['negro', 'DHT.-', 'A.-4', 'Conecta el DHT11 a GND.'],
      ['azul', 'OLED.SDA', 'B.c14', 'Une SDA con D21 (GPIO21, columna 14 de B).'],
      ['morado', 'OLED.SCL', 'B.c17', 'Une SCL con D22 (GPIO22, columna 17 de B).'],
      ['rojo', 'OLED.VCC', 'B.c4', 'Alimenta la pantalla desde 3V3 (columna 4 de B).'],
      ['negro', 'OLED.GND', 'B.c5', 'Conecta la pantalla a GND (columna 5 de B).'],
    ],
  },
};

// Agujero de la placa en el que cae cada pin del ESP32 cuando va pinchado entre A y B.
export function pinesEnPlaca(montaje) {
  if (!montaje.esp) return {};
  const pines = {};
  pinesEsp32.superior.forEach((p, i) => { pines[`ESP32.${p}#s`] = `A.j${montaje.esp.columna + i}`; });
  pinesEsp32.inferior.forEach((p, i) => { pines[`ESP32.${p}#i`] = `B.a${montaje.esp.columna + i}`; });
  return pines;
}

// Analiza un agujero: { placa, fila, columna } o { placa, riel: '+'|'-', n }. Devuelve null si es un pin de módulo.
export function agujero(id) {
  const m = id.match(/^([AB])\.([a-j])(\d+)$/);
  if (m) return { placa: m[1], fila: m[2], columna: Number(m[3]) };
  const r = id.match(/^([AB])\.([+-])(\d+)$/);
  if (r) return { placa: r[1], riel: r[2], n: Number(r[3]) };
  return null;
}

// Agujeros eléctricamente unidos: la misma columna y mitad, o el mismo riel.
export function nodoDe(id) {
  const h = agujero(id);
  if (!h) return id;
  if (h.riel) return `${h.placa}.riel${h.riel}`;
  return `${h.placa}.${'abcde'.includes(h.fila) ? 'sup' : 'inf'}${h.columna}`;
}

export function nombreAgujero(id, montaje) {
  const h = agujero(id);
  const placa = montaje.placas.length > 1 && h ? ` de ${h.placa}` : '';
  if (!h) {
    const [modulo, pin] = id.split('.');
    return modulo === 'ESP32' ? `ESP32 ${pin}` : modulo === 'DHT' ? `DHT11 ${pin}` : `OLED ${pin}`;
  }
  if (h.riel) return `riel ${h.riel === '+' ? '+' : '−'}${placa} (agujero ${h.n})`;
  return `${h.fila}${h.columna}${placa}`;
}

const tipoCable = (desde, hasta) => (agujero(desde) && agujero(hasta) ? 'macho–macho' : 'hembra–macho (hembra al módulo)');

function preparacion(m) {
  const [r1, r2] = m.piezas.resistencia.map(p => nombreAgujero(p, m));
  const [anodo, catodo] = m.piezas.led.map(p => nombreAgujero(p, m));
  const pot = m.piezas.potenciometro.map(p => nombreAgujero(p, m));
  const r1Cruza = m.piezas.resistencia.map(p => agujero(p).fila).some(f => 'fghij'.includes(f));
  const pasos = [];
  if (m.esp) {
    pasos.push(
      { titulo: 'Prepara las dos protoboards', capa: null,
        instruccion: 'Desconecta el USB. Coloca las dos placas de 400 puntos con la columna 1 a la izquierda y las filas a–j de arriba abajo: la A arriba y la B justo debajo, unidas por el lado largo. Si el ESP32 no llega a pinchar en las dos, retira uno de los rieles intermedios (en estas placas se desliza). Solo usarás los rieles superiores de A.' },
      { titulo: 'Pincha el ESP32 a caballo', capa: 'pieza-esp',
        instruccion: `Con los componentes hacia arriba y el USB a la izquierda, mete la fila VIN…EN en la fila j de A (VIN en la columna ${m.esp.columna}) y la fila 3V3…D23 en la fila a de B (3V3 en la columna ${m.esp.columna}). Comprueba la serigrafía: D25 debe quedar en la columna ${m.esp.columna + 7} de A y D21 en la ${m.esp.columna + 10} de B. Si las patas caen en la fila i de A o en la b de B también vale: lo importante es que cada fila de pines quede en una placa y en la mitad indicada. Presiona por los bordes, sin doblar pines.` },
    );
  } else {
    pasos.push(
      { titulo: 'Prepara la protoboard', capa: null,
        instruccion: 'Desconecta el USB. Coloca la placa de 400 puntos con la columna 1 a la izquierda y las filas a–j de arriba abajo. Todo el montaje usa la mitad superior (a–e) y los rieles superiores: + (línea roja) y − (línea azul).' },
      { titulo: 'Coloca el ESP32 junto a la placa', capa: 'pieza-esp',
        instruccion: 'Déjalo a la izquierda de la protoboard, sin pincharlo. Conectarás sus pines con cables hembra–macho guiándote por la serigrafía: D25, D27, D34, D21 y D22 son GPIO25, 27, 34, 21 y 22. Usa 3V3 y GND, nunca VIN ni 5V.' },
    );
  }
  pasos.push(
    { titulo: 'Coloca R1, de 330 Ω', capa: 'pieza-r1',
      instruccion: `Inserta R1 entre ${r1} y ${r2}${r1Cruza ? ', cruzando el canal central' : ''}. No tiene polaridad. Bandas: naranja, naranja, marrón y dorado (4); o naranja, naranja, negro, negro y marrón (5).` },
    { titulo: 'Coloca el LED rojo', capa: 'pieza-led',
      instruccion: `Ánodo (+, pata larga) en ${anodo}; cátodo (−, pata corta y lado plano) en ${catodo}.` },
    { titulo: 'Coloca el potenciómetro de 10 kΩ', capa: 'pieza-pot',
      instruccion: `Pon sus tres patas en ${pot.join(', ')}. La pata central (cursor) va en ${pot[1]}. Si no encajan bien, no las fuerces: dobla ligeramente las patas.` },
    { titulo: 'Prepara el módulo DHT11', capa: 'pieza-dht',
      instruccion: 'Déjalo fuera de la placa. Localiza en su serigrafía la señal (S, DATA u OUT), + (VCC) y − (GND): el orden cambia según el fabricante.' },
    { titulo: 'Prepara la pantalla OLED I²C', capa: 'pieza-oled',
      instruccion: 'Déjala fuera de la placa. Localiza GND, VCC, SCL y SDA en su serigrafía: el orden físico varía entre modelos.' },
  );
  return pasos;
}

export function pasosDe(id) {
  const m = montajes[id];
  if (!m) throw new RangeError(`Montaje desconocido: ${id}`);
  return [
    ...preparacion(m),
    ...m.cables.map(([color, desde, hasta, funcion], i) => ({
      titulo: `Cable ${i + 1} de ${m.cables.length} · ${color}`,
      capa: `cable-${i + 1}`,
      instruccion: `Conecta ${nombreAgujero(desde, m)} → ${nombreAgujero(hasta, m)} con un jumper ${color} ${tipoCable(desde, hasta)}. ${funcion} El color es solo una referencia.`,
    })),
    { titulo: 'Revisa antes de enchufar', capa: null, revision: true,
      instruccion: `Repasa los ${m.cables.length} cables con el esquema completo. Comprueba que nada une el riel + con el riel −, que el LED tiene la pata larga hacia R1 y que los módulos usan 3V3, no 5V ni VIN. El LED solo simula el riego: no conectes nunca una bomba a un GPIO.` },
    { titulo: 'Conecta el USB y flashea', capa: null, flasheo: true,
      instruccion: 'Conecta el ESP32 al ordenador con un cable USB de datos. Pulsa «Flashear ESP32» y elige el puerto CP210x (Chrome o Edge de escritorio). Si se queda en «Conectando…», mantén pulsado el botón BOOT de la placa hasta que empiece a escribir. Al terminar, la placa se reinicia sola y la OLED muestra SMARTHUERTA V1.' },
    { titulo: 'Prueba en banco', capa: null, prueba: true,
      instruccion: 'Gira el potenciómetro hacia el lado de GND: por debajo del 35 % el LED se enciende y la OLED indica RIEGO SOLICITADO. Gíralo hacia 3V3: se apaga al llegar al 45 %. Calienta el DHT11 con la mano y verás cambiar la temperatura. Pulsa «Ver datos en el gemelo» para que el modelo 3D use las lecturas reales.' },
  ];
}

export function capasVisibles(id, indice) {
  const pasos = pasosDe(id);
  const actual = pasos[indice];
  if (!actual) throw new RangeError('Paso de montaje fuera de rango.');
  return {
    visibles: pasos.slice(0, indice + 1).map(paso => paso.capa).filter(Boolean),
    activa: actual.capa,
  };
}

// Compatibilidad: el esquema por defecto es el de una protoboard.
export const cablesMontaje = montajes.una.cables;
export const pasosMontaje = pasosDe('una');
