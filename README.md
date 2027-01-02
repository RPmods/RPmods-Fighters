# RPmods Fighters · Bloom

[Jugar en el navegador](https://rpmods.github.io/RPmods-Fighters/) · [Descargas de Android](https://github.com/RPmods/RPmods-Fighters/releases) · [Pruebas de compilación](https://github.com/RPmods/RPmods-Fighters/actions/workflows/android.yml)

Juego de peleas 2D para navegador y Android 8 o posterior. La APK funciona en horizontal y sin conexión. Requiere Android System WebView actualizado. La edición con firma temporal se instala por separado, sin cambiar los datos de otras versiones. Cada aplicación conserva datos independientes.

![Gizz frente a Wizz](docs/seleccion.jpg)

**Jugar** simula una búsqueda y enfrenta al jugador con la CPU. Elige a ambas peleadoras y uno de los cuatro escenarios. Gana quien se lleve dos rondas de 60 segundos. Ajustes permite cambiar la dificultad o silenciar la narradora japonesa por separado.

**Práctica** muestra tus últimos comandos, recupera energía y restaura la vida de la rival al terminar el combo. Ladyfuyu empieza en vida crítica para probar su técnica oculta. No se entregan monedas ni victorias.

## Edición web

Pulsa **Iniciar** para activar el sonido. Usa el mouse en los menús. En combate, usa las flechas o WASD y las teclas J, K, U e I. Pulsa P para pausar, H para alternar los botones táctiles y F para cambiar a pantalla completa en navegadores compatibles. En el teléfono gira la pantalla en horizontal. Los controles táctiles se muestran automáticamente al tocar la pantalla.

La partida se guarda en el almacenamiento local del navegador y es independiente de la APK. Si borras los datos del sitio, también se borra el progreso web.

### Publicar en GitHub Pages

1. En [Settings → Pages](https://github.com/RPmods/RPmods-Fighters/settings/pages), ve a **Build and deployment → Source** y elige **GitHub Actions**. El flujo ya está incluido en `.github/workflows/pages.yml`.
2. Integra los cambios en `main`. [Web · GitHub Pages](https://github.com/RPmods/RPmods-Fighters/actions/workflows/pages.yml) genera el sitio, lo prueba en Chrome y publica únicamente `dist/web`. Las propuestas generan un paquete de prueba y omiten la publicación.
3. Si activas Pages después de integrar los cambios, abre ese flujo y pulsa **Run workflow** en `main`. El paso **deploy** muestra la dirección publicada.

Para probar el paquete en tu equipo, desde la raíz del repositorio ejecuta lo siguiente y abre [localhost:8000](http://localhost:8000/).

```sh
node tools/web.cjs
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist/web
```

`tests/web.cjs` usa Playwright y Chrome, como la prueba táctil de Android. Sirve el paquete bajo `/RPmods-Fighters/` para comprobar las rutas del proyecto, el arranque, la persistencia y los controles.

## Bloom 0.7.0

![Vestíbulo de Gizz](docs/lobby.jpg)

La simulación de Android funciona en C++17 y avanza en pasos de 1/60 s. El contador de práctica distingue los FPS de presentación y los milisegundos por paso, incluyendo la llamada a JNI. En Ajustes, Gráficos permite reducir partículas y la resolución interna sin cambiar los tiempos de los ataques. El navegador usa la simulación JavaScript de referencia.

Las cinco peleadoras usan sprites de cuerpo completo con sus diseños principales. Prueba en **Práctica** la retirada, un cambio de sentido y una patada. En selección cada una encadena nueve ilustraciones y termina el gesto al confirmar. Los retratos de carga, los diálogos, el marcador y los resultados siguen estos diseños. Las prendas alternativas mantienen la animación articulada. Para comparar, vuelve al traje principal en **Vestidor**.

El juego carga los dibujos de combate al elegir el escenario y los libera al volver al menú. Si la descarga falla puedes reintentarla desde la pantalla de carga.

Las instrucciones de continuidad y pruebas están en [CONTINUAR.md](docs/CONTINUAR.md).

![Conversación previa](docs/dialogo.jpg)

La guardia precisa se activa al empezar a cubrirse en los cuatro pasos previos al impacto. Evita el daño residual y el desgaste de guardia, da 15 de energía y reduce el bloqueo en cuatro pasos. Mantener atrás sigue permitiendo la guardia normal. Los barridos requieren cubrirse abajo y los agarres ignoran la guardia. Interrumpir la preparación de un golpe causa un 12 % de daño adicional. Alcanzar a la rival mientras se recupera de un ataque fallido causa un 8 % adicional y activa el aviso **Castigo**.

![Impacto de Wizz](docs/impacto.jpg)

## Controles

Abre Controles desde el menú, la pausa o Ajustes. Arrastra cada elemento para moverlo. Modifica el tamaño y la opacidad, y ajusta la zona muerta del centro de la palanca. Al seleccionar un botón, pulsa Asignar para vincular una pulsación simple o simultánea. Guarda para aplicar los cambios.

![Palanca y botones](docs/controles.jpg)

| Entrada mirando a la derecha | Acción |
| --- | --- |
| → → / ← ← | Correr / salto atrás |
| ← / ↙ | Guardia alta / baja |
| A / B | Puño rápido / patada rápida |
| C / D | Puño fuerte / patada fuerte |
| → + C de cerca / ↓ + D | Agarre / barrido |
| A+B | Esquiva. Durante la guardia gasta una barra. |
| C+D | Derribo en tierra o aire. Al bloquear, gasta una barra para contraatacar. |
| C o D al inicio de un agarre rival | Rompe el agarre y separa a las dos peleadoras. |
| B+C | Activa MAX con una barra. Dura 480 pasos y aumenta el daño de normales y especiales un 12 %. |
| ↓ → ↓ → + A | Desesperación por una barra |
| ↓ → ↓ → + A+C en MAX | Versión reforzada. Consume MAX y otra barra. |

Invierte izquierda y derecha cuando mires a la izquierda. Se aceptan cuartos de círculo con o sin diagonal intermedia. Prueba A, B, C y ↓ → + A al conectar cada golpe. Para jugar con teclado usa las flechas o WASD, J/K/U/I para A/B/C/D, espacio para A+B, M para B+C, L para A+C y N para C+D.

## Peleadoras

| Peleadora | ↓ → + A | ↓ ← + A | Segunda desesperación |
| --- | --- | --- | --- |
| Wizz | Impacto carmesí | Ascenso ígneo | ↓→ ↓← ↓→ + A |
| Gizz | Prisma lunar | Paso espectral | ↓← ↓← + A |
| Ladyfuyu | Abanico de glicina | Flor ascendente | ↓→ ↓← ↓→ + A |
| Wizz con capa | Umbral rojo | Fisura | ↓← ↓→ + A |
| Akira | Aguja polar | Muralla de hielo | ↓← ↓← ↓→ + A |

En salto, Ladyfuyu puede utilizar tres técnicas. Si empiezas la picada con ↓ + C tienes tres pasos de simulación para terminar el giro. El abanico oblicuo admite la misma anticipación.

| Comando | Efecto |
| --- | --- |
| ↙ + C o ↓ ← + C | Picada fuerte de 132 puntos base y derribo. Si falla, la recuperación al aterrizar dura diez pasos. |
| ↓ → + C | Abanico oblicuo que recorre el escenario hasta chocar o llegar al suelo. |
| ↓ → + A | Picada rápida de 116 puntos base. |

![Ataque aéreo en práctica](docs/picada.jpg)

La primera desesperación de Ladyfuyu conecta cinco impactos y la versión MAX ocho. Con 25 % de vida o menos, MAX activo y una barra disponible, pulsa D, B, C, C, ↑ para Lluvia de glicinas. Akira ralentiza con hielo durante 96 pasos. Gizz tiene alcance adicional con su bastón y Wizz con capa atraviesa a su rival a corta distancia.

![Duelo en Corona de hielo](docs/duelo.jpg)

## Vestidor y misiones

La primera invocación te da un traje para tu protagonista. Las siguientes tienen un 25 % de probabilidad de dar un traje nuevo hasta completar los cinco. El resto son auras con rarezas relativas del 70 %, 25 % y 5 %. Una repetida devuelve 35 monedas. Cada invocación cuesta 100 monedas. Ganar un duelo otorga 100 y perderlo otorga 50. Las cuatro misiones se cobran una vez. Trajes y auras son cosméticos y no requieren compras.

## Compilación y verificación

Se necesita Linux x64, JDK 17, Android SDK Platform 35, Build Tools 35.0.0, NDK 27 o posterior, Node, g++, Bash, OpenSSL y zip. Define ANDROID_HOME y ejecuta desde la raíz del proyecto.

```sh
node --test tests/engine.test.js tests/motion.test.cjs
bash tools/native-test.sh
npm install --no-save --ignore-scripts --no-audit --no-fund playwright-core@1.56.1
CHROME_BIN="$(command -v google-chrome)" node tests/browser.cjs
bash tools/android.sh
```

Con PREVIEW=1 o al compilar un PR se usa games.rpmods.fighters.bloom.preview0_7_0. La publicación sin firma permanente usa games.rpmods.fighters.bloom.test0_7_0. Ambas pueden convivir con la instalación anterior y tienen partidas independientes.

El APK y SHA256SUMS se escriben en dist. GitHub Actions comprueba las propuestas y publica una versión preliminar cuando cambia VERSION en main. Al preparar otra entrega, incrementa también versionCode y versionName en el manifiesto y actualiza las notas y la versión visible.

Para firmar futuras versiones con una clave estable, configura los secretos SIGN_STORE_B64 (almacén PKCS12 en base64 con alias fighters) y SIGN_PASS (contraseña común de la clave y del almacén). No guardes la clave en Git. Sin esos valores cada compilación genera una firma efímera. Una firma distinta impide instalar una actualización encima de otra con el mismo identificador. Desinstalar borra los datos locales.

- native/duel.cpp implementa la simulación física en Android. game/engine.js conserva la IA, el analizador de comandos y la simulación de referencia. game/controls.js comparte coordenadas entre la pantalla y el editor. game/app.js y game/battle.js dibujan la interfaz y los combates en Canvas.
- La actividad de Android usa WebView con recursos locales y sin permiso de Internet. Los 14 anuncios en game/voice se reproducen sin conexión.
- game/intro.mp4 presenta los nuevos retratos de Wizz y Gizz en la apertura de RPmods Games. tools/render.js genera fotogramas con Node y @napi-rs/canvas. tests/screens.js usa la misma biblioteca para capturas y pruebas de entrada simultánea.
- La [ilustración de Ladyfuyu en RPMods Beat](https://github.com/RPmods/RPmodsBeat/blob/7d1f1012b74806ab074f89a52299cd94ddbfff2c/assets/ui/loading/ladyfuyu.webp) sirvió de referencia para el retrato, el vestuario y las poses. Se incluyen los avisos de licencia de Barlow Condensed y DM Sans junto a sus fuentes.
