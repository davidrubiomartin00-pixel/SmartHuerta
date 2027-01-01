# SmartHuerta: invernadero 3D, simulación y seguimiento

## Vistas

- **Invernadero:** escena 3D navegable a pantalla completa bajo la navegación. Mantiene el recinto de 5 × 5 m, con estructura, bancales, depósito y tuberías legibles. Un panel plegable muestra lecturas, acciones, motivos e hitos sin quitar protagonismo al modelo.
- **Circuito:** el visor orbital representa una sola protoboard de filas `a–d | e–h`, con el ESP32 al lado. El esquema y la guía de 25 pasos siguen los nombres de los pines, sin presuponer la posición de cada pin en todos los DevKit.
- **Simulación:** los escenarios manuales y los umbrales existentes siguen disponibles. Se pueden seleccionar uno o varios cultivos (inicialmente tomate, cebolla y pimiento) y consultar recomendaciones diferenciadas. Simulación y seguimiento son modos separados para evitar confundir los datos.
- **Seguimiento:** muestra conexión, procedencia, hora de la última muestra y avisos. No controla equipos.

## Animación y calidad visual

El invernadero usa una cámara orbital, materiales y luz estilizados, y una geometría que permite reconocer la estructura y seguir el recorrido del agua. Las hojas de ventilación giran sobre las bisagras y retoman la transición desde su posición actual si cambia el objetivo. Tras activar el riego simulado, el flujo es visible en el tramo del depósito y en la conducción de goteo, con gotas descendentes. El viento fuerte añade ráfagas visibles sin reabrir la ventilación bloqueada. Con movimiento reducido se muestran cambios de estado sin animación repetitiva. La geometría tridimensional se proyecta en Canvas sin dependencias externas; si el renderizador no está disponible, se informa y se carga la vista isométrica.

## Meteorología

Un endpoint del servidor local consulta AEMET OpenData para Ituero y Lama (Segovia, código `40104`). La clave `AEMET_API_KEY` se configura solo en el servidor; no se envía al navegador ni se registra. Se muestran la fecha de elaboración de la previsión y el tramo elegido. Los valores exteriores se aplican explícitamente al simulador; las lecturas interiores no se sobrescriben. Se distingue velocidad de viento de racha y se identifica qué valor se usa para la simulación. Una previsión es distinta de una medición en la parcela. Sin clave, sin conexión o con datos incompletos, se muestra el problema y el escenario manual sigue disponible; no se presentan datos de ejemplo como datos reales.

## Seguimiento y recomendaciones

- El navegador abre el puerto USB con consentimiento del usuario en un navegador compatible con Web Serial. No se confunde detectar un puerto con recibir datos de SmartHuerta. El firmware emite muestras estructuradas y versionadas a 115200 baudios, identificando fallos de sensor y marcando el potenciómetro como suelo simulado. La app muestra desconexión o pérdida de datos recientes y deja de emitir recomendaciones dependientes de esas lecturas.
- El motor determinista recibe cultivos, etapa declarada y datos con origen conocido. Recomienda revisar el riego, nutrición, poda o vigilancia según el cultivo y la evidencia disponible. Las recomendaciones basadas en reglas explican su motivo; las revisiones programadas no se presentan como diagnóstico de carencias o enfermedades. En seguimiento, el potenciómetro no justifica un aviso de riego real. Tampoco se deduce que fluye agua o se mueve una ventana por un estado no medido.
- Se deja una implementación de LangChain para un modelo local. Está desactivada por defecto, sin dependencia activa de un modelo durante el uso normal, y solo puede redactar o priorizar recomendaciones a partir de datos y reglas explícitos. No recibe credenciales ni dispone de herramientas para accionar el hardware. La simulación y el seguimiento por reglas funcionan sin IA.

## Criterios de validación

- Las dos vistas visuales aprovechan la ventana en escritorio y móvil; se puede abrir y cerrar el panel, y el circuito conserva el montaje guiado y el zoom.
- Los escenarios existentes siguen dando los estados esperados. Se verifica de forma visual que se mueve la ventana en ambos sentidos, que el agua solo se representa con riego activo y que el viento fuerte se distingue.
- Se prueban la selección simultánea de cultivos, las recomendaciones contextualizadas, el uso de una muestra AEMET de prueba y los fallos de AEMET. La consulta en vivo se verifica si hay clave y conexión disponibles.
- Se prueban tramas serie partidas, inválidas, desconectadas y obsoletas sin depender de un dispositivo conectado. El ensayo físico es separado: primero puerto y placa por USB, luego cableado de la maqueta y lectura con el firmware cargado. No se flashea una placa conectada como efecto del desarrollo.
