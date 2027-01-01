#pragma once

// Lógica de decisión de la maqueta V1. No depende de Arduino para poder
// reutilizarla cuando haya una sonda de suelo y una bomba reales.
namespace riego {

// Humedad del suelo (%) por debajo de la cual se pide riego y por encima de
// la cual se deja de pedir. La diferencia (histéresis) evita parpadeos.
constexpr int SUELO_SECO_PCT = 35;
constexpr int SUELO_HUMEDO_PCT = 45;

// Con calor o aire seco el suelo se seca antes: se adelanta el riego.
constexpr float TEMP_CALOR_C = 30.0f;
constexpr float HUM_AIRE_SECA_PCT = 40.0f;
constexpr int AJUSTE_CLIMA_PCT = 10;

// Con el aire a esta temperatura o menos no se riega (riesgo de helada).
constexpr float TEMP_FRIO_C = 5.0f;

enum class Estado { FalloDHT, BloqueoFrio, Solicitado, Reposo };

struct Lectura {
  bool dhtOk;
  float tempC;
  float humAire;
  int sueloPct;
};

struct Resultado {
  Estado estado;
  bool led;
  int umbralSeco;
  int umbralHumedo;
};

constexpr int sueloPctDesdeAdc(int raw) {
  return raw <= 0 ? 0 : raw >= 4095 ? 100 : (raw * 100 + 2047) / 4095;
}

constexpr bool lecturaDhtValida(bool ok, float tempC, float humAire) {
  // x == x es falso solo para NaN (lo que devuelve la librería DHT al fallar).
  return ok && tempC == tempC && humAire == humAire && humAire >= 0.0f &&
         humAire <= 100.0f && tempC > -40.0f && tempC < 80.0f;
}

constexpr Resultado evaluar(Lectura l, bool pidiendoAntes) {
  if (!lecturaDhtValida(l.dhtOk, l.tempC, l.humAire)) {
    return {Estado::FalloDHT, false, SUELO_SECO_PCT, SUELO_HUMEDO_PCT};
  }

  const int ajuste =
      (l.tempC >= TEMP_CALOR_C || l.humAire <= HUM_AIRE_SECA_PCT) ? AJUSTE_CLIMA_PCT : 0;
  const int seco = SUELO_SECO_PCT + ajuste;
  const int humedo = SUELO_HUMEDO_PCT + ajuste;

  if (l.tempC <= TEMP_FRIO_C) {
    return {Estado::BloqueoFrio, false, seco, humedo};
  }

  const bool pedir = pidiendoAntes ? (l.sueloPct < humedo) : (l.sueloPct < seco);
  return {pedir ? Estado::Solicitado : Estado::Reposo, pedir, seco, humedo};
}

}  // namespace riego
