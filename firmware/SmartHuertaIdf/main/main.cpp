#include <cstdio>

#include "driver/gpio.h"
#include "esp_adc/adc_oneshot.h"
#include "esp_log.h"
#include "esp_timer.h"
#include "freertos/FreeRTOS.h"
#include "freertos/task.h"

#include "lecturas.h"
#include "logica_riego.h"
#include "oled.h"

namespace {

constexpr char TAG[] = "SmartHuerta";
constexpr auto PIN_DHT = GPIO_NUM_27;
constexpr auto PIN_POT = GPIO_NUM_34;
constexpr auto PIN_LED = GPIO_NUM_25;
constexpr auto PIN_SDA = GPIO_NUM_21;
constexpr auto PIN_SCL = GPIO_NUM_22;
constexpr int64_t INTERVALO_DHT_US = 2500000;
portMUX_TYPE pulsoDht = portMUX_INITIALIZER_UNLOCKED;

bool esperarNivel(int nivel, int limiteUs) {
  const int64_t inicio = esp_timer_get_time();
  while (gpio_get_level(PIN_DHT) != nivel) {
    if (esp_timer_get_time() - inicio >= limiteUs) return false;
  }
  return true;
}

bool capturarDht(unsigned char (&bytes)[5]) {
  if (gpio_set_level(PIN_DHT, 1) != ESP_OK ||
      !esperarNivel(1, 25) || !esperarNivel(0, 110) ||
      !esperarNivel(1, 110) || !esperarNivel(0, 110)) return false;

  for (auto& byte : bytes) {
    for (int bit = 0; bit < 8; ++bit) {
      if (!esperarNivel(1, 85)) return false;
      const auto inicio = esp_timer_get_time();
      if (!esperarNivel(0, 100)) return false;
      byte = (byte << 1) | (esp_timer_get_time() - inicio >= 48);
    }
  }
  return true;
}

maqueta::DhtLectura leerDht() {
  if (gpio_set_level(PIN_DHT, 0) != ESP_OK) return {false, 0, 0};
  vTaskDelay(pdMS_TO_TICKS(20) + 1);
  unsigned char bytes[5]{};
  // Solo se protege la captura de pulsos; la espera de arranque cede la CPU.
  portENTER_CRITICAL(&pulsoDht);
  const bool ok = capturarDht(bytes);
  portEXIT_CRITICAL(&pulsoDht);
  if (!ok) return {false, 0, 0};
  return maqueta::decodificarDht11({bytes[0], bytes[1], bytes[2], bytes[3], bytes[4]});
}

esp_err_t leerSuelo(adc_oneshot_unit_handle_t adc, adc_channel_t canal, int& suelo) {
  int suma = 0;
  for (int i = 0; i < 16; ++i) {
    int valor;
    const auto err = adc_oneshot_read(adc, canal, &valor);
    if (err != ESP_OK) return err;
    suma += valor;
  }
  suelo = riego::sueloPctDesdeAdc(suma / 16);
  return ESP_OK;
}

const char* textoEstado(riego::Estado estado) {
  switch (estado) {
    case riego::Estado::FalloDHT: return "FALLO DHT11";
    case riego::Estado::BloqueoFrio: return "NO REGAR: FRIO";
    case riego::Estado::Solicitado: return "RIEGO SOLICITADO";
    case riego::Estado::Reposo: return "SUELO OK";
  }
  return "ESTADO DESCONOCIDO";
}

void publicarMuestra(const riego::Lectura& lectura, bool sueloOk, bool avisoRiego) {
  char temp[16] = "null", humedad[16] = "null", suelo[16] = "null";
  if (lectura.dhtOk) {
    std::snprintf(temp, sizeof(temp), "%.1f", lectura.tempC);
    std::snprintf(humedad, sizeof(humedad), "%.1f", lectura.humAire);
  }
  if (sueloOk) std::snprintf(suelo, sizeof(suelo), "%d", lectura.sueloPct);
  std::printf("{\"protocolo\":\"smarthuerta\",\"version\":1,\"tempInterior\":%s,"
              "\"humedadAire\":%s,\"sueloSimulado\":%s,\"solicitudRiego\":%s}\n",
              temp, humedad, suelo, avisoRiego ? "true" : "false");
}

esp_err_t mostrar(const Pantalla& pantalla, const riego::Lectura& l,
                  const riego::Resultado& r, bool sueloOk) {
  char aire[32] = "AIRE: SIN LECTURA";
  char suelo[24] = "SUELO: SIN LECTURA";
  char umbrales[24];
  if (l.dhtOk) std::snprintf(aire, sizeof(aire), "AIRE: %.1fC %.0f%%", l.tempC, l.humAire);
  if (sueloOk) std::snprintf(suelo, sizeof(suelo), "SUELO SIM: %d%%", l.sueloPct);
  std::snprintf(umbrales, sizeof(umbrales), "RIEGA<%d%% PARA>=%d%%", r.umbralSeco, r.umbralHumedo);
  return pantalla.mostrar({"SMARTHUERTA V1", aire, suelo, umbrales, "",
                           sueloOk ? textoEstado(r.estado) : "FALLO ADC",
                           l.dhtOk ? "" : "DATA: GPIO27?", "SIN BOMBA: LED=AVISO"});
}

}  // namespace

