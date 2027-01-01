import { test } from 'node:test';
import assert from 'node:assert/strict';
import { montajes, pasosDe, capasVisibles, pinesEnPlaca, nodoDe, agujero, PROTOBOARD } from '../src/montaje.mjs';
import { esquemaMontaje } from '../src/montaje-svg.mjs';

// Une los nodos eléctricos (columna de media placa, riel o pin de módulo) que conecta cada cable.
function redes(m) {
  const padre = new Map();
  const raiz = n => { while (padre.has(n) && padre.get(n) !== n) n = padre.get(n); return n; };
  const unir = (a, b) => { const ra = raiz(a), rb = raiz(b); if (ra !== rb) padre.set(ra, rb); };
  for (const [pin, hueco] of Object.entries(pinesEnPlaca(m))) unir(pin.split('#')[0], nodoDe(hueco));
  for (const [, desde, hasta] of m.cables) unir(nodoDe(desde), nodoDe(hasta));
  return n => raiz(nodoDe(n));
}

for (const [id, m] of Object.entries(montajes)) {
  test(`${m.nombre}: el circuito conserva las conexiones del firmware`, () => {
    const red = redes(m), [r1a, r1b] = m.piezas.resistencia, [anodo, catodo] = m.piezas.led;
    const [pot1, cursor, pot3] = m.piezas.potenciometro;
    const v33 = red('ESP32.3V3'), gnd = red('ESP32.GND');
    assert.notEqual(v33, gnd);
    assert.deepEqual([red(r1a), red(r1b)].sort(), [red('ESP32.D25'), red(anodo)].sort());
    assert.notEqual(red(r1a), red(r1b));
    assert.equal(red(catodo), gnd);
    assert.deepEqual([red(pot1), red(pot3)].sort(), [v33, gnd].sort());
    assert.equal(red(cursor), red('ESP32.D34'));
    assert.equal(red('DHT.S'), red('ESP32.D27'));
    assert.equal(red('OLED.SDA'), red('ESP32.D21'));
    assert.equal(red('OLED.SCL'), red('ESP32.D22'));
    for (const n of ['DHT.+', 'OLED.VCC']) assert.equal(red(n), v33, n);
    for (const n of ['DHT.-', 'OLED.GND']) assert.equal(red(n), gnd, n);
    // Las señales no se cruzan entre sí ni con la alimentación.
    const senales = ['ESP32.D25', 'ESP32.D34', 'ESP32.D27', 'ESP32.D21', 'ESP32.D22', anodo].map(red);
    assert.equal(new Set([...senales, v33, gnd]).size, senales.length + 2);
    // Ningún pin del ESP32 pinchado comparte columna con otro.
    const huecos = Object.values(pinesEnPlaca(m)).map(nodoDe);
    assert.equal(new Set(huecos).size, huecos.length);
  });

  test(`${m.nombre}: todos los agujeros existen y ninguno se usa dos veces`, () => {
    const usados = [...Object.values(m.piezas).flat(), ...m.cables.flatMap(([, a, b]) => [a, b]),
      ...Object.values(pinesEnPlaca(m))].filter(agujero);
    for (const h of usados.map(agujero)) {
      assert.ok(m.placas.includes(h.placa));
      if (h.riel) assert.ok(h.n >= 1 && h.n <= PROTOBOARD.riel);
      else assert.ok(h.columna >= 1 && h.columna <= PROTOBOARD.columnas);
    }
    assert.equal(new Set(usados).size, usados.length);
  });

  test(`${m.nombre}: la guía añade una pieza por paso y termina con el flasheo y la prueba`, () => {
    const pasos = pasosDe(id);
    assert.deepEqual(capasVisibles(id, 0), { visibles: [], activa: null });
    pasos.forEach((p, i) => {
      if (!p.capa || i === 0) return;
      const { visibles, activa } = capasVisibles(id, i);
      assert.equal(activa, p.capa);
      assert.deepEqual(capasVisibles(id, i - 1).visibles, visibles.slice(0, -1));
    });
    const cables = pasos.filter(p => p.capa?.startsWith('cable-'));
    assert.equal(cables.length, m.cables.length);
    cables.forEach((p, i) => assert.match(p.instruccion, m.cables[i][1].includes('ESP32') || m.cables[i][1].includes('DHT')
      || m.cables[i][1].includes('OLED') ? /hembra–macho/ : /macho–macho/));
    assert.ok(pasos.at(-2).flasheo);
    assert.ok(pasos.at(-1).prueba);
    assert.throws(() => capasVisibles(id, pasos.length), RangeError);
  });

  test(`${m.nombre}: el esquema guiado y el completo dibujan cada capa una vez`, () => {
    const guiado = esquemaMontaje({ montaje: id, guiado: true });
    const completo = esquemaMontaje({ montaje: id });
    for (const { capa } of pasosDe(id).filter(p => p.capa)) {
      for (const svg of [guiado, completo]) assert.equal(svg.split(`id="${capa}"`).length - 1, 1, capa);
    }
    m.cables.forEach((_, i) => assert.ok(guiado.includes(`data-extremos="cable-${i + 1}"`)));
    assert.doesNotMatch(completo, /data-extremos/);
    assert.match(completo, new RegExp(`Cables \\(${m.cables.length}\\)`));
  });
}

test('con una placa los agujeros se nombran sin prefijo y con dos se indica la placa', () => {
  assert.match(pasosDe('una').find(p => p.capa === 'pieza-r1').instruccion, /entre c4 y c8/);
  assert.match(pasosDe('dos').find(p => p.capa === 'pieza-r1').instruccion, /entre e11 de A y f11 de A, cruzando el canal/);
  assert.match(pasosDe('dos').find(p => p.capa === 'pieza-esp').instruccion, /D25 debe quedar en la columna 11 de A/);
});
