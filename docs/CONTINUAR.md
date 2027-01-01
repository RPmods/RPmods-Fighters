# Continuidad de RPmods Fighters Bloom 0.6.1

La rama feature/pulido-061 parte de 69ccce5, el segundo commit del PR #5. Revisa el estado de main, la rama de trabajo y las comprobaciones Android antes de continuar.

## Arquitectura y edición

- El recorrido de los dedos se conserva en game/controls.js. Fight.read en game/engine.js convierte la entrada en comandos orientados a la rival. El reloj, los eventos de fin de ronda, la IA y la simulación de referencia siguen en JavaScript.
- El núcleo Android en native/duel.cpp resuelve a las cinco peleadoras, gravedad, movimiento, colisiones, retroceso, recuperación, ventanas de impacto, cancelaciones, proyectiles, MAX, daño y guardia. game/native.js envía un estado acotado por paso a través del único método JNI. El puente se usa sin conexión con archivos locales.
- Las tablas compiladas salen de native/table.cjs y de las definiciones de movimientos en game/engine.js. No editar build/table.hpp. La lista de campos del protocolo está en game/native.js. Mantener las dos simulaciones sincronizadas al cambiar reglas.
- game/rig0.webp a rig4.webp contienen las partes de los cinco trajes base, en el orden de roster. Los alternativos están en rig5.webp a rig9.webp. Los accesorios se comparten desde gear.webp y winter.webp. game/atlas.js define los recortes en píxeles y puntos de anclaje normalizados. Al editar una textura revisa también sus anclajes.
- game/actor.js registra las articulaciones, limita el alcance de cada par de segmentos con limb y floorHip y gira la bota por separado. En game/motion.js las claves de entries están en segundos y grados. introPose anima las presentaciones y la confirmación. travelPose usa la distancia recorrida desde el inicio del paso. guards fija el ancho de cada postura. retreats define la longitud de cada medio paso y el gesto de la retirada. retreatHop sigue los 20 pasos del salto sin modificar la física. recordMovement se actualiza junto a la simulación. Conserva las pausas de impacto al ajustar las transiciones.
- game/art.js dibuja los retratos hero para diálogos, carga y resultados. Los ojos son parte del dibujo. Las hojas antiguas de poses permanecen en el repositorio y tools/android.sh las excluye de la APK.
- En el protocolo 501, guardAt contiene el instante en que se pulsó atrás y perfect identifica la guardia precisa. Prueba ambas orientaciones y ambos motores al cambiar la ventana o el daño.
- Las copias de fondo y retratos se invalidan al cambiar de pantalla o tamaño. warmDuel prepara los recortes de combate a escala para las dos rivales elegidas.

## Qué revisar en movimiento

- Revisa la retirada manteniendo atrás, invirtiendo el paso y frenando en la esquina. Comprueba las dos orientaciones y ambos vestuarios.
- En selección, espera un ciclo completo y confirma durante el giro del bastón. Los puntos de contacto se calculan con staffGrip. La curva cúbica evita que las articulaciones rebasen los ángulos definidos en entries.
- En Práctica compara ↙ + C y ↓ ← + C durante el salto de Ladyfuyu. Comprueba también guardia baja, aterrizaje y abanico hacia delante.
- budgetEffects reduce las partículas tras una caída sostenida bajo 44 FPS y espera 2,5 segundos por encima de 53 para recuperar el detalle. No cambia la simulación ni la respuesta táctil.
- En combate, dos muestras consecutivas de un segundo por debajo de 34 FPS activan una resolución interna reducida. Vuelve a la normal tras seis muestras de 55 FPS o más, o al salir. renderDensity mantiene la proyección táctil y los dedos pulsados. El emulador registra hasta seis muestras.

## Comprobar una entrega

Ejecutar los comandos del README. La ruta C++ se prueba con bash tools/native-test.sh y la referencia con node --test tests/engine.test.js. Ejecuta node --test tests/motion.test.cjs para revisar los apoyos, las dos direcciones del paso, los trajes y las técnicas. La prueba de pantalla usa node tests/screens.js con @napi-rs/canvas. En Práctica se ve el motor, los FPS y el tiempo de simulación. Para comparar Alta y Ligera prueba el mismo escenario y las mismas rivales en un dispositivo físico. El ritmo de la simulación es fijo, la tasa de presentación depende del equipo.

Para medir el dibujo instala @napi-rs/canvas y ejecuta node tests/perf.cjs game 160. Se informa el tiempo en milisegundos de la mediana y el percentil 95 de 160 cuadros por escena a 1280 × 720 tras 25 cuadros de calentamiento. Es una prueba de CPU local y no mide los FPS del teléfono.

Los paquetes de prueba y las versiones con firma efímera usan identificadores distintos por versión. El nombre base queda reservado para la firma persistente. Conservar las instalaciones anteriores protege las partidas. La prueba de Android exige C++ tick OK durante el combate.
