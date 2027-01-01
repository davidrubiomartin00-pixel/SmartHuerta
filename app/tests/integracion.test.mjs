import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { test } from 'node:test';

test('una sola app a pantalla completa con simulación por horas y circuito sobre el render', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /<main class="visor" id="visor"/);
  assert.doesNotMatch(html, /<h1|class="marco"|<header|<footer/);
  assert.match(html, /<input type="range" id="hora"/);
  assert.match(html, /id="ver-circuito"/);
  assert.match(html, /id="sim-form"/);
  for (const escenario of ['tiempo', 'calor', 'viento', 'helada', 'seco', 'tanque']) {
    assert.ok(html.includes(`data-escenario="${escenario}"`), `Falta el escenario ${escenario}`);
  }
  assert.doesNotMatch(html, /gemelo\.html|ui\.mjs|styles\.css/);
});

test('el gemelo conserva la orientación de la parcela', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const datos = html.match(/<script type="module" id="planta">([\s\S]*?)<\/script>/);
  assert.ok(datos, 'Falta el registro métrico');
  const { aMundo, detalleAGeneral } = await import(`data:text/javascript,${encodeURIComponent(datos[1])}`);
  assert.deepEqual(aMundo(1048, 567), [0, 0]);
  assert.ok(aMundo(1048, 530)[1] < 0);
  assert.ok(aMundo(1086, 567)[0] > 0);
  const [x, y] = detalleAGeneral(820.5, 384);
  assert.equal(x, 1068);
  assert.equal(y, 558);
  assert.ok(Math.abs(aMundo(1058, 567)[0] - 5.5) < 0.01);
});

test('la posición del sol y la hora local guían la línea de tiempo', async () => {
  const { posicionSolar, fechaDeHoraLocal, horaLocal } = await import('../src/tiempo.mjs');
  const verano = fechaDeHoraLocal('2026-06-21T14:00');
  assert.equal(horaLocal(verano), '2026-06-21T14');
  assert.equal(verano.toISOString(), '2026-06-21T12:00:00.000Z');
  assert.equal(fechaDeHoraLocal('2026-12-21T14:00').toISOString(), '2026-12-21T13:00:00.000Z');
  const mediodia = posicionSolar(verano);
  // Mediodía solar en Ituero (4,38° O) ≈ 14:20 CEST: a las 14:00 el sol aún está al SSE.
  assert.ok(mediodia.azimut > 150 && mediodia.azimut < 180, `azimut ${mediodia.azimut}`);
  assert.ok(posicionSolar(fechaDeHoraLocal('2026-06-21T15:00')).azimut > 180);
  assert.ok(mediodia.altura > 70);
  assert.ok(posicionSolar(fechaDeHoraLocal('2026-06-21T09:00')).azimut < 120);
  assert.ok(posicionSolar(fechaDeHoraLocal('2026-06-21T02:00')).altura < 0);
});

test('el ambiente automático sigue la hora y el cielo local sin mezclar escenarios manuales', async () => {
  const { ambienteLocal, tramoActual } = await import('../src/tiempo.mjs');
  const noche = new Date('2026-12-31T02:25:00Z');
  const dia = new Date('2026-12-31T12:25:00Z');
  const lluvia = { fechaHora: '2026-12-31T13:00', cielo: '23' };
  assert.equal(ambienteLocal('auto', noche, null).noche, true);
  assert.equal(ambienteLocal('dia', noche, null).noche, false);
  assert.equal(ambienteLocal('noche', dia, lluvia).noche, true);
  assert.equal(ambienteLocal('auto', dia, lluvia).cielo, 'lluvia');
  assert.equal(tramoActual([lluvia], noche), null);
  assert.equal(tramoActual([lluvia], dia), lluvia);
});

test('dos cultivos reciben recomendaciones propias; el potenciómetro no recomienda regar en seguimiento', async () => {
  const { recomendar } = await import('../src/recomendaciones.mjs');
  const base = { cultivos: [{ id: 'tomate', etapa: 'crecimiento' }, { id: 'cebolla', etapa: 'crecimiento' }],
    lecturas: { tempInterior: 26, humedadAire: 65, humedadSuelo: 20, sueloSimulado: 20 }, estado: { riego: true } };
  const sim = recomendar({ ...base, modo: 'simulacion' });
  assert.ok(sim.some(r => r.tipo === 'poda' && r.cultivo === 'tomate'));
  assert.ok(!sim.some(r => r.tipo === 'poda' && r.cultivo === 'cebolla'));
  assert.equal(sim.filter(r => r.tipo === 'riego').length, 2);
  assert.ok(!recomendar({ ...base, modo: 'seguimiento' }).some(r => r.tipo === 'riego'));
});

test('la previsión conserva tramos completos y aplica solo variables exteriores', async () => {
  const { normalizarPrevision, obtenerPrevision } = await import('../aemet.mjs');
  const { aplicarTiempo } = await import('../src/tiempo.mjs');
  await assert.rejects(obtenerPrevision(''), /AEMET_API_KEY/);
  const p = normalizarPrevision([{ id: '40104', elaborado: '2026-12-31T08:00:00',
    prediccion: { dia: [{ fecha: '2026-12-31T00:00:00', temperatura: [{ periodo: '12', value: '-1' }, { periodo: '13', value: '2' }],
      estadoCielo: [{ periodo: '12', value: '23' }],
      vientoAndRachaMax: [{ periodo: '12', velocidad: ['18'] }, { periodo: '12', value: '41' }] }] } }], '2026-12-31T12');
  assert.equal(p.tramos.length, 1);
  assert.equal(p.tramos[0].cielo, '23');
  assert.deepEqual(aplicarTiempo(p.tramos[0]), { tempExterior: -1, viento: 41, helada: true });
});

test('el lector serie ignora logs y versiones ajenas, acepta tramas partidas y caduca muestras', async () => {
  const { crearDecodificadorSerie, muestraVigente } = await import('../src/serie.mjs');
  const recibidas = [];
  const d = crearDecodificadorSerie(m => recibidas.push(m));
  const trama = { protocolo: 'smarthuerta', version: 1, tempInterior: null, humedadAire: null, sueloSimulado: 15, solicitudRiego: false };
  const linea = JSON.stringify(trama);
  d.agregar(`BOOT\n${'x'.repeat(5000)}`);
  d.agregar(`\n${JSON.stringify({ ...trama, version: 2 })}\n${linea.slice(0, 20)}`);
  d.agregar(`${linea.slice(20)}\r\n`);
  assert.deepEqual(recibidas, [trama]);
  assert.equal(muestraVigente(trama, 1000, 8999), trama);
  assert.equal(muestraVigente(trama, 1000, 9000), null);
});
