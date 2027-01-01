# Continuidad de RPmods Fighters Bloom 0.4.0

El trabajo por hitos está en `engine/ladyfuyu-040`, PR #3, a partir de `v0.3.0`. Para continuar tras la integración, parte del último main y revisa las ejecuciones Android y Prueba en Android 13 para el commit correspondiente. El APK se publica en Releases. Si el proyecto cambia, consulta el historial antes de retomar.

## Arquitectura y edición

- El recorrido de los dedos se conserva en game/controls.js. Fight.read en game/engine.js convierte la entrada en comandos orientados a la rival. El reloj, los eventos de fin de ronda, la IA y la simulación de referencia siguen en JavaScript.
- El núcleo Android en native/duel.cpp resuelve a las cinco peleadoras, gravedad, movimiento, colisiones, retroceso, recuperación, ventanas de impacto, cancelaciones, proyectiles, MAX, daño y guardia. game/native.js envía un estado acotado por paso a través del único método JNI. El puente se usa sin conexión con archivos locales.
- Las tablas compiladas salen de native/table.cjs y de las definiciones de movimientos en game/engine.js. No editar build/table.hpp. La lista de campos del protocolo está en game/native.js. Mantener las dos simulaciones sincronizadas al cambiar reglas.
- Las poses de Ladyfuyu se eligen en fuyuFrame en game/battle.js. Las hojas lv1 y lv2 corresponden al traje base y cr1 y cr2 al de festival. Índices 48–63 para aire y aterrizaje, 64–79 para suelo. Las demás peleadoras mantienen 48 poses por traje. Los rectángulos de cada cuadro están en game/rects.js.
- Los cinco atlas stance tienen cuatro ilustraciones cada uno. El lobby y el selector usan la misma función portrait. El vestidor tiene una única vista previa compacta. Los recursos antiguos se conservan en Git y se omiten del APK.
- Para extender la revisión al resto del plantel, empezar por una secuencia de una sola luchadora y sus dos atuendos. Comparar alcance, pie de apoyo y recuperación a ambos lados antes de pasar a la siguiente.

## Comprobar una entrega

Ejecutar los comandos del README. La ruta C++ se prueba con bash tools/native-test.sh y la referencia con node --test tests/engine.test.js. La prueba de pantalla usa node tests/screens.js con @napi-rs/canvas. En Práctica se ve el motor, los FPS y el tiempo de simulación. Para comparar Alta y Ligera prueba el mismo escenario y las mismas rivales en un dispositivo físico. El ritmo de la simulación es fijo, la tasa de presentación depende del equipo.

El identificador de prueba es games.rpmods.fighters.bloom. El flujo de publicación usa una clave temporal si no hay secretos de firma. No desinstalar una versión anterior para conservar sus datos. La prueba del emulador exige C++ tick OK en el registro durante una pelea.
