import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluarSimulacion, porcentajeAvance, umbralesIniciales as u } from '../src/simulador.mjs';

const lecturas = { tempInterior: 31, tempExterior: 18, humedadAire: 65, viento: 10,
  helada: false, ph: 6.5, humedadSuelo: 30, nivel: 80 };
const abierto = { ventilacion: true, riego: true };

test('el viento en el límite vence al calor y la ventilación vuelve a abrir al amainar', () => {
  const bloqueado = evaluarSimulacion({ ...lecturas, viento: 35 }, u, abierto);
  assert.equal(bloqueado.ventilacion, false);
  assert.match(bloqueado.motivoVentilacion, /viento/i);
  assert.equal(evaluarSimulacion(lecturas, u, bloqueado).ventilacion, true);
});

test('la helada impide abrir y regar aunque haga calor dentro y el suelo esté seco', () => {
  const estado = evaluarSimulacion({ ...lecturas, helada: true }, u, abierto);
  assert.equal(estado.ventilacion, false);
  assert.equal(estado.riego, false);
});

test('la humedad abre sin calor y la ventilación no se cierra dentro de la banda', () => {
  const estado = evaluarSimulacion({ ...lecturas, tempInterior: 24, humedadAire: 90 }, u, {});
  assert.equal(estado.ventilacion, true);
  assert.equal(evaluarSimulacion({ ...lecturas, tempInterior: 24, humedadAire: 80 }, u, estado).ventilacion, true);
  assert.equal(evaluarSimulacion({ ...lecturas, tempInterior: 24, humedadAire: 75 }, u, estado).ventilacion, false);
});

test('el depósito en el límite detiene el goteo y permite recuperarlo tras recargar', () => {
  const bajo = evaluarSimulacion({ ...lecturas, nivel: 20 }, u, abierto);
  assert.equal(bajo.alertaDeposito, true);
  assert.equal(bajo.riego, false);
  assert.equal(evaluarSimulacion(lecturas, u, bajo).riego, true);
});

test('las lecturas vacías y los rangos invertidos no generan decisiones', () => {
  assert.throws(() => evaluarSimulacion({ ...lecturas, ph: '' }, u, abierto), RangeError);
  assert.throws(() => evaluarSimulacion(lecturas, { ...u, sueloSeco: 50 }, abierto), RangeError);
});

test('el avance se calcula exclusivamente con los siete hitos físicos', () => {
  assert.equal(porcentajeAvance([true, false, false, false, false, false, false]), 14);
  assert.equal(porcentajeAvance(Array(7).fill(true)), 100);
});
