# SmartHuerta

# SmartHuerta · Maqueta V1

Primera versión hecha **solo con el kit LAFVIN ESP32**. Sirve para probar la lógica de riego antes de conectar agua, una bomba o una ventana.

- Placa: **ESP32 DevKit V1 de 30 pines** y protoboards de **400 puntos** (filas a–j, 30 columnas). Hay dos montajes, a elegir en la guía de la app:
  - **1 protoboard:** el ESP32, la OLED y el DHT11 quedan fuera de la placa y se conectan con 17 cables.
  - **2 protoboards:** el ESP32 va pinchado a caballo entre las dos placas y se usan 13 cables.
  
  En ambos, el riel `+` va a **3V3 (no VIN)** y el `−` a GND.
- [firmware/SmartHuertaIdf/](firmware/SmartHuertaIdf/): firmware nativo para el ESP32 DevKit con ESP-IDF 6.1.1.
- [firmware/SmartHuertaV1/](firmware/SmartHuertaV1/): sketch original de Arduino, conservado como alternativa.

## Abrir el gemelo digital en Windows

Con **Node.js 22 o posterior**, abre PowerShell desde esta carpeta y ejecuta:

```powershell
node app\serve.mjs
```

Abre [http://127.0.0.1:8080](http://127.0.0.1:8080/) en el navegador. No hay que instalar dependencias. Para detenerlo, pulsa `Ctrl+C` en PowerShell.

La app es un único gemelo 3D a pantalla completa (WebGL 2, se adapta a cualquier pantalla):

- **Encuadres:** Pueblo, Ubicación, Huerta e Interior. Arrastra para girar, usa la rueda o pellizca para acercar, o las flechas y `+`/`-`. Consulta [las referencias y los supuestos de reconstrucción](docs/gemelo-digital.md).
- **Simulación sobre el render:** la línea de tiempo elige la hora y los escenarios (Según el tiempo, Calor, Viento, Helada, Suelo seco, Depósito bajo) cambian el cielo, las ventanas, el riego y la telemetría. El botón **Panel** abre los cultivos, los umbrales y el ESP32.
- **Ver circuito:** acerca la cámara al ESP32, la OLED, el DHT11, el potenciómetro y el LED, montados dentro del invernadero, con etiquetas en vivo. Muestra el montaje elegido (1 o 2 protoboards).
- **Montaje:** guía paso a paso con el esquema resaltado (una pieza o un cable por paso, con su agujero exacto). Recuerda el paso por el que vas. Al final:
  1. Revisión antes del USB.
  2. **Flashear ESP32** desde el navegador (Chrome o Edge de escritorio, Web Serial + esptool-js). Usa los binarios de `firmware/SmartHuertaIdf/build`; compílalos antes con `idf.py build` si la app avisa de que están desactualizados. Si se queda en «Conectando…», mantén pulsado **BOOT**.
  3. Prueba en banco con los datos reales del puerto serie.
- **Seguimiento:** en el Panel › ESP32, pulsa **Conectar ESP32** (CP210x o CH340). El navegador no envía comandos. Cierra el monitor de ESP-IDF antes de abrir el puerto.

Esta aplicación **no controla equipos reales**. Los umbrales editables sirven para ensayar. El potenciómetro no mide humedad real; el LED indica una solicitud de riego de la maqueta, no que circule agua.

### Previsión de AEMET

Solicita una clave en [AEMET OpenData](https://opendata.aemet.es/centrodedescargas/altaUsuario) y define `AEMET_API_KEY` **solo** en la terminal que ejecuta el servidor. No copies la clave en el código ni en el navegador:

```powershell
$env:AEMET_API_KEY = Read-Host 'Clave AEMET OpenData'
node app\serve.mjs
```

En modo **Ituero y Lama · automático**, la aplicación consulta la previsión al abrirse y cada 15 minutos. El tramo de la hora local cambia el cielo de la escena, la temperatura exterior, el viento (el mayor valor disponible entre velocidad y racha) y el aviso estimado de helada, sin alterar lecturas interiores. En Simulación puedes pulsar **Actualizar AEMET** o aplicar manualmente las condiciones exteriores de una hora concreta. Es una previsión municipal, no una medición en la parcela. Sin clave o sin conexión, los escenarios manuales siguen disponibles.

### Asesor LangChain opcional

Las recomendaciones de la app funcionan sin IA. El asesor local no se inicia con el servidor y no dispone de herramientas para accionar equipos. Cuando tengas Ollama y un modelo local instalados, instala las dependencias en tu entorno Python con `python -m pip install -r agent\requirements.txt`. Prueba el asesor con un archivo JSON UTF‑8 que contenga `contexto.modo` (`simulacion` o `seguimiento`) y `recomendaciones` (lista de objetos con `cultivo`, `tipo`, `titulo` y `motivo`):

```powershell
Get-Content -Raw .\recomendaciones.json | python -X utf8 agent\asesor.py --modelo NOMBRE_DEL_MODELO
```

El asesor solo resume o prioriza esas recomendaciones. Esta utilidad opcional aún no está conectada a la interfaz.

## Qué hace

| Pieza | Función en la maqueta |
|---|---|
| DHT11 (`GPIO 27`) | Temperatura y humedad del aire |
| Potenciómetro 10 kΩ (`GPIO 34`) | Humedad del suelo **simulada**, de 0 % a 100 % |
| LED rojo + 330 Ω (`GPIO 25`) | Se enciende cuando el sistema **pediría** riego |
| OLED I²C (`SDA 21`, `SCL 22`) | Lecturas, umbrales, estado y el aviso `SIN BOMBA: LED=aviso` |

Reglas (en [logica_riego.h](firmware/SmartHuertaV1/logica_riego.h)):

1. **Pide riego** si el suelo baja del 35 %. **Deja de pedirlo** al llegar al 45 %. Entre ambos valores mantiene el estado anterior, para que el LED no parpadee.
2. Con **calor** (≥ 30 °C) o **aire seco** (≤ 40 %), ambos umbrales suben 10 puntos: riega antes.
3. Con el aire a **5 °C o menos** no pide riego, por riesgo de helada (`NO REGAR: FRIO`).
4. Si el **DHT11 falla**, el LED se apaga y la OLED muestra `FALLO DHT11`.

## Cargar el firmware con ESP-IDF en VS Code

1. Abre `firmware\SmartHuertaIdf` como carpeta del proyecto en VS Code.
2. Ejecuta **ESP-IDF: Open ESP-IDF Terminal** desde la paleta de comandos (`Ctrl+Shift+P`).
3. Compila el proyecto:

   ```powershell
   idf.py build
   ```

4. Conecta el DevKit por USB con un cable de datos. Consulta el puerto en **Administrador de dispositivos → Puertos (COM y LPT)**. Sustituye `COM5` por tu puerto:

   ```powershell
   idf.py -p COM5 flash monitor
   ```

El proyecto selecciona el ESP32 clásico y no necesita Arduino ni bibliotecas externas. El monitor serie usa **115200** baudios; sal con `Ctrl+]`. La carga sustituye el programa anterior de la placa. Puedes hacerla con el ESP32 solo: sin el DHT11 aparecerá `FALLO DHT11` y el indicador de riego permanecerá apagado. Cierra cualquier otro monitor serie antes de flashear.

Si prefieres usar PowerShell fuera de VS Code, para la instalación local de ESP-IDF 6.1.1:

```powershell
. 'C:\Espressif\tools\Microsoft.v6.1.1.PowerShell_profile.ps1'
Set-Location 'C:\Dev\IoT\SmartHuerta\firmware\SmartHuertaIdf'
idf.py build
```

### Alternativa: sketch original de Arduino

1. Instala el IDE de Arduino y añade el paquete **esp32 de Espressif**. Selecciona la placa **ESP32 Dev Module**.
2. En el Gestor de librerías instala: `Adafruit SSD1306`, `Adafruit GFX Library`, `DHT sensor library` y `Adafruit Unified Sensor`.
3. Abre `firmware/SmartHuertaV1/SmartHuertaV1.ino` y súbelo. Abre el Monitor serie a **115200** baudios.

> Si la subida se queda en `Connecting....`, mantén pulsado el botón **BOOT** de la placa hasta que empiece a escribir.

## Pruebas en banco

| Prueba | Resultado esperado |
|---|---|
| Gira el potenciómetro hacia el extremo de **GND** (suelo < 35 %) | LED encendido · `RIEGO SOLICITADO` |
| Gíralo despacio hacia **3V3** | El LED sigue encendido hasta el 45 % y luego se apaga · `Suelo OK` |
| Echa aliento caliente al DHT11 o caliéntalo con la mano | La temperatura y la humedad cambian en la OLED |
| Desconecta el cable `DATA` del DHT11 con el suelo seco | En unos 2,5 s: LED apagado · `FALLO DHT11` |
| Vuelve a conectarlo | Se recupera solo |

Si la OLED no se enciende, el Monitor serie lo indica. Revisa `SDA`, `SCL`, `VCC` y `GND`. El programa prueba las direcciones `0x3C` y `0x3D`.

## Lista de compras para el invernadero de 5 × 5 m

| Para | Compra recomendada |
|---|---|
| Saber cuándo regar | Sondas **capacitivas** de humedad del suelo, aptas para enterrar, una por zona de riego. Si quieres medir la temperatura de la tierra, añade una sonda estanca **DS18B20**. |
| Regar solo desde el depósito | Depósito **opaco** con tapa, filtro de malla, tubería principal de 16 mm, líneas de goteo, conectores, llaves y un **flotador de nivel mínimo**. Si no puedes elevar el depósito, añade una **bomba de 12 V CC**, una fuente de 12 V, un fusible y un **módulo MOSFET** o un relé adecuado a la bomba. |
| Medir el ambiente y anticipar heladas | Un **SHT31 o BME280** para el interior, más preciso que el DHT11. Otro sensor estanco para el exterior, protegido del sol. Para **anticipar** las heladas, consulta un pronóstico por Wi‑Fi; el sensor exterior queda como respaldo. |
| Abrir y cerrar la ventilación | Un **actuador lineal de 12 V con finales de carrera** y un puente H o controlador reversible, que obedece al pronóstico. Elige la carrera y la fuerza después de medir la ventana. Un abridor térmico de cera no necesita electricidad, pero **no puede cerrar por pronóstico**. El servo del kit solo sirve para la maqueta. |
| Controlar el pH del suelo | Un **medidor de pH de suelo calibrable** y soluciones tampón de pH 4 y 7. Toma muestras periódicas. No dejes una sonda de pH de laboratorio enterrada, y no dosifiques correctores automáticamente. |
| Proteger la electrónica | Caja estanca **IP65** con prensaestopas, regletas de bornes, cable exterior y fuente de alimentación. La protoboard y los cables Dupont son solo para el banco de pruebas. |

Antes de comprar la bomba, el depósito y el actuador, mide la instalación:

- **Consumo de agua:** cuenta los goteros. Por ejemplo, 40 goteros de 2 L/h durante 30 minutos gastan **40 L por riego**.
- **Ventana:** mide cuánto debe abrirse y el peso de la hoja.

## Siguiente versión

Cambia el potenciómetro por la sonda capacitiva y el LED por la salida de la bomba, a través del MOSFET o del relé. Añade tres protecciones:

- Parar si el depósito está bajo.
- Parar si se supera un **tiempo máximo de riego**.
- Parar si falla un sensor.

El riesgo de helada tiene prioridad para **cerrar** la ventana. Cerrar ayuda a conservar el calor, pero no garantiza que dentro del invernadero no baje de 0 °C.
