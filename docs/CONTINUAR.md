# Continuidad de RPmods Fighters Bloom 0.5.0

La rama feature/bloom-050 parte de Bloom 0.4.0 en e8ca21e. Tras la integración, parte del último main y revisa las comprobaciones Android en GitHub.

## Arquitectura y edición

- El recorrido de los dedos se conserva en game/controls.js. Fight.read en game/engine.js convierte la entrada en comandos orientados a la rival. El reloj, los eventos de fin de ronda, la IA y la simulación de referencia siguen en JavaScript.
- El núcleo Android en native/duel.cpp resuelve a las cinco peleadoras, gravedad, movimiento, colisiones, retroceso, recuperación, ventanas de impacto, cancelaciones, proyectiles, MAX, daño y guardia. game/native.js envía un estado acotado por paso a través del único método JNI. El puente se usa sin conexión con archivos locales.
- Las tablas compiladas salen de native/table.cjs y de las definiciones de movimientos en game/engine.js. No editar build/table.hpp. La lista de campos del protocolo está en game/native.js. Mantener las dos simulaciones sincronizadas al cambiar reglas.
- Las poses de Ladyfuyu se eligen en fuyuFrame en game/battle.js. Las hojas lv1 y lv2 corresponden al traje base y cr1 y cr2 al de festival. Índices 48–63 para aire y aterrizaje, 64–79 para suelo. Las demás peleadoras mantienen 48 poses por traje. Los rectángulos de cada cuadro están en game/rects.js.
- game/art.js tiene los retratos hero, pupilas y bocas en coordenadas de 1024 × 1536. El color, posición y orden de las dos voces de texto dependen de selection y exchanges. Los antiguos atlas stance quedan fuera de la APK.
- Cada hoja idle, walk o strike contiene 16 celdas de 313,5 × 313,5, cuatro columnas por cuatro filas. Arriba hay ocho cuadros del traje base y abajo ocho del alternativo. Ajusta footX, footY y walkLine si cambias dibujos. sequenceFor elige el cuadro. recordMovement solo avanza con la simulación y los cuadros de ataque respetan la pausa de impacto.
- En el protocolo 501, guardAt contiene el instante en que se pulsó atrás y perfect identifica la guardia precisa. Prueba ambas orientaciones y ambos motores al cambiar la ventana o el daño.
- Las copias de fondo y retratos se invalidan al cambiar de pantalla o tamaño. Los cuadros walk y strike solo se cargan para las dos rivales elegidas.

## Comprobar una entrega

Ejecutar los comandos del README. La ruta C++ se prueba con bash tools/native-test.sh y la referencia con node --test tests/engine.test.js. La prueba de pantalla usa node tests/screens.js con @napi-rs/canvas. En Práctica se ve el motor, los FPS y el tiempo de simulación. Para comparar Alta y Ligera prueba el mismo escenario y las mismas rivales en un dispositivo físico. El ritmo de la simulación es fijo, la tasa de presentación depende del equipo.

Para medir el dibujo instala @napi-rs/canvas y ejecuta node tests/perf.cjs game 160. Se informa el tiempo en milisegundos de la mediana y el percentil 95 de 160 cuadros por escena a 1280 × 720 tras 25 cuadros de calentamiento. Es una prueba de CPU local y no mide los FPS del teléfono.

El identificador de prueba de los PR es games.rpmods.fighters.bloom.preview. El de publicación es games.rpmods.fighters.bloom. El flujo de publicación usa una clave temporal si no hay secretos de firma. No desinstalar una versión anterior para conservar sus datos. La prueba del emulador exige C++ tick OK en el registro durante una pelea.