extern "C" void app_main() {
  ESP_ERROR_CHECK(gpio_set_direction(PIN_LED, GPIO_MODE_OUTPUT));
  ESP_ERROR_CHECK(gpio_set_level(PIN_LED, 0));
  gpio_config_t dht{};
  dht.pin_bit_mask = 1ULL << PIN_DHT;
  dht.mode = GPIO_MODE_INPUT_OUTPUT_OD;
  dht.pull_up_en = GPIO_PULLUP_ENABLE;
  ESP_ERROR_CHECK(gpio_set_level(PIN_DHT, 1));
  ESP_ERROR_CHECK(gpio_config(&dht));

  adc_unit_t unidad;
  adc_channel_t canal;
  ESP_ERROR_CHECK(adc_oneshot_io_to_channel(PIN_POT, &unidad, &canal));
  adc_oneshot_unit_init_cfg_t configAdc{};
  configAdc.unit_id = unidad;
  adc_oneshot_unit_handle_t adc;
  ESP_ERROR_CHECK(adc_oneshot_new_unit(&configAdc, &adc));
  const adc_oneshot_chan_cfg_t configCanal{ADC_ATTEN_DB_12, ADC_BITWIDTH_12};
  ESP_ERROR_CHECK(adc_oneshot_config_channel(adc, canal, &configCanal));

  Pantalla pantalla;
  auto errOled = pantalla.iniciar(PIN_SDA, PIN_SCL);
  if (errOled == ESP_OK) {
    errOled = pantalla.mostrar({"SMARTHUERTA V1", "INICIANDO DHT11...", "", "", "", "", "", ""});
  }
  if (errOled != ESP_OK) {
    ESP_LOGW(TAG, "OLED no disponible (%s). Revisa SDA=21, SCL=22, 3V3 y GND.", esp_err_to_name(errOled));
  }

  vTaskDelay(pdMS_TO_TICKS(2000));
  int64_t proximaLectura = 0;
  int64_t proximoLog = 0;
  bool oledFallando = false;
  bool pidiendo = false;
  riego::Lectura lect{};
  for (;;) {
    const auto ahora = esp_timer_get_time();
    if (ahora >= proximaLectura) {
      proximaLectura = ahora + INTERVALO_DHT_US;
      const auto muestra = leerDht();
      lect.dhtOk = muestra.ok;
      lect.tempC = muestra.temperatura;
      lect.humAire = muestra.humedad;
    }
    const auto errSuelo = leerSuelo(adc, canal, lect.sueloPct);
    const bool sueloOk = errSuelo == ESP_OK;
    const auto resultado = riego::evaluar(lect, pidiendo);
    const bool nuevo = sueloOk && resultado.led;
    ESP_ERROR_CHECK(gpio_set_level(PIN_LED, nuevo));
    if (nuevo != pidiendo || ahora >= proximoLog) {
      if (!sueloOk) {
        ESP_LOGW(TAG, "FALLO ADC (%s) | LED OFF", esp_err_to_name(errSuelo));
      } else if (!lect.dhtOk) {
        ESP_LOGW(TAG, "FALLO DHT11 | Suelo(sim) %d%% | LED OFF", lect.sueloPct);
      } else {
        ESP_LOGI(TAG, "Aire %.1fC %.0f%% | Suelo(sim) %d%% | %s | LED %s",
                 lect.tempC, lect.humAire, lect.sueloPct, textoEstado(resultado.estado),
                 nuevo ? "ON" : "OFF");
      }
      publicarMuestra(lect, sueloOk, nuevo);
      proximoLog = ahora + 2000000;
    }
    pidiendo = nuevo;
    if (errOled == ESP_OK) {
      const auto err = mostrar(pantalla, lect, resultado, sueloOk);
      if (err != ESP_OK && !oledFallando) {
        ESP_LOGW(TAG, "No se pudo actualizar la OLED (%s).", esp_err_to_name(err));
      }
      oledFallando = err != ESP_OK;
    }
    vTaskDelay(pdMS_TO_TICKS(250));
  }
}
