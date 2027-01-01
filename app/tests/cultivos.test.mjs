import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluarRango, perfiles } from '../src/cultivos.mjs';

test('un perfil evalúa los límites inclusivos sin inventar objetivos ausentes', () => {
  const rango = { minimo: 6, maximo: 7 };
  assert.equal(evaluarRango(5.9, rango), 'bajo');
  assert.equal(evaluarRango(6, rango), 'en-rango');
  assert.equal(evaluarRango(7, rango), 'en-rango');
  assert.equal(evaluarRango(7.1, rango), 'alto');
  assert.equal(evaluarRango(60, null), 'sin-referencia');
});

test('las fichas atribuyen cada rango a una fuente y un contexto', () => {
  for (const id of ['cebolla', 'tomate', 'pimiento']) {
    const perfil = perfiles[id];
    assert.ok(perfil.ph);
    assert.ok(perfil.temperatura);
    for (const variable of ['temperatura', 'humedadAire', 'ph']) {
      const rango = perfil[variable];
      if (rango === null) continue;
      assert.ok(rango.minimo <= rango.maximo);
      assert.ok(rango.contexto && rango.fuente);
      assert.equal(new URL(rango.url).protocol, 'https:');
    }
  }
});
