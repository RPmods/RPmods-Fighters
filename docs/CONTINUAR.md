# Continuidad de RPmods Fighters Bloom 0.7.0

Esta revisión parte del código del PR #7. Android y GitHub Pages comparten los mismos dibujos y controles.

## Arquitectura y edición

- El recorrido de los dedos se conserva en game/controls.js. Fight.read en game/engine.js convierte la entrada en comandos orientados a la rival. El reloj, los eventos de fin de ronda, la IA y la simulación de referencia siguen en JavaScript.
- El núcleo Android en native/duel.cpp resuelve a las cinco peleadoras, gravedad, movimiento, colisiones, retroceso, recuperación, ventanas de impacto, cancelaciones, proyectiles, MAX, daño y guardia. game/native.js envía un estado acotado por paso a través del único método JNI. El puente se usa sin conexión con archivos locales.
- Las tablas compiladas salen de native/table.cjs y de las definiciones de movimientos en game/engine.js. No editar build/table.hpp. La lista de campos del protocolo está en game/native.js. Mantener las dos simulaciones sincronizadas al cambiar reglas.
- Las cinco variantes principales usan `game/cels.js`. En `game/celIJ.webp`, I es el índice de la peleadora y J es la hoja. Cada fila de `game/frames.js` contiene x, y, ancho, alto y el eje horizontal en píxeles. El suelo coincide con el borde inferior del recorte. Mantén el margen transparente para que el filtrado no arrastre píxeles vecinos.
- La hoja 0 reúne espera, transición y carrera. La 1 contiene ataques normales, la 2 defensa, caída y salto, y la 3 esquiva, técnicas y victoria. La 5 tiene dos pasos de ocho cuadros, primero retirada y después avance. El índice de combate equivale a 16 × J más el número del dibujo. La hoja 4 corresponde a `introPoseI.webp` y tiene nueve cuadros independientes de presentación.
- El avance de las poses depende de la distancia recorrida o del tiempo del ataque. La simulación se detiene durante el impacto. Comprueba la imagen exacta en el paso de contacto antes de cambiar el alcance de un golpe.
- `prepareCels` conserva solo los grupos necesarios para el duelo actual. Hay que mantener el empaquetado de tools/web.cjs y tools/android.sh en sincronía. Los archivos rig0 a rig4 quedan como material de archivo en Git. Los trajes alternativos todavía usan rig5 a rig9, actor.js, atlas.js y motion.js.
- Los eventos tech y reversal se definen en game/native.js. El último campo de strike vale 1 para interrupción y 2 para castigo. Cualquier cambio requiere probar JS y C++.

## Qué revisar en movimiento

- Revisa la retirada manteniendo atrás, invirtiendo el paso y frenando en la esquina. Comprueba las dos orientaciones y ambos vestuarios.
- En selección, espera un ciclo y confirma a mitad del movimiento. Verifica la continuidad de la cara al levantar el bastón de Gizz y al extender el puño de Wizz.
- En Práctica compara ↙ + C y ↓ ← + C durante el salto de Ladyfuyu. Comprueba también guardia baja, aterrizaje y abanico hacia delante.
- budgetEffects reduce las partículas tras una caída sostenida bajo 44 FPS y espera 2,5 segundos por encima de 53 para recuperar el detalle. No cambia la simulación ni la respuesta táctil.
- En combate, dos muestras consecutivas de un segundo por debajo de 34 FPS activan una resolución interna reducida. Vuelve a la normal tras seis muestras de 55 FPS o más, o al salir. renderDensity mantiene la proyección táctil y los dedos pulsados. El emulador registra hasta seis muestras.

## Comprobar una entrega

Ejecutar los comandos del README. La ruta C++ se prueba con bash tools/native-test.sh y la referencia con node --test tests/engine.test.js. Ejecuta node --test tests/motion.test.cjs para revisar los apoyos, las dos direcciones del paso, los trajes y las técnicas. La prueba de pantalla usa node tests/screens.js con @napi-rs/canvas. En Práctica se ve el motor, los FPS y el tiempo de simulación. Para comparar Alta y Ligera prueba el mismo escenario y las mismas rivales en un dispositivo físico. El ritmo de la simulación es fijo, la tasa de presentación depende del equipo.

Para medir el dibujo instala @napi-rs/canvas y ejecuta node tests/perf.cjs game 160. Se informa el tiempo en milisegundos de la mediana y el percentil 95 de 160 cuadros por escena a 1280 × 720 tras 25 cuadros de calentamiento. Es una prueba de CPU local y no mide los FPS del teléfono.

Los paquetes de prueba y las versiones con firma efímera usan identificadores distintos por versión. El nombre base queda reservado para la firma persistente. Conservar las instalaciones anteriores protege las partidas. La prueba de Android exige C++ tick OK durante el combate.
