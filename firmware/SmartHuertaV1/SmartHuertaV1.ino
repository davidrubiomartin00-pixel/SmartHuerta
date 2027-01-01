// SmartHuerta · Maqueta V1 (solo material del kit LAFVIN ESP32)
//
// DHT11 (GPIO 27)          -> temperatura y humedad del aire
// Potenciómetro (GPIO 34)  -> humedad del suelo SIMULADA (0-100 %)
// LED rojo + 330 Ω (GPIO 25) -> "se pediría riego" (NO hay bomba)
// OLED SSD1306 I2C (SDA 21, SCL 22) -> estado
//
// Librerías (Gestor de librerías del IDE de Arduino):
//   Adafruit SSD1306, Adafruit GFX Library, DHT sensor library, Adafruit Unified Sensor
// Placa: "ESP32 Dev Module" (paquete esp32 de Espressif).

#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <DHT.h>

#include "logica_riego.h"

constexpr uint8_t PIN_DHT = 27;
constexpr uint8_t PIN_POT = 34;
constexpr uint8_t PIN_LED = 25;
constexpr uint8_t PIN_SDA = 21;
constexpr uint8_t PIN_SCL = 22;

constexpr uint8_t OLED_ANCHO = 128;
constexpr uint8_t OLED_ALTO = 64;

// El DHT11 no admite más de una lectura por segundo.
constexpr unsigned long INTERVALO_DHT_MS = 2500;
constexpr unsigned long INTERVALO_CICLO_MS = 250;

DHT dht(PIN_DHT, DHT11);
Adafruit_SSD1306 pantalla(OLED_ANCHO, OLED_ALTO, &Wire, -1);

bool hayPantalla = false;
riego::Lectura lectura{false, 0.0f, 0.0f, 0};
bool pidiendoRiego = false;
unsigned long ultimoDht = 0;

bool hayDispositivoI2C(uint8_t direccion) {
  Wire.beginTransmission(direccion);
  return Wire.endTransmission() == 0;
}

void iniciarPantalla() {
  const uint8_t direcciones[] = {0x3C, 0x3D};
  for (uint8_t dir : direcciones) {
    if (hayDispositivoI2C(dir) && pantalla.begin(SSD1306_SWITCHCAPVCC, dir)) {
      hayPantalla = true;
      Serial.printf("OLED encontrada en 0x%02X\n", dir);
      return;
    }
  }
  Serial.println("OLED no encontrada: revisa SDA->GPIO21, SCL->GPIO22, VCC y GND.");
}

int leerSueloSimulado() {
  long suma = 0;
  for (int i = 0; i < 16; i++) {
    suma += analogRead(PIN_POT);
  }
  return riego::sueloPctDesdeAdc(static_cast<int>(suma / 16));
}

void leerDht() {
  const float h = dht.readHumidity();
  const float t = dht.readTemperature();
  lectura.dhtOk = riego::lecturaDhtValida(true, t, h);
  if (lectura.dhtOk) {
    lectura.tempC = t;
    lectura.humAire = h;
  }
}

const char* textoEstado(riego::Estado e) {
  switch (e) {
    case riego::Estado::FalloDHT:    return "FALLO DHT11";
    case riego::Estado::BloqueoFrio: return "NO REGAR: FRIO";
    case riego::Estado::Solicitado:  return "RIEGO SOLICITADO";
    default:                         return "Suelo OK";
  }
}

void mostrar(const riego::Resultado& r) {
  if (!hayPantalla) return;
  pantalla.clearDisplay();
  pantalla.setTextSize(1);
  pantalla.setTextColor(SSD1306_WHITE);
  pantalla.setCursor(0, 0);
  pantalla.println("SmartHuerta V1");

  if (r.estado == riego::Estado::FalloDHT) {
    pantalla.println("Aire: sin lectura");
  } else {
    pantalla.printf("Aire: %.1fC  %.0f%%\n", lectura.tempC, lectura.humAire);
  }
  pantalla.printf("Suelo (sim): %d%%\n", lectura.sueloPct);
  pantalla.printf("Riega<%d%% Para>=%d%%\n", r.umbralSeco, r.umbralHumedo);
  pantalla.println();
  pantalla.println(textoEstado(r.estado));
  if (r.estado == riego::Estado::FalloDHT) {
    pantalla.println("DATA->GPIO27? LED off");
  }
  pantalla.setCursor(0, 56);
  pantalla.print("SIN BOMBA: LED=aviso");
  pantalla.display();
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_LED, OUTPUT);
  digitalWrite(PIN_LED, LOW);
  analogReadResolution(12);

  Wire.begin(PIN_SDA, PIN_SCL);
  iniciarPantalla();
  if (hayPantalla) {
    pantalla.clearDisplay();
    pantalla.setTextSize(1);
    pantalla.setTextColor(SSD1306_WHITE);
    pantalla.setCursor(0, 0);
    pantalla.println("SmartHuerta V1");
    pantalla.println("Iniciando DHT11...");
    pantalla.display();
  }

  dht.begin();
  delay(2000);  // El DHT11 necesita ~1-2 s tras arrancar.
  leerDht();
  ultimoDht = millis();
}

void loop() {
  const unsigned long ahora = millis();
  if (ahora - ultimoDht >= INTERVALO_DHT_MS) {
    ultimoDht = ahora;
    leerDht();
  }

  lectura.sueloPct = leerSueloSimulado();
  const riego::Resultado r = riego::evaluar(lectura, pidiendoRiego);

  if (r.led != pidiendoRiego) {
    Serial.printf("[%lus] %s -> LED %s\n", ahora / 1000, textoEstado(r.estado),
                  r.led ? "ON" : "OFF");
  }
  pidiendoRiego = r.led;
  digitalWrite(PIN_LED, r.led ? HIGH : LOW);
  mostrar(r);

  static unsigned long ultimoLog = 0;
  if (ahora - ultimoLog >= 2000) {
    ultimoLog = ahora;
    if (lectura.dhtOk) {
      Serial.printf("Aire %.1fC %.0f%% | Suelo(sim) %d%% | %s\n", lectura.tempC,
                    lectura.humAire, lectura.sueloPct, textoEstado(r.estado));
    } else {
      Serial.printf("DHT11 sin lectura | Suelo(sim) %d%% | LED OFF\n", lectura.sueloPct);
    }
  }

  delay(INTERVALO_CICLO_MS);
}
