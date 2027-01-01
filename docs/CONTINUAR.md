# Duelo de Ladyfuyu · 0.4.0 en desarrollo

Rama `engine/ladyfuyu-040`, base `v0.3.0`. Para retomar, lee este archivo y `git log -6 --oneline`. La versión publicada 0.3.0 sigue disponible. Antes de publicar la siguiente hay que comprobar el motor en Android.

1. Entradas y tiempos. En salto ↓ ← C es la picada fuerte con recuperación vulnerable al fallar. ↓ → C lanza un abanico diagonal. ↓ → A mantiene la picada rápida. Invertir horizontales mirando a la izquierda. Hay más recuperación en golpes normales y más separación en las ráfagas.
2. Siguiente paso. Integrar el núcleo C++ nativo de simulación a 60 Hz, probar en Linux y Android, completar los dibujos de Ladyfuyu y las poses de selección y revisar el consumo de memoria.
3. Ejecutar `node --test tests/engine.test.js` y `CHROME_BIN=/ruta/a/chrome node tests/browser.cjs` con playwright-core. Las pruebas gráficas usan `node tests/screens.js` con @napi-rs/canvas.
