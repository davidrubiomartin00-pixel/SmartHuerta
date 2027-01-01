# Gemelo digital de Ituero y Lama

## Referencias y precisión

1. **Pueblo.** La captura general muestra un núcleo irregular de tejados y vías rodeado de parcelas abiertas, con vegetación más continua al este y al sureste. El trazado 3D resume sus calles y agrupaciones de casas; las alturas y los alzados no se obtienen de esta vista.
2. **Ubicación de la huerta.** La captura marcada comparte encuadre con la primera: en un muestreo de ambas coincidió exactamente el 99,8 % de los píxeles. La anotación roja es aproximadamente cuadrangular y ocupa de `x=1010` a `1086` y de `y=530` a `605` en la imagen de 1671 × 768. Es la referencia del resaltado, no una prueba de que cada lado corresponda a un muro.
3. **Detalle de la huerta.** La correlación de color sitúa el centro de la ampliación en torno a `(1068, 558)` de la vista general, con un factor de `0,144` píxeles generales por píxel de detalle. Dentro de la marca se distinguen superficies más abiertas hacia el noroeste y copas más densas hacia el este y el sur. La captura no permite certificar el número de bancales, el material del cerramiento, los accesos, ni identificar una estructura existente como invernadero. El visor trata esos elementos y la caseta como interpretaciones.

La relación entre capturas es una escala de imagen, no una escala en metros. La escala de trabajo es **0,55 m por píxel general** (unos **0,079 m por píxel ampliado**): los tramos candidatos de 11–14 px equivalen a unos 6–7,7 m de calle, y los frentes de 15–21 px a unos 8,25–11,55 m de fachada. Con esa escala, la marca de 77 × 76 px delimita una parcela de unos 42 × 42 m. Estas comprobaciones son estimaciones visuales, no mediciones georreferenciadas. El centro del perímetro es `(0, 0, 0)`, el este va hacia `+X` y el norte hacia `−Z`, suponiendo que las capturas estén orientadas con el norte arriba. El invernadero propuesto, de 13 × 6,4 m por defecto, se sitúa en la zona interpretada como más abierta, con su eje mayor este-oeste. Su equipamiento inteligente es simulado.

## Escena y acceso

La app es un único HTML a pantalla completa con módulos ES de Three.js. Ya no existe el laboratorio separado: la simulación por horas, los escenarios, el circuito ESP32 sobre el invernadero (1 o 2 protoboards de 400 puntos), la guía de montaje y el flasheo web viven sobre el mismo render. El HTML organizará los datos de trazado y los constructores del pueblo, huerta, invernadero y sensores por separado. El árbol `sceneRoot` contendrá `villageContext` y `orchard`: la rotación global se aplicará a la raíz; ventanas, plantas, ventiladores, luces, riego y dron conservarán sus movimientos locales. La profundidad del pueblo se resolverá con geometría simplificada y la huerta concentrará el detalle y las sombras.

La introducción de unos cinco segundos pasará por Pueblo, Ubicación huerta y Huerta antes de dejar el invernadero encuadrado a tres cuartos. Se podrá interrumpir y se omitirá con la preferencia de movimiento reducido. Las cuatro vistas compartirán cámara, escena y controles. La rotación automática se reanudará cinco segundos después de soltar los controles, salvo que se haya desactivado. El minimapa mantendrá el norte arriba. El HUD mostrará lecturas identificadas como simuladas, con acceso a los sensores mediante ratón, teclado y toque; la iluminación de la escena y el tema de la interfaz serán controles separados.

El HTML limita la densidad a 2 y usa un pase de bloom (`UnrealBloomPass`) con umbral de luminancia HDR de 1,8, de modo que sólo brillan los emisivos (contorno, LED, tiras de cultivo, farolas), seguido de FXAA. La oclusión es de contacto aproximada sobre el suelo. Si el HDRI *sunset* no está disponible, los reflejos usan un entorno de estudio generado localmente.

### Rendimiento

- **Geometría fusionada:** las mallas estáticas se fusionan por material al construir la escena; las animadas (ventanas, puerta, rotores, sensores, dron) y las `InstancedMesh` se conservan. Pasa de ~550 a ~200 draw calls en las vistas de detalle y a ~40 en el pueblo.
- **Pueblo en Lambert:** el contexto mate usa `MeshLambertMaterial` en vez de PBR (−30 % de GPU en las vistas de detalle).
- **LOD del vidrio:** la transmisión (`MeshPhysicalMaterial`, transmission 0,9, ior 1,5) obliga a renderizar otra vez toda la escena opaca. Sólo se usa con la cámara a menos de 32 m del invernadero (`CONFIG.vidrioTransmision`), y por encima se cambia a un vidrio físico translúcido sin recompilar.
- **Sombras por evento:** el sol forma parte de `sceneRoot` y gira con el modelo. El mapa de 4096 sólo se recalcula cuando se mueven ventanas o puerta (máx. 5 Hz), al cambiar el LOD o al pasar a noche. El dron proyecta una sombra de contacto.
- **Sin recompilaciones:** al arrancar se precompilan y dibujan todos los programas y geometrías. Noche y LOD sólo cambian intensidades y visibilidad.
- **Resolución adaptativa por vista:** si el fotograma medio supera ~18 ms durante 1,5 s, la resolución interna baja un 12 % (mínimo 0,7) y se recuerda para esa vista.

Medición en un portátil con Intel Iris Xe (navegador integrado de VS Code, búfer de 1762 × 922):

| Vista | Resolución 1 | Con resolución adaptativa |
| --- | --- | --- |
| Pueblo | 60 fps | 60 fps |
| Ubicación | 60 fps | 60 fps |
| Huerta | 60 fps | 60 fps |
| Interior | ~48 fps | 60 fps (escala 0,88) |

El modo noche da los mismos valores, la introducción no tiene fotogramas por encima de 40 ms y el p95 está en ~17 ms.

## Criterios de validación

- Comprobar el encaje del perímetro, la orientación, la escala estimada y la posición del invernadero antes de evaluar el acabado visual.
- Probar en navegador los cuatro encuadres, la introducción y su interrupción, la pausa de rotación, los sensores, el modo día/noche, el diseño móvil y el movimiento reducido.
- Verificar que la vista comunica un error si no puede cargar los módulos o inicializar WebGL, y que la navegación y las funciones del laboratorio no cambian.
- Medir tiempos de fotograma por vista con densidad de píxeles limitada y presupuestos distintos de detalle y sombras. Una medición en un navegador de prueba no certifica por sí sola el objetivo de 60 fps en un portátil medio.
