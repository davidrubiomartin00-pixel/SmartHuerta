#pragma once

namespace maqueta {

struct DhtDatos {
  unsigned char humedadEntera, humedadDecimal, tempEntera, tempDecimal, checksum;
};

struct DhtLectura {
  bool ok;
  float temperatura;
  float humedad;
};

constexpr DhtLectura decodificarDht11(DhtDatos d) {
  const auto suma = static_cast<unsigned char>(
      d.humedadEntera + d.humedadDecimal + d.tempEntera + d.tempDecimal);
  const int decimalTemp = d.tempDecimal & 0x7f;
  if (suma != d.checksum || d.humedadDecimal > 9 || decimalTemp > 9 ||
      (d.humedadEntera == 0 && d.humedadDecimal == 0 && d.tempEntera == 0 && d.tempDecimal == 0)) {
    return {false, 0, 0};
  }
  const float humedad = d.humedadEntera + d.humedadDecimal * 0.1f;
  const float magnitud = d.tempEntera + decimalTemp * 0.1f;
  const float temperatura = (d.tempDecimal & 0x80) ? -magnitud : magnitud;
  return {humedad <= 100 && temperatura > -40 && temperatura < 80, temperatura, humedad};
}

}  // namespace maqueta
