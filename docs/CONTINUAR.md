# Duelo de Ladyfuyu · 0.4.0 en desarrollo

Rama `engine/ladyfuyu-040`, base `v0.3.0`. Para retomar, lee este archivo y `git log -6 --oneline`. La versión publicada 0.3.0 sigue disponible. Antes de publicar la siguiente hay que comprobar el motor en Android.

1. Entradas y tiempos. En salto ↓ ← C es la picada fuerte con recuperación vulnerable al fallar. ↓ → C lanza un abanico diagonal. ↓ → A mantiene la picada rápida. Invertir horizontales mirando a la izquierda. Hay más recuperación en golpes normales y más separación en las ráfagas.
2. Siguiente paso. Integrar el núcleo C++ nativo de simulación a 60 Hz, probar en Linux y Android, completar los dibujos de Ladyfuyu y las poses de selección y revisar el consumo de memoria.
3. Ejecutar `node --test tests/engine.test.js` y `CHROME_BIN=/ruta/a/chrome node tests/browser.cjs` con playwright-core. Las pruebas gráficas usan `node tests/screens.js` con @napi-rs/canvas.

## Hito del simulador

El motor en native/duel.cpp resuelve las cinco luchadoras, colisiones, inercia, recuperación, cancelaciones, proyectiles, MAX, daño y guardia. game/native.js transporta el estado una vez por paso. Los comandos, la IA, el reloj y la presentación siguen en game/engine.js. El navegador conserva el camino de referencia. Las tablas salen de native/table.cjs. Ejecutar bash tools/native-test.sh para validar la ruta C++ en Linux. Pasaron 22 pruebas con 44 151 pasos nativos. Falta enlazar la biblioteca en el APK.

## Hito Android

Integrado el motor con JNI. Compilar con bash tools/android.sh en Linux x64 con JDK 17, plataforma y Build Tools 35, Android NDK 27 o posterior y Node. La verificación del emulador exige C++ tick OK en el registro durante un combate. Identificador de pruebas games.rpmods.fighters.bloom. No publicar hasta conectar las poses y el selector.

## Hito del selector

Los cinco personajes tienen un atlas stance de cuatro dibujos. Lobby, versus, carga, retratos y presentación usan el cabello corregido de Wizz y Gizz. La ficha de Ladyfuyu de RPmods Beat guía sus lazos, abanico y cabello. Se incluye calidad ligera. El vestidor comparte un único atlas de vista previa. El juego carga las hojas lv1 y lv2 para Ladyfuyu y cr1 y cr2 para su traje rojo. Siguiente paso, enlazar las nuevas poses de combate.

## Hito de animación y rendimiento

Completados los 64 dibujos adicionales de Ladyfuyu en combate. Acumulado de 544 cuadros de combate y 20 dibujos de presentación. El selector usa secuencias, las poses de ataque respetan la pausa al impacto y los arcos de los abanicos se acompañan con pétalos. Práctica muestra FPS y tiempo de simulación, incluida la comunicación con JNI. Las ilustraciones obsoletas quedan fuera del APK. Verificar con el emulador y registrar los resultados.
